/**
 * The rising-sign calculator: from a birth date, time and place to the
 * Ascendant, Sun and Moon signs, with everything a visitor needs to judge how
 * certain the answer is. Pure functions; the page script only renders.
 */
import { SIGNS, type Sign } from './zodiac';
import { zonedToUtc, utcToZoned } from './tz';
import { sunLongitude } from './sky';
import { sunSignAt, type IngressTable } from './sun-sign';
import { ascendant, moonLongitudeApparent, splitLongitude } from './ascendant';
import type { YMD } from './dates';

export interface Place { lat: number; lon: number; tz: string }
export interface Position { lon: number; sign: Sign; deg: number; min: number }

const MIN = 60000;
const signAt = (lon: number) => SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)];

function position(lon: number): Position {
  const s = splitLongitude(lon);
  return { lon, sign: SIGNS[s.sign], deg: s.deg, min: s.min };
}

/**
 * Wall-clock birth time → UTC. Uses the IANA time-zone history (DST, wartime
 * time, changes of zone). Where the zone was still on local mean time (an
 * offset that isn't a whole quarter hour, e.g. Istanbul before 1910, Baku
 * before 1924), clocks showed the birthplace's own solar time, so we use the
 * birthplace's longitude instead of the zone's reference city.
 */
export function birthInstant(date: YMD, time: { h: number; mi: number }, place: Place) {
  const z = zonedToUtc(date.y, date.m, date.d, time.h, time.mi, place.tz);
  if (z.offsetMinutes % 15 !== 0) {
    const offsetMinutes = place.lon * 4; // 360° = 24 h
    const utcMs = Date.UTC(date.y, date.m - 1, date.d, time.h, time.mi) - offsetMinutes * MIN;
    return { utcMs, offsetMinutes, status: 'ok' as const, lmt: true };
  }
  return { ...z, lmt: false };
}

/** Local wall-clock 'HH:MM' of an instant, with the same offset rule as birthInstant. */
function localHM(utcMs: number, place: Place, lmtOffset: number | null): string {
  const p = lmtOffset === null ? utcToZoned(utcMs, place.tz) : (() => {
    const d = new Date(utcMs + lmtOffset * MIN);
    return { h: d.getUTCHours(), mi: d.getUTCMinutes() };
  })();
  return `${String(p.h).padStart(2, '0')}:${String(p.mi).padStart(2, '0')}`;
}

/** Sun: sign from the exact ingress table, degree from the analytic formula (kept inside that sign). */
function sunPosition(table: IngressTable, utcMs: number): Position {
  const sign = sunSignAt(table, utcMs);
  const i = SIGNS.indexOf(sign);
  const lon = Math.min(Math.max(sunLongitude(utcMs), i * 30), i * 30 + 29.99);
  return position(lon);
}

export interface RisingResult {
  utcMs: number;
  offsetMinutes: number;
  lmt: boolean;
  dst: 'ok' | 'gap' | 'ambiguous';
  rising: Position;
  /** Local times between which the rising sign is the same (same day, ±4 h at most). */
  window: { from: string; to: string; fromSign: Sign; toSign: Sign; minutesToEdge: number; nearSign: Sign };
  sun: Position;
  moon: Position;
  polar: boolean;
}

export function calcRising(table: IngressTable, date: YMD, time: { h: number; mi: number }, place: Place): RisingResult {
  const b = birthInstant(date, time, place);
  const asc = (t: number) => ascendant(t, place.lat, place.lon);
  const sign = signAt(asc(b.utcMs));
  // Walk minute by minute to the edges of this rising sign (signs rise in 40 min to 3.5 h at mid latitudes).
  let back = 0, fwd = 0;
  while (back < 240 && signAt(asc(b.utcMs - (back + 1) * MIN)) === sign) back++;
  while (fwd < 240 && signAt(asc(b.utcMs + (fwd + 1) * MIN)) === sign) fwd++;
  const lmtOffset = b.lmt ? b.offsetMinutes : null;
  return {
    utcMs: b.utcMs,
    offsetMinutes: b.offsetMinutes,
    lmt: b.lmt,
    dst: b.status,
    rising: position(asc(b.utcMs)),
    window: {
      from: localHM(b.utcMs - back * MIN, place, lmtOffset),
      to: localHM(b.utcMs + fwd * MIN, place, lmtOffset),
      fromSign: signAt(asc(b.utcMs - (back + 1) * MIN)),
      toSign: signAt(asc(b.utcMs + (fwd + 1) * MIN)),
      minutesToEdge: Math.min(back, fwd),
      /** The neighbouring sign on the nearer side: the likely alternative if the recorded time is off. */
      nearSign: signAt(asc(back <= fwd ? b.utcMs - (back + 1) * MIN : b.utcMs + (fwd + 1) * MIN)),
    },
    sun: sunPosition(table, b.utcMs),
    moon: position(moonLongitudeApparent(b.utcMs)),
    polar: Math.abs(place.lat) > 66,
  };
}

export interface NoTimeResult {
  sun: Position;
  /** Moon at local noon. */
  moon: Position;
  /** Set when the Moon changed sign during that local day. */
  moonChange?: { from: Sign; to: Sign; at: string };
  sunChange?: { from: Sign; to: Sign };
}

/** Without a birth time: Sun and Moon at local noon, and whether either changed sign that day. */
export function calcNoTime(table: IngressTable, date: YMD, place: Place): NoTimeResult {
  const start = birthInstant(date, { h: 0, mi: 0 }, place);
  const noon = start.utcMs + 12 * 60 * MIN;
  const end = start.utcMs + (24 * 60 - 1) * MIN;
  const res: NoTimeResult = { sun: sunPosition(table, noon), moon: position(moonLongitudeApparent(noon)) };
  const m0 = signAt(moonLongitudeApparent(start.utcMs)), m1 = signAt(moonLongitudeApparent(end));
  if (m0 !== m1) {
    let lo = start.utcMs, hi = end; // bisect to the minute
    while (hi - lo > MIN) { const mid = (lo + hi) / 2; if (signAt(moonLongitudeApparent(mid)) === m0) lo = mid; else hi = mid; }
    res.moonChange = { from: m0, to: m1, at: localHM(hi, place, start.lmt ? start.offsetMinutes : null) };
  }
  const s0 = sunSignAt(table, start.utcMs), s1 = sunSignAt(table, end);
  if (s0 !== s1) res.sunChange = { from: s0, to: s1 };
  return res;
}
