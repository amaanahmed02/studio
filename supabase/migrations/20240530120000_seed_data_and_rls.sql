
-- =================================================================
-- Step 1: Insert Sample Data
-- This section populates the tables with initial data for demonstration.
-- =================================================================

-- Insert sample projects for a specific institution.
-- Replace 'AP02' with the institution code you are using for testing.
INSERT INTO public.projects (id, title, description, institution, "academicYear", session, semester, activities, "allActivities")
VALUES
    ('8a7b3c2d-1e4f-4a8b-8b7c-9d0e1f2a3b4c', 'Sustainable Urban Housing', 'A project focusing on designing affordable and eco-friendly housing solutions for urban areas.', 'AP02', '2024-2025', 'Odd', '5', '[]'::jsonb, '[]'::jsonb),
    ('c4d5e6f7-2a3b-4c5d-6e7f-8g9h0i1j2k3l', 'Community Cultural Center', 'Design a multi-functional cultural center for a local community, incorporating local art and traditions.', 'AP02', '2024-2025', 'Odd', '5', '[]'::jsonb, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;


-- Insert sample students for the same institution.
INSERT INTO public.students (id, "rollNo", name, "userId", email, institution, department, "academicYear", session, semester)
VALUES
    ('s1', 'A-01', 'Aarav Sharma', NULL, 'aarav.sharma@example.com', 'AP02', 'Architecture', '2024-2025', 'Odd', '5'),
    ('s2', 'A-02', 'Diya Mehta', NULL, 'diya.mehta@example.com', 'AP02', 'Architecture', '2024-2025', 'Odd', '5'),
    ('s3', 'A-03', 'Rohan Verma', NULL, 'rohan.verma@example.com', 'AP02', 'Architecture', '2024-2025', 'Odd', '5')
ON CONFLICT (id) DO NOTHING;


-- =================================================================
-- Step 2: Define Row Level Security (RLS) Policies
-- These policies secure your data by ensuring users can only access
-- what they are permitted to see.
-- =================================================================

-- Helper function to get a user's institution from their profile
CREATE OR REPLACE FUNCTION public.get_my_institution()
RETURNS TEXT AS $$
DECLARE
    user_institution TEXT;
BEGIN
    SELECT institution INTO user_institution
    FROM public.profiles
    WHERE id = auth.uid()
    LIMIT 1;
    RETURN user_institution;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to get a user's role from their profile
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS public.userrole AS $$
DECLARE
    user_role public.userrole;
BEGIN
    SELECT role INTO user_role
    FROM public.profiles
    WHERE id = auth.uid()
    LIMIT 1;
    RETURN user_role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- Enable RLS on all tables
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_status ENABLE ROW LEVEL SECURITY;

-- --- Projects Table Policies ---
DROP POLICY IF EXISTS "Allow ALL for admins" ON public.projects;
CREATE POLICY "Allow ALL for admins" ON public.projects
    FOR ALL
    USING (get_my_role() = 'Admin');

DROP POLICY IF EXISTS "Faculty can view their institution's projects" ON public.projects;
CREATE POLICY "Faculty can view their institution's projects" ON public.projects
    FOR SELECT
    USING (institution = get_my_institution() AND get_my_role() = 'Faculty');

DROP POLICY IF EXISTS "Students can view their institution's projects" ON public.projects;
CREATE POLICY "Students can view their institution's projects" ON public.projects
    FOR SELECT
    USING (institution = get_my_institution() AND get_my_role() = 'Student');

DROP POLICY IF EXISTS "Faculty can manage their institution's projects" ON public.projects;
CREATE POLICY "Faculty can manage their institution's projects" ON public.projects
    FOR ALL
    USING (institution = get_my_institution() AND get_my_role() = 'Faculty');


-- --- Students Table Policies ---
-- (Policies for students are already defined in the initial migration)


-- --- Activities, Evaluations, and Status Policies ---
-- These tables are often accessed via joins with projects, but direct access policies are good practice.

-- Activities
DROP POLICY IF EXISTS "Allow ALL for admins on activities" ON public.activities;
CREATE POLICY "Allow ALL for admins on activities" ON public.activities
    FOR ALL
    USING (get_my_role() = 'Admin');

DROP POLICY IF EXISTS "Users can view activities of their institution" ON public.activities;
CREATE POLICY "Users can view activities of their institution" ON public.activities
    FOR SELECT
    USING ((SELECT institution FROM public.projects WHERE id = project_id) = get_my_institution());

DROP POLICY IF EXISTS "Faculty can manage activities of their institution" ON public.activities;
CREATE POLICY "Faculty can manage activities of their institution" ON public.activities
    FOR ALL
    USING ((SELECT institution FROM public.projects WHERE id = project_id) = get_my_institution() AND get_my_role() = 'Faculty');


-- Evaluations
DROP POLICY IF EXISTS "Allow ALL for admins on evaluations" ON public.evaluations;
CREATE POLICY "Allow ALL for admins on evaluations" ON public.evaluations
    FOR ALL
    USING (get_my_role() = 'Admin');

DROP POLICY IF EXISTS "Faculty can manage evaluations in their institution" ON public.evaluations;
CREATE POLICY "Faculty can manage evaluations in their institution" ON public.evaluations
    FOR ALL
    USING ((SELECT institution FROM public.students WHERE id = student_id) = get_my_institution() AND get_my_role() = 'Faculty');

DROP POLICY IF EXISTS "Students can view their own evaluations" ON public.evaluations;
CREATE POLICY "Students can view their own evaluations" ON public.evaluations
    FOR SELECT
    USING ((SELECT "userId" FROM public.students WHERE id = student_id) = auth.uid());


-- Activity Status
DROP POLICY IF EXISTS "Allow ALL for admins on activity_status" ON public.activity_status;
CREATE POLICY "Allow ALL for admins on activity_status" ON public.activity_status
    FOR ALL
    USING (get_my_role() = 'Admin');

DROP POLICY IF EXISTS "Faculty can manage status in their institution" ON public.activity_status;
CREATE POLICY "Faculty can manage status in their institution" ON public.activity_status
    FOR ALL
    USING ((SELECT institution FROM public.students WHERE id = student_id) = get_my_institution() AND get_my_role() = 'Faculty');

DROP POLICY IF EXISTS "Students can view their own status" ON public.activity_status;
CREATE POLICY "Students can view their own status" ON public.activity_status
    FOR SELECT
    USING ((SELECT "userId" FROM public.students WHERE id = student_id) = auth.uid());

