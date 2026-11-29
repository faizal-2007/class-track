-- =========================================================================
-- Fix Migration: Courses Table for Syllabus Auto-Fill
-- =========================================================================

-- 1. Drop check constraint on semester to prevent "operator does not exist: text >= integer" error
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT conname
        FROM pg_constraint con
        JOIN pg_class rel ON rel.oid = con.conrelid
        JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
        WHERE nsp.nspname = 'public'
          AND rel.relname = 'courses'
          AND con.contype = 'c'
    ) LOOP
        EXECUTE 'ALTER TABLE public.courses DROP CONSTRAINT IF EXISTS ' || quote_ident(r.conname);
    END LOOP;
END $$;

-- 2. Alter semester column to TEXT safely
ALTER TABLE public.courses ALTER COLUMN semester TYPE TEXT USING semester::TEXT;

-- 3. Add course and course_title columns if they do not exist
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS course TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS course_title TEXT;

-- 4. Make legacy columns nullable so inserts with { semester, course, course_title } succeed
ALTER TABLE public.courses ALTER COLUMN code DROP NOT NULL;
ALTER TABLE public.courses ALTER COLUMN name DROP NOT NULL;
ALTER TABLE public.courses ALTER COLUMN department_id DROP NOT NULL;

-- 5. Auto-sync trigger so code & name are automatically populated from course & course_title
CREATE OR REPLACE FUNCTION public.sync_course_columns()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.course IS NOT NULL AND (NEW.code IS NULL OR NEW.code = '') THEN
        NEW.code := NEW.course;
    END IF;
    IF NEW.course_title IS NOT NULL AND (NEW.name IS NULL OR NEW.name = '') THEN
        NEW.name := NEW.course_title;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_course_columns ON public.courses;
CREATE TRIGGER trg_sync_course_columns
BEFORE INSERT OR UPDATE ON public.courses
FOR EACH ROW
EXECUTE FUNCTION public.sync_course_columns();

-- 6. Row Level Security (RLS) Policies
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
