
-- This SQL script creates a database function and a trigger.
-- The trigger automatically runs AFTER a new user signs up (a new row is inserted into auth.users).
-- The function then creates a corresponding row in the public.profiles table and, if the user is a student,
-- also creates a row in the public.students table. This is the secure and recommended way to handle user profiles.

-- 1. Drop the old function and trigger if they exist, to ensure a clean setup.
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user;

-- 2. Create the function that will be called by the trigger.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER -- This is crucial, it allows the function to run with the permissions of the user who defined it (the admin).
SET search_path = public
AS $$
BEGIN
  -- Create a record in the public.profiles table
  INSERT INTO public.profiles (id, email, name, role, institution, department, "academicYear", session, semester)
  VALUES (
    new.id,
    new.email,
    new.raw_user_meta_data->>'name',
    (new.raw_user_meta_data->>'role')::public."UserRole",
    new.raw_user_meta_data->>'institution',
    new.raw_user_meta_data->>'department',
    '2024-2025', -- Default academic year
    'Odd',       -- Default session
    '1'          -- Default semester
  );

  -- If the new user's role is 'Student', also create a record in the public.students table
  IF new.raw_user_meta_data->>'role' = 'Student' THEN
    INSERT INTO public.students ("userId", email, name, "rollNo", institution, department, "academicYear", session, semester)
    VALUES (
      new.id,
      new.email,
      new.raw_user_meta_data->>'name',
      new.raw_user_meta_data->>'registerNumber', -- Make sure 'registerNumber' is passed in metadata
      new.raw_user_meta_data->>'institution',
      new.raw_user_meta_data->>'department',
      '2024-2025',
      'Odd',
      '1'
    );
  END IF;
  
  RETURN new;
END;
$$;

-- 3. Create the trigger that calls the function.
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

