
"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Image from 'next/image';
import type { Student } from '@/types';

interface NavItem {
    title: string;
    href: string;
    icon: React.ElementType;
}

interface AppSidebarProps {
    navItems: NavItem[];
    studentRecord: Student | null;
}

export default function AppSidebar({ navItems, studentRecord }: AppSidebarProps) {
  const pathname = usePathname();
  const { logout } = useAuth();

  const getStudentNavItemHref = (baseHref: string) => {
    if (baseHref === '/dashboard/my-progress' && studentRecord) {
        return `/dashboard/students/${studentRecord.id}`;
    }
    return baseHref;
  };

  return (
    <aside className="sticky top-0 h-screen w-64 flex-col border-r bg-sidebar text-sidebar-foreground shadow-sm hidden md:flex">
      <div className="p-4 flex items-center gap-2">
         <Image src="/images/Main_Logo.svg" alt="ESITA Logo" width={40} height={40} />
        <Link href="/dashboard" className="flex items-center">
          <span className="text-2xl font-bold font-headline text-primary">ESITA</span>
        </Link>
      </div>
      <ScrollArea className="flex-1 px-4">
        <nav className="flex flex-col items-start space-y-2">
          {navItems.map((item) => {
            const href = getStudentNavItemHref(item.href);
            if (item.href === '/dashboard/my-progress' && !studentRecord) return null;

            const isActive =
              (item.href !== '/dashboard' && pathname.startsWith(item.href.split('/[')[0])) ||
              (item.href === '/dashboard/my-progress' && studentRecord && pathname.startsWith(`/dashboard/students/${studentRecord.id}`));

            return (
              <Button
                key={item.title}
                variant="ghost"
                className={cn(
                  "w-full justify-start h-11 text-base px-4",
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground' // No hover change for active item
                    : 'hover:bg-sidebar-accent/10'
                )}
                asChild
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
       <div className="mt-auto p-4 border-t border-sidebar-border">
          <Button variant="ghost" className="w-full justify-start text-base" onClick={logout}>
              <LogOut className="mr-3 h-5 w-5" />
              Logout
          </Button>
      </div>
    </aside>
  );
}
