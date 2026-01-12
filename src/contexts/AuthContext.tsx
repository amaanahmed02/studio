
'use client';

import type { User, UserRole } from '@/types';
import React, { createContext, useContext, useState, ReactNode, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { createClient } from '@/lib/supabase/client';
import type { User as SupabaseUser, AuthError } from '@supabase/supabase-js';

// Extend the signup data type to include optional registerNumber
export type SignupData = Omit<User, 'id' | 'academicYear' | 'session' | 'semester'> & { 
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
  const fetchUserProfile = useCallback(async (supabaseUser: SupabaseUser, signal?: AbortSignal): Promise<User | null> => {
    const query = supabase
      .from('profiles')
      .select('*')
      .eq('id', supabaseUser.id)
      .single();
    
    if (signal) {
        query.abortSignal(signal);
    }
    
    const { data: profile, error } = await query;

    if (error) {
      if (error.name !== 'AbortError') {
          console.error('Error fetching user profile:', error.message);
      }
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
    const controller = new AbortController();
    const signal = controller.signal;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setIsLoading(true);
      if (session?.user) {
        const userProfile = await fetchUserProfile(session.user, signal);
        if (!signal.aborted) {
          setUser(userProfile);
          if (!userProfile && event !== 'SIGNED_OUT') {
             console.error("Profile not found after login/signup. The user might not have a profile record.");
          }
        }
      } else {
        if (!signal.aborted) {
          setUser(null);
          if (event === 'SIGNED_OUT') {
              router.push('/login');
          }
        }
      }
      if (!signal.aborted) {
        setIsLoading(false);
      }
    });
    
    // Initial check
    (async () => {
        try {
            const { data: { session }, error } = await supabase.auth.getSession();
            if (error && error.name !== 'AbortError') throw error;
            if (session?.user && !signal.aborted) {
                const userProfile = await fetchUserProfile(session.user, signal);
                if (!signal.aborted) {
                  setUser(userProfile);
                }
            }
        } catch (error: any) {
            if (error.name !== 'AbortError') {
                console.error("Initial auth check error:", error);
            }
        } finally {
            if (!signal.aborted) {
                setIsLoading(false);
            }
        }
    })();


    return () => {
      subscription.unsubscribe();
      controller.abort();
    };
  }, [supabase, fetchUserProfile, router]);

 const signup = useCallback(async (userData: SignupData) => {
    const { data, error } = await supabase.functions.invoke('create-user', {
      body: userData,
    });
    
    if (error) {
      // The 'data' object from a failed function invoke contains the actual error message
      const errorMessage = data?.error || error.message;
      throw new Error(errorMessage);
    }

    toast({
        title: "Signup Successful",
        description: "Please check your email to verify your account, then you can log in.",
    });
    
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
