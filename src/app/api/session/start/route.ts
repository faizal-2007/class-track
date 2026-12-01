import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateSignedSessionToken } from '@/lib/tokenSecurity';
import { supabaseAdmin, isServerSupabaseConfigured } from '@/lib/supabaseServer';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      classId,
      durationMinutes = 5,
      allowLate = true,
      lateThresholdMinutes = 5,
      refreshInterval = 15,
      classData,
      sectionData,
    } = body;

    if (!classId) {
      return NextResponse.json({ error: 'Class ID is required.' }, { status: 400 });
    }

    let classItem = classData || db.getClassById(classId);
    if (!classItem && isServerSupabaseConfigured && supabaseAdmin) {
      const { data } = await supabaseAdmin.from('classes').select('*').eq('id', classId).maybeSingle();
      if (data) classItem = data as any;
    }

    if (!classItem) {
      return NextResponse.json({ error: 'Class not found.' }, { status: 404 });
    }

    const { token, numericCode, expiresAt } = generateSignedSessionToken(classId, Number(durationMinutes));

    const session = db.createAttendanceSession({
      class_id: classId,
      session_token: token,
      numeric_code: numericCode,
      expires_at: expiresAt,
      allow_late: allowLate,
      late_threshold_minutes: Number(lateThresholdMinutes),
      refresh_interval_seconds: Number(refreshInterval),
    });

    // Also persist directly to Supabase if configured (ensure section -> class -> attendance_session exist)
    if (isServerSupabaseConfigured && supabaseAdmin) {
      try {
        if (classItem.section_id) {
          const { data: dbSection } = await supabaseAdmin
            .from('sections')
            .select('id')
            .eq('id', classItem.section_id)
            .maybeSingle();
          if (!dbSection && sectionData) {
            await supabaseAdmin.from('sections').insert({
              id: sectionData.id || classItem.section_id,
              course_id: sectionData.course_id,
              name: sectionData.name || 'Section A',
              semester: Number(sectionData.semester) || 1,
              academic_year: sectionData.academic_year || '2025-26',
            });
          }
        }

        // Ensure class exists in Supabase classes table first to prevent foreign key errors
        const { data: dbClass } = await supabaseAdmin.from('classes').select('id').eq('id', classId).maybeSingle();
        if (!dbClass) {
          await supabaseAdmin.from('classes').insert({
            id: classItem.id,
            section_id: classItem.section_id,
            faculty_id: classItem.faculty_id,
            room: classItem.room || 'Lecture Hall LH-101',
            class_date: classItem.class_date || new Date().toISOString().split('T')[0],
            start_time: classItem.start_time || '09:00',
            end_time: classItem.end_time || '10:00',
            is_recurring: classItem.is_recurring ?? true,
            day_of_week: classItem.day_of_week ?? new Date().getDay(),
            topic: classItem.topic || null,
          });
        }

        // Close any existing active sessions for this class
        await supabaseAdmin
          .from('attendance_sessions')
          .update({ is_active: false })
          .eq('class_id', classId);

        // Insert new active session
        await supabaseAdmin.from('attendance_sessions').insert({
          id: session.id,
          class_id: session.class_id,
          session_token: session.session_token,
          numeric_code: session.numeric_code,
          expires_at: session.expires_at,
          is_active: true,
          allow_late: session.allow_late,
          late_threshold_minutes: session.late_threshold_minutes,
          refresh_interval_seconds: session.refresh_interval_seconds,
        });
      } catch (sbErr) {
        console.warn('Supabase session insert notice:', sbErr);
      }
    }

    return NextResponse.json({
      success: true,
      session,
      classItem,
    });
  } catch (error: unknown) {
    console.error('Session start error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
