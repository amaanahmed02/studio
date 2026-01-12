
'use client';

import type { User, UserRole } from '@/types';
import React, { createContext, useContext, useState, ReactNode, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { createClient } from '@/lib/supabase/client';
import type { User as SupabaseUser } from '@supabase/supabase-js';

// Extend the signup data type to include optional registerNumber
type SignupData = Omit<User, 'id' | 'academicYear' | 'session' | 'semester'> & { 
  password: string;
  registerNumber?: string;
};

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  signup: (userData: SignupData) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();
  const supabase = createClient();

  // Fetches user profile from 'profiles' table
  const fetchUserProfile = useCallback(async (supabaseUser: SupabaseUser): Promise<User | null> => {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', supabaseUser.id)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116: single() found no rows
      console.error('Error fetching user profile:', error);
      toast({
          title: "Error fetching profile",
          description: "Could not retrieve your user profile. Please try again.",
          variant: "destructive",
      });
      return null;
    }
    
    // If a profile exists, return the combined user object
    if (profile) {
      return {
        id: supabaseUser.id,
        email: supabaseUser.email || null,
        name: profile.name || supabaseUser.email,
        role: profile.role,
        institution: profile.institution,
        department: profile.department,
        academicYear: profile.academicYear,
        session: profile.session,
        semester: profile.semester,
      };
    }

    // If no profile exists yet (e.g., just after signup, before RLS allows read),
    // return a basic user object from the auth data.
    return {
        id: supabaseUser.id,
        email: supabaseUser.email || null,
        name: supabaseUser.user_metadata?.name || supabaseUser.email,
        role: 'Student', // A sensible default, will be updated on next load
    };
  }, [supabase, toast]);

  // Effect to listen for auth state changes
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setIsLoading(true);
      if (session?.user) {
        const userProfile = await fetchUserProfile(session.user);
        setUser(userProfile);
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase, fetchUserProfile]);

  const signup = useCallback(async (userData: SignupData) => {
    const { email, password, name, role, institution, department, registerNumber } = userData;

    if (!email || !password) {
        throw new Error("Email and password are required.");
    }
    
    // Step 1: Sign up the user in Supabase Auth and set custom claims
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: name,
          // Custom claims that will be embedded in the JWT
          user_role: role,
          institution: institution,
          department: department,
        },
      },
    });

    if (authError || !authData.user) {
      throw new Error(authError?.message || "An unexpected error occurred during signup.");
    }
    
    const userId = authData.user.id;

    // Step 2: Create a corresponding profile in the `profiles` table
    // Note: This RPC call is necessary because RLS would block a direct insert
    // from the client right after signup, before the user is fully authenticated.
    // The function on the database must be set to `SECURITY DEFINER`.
    const { error: profileError } = await supabase.from('profiles').insert({
      id: userId,
      email,
      name,
      role,
      institution,
      department,
    });

    if (profileError) {
      // Optional: attempt to clean up the auth user if profile creation fails
      // This would require an admin-privileged server-side function.
      console.error("Profile creation failed:", profileError.message);
      throw new Error("Failed to create your user profile after signup. Please contact support.");
    }

    // Step 3 (for Students): Create a corresponding entry in the `students` table
    if (role === 'Student') {
        if (!registerNumber) {
            throw new Error("Register Number is required for student signup.");
        }
        const { error: studentError } = await supabase.from('students').insert({
            userId: userId, 
            rollNo: registerNumber,
            name: name,
            email: email,
            institution: institution,
        });
        if (studentError) {
             throw new Error(studentError.message || "Failed to create student record.");
        }
    }

    toast({
      title: "Account Created",
      description: "Please check your email to verify your account and then log in."
    });
    
    router.push('/login');
  }, [supabase, toast, router]);

  const login = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error(error.message || "Invalid email or password.");
    }
    // The onAuthStateChange listener will handle setting user state and redirection
    router.push('/dashboard');
  }, [supabase, router]);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    router.push('/login');
  }, [supabase, router]);


  const authContextValue = useMemo(() => ({
    user,
    role: user?.role || null,
    isLoading,
    login,
    logout,
signup
  }), [user, isLoading, login, logout, signup]);


  return (
    <AuthContext.Provider value={authContextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
