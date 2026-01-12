

'use client';

import React, { useMemo, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useFilters } from '@/contexts/FilterContext';
import { useAuth } from '@/contexts/AuthContext';
import { institutions as allInstitutions } from '@/data/institutions';

export default function GlobalFilters() {
  const {
    academicYear,
    setAcademicYear,
    session,
    setSession,
    semester,
    setSemester,
    institution,
    setInstitution,
  } = useFilters();
  const { user, role } = useAuth();
  
  const institutions = useMemo(() => {
    if (role === 'Admin') {
      return allInstitutions.map(i => i.name);
    }
    return [];
  }, [role]);

  // When a user is not an admin, set their institution automatically
  useEffect(() => {
    if(user && role !== 'Admin' && user.institution) {
      setInstitution(user.institution);
    }
  }, [user, role, setInstitution]);


  const semesterNumberOptions = useMemo(() => {
    if (session === 'Odd') {
      return ['1', '3', '5', '7', '9'];
    }
    if (session === 'Even') {
      return ['2', '4', '6', '8', '10'];
    }
    // Return empty if session is not set, effectively disabling semester selection
    return [];
  }, [session]);

  const handleSessionChange = (value: 'Odd' | 'Even' | '') => {
    setSession(value);
    // The context now handles resetting the semester
  };
  
  return (
    <div className="flex flex-col sm:flex-row items-end gap-2 sm:gap-4 w-full sm:w-auto">
        {role === 'Admin' && (
            <div className="w-full sm:w-auto space-y-1.5">
                <Label htmlFor="institution-filter" className="text-xs px-1">Institution</Label>
                <Select value={institution} onValueChange={setInstitution} disabled={!academicYear}>
                    <SelectTrigger id="institution-filter" className="w-full sm:w-auto min-w-[150px] bg-background border-border"><SelectValue placeholder="Select Institution..."/></SelectTrigger>
                    <SelectContent>
                        {institutions.map(inst => (
                            <SelectItem key={inst} value={inst}>{inst}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        )}
        <div className="w-full sm:w-auto space-y-1.5">
            <Label htmlFor="academic-year-filter" className="text-xs px-1">Academic Year</Label>
            <Select value={academicYear} onValueChange={setAcademicYear}>
                <SelectTrigger id="academic-year-filter" className="w-full sm:w-auto min-w-[120px] bg-background border-border"><SelectValue placeholder="Select..."/></SelectTrigger>
                <SelectContent>
                    <SelectItem value="2024-2025">2024-2025</SelectItem>
                    <SelectItem value="2025-2026">2025-2026</SelectItem>
                    <SelectItem value="2026-2027">2026-2027</SelectItem>
                </SelectContent>
            </Select>
        </div>
        <div className="w-full sm:w-auto space-y-1.5">
            <Label htmlFor="session-filter" className="text-xs px-1">Session</Label>
            <Select value={session} onValueChange={handleSessionChange} disabled={!academicYear}>
                <SelectTrigger id="session-filter" className="w-full sm:w-auto min-w-[120px] bg-background border-border"><SelectValue placeholder="Select..." /></SelectTrigger>
                <SelectContent>
                    <SelectItem value="Odd">Odd</SelectItem>
                    <SelectItem value="Even">Even</SelectItem>
                </SelectContent>
            </Select>
        </div>
        <div className="w-full sm:w-auto space-y-1.5">
            <Label htmlFor="semester-filter" className="text-xs px-1">Semester</Label>
            <Select value={semester} onValueChange={setSemester} disabled={!session || semesterNumberOptions.length === 0}>
                <SelectTrigger id="semester-filter" className="w-full sm:w-auto min-w-[120px] bg-background border-border">
                    <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                    {semesterNumberOptions.map(option => (
                        <SelectItem key={option} value={option}>{option}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    </div>
  );
}
