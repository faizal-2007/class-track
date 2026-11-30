import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, type, recordId, reviewerName, remarks } = body;

    if (!recordId || !reviewerName) {
      return NextResponse.json({
        success: false,
        error: 'Missing required parameters (recordId, reviewerName).',
      }, { status: 400 });
    }

    if (type === 'od') {
      if (action === 'approve') {
        const updated = db.approveOD(recordId, reviewerName);
        return NextResponse.json({
          success: true,
          message: 'On Duty (OD) request approved successfully. Student attendance marked as Excused.',
          record: updated,
        });
      } else if (action === 'reject') {
        const updated = db.rejectOD(recordId, reviewerName, remarks);
        return NextResponse.json({
          success: true,
          message: 'On Duty (OD) request rejected.',
          record: updated,
        });
      }
    } else if (type === 'medical') {
      if (action === 'approve') {
        const updated = db.approveMedical(recordId, reviewerName);
        return NextResponse.json({
          success: true,
          message: 'Medical leave certificate approved. Student attendance marked as Excused.',
          record: updated,
        });
      } else if (action === 'reject') {
        const updated = db.rejectMedical(recordId, reviewerName, remarks);
        return NextResponse.json({
          success: true,
          message: 'Medical leave certificate rejected.',
          record: updated,
        });
      }
    }

    return NextResponse.json({
      success: false,
      error: 'Invalid action or approval type specified.',
    }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({
      success: false,
      error: err?.message || 'Server error processing approval.',
    }, { status: 500 });
  }
}
