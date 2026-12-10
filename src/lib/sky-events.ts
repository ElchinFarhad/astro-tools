/**
 * Reads the yearly tables made by scripts/gen-sky-events.ts and answers
 * "where is everything at instant t" and "what happens next" without an
 * ephemeris in the browser.
 */
import { SIGNS, type Planet, type Sign } from './zodiac';

export const BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as const satisfies readonly Planet[];
export type Body = (typeof BODIES)[number];
/** Bodies whose event times we show to the minute; the slow ones are shown by date (see README: accuracy). */
export const FAST_BODIES: readonly Body[] = ['sun', 'moon', 'mercury', 'venus', 'mars'];

export const EARLIEST_YEAR = 2020;
export const LATEST_YEAR = 2040;

export interface YearJSON { y: number; start: number[][]; ev: number[][] }

export type SkyEvent =
  | { t: number; type: 'ingress'; body: Body; sign: Sign }
  | { t: number; type: 'station'; body: Body; retro: boolean }
  | { t: number; type: 'phase'; quarter: 0 | 1 | 2 | 3; sign: Sign }
  | { t: number; type: 'eclipse'; kind: EclipseKind; sign: Sign };

export const ECLIPSE_KINDS = [
  'lunarPenumbral', 'lunarPartial', 'lunarTotal', 'solarPartial', 'solarAnnular', 'solarTotal', 'solarHybrid',
] as const;
export type EclipseKind = (typeof ECLIPSE_KINDS)[number];

export interface BodyState { sign: Sign; retro: boolean }
export type SkyState = Record<Body, BodyState>;

/** Consecutive years merged into one timeline. */
export interface Timeline { from: number; to: number; start: SkyState; events: SkyEvent[] }

function decodeEvent(t0: number, e: number[]): SkyEvent {
  const t = t0 + e[0] * 60000;
  switch (e[1]) {
    case 0: return { t, type: 'ingress', body: BODIES[e[2]], sign: SIGNS[e[3]] };
    case 1: return { t, type: 'station', body: BODIES[e[2]], retro: e[3] === 1 };
    case 2: return { t, type: 'phase', quarter: e[2] as 0 | 1 | 2 | 3, sign: SIGNS[e[3]] };
    default: return { t, type: 'eclipse', kind: ECLIPSE_KINDS[e[2]], sign: SIGNS[e[3]] };
  }
}

/** Years must be consecutive; pass them in any order. */
export function timeline(years: YearJSON[]): Timeline {
  const ys = [...years].sort((a, b) => a.y - b.y);
  ys.forEach((y, i) => { if (i && y.y !== ys[i - 1].y + 1) throw new Error('years must be consecutive'); });
  const first = ys[0];
  const start = Object.fromEntries(
    BODIES.map((b, i) => [b, { sign: SIGNS[first.start[i][0]], retro: first.start[i][1] === 1 }]),
  ) as SkyState;
  const events = ys.flatMap((y) => y.ev.map((e) => decodeEvent(Date.UTC(y.y, 0, 1), e)));
  return { from: Date.UTC(first.y, 0, 1), to: Date.UTC(ys[ys.length - 1].y + 1, 0, 1), start, events };
}

/** Index of the first event after t. */
function firstAfter(tl: Timeline, t: number): number {
  let lo = 0, hi = tl.events.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (tl.events[mid].t <= t) lo = mid + 1; else hi = mid;
  }
  return lo;
}

export function stateAt(tl: Timeline, t: number): SkyState {
  if (t < tl.from || t >= tl.to) throw new RangeError('instant outside the loaded years');
  const s = Object.fromEntries(BODIES.map((b) => [b, { ...tl.start[b] }])) as SkyState;
  const end = firstAfter(tl, t);
  for (let i = 0; i < end; i++) {
    const e = tl.events[i];
    if (e.type === 'ingress') s[e.body].sign = e.sign;
    else if (e.type === 'station') s[e.body].retro = e.retro;
  }
  return s;
}

export function eventsBetween(tl: Timeline, t0: number, t1: number): SkyEvent[] {
  return tl.events.slice(firstAfter(tl, t0 - 1), firstAfter(tl, t1 - 1));
}

export function nextEvent<E extends SkyEvent>(tl: Timeline, t: number, pred: (e: SkyEvent) => e is E): E | undefined;
export function nextEvent(tl: Timeline, t: number, pred: (e: SkyEvent) => boolean): SkyEvent | undefined;
export function nextEvent(tl: Timeline, t: number, pred: (e: SkyEvent) => boolean): SkyEvent | undefined {
  for (let i = firstAfter(tl, t); i < tl.events.length; i++) if (pred(tl.events[i])) return tl.events[i];
  return undefined;
}

export function prevEvent<E extends SkyEvent>(tl: Timeline, t: number, pred: (e: SkyEvent) => e is E): E | undefined;
export function prevEvent(tl: Timeline, t: number, pred: (e: SkyEvent) => boolean): SkyEvent | undefined;
export function prevEvent(tl: Timeline, t: number, pred: (e: SkyEvent) => boolean): SkyEvent | undefined {
  for (let i = firstAfter(tl, t) - 1; i >= 0; i--) if (pred(tl.events[i])) return tl.events[i];
  return undefined;
}

/** Signs counted from `from` to `to`, 0–11 (0 = same sign). */
export const signDistance = (from: Sign, to: Sign) => (SIGNS.indexOf(to) - SIGNS.indexOf(from) + 12) % 12;

/** Whole-sign "solar house" of a transiting sign, counted from the reader's sun sign: 1–12. */
export const solarHouse = (sunSign: Sign, transit: Sign) => signDistance(sunSign, transit) + 1;

export type SignAspect = 'conjunction' | 'semisextile' | 'sextile' | 'square' | 'trine' | 'quincunx' | 'opposition';
/** Aspect between two signs as a whole (sign-based, as in traditional astrology). */
export function signAspect(a: Sign, b: Sign): SignAspect {
  const d = Math.min(signDistance(a, b), signDistance(b, a));
  return (['conjunction', 'semisextile', 'sextile', 'square', 'trine', 'quincunx', 'opposition'] as const)[d];
}
