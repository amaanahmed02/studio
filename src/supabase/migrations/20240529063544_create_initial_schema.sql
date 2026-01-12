
-- This script creates the entire database schema, sets up Row Level Security (RLS),
-- and creates a trigger to handle new user signups.
-- It is designed to be run on a clean database or to be re-runnable to apply updates.

-- 1. Create custom types (if they don't exist)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'userrole') THEN
        CREATE TYPE public.userrole AS ENUM ('Admin', 'Student', 'Faculty');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sessiontype') THEN
        CREATE TYPE public.sessiontype AS ENUM ('Odd', 'Even');
    END IF;
END$$;


-- 2. Drop existing tables if they exist to ensure a clean slate
DROP TABLE IF EXISTS public.activity_statuses CASCADE;
DROP TABLE IF EXISTS public.evaluations CASCADE;
DROP TABLE IF EXISTS public.projects CASCADE;
DROP TABLE IF EXISTS public.students CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;


-- 3. Create 'profiles' table
CREATE TABLE public.profiles (
    id uuid NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name text,
    email text,
    role public.userrole NOT NULL,
    institution text,
    department text,
    "academicYear" text,
    session public.sessiontype,
    semester text
);
COMMENT ON TABLE public.profiles IS 'Stores user profile information, linked to auth.users.';


-- 4. Create 'students' table
CREATE TABLE public.students (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    "rollNo" text NOT NULL,
    name text NOT NULL,
    "userId" uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    email text,
    institution text NOT NULL,
    department text,
    "academicYear" text,
    session public.sessiontype,
    semester text
);
CREATE UNIQUE INDEX "students_rollNo_institution_semester_academicYear_session_key" ON public.students("rollNo", institution, semester, "academicYear", session);
COMMENT ON TABLE public.students IS 'Stores student records, potentially linked to a user profile.';


-- 5. Create 'projects' table
CREATE TABLE public.projects (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    title text NOT NULL,
    description text NOT NULL,
    institution text NOT NULL,
    "academicYear" text NOT NULL,
    session public.sessiontype NOT NULL,
    semester text NOT NULL,
    activities jsonb DEFAULT '[]'::jsonb,
    "allActivities" jsonb DEFAULT '[]'::jsonb
);
COMMENT ON TABLE public.projects IS 'Stores project details for a specific academic session and institution.';


-- 6. Create 'evaluations' table
CREATE TABLE public.evaluations (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    "studentId" uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    "activityId" text NOT NULL,
    "criteriaEvaluations" jsonb,
    "overallComment" text,
    "evaluatorId" uuid,
    "totalScore" numeric
);
COMMENT ON TABLE public.evaluations IS 'Stores evaluation data for a student on a specific activity.';


-- 7. Create 'activity_statuses' table
CREATE TABLE public.activity_statuses (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    "studentId" uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    "activityId" text NOT NULL,
    status text NOT NULL DEFAULT 'Pending',
    "evaluatorId" uuid,
    "totalScore" numeric
);
CREATE UNIQUE INDEX "activity_statuses_studentId_activityId_key" ON public.activity_statuses("studentId", "activityId");
COMMENT ON TABLE public.activity_statuses IS 'Tracks the status of an activity for each student.';


-- 8. Enable Row Level Security (RLS) on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_statuses ENABLE ROW LEVEL SECURITY;

-- 9. Drop old policies before creating new ones to ensure re-runnability
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can do anything on profiles" ON public.profiles;
DROP POLICY IF EXISTS "Faculty can manage students in their institution" ON public.students;
DROP POLICY IF EXISTS "Students can view their own record" ON public.students;
DROP POLICY IF EXISTS "Admins can do anything on students" ON public.students;
DROP POLICY IF EXISTS "Faculty can manage projects in their institution" ON public.projects;
DROP POLICY IF EXISTS "Students can view projects in their institution" ON public.projects;
DROP POLICY IF EXISTS "Admins can do anything on projects" ON public.projects;
DROP POLICY IF EXISTS "Faculty can manage evaluations in their institution" ON public.evaluations;
DROP POLICY IF EXISTS "Students can view their own evaluations" ON public.evaluations;
DROP POLICY IF EXISTS "Admins can do anything on evaluations" ON public.evaluations;
DROP POLICY IF EXISTS "Faculty can manage statuses in their institution" ON public.activity_statuses;
DROP POLICY IF EXISTS "Students can view their own statuses" ON public.activity_statuses;
DROP POLICY IF EXISTS "Admins can do anything on activity_statuses" ON public.activity_statuses;

-- 10. Create RLS policies for 'profiles' table
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);


-- 11. Create RLS policies for 'students' table
CREATE POLICY "Faculty can manage students in their institution" ON public.students FOR ALL USING ((SELECT institution FROM public.profiles WHERE id = auth.uid()) = institution AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty');
CREATE POLICY "Students can view their own record" ON public.students FOR SELECT USING ("userId" = auth.uid());
CREATE POLICY "Admins can do anything on students" ON public.students FOR ALL USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');


-- 12. Create RLS policies for 'projects' table
CREATE POLICY "Faculty can manage projects in their institution" ON public.projects FOR ALL USING ((SELECT institution FROM public.profiles WHERE id = auth.uid()) = institution AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty');
CREATE POLICY "Students can view projects in their institution" ON public.projects FOR SELECT USING ((SELECT institution FROM public.profiles WHERE id = auth.uid()) = institution);
CREATE POLICY "Admins can do anything on projects" ON public.projects FOR ALL USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');


-- 13. Create RLS policies for 'evaluations' table
CREATE POLICY "Faculty can manage evaluations in their institution" ON public.evaluations FOR ALL USING ((SELECT institution FROM public.profiles WHERE id = auth.uid()) = (SELECT s.institution FROM public.students s WHERE s.id = evaluations."studentId") AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty');
CREATE POLICY "Students can view their own evaluations" ON public.evaluations FOR SELECT USING ((SELECT id FROM public.students WHERE "userId" = auth.uid()) = "studentId");
CREATE POLICY "Admins can do anything on evaluations" ON public.evaluations FOR ALL USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');


-- 14. Create RLS policies for 'activity_statuses' table
CREATE POLICY "Faculty can manage statuses in their institution" ON public.activity_statuses FOR ALL USING ((SELECT institution FROM public.profiles WHERE id = auth.uid()) = (SELECT s.institution FROM public.students s WHERE s.id = activity_statuses."studentId") AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty');
CREATE POLICY "Students can view their own statuses" ON public.activity_statuses FOR SELECT USING ((SELECT id FROM public.students WHERE "userId" = auth.uid()) = "studentId");
CREATE POLICY "Admins can do anything on activity_statuses" ON public.activity_statuses FOR ALL USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');


-- 15. Create the function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Create a profile entry for the new user
  INSERT INTO public.profiles (id, name, email, role, institution, department)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'name',
    new.email,
    (new.raw_user_meta_data->>'role')::public.userrole,
    new.raw_user_meta_data->>'institution',
    new.raw_user_meta_data->>'department'
  );

  -- If the new user is a 'Student', also create an entry in the 'students' table
  IF (new.raw_user_meta_data->>'role')::public.userrole = 'Student' THEN
    INSERT INTO public.students ("userId", "rollNo", name, email, institution, department)
    VALUES (
        new.id,
        new.raw_user_meta_data->>'registerNumber',
        new.raw_user_meta_data->>'name',
        new.email,
        new.raw_user_meta_data->>'institution',
        new.raw_user_meta_data->>'department'
    );
  END IF;

  RETURN new;
END;
$$;


-- 16. Create the trigger to execute the function after a new user is created in auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

