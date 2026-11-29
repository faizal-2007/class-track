import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const title = (formData.get('title') as string) || 'Program Structure';
    const program = (formData.get('program') as string) || 'ALL';
    const academicYear = (formData.get('academicYear') as string) || '2025-26';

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
    const fileName = `${Date.now()}_${safeBaseName}`;

    // Target directory: public/documents
    const uploadDir = path.join(process.cwd(), 'public', 'documents');
    await fs.mkdir(uploadDir, { recursive: true });

    const filePath = path.join(uploadDir, fileName);
    await fs.writeFile(filePath, buffer);

    const fileUrl = `/documents/${fileName}`;
    const fileSizeKb = Math.max(1, Math.round(buffer.length / 1024));
    const fileSizeFormatted = fileSizeKb > 1024 
      ? `${(fileSizeKb / 1024).toFixed(1)} MB` 
      : `${fileSizeKb} KB`;

    return NextResponse.json({
      success: true,
      document: {
        title,
        program,
        academic_year: academicYear,
        file_name: file.name,
        file_size: fileSizeFormatted,
        file_url: fileUrl,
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
