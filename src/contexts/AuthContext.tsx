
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
      console.error('Error fetching user profile:', error.message);
      // Don't sign out automatically here, as it can cause loops during signup.
      // Let the UI handle redirection if the user is null after loading.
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
        if (!userProfile && event !== 'SIGNED_OUT') {
           console.error("Profile not found after login/signup. The user might not have a profile record.");
        }
      } else {
        setUser(null);
        if (event === 'SIGNED_OUT') {
            router.push('/login');
        }
      }
      setIsLoading(false);
    });
    
    // Initial check
    (async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
            const userProfile = await fetchUserProfile(session.user);
            setUser(userProfile);
        }
        setIsLoading(false);
    })();


    return () => {
      subscription.unsubscribe();
    };
  }, [supabase, fetchUserProfile, router]);

 const signup = useCallback(async (userData: SignupData) => {
    const { email, password, name, role, institution, department, registerNumber } = userData;

    if (!email || !password || !name || !role || !institution || !department) {
        throw new Error("All fields are required for signup.");
    }
    
    // Step 1: Create the user in Supabase Auth.
    // This will send a confirmation email.
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    // Handle auth errors (e.g., password too weak, user already exists)
    if (authError) {
      throw new Error(authError.message);
    }
    
    const { user: newAuthUser } = authData;
    
    // If the user exists but is not confirmed, authData might still contain a user object.
    // We proceed to create/update their profile information.
    if (newAuthUser) {
        // Step 2: Use `upsert` to create or update the profile. This is idempotent and prevents duplicates.
        const { error: profileError } = await supabase.from('profiles').upsert({
            id: newAuthUser.id, // The user's UUID from the auth system
            email: email,
            name: name,
            role: role,
            institution: institution,
            department: department,
            // Set default academic info
            academicYear: '2024-2025',
            session: 'Odd',
            semester: '1',
        }, { onConflict: 'id' }); // `onConflict` ensures it updates if a profile with that ID already exists.

        if (profileError) {
            // This indicates a database-level problem (e.g., RLS policy).
            throw new Error(`Failed to create user profile: ${profileError.message}`);
        }

        // Step 3: If the user is a student, also `upsert` their record in the students table.
        if (role === 'Student') {
            const { error: studentError } = await supabase.from('students').upsert({
                userId: newAuthUser.id, // Foreign key to the auth user
                email: email,
                name: name,
                rollNo: registerNumber,
                institution: institution,
                department: department,
                // Match defaults
                academicYear: '2024-2025',
                session: 'Odd',
                semester: '1',
            }, { onConflict: 'userId' }); // Use `userId` as the conflict target to prevent duplicates.

            if (studentError) {
                throw new Error(`Failed to create student record: ${studentError.message}`);
            }
        }
    }

    // Step 4: Show success message and redirect. The user must verify their email before they can log in.
    toast({
        title: "Signup Successful",
        description: "Please check your email to verify your account, then you can log in.",
    });
    
    // Sign out the user to force them to log in after verification. This prevents a logged-in but unverified state.
    await supabase.auth.signOut();
    router.push('/login');

  }, [supabase, router, toast]);

  const login = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error(error.message || "Invalid email or password.");
    }
    // onAuthStateChange handles fetching profile and setting state.
    router.push('/dashboard');
  }, [supabase, router]);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
  }, [supabase]);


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
