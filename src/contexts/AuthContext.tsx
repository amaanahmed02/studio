
'use client';

import type { User, UserRole } from '@/types';
import React, { createContext, useContext, useState, ReactNode, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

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

  useEffect(() => {
    // In a real app, you'd check for a session here
    setIsLoading(false);
  }, []);

 const signup = useCallback(async (userData: SignupData) => {
    console.log("Signing up user (mock):", userData);
    toast({
        title: "Signup Successful (Mock)",
        description: "In a real app, you would get a verification email.",
    });
    router.push('/login');
  }, [router, toast]);

  const login = useCallback(async (email: string, password: string) => {
    console.log("Logging in user (mock):", email);
    // Mock user object
    const mockUser: User = {
        id: '123',
        email,
        name: 'Test User',
        role: 'Faculty', // or 'Student' to test different roles
        institution: 'Test University',
        department: 'Architecture',
        academicYear: '2024-2025',
        session: 'Odd',
        semester: '1'
    };
    setUser(mockUser);
    router.push('/dashboard');
  }, [router]);

  const logout = useCallback(async () => {
    console.log("Logging out user (mock)");
    setUser(null);
    router.push('/login');
  }, [router]);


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
