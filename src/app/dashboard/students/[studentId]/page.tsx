
"use client";

import React, { useMemo, useEffect, useRef, useCallback, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import type { Student, Activity, Project, Criteria, StudentEvaluation, SessionType } from '@/types';
import { evaluationLevels } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ListChecks, FileDown, Loader2, Key } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import dynamic from 'next/dynamic';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { createClient } from '@/lib/supabase/client';

const StackedCriteriaChart = dynamic(() => import('@/components/charts/StackedCriteriaChart'), {
  ssr: false,
  loading: () => <Skeleton className="h-[450px] w-full" />,
});

const getInitials = (name: string) => {
  if (!name) return "";
  return name.split(' ').map(n => n[0]).join('').toUpperCase();
};

const MAX_SCORE_PER_CRITERIA = Math.max(...evaluationLevels.map(l => l.score));

export default function StudentProfilePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const studentId = params.studentId as string;
  const { user, role } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const supabase = createClient();
  const chartRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [evaluatedActivitiesData, setEvaluatedActivitiesData] = useState<any[]>([]);

  const activityIdFromQuery = searchParams.get('activityId');

  const fetchStudentAndEvaluations = useCallback(async (signal: AbortSignal) => {
    if (!studentId) return;
    setLoading(true);

    try {
        const { data: studentData, error: studentError } = await supabase
            .from('students')
            .select('*')
            .eq('id', studentId)
            .abortSignal(signal)
            .single();
            
        if (signal.aborted) return;
        if (studentError || !studentData) {
            if (studentError && studentError.name !== 'AbortError') {
              toast({ title: 'Error', description: 'Could not fetch student details.', variant: 'destructive' });
            }
            setStudent(null);
            setLoading(false);
            return;
        }
        setStudent(studentData);

        const relevantProjectsQuery = supabase.from('projects').select('id, activities ( id, name, criteria )').match({
            academicYear: studentData.academicYear,
            session: studentData.session,
            semester: studentData.semester,
            institution: studentData.institution
        }).abortSignal(signal);

        let { data: projects, error: projectsError } = await relevantProjectsQuery;
        if (signal.aborted) return;
        if (projectsError) {
            if (projectsError.name !== 'AbortError') {
              toast({ title: 'Error', description: 'Could not fetch projects for this student.', variant: 'destructive' });
            }
            setLoading(false);
            return;
        }
        
        let activities = (projects as Project[]).flatMap(project => project.activities);

        if (activityIdFromQuery) {
            activities = activities.filter(act => act.id === activityIdFromQuery);
        }
        
        const activityIds = activities.map(a => a.id);
        if (activityIds.length === 0) {
            setEvaluatedActivitiesData([]);
            setLoading(false);
            return;
        }

        const { data: evaluations, error: evaluationsError } = await supabase
            .from('evaluations')
            .select('*')
            .eq('studentId', studentId)
            .in('activityId', activityIds)
            .abortSignal(signal);
        
        if (signal.aborted) return;
        if (evaluationsError) {
            if (evaluationsError.name !== 'AbortError') {
                toast({ title: 'Error', description: 'Could not fetch evaluations.', variant: 'destructive' });
            }
            setLoading(false);
            return;
        }
        
        const processedData = activities.map(activity => {
            const evaluation = evaluations.find(e => e.activityId === activity.id);
            if (!evaluation || evaluation.totalScore === undefined || activity.criteria.length === 0) {
              return null;
            }

            const criteriaScores = (activity.criteria as Criteria[]).map(criterion => {
              const critEval = (evaluation.criteriaEvaluations as any[]).find(ce => ce.criteriaId === criterion.id);
              let achieved = 0;
              if (critEval && MAX_SCORE_PER_CRITERIA > 0) {
                achieved = parseFloat(((critEval.score / MAX_SCORE_PER_CRITERIA) * criterion.weightage).toFixed(2));
              }
              const performance = criterion.weightage > 0 ? (achieved / criterion.weightage) * 100 : 0;
              
              return {
                name: criterion.text,
                weightage: criterion.weightage,
                achieved: achieved,
                performance: performance,
                yOffset: 0,
              };
            });

            let highestPerf = -1;
            let lowestPerf = 101;
            criteriaScores.forEach(c => {
                if(c.performance > highestPerf) highestPerf = c.performance;
                if(c.performance < lowestPerf) lowestPerf = c.performance;
            });

            const allSame = criteriaScores.length <= 1 || criteriaScores.every(c => c.performance === (criteriaScores[0]?.performance || 0));

            return {
              name: activity.name,
              totalAchieved: evaluation.totalScore,
              maxPossible: 100,
              overallComment: evaluation.overallComment,
              criteria: criteriaScores.map(c => ({
                  ...c,
                  isHighest: !allSame && c.performance === highestPerf,
                  isLowest: !allSame && c.performance === lowestPerf,
              })),
            };
          }).filter(item => item !== null);
          
        setEvaluatedActivitiesData(processedData as any[]);
    } catch (error: any) {
        if (error.name !== 'AbortError') {
            toast({ title: 'Error', description: 'An unexpected error occurred.', variant: 'destructive' });
        }
    } finally {
        if (!signal.aborted) {
            setLoading(false);
        }
    }

  }, [studentId, activityIdFromQuery, supabase, toast]);
  
  useEffect(() => {
    const controller = new AbortController();
    fetchStudentAndEvaluations(controller.signal);
    return () => controller.abort();
  }, [fetchStudentAndEvaluations]);
  

  useEffect(() => {
    if (role === 'Student' && user?.id && student && student.userId && student.userId !== user.id) {
      toast({
        title: "Access Denied",
        description: "You can only view your own performance report.",
        variant: "destructive"
      });
      router.replace('/dashboard/my-progress');
    }
  }, [role, user, student, router, toast]);


  const handleExportPdf = async () => {
    if (!student || evaluatedActivitiesData.length === 0) {
      toast({
        title: "Cannot Export PDF",
        description: "No evaluation data is available for this student.",
        variant: "destructive",
      });
      return;
    }
    
    setIsExporting(true);

    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.text("Student Performance Report", 14, 22);
    
    doc.setFontSize(12);
    doc.text(`Student: ${student.name}`, 14, 32);
    doc.text(`Register No: ${student.rollNo}`, 14, 38);

    let yPos = 50;

    if (chartRef.current) {
        try {
            const canvas = await html2canvas(chartRef.current, {
                scale: 2,
                backgroundColor: null,
            });
            const imgData = canvas.toDataURL('image/png');
            const imgProps = doc.getImageProperties(imgData);
            const pdfWidth = doc.internal.pageSize.getWidth();
            const pdfHeight = doc.internal.pageSize.getHeight();
            const imgWidth = pdfWidth - 28;
            const imgHeight = (imgProps.height * imgWidth) / imgProps.width;

            if (yPos + imgHeight > pdfHeight - 20) {
                doc.addPage();
                yPos = 20;
            }

            doc.addImage(imgData, 'PNG', 14, yPos, imgWidth, imgHeight);
            yPos += imgHeight + 10;

        } catch (error) {
            console.error("Error generating chart image:", error);
            toast({
                title: "Chart Export Failed",
                description: "Could not include the chart in the PDF.",
                variant: "destructive",
            });
        }
    }


    evaluatedActivitiesData.forEach((activity) => {
        if (yPos > 250) {
            doc.addPage();
            yPos = 20;
        }

        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(activity.name, 14, yPos);
        yPos += 7;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.text(`Total Score: ${activity.totalAchieved.toFixed(2)}%`, 14, yPos);
        yPos += 5;

        const tableColumn = ["Criterion", "Weightage (%)", "Achieved Score (%)"];
        const tableRows: (string | number)[][] = activity.criteria.map((crit: any) => [
            crit.name,
            `${crit.weightage.toFixed(2)}%`,
            `${crit.achieved.toFixed(2)}%`
        ]);

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: yPos,
            theme: 'grid',
            headStyles: { fillColor: [41, 128, 185] }
        });
        
        yPos = (doc as any).lastAutoTable.finalY + 15;

        if (activity.overallComment) {
             if (yPos > 260) {
                doc.addPage();
                yPos = 20;
            }
            doc.setFontSize(12);
            doc.setFont('helvetica', 'bold');
            doc.text("Overall Comments:", 14, yPos);
            yPos += 7;
            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            const splitComments = doc.splitTextToSize(activity.overallComment, 180);
            doc.text(splitComments, 14, yPos);
            yPos += splitComments.length * 5 + 10;
        }
    });

    doc.save(`PerformanceReport_${student.name.replace(/\s+/g, '_')}.pdf`);
    toast({
        title: "PDF Exported",
        description: `Performance report for ${student.name} has been downloaded.`,
    });
    setIsExporting(false);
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
    return <div className="p-4 text-center">Student not found.</div>;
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
          <CardDescription>{activityIdFromQuery ? `Showing performance for the selected activity.` : `A detailed breakdown of performance across all evaluated activities. Each bar is divided by criteria, showing achieved score within the maximum possible weightage.`}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          {activitiesForChart.length > 0 ? (
            <>
              <div ref={chartRef}>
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
            <Button onClick={handleExportPdf} disabled={isExporting}>
                 {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                 {isExporting ? 'Exporting...' : 'Export as PDF'}
            </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
