
'use client';

import type { User, UserRole, Student } from '@/types';
import React, { createContext, useContext, useState, ReactNode, useEffect, useCallback } from 'react';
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
  studentRecord: Student | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const supabase = createClient();
  const [user, setUser] = useState<User | null>(null);
  const [studentRecord, setStudentRecord] = useState<Student | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  const processUser = useCallback(async (supabaseUser: SupabaseUser | null) => {
    if (supabaseUser) {
      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', supabaseUser.id)
          .single();
        
        if (error) {
          console.error("Error fetching user profile:", error);
          if (error.code === 'PGRST116') { // "Object not found" -> RLS returned 0 rows
             toast({
                title: "Profile Not Found",
                description: "We couldn't find your profile. Please contact support.",
                variant: "destructive"
             });
          } else {
             toast({
                title: "Error Fetching Profile",
                description: "An unexpected error occurred while fetching your details.",
                variant: "destructive"
             });
          }
          await supabase.auth.signOut();
          setUser(null);
        } else if (profile) {
          setUser(profile as User);

          if ((profile as User).role === 'Student') {
            const { data: studentProfile, error: studentError } = await supabase
              .from('students')
              .select('*')
              .eq('userId', profile.id)
              .single();

            if (studentError && studentError.code !== 'PGRST116') { // Ignore if student record not found
              console.error("Error fetching student record:", studentError);
              setStudentRecord(null);
            } else {
              setStudentRecord(studentProfile as Student | null);
            }
          }

        } else {
            setUser(null);
        }
      } catch (e) {
          console.error("A catch-block error occurred while fetching profile:", e);
          setUser(null);
          await supabase.auth.signOut();
      }
    } else {
      setUser(null);
      setStudentRecord(null);
    }
    setIsLoading(false);
  }, [supabase, toast]);


  useEffect(() => {
    const getSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        await processUser(session?.user ?? null);
      } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') {
          console.log('Initial session fetch aborted.');
        } else {
          console.error("Error in getSession:", e);
          setIsLoading(false);
        }
      }
    };
    getSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        // We only process the user when they are signed in or the session is refreshed.
        // The SIGNED_IN event on signup is now handled by the signup function itself.
        if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
            await processUser(session?.user ?? null);
            if(session?.user && (window.location.pathname === '/login' || window.location.pathname === '/signup')) router.push('/dashboard');
        }
        if (event === 'SIGNED_OUT') {
            setUser(null);
            setStudentRecord(null);
            router.push('/login');
        }
        if (event === 'USER_UPDATED') {
            await processUser(session?.user ?? null);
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
    const { name, email, institution, department, password, role, registerNumber } = userData;

    // Use the standard Supabase signUp method, passing extra data in the `options` field.
    // The database trigger 'on_auth_user_created' will handle creating the profile.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          role,
          institution,
          department,
          registerNumber,
        },
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!data.user) {
        throw new Error('Signup succeeded but no user was returned.');
    }
    
    // After signup, show a success message and guide the user to the login page.
    toast({
        title: "Signup Successful!",
        description: "Please check your email to verify your account before logging in.",
        duration: 10000,
    });
    
    // Redirect to login page with a query param to show the "Check your email" alert.
    router.push('/login?signup=success');
  };

  const value = {
    user,
    role: user?.role ?? null,
    isLoading,
    login,
    logout,
    signup,
    studentRecord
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
