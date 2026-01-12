
"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import type { Student } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ListChecks, FileDown, Loader2, Key } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import dynamic from 'next/dynamic';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const StackedCriteriaChart = dynamic(() => import('@/components/charts/StackedCriteriaChart'), {
  ssr: false,
  loading: () => <Skeleton className="h-[450px] w-full" />,
});

const getInitials = (name: string) => {
  if (!name) return "";
  return name.split(' ').map(n => n[0]).join('').toUpperCase();
};

export default function StudentProfilePage() {
  const params = useParams();
  const studentId = params.studentId as string;
  const { role } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [evaluatedActivitiesData, setEvaluatedActivitiesData] = useState<any[]>([]);

  useEffect(() => {
    setLoading(false);
  }, [studentId]);
  
  const handleExportPdf = async () => {
    toast({
      title: "Cannot Export PDF",
      description: "No data available. Please connect a backend.",
      variant: "destructive",
    });
  };
  
  if (loading) {
    return (
        <div className="flex min-h-[calc(100vh-theme(spacing.32))] items-center justify-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="ml-4 text-lg">Loading Student Report...</p>
        </div>
    );
  }

  if (!student) {
    return <div className="p-4 text-center text-muted-foreground">Student data not found. Please connect a backend.</div>;
  }
  
  const activitiesForChart = evaluatedActivitiesData.filter(d => d.criteria.length > 0);

  return (
    <div className="space-y-6">
      <Card className="shadow-xl">
        <CardHeader className="flex flex-col sm:flex-row items-center space-x-0 sm:space-x-4 space-y-4 sm:space-y-0">
          <Avatar className="h-24 w-24">
            <AvatarFallback className="text-3xl bg-primary text-primary-foreground">{getInitials(student.name)}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <CardTitle className="text-3xl font-headline text-center sm:text-left">{student.name}</CardTitle>
            <CardDescription className="text-lg text-center sm:text-left">Register No: {student.rollNo}</CardDescription>
             {role !== 'Student' && student.userId && (
                <div className="text-center sm:text-left text-xs text-muted-foreground mt-2 flex items-center justify-center sm:justify-start gap-1.5">
                    <Key className="h-3 w-3" />
                    <span>User ID: {student.userId}</span>
                </div>
            )}
          </div>
        </CardHeader>
      </Card>
      
      <Card className="shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center text-2xl font-headline">
            <ListChecks className="mr-3 h-6 w-6 text-primary" />
            Detailed Performance Breakdown
          </CardTitle>
          <CardDescription>A detailed breakdown of performance across all evaluated activities.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          {activitiesForChart.length > 0 ? (
            <>
              <div>
                <StackedCriteriaChart data={activitiesForChart} />
              </div>
              <Separator />
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Overall Comments</h3>
                {activitiesForChart.filter(a => a.overallComment).length > 0 ? (
                  activitiesForChart.map(activity => activity.overallComment ? (
                     <div key={activity.name} className="p-3 border rounded-md bg-muted/50">
                        <h4 className="font-semibold text-primary">{activity.name}</h4>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{activity.overallComment}</p>
                    </div>
                  ) : null)
                ) : (
                  <p className="text-sm text-muted-foreground">No overall comments were provided for these activities.</p>
                )}
              </div>
            </>
          ) : (
            <p className="text-muted-foreground text-center py-8">No evaluated activities with detailed criteria available yet.</p>
          )}
        </CardContent>
         <CardFooter className="flex justify-end border-t pt-6">
            <Button onClick={handleExportPdf}>
                 <FileDown className="mr-2 h-4 w-4" />
                 Export as PDF
            </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
