import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

type DraftSubject = {
  code: string;
  name: string;
  semester: number;
  electiveGroup?: string;
};

const COURSE_CODE = /\b[A-Z]{3,5}\d{4}[A-Z]?\b/g;

function parseCurriculum(lines: string[]): DraftSubject[] {
  const subjects: DraftSubject[] = [];
  let semester = 0;
  let electiveGroup: string | undefined;

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+/g, ' ').trim();
    const semesterMatch = line.match(/\b(I|II|III|IV|V|VI|VII|VIII)\s+SEMESTER\b/i);
    if (semesterMatch) {
      const semesterMap: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8 };
      semester = semesterMap[semesterMatch[1].toUpperCase()];
      electiveGroup = undefined;
      continue;
    }
    if (!semester) continue;

    const codeMatches = [...line.matchAll(COURSE_CODE)];
    if (!codeMatches.length) continue;
    const codeMatch = codeMatches[0];
    const code = codeMatch[0];
    const prefix = line.slice(0, codeMatch.index).replace(/[\d.)\s]+$/g, '').trim();
    const name = line.slice((codeMatch.index || 0) + code.length).replace(/^\s*[-:]?\s*/, '').trim();
    if (!name || /^(course|title)$/i.test(name)) continue;
    const normalizedName = name.replace(/\s+/g, ' ').trim();
    const isElective = /\b(elective|open elective)\b/i.test(normalizedName);
    electiveGroup = isElective ? `${code} - ${normalizedName}` : undefined;
    subjects.push({
      code,
      name: normalizedName,
      semester,
      ...(electiveGroup ? { electiveGroup } : {}),
    });
    // Some PDF extractors split the elective's option titles onto later rows.
    // They have no course code in the source, so they are deliberately not imported as courses.
    void prefix;
  }

  return subjects;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File) || !file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json({ error: 'Choose a PDF program structure.' }, { status: 400 });
    }
    if (file.size > 20 * 1024 * 1024) {
      return NextResponse.json({ error: 'PDFs must be 20 MB or smaller.' }, { status: 413 });
    }

    // @ts-expect-error PDF.js legacy build publishes runtime ESM without a TS declaration entry.
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const lines: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const rows = new Map<number, Array<{ x: number; text: string }>>();
      for (const item of content.items) {
        if (!('str' in item) || !item.str.trim()) continue;
        const transform = item.transform as number[];
        const y = Math.round(transform[5]);
        const row = rows.get(y) || [];
        row.push({ x: transform[4], text: item.str });
        rows.set(y, row);
      }
      lines.push(...[...rows.entries()]
        .sort(([a], [b]) => b - a)
        .map(([, row]) => row.sort((a, b) => a.x - b.x).map((part) => part.text).join(' ')));
    }
    const subjects = parseCurriculum(lines);
    if (!subjects.length) {
      return NextResponse.json({ error: 'No coded subjects found. This PDF may be scanned; OCR is not enabled yet.' }, { status: 422 });
    }
    const seen = new Set<string>();
    const uniqueSubjects = subjects.filter((subject) => {
      const key = subject.code.toUpperCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return NextResponse.json({ subjects: uniqueSubjects, pages: pdf.numPages });
  } catch (error) {
    console.error('Program structure PDF parse failed:', error);
    return NextResponse.json({ error: 'Could not read this PDF. Try a text based PDF.' }, { status: 422 });
  }
}
