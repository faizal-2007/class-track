-- =========================================================================
-- Class Track: Complete Remote Supabase Database Setup & Schema
-- Project: https://pwoblkjguapzjaqutxar.supabase.co
-- =========================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Departments Table
CREATE TABLE IF NOT EXISTS public.departments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Profiles Table (Dean, HOD, Program Manager, Faculty, Student)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('dean', 'sub_admin', 'hod', 'admin', 'program_manager', 'faculty', 'student')),
    usn_faculty_id VARCHAR(50) UNIQUE,
    campus_id VARCHAR(50),
    department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
    phone VARCHAR(20),
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS campus_id VARCHAR(50);

-- 3. Courses Table (Curriculum Subjects)
CREATE TABLE IF NOT EXISTS public.courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50),
    name VARCHAR(255),
    course TEXT,
    course_title TEXT,
    department_id UUID REFERENCES public.departments(id) ON DELETE CASCADE,
    semester TEXT,
    credits INTEGER DEFAULT 3,
    assigned_faculty_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    elective_group TEXT,
    elective_options JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Drop legacy check constraint if present
ALTER TABLE public.courses DROP CONSTRAINT IF EXISTS courses_semester_check;
ALTER TABLE public.courses ALTER COLUMN semester TYPE TEXT USING semester::TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS course TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS course_title TEXT;
ALTER TABLE public.courses ALTER COLUMN code DROP NOT NULL;
ALTER TABLE public.courses ALTER COLUMN name DROP NOT NULL;
ALTER TABLE public.courses ALTER COLUMN department_id DROP NOT NULL;

-- 4. Sections Table (Cohorts)
CREATE TABLE IF NOT EXISTS public.sections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
    academic_year VARCHAR(20) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Enrollments Table
CREATE TABLE IF NOT EXISTS public.enrollments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    section_id UUID NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(student_id, section_id)
);

-- 6. Academic Calendar Table
CREATE TABLE IF NOT EXISTS public.academic_calendar (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    type VARCHAR(30) NOT NULL CHECK (type IN ('holiday', 'exam', 'event', 'semester_boundary')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    description TEXT,
    department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Classes Table (Daily / Weekly Timetable Sessions)
CREATE TABLE IF NOT EXISTS public.classes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    section_id UUID NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
    faculty_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    room VARCHAR(50) NOT NULL,
    class_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_recurring BOOLEAN DEFAULT FALSE,
    day_of_week INTEGER CHECK (day_of_week BETWEEN 0 AND 6),
    topic VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Attendance Sessions Table
CREATE TABLE IF NOT EXISTS public.attendance_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    session_token VARCHAR(255) NOT NULL UNIQUE,
    numeric_code VARCHAR(10) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    allow_late BOOLEAN DEFAULT FALSE,
    late_threshold_minutes INTEGER DEFAULT 5,
    refresh_interval_seconds INTEGER DEFAULT 15,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Attendance Records Table
CREATE TABLE IF NOT EXISTS public.attendance_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES public.attendance_sessions(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL CHECK (status IN ('present', 'late', 'absent', 'excused')),
    verification_method VARCHAR(30) NOT NULL CHECK (verification_method IN ('qr_scan', 'numeric_code', 'manual_faculty')),
    ip_address VARCHAR(50),
    user_agent TEXT,
    marked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(session_id, student_id)
);

-- 10. Program Documents Table (Official Curriculum PDF Schemes)
CREATE TABLE IF NOT EXISTS public.program_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    program TEXT NOT NULL CHECK (program IN ('ALL', 'CSE', 'AIML')),
    academic_year VARCHAR(20) NOT NULL,
    file_name TEXT NOT NULL,
    file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
    storage_path TEXT NOT NULL UNIQUE,
    description TEXT,
    uploaded_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================================
-- Enable Row Level Security (RLS) & Policies
-- =========================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_calendar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.program_documents ENABLE ROW LEVEL SECURITY;

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

-- Policies for Profiles
DROP POLICY IF EXISTS "Public profiles read" ON public.profiles;
CREATE POLICY "Public profiles read" ON public.profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Leadership manage profiles" ON public.profiles;
CREATE POLICY "Leadership manage profiles" ON public.profiles FOR ALL TO authenticated
    USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'dean', 'sub_admin', 'hod', 'program_manager'));

-- Policies for Departments, Courses, Sections
DROP POLICY IF EXISTS "All read departments" ON public.departments;
CREATE POLICY "All read departments" ON public.departments FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Leadership manage departments" ON public.departments;
CREATE POLICY "Leadership manage departments" ON public.departments FOR ALL TO authenticated
    USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'dean', 'sub_admin', 'hod', 'program_manager'));

DROP POLICY IF EXISTS "All read courses" ON public.courses;
CREATE POLICY "All read courses" ON public.courses FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Leadership manage courses" ON public.courses;
CREATE POLICY "Leadership manage courses" ON public.courses FOR ALL TO authenticated
    USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'dean', 'sub_admin', 'hod', 'program_manager'));

DROP POLICY IF EXISTS "All read sections" ON public.sections;
CREATE POLICY "All read sections" ON public.sections FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Leadership manage sections" ON public.sections;
CREATE POLICY "Leadership manage sections" ON public.sections FOR ALL TO authenticated
    USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'dean', 'sub_admin', 'hod', 'program_manager'));

-- Policies for Program Documents
DROP POLICY IF EXISTS "All read program documents" ON public.program_documents;
CREATE POLICY "All read program documents" ON public.program_documents FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Leadership manage program documents" ON public.program_documents;
CREATE POLICY "Leadership manage program documents" ON public.program_documents FOR ALL TO authenticated
    USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'dean', 'sub_admin', 'hod', 'program_manager'));

-- Policies for Classes & Attendance
DROP POLICY IF EXISTS "All read classes" ON public.classes;
CREATE POLICY "All read classes" ON public.classes FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Faculty manage classes" ON public.classes;
CREATE POLICY "Faculty manage classes" ON public.classes FOR ALL TO authenticated
    USING (faculty_id = auth.uid() OR (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'dean', 'sub_admin', 'hod'));

DROP POLICY IF EXISTS "Read attendance sessions" ON public.attendance_sessions;
CREATE POLICY "Read attendance sessions" ON public.attendance_sessions FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Faculty manage sessions" ON public.attendance_sessions;
CREATE POLICY "Faculty manage sessions" ON public.attendance_sessions FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.classes WHERE classes.id = attendance_sessions.class_id AND (classes.faculty_id = auth.uid() OR (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'dean', 'sub_admin', 'hod'))));

DROP POLICY IF EXISTS "Students read own attendance" ON public.attendance_records;
CREATE POLICY "Students read own attendance" ON public.attendance_records FOR SELECT TO authenticated
    USING (student_id = auth.uid() OR (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'dean', 'sub_admin', 'hod', 'faculty', 'program_manager'));

DROP POLICY IF EXISTS "Students insert own attendance" ON public.attendance_records;
CREATE POLICY "Students insert own attendance" ON public.attendance_records FOR INSERT TO authenticated
    WITH CHECK (student_id = auth.uid());

-- Storage Bucket Setup & Policies
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('classtrack-program-structures', 'classtrack-program-structures', false, 26214400, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

-- =========================================================================
-- Initial Seed Profiles (Linked to Authenticated Users)
-- =========================================================================
INSERT INTO public.profiles (id, email, full_name, role, usn_faculty_id, phone)
VALUES
  ('60533b4a-0e93-4835-bd26-e30d11d7d492', 'deanengg@yenepoya.edu.in', 'Dr. R. G. D''Souza (Dean)', 'dean', 'YSET-DEAN-01', '+91 9845012345'),
  ('8626794d-b762-4053-87fa-31f6d0291b50', 'hodengg@yenepoya.edu.in', 'Dr. Prabhakara B. K (HOD - CSE)', 'hod', 'YSET-HOD-CSE', '+91 9845023456'),
  ('de9e65e9-dc11-4d28-ad7e-232f0bd40e00', 'yashwinvshettighar@yenepoya.edu.in', 'Mr. Yashwin V Shettighar (Program Manager)', 'program_manager', 'PRX-PM-01', '+91 9845099999')
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  usn_faculty_id = EXCLUDED.usn_faculty_id;
