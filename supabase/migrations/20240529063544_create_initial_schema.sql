
-- This script creates the entire database schema and sets up Row Level Security (RLS).
-- The logic for creating profiles/students on signup is now handled by a Supabase Edge Function.

-- 1. Create custom types
-- Drop types if they exist to ensure the script is re-runnable
DROP TYPE IF EXISTS public.userrole CASCADE;
DROP TYPE IF EXISTS public."SessionType" CASCADE;

CREATE TYPE public.userrole AS ENUM ('Admin', 'Student', 'Faculty');
CREATE TYPE public."SessionType" AS ENUM ('Odd', 'Even');


-- 2. Create 'profiles' table
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name text,
    email text,
    role public.userrole NOT NULL,
    institution text,
    department text,
    "academicYear" text,
    session public."SessionType",
    semester text
);
COMMENT ON TABLE public.profiles IS 'Stores user profile information, linked to auth.users.';


-- 3. Create 'students' table
CREATE TABLE IF NOT EXISTS public.students (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    "rollNo" text NOT NULL,
    name text NOT NULL,
    "userId" uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    email text,
    institution text NOT NULL,
    department text,
    "academicYear" text,
    session public."SessionType",
    semester text
);
DROP INDEX IF EXISTS "students_rollNo_institution_semester_academicYear_session_key";
CREATE UNIQUE INDEX "students_rollNo_institution_semester_academicYear_session_key" ON public.students("rollNo", institution, semester, "academicYear", session);
COMMENT ON TABLE public.students IS 'Stores student records, potentially linked to a user profile.';


-- 4. Create 'projects' table
CREATE TABLE IF NOT EXISTS public.projects (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    title text NOT NULL,
    description text NOT NULL,
    institution text NOT NULL,
    "academicYear" text NOT NULL,
    session public."SessionType" NOT NULL,
    semester text NOT NULL,
    activities jsonb DEFAULT '[]'::jsonb,
    "allActivities" jsonb DEFAULT '[]'::jsonb
);
COMMENT ON TABLE public.projects IS 'Stores project details for a specific academic session and institution.';


-- 5. Create 'evaluations' table
CREATE TABLE IF NOT EXISTS public.evaluations (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    "studentId" uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    "activityId" text NOT NULL,
    "criteriaEvaluations" jsonb,
    "overallComment" text,
    "evaluatorId" uuid,
    "totalScore" numeric
);
COMMENT ON TABLE public.evaluations IS 'Stores evaluation data for a student on a specific activity.';


-- 6. Create 'activity_statuses' table
CREATE TABLE IF NOT EXISTS public.activity_statuses (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    "studentId" uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    "activityId" text NOT NULL,
    status text NOT NULL DEFAULT 'Pending',
    "evaluatorId" uuid,
    "totalScore" numeric
);
DROP INDEX IF EXISTS "activity_statuses_studentId_activityId_key";
CREATE UNIQUE INDEX "activity_statuses_studentId_activityId_key" ON public.activity_statuses("studentId", "activityId");
COMMENT ON TABLE public.activity_statuses IS 'Tracks the status of an activity for each student.';


-- 7. Enable Row Level Security (RLS) on all tables if not already enabled
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_statuses ENABLE ROW LEVEL SECURITY;


-- 8. Clean up old policies before creating new ones
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can do anything on profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow service_role to insert profiles" ON public.profiles;

DROP POLICY IF EXISTS "Faculty can manage students in their institution" ON public.students;
DROP POLICY IF EXISTS "Students can view their own record" ON public.students;
DROP POLICY IF EXISTS "Admins can do anything on students" ON public.students;
DROP POLICY IF EXISTS "Allow service_role to insert students" ON public.students;

DROP POLICY IF EXISTS "Faculty can manage projects in their institution" ON public.projects;
DROP POLICY IF EXISTS "Students can view projects in their institution" ON public.projects;
DROP POLICY IF EXISTS "Admins can do anything on projects" ON public.projects;

DROP POLICY IF EXISTS "Faculty can manage evaluations in their institution" ON public.evaluations;
DROP POLICY IF EXISTS "Students can view their own evaluations" ON public.evaluations;
DROP POLICY IF EXISTS "Admins can do anything on evaluations" ON public.evaluations;

DROP POLICY IF EXISTS "Faculty can manage statuses in their institution" ON public.activity_statuses;
DROP POLICY IF EXISTS "Students can view their own statuses" ON public.activity_statuses;
DROP POLICY IF EXISTS "Admins can do anything on activity_statuses" ON public.activity_statuses;


-- 9. Create RLS policies for 'profiles' table
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Admins can do anything on profiles" ON public.profiles FOR ALL USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');
-- INSERT and UPDATE are now handled by the Edge Function and user settings respectively.
-- A special policy for service_role is needed for the function to work.
CREATE POLICY "Allow service_role to insert profiles" ON public.profiles FOR INSERT WITH CHECK (auth.role() = 'service_role');


-- 10. Create RLS policies for 'students' table
CREATE POLICY "Faculty can manage students in their institution" ON public.students FOR ALL USING ((SELECT institution FROM public.profiles WHERE id = auth.uid()) = institution AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty');
CREATE POLICY "Students can view their own record" ON public.students FOR SELECT USING ("userId" = auth.uid());
CREATE POLICY "Admins can do anything on students" ON public.students FOR ALL USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');
-- Allow the signup function to insert student records
CREATE POLICY "Allow service_role to insert students" ON public.students FOR INSERT WITH CHECK (auth.role() = 'service_role');


-- 11. Create RLS policies for 'projects' table
CREATE POLICY "Faculty can manage projects in their institution" ON public.projects FOR ALL USING ((SELECT institution FROM public.profiles WHERE id = auth.uid()) = institution AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty');
CREATE POLICY "Students can view projects in their institution" ON public.projects FOR SELECT USING ((SELECT institution FROM public.profiles WHERE id = auth.uid()) = institution);
CREATE POLICY "Admins can do anything on projects" ON public.projects FOR ALL USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');


-- 12. Create RLS policies for 'evaluations' table
CREATE POLICY "Faculty can manage evaluations in their institution" ON public.evaluations FOR ALL USING ((SELECT institution FROM public.profiles WHERE id = auth.uid()) = (SELECT s.institution FROM public.students s WHERE s.id = evaluations."studentId") AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty');
CREATE POLICY "Students can view their own evaluations" ON public.evaluations FOR SELECT USING ((SELECT id FROM public.students WHERE "userId" = auth.uid()) = "studentId");
CREATE POLICY "Admins can do anything on evaluations" ON public.evaluations FOR ALL USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');


-- 13. Create RLS policies for 'activity_statuses' table
CREATE POLICY "Faculty can manage statuses in their institution" ON public.activity_statuses FOR ALL USING ((SELECT institution FROM public.profiles WHERE id = auth.uid()) = (SELECT s.institution FROM public.students s WHERE s.id = activity_statuses."studentId") AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty');
CREATE POLICY "Students can view their own statuses" ON public.activity_statuses FOR SELECT USING ((SELECT id FROM public.students WHERE "userId" = auth.uid()) = "studentId");
CREATE POLICY "Admins can do anything on activity_statuses" ON public.activity_statuses FOR ALL USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');


-- 14. Drop the old trigger and function as they are no longer needed
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
