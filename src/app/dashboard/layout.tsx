
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import AppHeader from '@/components/layout/AppHeader';
import AppSidebar from '@/components/layout/AppSidebar'; // For desktop
import { Loader2, ArrowLeft, LogOut, CircleUser, BarChart } from 'lucide-react';
import { Toaster } from '@/components/ui/toaster';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Folder,
  ClipboardList,
  BadgeCheck,
  Menu as MenuIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { addHistoryItem } from '@/lib/history';
import { getProjectById, getActivityById, getStudentById, getStudentByUserId } from '@/data/mock';
import GlobalFilters from '@/components/layout/GlobalFilters';
import { useIsMobile } from '@/hooks/use-mobile';
import { FilterProvider } from '@/contexts/FilterContext';
import Image from 'next/image';

const facultyNavItems = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: CircleUser,
    keywords: ['dashboard'],
  },
  {
    title: 'Student List',
    href: '/dashboard/students',
    icon: ClipboardList,
    keywords: ['student'],
  },
  {
    title: 'Projects',
    href: '/dashboard/projects',
    icon: Folder,
    keywords: ['project'],
  },
  {
    title: 'Evaluation',
    href: '/dashboard/evaluation',
    icon: BadgeCheck,
    keywords: ['evaluation', 'report'],
  },
];

const studentNavItems = [
  { title: 'Dashboard', href: '/dashboard', icon: CircleUser, keywords: ['dashboard'] },
  { title: 'Projects', href: '/dashboard/projects', icon: Folder, keywords: ['project'] },
  { title: 'My Progress', href: '/dashboard/my-progress', icon: BarChart, keywords: ['progress', 'report'] },
];

const getPageTitle = (pathname: string, role: string | null, userId?: string): string | null => {
  const parts = pathname.split('/').filter(Boolean); // e.g., ['dashboard', 'projects', 'p16...', 'activities', 'a16...', 'rubric']

  if (pathname === '/dashboard') return null;
  if (pathname === '/dashboard/my-progress') return 'My Progress';
  
  // Handle student's own reports page title
  const student = getStudentByUserId(userId);
  if (role === 'Student' && parts[1] === 'students' && student && parts[2] === student.id) {
    return "My Reports";
  }

  const navItems = role === 'Student' ? studentNavItems : facultyNavItems;

  // Exact match first
  const mainNavItem = navItems.find(item => item.href === pathname);
  if (mainNavItem) {
    return mainNavItem.title;
  }

  // Handle dynamic routes
  if (parts[1] === 'evaluation' && parts.length === 4) {
    const activityId = parts[2];
    const studentId = parts[3];
    const activity = getActivityById(activityId);
    const student = getStudentById(studentId);
    if (activity && student) {
      return `Evaluating ${student.name} for ${activity.name}`;
    }
    return 'Student Evaluation';
  }

  if (parts[1] === 'projects' && parts[3] === 'activities' && parts.length === 6 && parts[5] === 'rubric') {
    const activityId = parts[4];
    const activity = getActivityById(activityId);
    return activity ? `Manage Rubric: ${activity.name}` : 'Manage Rubric';
  }

  if (parts[1] === 'projects' && parts[3] === 'activities' && parts.length === 6 && parts[5] === 'evaluation') {
    const activityId = parts[4];
    const activity = getActivityById(activityId);
    return activity ? `View Rubric: ${activity.name}` : 'View Rubric';
  }
  
  if (parts[1] === 'projects' && parts.length === 3) {
    const projectId = parts[2];
    const project = getProjectById(projectId);
    return project ? `Project: ${project.title}` : 'Project Details';
  }

  if (parts[1] === 'students' && parts.length === 3) {
    const studentIdParam = parts[2];
    const student = getStudentById(studentIdParam);
    if (role === 'Student' && student?.userId === userId) {
        return "My Reports";
    }
    return student ? `Profile: ${student.name}` : 'Student Profile';
  }

  const parentNavItem = navItems.find(item => item.href !== '/dashboard' && pathname.startsWith(item.href.split('/[')[0]));
  return parentNavItem ? parentNavItem.title : null;
};


export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, role, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);
  const isMobile = useIsMobile();
  
  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [user, isLoading, router]);

  const studentRecord = React.useMemo(() => {
    if (role === 'Student' && user) {
        return getStudentByUserId(user.id);
    }
    return undefined;
  }, [role, user]);

  const getStudentNavItemHref = (baseHref: string) => {
    if (baseHref === '/dashboard/my-progress' && studentRecord) {
        return `/dashboard/students/${studentRecord.id}`;
    }
    return baseHref;
  };

  const navItems = role === 'Student' ? studentNavItems : facultyNavItems;

  React.useEffect(() => {
    if (pathname === '/dashboard' || !user) {
        return;
    }
      
    const title = getPageTitle(pathname, role, user.id);
    const navItem = navItems.find((item) => pathname.startsWith(item.href) && item.href !== '/dashboard') || navItems.find(item => item.title === 'Projects');
    
    if (title && navItem) {
        addHistoryItem({
            href: pathname,
            title: title,
            type: navItem.keywords.includes('report') ? 'My Reports' : navItem.title as any,
        }, user.id);
    }
  }, [pathname, user, role, navItems]);

  const isDashboard = pathname === '/dashboard';
  
  const welcomeMessage = React.useMemo(() => {
    if (!user) return '';
    if (isDashboard) {
      if (role === 'Student' && studentRecord) {
        return `Welcome back, ${user.name} (${studentRecord.rollNo})!`;
      }
      return `Welcome back, ${user.name}!`;
    }
    return '';
  }, [user, role, studentRecord, isDashboard]);

  if (isLoading || !user) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    );
  }

  const mainNavLinks = navItems.map((item) => getStudentNavItemHref(item.href));
  
  const isStudentOnOwnReport = role === 'Student' && studentRecord && pathname === `/dashboard/students/${studentRecord.id}`;
  
  const showBackButton = !mainNavLinks.includes(pathname) && !isStudentOnOwnReport;

  const pageTitle = getPageTitle(pathname, role, user.id);

  return (
    <FilterProvider>
      <div className="flex h-screen bg-background">
        
        <AppSidebar navItems={navItems} />

        <Sheet open={isMobileSheetOpen} onOpenChange={setIsMobileSheetOpen}>
          <SheetContent
            side="left"
            className="w-64 p-0 bg-sidebar text-sidebar-foreground flex flex-col"
          >
            <SheetHeader className="p-4 border-b border-sidebar-border flex-row items-center gap-2">
              <Image src="/images/Main_Logo.svg" alt="ESITA Logo" width={40} height={40} />
              <SheetTitle>
                <Link
                  href="/dashboard"
                  className="flex items-center"
                  onClick={() => setIsMobileSheetOpen(false)}
                >
                  <span className="text-2xl font-bold font-headline text-primary">
                    ESITA
                  </span>
                </Link>
              </SheetTitle>
            </SheetHeader>
            <ScrollArea className="flex-1 px-4 py-2">
              <nav className="flex flex-col items-start space-y-2">
                {navItems.map((item) => {
                   const href = getStudentNavItemHref(item.href);
                   if (item.href === '/dashboard/my-progress' && !studentRecord) return null;
                   
                  const isActive =
                    (item.href !== '/dashboard' && pathname.startsWith(item.href.split('/[')[0])) ||
                    (item.href === '/dashboard/my-progress' && pathname.startsWith('/dashboard/students/'));

                  return (
                    <Button
                      key={item.title}
                      variant="ghost"
                      className={cn(
                        'w-full justify-start h-11 text-base px-4',
                        isActive
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                          : 'hover:bg-sidebar-accent/10'
                      )}
                      asChild
                      onClick={() => setIsMobileSheetOpen(false)}
                    >
                      <Link href={href}>
                        <item.icon className="mr-3 h-5 w-5" />
                        {item.title}
                      </Link>
                    </Button>
                  );
                })}
              </nav>
            </ScrollArea>
            <SheetFooter className="mt-auto p-4 border-t border-sidebar-border">
              <Button
                variant="ghost"
                className="w-full justify-start text-base"
                onClick={() => {
                  logout();
                  setIsMobileSheetOpen(false);
                }}
              >
                <LogOut className="mr-3 h-5 w-5" />
                Logout
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>

        <div className="flex flex-1 flex-col bg-muted/30 overflow-y-auto">
          <AppHeader
            userName={user.name || ''}
            onMenuButtonClick={() => setIsMobileSheetOpen(true)}
            studentRecord={studentRecord}
          />
          <header className="sticky top-16 z-20 w-full bg-background/95 backdrop-blur-sm">
             {!isDashboard && (
              <div className="container mx-auto max-w-7xl px-4 md:px-6 py-3 border-b">
                  <GlobalFilters />
              </div>
            )}
          </header>
          <main className="flex-1">
              <div className="container mx-auto max-w-7xl px-4 md:p-6 space-y-6">
                 
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mt-6">
                      <div className="flex items-center gap-2">
                          {showBackButton && (
                          <Button variant="outline" size="sm" onClick={() => router.back()}>
                              <ArrowLeft className="mr-2 h-4 w-4" />
                              Back
                          </Button>
                          )}
                          {isDashboard ? (
                            <h1 className="text-3xl font-bold">{welcomeMessage}</h1>
                          ) : (
                              pageTitle && <h1 className="text-xl md:text-2xl font-bold">{pageTitle}</h1>
                          )}
                      </div>
                      
                  </div>

                  <div className={cn(!isDashboard && "bg-background rounded-lg shadow-sm p-4 md:p-6")}>
                      {children}
                  </div>
              </div>
          </main>
          <Toaster />
        </div>
      </div>
    </FilterProvider>
  );
}
