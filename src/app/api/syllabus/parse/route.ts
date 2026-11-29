import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import zlib from 'zlib';

function parseNativePdfSyllabus(buffer: Buffer): Array<{ semester: string; course: string; course_title: string }> {
  const str = buffer.toString('binary');
  const cmaps: Record<number, string> = {};

  // 1. Extract all ToUnicode CMAP character mappings
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;
  while ((match = streamRegex.exec(str)) !== null) {
    const streamData = Buffer.from(match[1], 'binary');
    try {
      const s = zlib.inflateSync(streamData).toString('utf8');
      if (s.includes('beginbfchar') || s.includes('beginbfrange')) {
        const charMatches = s.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g);
        for (const m of charMatches) {
          cmaps[parseInt(m[1], 16)] = String.fromCharCode(parseInt(m[2], 16));
        }
        const rangeMatches = s.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g);
        for (const m of rangeMatches) {
          const start = parseInt(m[1], 16);
          const end = parseInt(m[2], 16);
          let target = parseInt(m[3], 16);
          for (let c = start; c <= end; c++) {
            cmaps[c] = String.fromCharCode(target++);
          }
        }
      }
    } catch {
      // not a compressed deflate stream, continue
    }
  }

  // 2. Decode text streams
  streamRegex.lastIndex = 0;
  const pages: string[] = [];
  while ((match = streamRegex.exec(str)) !== null) {
    const streamData = Buffer.from(match[1], 'binary');
    try {
      const s = zlib.inflateSync(streamData).toString('utf8');
      if (s.includes('TJ') || s.includes('Tj')) {
        let pageText = '';
        const tokenRegex = /\[(.*?)\]\s*TJ|\((.*?)\)\s*Tj/g;
        let tm;
        while ((tm = tokenRegex.exec(s)) !== null) {
          const block = tm[1] || tm[2] || '';
          const hexParts = block.matchAll(/<([0-9A-Fa-f]+)>/g);
          for (const hp of hexParts) {
            const hex = hp[1];
            for (let i = 0; i < hex.length; i += 4) {
              const code = parseInt(hex.substr(i, 4), 16);
              pageText += cmaps[code] || '';
            }
          }
          const literalParts = block.matchAll(/\((.*?)\)/g);
          for (const lp of literalParts) {
            pageText += lp[1];
          }
          pageText += ' ';
        }
        if (pageText.trim().length > 20) {
          pages.push(pageText);
        }
      }
    } catch {
      // ignore
    }
  }

  // 3. Extract semesters and course rows
  const courses: Array<{ semester: string; course: string; course_title: string }> = [];
  let currentSemester = 'I SEMESTER';

  for (const page of pages) {
    // Detect semester heading e.g. "I SEMESTER", "IV SEMESTER", "VII SEMESTER"
    const semMatch = page.match(/\b([I|V|X]+)\s*SEMESTER\b/i);
    if (semMatch) {
      currentSemester = `${semMatch[1].toUpperCase()} SEMESTER`;
    }

    // Match alphanumeric course codes (e.g., BAEC1008A, BMAT1001, BPHY1002, 21CS31, CS101)
    const codeRegex = /\b([B|C][A-Z]{2,5}\s*[0-9]{3,5}[A-Z]?)\b/gi;
    let cm;
    const foundCodes: Array<{ code: string; index: number; rawLen: number }> = [];
    while ((cm = codeRegex.exec(page)) !== null) {
      const cleanCode = cm[1].replace(/\s+/g, '').toUpperCase();
      foundCodes.push({ code: cleanCode, index: cm.index, rawLen: cm[1].length });
    }

    for (let i = 0; i < foundCodes.length; i++) {
      const cur = foundCodes[i];
      const next = foundCodes[i + 1];
      const rawTitle = page.substring(
        cur.index + cur.rawLen,
        next ? next.index : cur.index + cur.rawLen + 180
      );

      // Clean title artifacts
      let cleanTitle = rawTitle
        .replace(/YENEPOYA[\s\S]*/gi, '')
        .replace(/\b\d+\s*$/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      // Clean trailing serial numbers or table line numbers
      cleanTitle = cleanTitle.replace(/\s+\d+\s*$/, '').trim();

      // Remove obvious artifacts
      cleanTitle = cleanTitle.replace(/Professional Elective - I V/g, 'Professional Elective - IV');

      if (cleanTitle.length > 2) {
        courses.push({
          semester: currentSemester,
          course: cur.code,
          course_title: cleanTitle,
        });
      }
    }
  }

  return courses;
}

export async function POST(req: NextRequest) {
  try {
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

    // 1. If GEMINI_API_KEY is available, try Gemini 2.5 Flash
    const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (apiKey) {
      try {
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
2. EXTRACT EVERY ROW: Capture every valid course row in the table (theory, laboratory, project, internships, seminars).
3. ELECTIVE FORMATTING: For elective groups containing numbered sub-options, format course_title cleanly to clearly include the elective category name followed by its numbered options.
4. CLEAN ARTIFACTS: Fix obvious OCR or PDF line-break artifacts (e.g., "Professional Elective - I V" -> "Professional Elective - IV", "B. T ech" -> "B.Tech").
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
                  semester: { type: Type.STRING },
                  course: { type: Type.STRING },
                  course_title: { type: Type.STRING },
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

        if (Array.isArray(extractedCourses) && extractedCourses.length > 0) {
          return NextResponse.json({
            success: true,
            fileName: file.name,
            count: extractedCourses.length,
            courses: extractedCourses,
          });
        }
      } catch (geminiError) {
        console.warn('Gemini extraction had an issue, falling back to native PDF parser:', geminiError);
      }
    }

    // 2. Native PDF extraction (guaranteed zero-dependency fallback)
    const nativeCourses = parseNativePdfSyllabus(buffer);
    if (nativeCourses.length > 0) {
      return NextResponse.json({
        success: true,
        fileName: file.name,
        count: nativeCourses.length,
        courses: nativeCourses,
      });
    }

    return NextResponse.json(
      { success: false, error: 'Could not extract course rows from the provided PDF.' },
      { status: 422 }
    );
  } catch (error: any) {
    console.error('Syllabus parse error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Internal error while processing syllabus PDF.',
      },
      { status: 500 }
    );
  }
}
