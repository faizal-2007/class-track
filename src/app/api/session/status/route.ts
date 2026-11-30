import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { supabaseAdmin, isServerSupabaseConfigured } from '@/lib/supabaseServer';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');
    const classId = searchParams.get('classId');

    if (sessionId) {
      let records = db.getRecordsForSession(sessionId);
      if (records.length === 0 && isServerSupabaseConfigured && supabaseAdmin) {
        const { data } = await supabaseAdmin
          .from('attendance_records')
          .select('*')
          .eq('session_id', sessionId)
          .order('marked_at', { ascending: false });
        if (data && data.length > 0) records = data as any;
      }
      return NextResponse.json({ success: true, records });
    }

    if (classId) {
      let activeSession = db.getActiveSessionForClass(classId);
      if (!activeSession && isServerSupabaseConfigured && supabaseAdmin) {
        const { data } = await supabaseAdmin
          .from('attendance_sessions')
          .select('*')
          .eq('class_id', classId)
          .eq('is_active', true)
          .gt('expires_at', new Date().toISOString())
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (data) activeSession = data as any;
      }

      let records = activeSession ? db.getRecordsForSession(activeSession.id) : [];
      if (activeSession && isServerSupabaseConfigured && supabaseAdmin) {
        const { data: recs } = await supabaseAdmin
          .from('attendance_records')
          .select('*')
          .eq('session_id', activeSession.id)
          .order('marked_at', { ascending: false });
        if (recs && recs.length > 0) records = recs as any;
      }

      return NextResponse.json({ success: true, session: activeSession, records });
    }

    return NextResponse.json({ error: 'sessionId or classId parameter required' }, { status: 400 });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'Failed to fetch session status' }, { status: 500 });
  }
}
