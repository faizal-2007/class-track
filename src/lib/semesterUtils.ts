export interface AcademicYearLevelConfig {
  year: 1 | 2 | 3 | 4;
  label: string;
  shortLabel: string;
  semesters: [number, number];
}

export const ACADEMIC_YEAR_LEVELS: AcademicYearLevelConfig[] = [
  { year: 1, label: '1st Year', shortLabel: 'Year 1', semesters: [1, 2] },
  { year: 2, label: '2nd Year', shortLabel: 'Year 2', semesters: [3, 4] },
  { year: 3, label: '3rd Year', shortLabel: 'Year 3', semesters: [5, 6] },
  { year: 4, label: '4th Year', shortLabel: 'Year 4', semesters: [7, 8] },
];

export const DEFAULT_ACADEMIC_BATCHES = ['2023-24', '2024-25', '2025-26', '2026-27'];

export function getSemestersForAcademicYearLevel(yearLevel: number): [number, number] {
  const found = ACADEMIC_YEAR_LEVELS.find((y) => y.year === Number(yearLevel));
  return found ? found.semesters : [1, 2];
}

export function getAcademicYearLevelFromSemester(sem: number | string | undefined | null): 1 | 2 | 3 | 4 {
  const parsed = typeof sem === 'number' ? sem : parseSemesterNumber(sem);
  if (parsed <= 2) return 1;
  if (parsed <= 4) return 2;
  if (parsed <= 6) return 3;
  return 4;
}

export function getYearLabelFromLevel(level: number): string {
  return ACADEMIC_YEAR_LEVELS.find((y) => y.year === Number(level))?.label || '1st Year';
}

export function parseCourseAcademicYear(
  rawSemester: string | number | undefined | null,
  explicitAy?: string | null
): string | undefined {
  if (explicitAy && String(explicitAy).trim()) {
    return String(explicitAy).trim();
  }
  if (typeof rawSemester === 'string') {
    const ayMatch = rawSemester.match(/\bAY\s*[:\-]?\s*(\d{4}[-–]\d{2,4})\b/i);
    if (ayMatch) return ayMatch[1].replace('–', '-');
    const prefixMatch = rawSemester.match(/^(\d{4}[-–]\d{2,4})\s*::/);
    if (prefixMatch) return prefixMatch[1].replace('–', '-');
  }
  return undefined;
}

export function formatCourseSemesterWithAcademicYear(
  semesterNum: number,
  academicYear?: string | null
): string {
  const cleanSem = Math.min(8, Math.max(1, Math.round(Number(semesterNum) || 1)));
  const cleanAy = academicYear ? academicYear.trim() : '';
  return cleanAy ? `Sem ${cleanSem} | AY ${cleanAy}` : String(cleanSem);
}

export function collectAcademicBatches(
  ...sources: Array<Array<string | undefined | null>>
): string[] {
  const set = new Set<string>(DEFAULT_ACADEMIC_BATCHES);
  for (const list of sources) {
    for (const item of list) {
      const trimmed = item?.trim();
      if (trimmed && trimmed.toLowerCase() !== 'all') {
        set.add(trimmed);
      }
    }
  }
  return Array.from(set).sort();
}

export function parseSemesterNumber(
  semester: string | number | undefined | null,
  code?: string
): number {
  if (semester !== undefined && semester !== null) {
    if (typeof semester === 'number' && Number.isFinite(semester) && semester >= 1 && semester <= 12) {
      return semester;
    }
    // Strip AY batch marker (e.g. "Sem 3 | AY 2025-26" or "2025-26::3") before scanning for digits
    const stripped = String(semester)
      .replace(/\|?\s*AY\s*[:\-]?\s*\d{4}[-–]\d{2,4}/gi, '')
      .replace(/^\d{4}[-–]\d{2,4}\s*::\s*/i, '')
      .trim()
      .toUpperCase();

    if (stripped) {
      // Check Roman numerals from longest to shortest
      if (/\bVIII\b/.test(stripped) || stripped.startsWith('VIII') || stripped.includes('VIII')) return 8;
      if (/\bVII\b/.test(stripped) || stripped.startsWith('VII') || stripped.includes('VII')) return 7;
      if (/\bVI\b/.test(stripped) || stripped.startsWith('VI') || stripped.includes('VI')) return 6;
      if (/\bIV\b/.test(stripped) || stripped.startsWith('IV') || stripped.includes('IV')) return 4;
      if (/\bV\b/.test(stripped) || stripped.startsWith('V') || stripped.includes('V')) return 5;
      if (/\bIII\b/.test(stripped) || stripped.startsWith('III') || stripped.includes('III')) return 3;
      if (/\bII\b/.test(stripped) || stripped.startsWith('II') || stripped.includes('II')) return 2;
      if (/\bI\b/.test(stripped) || stripped.startsWith('I ') || stripped === 'I' || stripped.includes('I SEMESTER')) return 1;

      // Extract explicit digits if present (e.g., "Semester 3", "Sem 4")
      const match = stripped.match(/\d+/);
      if (match) {
        const num = parseInt(match[0], 10);
        if (!isNaN(num) && num >= 1 && num <= 12) return num;
      }
    }
  }

  // Fallback to course code pattern if available
  if (code) {
    const c = String(code).trim().toUpperCase();
    const match4Digit = c.match(/[A-Z]+([1-8])\d{3}[A-Z]?/);
    if (match4Digit) return parseInt(match4Digit[1], 10);

    const matchVtu = c.match(/(?:18|21|22)?(?:CS|IS|EC|EE|ME|AI)([1-8])\d{1,2}/);
    if (matchVtu) return parseInt(matchVtu[1], 10);

    const matchBcs = c.match(/B[A-Z]{2}([1-8])\d{2}/);
    if (matchBcs) return parseInt(matchBcs[1], 10);
  }

  return 1;
}
