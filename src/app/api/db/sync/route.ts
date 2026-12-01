import { NextResponse } from 'next/server';
import { supabaseAdmin, isServerSupabaseConfigured } from '@/lib/supabaseServer';
import { parseSemesterNumber, parseCourseAcademicYear } from '@/lib/semesterUtils';

export async function GET() {
  if (!isServerSupabaseConfigured || !supabaseAdmin) {
    return NextResponse.json({
      success: false,
      configured: false,
      message: 'Supabase server environment variables not configured',
    });
  }

  try {
    const [
      departmentsRes,
      coursesRes,
      sectionsRes,
      profilesRes,
      docsRes,
      classesRes,
      sessionsRes,
      recordsRes,
      enrollmentsRes,
      calendarRes,
    ] = await Promise.all([
      supabaseAdmin.from('departments').select('*').order('created_at', { ascending: true }),
      supabaseAdmin.from('courses').select('*').order('created_at', { ascending: true }),
      supabaseAdmin.from('sections').select('*').order('created_at', { ascending: true }),
      supabaseAdmin.from('profiles').select('*').order('created_at', { ascending: true }),
      supabaseAdmin.from('program_documents').select('*').order('uploaded_at', { ascending: false }),
      supabaseAdmin.from('classes').select('*').order('created_at', { ascending: true }),
      supabaseAdmin.from('attendance_sessions').select('*').order('created_at', { ascending: false }),
      supabaseAdmin.from('attendance_records').select('*').order('marked_at', { ascending: false }),
      supabaseAdmin.from('enrollments').select('*').order('enrolled_at', { ascending: true }),
      supabaseAdmin.from('academic_calendar').select('*').order('start_date', { ascending: true }),
    ]);

    // Map database program_documents into UI ProgramDocument format
    const programDocs = (docsRes.data || []).map((doc) => {
      const fileSizeKb = Math.max(1, Math.round(Number(doc.file_size_bytes || 0) / 1024));
      const fileSizeFormatted = fileSizeKb > 1024
        ? `${(fileSizeKb / 1024).toFixed(1)} MB`
        : `${fileSizeKb} KB`;

      const targetFile = doc.storage_path || doc.file_name || 'CSE_Program_Structure_25-26.pdf';
      const fileUrl = `/api/documents/serve?file=${encodeURIComponent(targetFile)}`;

      return {
        id: doc.id,
        title: doc.title,
        program: doc.program,
        academic_year: doc.academic_year,
        file_name: doc.file_name,
        file_size: fileSizeFormatted,
        file_url: fileUrl,
        uploaded_by_name: 'Academic Head',
        description: doc.description || '',
        uploaded_at: doc.uploaded_at,
      };
    });

    const profiles = (profilesRes.data || []).map((p: any) => {
      let meta: any = {};
      if (p.avatar_url?.startsWith('meta:')) {
        try { meta = JSON.parse(p.avatar_url.replace('meta:', '')); } catch {}
      } else if (p.avatar_url?.startsWith('campus_id:')) {
        meta.campus_id = p.avatar_url.replace('campus_id:', '');
      } else if (p.avatar_url?.startsWith('dept_ids:')) {
        try { meta.department_ids = JSON.parse(p.avatar_url.replace('dept_ids:', '')); } catch {}
      }

      const campusId = p.campus_id || meta.campus_id || (p.role === 'student' && p.usn_faculty_id ? `YEN-${p.usn_faculty_id.replace(/[^a-zA-Z0-9]/g, '').slice(-6)}` : undefined);

      return {
        ...p,
        campus_id: campusId,
        department_ids: p.department_ids || meta.department_ids,
        year: p.year || meta.year,
        academic_year: p.academic_year || meta.academic_year,
        semester: p.semester || meta.semester,
        section_id: p.section_id || meta.section_id,
        section_name: p.section_name || meta.section_name,
        has_custom_password: Boolean(meta.has_custom_password),
      };
    });

    const profileMap = new Map(profiles.map((p: any) => [p.id, p.full_name]));
    const courses = (coursesRes.data || []).map((c: any) => {
      const code = c.code || c.course || '';
      const name = c.name || c.course_title || '';
      const parsedSem = parseSemesterNumber(c.semester, code);
      const academicYear = parseCourseAcademicYear(c.semester, c.academic_year);
      return {
        ...c,
        code,
        name,
        semester: parsedSem,
        academic_year: academicYear,
        assigned_faculty_name: c.assigned_faculty_name || (c.assigned_faculty_id ? profileMap.get(c.assigned_faculty_id) : undefined),
      };
    });

    return NextResponse.json({
      success: true,
      configured: true,
      data: {
        departments: departmentsRes.data || [],
        courses,
        sections: sectionsRes.data || [],
        profiles,
        programDocs,
        classes: classesRes.data || [],
        sessions: sessionsRes.data || [],
        records: recordsRes.data || [],
        enrollments: enrollmentsRes.data || [],
        calendar: calendarRes.data || [],
      },
    });
  } catch (error: any) {
    console.error('Error in /api/db/sync GET:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Database sync failed' },
      { status: 500 }
    );
  }
}
