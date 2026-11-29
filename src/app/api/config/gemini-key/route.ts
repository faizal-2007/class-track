import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  const key = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  const hasKey = Boolean(key && key.trim().length > 5);
  const maskedKey = hasKey
    ? `${key!.slice(0, 6)}...${key!.slice(-4)}`
    : undefined;

  return NextResponse.json({ hasKey, maskedKey });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const apiKey = (body.apiKey || '').trim();

    if (!apiKey || apiKey.length < 10) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid Gemini API key (starts with AIzaSy...)' },
        { status: 400 }
      );
    }

    // Set in current process runtime memory
    process.env.GEMINI_API_KEY = apiKey;
    process.env.NEXT_PUBLIC_GEMINI_API_KEY = apiKey;

    // Persist into .env.local file
    const envPath = path.join(process.cwd(), '.env.local');
    let envContent = '';
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
    }

    if (envContent.includes('GEMINI_API_KEY=')) {
      envContent = envContent.replace(
        /GEMINI_API_KEY=.*/g,
        `GEMINI_API_KEY=${apiKey}`
      );
    } else {
      envContent += `\n# Google Gemini API Key for PDF Syllabus Extraction\nGEMINI_API_KEY=${apiKey}\n`;
    }

    fs.writeFileSync(envPath, envContent, 'utf8');

    return NextResponse.json({
      success: true,
      message: 'Gemini API key configured and persisted successfully!',
      maskedKey: `${apiKey.slice(0, 6)}...${apiKey.slice(-4)}`,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to save Gemini API key' },
      { status: 500 }
    );
  }
}
