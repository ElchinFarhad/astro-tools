export interface YMD { y: number; m: number; d: number }

export const MIN_YEAR = 1900;
export const MAX_YEAR = 2100;

/** Parses 'YYYY-MM-DD' (the value of <input type="date">); null if invalid or out of range. */
export function parseISODate(s: string): YMD | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (y < MIN_YEAR || y > MAX_YEAR || mo < 1 || mo > 12 || d < 1) return null;
  if (d > daysInMonth(y, mo)) return null;
  return { y, m: mo, d };
}

/** Parses 'HH:MM' (the value of <input type="time">). */
export function parseTime(s: string): { h: number; mi: number } | null {
  const m = /^(\d{2}):(\d{2})/.exec(s.trim());
  if (!m) return null;
  const h = +m[1], mi = +m[2];
  return h < 24 && mi < 60 ? { h, mi } : null;
}

export function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function daysInMonth(y: number, m: number): number {
  return [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}

export const toISO = ({ y, m, d }: YMD) =>
  `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
