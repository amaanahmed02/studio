
'use client';

import React, { createContext, useContext, useState, ReactNode, useMemo, useEffect } from 'react';
import { useAuth } from './AuthContext';

type SessionType = 'Odd' | 'Even' | '';

interface FilterContextType {
  academicYear: string;
  setAcademicYear: (year: string) => void;
  session: SessionType;
  setSession: (session: SessionType) => void;
  semester: string;
  setSemester: (semester: string) => void;
  institution: string; 
  setInstitution: (institution: string) => void;
  filtersSet: boolean;
}

const defaultState: FilterContextType = {
    academicYear: '',
    setAcademicYear: () => {},
    session: '',
    setSession: () => {},
    semester: '',
    setSemester: () => {},
    institution: '',
    setInstitution: () => {},
    filtersSet: false,
}

const FilterContext = createContext<FilterContextType>(defaultState);

export const FilterProvider = ({ children }: { children: ReactNode }) => {
  const [academicYear, setAcademicYear] = useState('');
  const [session, setSessionInternal] = useState<SessionType>('');
  const [semester, setSemester] = useState('');
  const [institution, setInstitution] = useState('');
  const { user, role } = useAuth();

  useEffect(() => {
    // Auto-fill institution for non-admins
    if (user && role !== 'Admin' && user.institution) {
      setInstitution(user.institution);
    }
  }, [user, role]);

  const setSession = (newSession: SessionType) => {
    setSessionInternal(newSession);
    // If the new session makes the current semester invalid, reset it
    const currentSemesterNum = parseInt(semester, 10);
    if ( (newSession === 'Odd' && currentSemesterNum % 2 === 0) || (newSession === 'Even' && currentSemesterNum % 2 !== 0) ) {
        setSemester('');
    }
  };

  const filtersSet = useMemo(() => {
    if (role === 'Admin') {
        return !!academicYear && !!session && !!semester && !!institution;
    }
    // For other roles, institution is pre-filled, so we don't need to check it as a user-settable filter
    return !!academicYear && !!session && !!semester;
  }, [academicYear, session, semester, institution, role]);

  const value = {
    academicYear,
    setAcademicYear,
    session,
    setSession,
    semester,
    setSemester,
    institution,
    setInstitution,
    filtersSet,
  };

  return (
    <FilterContext.Provider value={value}>
      {children}
    </FilterContext.Provider>
  );
};

export const useFilters = () => {
  const context = useContext(FilterContext);
  if (context === undefined) {
    throw new Error('useFilters must be used within a FilterProvider');
  }
  return context;
};
