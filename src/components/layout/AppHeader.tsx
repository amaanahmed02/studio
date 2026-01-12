
"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { UserCircle, Menu, LogOut, Moon, Sun, User, Trash2, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { ThemeToggle } from './ThemeToggle';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import type { Student } from '@/types';
import { Badge } from '../ui/badge';


interface AppHeaderProps {
  userName: string;
  onMenuButtonClick?: () => void;
  studentRecord: Student | null;
}

export default function AppHeader({ userName, onMenuButtonClick, studentRecord }: AppHeaderProps) {
  const { user, logout } = useAuth();
  const isMobile = useIsMobile();


  return (
    <>
      <header className="sticky top-0 z-30 w-full bg-background border-b">
        <div className="container flex h-16 items-center px-4 md:px-6">
          {/* Left side: Menu button for mobile */}
           <div className="flex items-center gap-2 md:hidden">
            {onMenuButtonClick && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onMenuButtonClick}
                className="md:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-6 w-6" />
              </Button>
            )}
             <Link href="/dashboard" className="text-2xl font-bold font-headline text-primary">ESITA</Link>
          </div>


          {/* Right side: Theme and User icon */}
          <div className="flex items-center gap-2 md:gap-4 ml-auto">
             {studentRecord && <Badge variant="outline" className="hidden sm:inline-flex">{studentRecord.rollNo}</Badge>}
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                 <Button variant="ghost" size="icon" className="group flex items-center gap-1.5 sm:gap-2 min-w-0 rounded-full transition-colors">
                    <UserCircle className="h-7 w-7 text-primary flex-shrink-0 transition-colors" />
                    <span className="sr-only">User Menu</span>
                 </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user?.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
    </>
  );
}
