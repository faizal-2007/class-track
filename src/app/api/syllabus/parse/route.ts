import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

export async function POST(req: NextRequest) {
  try {
    const headerKey = req.headers.get('x-gemini-api-key')?.trim();
    const apiKey = headerKey || process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error: 'GEMINI_API_KEY is not configured. Set GEMINI_API_KEY in .env.local or Supabase Secrets.',
          needsApiKey: true,
        },
        { status: 500 }
      );
    }

    if (headerKey && !process.env.GEMINI_API_KEY) {
      process.env.GEMINI_API_KEY = headerKey;
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "Missing 'file' field in formData" },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      return NextResponse.json(
        { success: false, error: 'Uploaded file must be a PDF document (.pdf)' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const base64Pdf = buffer.toString('base64');

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          inlineData: {
            data: base64Pdf,
            mimeType: 'application/pdf',
          },
        },
        {
          text: 'Extract all courses and subjects from this university curriculum PDF according to the exact extraction rules.',
        },
      ],
      config: {
        systemInstruction: `You are an expert university academic curriculum parser specializing in university syllabi, schemes of teaching, course structures, and credit distribution tables.

CRITICAL EXTRACTION RULES:
1. MERGE SEMESTER TABLES: When a semester's course table splits across page breaks, merge all courses under the exact same semester heading (e.g. "I SEMESTER", "II SEMESTER", "III SEMESTER"). Do NOT duplicate or drop semester headings on continuation pages.
2. EXTRACT EVERY ROW: Ignore missing or non-sequential Serial Numbers (Sl. No.) and capture every single valid course row in the table (theory, laboratory, project, internships, seminars).
3. ELECTIVE FORMATTING: For elective groups containing numbered sub-options (e.g. "Professional Elective I" with "1) Introduction to Artificial Intelligence", "2) Introduction to Data Science"), format course_title cleanly to clearly include the elective category name followed by its numbered options.
4. CLEAN ARTIFACTS: Fix obvious OCR or PDF line-break artifacts (e.g., "Professional Elective - I V" -> "Professional Elective - IV", "B. T ech" -> "B.Tech", fragmented course codes, or line wraps inside titles).
5. STRUCTURED SCHEMA: Return a flat JSON array of course objects containing:
   - "semester": Clean semester title (e.g. "I SEMESTER", "III SEMESTER")
   - "course": Official alphanumeric course code (e.g. "BAEC1008A", "21CS31")
   - "course_title": Full course title with any elective options nicely combined.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              semester: {
                type: Type.STRING,
                description: 'The semester heading, e.g. "I SEMESTER", "III SEMESTER"',
              },
              course: {
                type: Type.STRING,
                description: 'The course code, e.g. "BAEC1008A", "21CS31"',
              },
              course_title: {
                type: Type.STRING,
                description: 'The full course name or elective group with clean formatting',
              },
            },
            required: ['semester', 'course', 'course_title'],
          },
        },
      },
    });

    const responseText = response.text || '[]';
    let extractedCourses = [];
    try {
      extractedCourses = JSON.parse(responseText);
    } catch {
      const cleaned = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      extractedCourses = JSON.parse(cleaned);
    }

    return NextResponse.json({
      success: true,
      fileName: file.name,
      count: extractedCourses.length,
      courses: extractedCourses,
    });
  } catch (error: any) {
    console.error('API /api/syllabus/parse error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to parse syllabus PDF' },
      { status: 500 }
    );
  }
}
