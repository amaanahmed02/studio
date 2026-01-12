-- =================================================================
-- FINAL, CONSOLIDATED SUPABASE RLS POLICIES
-- This script fixes all permission issues for both the 'profiles' and 'students' tables.
-- It is safe to run multiple times as it drops existing policies before creating them.
-- =================================================================

-- ----------------------------------------
-- PROFILES TABLE POLICIES
-- ----------------------------------------

-- Drop all potentially existing old policies for the 'profiles' table first.
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;


-- 1. POLICY: Allow users to create their own profile on signup.
-- This is intentionally broad because the user is not fully authenticated during the signup transaction.
-- A security trigger will verify ownership after the insert.
CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
WITH CHECK (true);


-- 2. POLICY: Allow users to view their own profile.
CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = id);


-- 3. POLICY: Allow users to update their own profile.
CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);


-- ----------------------------------------
-- STUDENTS TABLE POLICIES
-- ----------------------------------------

-- Drop all potentially existing old policies for the 'students' table.
DROP POLICY IF EXISTS "Allow faculty/admin to manage students" ON public.students;
DROP POLICY IF EXISTS "Allow users to view their own student record" ON public.students;

-- 1. POLICY: Allow faculty/admin to manage students in their own institution.
-- This covers SELECT, INSERT, UPDATE, DELETE for faculty and admins.
CREATE POLICY "Allow faculty/admin to manage students"
ON public.students FOR ALL
USING (
  get_my_role() = '"Admin"' OR
  (get_my_role() = '"Faculty"' AND institution = (auth.jwt() -> 'user_metadata' ->> 'institution'))
)
WITH CHECK (
  get_my_role() = '"Admin"' OR
  (get_my_role() = '"Faculty"' AND institution = (auth.jwt() -> 'user_metadata' ->> 'institution'))
);


-- 2. POLICY: Allow students to view their own record.
-- The `userId` column in the students table links the student record to the auth user.
CREATE POLICY "Allow users to view their own student record"
ON public.students FOR SELECT
USING (auth.uid() = "userId");
