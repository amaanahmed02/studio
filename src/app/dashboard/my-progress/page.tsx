
"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createClient } from '@/lib/supabase/client';
import type { Student } from '@/types';


export default function MyProgressRedirectPage() {
  const { user, role, isLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const supabase = createClient();
  const [student, setStudent] = useState<Student | null>(null);
  const [isFetchingStudent, setIsFetchingStudent] = useState(true);

  useEffect(() => {
    if (isLoading) {
      return;
    }
    if (role !== 'Student' || !user) {
      router.replace('/dashboard');
      return;
    }

    const fetchStudent = async () => {
        setIsFetchingStudent(true);
        const { data, error } = await supabase
            .from('students')
            .select('*')
            .eq('userId', user.id)
            .single();

        if (error && error.code !== 'PGRST116') {
             toast({
                title: "Error",
                description: "Could not find your performance data. Please contact support.",
                variant: "destructive"
            });
            router.replace('/dashboard');
        } else if (data) {
            setStudent(data);
        } else {
             toast({
                title: "Student Record Not Found",
                description: "We could not find your performance data. Please contact support.",
                variant: "destructive"
            });
            router.replace('/dashboard');
        }
        setIsFetchingStudent(false);
    }
    
    fetchStudent();

  }, [user, role, isLoading, router, toast, supabase]);

  useEffect(() => {
    if (student) {
        router.replace(`/dashboard/students/${student.id}`);
    }
  }, [student, router]);

  // Display a loading state while the redirect is being processed
  return (
    <div className="flex h-64 items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <p className="ml-3">Loading your progress report...</p>
    </div>
  );
}
