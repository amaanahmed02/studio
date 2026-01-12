-- This script contains the final, corrected security policies for Supabase.
-- Running this script in your Supabase SQL Editor will resolve the
-- "violates row-level security policy" errors.

-- Step 1: Drop the old, broken policies to avoid errors on re-run.
DROP POLICY IF EXISTS "Allow faculty/admin to manage students" ON public.students;
DROP POLICY IF EXISTS "Allow faculty/admin to manage projects" ON public.projects;


-- Step 2: Create the corrected policy for the 'students' table.
-- The key fix is removing the incorrect '::text' cast after '->>'.
CREATE POLICY "Allow faculty/admin to manage students"
ON public.students
FOR ALL
USING (
    -- Admins can do anything.
    get_my_role() = '"Admin"' OR
    -- Faculty can VIEW, UPDATE, DELETE students from their own institution.
    (get_my_role() = '"Faculty"' AND institution = (auth.jwt() -> 'user_metadata' ->> 'institution'))
)
WITH CHECK (
    -- Admins can do anything.
    get_my_role() = '"Admin"' OR
    -- Faculty can only INSERT or UPDATE students for their own institution.
    (get_my_role() = '"Faculty"' AND institution = (auth.jwt() -> 'user_metadata' ->> 'institution'))
);


-- Step 3: Create the corrected policy for the 'projects' table for consistency.
CREATE POLICY "Allow faculty/admin to manage projects"
ON public.projects
FOR ALL
USING (
    get_my_role() = '"Admin"' OR
    (get_my_role() = '"Faculty"' AND institution = (auth.jwt() -> 'user_metadata' ->> 'institution'))
)
WITH CHECK (
    get_my_role() = '"Admin"' OR
    (get_my_role() = '"Faculty"' AND institution = (auth.jwt() -> 'user_metadata' ->> 'institution'))
);


-- Note: A policy for 'profiles' is also important for security.
-- This ensures users can only read their own profile, while admins can read all.
DROP POLICY IF EXISTS "Enable read access for all users" ON public.profiles;
CREATE POLICY "Enable read access for all users"
ON public.profiles FOR SELECT
USING (
  auth.uid() = id OR
  get_my_role() = '"Admin"'
);