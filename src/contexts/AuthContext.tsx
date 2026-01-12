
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
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        router.push('/login');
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
    
    // 1. Sign up the user in Supabase Auth and set user_metadata
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: name,
          role: role,
          institution: institution,
        }
      }
    });

    if (authError || !authData.user) {
      throw new Error(authError?.message || "An unexpected error occurred during signup.");
    }
    
    const newUserId = authData.user.id;

    // 2. CRITICAL FIX: Insert a corresponding record into the public.profiles table
    const { error: profileError } = await supabase.from('profiles').insert({
        id: newUserId,
        email: email,
        name: name,
        role: role,
        institution: institution,
        department: department,
        // Set default academic info, can be updated later
        academicYear: '2024-2025', 
        session: 'Odd',
        semester: '1'
    });

    if (profileError) {
        console.error("Failed to create user profile record:", profileError);
        // This is a critical error. The user exists in auth but not in profiles.
        // For a production app, you might want to try to delete the auth user here.
        throw new Error("Failed to save user profile. Please contact support.");
    }

    // 3. If the user is a student, create a record in the students table
    if (role === 'Student' && registerNumber) {
        const { error: studentInsertError } = await supabase
            .from('students')
            .insert({
                userId: newUserId,
                email: email,
                name: name,
                rollNo: registerNumber,
                institution: institution,
                department: department,
                academicYear: '2024-2025',
                session: 'Odd',
                semester: '1'
            });
        
        if (studentInsertError) {
             console.error("Failed to create student record during signup:", studentInsertError);
             // This is not a critical failure for the auth flow, but should be logged.
        }
    }
    
    // 4. Log the user out so they must verify their email before logging in.
    await supabase.auth.signOut();
    
    toast({
        title: "Signup Successful",
        description: "Please check your email to verify your account, then log in.",
    });
    
    router.push('/login');

  }, [supabase, router, toast]);

  const login = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error(error.message || "Invalid email or password.");
    }
    // onAuthStateChange handles fetching profile and setting state.
    // The redirect will happen automatically in the useEffect hook if login is successful.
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
