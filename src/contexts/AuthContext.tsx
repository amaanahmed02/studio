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

// This is a placeholder user. In a real app, this would be null when logged out.
// We provide a default user to prevent pages from breaking immediately after removing Supabase.
const placeholderUser: User = {
    id: '1',
    name: 'Placeholder User',
    email: 'user@example.com',
    role: 'Faculty',
    institution: 'Placeholder Institution',
    department: 'Placeholder Dept'
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(placeholderUser); // Start with a placeholder user
  const [isLoading, setIsLoading] = useState(false); // Not loading by default now
  const router = useRouter();
  const { toast } = useToast();

  const login = async (email: string, password: string) => {
    toast({ title: 'Auth Disabled', description: 'Login functionality has been removed.' });
    console.log('Attempted login:', { email, password });
    // In a real app, you would set the user state upon successful login.
    // For now, we'll just log to the console.
    setUser(placeholderUser);
    router.push('/dashboard');
  };

  const logout = () => {
    toast({ title: 'Auth Disabled', description: 'Logout functionality has been removed.' });
    setUser(null);
    router.push('/login');
  };

  const signup = async (userData: SignupData) => {
    toast({ title: 'Auth Disabled', description: 'Signup functionality has been removed.' });
    console.log('Attempted signup:', userData);
    router.push('/login');
  };
  
  // This effect will redirect if the user state becomes null (e.g., after "logout")
  useEffect(() => {
    if (!isLoading && !user && window.location.pathname.startsWith('/dashboard')) {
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
    studentRecord: null // No student record without a database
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
