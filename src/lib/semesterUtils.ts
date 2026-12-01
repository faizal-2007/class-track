export function parseSemesterNumber(
  semester: string | number | undefined | null,
  code?: string
): number {
  if (semester !== undefined && semester !== null) {
    if (typeof semester === 'number' && Number.isFinite(semester) && semester >= 1 && semester <= 12) {
      return semester;
    }
    const s = String(semester).trim().toUpperCase();
    if (s) {
      // Check Roman numerals from longest to shortest
      if (/\bVIII\b/.test(s) || s.startsWith('VIII') || s.includes('VIII')) return 8;
      if (/\bVII\b/.test(s) || s.startsWith('VII') || s.includes('VII')) return 7;
      if (/\bVI\b/.test(s) || s.startsWith('VI') || s.includes('VI')) return 6;
      if (/\bIV\b/.test(s) || s.startsWith('IV') || s.includes('IV')) return 4;
      if (/\bV\b/.test(s) || s.startsWith('V') || s.includes('V')) return 5;
      if (/\bIII\b/.test(s) || s.startsWith('III') || s.includes('III')) return 3;
      if (/\bII\b/.test(s) || s.startsWith('II') || s.includes('II')) return 2;
      if (/\bI\b/.test(s) || s.startsWith('I ') || s === 'I' || s.includes('I SEMESTER')) return 1;

      // Extract explicit digits if present (e.g., "Semester 3", "Sem 4")
      const match = s.match(/\d+/);
      if (match) {
        const num = parseInt(match[0], 10);
        if (!isNaN(num) && num >= 1 && num <= 12) return num;
      }
    }
  }

  // Fallback to course code pattern if available
  if (code) {
    const c = String(code).trim().toUpperCase();
    // 4-digit subject code e.g. BMAT1001 -> 1, BETC2004 -> 2, BPCC3001 -> 3, BPCC4001 -> 4
    const match4Digit = c.match(/[A-Z]+([1-8])\d{3}[A-Z]?/);
    if (match4Digit) return parseInt(match4Digit[1], 10);

    // VTU or College scheme e.g. 18CS31 -> 3, 21CS42 -> 4, BCS301 -> 3
    const matchVtu = c.match(/(?:18|21|22)?(?:CS|IS|EC|EE|ME|AI)([1-8])\d{1,2}/);
    if (matchVtu) return parseInt(matchVtu[1], 10);

    const matchBcs = c.match(/B[A-Z]{2}([1-8])\d{2}/);
    if (matchBcs) return parseInt(matchBcs[1], 10);
  }

  return 1;
}
