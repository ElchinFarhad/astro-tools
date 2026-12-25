/**
 * Daily horoscope, rule-based. No text is generated here: this module only
 * decides WHICH hand-written passages (src/content/<lang>/horoscope.json)
 * apply to a sign on a given sky. Same sky + same sign = same reading.
 *
 * Method (internal; documented in docs/localization.md, deliberately not on the page):
 * - Solar houses: the reader's sign is the 1st house, the next sign the 2nd...
 * - Overall outlook: the Moon's solar house, how far into its stay in that sign
 *   the Moon is, and the weekday's traditional planetary ruler.
 * - Reflection: the Moon's solar house.
 * - Love: Venus's solar house, the Moon's element, and Venus retrograde.
 * - Work: Mars's solar house, the Moon's modality, and Mercury retrograde.
 * - Money and practical matters: Jupiter's solar house and the Moon phase.
 * - Mood: the Moon's sign, its aspect to the reader's sign and the Moon phase.
 */
import type { SkyState } from './sky-events';
import { nextEvent, prevEvent, solarHouse, signAspect, type SignAspect, type Timeline } from './sky-events';
import type { MoonPhase } from './sky';
import { signFacts, type Element, type Modality, type Sign } from './zodiac';

export interface HoroscopeText {
  /** 12 passages each, index = solar house − 1. */
  overall: string[];
  love: string[];
  work: string[];
  money: string[];
  reflection: string[];
  loveMoonElement: Record<Element, string>;
  workMoonModality: Record<Modality, string>;
  moneyPhase: Record<MoonPhase, string>;
  venusRetro: string;
  mercuryRetro: string;
  /** Traditional planetary ruler of the weekday, index = Date#getDay() (0 = Sunday, the Sun's day). */
  dayRuler: string[];
  /** Whether the Moon has just arrived in its sign, is mid-way, or is about to leave. */
  moonStage: Record<MoonStage, string>;
}

export type MoonStage = 'fresh' | 'settled' | 'fading';

/** Which third of its stay in the current sign the Moon is in, from the real ingress times. */
export function moonStage(t: number, enteredAt: number, leavesAt: number): MoonStage {
  const f = (t - enteredAt) / (leavesAt - enteredAt);
  return f < 1 / 3 ? 'fresh' : f < 2 / 3 ? 'settled' : 'fading';
}

/** Mean time the Moon spends in one sign, used only when an ingress lies outside the loaded years. */
const MOON_SIGN_MS = 2.46 * 86400000;
const isMoonIngress = (e: { type: string; body?: string }) => e.type === 'ingress' && e.body === 'moon';

export function moonStageAt(tl: Timeline, t: number): MoonStage {
  const prev = prevEvent(tl, t, isMoonIngress)?.t;
  const next = nextEvent(tl, t, isMoonIngress)?.t;
  const from = prev ?? (next !== undefined ? next - MOON_SIGN_MS : t);
  return moonStage(t, from, next ?? from + MOON_SIGN_MS);
}

/** What the reading is built from: every value comes from the computed sky. */
export interface HoroscopePick {
  moonHouse: number;
  venusHouse: number;
  marsHouse: number;
  jupiterHouse: number;
  moonElement: Element;
  moonModality: Modality;
  /** Aspect between the Moon's sign and the reader's sign. */
  moonAspect: SignAspect;
  phase: MoonPhase;
  venusRetro: boolean;
  mercuryRetro: boolean;
  /** 0 = Sunday, in the visitor's own calendar. */
  weekday: number;
  stage: MoonStage;
}

export function pickHoroscope(
  sign: Sign, sky: SkyState, phase: MoonPhase, weekday: number, stage: MoonStage,
): HoroscopePick {
  const moon = signFacts(sky.moon.sign);
  return {
    moonHouse: solarHouse(sign, sky.moon.sign),
    venusHouse: solarHouse(sign, sky.venus.sign),
    marsHouse: solarHouse(sign, sky.mars.sign),
    jupiterHouse: solarHouse(sign, sky.jupiter.sign),
    moonElement: moon.element,
    moonModality: moon.modality,
    moonAspect: signAspect(sky.moon.sign, sign),
    phase,
    venusRetro: sky.venus.retro,
    mercuryRetro: sky.mercury.retro,
    weekday,
    stage,
  };
}

export interface HoroscopeSections {
  overall: string[];
  love: string[];
  work: string[];
  money: string[];
  reflection: string[];
}

/** The home page's short version: how the full reading's overall outlook opens, and its reflection. */
export function shortReading(p: HoroscopePick, h: Pick<HoroscopeText, 'overall' | 'moonStage' | 'reflection'>) {
  return { overall: [h.overall[p.moonHouse - 1], h.moonStage[p.stage]], reflection: h.reflection[p.moonHouse - 1] };
}

/** The passages for each section, in reading order. */
export function horoscopeText(p: HoroscopePick, h: HoroscopeText): HoroscopeSections {
  return {
    overall: [h.overall[p.moonHouse - 1], h.moonStage[p.stage], h.dayRuler[p.weekday]],
    love: [h.love[p.venusHouse - 1], h.loveMoonElement[p.moonElement], ...(p.venusRetro ? [h.venusRetro] : [])],
    work: [h.work[p.marsHouse - 1], h.workMoonModality[p.moonModality], ...(p.mercuryRetro ? [h.mercuryRetro] : [])],
    money: [h.money[p.jupiterHouse - 1], h.moneyPhase[p.phase]],
    reflection: [h.reflection[p.moonHouse - 1]],
  };
}
