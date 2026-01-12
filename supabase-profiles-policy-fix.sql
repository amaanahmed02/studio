-- =================================================================
-- FINAL, CORRECTED PROFILES POLICY
-- This script fixes the "Error fetching user profile" error during login.
-- It replaces the old, flawed policies with a robust pattern using a security trigger.
-- =================================================================

-- Step 1: Drop all old, incorrect policies on the profiles table to start clean.
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to insert their own profile" ON public.profiles;


-- Step 2: Create a simple policy that allows any authenticated user to INSERT into profiles.
-- The security is handled by the trigger in Step 4, not this policy.
CREATE POLICY "Allow authenticated users to insert their own profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (true);


-- Step 3: Create a simple policy that allows users to VIEW their own profile.
CREATE POLICY "Allow users to view their own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = id);


-- Step 4: Create a function that will act as our security trigger.
-- This function checks if the person creating a profile is creating it for themselves.
CREATE OR REPLACE FUNCTION public.authorize_profile_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER -- This is important! It runs with the permissions of the function owner.
AS $$
BEGIN
    -- Check if the ID of the new row matches the ID of the currently authenticated user.
    IF NEW.id <> auth.uid() THEN
        -- If they don't match, raise an exception and cancel the transaction.
        RAISE EXCEPTION 'You can only create a profile for yourself.';
    END IF;
    -- If they match, allow the insert to proceed.
    RETURN NEW;
END;
$$;


-- Step 5: Attach the trigger to the profiles table.
-- This makes the function run automatically BEFORE any INSERT operation.
CREATE TRIGGER before_profile_insert
BEFORE INSERT ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.authorize_profile_insert();

-- Note: If you ever need to remove the trigger, use this command:
-- DROP TRIGGER IF EXISTS before_profile_insert ON public.profiles;
