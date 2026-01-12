
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import React, { useState, FormEvent, useEffect } from "react";
import { Loader2, LogIn, Eye, EyeOff, MailCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [showSignupSuccess, setShowSignupSuccess] = useState(false);

  useEffect(() => {
    if (searchParams.get('signup') === 'success') {
      setShowSignupSuccess(true);
      // Optional: remove the query param from URL so it doesn't show on refresh
      router.replace('/login', { scroll: false });
    }
  }, [searchParams, router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await login(email, password);
      // On successful login, the onAuthStateChange listener in AuthContext will handle the redirect.
    } catch (error) {
      toast({
        title: "Login Failed",
        description: (error as Error).message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
        setIsLoading(false);
    }
  };
  
  const togglePasswordVisibility = () => setShowPassword(!showPassword);

  return (
      <Card className={cn(
          "w-full max-w-md shadow-xl transition-all duration-300 ease-in-out",
          isLoading ? "scale-[1.02] opacity-80" : "scale-100 opacity-100"
        )}>
        <CardHeader className="text-center">
            <div className="flex justify-center items-center gap-2">
                <Image src="/images/Main_Logo.svg" alt="ESITA Logo" width={40} height={40} />
                <CardTitle className="text-3xl font-headline text-primary">ESITA</CardTitle>
            </div>
          
        </CardHeader>
        <CardContent>
          {showSignupSuccess && (
              <Alert className="mb-6 border-green-500 bg-green-50 dark:bg-green-900/20">
                <MailCheck className="h-4 w-4 !text-green-600" />
                <AlertTitle className="text-green-700 dark:text-green-300">Check Your Email!</AlertTitle>
                <AlertDescription className="text-green-600 dark:text-green-400">
                  We've sent you a verification link. Please click it to confirm your account before logging in.
                </AlertDescription>
              </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="abc@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                aria-required="true"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  aria-required="true"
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
            
            <Button type="submit" className="w-full !mt-6" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogIn className="mr-2 h-4 w-4" />}
              Login
            </Button>
            <div className="flex items-center justify-center text-sm pt-2">
                <Button variant="link" asChild className="p-0 h-auto">
                    <Link href="/forgot-password">Forgot Password?</Link>
                </Button>
            </div>
          </form>
        </CardContent>
         <CardFooter className="flex flex-col items-center justify-center text-sm">
            <p>Don't have an account?</p>
            <Button variant="link" asChild>
                <Link href="/signup">Sign up</Link>
            </Button>
         </CardFooter>
      </Card>
  );
}
