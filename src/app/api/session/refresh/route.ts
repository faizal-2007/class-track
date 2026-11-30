import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateSignedSessionToken } from '@/lib/tokenSecurity';
import { supabaseAdmin, isServerSupabaseConfigured } from '@/lib/supabaseServer';

export async function POST(request: Request) {
  try {
    const { sessionId, classId } = await request.json();

    if (!sessionId || !classId) {
      return NextResponse.json({ error: 'Session ID and Class ID are required' }, { status: 400 });
    }

    const { token } = generateSignedSessionToken(classId, 5);
    const updated = db.updateSessionToken(sessionId, token);

    if (isServerSupabaseConfigured && supabaseAdmin) {
      try {
        await supabaseAdmin
          .from('attendance_sessions')
          .update({ session_token: token })
          .eq('id', sessionId);
      } catch (err) {
        console.warn('Supabase session token refresh error:', err);
      }
    }

    return NextResponse.json({
      success: true,
      session: updated || { id: sessionId, session_token: token },
    });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'Failed to refresh token' }, { status: 500 });
  }
}
