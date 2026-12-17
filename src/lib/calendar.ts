/**
 * The yearly astrology calendar: retrograde periods, eclipses, new and full moons and
 * sign changes for one calendar year (UTC), from the precomputed sky events
 * (src/data/sky/<year>.json). Facts only, no interpretation.
 */
import type { Sign } from './zodiac';
import { BODIES, stateAt, timeline, type Body, type EclipseKind, type SkyEvent, type YearJSON } from './sky-events';

/** Planets that can be retrograde, in the usual order. */
export const RETRO_BODIES = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as const satisfies readonly Body[];
export type RetroBody = (typeof RETRO_BODIES)[number];

export interface RetroPeriod { body: RetroBody; start: number; end: number; startSign: Sign; endSign: Sign }
export interface Eclipse { t: number; kind: EclipseKind; sign: Sign }
export interface Lunation { t: number; full: boolean; sign: Sign }
export interface Ingress { t: number; body: Body; sign: Sign }
export interface YearCalendar {
  year: number;
  /** Each body's sign at 00:00 UTC on 1 January. */
  startSigns: Record<Body, Sign>;
  retrogrades: RetroPeriod[];
  eclipses: Eclipse[];
  lunations: Lunation[];
  /** Sign changes of every body but the Moon, by body, in time order. */
  ingresses: Record<Exclude<Body, 'moon'>, Ingress[]>;
}

/**
 * Builds the calendar for `year`. Needs the JSON of the year before and after too,
 * so that retrograde periods crossing New Year get their real start and end.
 */
export function yearCalendar(year: number, years: YearJSON[]): YearCalendar {
  const tl = timeline(years);
  const y0 = Date.UTC(year, 0, 1), y1 = Date.UTC(year + 1, 0, 1);
  if (tl.from > Date.UTC(year - 1, 0, 1) || tl.to < Date.UTC(year + 2, 0, 1)) throw new RangeError('pass the year before and after as well');
  const inYear = (e: SkyEvent) => e.t >= y0 && e.t < y1;

  const retrogrades: RetroPeriod[] = [];
  for (const body of RETRO_BODIES) {
    const stations = tl.events.filter((e): e is Extract<SkyEvent, { type: 'station' }> => e.type === 'station' && e.body === body);
    stations.forEach((s, i) => {
      if (!s.retro) return;
      const end = stations.slice(i + 1).find((x) => !x.retro);
      if (!end || end.t < y0 || s.t >= y1) return; // period must overlap the year
      retrogrades.push({ body, start: s.t, end: end.t, startSign: stateAt(tl, s.t)[body].sign, endSign: stateAt(tl, end.t)[body].sign });
    });
  }
  retrogrades.sort((a, b) => a.start - b.start);

  const events = tl.events.filter(inYear);
  const ingresses = Object.fromEntries(BODIES.filter((b) => b !== 'moon').map((b) => [b, [] as Ingress[]])) as YearCalendar['ingresses'];
  for (const e of events) if (e.type === 'ingress' && e.body !== 'moon') ingresses[e.body].push({ t: e.t, body: e.body, sign: e.sign });

  const s0 = stateAt(tl, y0);
  return {
    year,
    startSigns: Object.fromEntries(BODIES.map((b) => [b, s0[b].sign])) as Record<Body, Sign>,
    retrogrades,
    eclipses: events.flatMap((e) => (e.type === 'eclipse' ? [{ t: e.t, kind: e.kind, sign: e.sign }] : [])),
    lunations: events.flatMap((e) => (e.type === 'phase' && (e.quarter === 0 || e.quarter === 2) ? [{ t: e.t, full: e.quarter === 2, sign: e.sign }] : [])),
    ingresses,
  };
}

/** Calendar date parts of an instant: in UTC at build time, in the visitor's zone in the browser. */
export interface DateParts { y: number; m: number; d: number; h: number; mi: number }
export const utcParts = (t: number): DateParts => {
  const x = new Date(t);
  return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate(), h: x.getUTCHours(), mi: x.getUTCMinutes() };
};
export const localParts = (t: number): DateParts => {
  const x = new Date(t);
  return { y: x.getFullYear(), m: x.getMonth() + 1, d: x.getDate(), h: x.getHours(), mi: x.getMinutes() };
};
const pad = (n: number) => String(n).padStart(2, '0');
/** "6 February" (+ the year when it is not the calendar's year) (+ "at 16:00" with `dateTime`). */
export function formatWhen(p: DateParts, months: string[], year: number, dateTime?: string): string {
  const date = `${p.d} ${months[p.m - 1]}${p.y !== year ? ` ${p.y}` : ''}`;
  return dateTime ? dateTime.replace('{date}', date).replace('{time}', `${pad(p.h)}:${pad(p.mi)}`) : date;
}
