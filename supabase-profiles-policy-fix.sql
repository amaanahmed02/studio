-- =================================================================
-- FINAL, CORRECTED PROFILES POLICY
-- This script fixes the security policies for the `profiles` table.
-- It allows users to sign up (INSERT), view their own data (SELECT),
-- and update their own data (UPDATE).
-- =================================================================

-- Step 1: Drop all old, incorrect policies for the 'profiles' table to ensure a clean slate.
DROP POLICY IF EXISTS "Allow individual read access" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile." ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile." ON public.profiles;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.profiles;

-- Step 2: Create a policy that allows a user to INSERT their own profile.
-- The check `id = auth.uid()` ensures that a user can only create a profile that matches their own authentication ID.
CREATE POLICY "Users can insert their own profile"
ON public.profiles
FOR INSERT
WITH CHECK (auth.uid() = id);

-- Step 3: Create a policy that allows a user to SELECT (read) their own profile.
-- Admins are given unrestricted read access.
CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
USING (
  auth.uid() = id OR
  get_my_role() = '"Admin"'
);

-- Step 4: Create a policy that allows a user to UPDATE their own profile.
-- Admins are given unrestricted update access.
CREATE POLICY "Users can update their own profile"
ON public.profiles
FOR UPDATE
USING (
  auth.uid() = id OR
  get_my_role() = '"Admin"'
)
WITH CHECK (
  auth.uid() = id OR
  get_my_role() = '"Admin"'
);
