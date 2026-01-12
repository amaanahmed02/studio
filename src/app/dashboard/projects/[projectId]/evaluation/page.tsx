
"use client";
import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import type { Activity, Criteria } from '@/types';
import { evaluationLevels } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableCaption } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { PlusCircle, Trash2, ArrowLeft, Save, Lock, Unlock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';


interface AddCriteriaFormProps {
  onAddCriteria: (criteria: Omit<Criteria, 'id'>) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
}

const AddCriteriaForm: React.FC<AddCriteriaFormProps> = ({ onAddCriteria, open, setOpen }) => {
  const [text, setText] = useState('');
  const [weightage, setWeightage] = useState<number | string>('');
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text || weightage === '') {
      toast({ title: "Error", description: "Criteria text and weightage are required.", variant: "destructive" });
      return;
    }
    const numWeightage = Number(weightage);
    if (isNaN(numWeightage) || numWeightage <= 0 || numWeightage > 100) {
      toast({ title: "Error", description: "Weightage must be a number between 1 and 100.", variant: "destructive" });
      return;
    }
    onAddCriteria({ text, weightage: numWeightage, levelDescriptions: {} });
    setText('');
    setWeightage('');
    setOpen(false);
    toast({ title: "Success", description: "Criteria added." });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[525px]">
        <DialogHeader><DialogTitle>Add New Criterion</DialogTitle><DialogDescription>Define a new evaluation criterion for this activity.</DialogDescription></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div>
            <Label htmlFor="criteriaText">Criterion Text</Label>
            <Input id="criteriaText" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g., Clarity of Presentation" />
          </div>
          <div>
            <Label htmlFor="criteriaWeightage">Weightage (%)</Label>
            <Input id="criteriaWeightage" type="number" value={weightage} onChange={(e) => setWeightage(e.target.value)} placeholder="e.g., 20" />
          </div>
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
            <Button type="submit">Add Criterion</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};


export default function EvaluationRubricPage() {
  const params = useParams();
  const projectId = params.projectId as string;
  const activityId = params.activityId as string;
  const { role } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  // Local state for activity and its criteria
  const [activity, setActivity] = useState<Activity | undefined>(undefined);
  const [projectTitle, setProjectTitle] = useState<string>('');
  const [isRubricLocked, setIsRubricLocked] = useState(false);


  useEffect(() => {
    // This component will be refactored to use Supabase later.
  }, [projectId, activityId]);

  const [isAddCriteriaDialogOpen, setIsAddCriteriaDialogOpen] = useState(false);
  const [criteriaToRemove, setCriteriaToRemove] = useState<Criteria | null>(null);

  if (role !== 'Admin' && role !== 'Faculty') {
    if (typeof window !== 'undefined') router.replace(`/dashboard/projects/${projectId}`);
    return <div className="p-4">Access Denied. Only Admins or Faculty can manage rubrics.</div>;
  }

  const handleAddCriteria = (newCriteriaData: Omit<Criteria, 'id'>) => {
    if (!activity) return;
    const newCriterion: Criteria = {
      id: `c${Date.now()}`,
      ...newCriteriaData,
    };
    setActivity(prev => prev ? { ...prev, criteria: [...prev.criteria, newCriterion] } : undefined);
  };

  const handleRemoveCriteria = (criteriaId: string) => {
    if (!activity) return;
    setActivity(prev => prev ? { ...prev, criteria: prev.criteria.filter(c => c.id !== criteriaId) } : undefined);
    setCriteriaToRemove(null);
    toast({ title: "Success", description: "Criterion removed." });
  };
  
  const handleSaveChanges = () => {
    // In a real app, this would send 'activity' state to the backend.
    if(activity){
      // Mock save logic
    }
    toast({ title: "Changes Saved", description: "Rubric updated successfully (mock save)." });
  };


  if (!activity) {
    return <div className="p-4 text-center">Activity not found or loading...</div>;
  }

  const totalWeightage = activity.criteria.reduce((sum, crit) => sum + crit.weightage, 0);

  return (
    <div className="space-y-6">
       <Card className="shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl font-headline text-primary">Evaluation Rubric: {activity.name}</CardTitle>
          <CardDescription>For project: {projectTitle}. Define criteria and evaluation standards for this activity.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
            <Button onClick={() => setIsAddCriteriaDialogOpen(true)} disabled={isRubricLocked} className="w-full sm:w-auto">
              <PlusCircle className="mr-2 h-4 w-4" /> Add Criterion
            </Button>
            <div className="flex items-center space-x-2 self-start sm:self-center">
                <Checkbox id="lockRubric" checked={isRubricLocked} onCheckedChange={(checked) => setIsRubricLocked(Boolean(checked))} />
                <Label htmlFor="lockRubric" className="flex items-center">
                    {isRubricLocked ? <Lock className="mr-2 h-4 w-4" /> : <Unlock className="mr-2 h-4 w-4" />}
                    Lock Rubric
                </Label>
            </div>
          </div>

          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableCaption>
                Total Weightage: {totalWeightage}%. {totalWeightage !== 100 && <span className="text-destructive"> (Should be 100%)</span>}
              </TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">Sl.No.</TableHead>
                  <TableHead>Criteria</TableHead>
                  <TableHead className="w-[100px] text-center">Weightage</TableHead>
                  {evaluationLevels.map(level => (
                    <TableHead key={level.id} className="min-w-[200px] border-l p-3">
                      <p className="font-bold text-foreground">{level.name}</p>
                      <p className="font-normal text-xs text-muted-foreground mt-1">{level.description}</p>
                    </TableHead>
                  ))}
                  {!isRubricLocked && <TableHead className="w-[100px] text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {activity.criteria.length > 0 ? (
                  activity.criteria.map((criterion, index) => (
                    <TableRow key={criterion.id}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell className="font-medium">{criterion.text}</TableCell>
                      <TableCell className="text-center">{criterion.weightage}%</TableCell>
                      {evaluationLevels.map(level => (
                        <TableCell key={level.id} className="border-l"/>
                      ))}
                      {!isRubricLocked && (
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" onClick={() => setCriteriaToRemove(criterion)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={3 + evaluationLevels.length + (isRubricLocked ? 0 : 1)} className="text-center h-24">
                      No criteria added yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
           <CardFooter className="mt-6 flex justify-end">
            <Button onClick={handleSaveChanges} disabled={isRubricLocked}>
                <Save className="mr-2 h-4 w-4" /> Save Changes
            </Button>
          </CardFooter>
        </CardContent>
      </Card>

      <AddCriteriaForm open={isAddCriteriaDialogOpen} setOpen={setIsAddCriteriaDialogOpen} onAddCriteria={handleAddCriteria} />
      
      {criteriaToRemove && (
        <Dialog open={!!criteriaToRemove} onOpenChange={() => setCriteriaToRemove(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Confirm Removal</DialogTitle><DialogDescription>Are you sure you want to remove the criterion "{criteriaToRemove.text}"?</DialogDescription></DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCriteriaToRemove(null)}>Cancel</Button>
              <Button variant="destructive" onClick={() => handleRemoveCriteria(criteriaToRemove.id)}>Remove</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
