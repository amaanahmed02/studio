
"use client";

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { PlusCircle, Search, Upload, Trash2, ExternalLink, Edit3, Users, Loader2 } from 'lucide-react';
import Link from 'next/link';
import type { Student } from '@/types';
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
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { useFilters } from '@/contexts/FilterContext';
import { createClient } from '@/lib/supabase/client';

const AddStudentForm = React.memo(({ onAddStudent, open, setOpen }: { onAddStudent: (student: { name: string, rollNo: string }) => void, open: boolean, setOpen: (open: boolean) => void }) => {
  const [name, setName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !rollNo) {
      toast({ title: "Error", description: "Name and Register No. are required.", variant: "destructive" });
      return;
    }
    onAddStudent({ name, rollNo });
    setName('');
    setRollNo('');
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Student</DialogTitle>
          <DialogDescription>Enter the details for the new student.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div>
            <Label htmlFor="rollNo">Register Number</Label>
            <Input id="rollNo" value={rollNo} onChange={(e) => setRollNo(e.target.value)} placeholder="e.g., CS101" />
          </div>
          <div>
            <Label htmlFor="name">Student Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., John Doe" />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit">Add Student</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
});
AddStudentForm.displayName = 'AddStudentForm';


const EditStudentForm = React.memo(({ student, onEditStudent, open, setOpen }: { student: Student, onEditStudent: (studentId: string, updatedData: { name: string, rollNo: string }) => void, open: boolean, setOpen: (open: boolean) => void }) => {
  const [name, setName] = useState(student.name);
  const [rollNo, setRollNo] = useState(student.rollNo);
  const { toast } = useToast();

  useEffect(() => {
    setName(student.name);
    setRollNo(student.rollNo);
  }, [student]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !rollNo) {
      toast({ title: "Error", description: "Name and Register No. are required.", variant: "destructive" });
      return;
    }
    onEditStudent(student.id, { name, rollNo });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Student</DialogTitle>
          <DialogDescription>Update the details for the selected student.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div>
            <Label htmlFor="editRollNo">Register Number</Label>
            <Input id="editRollNo" value={rollNo} onChange={(e) => setRollNo(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="editName">Student Name</Label>
            <Input id="editName" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit">Save Changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
});
EditStudentForm.displayName = 'EditStudentForm';


export default function StudentListPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddStudentDialogOpen, setIsAddStudentDialogOpen] = useState(false);
  const [studentToRemove, setStudentToRemove] = useState<Student | null>(null);
  const [studentToEdit, setStudentToEdit] = useState<Student | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user, role } = useAuth();
  const { academicYear, session, semester, institution, filtersSet } = useFilters();
  const router = useRouter();
  const supabase = createClient();

  const effectiveInstitution = role === 'Admin' ? institution : user?.institution;
  
  const fetchStudents = useCallback(async (signal: AbortSignal) => {
    if (!filtersSet || !effectiveInstitution) {
        setStudents([]);
        return;
    };
    setLoading(true);

    try {
        let query = supabase
            .from('students')
            .select('*')
            .eq('academicYear', academicYear)
            .eq('session', session)
            .eq('semester', semester)
            .eq('institution', effectiveInstitution)
            .abortSignal(signal);
        
        const { data, error } = await query;
        
        if (signal.aborted) return;
        if (error) {
            if (error.name !== 'AbortError') {
              console.error('Error fetching students:', error);
              toast({ title: 'Error', description: 'Could not fetch students.', variant: 'destructive' });
            }
            setStudents([]);
        } else {
            setStudents(data as Student[]);
        }
    } catch (error: any) {
        if (error.name !== 'AbortError') {
             console.error('Caught error fetching students:', error);
             toast({ title: 'Error', description: 'An unexpected error occurred while fetching students.', variant: 'destructive' });
        }
    } finally {
        if (!signal.aborted) {
            setLoading(false);
        }
    }
  }, [academicYear, session, semester, effectiveInstitution, filtersSet, supabase, toast]);


  useEffect(() => {
    if (role && role !== 'Admin' && role !== 'Faculty') {
      router.replace('/dashboard');
    }
  }, [role, router]);

  useEffect(() => {
    const controller = new AbortController();
    fetchStudents(controller.signal);
    return () => controller.abort();
  }, [fetchStudents]);

  if (role !== 'Admin' && role !== 'Faculty') {
    return <div className="p-4">Access Denied. You must be an Admin or Faculty to view this page.</div>;
  }
  if (!user) return null;

  const handleAddStudent = async (newStudentData: { name: string, rollNo: string }) => {
    if (!filtersSet || !effectiveInstitution) {
       toast({ title: "Filters Not Set", description: "Please ensure all filters are selected before adding a student.", variant: "destructive" });
       return;
    }
    const { error } = await supabase.from('students').insert([{
        name: newStudentData.name,
        rollNo: newStudentData.rollNo,
        academicYear,
        session,
        semester,
        institution: effectiveInstitution,
    }]);

    if (error) {
        toast({ title: "Error", description: `Could not add student. ${error.message}`, variant: "destructive" });
    } else {
        toast({ title: "Success", description: "Student added successfully." });
        const controller = new AbortController();
        fetchStudents(controller.signal);
    }
  };
  
  const handleEditStudent = async (studentId: string, updatedData: { name: string, rollNo: string }) => {
    const { error } = await supabase.from('students').update(updatedData).eq('id', studentId);
    if (error) {
        toast({ title: "Error", description: `Could not update student. ${error.message}`, variant: "destructive" });
    } else {
        toast({ title: "Success", description: "Student updated successfully." });
        const controller = new AbortController();
        fetchStudents(controller.signal);
    }
    setStudentToEdit(null);
  };

  const handleRemoveStudent = async (studentId: string) => {
    const { error } = await supabase.from('students').delete().eq('id', studentId);
    if (error) {
        toast({ title: "Error", description: `Could not remove student. ${error.message}`, variant: "destructive" });
    } else {
        toast({ title: "Success", description: "Student removed successfully." });
        const controller = new AbortController();
        fetchStudents(controller.signal);
    }
    setStudentToRemove(null);
  };

  const filteredStudents = useMemo(() => {
    if (!filtersSet) return [];
    return students.filter(student =>
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (student.rollNo && student.rollNo.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [students, searchTerm, filtersSet]);

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      toast({ title: "No file selected", variant: "destructive" });
      return;
    }
     if (!filtersSet || !effectiveInstitution) {
      toast({ title: "Filters Not Set", description: "Please select all filters before importing.", variant: "destructive" });
      if (event.target) event.target.value = '';
      return;
    }

    if (!file.name.endsWith('.csv') && !file.name.endsWith('.xlsx')) {
        toast({ title: "Invalid File Type", description: "Please upload a .csv or .xlsx file.", variant: "destructive" });
        return;
    }
    
    const processData = async (data: any[]) => {
        if (!data || data.length === 0) {
            toast({ title: "Empty File", description: "The selected file is empty or could not be read.", variant: "destructive" });
            return;
        }

        const headers = Object.keys(data[0]);

        const nameHeader = headers.find(h => h.toLowerCase().trim() === 'name');
        const rollNoHeader = headers.find(h => h.toLowerCase().trim().replace(/\s+/g, '') === 'registerno' || h.toLowerCase().trim().replace(/\s+/g, '') === 'rollno');

        if (!nameHeader || !rollNoHeader) {
          const missing = [];
          if (!nameHeader) missing.push("'name'");
          if (!rollNoHeader) missing.push("'registerNo' or 'rollNo'");
          toast({
            title: "Invalid File Format",
            description: `Missing required columns: ${missing.join(' and ')}. Please check your file headers.`,
            variant: "destructive",
          });
          return;
        }
        
        const studentsToInsert = data.map((row: any) => ({
          name: row[nameHeader]?.toString().trim() || '',
          rollNo: row[rollNoHeader]?.toString().trim() || '',
          academicYear,
          session,
          semester,
          institution: effectiveInstitution,
        })).filter(student => student.name && student.rollNo);

        if (studentsToInsert.length === 0) {
            toast({ title: "No Valid Data", description: "No valid student data found in the file.", variant: "destructive" });
            return;
        }

        const { error } = await supabase.from('students').upsert(studentsToInsert, { onConflict: 'rollNo, academicYear, session, semester, institution' });

        if (error) {
             toast({ title: "Import Error", description: `Failed to import students. ${error.message}`, variant: "destructive" });
        } else {
             toast({ title: "Import Successful", description: `Student data has been imported/updated.` });
             const controller = new AbortController();
             fetchStudents(controller.signal);
        }
    };

    if (file.name.endsWith('.csv')) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          processData(results.data as any[]);
        },
        error: (error) => {
          toast({
            title: "CSV Parsing Error",
            description: error.message,
            variant: "destructive",
          });
        },
      });
    } else { // .xlsx
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          if (!sheetName) {
            throw new Error("No sheets found in the workbook.");
          }
          const worksheet = workbook.Sheets[sheetName];
          const json = XLSX.utils.sheet_to_json(worksheet);
          processData(json);
        } catch (error) {
           toast({
            title: "XLSX Parsing Error",
            description: (error as Error).message || "Could not read the XLSX file.",
            variant: "destructive",
          });
        }
      };
      reader.onerror = () => {
         toast({
          title: "File Read Error",
          description: "Could not read the selected file.",
          variant: "destructive",
        });
      };
      reader.readAsArrayBuffer(file);
    }
    
    if (event.target) {
      event.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-xl bg-accent/50">
        <CardContent className="p-8">
            <div className='flex-1 mb-4'>
                <h2 className="text-2xl font-bold text-accent-foreground">Student List Management</h2>
                <p className="text-accent-foreground/80">Manage your student records, import data, and view profiles.</p>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="relative w-full sm:max-w-lg">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                        placeholder="Search by Register No. or Name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 bg-card"
                        disabled={!filtersSet}
                    />
                </div>
                 <div className="flex gap-2 w-full sm:w-auto">
                    <Button onClick={handleImportClick} variant="outline" size="sm" className="w-full sm:w-auto bg-card flex-1" disabled={!filtersSet}>
                        <Upload className="mr-2 h-4 w-4" /> Import
                    </Button>
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileSelect}
                        accept=".csv,.xlsx"
                        className="hidden"
                    />
                    <Button onClick={() => setIsAddStudentDialogOpen(true)} size="sm" className="w-full sm:w-auto flex-1" style={{ backgroundColor: '#ff751f', color: 'white' }} disabled={!filtersSet}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Add Student
                    </Button>
                </div>
            </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardContent className="p-0">
           {!filtersSet ? (
                <div className="text-center py-16">
                    <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                    <p className="mt-4 text-lg text-muted-foreground">
                        Please select all filters to view students.
                    </p>
                </div>
           ) : loading ? (
              <div className="flex items-center justify-center py-16">
                 <Loader2 className="h-8 w-8 animate-spin text-primary" />
                 <p className="ml-3">Loading students...</p>
              </div>
           ) : (
            <div className="overflow-x-auto rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[80px] text-center">Sl. No.</TableHead>
                    <TableHead>Register No.</TableHead>
                    <TableHead>Student Name</TableHead>
                    {role === 'Admin' && <TableHead>Institution</TableHead>}
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.length > 0 ? (
                    filteredStudents.map((student, index) => (
                      <TableRow key={student.id}>
                        <TableCell className="text-center">{index + 1}</TableCell>
                        <TableCell>{student.rollNo}</TableCell>
                        <TableCell className="font-medium">{student.name}</TableCell>
                         {role === 'Admin' && <TableCell>{student.institution}</TableCell>}
                        <TableCell className="flex items-center justify-end space-x-1 sm:space-x-2">
                          <Button variant="ghost" size="icon" asChild title="View Profile">
                             <Link href={`/dashboard/students/${student.id}`}>
                              <ExternalLink className="h-4 w-4" />
                            </Link>
                          </Button>
                           <Button variant="ghost" size="icon" title="Edit Student" onClick={() => setStudentToEdit(student)}>
                              <Edit3 className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setStudentToRemove(student)} title="Remove Student">
                            <Trash2 className="h-4 w-4" style={{ color: '#ff3131' }} />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={role === 'Admin' ? 5 : 4} className="text-center h-24">
                        No students found for the selected criteria.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
           )}
        </CardContent>
      </Card>

      <AddStudentForm open={isAddStudentDialogOpen} setOpen={setIsAddStudentDialogOpen} onAddStudent={handleAddStudent} />

      {studentToEdit && (
        <EditStudentForm
            student={studentToEdit}
            onEditStudent={handleEditStudent}
            open={!!studentToEdit}
            setOpen={() => setStudentToEdit(null)}
        />
      )}
      
      {studentToRemove && (
        <Dialog open={!!studentToRemove} onOpenChange={() => setStudentToRemove(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Removal</DialogTitle>
              <DialogDescription>
                Are you sure you want to remove {studentToRemove.name} (Register No: {studentToRemove.rollNo})? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setStudentToRemove(null)}>Cancel</Button>
              <Button variant="destructive" onClick={() => handleRemoveStudent(studentToRemove.id)}>Remove</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
