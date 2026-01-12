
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
          if (error.code === '42501') { // RLS policy violation
             toast({
                title: "Permission Denied",
                description: "You are not allowed to read your user profile. Please check your database's Row Level Security (RLS) policies for the 'profiles' table.",
                variant: "destructive",
                duration: 10000
             });
          } else if (error.code === 'PGRST116') { // "Object not found"
             toast({
                title: "Profile Missing",
                description: "Your user exists but a profile could not be found. Logging out.",
                variant: "destructive"
             });
          }
          setUser(null);
          await supabase.auth.signOut();
        } else if (profile) {
          setUser(profile as User);

          if ((profile as User).role === 'Student') {
            const { data: studentProfile, error: studentError } = await supabase
              .from('students')
              .select('*')
              .eq('userId', profile.id)
              .single();

            if (studentError) {
              console.error("Error fetching student record:", studentError);
              setStudentRecord(null);
            } else {
              setStudentRecord(studentProfile as Student);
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
    const { email, password, name, role, institution, department, registerNumber } = userData;

    // First, create the user in the auth schema
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: name,
        },
      },
    });

    if (authError) {
      throw new Error(authError.message);
    }

    if (!authData.user) {
        throw new Error("Signup succeeded but no user was returned.");
    }
    const userId = authData.user.id;
    
    try {
        // Next, insert the profile into the public profiles table
        const { error: profileError } = await supabase
            .from('profiles')
            .insert({
                id: userId,
                name,
                email,
                role,
                institution,
                department,
            });

        if (profileError) {
            throw profileError;
        }

        // If the role is 'Student', also create an entry in the 'students' table
        if (role === 'Student' && registerNumber) {
            const { error: studentError } = await supabase
                .from('students')
                .insert({
                    userId: userId,
                    name: name,
                    rollNo: registerNumber,
                    email: email,
                    institution: institution,
                    department: department,
                     // These are placeholder values as they should be set by filters
                    academicYear: '2024-2025',
                    session: 'Odd',
                    semester: '1'
                });

            if (studentError) {
                throw studentError;
            }
        }

        toast({
            title: "Signup Successful",
            description: "Please check your email to verify your account and log in.",
        });

        router.push('/login');

    } catch(error: any) {
        if (userId) {
            console.error("Failed to create profile or student record. A user was created in auth but their profile is missing. Manual cleanup may be required.", error);
        }
        throw new Error(`Failed to save profile information: ${error.message}`);
    }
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
