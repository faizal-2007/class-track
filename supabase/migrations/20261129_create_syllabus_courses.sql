-- =========================================================================
-- Migration: Syllabus Courses Ingestion Table
-- =========================================================================

-- 1. Create courses table with requested specification:
--    id (bigint, primary key, identity)
--    semester (text, not null — e.g., "I SEMESTER")
--    course (text, not null — course code, e.g., "BAEC1008A")
--    course_title (text, not null — full course name)
--    created_at (timestamptz, default now())

CREATE TABLE IF NOT EXISTS public.courses (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    semester TEXT NOT NULL,
    course TEXT NOT NULL,
    course_title TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. If table already existed with earlier schema, ensure columns exist:
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'courses' AND column_name = 'course') THEN
        ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS course TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'courses' AND column_name = 'course_title') THEN
        ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS course_title TEXT;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'courses' AND column_name = 'semester' AND data_type = 'integer') THEN
        ALTER TABLE public.courses ALTER COLUMN semester TYPE TEXT USING semester::TEXT;
    END IF;
END $$;

-- 3. Row Level Security (RLS) Policies
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all read on courses" ON public.courses;
CREATE POLICY "Allow all read on courses" ON public.courses
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert on courses" ON public.courses;
CREATE POLICY "Allow insert on courses" ON public.courses
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update on courses" ON public.courses;
CREATE POLICY "Allow update on courses" ON public.courses
    FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow delete on courses" ON public.courses;
CREATE POLICY "Allow delete on courses" ON public.courses
    FOR DELETE USING (true);
