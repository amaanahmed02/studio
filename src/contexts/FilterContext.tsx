
'use client';

import React, { createContext, useContext, useState, ReactNode, useMemo } from 'react';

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
  const [session, setSession] = useState<SessionType>('');
  const [semester, setSemester] = useState('');
  const [institution, setInstitution] = useState('');

  const filtersSet = useMemo(() => {
    return !!academicYear && !!session && !!semester && !!institution;
  }, [academicYear, session, semester, institution]);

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
