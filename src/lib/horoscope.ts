/**
 * Daily horoscope, rule-based. No text is generated here: this module only
 * decides WHICH hand-written passages (src/content/<lang>/horoscope.json)
 * apply to a sign on a given sky. Same sky + same sign = same reading.
 *
 * Method (documented for readers in docs/localization.md and on the page):
 * - Solar houses: the reader's sign is the 1st house, the next sign the 2nd...
 * - Overall theme and reflection: the Moon's solar house.
 * - Love: Venus's solar house, the Moon's element, and Venus retrograde.
 * - Work: Mars's solar house, the Moon's modality, and Mercury retrograde.
 * - Money and practical matters: Jupiter's solar house and the Moon phase.
 * - Mood: the Moon's sign, its aspect to the reader's sign and the Moon phase.
 */
import type { SkyState } from './sky-events';
import { solarHouse, signAspect, type SignAspect } from './sky-events';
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
}

export function pickHoroscope(sign: Sign, sky: SkyState, phase: MoonPhase): HoroscopePick {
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
  };
}

export interface HoroscopeSections {
  overall: string[];
  love: string[];
  work: string[];
  money: string[];
  reflection: string[];
}

/** The passages for each section, in reading order. */
export function horoscopeText(p: HoroscopePick, h: HoroscopeText): HoroscopeSections {
  return {
    overall: [h.overall[p.moonHouse - 1]],
    love: [h.love[p.venusHouse - 1], h.loveMoonElement[p.moonElement], ...(p.venusRetro ? [h.venusRetro] : [])],
    work: [h.work[p.marsHouse - 1], h.workMoonModality[p.moonModality], ...(p.mercuryRetro ? [h.mercuryRetro] : [])],
    money: [h.money[p.jupiterHouse - 1], h.moneyPhase[p.phase]],
    reflection: [h.reflection[p.moonHouse - 1]],
  };
}
