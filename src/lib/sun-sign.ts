import { SIGNS, type Sign } from './zodiac';
import { zonedToUtc, utcToZoned } from './tz';
import type { YMD } from './dates';

export interface IngressTableJSON { firstSign: number; firstMinute: number; deltas: number[] }

/** Decoded table: sorted ingress instants (ms UTC); ingress i starts sign (firstSign + i) % 12. */
export interface IngressTable { firstSign: number; times: Float64Array }

export function decodeIngress(json: IngressTableJSON): IngressTable {
  const times = new Float64Array(json.deltas.length + 1);
  let m = json.firstMinute;
  times[0] = m * 60000;
  json.deltas.forEach((dm, i) => { m += dm; times[i + 1] = m * 60000; });
  return { firstSign: json.firstSign, times };
}

const signOf = (t: IngressTable, i: number): Sign => SIGNS[(t.firstSign + i) % 12];

/** Index of the last ingress at or before `utcMs` (-1 if before the table). */
function lastIngressIndex(t: IngressTable, utcMs: number): number {
  let lo = 0, hi = t.times.length - 1, ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (t.times[mid] <= utcMs) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
}

/** Sun sign at an instant. Throws outside the table's range (Dec 1899 – Jan 2101). */
export function sunSignAt(t: IngressTable, utcMs: number): Sign {
  const i = lastIngressIndex(t, utcMs);
  if (i < 0 || i >= t.times.length - 1) throw new RangeError('date outside supported range');
  return signOf(t, i);
}

export interface SunSignResult {
  /** Sign for the given time, or for the start of the day when the time is unknown. */
  sign: Sign;
  /** Set when the Sun changed sign during this calendar day in this time zone. */
  cusp?: {
    from: Sign;
    to: Sign;
    /** The ingress instant, UTC ms. */
    atUtcMs: number;
    /** Local wall-clock time of the ingress, 'HH:MM'. */
    atLocal: string;
  };
  /** True if the sign is certain: no sign change that day, or a birth time was given. */
  certain: boolean;
}

/**
 * Sun sign for a birth date (and optional time) in a given IANA time zone.
 * Without a time, a day on which the Sun changes sign is reported as a cusp
 * with the exact local change time instead of guessing.
 */
export function findSunSign(
  t: IngressTable, date: YMD, timeZone: string, time?: { h: number; mi: number } | null,
): SunSignResult {
  const start = zonedToUtc(date.y, date.m, date.d, 0, 0, timeZone).utcMs;
  const next = new Date(Date.UTC(date.y, date.m - 1, date.d + 1));
  const end = zonedToUtc(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate(), 0, 0, timeZone).utcMs;

  const iStart = lastIngressIndex(t, start);
  const iEnd = lastIngressIndex(t, end - 1);
  if (iStart < 0 || iEnd >= t.times.length - 1) throw new RangeError('date outside supported range');

  let cusp: SunSignResult['cusp'];
  if (iEnd > iStart) {
    const at = t.times[iEnd];
    const z = utcToZoned(at, timeZone);
    cusp = {
      from: signOf(t, iStart), to: signOf(t, iEnd), atUtcMs: at,
      atLocal: `${String(z.h).padStart(2, '0')}:${String(z.mi).padStart(2, '0')}`,
    };
  }
  if (time) {
    const at = zonedToUtc(date.y, date.m, date.d, time.h, time.mi, timeZone).utcMs;
    return { sign: sunSignAt(t, at), cusp, certain: true };
  }
  return { sign: signOf(t, iStart), cusp, certain: !cusp };
}

/**
 * Typical date range of each sign: the most frequent ingress day (UTC) over
 * `fromYear`–`toYear`. Used for the static reference table.
 */
export function typicalRanges(t: IngressTable, fromYear = 1940, toYear = 2030) {
  const counts = SIGNS.map(() => new Map<string, number>());
  for (let i = 0; i < t.times.length; i++) {
    const d = new Date(t.times[i]);
    if (d.getUTCFullYear() < fromYear || d.getUTCFullYear() > toYear) continue;
    const key = `${d.getUTCMonth() + 1}-${d.getUTCDate()}`;
    const c = counts[(t.firstSign + i) % 12];
    c.set(key, (c.get(key) ?? 0) + 1);
  }
  const startOf = counts.map((c) => {
    const [key] = [...c.entries()].sort((a, b) => b[1] - a[1])[0];
    const [m, d] = key.split('-').map(Number);
    return { m, d };
  });
  return SIGNS.map((sign, i) => {
    const s = startOf[i];
    const n = startOf[(i + 1) % 12];
    const endDate = new Date(Date.UTC(2001, n.m - 1, n.d - 1)); // non-leap reference year
    return { sign, start: s, end: { m: endDate.getUTCMonth() + 1, d: endDate.getUTCDate() } };
  });
}
