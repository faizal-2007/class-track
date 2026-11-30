import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { checkRateLimit, verifySessionToken } from '@/lib/tokenSecurity';
import { supabaseAdmin, isServerSupabaseConfigured } from '@/lib/supabaseServer';
import { AttendanceRecord } from '@/types';

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
    const userAgent = request.headers.get('user-agent') || 'Browser';

    const body = await request.json();
    const { 
      tokenOrCode, 
      studentId,
      requestType,
      odReason,
      odEventName,
      medicalReason,
      medicalCertificateUrl,
      medicalCertificateName,
      classId,
      courseId
    } = body;

    if (!studentId) {
      return NextResponse.json({ 
        success: false, 
        error: 'Student identification is required.' 
      }, { status: 400 });
    }

    // Handle OD (On Duty) application
    if (requestType === 'od') {
      if (!odReason && !odEventName) {
        return NextResponse.json({
          success: false,
          error: 'Please specify the event name and reason for On Duty request.',
        }, { status: 400 });
      }

      const res = db.requestODAttendance({
        studentId,
        classId,
        courseId,
        reason: odReason || 'Official Academic Duty',
        eventName: odEventName || 'Institutional Event',
      });
      return NextResponse.json({
        success: true,
        message: res.message,
        record: res.record,
      });
    }

    // Handle Medical Leave Certificate submission
    if (requestType === 'medical') {
      if (!medicalCertificateUrl) {
        return NextResponse.json({
          success: false,
          error: 'Please upload a medical certificate document.',
        }, { status: 400 });
      }

      const res = db.requestMedicalAttendance({
        studentId,
        classId,
        courseId,
        reason: medicalReason || 'Medical consultation / Illness',
        certificateUrl: medicalCertificateUrl,
        certificateName: medicalCertificateName,
      });
      return NextResponse.json({
        success: true,
        message: res.message,
        record: res.record,
      });
    }

    if (!tokenOrCode) {
      return NextResponse.json({ 
        success: false, 
        error: 'Missing required parameters (token/code and student ID).' 
      }, { status: 400 });
    }

    // Rate-limit by student ID and IP (max 10 attempts per minute)
    const rateCheck = checkRateLimit(`mark_${studentId}_${ip}`, 10, 60);
    if (!rateCheck.allowed) {
      return NextResponse.json({
        success: false,
        error: `Too many attempts. Please wait ${rateCheck.waitSeconds} seconds before trying again.`
      }, { status: 429 });
    }

    // Cleanse input if passed as full scan URL or complex string
    let cleanToken = String(tokenOrCode).trim();
    let cleanCode = '';

    if (cleanToken.includes('token=') || cleanToken.includes('code=')) {
      try {
        const urlObj = new URL(cleanToken);
        const urlToken = urlObj.searchParams.get('token');
        const urlCode = urlObj.searchParams.get('code');
        if (urlToken) cleanToken = decodeURIComponent(urlToken);
        if (urlCode) cleanCode = decodeURIComponent(urlCode);
      } catch {
        const tokenMatch = cleanToken.match(/token=([^&]+)/);
        const codeMatch = cleanToken.match(/code=([^&]+)/);
        if (tokenMatch) cleanToken = decodeURIComponent(tokenMatch[1]);
        if (codeMatch) cleanCode = decodeURIComponent(codeMatch[1]);
      }
    }

    // 1. Resolve Student Profile
    let student = db.getProfiles().find(p => p.id === studentId);
    if (!student && isServerSupabaseConfigured && supabaseAdmin) {
      const { data: stuProfile } = await supabaseAdmin.from('profiles').select('*').eq('id', studentId).maybeSingle();
      if (stuProfile) {
        student = stuProfile as any;
      }
    }

    if (!student) {
      return NextResponse.json({ success: false, error: 'Student profile not found.' }, { status: 404 });
    }

    const now = new Date();

    // 2. Resolve Active Attendance Session
    let matchedSession: any = null;

    // Check in-memory store
    const localSessions = (db as any).sessions || [];
    matchedSession = localSessions.find((s: any) =>
      s.is_active && (s.session_token === cleanToken || s.numeric_code === cleanToken || (cleanCode && s.numeric_code === cleanCode))
    );

    // If not found in-memory, query Supabase
    if (!matchedSession && isServerSupabaseConfigured && supabaseAdmin) {
      const { data: dbSessions } = await supabaseAdmin
        .from('attendance_sessions')
        .select('*')
        .eq('is_active', true)
        .gt('expires_at', now.toISOString())
        .order('created_at', { ascending: false });

      if (dbSessions && dbSessions.length > 0) {
        for (const s of dbSessions) {
          if (s.session_token === cleanToken || s.numeric_code === cleanToken || (cleanCode && s.numeric_code === cleanCode)) {
            matchedSession = s;
            break;
          }
          // Try HMAC verification if cleanToken is signed
          try {
            const v = verifySessionToken(cleanToken, s.numeric_code, s.expires_at);
            if (v.valid) {
              matchedSession = s;
              break;
            }
          } catch {
            // continue
          }
        }
      }
    }

    // Also test HMAC on local sessions if still not matched
    if (!matchedSession && localSessions.length > 0) {
      for (const s of localSessions) {
        if (!s.is_active) continue;
        try {
          const v = verifySessionToken(cleanToken, s.numeric_code, s.expires_at);
          if (v.valid) {
            matchedSession = s;
            break;
          }
        } catch {
          // continue
        }
      }
    }

    if (!matchedSession) {
      return NextResponse.json({
        success: false,
        error: 'Invalid or expired attendance session QR code/pin.',
      }, { status: 400 });
    }

    // Check expiry
    if (now.getTime() > new Date(matchedSession.expires_at).getTime()) {
      return NextResponse.json({
        success: false,
        error: 'This attendance session has already expired.',
      }, { status: 400 });
    }

    // 3. Resolve Class & Section
    let classItem = db.getClassById(matchedSession.class_id);
    if (!classItem && isServerSupabaseConfigured && supabaseAdmin) {
      const { data: cls } = await supabaseAdmin.from('classes').select('*').eq('id', matchedSession.class_id).maybeSingle();
      if (cls) classItem = cls as any;
    }

    // 4. Check & Auto-Enroll Student
    if (classItem?.section_id && isServerSupabaseConfigured && supabaseAdmin) {
      try {
        const { data: enr } = await supabaseAdmin
          .from('enrollments')
          .select('id')
          .eq('student_id', studentId)
          .eq('section_id', classItem.section_id)
          .maybeSingle();

        if (!enr) {
          await supabaseAdmin.from('enrollments').upsert({
            id: crypto.randomUUID(),
            student_id: studentId,
            section_id: classItem.section_id,
          }, { onConflict: 'student_id,section_id' });
        }
      } catch (enrErr) {
        console.warn('Enrollment ensure note:', enrErr);
      }
    }

    // 5. Check if Attendance already marked
    let existingRecord: any = null;
    if (isServerSupabaseConfigured && supabaseAdmin) {
      const { data: rec } = await supabaseAdmin
        .from('attendance_records')
        .select('*')
        .eq('session_id', matchedSession.id)
        .eq('student_id', studentId)
        .maybeSingle();
      if (rec) existingRecord = rec;
    }

    if (!existingRecord) {
      existingRecord = db.getAllRecords().find(r => r.session_id === matchedSession.id && r.student_id === studentId);
    }

    if (existingRecord) {
      return NextResponse.json({
        success: true,
        message: 'Attendance already recorded for this lecture.',
        record: existingRecord,
      });
    }

    // 6. Calculate Late vs Present status
    const sessionStart = new Date(matchedSession.created_at || now.toISOString()).getTime();
    const elapsedMinutes = (now.getTime() - sessionStart) / (1000 * 60);
    const isLate = Boolean(matchedSession.allow_late && elapsedMinutes > (matchedSession.late_threshold_minutes || 5));
    const status = isLate ? 'late' : 'present';
    const method = (cleanToken.length === 6 || cleanCode.length === 6) ? 'numeric_code' : 'qr_scan';

    const recordId = crypto.randomUUID();
    const record: AttendanceRecord = {
      id: recordId,
      session_id: matchedSession.id,
      class_id: matchedSession.class_id,
      student_id: studentId,
      student_name: student.full_name,
      student_usn: student.usn_faculty_id || 'YEN-STU-01',
      status,
      verification_method: method,
      ip_address: ip,
      user_agent: userAgent,
      marked_at: now.toISOString(),
    };

    // Save to server db
    try {
      (db as any).records.unshift(record);
    } catch {}

    // Save to Supabase attendance_records table
    if (isServerSupabaseConfigured && supabaseAdmin) {
      try {
        const { error: insErr } = await supabaseAdmin.from('attendance_records').insert({
          id: record.id,
          session_id: record.session_id,
          student_id: record.student_id,
          status: record.status,
          verification_method: record.verification_method,
          ip_address: record.ip_address,
          user_agent: record.user_agent,
          marked_at: record.marked_at,
        });
        if (insErr) {
          console.error('Supabase attendance_records insert error:', insErr);
        }
      } catch (sbInsErr) {
        console.error('Supabase persistence error for attendance record:', sbInsErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: status === 'late' 
        ? 'Attendance recorded successfully (marked as Late).' 
        : 'Attendance recorded successfully! Present marked.',
      record,
    });
  } catch (error: unknown) {
    console.error('Mark attendance API error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
