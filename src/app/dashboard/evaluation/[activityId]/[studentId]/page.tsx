
"use client";
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import type { Activity, Student, StudentEvaluation, CriteriaEvaluation, EvaluationLevelId, ActivityStatus } from '@/types';
import { evaluationLevels } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Save, UserCircle, Calculator, Check, Circle, FileDown, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const MAX_SCORE_PER_CRITERIA = Math.max(...evaluationLevels.map(l => l.score));

export default function StudentEvaluationPage() {
  const params = useParams();
  const router = useRouter();
  const { user, role } = useAuth();
  const { toast } = useToast();

  const activityId = params.activityId as string;
  const studentId = params.studentId as string;

  const [activity, setActivity] = useState<Activity | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [evaluation, setEvaluation] = useState<Partial<StudentEvaluation>>({});
  const [status, setStatus] = useState<ActivityStatus['status']>('In Progress');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (role && role !== 'Admin' && role !== 'Faculty') {
      router.replace('/dashboard');
      return;
    }
    setLoading(false);
  }, [role, router]);

  const totalScore = useMemo(() => {
    if (!activity || !evaluation.criteriaEvaluations) return 0;
    
    const calculatedScore = activity.criteria.reduce((total, criterion) => {
        const critEval = evaluation.criteriaEvaluations?.find(ce => ce.criteriaId === criterion.id);
        if (critEval && MAX_SCORE_PER_CRITERIA > 0) {
            const weightedScore = (critEval.score / MAX_SCORE_PER_CRITERIA) * criterion.weightage;
            return total + weightedScore;
        }
        return total;
    }, 0);
    
    return parseFloat(calculatedScore.toFixed(2));
  }, [activity, evaluation.criteriaEvaluations]);

  useEffect(() => {
    setEvaluation(prev => ({...prev, totalScore: totalScore }));
  }, [totalScore]);

  if (loading) {
    return (
        <div className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="ml-3">Loading evaluation details...</p>
        </div>
    );
  }

  if (role && role !== 'Admin' && role !== 'Faculty') {
    return <div className="p-4">Access Denied. Redirecting...</div>;
  }

  if (!activity || !student) {
    return <div className="p-4 text-center text-muted-foreground">Evaluation data not available. Please connect a backend to load data.</div>;
  }
  
  const handleEvaluationChange = (criteriaId: string, levelId: EvaluationLevelId) => {
    const level = evaluationLevels.find(l => l.id === levelId);
    if (!level) return;

    const newCriteriaEvals = [...(evaluation.criteriaEvaluations || [])];
    const existingCritIndex = newCriteriaEvals.findIndex(ce => ce.criteriaId === criteriaId);
    
    const newEval: CriteriaEvaluation = {
      criteriaId,
      evaluationLevelId: levelId,
      score: level.score
    };

    if (existingCritIndex > -1) {
      newCriteriaEvals[existingCritIndex] = newEval;
    } else {
      newCriteriaEvals.push(newEval);
    }
    
    setEvaluation(prev => ({ ...prev, criteriaEvaluations: newCriteriaEvals }));
  };

  const handleSave = async () => {
    toast({
        title: "Not Implemented",
        description: "Saving evaluations requires a backend connection.",
        variant: "destructive"
    });
  };

  const handleExportPdf = () => {
    toast({
        title: "Not Implemented",
        description: "Exporting requires a backend connection.",
        variant: "destructive"
    });
  };
  
  const allCriteriaSelected = activity.criteria.length === (evaluation.criteriaEvaluations?.length || 0);

  return (
    <div className="space-y-6">
      <Card className="shadow-xl">
        <CardHeader>
          <div className="flex flex-col md:flex-row justify-between items-start gap-4">
            <div className="flex-1">
              <CardTitle className="text-2xl font-headline text-primary">Evaluating: {activity.name}</CardTitle>
              <CardDescription>Click on a cell in each row to assign a rating. The score will be calculated automatically.</CardDescription>
            </div>
            <div className="text-left md:text-right p-3 rounded-lg border bg-muted w-full md:w-auto md:min-w-[250px]">
                <div className="flex items-start gap-2 mb-2">
                    <UserCircle className="h-6 w-6 text-muted-foreground mt-1"/>
                    <div>
                        <p className="font-semibold">{student.name}</p>
                        <p className="text-sm text-muted-foreground">Register No: {student.rollNo}</p>
                    </div>
                </div>
                <div className="flex items-start gap-2 text-primary font-bold">
                    <Calculator className="h-6 w-6 mt-1" />
                    <div>
                       <p className="text-sm">Total Score:</p>
                       <p className="text-2xl">{allCriteriaSelected ? `${evaluation.totalScore}%` : 'N/A'}</p>
                    </div>
                </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="w-full overflow-x-auto rounded-lg border">
            <Table className="min-w-[1600px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="sticky left-0 bg-card w-[300px] min-w-[300px] border-r align-top p-3 z-10">
                    Criteria
                  </TableHead>
                  {evaluationLevels.map(level => (
                    <TableHead key={level.id} className="w-[200px] min-w-[200px] border-r align-top p-3">
                      <p className="font-bold text-foreground">{level.name}</p>
                      <p className="font-normal text-xs text-muted-foreground mt-1">{level.description}</p>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {activity.criteria.map(criterion => {
                  const selectedLevelId = evaluation.criteriaEvaluations?.find(ce => ce.criteriaId === criterion.id)?.evaluationLevelId;
                  return (
                    <TableRow key={criterion.id} className="hover:bg-transparent">
                      <TableCell className="sticky left-0 bg-card font-medium align-top border-r p-3">
                        <p className="font-semibold text-primary">{criterion.text}</p>
                        <p className="text-xs text-muted-foreground mt-1">({criterion.weightage}%)</p>
                        {criterion.subText && (
                          <ul className="mt-2 space-y-1.5">
                            {criterion.subText.split('\n').filter(line => line.trim() !== '').map((line, i) => (
                                <li key={i} className="flex items-start gap-2">
                                    <Circle className="h-2 w-2 mt-[5px] flex-shrink-0 fill-current text-muted-foreground" />
                                    <span className="text-xs text-muted-foreground whitespace-pre-wrap break-words">{line.replace(/^-/, '').trim()}</span>
                                </li>
                            ))}
                          </ul>
                        )}
                      </TableCell>
                      {evaluationLevels.map(level => (
                        <TableCell 
                            key={level.id} 
                            onClick={() => handleEvaluationChange(criterion.id, level.id)}
                            className={cn(
                                "relative p-3 border-r align-top cursor-pointer hover:bg-accent/50 focus:outline-none focus:ring-2 focus:ring-ring focus:z-10 transition-all duration-150 text-xs",
                                selectedLevelId === level.id && "bg-primary/20 hover:bg-primary/30"
                            )}
                            tabIndex={0}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleEvaluationChange(criterion.id, level.id)}}
                        >
                           
                            <p className="whitespace-pre-wrap">{criterion.levelDescriptions[level.id] || ''}</p>
                            {selectedLevelId === level.id && <Check className="absolute top-3 right-3 h-5 w-5 text-primary flex-shrink-0 ml-2"/>}
                        </TableCell>
                      ))}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="space-y-2">
                <Label htmlFor="overallComment">Overall Comments</Label>
                <Textarea 
                    id="overallComment" 
                    placeholder="Provide summary feedback..." 
                    rows={5}
                    value={evaluation.overallComment || ''}
                    onChange={(e) => setEvaluation(prev => ({...prev, overallComment: e.target.value}))}
                />
             </div>
              <div className="space-y-2">
                <Label htmlFor="status">Activity Status for Student</Label>
                <Select value={status} onValueChange={(val) => setStatus(val as ActivityStatus['status'])}>
                    <SelectTrigger id="status"><SelectValue/></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Pending">Pending</SelectItem>
                        <SelectItem value="In Progress">In Progress</SelectItem>
                        <SelectItem value="Completed">Completed</SelectItem>
                    </SelectContent>
                </Select>
                 <p className="text-xs text-muted-foreground">Set the current status of this activity for this student. Saving the evaluation will update the status automatically.</p>
              </div>
          </div>

        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row justify-end gap-2 border-t pt-6">
            <Button variant="outline" onClick={handleExportPdf}>
                <FileDown className="mr-2 h-4 w-4" /> Export as PDF
            </Button>
            <Button onClick={handleSave}>
                <Save className="mr-2 h-4 w-4" /> Save Evaluation
            </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
