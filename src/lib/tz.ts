/**
 * Minimal IANA time-zone arithmetic on top of Intl (the browser's/Node's tzdata).
 * No library: Luxon would add ~20 KB gzipped and reads the same Intl data anyway.
 */
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23',
      year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric',
    });
    formatters.set(timeZone, f);
  }
  return f;
}

/** UTC offset in minutes (east positive) of `timeZone` at instant `utcMs`. */
export function tzOffsetMinutes(utcMs: number, timeZone: string): number {
  const p: Record<string, number> = {};
  for (const { type, value } of formatter(timeZone).formatToParts(new Date(utcMs))) {
    if (type !== 'literal' && type !== 'era') p[type] = Number(value);
  }
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const truncated = Math.floor(utcMs / 1000) * 1000;
  return Math.round((asUtc - truncated) / 60000);
}

export interface ZonedResult {
  utcMs: number;
  offsetMinutes: number;
  /** 'gap': local time skipped by a DST jump (we shift forward); 'ambiguous': occurs twice (we take the first). */
  status: 'ok' | 'gap' | 'ambiguous';
}

/** Converts a wall-clock time in `timeZone` to a UTC instant. Months are 1-based. */
export function zonedToUtc(y: number, mo: number, d: number, h: number, mi: number, timeZone: string): ZonedResult {
  const local = Date.UTC(y, mo - 1, d, h, mi);
  // Years 0–99 would be mapped to 1900–1999 by Date.UTC; not needed here (range 1900–2100).
  const DAY = 86400000;
  const before = tzOffsetMinutes(local - DAY, timeZone);
  const after = tzOffsetMinutes(local + DAY, timeZone);
  const candidates = [...new Set([before, after])];
  const valid = candidates.filter((o) => tzOffsetMinutes(local - o * 60000, timeZone) === o);
  if (valid.length === 1) return { utcMs: local - valid[0] * 60000, offsetMinutes: valid[0], status: 'ok' };
  if (valid.length > 1) {
    const o = Math.max(...valid); // first occurrence: the earlier instant has the larger offset
    return { utcMs: local - o * 60000, offsetMinutes: o, status: 'ambiguous' };
  }
  // Gap: interpret with the pre-transition offset, which lands after the jump.
  const utcMs = local - before * 60000;
  return { utcMs, offsetMinutes: tzOffsetMinutes(utcMs, timeZone), status: 'gap' };
}

/** Wall-clock parts of an instant in `timeZone`. */
export function utcToZoned(utcMs: number, timeZone: string) {
  const o = tzOffsetMinutes(utcMs, timeZone);
  const d = new Date(utcMs + o * 60000);
  return {
    y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(),
    h: d.getUTCHours(), mi: d.getUTCMinutes(), offsetMinutes: o,
  };
}

export function isValidTimeZone(tz: string): boolean {
  try { formatter(tz); return true; } catch { return false; }
}
