
-- Drop existing policies to ensure a clean slate.
-- The "IF EXISTS" clause prevents errors if the policies don't exist.
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user;

DROP POLICY IF EXISTS "Faculty can manage students in their institution" ON public.students;
DROP POLICY IF EXISTS "Students can view their own record" ON public.students;


-- PROFILES TABLE POLICIES --

-- 1. Enable RLS on the profiles table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. Create a function to be called by a trigger when a new user signs up.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Insert a new row into the public.profiles table
  INSERT INTO public.profiles (id, name, email, role, institution, department)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'name',
    new.email,
    (new.raw_user_meta_data->>'role')::public."UserRole",
    new.raw_user_meta_data->>'institution',
    new.raw_user_meta_data->>'department'
  );

  -- If the new user is a 'Student', also insert into the public.students table
  IF new.raw_user_meta_data->>'role' = 'Student' THEN
    INSERT INTO public.students (userId, name, email, rollNo, institution, department, academicYear, session, semester)
    VALUES (
      new.id,
      new.raw_user_meta_data->>'name',
      new.email,
      new.raw_user_meta_data->>'registerNumber',
      new.raw_user_meta_data->>'institution',
      new.raw_user_meta_data->>'department',
      '2024-2025', -- Default value
      'Odd',       -- Default value
      '1'          -- Default value
    );
  END IF;
  
  RETURN new;
END;
$$;

-- 3. Create a trigger that calls the function when a new user is created in auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();


-- 4. Policy: Authenticated users can SELECT their own profile.
CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

-- 5. Policy: Authenticated users can UPDATE their own profile.
CREATE POLICY "Users can update their own profile"
ON public.profiles
FOR UPDATE
USING (auth.uid() = id);


-- STUDENTS TABLE POLICIES --

-- 1. Enable RLS on the students table
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

-- 2. Policy: Faculty and Admins can manage (SELECT, INSERT, UPDATE, DELETE) students
--    who belong to their same institution.
CREATE POLICY "Faculty can manage students in their institution"
ON public.students
FOR ALL
USING (
  (get_my_claim('user_role')::text = 'Faculty' AND get_my_claim('institution')::text = institution)
  OR
  (get_my_claim('user_role')::text = 'Admin' AND get_my_claim('institution')::text = institution)
);


-- 3. Policy: Students can view their own record.
CREATE POLICY "Students can view their own record"
ON public.students
FOR SELECT
USING (auth.uid() = "userId");
