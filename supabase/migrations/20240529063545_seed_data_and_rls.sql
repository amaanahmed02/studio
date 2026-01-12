-- =================================================================
-- RLS (Row Level Security) Policies
-- =================================================================

-- -----------------------------------------------------------------
-- Table: profiles
-- -----------------------------------------------------------------

-- 1. Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. Allow users to view their own profile
DROP POLICY IF EXISTS "Allow individual user to view their own profile" ON public.profiles;
CREATE POLICY "Allow individual user to view their own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

-- 3. Allow users to update their own profile
DROP POLICY IF EXISTS "Allow individual user to update their own profile" ON public.profiles;
CREATE POLICY "Allow individual user to update their own profile"
ON public.profiles
FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- 4. Allow Admins to view all profiles
DROP POLICY IF EXISTS "Allow admin to view all profiles" ON public.profiles;
CREATE POLICY "Allow admin to view all profiles"
ON public.profiles
FOR SELECT
USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');

-- -----------------------------------------------------------------
-- Table: students
-- -----------------------------------------------------------------

-- 1. Enable RLS
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

-- 2. Allow faculty to view students from their own institution
DROP POLICY IF EXISTS "Allow faculty to view students in their institution" ON public.students;
CREATE POLICY "Allow faculty to view students in their institution"
ON public.students
FOR SELECT
USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND institution = (SELECT institution FROM public.profiles WHERE id = auth.uid()));

-- 3. Allow students to view their own record
DROP POLICY IF EXISTS "Allow student to view their own record" ON public.students;
CREATE POLICY "Allow student to view their own record"
ON public.students
FOR SELECT
USING (userId = auth.uid());

-- 4. Allow Admins to manage all student records
DROP POLICY IF EXISTS "Allow admin full access to students" ON public.students;
CREATE POLICY "Allow admin full access to students"
ON public.students
FOR ALL
USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');

-- 5. Allow Faculty to create/update students in their institution
DROP POLICY IF EXISTS "Allow faculty to manage students in their institution" ON public.students;
CREATE POLICY "Allow faculty to manage students in their institution"
ON public.students
FOR ALL
USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND institution = (SELECT institution FROM public.profiles WHERE id = auth.uid()))
WITH CHECK (institution = (SELECT institution FROM public.profiles WHERE id = auth.uid()));


-- -----------------------------------------------------------------
-- Table: projects
-- -----------------------------------------------------------------

-- 1. Enable RLS
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- 2. Allow authenticated users to view projects from their own institution
DROP POLICY IF EXISTS "Allow users to view projects in their institution" ON public.projects;
CREATE POLICY "Allow users to view projects in their institution"
ON public.projects
FOR SELECT
USING (institution = (SELECT institution FROM public.profiles WHERE id = auth.uid()));

-- 3. Allow faculty/admins to manage projects in their institution
DROP POLICY IF EXISTS "Allow faculty and admin to manage projects" ON public.projects;
CREATE POLICY "Allow faculty and admin to manage projects"
ON public.projects
FOR ALL
USING (((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())) OR ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin'))
WITH CHECK (((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())) OR ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin'));


-- -----------------------------------------------------------------
-- Table: evaluations & activity_statuses (assuming these exist)
-- -----------------------------------------------------------------
-- Note: The policies for these tables are examples. If you create these tables,
-- you can adapt and enable these policies as needed.

-- ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Allow faculty and admin to manage evaluations"
-- ON public.evaluations
-- FOR ALL
-- USING (
--   (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin' OR
--   (
--     (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND
--     studentId IN (SELECT id FROM public.students WHERE institution = (SELECT institution FROM public.profiles WHERE id = auth.uid()))
--   )
-- );

-- CREATE POLICY "Allow student to view their own evaluations"
-- ON public.evaluations
-- FOR SELECT
-- USING (studentId IN (SELECT id FROM public.students WHERE userId = auth.uid()));

-- ALTER TABLE public.activity_statuses ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Allow faculty and admin to manage activity statuses"
-- ON public.activity_statuses
-- FOR ALL
-- USING (
--   (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin' OR
--   (
--     (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND
--     studentId IN (SELECT id FROM public.students WHERE institution = (SELECT institution FROM public.profiles WHERE id = auth.uid()))
--   )
-- );

-- CREATE POLICY "Allow student to view their own activity statuses"
-- ON public.activity_statuses
-- FOR SELECT
-- USING (studentId IN (SELECT id FROM public.students WHERE userId = auth.uid()));
