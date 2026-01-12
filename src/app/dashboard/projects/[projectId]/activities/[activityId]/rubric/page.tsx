
"use client";
import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import type { Activity, Criteria } from '@/types';
import { evaluationLevels, bloomsLevels } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableCaption } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { PlusCircle, Trash2, Save, Lock, Unlock, Edit, Circle, Check, AlertTriangle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';


export default function ManageRubricPage() {
  const params = useParams();
  const projectId = params.projectId as string;
  const activityId = params.activityId as string;
  const { role } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const supabase = createClient();

  const [activity, setActivity] = useState<Activity | null>(null);
  const [projectTitle, setProjectTitle] = useState<string>('');
  const [isRubricLocked, setIsRubricLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [isAddOrEditFormOpen, setIsAddOrEditFormOpen] = useState(false);
  const [criterionToEdit, setCriterionToEdit] = useState<Criteria | null>(null);
  const [criteriaToRemove, setCriteriaToRemove] = useState<Criteria | null>(null);
  
  const totalWeightage = activity?.criteria.reduce((sum, crit) => sum + Number(crit.weightage), 0) || 0;

  useEffect(() => {
    if (role && role !== 'Admin' && role !== 'Faculty') {
      router.replace(`/dashboard/projects/${projectId}`);
    }
  }, [role, router, projectId]);
  
  useEffect(() => {
    const fetchActivityData = async () => {
        if (!activityId || !projectId) return;
        setLoading(true);
        const { data: activityData, error: activityError } = await supabase.from('activities').select('*').eq('id', activityId).single();
        const { data: projectData, error: projectError } = await supabase.from('projects').select('title').eq('id', projectId).single();

        if (activityError || projectError) {
            toast({title: "Error", description: "Could not fetch activity or project data.", variant: "destructive"});
        } else {
            setActivity(activityData as Activity);
            setProjectTitle(projectData.title);
        }
        setLoading(false);
    };
    fetchActivityData();
  }, [projectId, activityId, supabase, toast]);

  const handleOpenAddForm = () => {
    setCriterionToEdit(null);
    setIsAddOrEditFormOpen(true);
  };

  const handleOpenEditForm = (criterion: Criteria) => {
    setCriterionToEdit(criterion);
    setIsAddOrEditFormOpen(true);
  };
  
  const handleSaveCriterion = (criterionData: Criteria) => {
    if (!activity) return;

    if (criterionToEdit) { // It's an update
      const updatedCriteria = activity.criteria.map(c => c.id === criterionData.id ? criterionData : c);
      setActivity(prev => prev ? { ...prev, criteria: updatedCriteria } : null);
      toast({ title: "Success", description: "Criterion updated. Save changes to finalize." });
    } else { // It's a new criterion
      setActivity(prev => prev ? { ...prev, criteria: [...prev.criteria, criterionData] } : null);
      toast({ title: "Success", description: "New criterion added. Save changes to finalize." });
    }
  };
  
  const handleRemoveCriteria = (criteriaId: string) => {
    if (!activity) return;
    setActivity(prev => prev ? { ...prev, criteria: prev.criteria.filter(c => c.id !== criteriaId) } : null);
    setCriteriaToRemove(null);
    toast({ title: "Success", description: "Criterion removed." });
  };
  
  const handleSaveChanges = async () => {
    if(!activity){
      return;
    }
    if (totalWeightage !== 100) {
      toast({ title: "Invalid Weightage", description: "Total weightage for all criteria must be exactly 100%.", variant: "destructive" });
      return;
    }
    
    const { error } = await supabase.from('activities').update({ criteria: activity.criteria }).eq('id', activity.id);

    if (error) {
        toast({ title: "Changes Not Saved", description: `Failed to update rubric: ${error.message}`, variant: "destructive" });
    } else {
        toast({ title: "Changes Saved", description: "Rubric updated successfully." });
        router.push(`/dashboard/projects/${projectId}`);
    }
  };

  if (loading) {
    return (
        <div className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="ml-3">Loading rubric editor...</p>
        </div>
    );
  }

  if (!activity) {
    return <div className="p-4 text-center">Activity not found or loading...</div>;
  }

  return (
    <div className="space-y-6">
       <Card className="shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl font-headline text-primary">Manage Rubric: {activity.name}</CardTitle>
          <CardDescription>For project: {projectTitle}. Add, edit, or remove criteria for this activity's rubric.</CardDescription>
        </CardHeader>
        <CardContent>
          {totalWeightage !== 100 && (
              <div className="mb-4 p-3 rounded-md bg-red-100 dark:bg-red-900/30 border border-red-400/50">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400 flex-shrink-0" />
                  <div>
                    <p className="font-semibold text-red-800 dark:text-red-300">Weightage Mismatch</p>
                    <p className="text-sm text-red-700 dark:text-red-400">
                      The total weightage is currently {totalWeightage}%. It must be exactly 100% for correct evaluation.
                    </p>
                  </div>
                </div>
              </div>
          )}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
            <div className="flex gap-2">
                <Button onClick={handleOpenAddForm} disabled={isRubricLocked}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Criterion
                </Button>
            </div>
            <div className="flex items-center space-x-2 self-start sm:self-center">
                <Checkbox id="lockRubric" checked={isRubricLocked} onCheckedChange={(checked) => setIsRubricLocked(Boolean(checked))} />
                <Label htmlFor="lockRubric" className="flex items-center">
                    {isRubricLocked ? <Lock className="mr-2 h-4 w-4" /> : <Unlock className="mr-2 h-4 w-4" />}
                    Lock Rubric
                </Label>
            </div>
          </div>

          <div className="overflow-x-auto rounded-md border">
            <Table className="min-w-[1200px]">
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[50px] align-middle">Sl.No.</TableHead>
                        {!isRubricLocked && <TableHead className="w-[120px] text-center align-middle border-l">Actions</TableHead>}
                        <TableHead className="sticky left-0 bg-card min-w-[300px] align-middle border-l z-10">Criteria</TableHead>
                        <TableHead className="w-[250px] align-middle border-l">Bloom's Level</TableHead>
                        <TableHead className="w-[100px] text-center align-middle border-l">Weightage</TableHead>
                        {evaluationLevels.map(level => (
                            <TableHead key={level.id} className="min-w-[250px] border-l p-3 align-top">
                                <p className="font-bold text-foreground">{level.name}</p>
                            </TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {activity.criteria.length > 0 ? (
                    activity.criteria.map((criterion, index) => {
                      const bloom = bloomsLevels.find(b => b.name === criterion.bloomsLevel);
                      return (
                        <TableRow key={criterion.id}>
                            <TableCell className="align-middle">{index + 1}</TableCell>
                            {!isRubricLocked && (
                                <TableCell className="text-center align-middle border-l">
                                    <Button variant="ghost" size="icon" title="Edit Criterion" onClick={() => handleOpenEditForm(criterion)}>
                                      <Edit className="h-4 w-4 text-primary" />
                                    </Button>
                                    <Button variant="ghost" size="icon" title="Remove Criterion" onClick={() => setCriteriaToRemove(criterion)}>
                                        <Trash2 className="h-4 w-4" style={{ color: '#ff3131' }} />
                                    </Button>
                                </TableCell>
                            )}
                            <TableCell className="sticky left-0 bg-card font-medium align-top border-l p-3">
                                <p className="font-semibold text-primary">{criterion.text}</p>
                                {criterion.subText && (
                                    <ul className="mt-2 space-y-1.5">
                                      {criterion.subText.split('\n').filter(line => line.trim() !== '').map((line, i) => (
                                          <li key={i} className="flex items-start gap-2">
                                              <Circle className="h-2 w-2 mt-[5px] flex-shrink-0 fill-current text-muted-foreground" />
                                              <span className="text-xs text-muted-foreground">{line.replace(/^-/, '').trim()}</span>
                                          </li>
                                      ))}
                                    </ul>
                                )}
                            </TableCell>
                            <TableCell className="align-top border-l p-3">
                              {bloom && (
                                <div>
                                  <Badge variant="secondary" className="whitespace-nowrap mb-1">{bloom.name}</Badge>
                                  <p className="text-xs text-muted-foreground">{bloom.description}</p>
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="text-center align-middle border-l">{criterion.weightage}%</TableCell>
                            {evaluationLevels.map(level => (
                                <TableCell key={level.id} className="border-l align-top text-xs p-3">
                                    {criterion.levelDescriptions[level.id] || ''}
                                </TableCell>
                            ))}
                        </TableRow>
                      );
                    })
                    ) : (
                    <TableRow>
                        <TableCell colSpan={5 + evaluationLevels.length + (isRubricLocked ? 0 : 1)} className="text-center h-24">
                        No criteria added yet.
                        </TableCell>
                    </TableRow>
                    )}
                </TableBody>
                <TableCaption>
                    Total Weightage: {totalWeightage}%.
                    {totalWeightage !== 100 && (
                        <span className="text-destructive font-semibold"> (Should be 100%)</span>
                    )}
                </TableCaption>
            </Table>
          </div>
        </CardContent>
         <CardFooter className="mt-6 flex justify-end">
            <Button onClick={handleSaveChanges} disabled={isRubricLocked}>
                <Save className="mr-2 h-4 w-4" /> Save Changes & Exit
            </Button>
          </CardFooter>
      </Card>

      {isAddOrEditFormOpen && (
        <AddEditCriteriaDialog 
            open={isAddOrEditFormOpen} 
            setOpen={setIsAddOrEditFormOpen} 
            onSubmit={handleSaveCriterion}
            existingCriterion={criterionToEdit}
            activityName={activity.name}
        />
      )}
      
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


// A separate component for the Add/Edit Criteria Dialog
interface AddEditCriteriaDialogProps {
  onSubmit: (criteria: Criteria) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  existingCriterion: Criteria | null;
  activityName: string;
}

const AddEditCriteriaDialog: React.FC<AddEditCriteriaDialogProps> = ({ onSubmit, open, setOpen, existingCriterion, activityName }) => {
  const [formData, setFormData] = useState<Partial<Criteria>>({
    text: '',
    subText: '',
    weightage: 0,
    bloomsLevel: '',
    levelDescriptions: {},
  });
  const { toast } = useToast();

  useEffect(() => {
    if (existingCriterion) {
      setFormData(existingCriterion);
    } else {
      setFormData({
        text: '',
        subText: '',
        weightage: 0,
        bloomsLevel: '',
        levelDescriptions: {},
      });
    }
  }, [existingCriterion, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.text || !formData.weightage) {
      toast({ title: "Error", description: "Criterion text and weightage are required.", variant: "destructive" });
      return;
    }
    onSubmit({
      id: existingCriterion?.id || `c${Date.now()}`,
      text: formData.text,
      subText: formData.subText || '',
      weightage: Number(formData.weightage),
      bloomsLevel: formData.bloomsLevel || '',
      levelDescriptions: formData.levelDescriptions || {},
    });
    setOpen(false);
  };
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>{existingCriterion ? 'Edit' : 'Add'} Criterion</DialogTitle>
          <DialogDescription>
            {existingCriterion ? `Editing "${existingCriterion.text}"` : `Adding a new criterion to ${activityName}` }
          </DialogDescription>
        </DialogHeader>
        <form id="add-edit-criteria-form" onSubmit={handleSubmit} className="space-y-6 pt-4 max-h-[75vh] overflow-y-auto pr-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                {/* Left Column */}
                <div className="flex flex-col gap-6">
                    <div className="space-y-2">
                        <Label htmlFor="criteriaText">Criterion Text</Label>
                        <Input id="criteriaText" value={formData.text} onChange={(e) => setFormData(p => ({...p, text: e.target.value}))} placeholder="e.g., Clarity of Presentation" />
                    </div>
                     <div className="space-y-2">
                      <Label htmlFor="criteriaSubText">Sub-Text (Bullet points, one per line)</Label>
                      <Textarea id="criteriaSubText" value={formData.subText} onChange={(e) => setFormData(p => ({...p, subText: e.target.value}))} placeholder="- Bullet point 1\n- Bullet point 2" rows={3}/>
                   </div>
                </div>

                {/* Right Column */}
                <div className="flex flex-col gap-6">
                    <div className="space-y-2">
                        <Label htmlFor="bloomsLevel">Bloom's Taxonomy Level</Label>
                         <Select value={formData.bloomsLevel} onValueChange={(value) => setFormData(p => ({...p, bloomsLevel: value}))}>
                           <SelectTrigger id="bloomsLevel">
                             <SelectValue placeholder="Select a level..."/>
                           </SelectTrigger>
                           <SelectContent>
                               {bloomsLevels.map(option => ( 
                                 <SelectItem key={option.name} value={option.name}>
                                    <div className="flex flex-col">
                                        <span className="font-medium">{option.name}</span>
                                        <span className="text-xs text-muted-foreground">{option.description}</span>
                                    </div>
                                 </SelectItem> 
                               ))}
                           </SelectContent>
                        </Select>
                    </div>
                   <div className="space-y-2">
                        <Label htmlFor="criteriaWeightage">Weightage (%)</Label>
                        <Input id="criteriaWeightage" type="number" value={formData.weightage} onChange={(e) => setFormData(p => ({...p, weightage: Number(e.target.value)}))} placeholder="e.g., 20" />
                    </div>
                </div>
            </div>

            <div className="space-y-4 pt-4">
                <Label className="text-base font-semibold">Level Descriptions</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                    {evaluationLevels.map(level => (
                        <div key={level.id} className="space-y-2">
                            <Label htmlFor={`level-desc-${level.id}`} className="font-medium">{level.name}</Label>
                            <Textarea 
                                id={`level-desc-${level.id}`}
                                value={formData.levelDescriptions?.[level.id] || ''}
                                onChange={(e) => setFormData(p => ({...p, levelDescriptions: {...p.levelDescriptions, [level.id]: e.target.value}}))}
                                placeholder={level.description}
                                rows={3}
                                className="text-sm"
                            />
                        </div>
                    ))}
                </div>
            </div>
        </form>
         <DialogFooter className="border-t pt-4 mt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="add-edit-criteria-form">
              <Save className="mr-2 h-4 w-4"/>
              {existingCriterion ? 'Save Criterion' : 'Add Criterion'}
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
