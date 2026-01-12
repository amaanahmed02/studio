
'use client';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import React, { useState, FormEvent } from 'react';
import { Loader2, UserPlus, Eye, EyeOff, Check, ChevronsUpDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import Image from "next/image";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import type { UserRole } from '@/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { institutions } from '@/data/institutions';


export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [registerNumber, setRegisterNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [institution, setInstitution] = useState('');
  const [department, setDepartment] = useState('');
  const [role, setRole] = useState<UserRole>('Faculty');
  
  const [isLoading, setIsLoading] = useState(false);
  const { signup } = useAuth();
  const { toast } = useToast();
  
  const [popoverOpen, setPopoverOpen] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({
        title: 'Passwords do not match',
        description: 'Please re-enter your password.',
        variant: 'destructive',
      });
      return;
    }
    setIsLoading(true);
    
    try {
      await signup({ 
          name, 
          email, 
          institution, 
          department,
          password,
          role,
          registerNumber: role === 'Student' ? registerNumber : undefined,
      });
    } catch (error) {
      toast({
        title: 'Signup Failed',
        description: (error as Error).message || 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
        setIsLoading(false);
    }
  };
  
  const togglePasswordVisibility = () => setShowPassword(!showPassword);
  const toggleConfirmPasswordVisibility = () => setShowConfirmPassword(!showConfirmPassword);


  return (
      <Card
        className={cn(
          'w-full max-w-4xl shadow-xl transition-all duration-300 ease-in-out',
          isLoading ? 'scale-[1.02] opacity-80' : 'scale-100 opacity-100'
        )}
      >
        <CardHeader className="text-center">
            <div className="flex justify-center items-center gap-2">
                 <Image src="/images/Main_Logo.svg" alt="ESITA Logo" width={40} height={40} />
                <CardTitle className="text-3xl font-headline text-primary">
                    Create Your ESITA Account
                </CardTitle>
            </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <div className="space-y-2">
                    <Label htmlFor="role-select">Select your role</Label>
                    <Select value={role} onValueChange={(value) => setRole(value as UserRole)}>
                        <SelectTrigger id="role-select">
                            <SelectValue placeholder="Select a role..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Faculty">Instructor</SelectItem>
                            <SelectItem value="Student">Learner</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                 <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                
                {role === 'Student' && (
                     <div className="space-y-2">
                        <Label htmlFor="registerNumber">Register Number / Roll Number</Label>
                        <Input
                            id="registerNumber"
                            value={registerNumber}
                            onChange={(e) => setRegisterNumber(e.target.value)}
                            required={role === 'Student'}
                        />
                     </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="pr-10"
                    />
                     <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute inset-y-0 right-0 h-full px-3 text-muted-foreground hover:bg-transparent"
                        onClick={togglePasswordVisibility}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                        {showPassword ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      className="pr-10"
                    />
                     <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute inset-y-0 right-0 h-full px-3 text-muted-foreground hover:bg-transparent"
                        onClick={toggleConfirmPasswordVisibility}
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    >
                        {showConfirmPassword ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="institution">Institution</Label>
                    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                        <PopoverTrigger asChild>
                        <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={popoverOpen}
                            className="w-full justify-between"
                        >
                            <span className="truncate">
                                {institution
                                ? `${institutions.find((inst) => inst.name === institution)?.code ? `[${institutions.find((inst) => inst.name === institution)?.code}] ` : ''}${institution}`
                                : "Select an institution..."}
                            </span>
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0" style={{ minWidth: 'var(--radix-popover-trigger-width)' }}>
                        <Command>
                            <CommandInput placeholder="Search institution by name or code..." />
                            <CommandEmpty>No institution found.</CommandEmpty>
                            <CommandList>
                                <CommandGroup>
                                {institutions.map((inst) => (
                                    <CommandItem
                                    key={inst.code}
                                    value={`${inst.code} ${inst.name}`}
                                    onSelect={() => {
                                        setInstitution(inst.name === institution ? "" : inst.name)
                                        setPopoverOpen(false)
                                    }}
                                    >
                                    <Check className={cn("mr-2 h-4 w-4", institution === inst.name ? "opacity-100" : "opacity-0")} />
                                    <span>{`[${inst.code}] ${inst.name}`}</span>
                                    </CommandItem>
                                ))}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                        </PopoverContent>
                    </Popover>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Input id="department" value={department} onChange={(e) => setDepartment(e.target.value)} required />
                </div>
            </div>
            
            <div className="pt-4">
                <Button
                  type="submit"
                  className="w-full !mt-6"
                  disabled={isLoading}
                >
                  {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
                  Sign Up
                </Button>
            </div>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col items-center justify-center text-sm pt-6">
          <p>Already have an account?</p>
          <Button variant="link" asChild>
            <Link href="/login">Log in</Link>
          </Button>
        </CardFooter>
      </Card>
  );
}
