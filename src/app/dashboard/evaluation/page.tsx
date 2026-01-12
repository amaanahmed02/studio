
"use client";
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { Activity, ActivityStatus, Student, Project, SessionType, Criteria, CriteriaEvaluation } from '@/types';
import { evaluationLevels } from '@/types';
import { ClipboardCheck, CheckCircle, Clock, Edit, UserCheck, Folder, Activity as ActivityIcon, FileDown, BarChart2, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { Label } from '@/components/ui/label';
import { useFilters } from '@/contexts/FilterContext';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import ProjectTotalScores from '@/components/charts/ProjectTotalScores';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import CriteriaPerformanceChart from '@/components/charts/CriteriaPerformanceChart';
import html2canvas from 'html2canvas';
import { createRoot } from 'react-dom/client';
import { createClient } from '@/lib/supabase/client';


type StatusFilter = ActivityStatus['status'] | 'All';

export default function EvaluationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const supabase = createClient();
  
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(searchParams.get('projectId'));
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(searchParams.get('activityId'));
  
  const { user, role } = useAuth();
  const { academicYear, session, semester, institution, filtersSet } = useFilters();

  const [studioProjects, setStudioProjects] = useState<Project[]>([]);
  const [studioStudents, setStudioStudents] = useState<Student[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [studentStatuses, setStudentStatuses] = useState<ActivityStatus[]>([]);
  
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  
  const effectiveInstitution = role === 'Admin' ? institution : user?.institution;

  const [activityDetail, setActivityDetail] = useState<{ activityId: string, activityName: string } | null>(null);

  const fetchProjects = useCallback(async (signal: AbortSignal) => {
    if (!filtersSet || !effectiveInstitution) {
        setStudioProjects([]);
        return;
    };
    setLoadingProjects(true);
    try {
        const { data, error } = await supabase.from('projects').select('*, activities(*)').eq('academicYear', academicYear).eq('session', session).eq('semester', semester).eq('institution', effectiveInstitution).abortSignal(signal);
        if (signal.aborted) return;
        if (error) {
            if (error.name !== 'AbortError') {
              toast({ title: "Error", description: "Could not fetch projects.", variant: "destructive" });
            }
            setStudioProjects([]);
        } else {
            setStudioProjects(data as Project[]);
        }
    } catch(error: any) {
        if (error.name !== 'AbortError') {
             toast({ title: "Error", description: "Could not fetch projects.", variant: "destructive" });
        }
    } finally {
      if (!signal.aborted) {
        setLoadingProjects(false);
      }
    }
  }, [academicYear, session, semester, effectiveInstitution, filtersSet, supabase, toast]);

  const fetchStudents = useCallback(async (signal: AbortSignal) => {
    if (!filtersSet || !effectiveInstitution) {
        setStudioStudents([]);
        return;
    };
    setLoadingStudents(true);
    try {
        const { data, error } = await supabase.from('students').select('*').eq('academicYear', academicYear).eq('session', session).eq('semester', semester).eq('institution', effectiveInstitution).abortSignal(signal);
        if (signal.aborted) return;
        if (error) {
            if (error.name !== 'AbortError') {
              toast({ title: "Error", description: "Could not fetch students.", variant: "destructive" });
            }
            setStudioStudents([]);
        } else {
            setStudioStudents(data as Student[]);
        }
    } catch (error: any) {
        if (error.name !== 'AbortError') {
            toast({ title: "Error", description: "Could not fetch students.", variant: "destructive" });
        }
    } finally {
        if (!signal.aborted) {
            setLoadingStudents(false);
        }
    }
  }, [academicYear, session, semester, effectiveInstitution, filtersSet, supabase, toast]);

  const fetchStatuses = useCallback(async (signal: AbortSignal) => {
    if (!selectedActivityId || selectedActivityId === 'project-total' || studioStudents.length === 0) {
      setStudentStatuses([]);
      return;
    }
    const studentIds = studioStudents.map(s => s.id);
    try {
        const { data, error } = await supabase
          .from('activity_statuses')
          .select('*')
          .eq('activityId', selectedActivityId)
          .in('studentId', studentIds)
          .abortSignal(signal);

        if (signal.aborted) return;

        if (error) {
            if (error.name !== 'AbortError') {
              toast({ title: 'Error', description: 'Could not fetch student statuses.', variant: 'destructive'});
            }
            setStudentStatuses([]);
        } else {
            setStudentStatuses(data);
        }
    } catch (error: any) {
        if (error.name !== 'AbortError') {
            toast({ title: 'Error', description: 'Could not fetch student statuses.', variant: 'destructive'});
        }
    }
  }, [selectedActivityId, studioStudents, supabase, toast]);

  useEffect(() => {
    const controller = new AbortController();
    fetchProjects(controller.signal);
    fetchStudents(controller.signal);
    return () => controller.abort();
  }, [fetchProjects, fetchStudents]);

  useEffect(() => {
    const controller = new AbortController();
    fetchStatuses(controller.signal);
    return () => controller.abort();
  }, [fetchStatuses]);


  useEffect(() => {
    if (role && role !== 'Admin' && role !== 'Faculty') {
      router.replace('/dashboard');
    }
  }, [role, router]);

  useEffect(() => {
    const projectId = searchParams.get('projectId');
    const activityId = searchParams.get('activityId');
    setSelectedProjectId(projectId);
    setSelectedActivityId(activityId);
  }, [searchParams]);

  if (role !== 'Admin' && role !== 'Faculty') {
    return <div className="p-4">Access Denied. Only Admins or Faculty can view this page.</div>;
  }
  
  const handleProjectOrActivitySelection = (type: 'project' | 'activity', id: string) => {
    const currentParams = new URLSearchParams(searchParams.toString());
    
    if (type === 'project') {
      currentParams.set('projectId', id);
      // Automatically select 'project-total' when a new project is chosen
      currentParams.set('activityId', 'project-total'); 
      router.push(`/dashboard/evaluation?${currentParams.toString()}`);
    } else { // activity
      currentParams.set('activityId', id);
      router.push(`/dashboard/evaluation?${currentParams.toString()}`);
    }
  };

  const selectedProject = useMemo(() => {
      if (!selectedProjectId) return null;
      return studioProjects.find(p => p.id === selectedProjectId) || null;
  }, [selectedProjectId, studioProjects]);

  const projectActivities = useMemo(() => {
      if (!selectedProject) return [];
      return selectedProject.activities;
  }, [selectedProject]);
  
  const selectedActivity = useMemo(() => {
    if(!selectedActivityId || selectedActivityId === 'project-total') return null;
    return projectActivities.find(a => a.id === selectedActivityId) || null;
  }, [selectedActivityId, projectActivities]);

  const studentListWithStatus = useMemo(() => {
    if (!selectedActivity) return [];
    
    return studioStudents.map(student => {
      const statusInfo = studentStatuses.find(s => s.studentId === student.id);
      return {
        ...student,
        status: statusInfo?.status || 'Pending',
        score: statusInfo?.totalScore
      };
    });
  }, [studioStudents, selectedActivity, studentStatuses]);

  const filteredStudentList = useMemo(() => {
    if (statusFilter === 'All') return studentListWithStatus;
    return studentListWithStatus.filter(s => s.status === statusFilter);
  }, [studentListWithStatus, statusFilter]);
  
  const statusButtons: { label: StatusFilter, icon?: React.ElementType }[] = [
    { label: 'All' },
    { label: 'Completed', icon: CheckCircle },
    { label: 'In Progress', icon: Clock },
    { label: 'Pending' }
  ];

  const showProjectTotal = selectedActivityId === 'project-total';
  
  const handleExport = (format: 'pdf' | 'excel') => {
    // This will need to be refactored for Supabase
    // exportProjectTotal(format);
    // exportStudentList(format);
  };
  
  return (
    <>
      <div className="space-y-6">
        <Card className="shadow-xl">
          <CardHeader className="bg-accent/50 p-6">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1 space-y-2">
                  <CardTitle className="text-2xl font-bold text-accent-foreground flex items-center">
                      <UserCheck className="mr-3 h-6 w-6" /> Student Evaluation
                  </CardTitle>
                  <CardDescription className="text-accent-foreground/80">
                      Begin by selecting a project and its corresponding activity to access detailed student progress, review submissions, and carry out structured evaluations.
                  </CardDescription>
                   <div className="pt-4 flex flex-col md:flex-row gap-4">
                      <div className="space-y-2 flex-1">
                        <Label htmlFor="project-select" className="flex items-center text-sm font-medium">
                          <Folder className="mr-2 h-4 w-4" /> Select Project
                        </Label>
                        <Select onValueChange={(id) => handleProjectOrActivitySelection('project', id)} value={selectedProjectId || ""} disabled={!filtersSet || loadingProjects}>
                          <SelectTrigger id="project-select" className="w-full bg-background">
                            <SelectValue placeholder={loadingProjects ? "Loading projects..." : "Choose a project..."} />
                          </SelectTrigger>
                          <SelectContent>
                            {studioProjects.map(project => (
                              <SelectItem key={project.id} value={project.id}>
                                {project.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                       <div className="space-y-2 flex-1">
                        <Label htmlFor="activity-select" className="flex items-center text-sm font-medium">
                          <ActivityIcon className="mr-2 h-4 w-4" /> Select Activity
                        </Label>
                        <Select onValueChange={(id) => handleProjectOrActivitySelection('activity', id)} value={selectedActivityId || ""} disabled={!selectedProjectId}>
                          <SelectTrigger id="activity-select" className="w-full bg-background">
                            <SelectValue placeholder="Choose an activity..." />
                          </SelectTrigger>
                          <SelectContent>
                             <SelectItem value="project-total">PROJECT TOTAL</SelectItem>
                             {projectActivities.map(activity => (
                                  <SelectItem key={activity.id} value={activity.id}>{activity.name}</SelectItem>
                             ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
              </div>
               <div className="flex-shrink-0">
                   <Image 
                      src="/images/Evaluation.png"
                      alt="Teacher evaluating student's work"
                      width={200}
                      height={160}
                      className="hidden md:block rounded-md"
                   />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            {!filtersSet ? (
               <div className="text-center py-10">
                <ClipboardCheck className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="mt-4 text-lg text-muted-foreground">
                  Please select all filters to continue.
                </p>
              </div>
            ) : !selectedProjectId ? (
               <div className="text-center py-10">
                <ClipboardCheck className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="mt-4 text-lg text-muted-foreground">
                  Please select a project to view evaluations.
                </p>
              </div>
            ) : showProjectTotal ? (
              <div className="text-center py-10">Project Total View - Needs Supabase implementation</div>
            ) : selectedActivity ? (
              loadingStudents ? (
                <div className="flex items-center justify-center py-10">
                   <Loader2 className="h-8 w-8 animate-spin text-primary" />
                   <p className="ml-3">Loading students...</p>
                </div>
              ) : (
              <div className="mt-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                    <div>
                      <h3 className="text-lg font-semibold">Student List for: <span className="text-primary">{selectedActivity.name}</span></h3>
                      <p className="text-sm text-muted-foreground">Project: {selectedProject?.title}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleExport('pdf')} disabled={isExporting}>
                        {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <FileDown className="mr-2 h-4 w-4"/>}
                        Export PDF
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleExport('excel')} disabled={isExporting}>
                        {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <FileDown className="mr-2 h-4 w-4"/>}
                        Export Excel
                      </Button>
                    </div>
                </div>
                 <div className="flex items-center justify-end gap-1 p-1 rounded-md bg-muted mb-4">
                    {statusButtons.map(({ label }) => (
                        <Button 
                            key={label} 
                            variant={statusFilter === label ? "default" : "ghost"} 
                            size="sm"
                            onClick={() => setStatusFilter(label)}
                            className={cn("h-8 px-3", statusFilter === label && "shadow-sm")}
                        >
                          {label}
                        </Button>
                    ))}
                </div>
                <div className="overflow-x-auto rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[80px]">Sl. No.</TableHead>
                        <TableHead>Roll No.</TableHead>
                        <TableHead>Student Name</TableHead>
                        <TableHead className="text-center">Score</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredStudentList.length > 0 ? (
                        filteredStudentList.map((student, index) => (
                          <TableRow key={student.id}>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell>{student.rollNo}</TableCell>
                            <TableCell className="font-medium">{student.name}</TableCell>
                            <TableCell className="text-center">
                              {student.score !== undefined && student.score !== null ? `${student.score.toFixed(2)}%` : <span className="text-muted-foreground">N/A</span>}
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant={student.status === 'Completed' ? 'default' : student.status === 'In Progress' ? 'secondary' : 'outline'} className="capitalize">
                                 {student.status === 'Completed' ? <CheckCircle className="mr-1 h-3 w-3" /> : <Clock className="mr-1 h-3 w-3" />}
                                  {student.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <Button asChild style={{ backgroundColor: '#ff751f', color: 'white' }}>
                                <Link href={`/dashboard/evaluation/${selectedActivityId}/${student.id}`}>
                                  <Edit className="mr-2 h-4 w-4" /> Evaluate
                                </Link>
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center h-24">
                            No students match the current filter.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
              )
            ) : (
              <div className="text-center py-10">
                <ClipboardCheck className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="mt-4 text-lg text-muted-foreground">
                  Please select an activity.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
        
        {activityDetail && filtersSet && effectiveInstitution && (
           <ActivityDetailDialog
              open={!!activityDetail}
              onOpenChange={() => setActivityDetail(null)}
              activityId={activityDetail.activityId}
              activityName={activityDetail.activityName}
              studioFilters={{ academicYear, session: session as SessionType, semester, institution: effectiveInstitution }}
          />
        )}
      </div>
      <div id="pdf-chart-container" className="fixed top-[-9999px] left-[-9999px] z-[-1]"></div>
    </>
  );
}

interface ActivityDetailDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    activityId: string;
    activityName: string;
    studioFilters: { academicYear: string; session: SessionType; semester: string; institution: string; };
}

function ActivityDetailDialog({ open, onOpenChange, activityId, activityName, studioFilters }: ActivityDetailDialogProps) {
    const [chartData, setChartData] = useState<any>(null);
    const supabase = createClient();
    const { toast } = useToast();

    useEffect(() => {
        if (!open) return;
        
        const controller = new AbortController();
        const signal = controller.signal;

        const fetchChartData = async () => {
            try {
                const studentsPromise = supabase.from('students').select('id').match(studioFilters).abortSignal(signal);
                const activityPromise = supabase.from('activities').select('criteria').eq('id', activityId).abortSignal(signal).single();

                const [{ data: students, error: studentsError }, { data: activity, error: activityError }] = await Promise.all([studentsPromise, activityPromise]);

                if (signal.aborted) return;
                
                if (studentsError || activityError || !students || !activity || students.length === 0 || activity.criteria.length === 0) {
                    if (studentsError && studentsError.name !== 'AbortError') throw studentsError;
                    if (activityError && activityError.name !== 'AbortError') throw activityError;
                    setChartData({ criteriaAverages: [], classAverage: 0 });
                    return;
                }

                const studentIds = students.map(s => s.id);
                const { data: evaluations, error: evaluationsError } = await supabase
                    .from('evaluations')
                    .select('totalScore, criteriaEvaluations')
                    .eq('activityId', activityId)
                    .in('studentId', studentIds)
                    .abortSignal(signal);

                if (signal.aborted) return;

                if (evaluationsError) {
                    if (evaluationsError.name !== 'AbortError') {
                      toast({ title: "Error", description: "Failed to fetch evaluation data for chart.", variant: 'destructive'});
                    }
                    setChartData({ criteriaAverages: [], classAverage: 0 });
                    return;
                }

                let totalActivityScore = 0;
                const criteriaTotals: Record<string, { totalAchieved: number; count: number }> = {};
                (activity.criteria as Criteria[]).forEach(c => {
                    criteriaTotals[c.id] = { totalAchieved: 0, count: 0 };
                });

                evaluations.forEach(evaluation => {
                    totalActivityScore += evaluation.totalScore || 0;
                    (evaluation.criteriaEvaluations as CriteriaEvaluation[]).forEach(critEval => {
                        const criterion = (activity.criteria as Criteria[]).find(c => c.id === critEval.criteriaId);
                        if (criterion && criterion.weightage > 0) {
                            const maxScore = Math.max(...evaluationLevels.map(l => l.score));
                            const achievedPercentage = (critEval.score / maxScore) * 100;
                            if (criteriaTotals[critEval.criteriaId]) {
                                criteriaTotals[critEval.criteriaId].totalAchieved += achievedPercentage;
                                criteriaTotals[critEval.criteriaId].count += 1;
                            }
                        }
                    });
                });

                const classAverageScore = evaluations.length > 0 ? totalActivityScore / evaluations.length : 0;
                
                const criteriaAverages = (activity.criteria as Criteria[]).map(criterion => {
                    const total = criteriaTotals[criterion.id];
                    const average = total && total.count > 0 ? total.totalAchieved / total.count : 0;
                    return { name: criterion.text, performance: parseFloat(average.toFixed(2)) };
                });

                setChartData({ activityName: activityName, classAverage: parseFloat(classAverageScore.toFixed(2)), criteriaAverages });
            } catch (error: any) {
                 if (error.name !== 'AbortError') {
                    toast({ title: "Error", description: "Failed to fetch chart data.", variant: 'destructive'});
                 }
            }
        };
        fetchChartData();

        return () => {
            controller.abort();
        }
    }, [open, activityId, activityName, studioFilters, supabase, toast]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Class Performance: {activityName}</DialogTitle>
                    <DialogDescription>
                        This chart shows the average class performance for each evaluation criterion in this activity.
                        {chartData && (
                            <span className="font-bold text-primary ml-2">Class Average: {chartData.classAverage}%</span>
                        )}
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    {chartData && chartData.criteriaAverages.length > 0 ? (
                        <CriteriaPerformanceChart data={chartData.criteriaAverages} />
                    ) : (
                        <div className="h-80 flex items-center justify-center text-muted-foreground">
                           {chartData === null ? 'Loading chart data...' : 'No evaluation data available to display for this activity.'}
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
