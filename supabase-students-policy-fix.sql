-- =================================================================
-- FINAL, CORRECTED STUDENTS POLICY
-- This script fixes the security policies for the `students` table.
-- It allows Faculty/Admins to manage students within their institution.
-- =================================================================

-- Step 1: Drop the old policy to avoid conflicts.
DROP POLICY IF EXISTS "Allow faculty/admin to manage students" ON public.students;

-- Step 2: Create the final, correct policy for the 'students' table.
-- This policy uses `auth.jwt()` to securely get the user's institution from their login token.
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
