
-- Enable Row Level Security (RLS) for all tables if not already enabled.
-- This is idempotent and will not cause an error if already enabled.
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_statuses ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to ensure a clean state
DROP POLICY IF EXISTS "Allow authenticated users to view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow admin to view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Faculty and admins can view students in their institution" ON public.students;
DROP POLICY IF EXISTS "Students can view their own record" ON public.students;
DROP POLICY IF EXISTS "Faculty can insert students for their own institution" ON public.students;
DROP POLICY IF EXISTS "Faculty and admins can update students in their institution" ON public.students;
DROP POLICY IF EXISTS "Faculty and admins can delete students from their institution" ON public.students;
DROP POLICY IF EXISTS "Faculty/Admins can see projects in their institution" ON public.projects;
DROP POLICY IF EXISTS "Students can see projects for their institution" ON public.projects;
DROP POLICY IF EXISTS "Admins/Faculty can manage all project data" ON public.projects;
DROP POLICY IF EXISTS "Allow all authenticated to read activities" ON public.activities;
DROP POLICY IF EXISTS "Admins/Faculty can manage activities" ON public.activities;
DROP POLICY IF EXISTS "Faculty/Admins can read evaluations in their institution" ON public.student_evaluations;
DROP POLICY IF EXISTS "Students can read their own evaluations" ON public.student_evaluations;
DROP POLICY IF EXISTS "Faculty can create evaluations for their institution" ON public.student_evaluations;
DROP POLICY IF EXISTS "Faculty can update evaluations they created" ON public.student_evaluations;
DROP POLICY IF EXISTS "Faculty/Admins can read statuses in their institution" ON public.activity_statuses;
DROP POLICY IF EXISTS "Students can read their own statuses" ON public.activity_statuses;
DROP POLICY IF EXISTS "Faculty can create/update statuses for their institution" ON public.activity_statuses;

-- =================================================================
-- RLS POLICIES
-- =================================================================

-- -----------------------------------------------------------------
-- Table: profiles
-- -----------------------------------------------------------------
-- 1. Read: Authenticated users can view their own profile.
CREATE POLICY "Allow authenticated users to view their own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = id);

-- 2. Read: Admins can view all profiles.
CREATE POLICY "Allow admin to view all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');

-- 3. Update: Users can update their own profile.
CREATE POLICY "Allow users to update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);


-- -----------------------------------------------------------------
-- Table: students
-- -----------------------------------------------------------------
-- 1. Read: Faculty/Admins can see students from their own institution.
CREATE POLICY "Faculty and admins can view students in their institution"
ON public.students FOR SELECT
USING (
  (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('Admin', 'Faculty') AND
  institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())
);

-- 2. Read: Students can see their own student record.
CREATE POLICY "Students can view their own record"
ON public.students FOR SELECT
USING (
  (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Student' AND
  userId = auth.uid()
);

-- 3. Insert: Faculty can add students to their own institution.
CREATE POLICY "Faculty can insert students for their own institution"
ON public.students FOR INSERT
WITH CHECK (
  (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND
  institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())
);

-- 4. Update: Faculty/Admins can update students in their own institution.
CREATE POLICY "Faculty and admins can update students in their institution"
ON public.students FOR UPDATE
USING (
  (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('Admin', 'Faculty') AND
  institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())
);

-- 5. Delete: Faculty/Admins can delete students from their own institution.
CREATE POLICY "Faculty and admins can delete students from their institution"
ON public.students FOR DELETE
USING (
  (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('Admin', 'Faculty') AND
  institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())
);

-- -----------------------------------------------------------------
-- Table: projects
-- -----------------------------------------------------------------
-- 1. Read: Faculty and admins can view projects associated with their institution.
CREATE POLICY "Faculty/Admins can see projects in their institution"
ON public.projects FOR SELECT
USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('Admin', 'Faculty') AND
    institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())
);

-- 2. Read: Students can view projects for their institution.
CREATE POLICY "Students can see projects for their institution"
ON public.projects FOR SELECT
USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Student' AND
    institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())
);

-- 3. All Actions: Admins and Faculty can create, update, and delete projects for their own institution.
CREATE POLICY "Admins/Faculty can manage all project data"
ON public.projects FOR ALL
USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('Admin', 'Faculty') AND
    institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())
)
WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('Admin', 'Faculty') AND
    institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())
);

-- -----------------------------------------------------------------
-- Table: activities
-- -----------------------------------------------------------------
-- 1. Read: All authenticated users can read activities.
CREATE POLICY "Allow all authenticated to read activities"
ON public.activities FOR SELECT
USING (auth.role() = 'authenticated');

-- 2. All Actions: Admins and Faculty can manage all activity data.
CREATE POLICY "Admins/Faculty can manage activities"
ON public.activities FOR ALL
USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('Admin', 'Faculty')
)
WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('Admin', 'Faculty')
);


-- -----------------------------------------------------------------
-- Table: student_evaluations
-- -----------------------------------------------------------------
-- 1. Read: Faculty/Admins can read evaluations of students in their institution.
CREATE POLICY "Faculty/Admins can read evaluations in their institution"
ON public.student_evaluations FOR SELECT
USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('Admin', 'Faculty') AND
    EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.id = studentId AND s.institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())
    )
);

-- 2. Read: Students can read their own evaluations.
CREATE POLICY "Students can read their own evaluations"
ON public.student_evaluations FOR SELECT
USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Student' AND
    EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.id = studentId AND s.userId = auth.uid()
    )
);

-- 3. Insert: Faculty can create evaluations for students in their institution.
CREATE POLICY "Faculty can create evaluations for their institution"
ON public.student_evaluations FOR INSERT
WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND
    EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.id = studentId AND s.institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())
    )
);

-- 4. Update: Faculty can update evaluations they created.
CREATE POLICY "Faculty can update evaluations they created"
ON public.student_evaluations FOR UPDATE
USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND
    evaluatorId = auth.uid()
);

-- -----------------------------------------------------------------
-- Table: activity_statuses
-- -----------------------------------------------------------------
-- 1. Read: Faculty/Admins can read statuses of students in their institution.
CREATE POLICY "Faculty/Admins can read statuses in their institution"
ON public.activity_statuses FOR SELECT
USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('Admin', 'Faculty') AND
    EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.id = studentId AND s.institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())
    )
);

-- 2. Read: Students can read their own statuses.
CREATE POLICY "Students can read their own statuses"
ON public.activity_statuses FOR SELECT
USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Student' AND
    EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.id = studentId AND s.userId = auth.uid()
    )
);

-- 3. All Actions: Faculty can create/update statuses for students in their institution.
CREATE POLICY "Faculty can create/update statuses for their institution"
ON public.activity_statuses FOR ALL
USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND
    EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.id = studentId AND s.institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())
    )
)
WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND
    EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.id = studentId AND s.institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())
    )
);

-- =================================================================
-- SEED DATA
-- =================================================================

-- Truncate tables to start fresh before inserting.
-- Use TRUNCATE ... RESTART IDENTITY to reset auto-incrementing IDs.
TRUNCATE public.students, public.projects, public.activities, public.student_evaluations, public.activity_statuses RESTART IDENTITY CASCADE;

-- Insert Sample Students for 'School of Planning and Architecture, Vijayawada'
INSERT INTO public.students (rollNo, name, institution, department, academicYear, session, semester) VALUES
('210101', 'Aarav Sharma', 'School of Planning and Architecture, Vijayawada', 'Architecture', '2024-2025', 'Odd', '1'),
('210102', 'Aditi Rao', 'School of Planning and Architecture, Vijayawada', 'Architecture', '2024-2025', 'Odd', '1'),
('210103', 'Rohan Verma', 'School of Planning and Architecture, Vijayawada', 'Architecture', '2024-2025', 'Odd', '1'),
('210104', 'Priya Singh', 'School of Planning and Architecture, Vijayawada', 'Architecture', '2024-2025', 'Odd', '1'),
('210105', 'Vikram Kumar', 'School of Planning and Architecture, Vijayawada', 'Architecture', '2024-2025', 'Odd', '1');

-- Insert Sample Project for 'School of Planning and Architecture, Vijayawada'
INSERT INTO public.projects (title, description, institution, academicYear, session, semester, activities, "allActivities") VALUES
(
    'Sustainable Community Housing',
    'Design a sustainable housing community for 100 families, focusing on eco-friendly materials, renewable energy, and community spaces.',
    'School of Planning and Architecture, Vijayawada',
    '2024-2025',
    'Odd',
    '1',
    '[]'::jsonb, -- Start with empty and add activities below
    '[]'::jsonb
);

-- Insert Sample Activities and link them to the project
-- NOTE: We will insert activities first, then update the project with their JSON representations.

-- Activity 1: Site Analysis
INSERT INTO public.activities (name, description, weightage, "templateName", criteria) VALUES
(
    'Site Analysis and Conceptualisation',
    'Conduct a thorough analysis of the provided site, including climate, topography, and context. Develop initial design concepts based on findings.',
    30,
    'Site Analysis',
    '[
        {
            "id": "c1",
            "text": "Site Documentation & Analysis",
            "subText": "- Completeness of site data collection\n- Clarity of graphical representation\n- Depth of analysis (climate, context, etc.)",
            "weightage": 40,
            "bloomsLevel": "Analyze",
            "levelDescriptions": {
                "el1": "Exceptional detail in documentation; insightful analysis leading to clear design drivers.",
                "el2": "Thorough documentation and strong analysis of site factors.",
                "el3": "Good documentation, with most relevant site factors analyzed.",
                "el4": "Basic documentation is present, but analysis is superficial.",
                "el5": "Incomplete documentation and minimal analysis.",
                "el6": "No site analysis provided."
            }
        },
        {
            "id": "c2",
            "text": "Conceptual Development",
            "subText": "- Originality and creativity of concept\n- Responsiveness to site analysis\n- Clarity of conceptual diagrams",
            "weightage": 60,
            "bloomsLevel": "Create",
            "levelDescriptions": {
                "el1": "Highly innovative concept that creatively solves site challenges and opportunities.",
                "el2": "Strong, well-reasoned concept directly derived from site analysis.",
                "el3": "A clear concept is presented, though connection to analysis could be stronger.",
                "el4": "Concept is generic and not well-integrated with site specifics.",
                "el5": "Concept is weak or not clearly articulated.",
                "el6": "No concept presented."
            }
        }
    ]'::jsonb
);

-- Activity 2: Design Development
INSERT INTO public.activities (name, description, weightage, "templateName", criteria) VALUES
(
    'Schematic Design and Development',
    'Develop the chosen concept into a schematic design, including floor plans, sections, and elevations. Focus on spatial organization and form.',
    40,
    'Design Development',
    '[
        {
            "id": "c3",
            "text": "Spatial Planning and Organization",
            "subText": "- Efficiency and functionality of layouts\n- Quality of indoor and outdoor spaces\n- Circulation and accessibility",
            "weightage": 50,
            "bloomsLevel": "Apply",
            "levelDescriptions": {
                "el1": "Layouts are highly functional, innovative, and create exceptional spatial experiences.",
                "el2": "Well-organized and efficient layouts with good spatial quality.",
                "el3": "Functional layouts, but some areas could be improved for efficiency or experience.",
                "el4": "Layouts have functional issues or poor spatial organization.",
                "el5": "Layouts are confusing and poorly planned.",
                "el6": "No spatial planning presented."
            }
        },
        {
            "id": "c4",
            "text": "Architectural Form and Expression",
            "subText": "- Coherence of architectural language\n- Aesthetic quality and visual impact\n- Massing and composition",
            "weightage": 50,
            "bloomsLevel": "Create",
            "levelDescriptions": {
                "el1": "A compelling and well-resolved architectural form that is both beautiful and meaningful.",
                "el2": "Strong and coherent architectural expression.",
                "el3": "Aesthetic is pleasant but may lack a strong conceptual basis.",
                "el4": "Form is unresolved or aesthetically weak.",
                "el5": "Poorly considered form and composition.",
                "el6": "No design form presented."
            }
        }
    ]'::jsonb
);


-- Activity 3: Final Presentation
INSERT INTO public.activities (name, description, weightage, "templateName", criteria) VALUES
(
    'Final Presentation and Jury',
    'Prepare a comprehensive presentation of the final design, including drawings, models, and a verbal explanation for a jury.',
    30,
    'Final Presentation',
    '[
        {
            "id": "c5",
            "text": "Graphical Communication",
            "subText": "- Quality and clarity of drawings\n- Completeness of the presentation set\n- Visual storytelling and layout",
            "weightage": 50,
            "bloomsLevel": "Understand",
            "levelDescriptions": {
                "el1": "Exceptional and professional-level graphical presentation; communicates the project with outstanding clarity and aesthetic.",
                "el2": "High-quality graphics that clearly communicate the design intent.",
                "el3": "Drawings are clear and all required information is present.",
                "el4": "Graphics are understandable but lack professional polish or are incomplete.",
                "el5": "Poor quality graphics that are difficult to understand.",
                "el6": "No graphical presentation."
            }
        },
        {
            "id": "c6",
            "text": "Verbal Presentation and Defense",
            "subText": "- Clarity and confidence in communication\n- Ability to articulate design decisions\n- Responsiveness to questions and critique",
            "weightage": 50,
            "bloomsLevel": "Evaluate",
            "levelDescriptions": {
                "el1": "Articulate, confident, and persuasive presentation; provides insightful responses to questions.",
                "el2": "Clear and confident presentation with solid justification for design choices.",
                "el3": "Presentation is clear, but could be more confident or articulate.",
                "el4": "Struggles to articulate design ideas or answer questions effectively.",
                "el5": "Presentation is unclear and disorganized.",
                "el6": "Did not present."
            }
        }
    ]'::jsonb
);

-- Now, update the project with the JSON representation of the activities
-- Assuming the activities got IDs 1, 2, 3 and project got ID 1
UPDATE public.projects
SET
    activities = (
        SELECT jsonb_agg(act)
        FROM (
            SELECT id::text, name, description, weightage, "templateName", criteria
            FROM public.activities
            WHERE id IN (1, 2, 3)
            ORDER BY id
        ) act
    ),
    "allActivities" = (
        SELECT jsonb_agg(act)
        FROM (
            SELECT id::text, name, description, weightage, "templateName", criteria
            FROM public.activities
            WHERE id IN (1, 2, 3)
            ORDER BY id
        ) act
    )
WHERE id = 1;


-- Insert Sample Students for 'Dept. of Architecture, National Institute of Technology, Patna'
INSERT INTO public.students (rollNo, name, institution, department, academicYear, session, semester) VALUES
('BR01-01', 'Arjun Singh', 'Dept. of Architecture, National Institute of Technology, Patna', 'Architecture', '2024-2025', 'Odd', '3'),
('BR01-02', 'Meera Gupta', 'Dept. of Architecture, National Institute of Technology, Patna', 'Architecture', '2024-2025', 'Odd', '3');


-- Insert Sample Project for 'Dept. of Architecture, National Institute of Technology, Patna'
INSERT INTO public.projects (title, description, institution, academicYear, session, semester, activities, "allActivities") VALUES
(
    'Urban Intervention Project',
    'Identify a problematic urban space in Patna and propose an architectural intervention to revitalize it.',
    'Dept. of Architecture, National Institute of Technology, Patna',
    '2024-2025',
    'Odd',
    '3',
    '[]'::jsonb,
    '[]'::jsonb
);

-- Activity 4 for the second project
INSERT INTO public.activities (name, description, weightage, "templateName", criteria) VALUES
(
    'Urban Study and Problem Identification',
    'Research and document an urban area in Patna, identifying key challenges and opportunities for intervention.',
    100,
    'Urban Study',
    '[
        {
            "id": "c7",
            "text": "Problem Identification",
            "subText": "- Clarity of the identified urban issue.\n- Depth of research and supporting data.",
            "weightage": 50,
            "bloomsLevel": "Analyze",
            "levelDescriptions": {
                "el1": "Identifies a critical urban issue with profound insight and robust data backing.",
                "el2": "Clearly identifies a significant urban issue with good supporting research.",
                "el3": "Identifies a relevant urban issue, but research could be deeper.",
                "el4": "The identified issue is generic or lacks clear focus.",
                "el5": "Fails to identify a clear urban problem.",
                "el6": "No submission."
            }
        },
        {
            "id": "c8",
            "text": "Documentation of Context",
            "subText": "- Quality of maps, photos, and diagrams.\n- Analysis of social, economic, and physical context.",
            "weightage": 50,
            "bloomsLevel": "Understand",
            "levelDescriptions": {
                "el1": "Exceptional documentation that provides a holistic understanding of the urban context.",
                "el2": "Thorough and clear documentation of the site and its surroundings.",
                "el3": "Good documentation, covering most necessary aspects.",
                "el4": "Basic documentation with some gaps in information.",
                "el5": "Incomplete or unclear documentation.",
                "el6": "No submission."
            }
        }
    ]'::jsonb
);

-- Update the second project with its activity
UPDATE public.projects
SET
    activities = (
        SELECT jsonb_agg(act)
        FROM (
            SELECT id::text, name, description, weightage, "templateName", criteria
            FROM public.activities
            WHERE id IN (4)
        ) act
    ),
    "allActivities" = (
        SELECT jsonb_agg(act)
        FROM (
            SELECT id::text, name, description, weightage, "templateName", criteria
            FROM public.activities
            WHERE id IN (4)
        ) act
    )
WHERE id = 2;


-- Insert sample evaluation data for one student in the first project
INSERT INTO public.student_evaluations (studentId, activityId, criteriaEvaluations, overallComment, evaluatorId, totalScore) VALUES
(1, 1, '[{"score": 4, "criteriaId": "c1", "evaluationLevelId": "el2"}, {"score": 3, "criteriaId": "c2", "evaluationLevelId": "el3"}]'::jsonb, 'Aarav has done a good job on the site analysis, showing a strong grasp of the contextual factors. The concept is clear but could be pushed further to be more innovative. A solid start to the project.', null, 70.00),
(1, 2, '[{"score": 4, "criteriaId": "c3", "evaluationLevelId": "el2"}, {"score": 4, "criteriaId": "c4", "evaluationLevelId": "el2"}]'::jsonb, 'Excellent development in the schematic design phase. The spatial planning is efficient, and the architectural form is coherent and strong. Keep up the great work.', null, 80.00);

INSERT INTO public.activity_statuses (studentId, activityId, status, totalScore) VALUES
(1, 1, 'Completed', 70.00),
(1, 2, 'Completed', 80.00),
(1, 3, 'In Progress', null),
(2, 1, 'Pending', null),
(2, 2, 'Pending', null),
(2, 3, 'Pending', null);
