

"use client";
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getStudentActivityStatus, getProjectStudentScores, getActivityClassAverages } from '@/data/mock';
import type { Activity, ActivityStatus, Student, Project, SessionType } from '@/types';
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

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  
  const effectiveInstitution = role === 'Admin' ? institution : user?.institution;

  const [activityDetail, setActivityDetail] = useState<{ activityId: string, activityName: string } | null>(null);

  const fetchProjects = useCallback(async () => {
    if (!filtersSet || !effectiveInstitution) {
        setStudioProjects([]);
        return;
    };
    setLoadingProjects(true);
    const { data, error } = await supabase.from('projects').select('*, activities(*)').eq('academicYear', academicYear).eq('session', session).eq('semester', semester).eq('institution', effectiveInstitution);
    if (error) {
        toast({ title: "Error", description: "Could not fetch projects.", variant: "destructive" });
        setStudioProjects([]);
    } else {
        setStudioProjects(data as Project[]);
    }
    setLoadingProjects(false);
  }, [academicYear, session, semester, effectiveInstitution, filtersSet, supabase, toast]);

  const fetchStudents = useCallback(async () => {
    if (!filtersSet || !effectiveInstitution) {
        setStudioStudents([]);
        return;
    };
    setLoadingStudents(true);
    const { data, error } = await supabase.from('students').select('*').eq('academicYear', academicYear).eq('session', session).eq('semester', semester).eq('institution', effectiveInstitution);
    if (error) {
        toast({ title: "Error", description: "Could not fetch students.", variant: "destructive" });
        setStudioStudents([]);
    } else {
        setStudioStudents(data as Student[]);
    }
    setLoadingStudents(false);
  }, [academicYear, session, semester, effectiveInstitution, filtersSet, supabase, toast]);

  useEffect(() => {
    fetchProjects();
    fetchStudents();
  }, [fetchProjects, fetchStudents]);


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

  const projectStudentScores = useMemo(() => {
    if (!selectedProjectId) return null;
    return getProjectStudentScores(selectedProjectId);
  }, [selectedProjectId, studioStudents]); // Depend on studioStudents to re-calculate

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
      const statusInfo = getStudentActivityStatus(student.id, selectedActivity.id);
      return {
        ...student,
        status: statusInfo?.status || 'Pending',
        score: statusInfo?.totalScore
      };
    });
  }, [studioStudents, selectedActivity]);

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
    if (showProjectTotal) {
      exportProjectTotal(format);
    } else {
      exportStudentList(format);
    }
  };

  const exportProjectTotal = async (format: 'pdf' | 'excel') => {
    if (!projectStudentScores) return;
    const { activities, studentData } = projectStudentScores;
    const project = selectedProject;
    if (!project) return;
    
    setIsExporting(true);
    
    const dataForExport = studentData.map(student => {
      const row: any = { 'Roll No': student.rollNo, 'Name': student.name };
      activities.forEach(activity => {
        const score = student.activityScores.find(s => s.activityId === activity.id);
        row[`${activity.name} (/100)`] = score?.rawScore?.toFixed(2) ?? 'N/A';
        row[`${activity.name} (Weighted)`] = score?.weightedScore?.toFixed(2) ?? 'N/A';
      });
      row['PROJECT TOTAL (/100)'] = student.totalProjectScore.toFixed(2);
      return row;
    });

    if (format === 'excel') {
      const worksheet = XLSX.utils.json_to_sheet(dataForExport);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Project Scores');
      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
      saveAs(blob, `Project_Total_Scores_${project.title.replace(/\s+/g, '_')}.xlsx`);
    } else { // PDF
      const doc = new jsPDF({ orientation: 'landscape' });
      doc.text(`Project Total Scores: ${project.title}`, 14, 15);
      
      const head = [['Roll No', 'Name']];
      activities.forEach(act => {
        head[0].push(`${act.name} (/100)`);
        head[0].push(`${act.name} (Weighted)`);
      });
      head[0].push('PROJECT TOTAL (/100)');

      const body = studentData.map(student => {
        const row = [student.rollNo, student.name];
        activities.forEach(activity => {
          const score = student.activityScores.find(s => s.activityId === activity.id);
          row.push(score?.rawScore?.toFixed(2) ?? 'N/A');
          row.push(score?.weightedScore?.toFixed(2) ?? 'NA');
        });
        row.push(student.totalProjectScore.toFixed(2));
        return row;
      });

      autoTable(doc, { head, body, startY: 25 });
      
      let yPos = (doc as any).lastAutoTable.finalY + 10;
      
      // Add charts for each activity
      const chartContainer = document.getElementById('pdf-chart-container');
      if (chartContainer) {
        for (const activity of activities) {
          const chartData = getActivityClassAverages(activity.id, { academicYear, session: session as SessionType, semester, institution: effectiveInstitution! });
          if (!chartData || !chartData.criteriaAverages || chartData.criteriaAverages.length === 0) continue;

          if (yPos > 150) { // Check for page break
              doc.addPage();
              yPos = 20;
          }

          doc.setFontSize(14);
          doc.text(`Class Performance: ${activity.name}`, 14, yPos);
          yPos += 5;
          doc.setFontSize(11);
          doc.setTextColor(100);
          doc.text(`Class Average: ${chartData.classAverage}%`, 14, yPos);
          yPos += 8;
          
          chartContainer.innerHTML = '';
          const chartElement = document.createElement('div');
          chartElement.style.width = '800px';
          chartElement.style.height = '450px';
          chartElement.style.backgroundColor = 'white';
          chartElement.style.padding = '1rem';
          chartContainer.appendChild(chartElement);
          
          const tempRoot = createRoot(chartElement);
          tempRoot.render(<CriteriaPerformanceChart data={chartData.criteriaAverages} />);
          
          await new Promise(resolve => setTimeout(resolve, 500)); // Wait for render
          
          try {
              const canvas = await html2canvas(chartElement, { scale: 1.5 });
              const imgData = canvas.toDataURL('image/png');
              const imgWidth = 280;
              const imgHeight = (canvas.height * imgWidth) / canvas.width;
              doc.addImage(imgData, 'PNG', 14, yPos, imgWidth, imgHeight);
              yPos += imgHeight + 15;
          } catch(e) {
              console.error("Error rendering chart to canvas", e);
          }
           tempRoot.unmount();
        }
        chartContainer.innerHTML = ''; // Clean up
      }

      doc.save(`Project_Total_Scores_${project.title.replace(/\s+/g, '_')}.pdf`);
    }

    setIsExporting(false);
    toast({ title: "Export Successful", description: `Project total scores have been exported.` });
  };

  const exportStudentList = (format: 'pdf' | 'excel') => {
    if (!selectedActivity || filteredStudentList.length === 0) return;
    setIsExporting(true);

    const dataForExport = filteredStudentList.map((student, index) => ({
      'Sl. No.': index + 1,
      'Roll No.': student.rollNo,
      'Student Name': student.name,
      'Score': student.score !== undefined ? `${student.score.toFixed(2)}%` : 'N/A',
      'Status': student.status,
    }));

    if (format === 'excel') {
      const worksheet = XLSX.utils.json_to_sheet(dataForExport);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Student List');
      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
      saveAs(blob, `Student_List_${selectedActivity.name.replace(/\s+/g, '_')}.xlsx`);
    } else { // PDF
      const doc = new jsPDF();
      doc.text(`Student List for: ${selectedActivity.name}`, 14, 15);
      doc.text(`Project: ${selectedProject?.title}`, 14, 22);

      autoTable(doc, {
        head: [['Sl. No.', 'Roll No.', 'Student Name', 'Score', 'Status']],
        body: dataForExport.map(Object.values),
        startY: 30,
      });

      doc.save(`Student_List_${selectedActivity.name.replace(/\s+/g, '_')}.pdf`);
    }
    setIsExporting(false);
    toast({ title: "Export Successful", description: `Student list for ${selectedActivity.name} has been exported.` });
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
               projectStudentScores ? (
                  <>
                    <div className="flex justify-end gap-2 mb-4">
                        <Button variant="outline" size="sm" onClick={() => handleExport('pdf')} disabled={isExporting}>
                          {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <FileDown className="mr-2 h-4 w-4"/>}
                          Export PDF
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleExport('excel')} disabled={isExporting}>
                           {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <FileDown className="mr-2 h-4 w-4"/>}
                           Export Excel
                        </Button>
                    </div>
                    <ProjectTotalScores data={projectStudentScores} onViewActivityDetails={(activityId, activityName) => setActivityDetail({ activityId, activityName })} />
                  </>
               ) : (
                  <div className="text-center py-10">Loading project scores...</div>
               )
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

    useEffect(() => {
        if (open) {
            // This logic will need to be migrated to Supabase
            const data = getActivityClassAverages(activityId, studioFilters);
            setChartData(data);
        }
    }, [open, activityId, studioFilters]);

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

    
