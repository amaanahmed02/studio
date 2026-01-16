'use client';

import type { User, UserRole, Student } from '@/types';
import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

export type SignupData = Partial<User> & { password?: string; registerNumber?: string };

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
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Start in a loading state
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    // In a real app, you would check for an active session here.
    // For now, we simulate this check and assume no user is logged in.
    setUser(null);
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    toast({ 
        title: 'Auth Not Implemented', 
        description: 'Login functionality needs to be connected to a backend.',
        variant: 'destructive',
    });
    console.log('Login attempt with:', { email, password });
  };

  const logout = () => {
    toast({ title: 'Logged Out', description: 'You have been logged out.' });
    setUser(null);
    router.push('/login');
  };

  const signup = async (userData: SignupData) => {
    toast({
        title: 'Signup Not Implemented',
        description: 'Signup functionality needs to be connected to a backend.',
        variant: 'destructive',
    });
    console.log('Signup attempt with:', userData);
  };
  
  // This effect handles redirection based on auth state.
  useEffect(() => {
    if (!isLoading && !user && !window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/signup') && !window.location.pathname.startsWith('/forgot-password')) {
        router.replace('/login');
    }
  }, [user, isLoading, router]);

  const value = {
    user,
    role: user?.role ?? null,
    isLoading,
    login,
    logout,
    signup,
    studentRecord: null // No student record without a backend.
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
