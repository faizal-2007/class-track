import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { supabaseAdmin, isServerSupabaseConfigured } from '@/lib/supabaseServer';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const title = (formData.get('title') as string) || 'Program Structure';
    const program = ((formData.get('program') as string) || 'ALL') as 'ALL' | 'CSE' | 'AIML';
    const academicYear = (formData.get('academicYear') as string) || '2025-26';
    const description = (formData.get('description') as string) || '';
    const uploadedBy = (formData.get('uploaded_by') as string) || 'de9e65e9-dc11-4d28-ad7e-232f0bd40e00'; // Program Manager or Dean UUID

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No PDF file uploaded' },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json(
        { success: false, error: 'Only PDF documents (.pdf) are allowed' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Format safe filename
    const safeBaseName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${Date.now()}_${safeBaseName}`;

    // Target directory: public/documents for local fallback/cache
    const uploadDir = path.join(process.cwd(), 'public', 'documents');
    await fs.mkdir(uploadDir, { recursive: true });
    const localFilePath = path.join(uploadDir, storagePath);
    await fs.writeFile(localFilePath, buffer);

    let publicFileUrl = `/documents/${storagePath}`;
    let insertedDocId = crypto.randomUUID();

    // Persist to Supabase Storage and database table if configured
    if (isServerSupabaseConfigured && supabaseAdmin) {
      try {
        const { data: uploadRes, error: uploadErr } = await supabaseAdmin.storage
          .from('classtrack-program-structures')
          .upload(storagePath, buffer, {
            contentType: 'application/pdf',
            upsert: true,
          });

        if (!uploadErr && uploadRes) {
          const { data: pubData } = supabaseAdmin.storage
            .from('classtrack-program-structures')
            .getPublicUrl(storagePath);
          if (pubData?.publicUrl) {
            publicFileUrl = pubData.publicUrl;
          }
        } else if (uploadErr) {
          console.warn('Supabase storage upload warning:', uploadErr.message);
        }

        // Insert row into program_documents table
        const { data: rowData, error: dbErr } = await supabaseAdmin
          .from('program_documents')
          .insert({
            id: insertedDocId,
            title,
            program,
            academic_year: academicYear,
            file_name: file.name,
            file_size_bytes: buffer.length,
            storage_path: storagePath,
            description,
            uploaded_by: uploadedBy,
          })
          .select()
          .maybeSingle();

        if (rowData?.id) {
          insertedDocId = rowData.id;
        } else if (dbErr) {
          console.warn('Supabase program_documents insert warning:', dbErr.message);
        }
      } catch (sbErr) {
        console.error('Supabase persistence error during PDF upload:', sbErr);
      }
    }

    const fileSizeKb = Math.max(1, Math.round(buffer.length / 1024));
    const fileSizeFormatted = fileSizeKb > 1024 
      ? `${(fileSizeKb / 1024).toFixed(1)} MB` 
      : `${fileSizeKb} KB`;

    return NextResponse.json({
      success: true,
      document: {
        id: insertedDocId,
        title,
        program,
        academic_year: academicYear,
        file_name: file.name,
        file_size: fileSizeFormatted,
        file_url: publicFileUrl,
        storage_path: storagePath,
        description,
      }
    });
  } catch (error) {
    console.error('Error saving uploaded PDF:', error);
    return NextResponse.json(
      { success: false, error: 'Server error processing PDF upload' },
      { status: 500 }
    );
  }
}
