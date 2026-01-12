-- =================================================================
-- PROFILES TABLE RLS POLICY FIX
-- =================================================================
-- This is the definitive fix for the "Error fetching user profile"
-- error that occurs on login. It allows a newly signed-up user
-- to insert their own record into the public.profiles table.

-- Drop any existing, potentially incorrect policies on the profiles table first.
DROP POLICY IF EXISTS "Enable read access for all users" ON public.profiles;
DROP POLICY IF EXISTS "Allow individual user access" ON public.profiles;


-- Create the new, correct policy.
CREATE POLICY "Allow individual user access"
ON public.profiles
FOR ALL
USING (
  -- Users can view/edit their own profile.
  auth.uid() = id
)
WITH CHECK (
  -- Users can only insert/update a profile for themselves.
  auth.uid() = id
);
