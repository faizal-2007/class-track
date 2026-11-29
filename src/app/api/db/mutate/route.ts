import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, isServerSupabaseConfigured } from '@/lib/supabaseServer';

export async function POST(req: NextRequest) {
  if (!isServerSupabaseConfigured || !supabaseAdmin) {
    return NextResponse.json(
      { success: false, error: 'Supabase server credentials not configured' },
      { status: 500 }
    );
  }

  try {
    const body = await req.json();
    const { action, table, data, id, query } = body;

    const allowedTables = [
      'departments',
      'courses',
      'sections',
      'profiles',
      'program_documents',
      'classes',
      'attendance_sessions',
      'attendance_records',
      'enrollments',
      'academic_calendar',
    ];

    if (!allowedTables.includes(table)) {
      return NextResponse.json(
        { success: false, error: `Table '${table}' not permitted` },
        { status: 400 }
      );
    }

    const tableRef = supabaseAdmin.from(table);

    if (action === 'insert') {
      const { data: result, error } = await tableRef.insert(data).select();
      if (error) {
        console.error(`Supabase INSERT ${table} error:`, error);
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      }
      return NextResponse.json({ success: true, data: result });
    }

    if (action === 'upsert') {
      const { data: result, error } = await tableRef.upsert(data).select();
      if (error) {
        console.error(`Supabase UPSERT ${table} error:`, error);
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      }
      return NextResponse.json({ success: true, data: result });
    }

    if (action === 'update') {
      if (!id && !query) {
        return NextResponse.json(
          { success: false, error: 'id or query required for update' },
          { status: 400 }
        );
      }
      let builder = tableRef.update(data);
      if (id) {
        builder = builder.eq('id', id);
      } else if (query) {
        Object.entries(query).forEach(([k, v]) => {
          builder = builder.eq(k, v);
        });
      }
      const { data: result, error } = await builder.select();
      if (error) {
        console.error(`Supabase UPDATE ${table} error:`, error);
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      }
      return NextResponse.json({ success: true, data: result });
    }

    if (action === 'delete') {
      if (!id && !query && (!data || Object.keys(data).length === 0)) {
        // Broad delete - check if whole table clear is intended
        const { error } = await tableRef.delete().neq('id', '00000000-0000-0000-0000-000000000000');
        if (error) {
          console.error(`Supabase DELETE ALL ${table} error:`, error);
          return NextResponse.json({ success: false, error: error.message }, { status: 400 });
        }
        return NextResponse.json({ success: true });
      }

      let builder = tableRef.delete();
      if (id) {
        builder = builder.eq('id', id);
      } else if (query) {
        Object.entries(query).forEach(([k, v]) => {
          builder = builder.eq(k, v);
        });
      }
      const { error } = await builder;
      if (error) {
        console.error(`Supabase DELETE ${table} error:`, error);
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: `Invalid action '${action}'` }, { status: 400 });
  } catch (err: any) {
    console.error('Mutation handler error:', err);
    return NextResponse.json({ success: false, error: err?.message || 'Server error' }, { status: 500 });
  }
}
