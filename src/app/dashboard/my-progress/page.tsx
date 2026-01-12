
"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function MyProgressRedirectPage() {
  const { role, isLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (isLoading) {
      return;
    }
    if (role !== 'Student') {
      router.replace('/dashboard');
      return;
    }
    // This page is now a placeholder as student record fetching is backend-dependent.
    toast({
        title: "Redirecting...",
        description: "Student data not available without a backend. Redirecting to dashboard.",
    });
    router.replace('/dashboard');

  }, [role, isLoading, router, toast]);

  return (
    <div className="flex h-64 items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <p className="ml-3">Loading your progress report...</p>
    </div>
  );
}
