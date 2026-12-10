/** Build-time helpers shared by the views. */
import ingressJson from '../data/sun-ingress.json';
import { decodeIngress, typicalRanges } from './sun-sign';
import { dayMonth } from './format';
import { SIGNS, type Sign } from './zodiac';
import type { Locale } from '../i18n/locales';

const ranges = typicalRanges(decodeIngress(ingressJson));

/** "20 March – 19 April" per sign, in the given language. */
export function signDates(locale: Locale): Record<Sign, string> {
  return Object.fromEntries(
    ranges.map((r) => [r.sign, `${dayMonth(locale, r.start.m, r.start.d)} – ${dayMonth(locale, r.end.m, r.end.d)}`]),
  ) as Record<Sign, string>;
}

export const signAt = (i: number): Sign => SIGNS[((i % 12) + 12) % 12];
