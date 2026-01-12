-- =================================================================
-- FINAL, CORRECTED STUDENT POLICY
-- This policy correctly uses auth.jwt() to get the faculty's institution
-- from their authentication token during INSERT/UPDATE checks.
-- This is the definitive fix for the "violates row-level security" error.
-- =================================================================

-- Step 1: Drop the old, incorrect policy to avoid errors.
DROP POLICY IF EXISTS "Allow faculty/admin to manage students" ON public.students;

-- Step 2: Create the final, correct policy with both USING and WITH CHECK.
CREATE POLICY "Allow faculty/admin to manage students"
ON public.students
FOR ALL
TO authenticated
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
