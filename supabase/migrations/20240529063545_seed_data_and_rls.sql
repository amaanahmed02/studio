-- =================================================================
-- RLS (Row Level Security) Policies
-- =================================================================

-- -----------------------------------------------------------------
-- Table: profiles
-- -----------------------------------------------------------------

-- 1. Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. Allow users to view their own profile
DROP POLICY IF EXISTS "Allow individual user to view their own profile" ON public.profiles;
CREATE POLICY "Allow individual user to view their own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

-- 3. Allow users to update their own profile
DROP POLICY IF EXISTS "Allow individual user to update their own profile" ON public.profiles;
CREATE POLICY "Allow individual user to update their own profile"
ON public.profiles
FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- 4. Allow Admins to view all profiles
DROP POLICY IF EXISTS "Allow admin to view all profiles" ON public.profiles;
CREATE POLICY "Allow admin to view all profiles"
ON public.profiles
FOR SELECT
USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');

-- -----------------------------------------------------------------
-- Table: students
-- -----------------------------------------------------------------

-- 1. Enable RLS
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

-- 2. Allow faculty to view students from their own institution
DROP POLICY IF EXISTS "Allow faculty to view students in their institution" ON public.students;
CREATE POLICY "Allow faculty to view students in their institution"
ON public.students
FOR SELECT
USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND institution = (SELECT institution FROM public.profiles WHERE id = auth.uid()));

-- 3. Allow students to view their own record
DROP POLICY IF EXISTS "Allow student to view their own record" ON public.students;
CREATE POLICY "Allow student to view their own record"
ON public.students
FOR SELECT
USING (userId = auth.uid());

-- 4. Allow Admins to manage all student records
DROP POLICY IF EXISTS "Allow admin full access to students" ON public.students;
CREATE POLICY "Allow admin full access to students"
ON public.students
FOR ALL
USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin');

-- 5. Allow Faculty to create/update students in their institution
DROP POLICY IF EXISTS "Allow faculty to manage students in their institution" ON public.students;
CREATE POLICY "Allow faculty to manage students in their institution"
ON public.students
FOR ALL
USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND institution = (SELECT institution FROM public.profiles WHERE id = auth.uid()))
WITH CHECK (institution = (SELECT institution FROM public.profiles WHERE id = auth.uid()));


-- -----------------------------------------------------------------
-- Table: projects
-- -----------------------------------------------------------------

-- 1. Enable RLS
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- 2. Allow authenticated users to view projects from their own institution
DROP POLICY IF EXISTS "Allow users to view projects in their institution" ON public.projects;
CREATE POLICY "Allow users to view projects in their institution"
ON public.projects
FOR SELECT
USING (institution = (SELECT institution FROM public.profiles WHERE id = auth.uid()));

-- 3. Allow faculty/admins to manage projects in their institution
DROP POLICY IF EXISTS "Allow faculty and admin to manage projects" ON public.projects;
CREATE POLICY "Allow faculty and admin to manage projects"
ON public.projects
FOR ALL
USING (((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())) OR ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin'))
WITH CHECK (((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND institution = (SELECT institution FROM public.profiles WHERE id = auth.uid())) OR ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin'));


-- -----------------------------------------------------------------
-- Table: evaluations & activity_statuses (assuming these exist)
-- -----------------------------------------------------------------
-- Note: These tables do not exist in the provided schema, so policies are commented out.
-- If you create them, you can uncomment and adapt these policies.

-- ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.activity_statuses ENABLE ROW LEVEL SECURITY;

-- Allow faculty/admins to manage evaluations in their institution
-- CREATE POLICY "Allow faculty and admin to manage evaluations"
-- ON public.evaluations
-- FOR ALL
-- USING (
--   (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin' OR
--   (
--     (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND
--     studentId IN (SELECT id FROM public.students WHERE institution = (SELECT institution FROM public.profiles WHERE id = auth.uid()))
--   )
-- );

-- Allow students to view their own evaluations
-- CREATE POLICY "Allow student to view their own evaluations"
-- ON public.evaluations
-- FOR SELECT
-- USING (studentId IN (SELECT id FROM public.students WHERE userId = auth.uid()));

-- Allow faculty/admins to manage activity statuses
-- CREATE POLICY "Allow faculty and admin to manage activity statuses"
-- ON public.activity_statuses
-- FOR ALL
-- USING (
--   (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin' OR
--   (
--     (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Faculty' AND
--     studentId IN (SELECT id FROM public.students WHERE institution = (SELECT institution FROM public.profiles WHERE id = auth.uid()))
--   )
-- );

-- Allow students to view their own activity statuses
-- CREATE POLICY "Allow student to view their own activity statuses"
-- ON public.activity_statuses
-- FOR SELECT
-- USING (studentId IN (SELECT id FROM public.students WHERE userId = auth.uid()));


-- =================================================================
-- Sample Data Insertion
-- =================================================================

-- -----------------------------------------------------------------
-- Clear existing data to prevent duplicates on re-run
-- -----------------------------------------------------------------
TRUNCATE TABLE public.students, public.projects RESTART IDENTITY CASCADE;

-- -----------------------------------------------------------------
-- Insert Sample Students for 'Crescent School of Architecture'
-- -----------------------------------------------------------------
INSERT INTO public.students (rollNo, name, institution, academicYear, session, semester, department) VALUES
('CS001', 'Aarav Sharma', 'Crescent School of Architecture', '2024-2025', 'Odd', '5', 'B.Arch'),
('CS002', 'Aditi Verma', 'Crescent School of Architecture', '2024-2025', 'Odd', '5', 'B.Arch'),
('CS003', 'Rohan Gupta', 'Crescent School of Architecture', '2024-2025', 'Odd', '5', 'B.Arch'),
('CS004', 'Priya Singh', 'Crescent School of Architecture', '2024-2025', 'Odd', '5', 'B.Arch'),
('CS005', 'Vikram Kumar', 'Crescent School of Architecture', '2024-2025', 'Odd', '5', 'B.Arch'),
('CS006', 'Sneha Reddy', 'Crescent School of Architecture', '2024-2025', 'Odd', '5', 'B.Arch'),
('CS007', 'Arjun Mehta', 'Crescent School of Architecture', '2024-2025', 'Odd', '5', 'B.Arch'),
('CS008', 'Diya Patel', 'Crescent School of Architecture', '2024-2025', 'Odd', '5', 'B.Arch'),
('CS009', 'Karan Joshi', 'Crescent School of Architecture', '2024-2025', 'Odd', '5', 'B.Arch'),
('CS010', 'Neha Desai', 'Crescent School of Architecture', '2024-2025', 'Odd', '5', 'B.Arch');


-- -----------------------------------------------------------------
-- Insert Sample Project with Activities
-- -----------------------------------------------------------------
-- Note: The JSONB columns `activities` and `allActivities` will be populated with sample data.

INSERT INTO public.projects (title, description, institution, academicYear, session, semester, activities, allActivities)
VALUES
(
    'Sustainable Urban Housing',
    'A design project focusing on the development of a multi-family housing complex in a dense urban environment, with a strong emphasis on sustainability, community living, and innovative construction techniques. Students will explore concepts of passive design, renewable energy, and local materials.',
    'Crescent School of Architecture',
    '2024-2025',
    'Odd',
    '5',
    -- `activities` column (JSONB)
    '[
        {
            "id": "act_101",
            "name": "Site Analysis & Case Study",
            "description": "Comprehensive analysis of the provided site including climatic conditions, topography, and context. Research and presentation of two relevant case studies of sustainable housing.",
            "weightage": 20,
            "criteria": [
                {
                    "id": "crit_101_1",
                    "text": "Site Data Collection and Representation",
                    "subText": "- Accuracy and completeness of data collected (climate, topography, context)\\n- Clarity and effectiveness of graphical representation",
                    "weightage": 40,
                    "bloomsLevel": "Analyze",
                    "levelDescriptions": {
                        "el1": "Exceptional detail and highly effective visual communication.",
                        "el2": "Comprehensive data with clear and well-organized graphics.",
                        "el3": "Most relevant data collected, graphics are understandable.",
                        "el4": "Sufficient data but representation is somewhat unclear.",
                        "el5": "Incomplete data or confusing representation.",
                        "el6": "Minimal or no data collected."
                    }
                },
                {
                    "id": "crit_101_2",
                    "text": "Case Study Analysis",
                    "subText": "- Depth of analysis of selected case studies\\n- Relevance of case studies to the project brief",
                    "weightage": 60,
                    "bloomsLevel": "Evaluate",
                    "levelDescriptions": {
                        "el1": "Deep critical insights and highly relevant precedents.",
                        "el2": "Thorough analysis with strong connections to the project.",
                        "el3": "Good analysis of relevant case studies.",
                        "el4": "Superficial analysis or less relevant case studies.",
                        "el5": "Poor analysis with little relevance.",
                        "el6": "No case studies presented."
                    }
                }
            ]
        },
        {
            "id": "act_102",
            "name": "Conceptual Design & Zoning",
            "description": "Development of initial design concepts, massing strategies, and functional zoning based on the site analysis and project requirements.",
            "weightage": 30,
            "criteria": [
                {
                    "id": "crit_102_1",
                    "text": "Design Concept Originality and Clarity",
                    "subText": "- Innovation and creativity of the core design idea\\n- Coherence and clarity of the conceptual narrative",
                    "weightage": 50,
                    "bloomsLevel": "Create",
                    "levelDescriptions": {
                        "el1": "Highly innovative and compelling concept, exceptionally clear.",
                        "el2": "Creative and strong concept, well-articulated.",
                        "el3": "Clear concept that addresses the brief.",
                        "el4": "Concept is generic or not clearly explained.",
                        "el5": "Weak or confusing concept.",
                        "el6": "No clear concept presented."
                    }
                },
                {
                    "id": "crit_102_2",
                    "text": "Zoning and Massing Strategy",
                    "subText": "- Effectiveness of spatial organization and functional relationships\\n- Response of massing to site context and climate",
                    "weightage": 50,
                    "bloomsLevel": "Apply",
                    "levelDescriptions": {
                        "el1": "Masterful zoning and massing that enhances the concept and site.",
                        "el2": "Effective and thoughtful zoning with good site response.",
                        "el3": "Logical zoning and appropriate massing.",
                        "el4": "Functional but uninspired zoning, or weak site response.",
                        "el5": "Illogical zoning or inappropriate massing.",
                        "el6": "No zoning or massing strategy evident."
                    }
                }
            ]
        },
        {
            "id": "act_103",
            "name": "Final Design & Presentation",
            "description": "Detailed design development including floor plans, sections, elevations, and 3D views. Final presentation including rendered views and a physical model.",
            "weightage": 50,
            "criteria": [
                {
                    "id": "crit_103_1",
                    "text": "Architectural Resolution and Detailing",
                    "subText": "- Quality of spatial design and architectural expression\\n- Integration of sustainable strategies into the design",
                    "weightage": 60,
                    "bloomsLevel": "Create",
                    "levelDescriptions": {
                        "el1": "Exceptional design resolution with thoughtful, integrated details.",
                        "el2": "High-quality design with well-considered detailing.",
                        "el3": "Good design resolution that meets project requirements.",
                        "el4": "Design is resolved but lacks depth or has some inconsistencies.",
                        "el5": "Poorly resolved design with significant flaws.",
                        "el6": "Incomplete or unresolved design."
                    }
                },
                {
                    "id": "crit_103_2",
                    "text": "Presentation and Communication",
                    "subText": "- Quality of drawings (plans, sections, elevations)\\n- Clarity of verbal presentation and visual aids",
                    "weightage": 40,
                    "bloomsLevel": "Understand",
                    "levelDescriptions": {
                        "el1": "Outstanding, professional-level presentation.",
                        "el2": "Clear, compelling, and well-executed presentation.",
                        "el3": "Good presentation with clear communication.",
                        "el4": "Adequate presentation but with some clarity issues.",
                        "el5": "Poorly executed or confusing presentation.",
                        "el6": "No presentation."
                    }
                }
            ]
        }
    ]',
    -- `allActivities` column (JSONB) - can be same as activities for initial seed
    '[
        {
            "id": "act_101",
            "name": "Site Analysis & Case Study",
            "description": "Comprehensive analysis of the provided site including climatic conditions, topography, and context. Research and presentation of two relevant case studies of sustainable housing.",
            "weightage": 20,
            "criteria": [
                {
                    "id": "crit_101_1",
                    "text": "Site Data Collection and Representation",
                    "subText": "- Accuracy and completeness of data collected (climate, topography, context)\\n- Clarity and effectiveness of graphical representation",
                    "weightage": 40,
                    "bloomsLevel": "Analyze",
                    "levelDescriptions": {
                        "el1": "Exceptional detail and highly effective visual communication.",
                        "el2": "Comprehensive data with clear and well-organized graphics.",
                        "el3": "Most relevant data collected, graphics are understandable.",
                        "el4": "Sufficient data but representation is somewhat unclear.",
                        "el5": "Incomplete data or confusing representation.",
                        "el6": "Minimal or no data collected."
                    }
                },
                {
                    "id": "crit_101_2",
                    "text": "Case Study Analysis",
                    "subText": "- Depth of analysis of selected case studies\\n- Relevance of case studies to the project brief",
                    "weightage": 60,
                    "bloomsLevel": "Evaluate",
                    "levelDescriptions": {
                        "el1": "Deep critical insights and highly relevant precedents.",
                        "el2": "Thorough analysis with strong connections to the project.",
                        "el3": "Good analysis of relevant case studies.",
                        "el4": "Superficial analysis or less relevant case studies.",
                        "el5": "Poor analysis with little relevance.",
                        "el6": "No case studies presented."
                    }
                }
            ]
        },
        {
            "id": "act_102",
            "name": "Conceptual Design & Zoning",
            "description": "Development of initial design concepts, massing strategies, and functional zoning based on the site analysis and project requirements.",
            "weightage": 30,
            "criteria": [
                {
                    "id": "crit_102_1",
                    "text": "Design Concept Originality and Clarity",
                    "subText": "- Innovation and creativity of the core design idea\\n- Coherence and clarity of the conceptual narrative",
                    "weightage": 50,
                    "bloomsLevel": "Create",
                    "levelDescriptions": {
                        "el1": "Highly innovative and compelling concept, exceptionally clear.",
                        "el2": "Creative and strong concept, well-articulated.",
                        "el3": "Clear concept that addresses the brief.",
                        "el4": "Concept is generic or not clearly explained.",
                        "el5": "Weak or confusing concept.",
                        "el6": "No clear concept presented."
                    }
                },
                {
                    "id": "crit_102_2",
                    "text": "Zoning and Massing Strategy",
                    "subText": "- Effectiveness of spatial organization and functional relationships\\n- Response of massing to site context and climate",
                    "weightage": 50,
                    "bloomsLevel": "Apply",
                    "levelDescriptions": {
                        "el1": "Masterful zoning and massing that enhances the concept and site.",
                        "el2": "Effective and thoughtful zoning with good site response.",
                        "el3": "Logical zoning and appropriate massing.",
                        "el4": "Functional but uninspired zoning, or weak site response.",
                        "el5": "Illogical zoning or inappropriate massing.",
                        "el6": "No zoning or massing strategy evident."
                    }
                }
            ]
        },
        {
            "id": "act_103",
            "name": "Final Design & Presentation",
            "description": "Detailed design development including floor plans, sections, elevations, and 3D views. Final presentation including rendered views and a physical model.",
            "weightage": 50,
            "criteria": [
                {
                    "id": "crit_103_1",
                    "text": "Architectural Resolution and Detailing",
                    "subText": "- Quality of spatial design and architectural expression\\n- Integration of sustainable strategies into the design",
                    "weightage": 60,
                    "bloomsLevel": "Create",
                    "levelDescriptions": {
                        "el1": "Exceptional design resolution with thoughtful, integrated details.",
                        "el2": "High-quality design with well-considered detailing.",
                        "el3": "Good design resolution that meets project requirements.",
                        "el4": "Design is resolved but lacks depth or has some inconsistencies.",
                        "el5": "Poorly resolved design with significant flaws.",
                        "el6": "Incomplete or unresolved design."
                    }
                },
                {
                    "id": "crit_103_2",
                    "text": "Presentation and Communication",
                    "subText": "- Quality of drawings (plans, sections, elevations)\\n- Clarity of verbal presentation and visual aids",
                    "weightage": 40,
                    "bloomsLevel": "Understand",
                    "levelDescriptions": {
                        "el1": "Outstanding, professional-level presentation.",
                        "el2": "Clear, compelling, and well-executed presentation.",
                        "el3": "Good presentation with clear communication.",
                        "el4": "Adequate presentation but with some clarity issues.",
                        "el5": "Poorly executed or confusing presentation.",
                        "el6": "No presentation."
                    }
                }
            ]
        }
    ]'
);
