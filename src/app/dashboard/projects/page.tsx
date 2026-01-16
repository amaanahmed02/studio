
"use client";
import React, { useState, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardFooter, CardTitle } from '@/components/ui/card';
import { FolderKanban, PlusCircle, Search, Eye, Trash2, Loader2 } from 'lucide-react';
import Link from 'next/link';
import type { Project } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Image from 'next/image';
import { useFilters } from '@/contexts/FilterContext';
import { createClient } from '@/lib/supabase/client';

const AddProjectForm = ({ onAddProject, open, setOpen }: { onAddProject: (project: Omit<Project, 'id' | 'activities' | 'allActivities' | 'academicYear' | 'session' | 'semester' | 'institution'>) => void, open: boolean, setOpen: (open: boolean) => void }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description) {
      toast({ title: "Error", description: "Title and Description are required.", variant: "destructive" });
      return;
    }
    onAddProject({ title, description });
    setTitle('');
    setDescription('');
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[525px]">
        <DialogHeader>
          <DialogTitle>Add New Project</DialogTitle>
          <DialogDescription>Enter the details for the new project.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div>
            <Label htmlFor="projectTitle">Project Title</Label>
            <Input id="projectTitle" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Sustainable Resort Design" />
          </div>
          <div>
            <Label htmlFor="projectDescription">Project Description</Label>
            <Textarea id="projectDescription" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detailed description of the project objectives and scope." rows={4}/>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit">Add Project</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const RemoveProjectDialog = ({ open, setOpen, projects, onRemoveProject }: { 
  open: boolean, 
  setOpen: (open: boolean) => void, 
  projects: Project[], 
  onRemoveProject: (projectId: string) => void 
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(undefined);
  const { toast } = useToast();

  const handleConfirmRemove = () => {
    if (!selectedProjectId) {
      toast({ title: "Error", description: "Please select a project to remove.", variant: "destructive" });
      return;
    }
    onRemoveProject(selectedProjectId);
    setSelectedProjectId(undefined);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[525px]">
        <DialogHeader>
          <DialogTitle>Remove Project</DialogTitle>
          <DialogDescription>Select a project to permanently remove. This action cannot be undone.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <Label htmlFor="project-select">Project to Remove</Label>
          <Select onValueChange={setSelectedProjectId} value={selectedProjectId}>
            <SelectTrigger id="project-select">
              <SelectValue placeholder="Select a project..." />
            </SelectTrigger>
            <SelectContent>
              {projects.map(project => (
                <SelectItem key={project.id} value={project.id}>
                  {project.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">Cancel</Button>
          </DialogClose>
          <Button style={{ backgroundColor: '#ff3131', color: 'white' }} onClick={handleConfirmRemove} disabled={!selectedProjectId}>
            Remove Project
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};


export default function ProjectsPage() {
  const supabase = createClient();
  const { user, role } = useAuth();
  const { filtersSet, academicYear, session, semester, institution } = useFilters();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddProjectDialogOpen, setIsAddProjectDialogOpen] = useState(false);
  const [isRemoveProjectDialogOpen, setIsRemoveProjectDialogOpen] = useState(false);
  const { toast } = useToast();
  
  useEffect(() => {
    const fetchProjects = async () => {
      if (!filtersSet || !user) return;

      setLoading(true);
      
      let query = supabase.from('projects').select('*');
      
      // Apply filters
      query = query.eq('academicYear', academicYear);
      query = query.eq('session', session);
      query = query.eq('semester', semester);

      // Faculty/Student sees projects for their institution, Admin sees for the selected filter
      if (role === 'Faculty' || role === 'Student') {
        query = query.eq('institution', user.institution);
      } else if (role === 'Admin' && institution) {
        query = query.eq('institution', institution);
      } else {
        // If role isn't determined or doesn't have an institution, fetch nothing.
        setProjects([]);
        setLoading(false);
        return;
      }

      const { data, error } = await query.order('title', { ascending: true });

      if (error) {
        toast({
          title: "Error fetching projects",
          description: error.message,
          variant: "destructive"
        });
        setProjects([]);
      } else {
        setProjects(data as Project[]);
      }
      setLoading(false);
    };

    if (filtersSet) {
      fetchProjects();
    } else {
      setProjects([]); // Clear projects if filters are not set
    }
  }, [filtersSet, academicYear, session, semester, institution, user, supabase, role, toast]);
  
  const handleAddProject = async (newProjectData: Omit<Project, 'id' | 'activities' | 'allActivities' | 'academicYear' | 'session' | 'semester' | 'institution'>) => {
    if (!filtersSet || !user) {
      toast({ title: "Filters required", description: "Please set all filters before adding a project.", variant: "destructive" });
      return;
    }
    
    const projectInstitution = role === 'Admin' ? institution : user.institution;
    if (!projectInstitution) {
      toast({ title: "Institution required", description: "An institution must be selected or assigned.", variant: "destructive" });
      return;
    }
    
    const { data, error } = await supabase
      .from('projects')
      .insert([{
        ...newProjectData,
        academicYear,
        session,
        semester,
        institution: projectInstitution,
        activities: [],
        allActivities: [],
      }])
      .select()
      .single();

    if (error) {
      toast({ title: "Failed to add project", description: error.message, variant: "destructive" });
    } else if (data) {
      setProjects(prev => [...prev, data as Project].sort((a, b) => a.title.localeCompare(b.title)));
      toast({ title: "Project added successfully!" });
    }
  };
  
  const handleRemoveProject = async (projectId: string) => {
    const { error } = await supabase.from('projects').delete().eq('id', projectId);

    if (error) {
      toast({ title: "Failed to remove project", description: error.message, variant: "destructive" });
    } else {
      setProjects(prev => prev.filter(p => p.id !== projectId));
      toast({ title: "Project removed." });
    }
  };

  const displayedProjects = useMemo(() => {
    if (!filtersSet) return [];
    return projects.filter(project =>
      project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.description.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [projects, searchTerm, filtersSet]);

  return (
    <div className="space-y-6">
       <Card className="shadow-lg bg-accent/50 border-0">
        <CardContent className="p-6 flex flex-col md:flex-row items-center gap-8">
             <div className="flex-shrink-0">
                <Image
                    src="/images/Projects.png"
                    alt="Project Management Illustration"
                    width={180}
                    height={180}
                    className="hidden md:block rounded-md"
                />
            </div>
            <div className="flex-1 space-y-4">
                <h2 className="text-2xl font-bold text-accent-foreground">Project Management</h2>
                <p className="text-accent-foreground/80">
                    Create new academic projects, explore existing ones, and seamlessly manage all associated activities—from defining objectives and adding tasks to organising workflows and updating progress. This space functions as your central hub for structuring, tracking, and refining every component of your studio's project cycle.
                </p>
                <div className="flex flex-col sm:flex-row items-center gap-2">
                    <div className="relative w-full sm:max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                            placeholder="Search projects..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 bg-background"
                            disabled={!filtersSet}
                        />
                    </div>
                    {(role === 'Admin' || role === 'Faculty') && (
                        <div className="flex gap-2 w-full sm:w-auto">
                            <Button onClick={() => setIsAddProjectDialogOpen(true)} className="w-full" style={{ backgroundColor: '#ff751f', color: 'white' }} disabled={!filtersSet}>
                                <PlusCircle /> Add
                            </Button>
                            <Button onClick={() => setIsRemoveProjectDialogOpen(true)} className="w-full" style={{ backgroundColor: '#ff3131', color: 'white' }} disabled={!filtersSet || projects.length === 0}>
                                <Trash2 /> Remove
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
            <CardTitle>Scheduled Projects</CardTitle>
        </CardHeader>
        <CardContent>
          {!filtersSet ? (
              <div className="text-center py-10 rounded-lg border-2 border-dashed border-muted">
                <FolderKanban className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="mt-4 text-lg text-muted-foreground">
                  Please select an academic year, session, and semester to view or add projects.
                </p>
              </div>
          ) : loading ? (
             <div className="flex items-center justify-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="ml-3">Loading projects...</p>
             </div>
          ) : displayedProjects.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {displayedProjects.map((project) => (
                  <Card key={project.id} className="flex flex-col hover:shadow-xl transition-shadow duration-200">
                    <CardHeader className="flex-grow">
                      <CardTitle className="text-xl font-semibold line-clamp-2">{project.title}</CardTitle>
                      <CardDescription className="text-sm line-clamp-3 h-[3.75rem]">{project.description}</CardDescription>
                    </CardHeader>
                    <CardFooter className="flex justify-between items-center border-t pt-4 mt-auto">
                       <div>
                          <p className="text-xs text-muted-foreground">
                            {(project.activities || []).length} {(project.activities || []).length === 1 ? 'activity' : 'activities'}
                          </p>
                          {role === 'Admin' && <p className="text-xs text-muted-foreground font-bold">{project.institution}</p>}
                      </div>
                      <Button asChild size="sm">
                        <Link href={`/dashboard/projects/${project.id}`}>
                          <Eye /> View
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 rounded-lg border-2 border-dashed border-muted">
                <FolderKanban className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="mt-4 text-lg text-muted-foreground">
                  {searchTerm ? 'No projects match your search for this academic session.' : ((role === 'Admin' || role === 'Faculty') ? 'No projects created for this academic session yet.' : 'No projects assigned to you for this academic session yet.')}
                </p>
                {(role === 'Admin' || role === 'Faculty') && !searchTerm && (
                  <Button onClick={() => setIsAddProjectDialogOpen(true)} className="mt-4">
                    <PlusCircle /> Add Your First Project
                  </Button>
                )}
              </div>
            )}
        </CardContent>
      </Card>
      
      {(role === 'Admin' || role === 'Faculty') && (
        <>
          <AddProjectForm open={isAddProjectDialogOpen} setOpen={setIsAddProjectDialogOpen} onAddProject={handleAddProject} />
          <RemoveProjectDialog open={isRemoveProjectDialogOpen} setOpen={setIsRemoveProjectDialogOpen} projects={projects} onRemoveProject={handleRemoveProject} />
        </>
      )}
    </div>
  );
}

    