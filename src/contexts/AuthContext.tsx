
'use client';

import type { User, UserRole } from '@/types';
import React, { createContext, useContext, useState, ReactNode, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { createClient } from '@/lib/supabase/client';
import type { User as SupabaseUser, AuthError } from '@supabase/supabase-js';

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

    if (error) {
      console.error('Error fetching user profile:', error);
      // Log out the user if the profile is missing, as the app cannot function correctly.
      await supabase.auth.signOut();
      return null;
    }
    
    return {
      id: profile.id,
      email: profile.email,
      name: profile.name,
      role: profile.role,
      institution: profile.institution,
      department: profile.department,
      academicYear: profile.academicYear,
      session: profile.session,
      semester: profile.semester
    };
  }, [supabase]);

  // Effect to listen for auth state changes
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setIsLoading(true);
      if (session?.user) {
        const userProfile = await fetchUserProfile(session.user);
        setUser(userProfile);
        if(!userProfile){
           // If profile fetch fails and logs user out, redirect to login
           router.push('/login');
        }
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase, fetchUserProfile, router]);

 const signup = useCallback(async (userData: SignupData) => {
    const { email, password, name, role, institution, department, registerNumber } = userData;

    if (!email || !password) {
        throw new Error("Email and password are required.");
    }
    
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
       options: {
        data: {
          name: name,
          role: role,
          institution: institution,
          department: department
        }
      }
    });

    if (authError || !authData.user) {
      throw new Error(authError?.message || "An unexpected error occurred during signup.");
    }
    
    const userId = authData.user.id;

    // Manually insert profile data. This is crucial.
    const { error: profileError } = await supabase.from('profiles').insert({
      id: userId,
      email,
      name,
      role,
      institution,
      department,
    });

    if (profileError) {
      console.error("Profile creation failed:", profileError.message);
      // Attempt to clean up the created user in auth.users if profile creation fails
      // This is an admin function and will fail on the client-side without the service_role key.
      // For production, this cleanup should be a server-side function.
      // await supabase.auth.admin.deleteUser(userId); 
      throw new Error("Failed to create your user profile after signup. Please try again.");
    }

    // If the user is a student, create their record in the students table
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
            // Add academic year context if available, otherwise default or leave null
            academicYear: '2024-2025', // Example default, adjust as needed
            session: 'Odd', // Example default
            semester: '1', // Example default
        });
        if (studentError) {
             console.error("Student record creation failed:", studentError.message);
             // Similar to profile, cleanup would be ideal here
             throw new Error(studentError.message || "Failed to create student record.");
        }
    }
    
    toast({
        title: "Signup Successful",
        description: "Please check your email to verify your account, then log in.",
    });

    // The user needs to verify their email, so we send them to the login page
    // with a message. After verification, they can log in.
    router.push('/login');

  }, [supabase, router, toast]);

  const login = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error(error.message || "Invalid email or password.");
    }
    if (data.user) {
        // Fetch profile immediately after successful login
        const userProfile = await fetchUserProfile(data.user);
        setUser(userProfile);
        router.push('/dashboard');
    }
  }, [supabase, fetchUserProfile, router]);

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
