
'use client';

import type { User, UserRole } from '@/types';
import React, { createContext, useContext, useState, ReactNode, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { createClient } from '@/lib/supabase/client';
import type { SupabaseClient, User as SupabaseUser } from '@supabase/supabase-js';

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
  const supabase = createClient();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  const processUser = useCallback(async (supabaseUser: SupabaseUser | null) => {
    if (supabaseUser) {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', supabaseUser.id)
        .single();
      
      if (error) {
        console.error("Error fetching user profile:", error);
        setUser(null);
        // Optional: log out the user if their profile is missing
        await supabase.auth.signOut();
      } else {
        setUser(profile as User);
      }
    } else {
      setUser(null);
    }
    setIsLoading(false);
  }, [supabase]);


  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      await processUser(session?.user ?? null);
      setIsLoading(false);
    };
    getSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        await processUser(session?.user ?? null);
        if (event === 'SIGNED_IN') {
            router.push('/dashboard');
        }
        if (event === 'SIGNED_OUT') {
            router.push('/login');
        }
      }
    );

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, [supabase, router, processUser]);

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error(error.message);
    }
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if(error){
        toast({
            title: "Logout Failed",
            description: error.message,
            variant: "destructive"
        })
    }
  };

  const signup = async (userData: SignupData) => {
    // For long-term security and scalability, we invoke a Supabase Edge Function.
    // This function will handle user creation and profile insertion in a secure backend environment.
    const { data, error } = await supabase.functions.invoke('create-user', {
        body: userData,
    });

    if (error) {
      // This handles network errors or if the function itself crashes.
      throw new Error(`Edge Function error: ${error.message}`);
    }

    if (data.error) {
        // This handles application-specific errors returned from our function logic.
        throw new Error(data.error);
    }
    
    toast({
        title: "Signup Successful",
        description: "Please check your email to verify your account and log in.",
    });

    router.push('/login');
  };

  const value = {
    user,
    role: user?.role ?? null,
    isLoading,
    login,
    logout,
    signup
  };

  return (
    <AuthContext.Provider value={value}>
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
