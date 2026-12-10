/**
 * Generates src/data/sky/<year>.json for 2020–2040: everything the "today's sky"
 * page needs to describe any moment of the year without running an ephemeris
 * in the browser.
 *
 * Per year:
 *   start: [sign, retro] for each body at 00:00 UTC on 1 January (BODIES order)
 *   ev:    events sorted by time, each an array starting with the minute of the
 *          year (UTC) and an event type:
 *            [m, 0, body, sign]          body enters sign (tropical, apparent, of date)
 *            [m, 1, body, retro]         station: 1 = turns retrograde, 0 = turns direct
 *            [m, 2, quarter, sign]       Moon phase 0 new, 1 first quarter, 2 full, 3 last quarter; Moon's sign
 *            [m, 3, kind, sign]          eclipse; kind: 0 penumbral, 1 partial, 2 total lunar;
 *                                        3 partial, 4 annular, 5 total, 6 hybrid solar; sign of the Moon at peak
 *
 * Longitudes are apparent geocentric ecliptic longitudes of date (the tropical
 * zodiac), from astronomy-engine. Times are found by bisection to < 1 minute.
 */
import * as Astronomy from 'astronomy-engine';
import { mkdirSync, writeFileSync } from 'node:fs';

export const BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as const;
const BODY_ENUM: Record<(typeof BODIES)[number], Astronomy.Body> = {
  sun: Astronomy.Body.Sun, moon: Astronomy.Body.Moon, mercury: Astronomy.Body.Mercury,
  venus: Astronomy.Body.Venus, mars: Astronomy.Body.Mars, jupiter: Astronomy.Body.Jupiter,
  saturn: Astronomy.Body.Saturn, uranus: Astronomy.Body.Uranus, neptune: Astronomy.Body.Neptune,
  pluto: Astronomy.Body.Pluto,
};
const HOUR = 3600000;
const MINUTE = 60000;
/** Sampling step per body: small enough that no sign change or station can hide between samples. */
const STEP: Record<string, number> = {
  sun: 6 * HOUR, moon: HOUR, mercury: 3 * HOUR, venus: 6 * HOUR, mars: 6 * HOUR,
  jupiter: 24 * HOUR, saturn: 24 * HOUR, uranus: 24 * HOUR, neptune: 24 * HOUR, pluto: 24 * HOUR,
};

export function longitude(body: Astronomy.Body, ms: number): number {
  const t = Astronomy.MakeTime(new Date(ms));
  const v = Astronomy.RotateVector(Astronomy.Rotation_EQJ_ECT(t), Astronomy.GeoVector(body, t, true));
  return Astronomy.SphereFromVector(v).lon;
}
/** Degrees per day, positive = direct. Central difference over ±1 h. */
export function speed(body: Astronomy.Body, ms: number): number {
  let d = longitude(body, ms + HOUR) - longitude(body, ms - HOUR);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d * 12;
}
const signOf = (lon: number) => Math.floor(lon / 30) % 12;

/** Last instant where pred is false, between a (false) and b (true), to the minute. */
function bisect(a: number, b: number, pred: (t: number) => boolean): number {
  while (b - a > 30000) {
    const mid = (a + b) / 2;
    if (pred(mid)) b = mid; else a = mid;
  }
  return Math.round(b / MINUTE) * MINUTE;
}

type Ev = number[];

function bodyEvents(name: (typeof BODIES)[number], t0: number, t1: number): Ev[] {
  const body = BODY_ENUM[name];
  const bi = BODIES.indexOf(name);
  const out: Ev[] = [];
  const step = STEP[name];
  let prevT = t0;
  let prevSign = signOf(longitude(body, t0));
  let prevRetro = name !== 'sun' && name !== 'moon' && speed(body, t0) < 0;
  for (let t = t0 + step; t <= t1 + step; t += step) {
    const sign = signOf(longitude(body, t));
    if (sign !== prevSign) {
      const from = prevSign;
      const at = bisect(prevT, t, (x) => signOf(longitude(body, x)) !== from);
      if (at >= t0 && at < t1) out.push([at, 0, bi, sign]);
      prevSign = sign;
    }
    if (name !== 'sun' && name !== 'moon') {
      const retro = speed(body, t) < 0;
      if (retro !== prevRetro) {
        const was = prevRetro;
        const at = bisect(prevT, t, (x) => (speed(body, x) < 0) !== was);
        if (at >= t0 && at < t1) out.push([at, 1, bi, retro ? 1 : 0]);
        prevRetro = retro;
      }
    }
    prevT = t;
  }
  return out;
}

function moonSignAt(ms: number) {
  return signOf(longitude(Astronomy.Body.Moon, ms));
}

function phaseEvents(t0: number, t1: number): Ev[] {
  const out: Ev[] = [];
  let q = Astronomy.SearchMoonQuarter(new Date(t0));
  while (q.time.date.getTime() < t1) {
    const ms = Math.round(q.time.date.getTime() / MINUTE) * MINUTE;
    out.push([ms, 2, q.quarter, moonSignAt(ms)]);
    q = Astronomy.NextMoonQuarter(q);
  }
  return out;
}

function eclipseEvents(t0: number, t1: number): Ev[] {
  const out: Ev[] = [];
  const LUNAR = { penumbral: 0, partial: 1, total: 2 } as Record<string, number>;
  const SOLAR = { partial: 3, annular: 4, total: 5, hybrid: 6 } as Record<string, number>;
  let l = Astronomy.SearchLunarEclipse(new Date(t0));
  while (l.peak.date.getTime() < t1) {
    const ms = Math.round(l.peak.date.getTime() / MINUTE) * MINUTE;
    out.push([ms, 3, LUNAR[l.kind], moonSignAt(ms)]);
    l = Astronomy.NextLunarEclipse(l.peak);
  }
  let s = Astronomy.SearchGlobalSolarEclipse(new Date(t0));
  while (s.peak.date.getTime() < t1) {
    const ms = Math.round(s.peak.date.getTime() / MINUTE) * MINUTE;
    out.push([ms, 3, SOLAR[s.kind], moonSignAt(ms)]);
    s = Astronomy.NextGlobalSolarEclipse(s.peak);
  }
  return out;
}

function year(y: number) {
  const t0 = Date.UTC(y, 0, 1);
  const t1 = Date.UTC(y + 1, 0, 1);
  const start = BODIES.map((name) => {
    const body = BODY_ENUM[name];
    const retro = name !== 'sun' && name !== 'moon' && speed(body, t0) < 0;
    return [signOf(longitude(body, t0)), retro ? 1 : 0];
  });
  const ev = [
    ...BODIES.flatMap((b) => bodyEvents(b, t0, t1)),
    ...phaseEvents(t0, t1),
    ...eclipseEvents(t0, t1),
  ].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return { y, start, ev: ev.map(([ms, ...rest]) => [(ms - t0) / MINUTE, ...rest]) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = new URL('../src/data/sky/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  for (let y = 2020; y <= 2040; y++) {
    const data = year(y);
    writeFileSync(new URL(`${y}.json`, dir), JSON.stringify(data));
    const n = (type: number) => data.ev.filter((e) => e[1] === type).length;
    console.log(`sky/${y}.json: ${n(0)} ingresses, ${n(1)} stations, ${n(2)} phases, ${n(3)} eclipses`);
  }
}
