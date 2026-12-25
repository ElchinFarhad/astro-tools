/**
 * Localization quality gates beyond key completeness (src/i18n/check.ts):
 * nothing silently left in English, and no wording the glossary rules out.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AVOID } from '../src/i18n/glossary';

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
const root = new URL('../', import.meta.url);
const read = (p: string) => readFileSync(new URL(p, root), 'utf8');

/** Every string in a JSON tree, keyed by its path. */
function flat(o: Json, p = '', out = new Map<string, string>()) {
  if (typeof o === 'string') out.set(p, o);
  else if (Array.isArray(o)) o.forEach((v, i) => flat(v, `${p}[${i}]`, out));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) flat(v, p ? `${p}.${k}` : k, out);
  return out;
}
const strings = (l: string) => {
  const m = flat(JSON.parse(read(`src/i18n/${l}.json`)));
  for (const f of ['signs.json', 'pairs.json', 'pairs-more.json', 'horoscope.json', 'oracle.json', 'bigthree.json']) for (const [k, v] of flat(JSON.parse(read(`src/content/${l}/${f}`)))) m.set(`${f}:${k}`, v);
  return m;
};
const allText = (l: string) => [
  ...strings(l).values(),
  ...readdirSync(new URL(`src/content/${l}/`, root)).filter((f) => f.endsWith('.md')).map((f) => read(`src/content/${l}/${f}`)),
];

/**
 * Strings that are legitimately the same as in English: names, symbols, loanwords
 * and pure placeholders. Anything else equal to English is an untranslated leftover.
 */
/** Product names, the same in every language. */
const BRAND_NAMES = ['share.whatsapp', 'share.telegram'];

const SAME_AS_EN: Record<string, string[]> = {
  it: ['nav.home', 'nav.menu', 'footer.cookies', 'pages.cookies.title', 'chinese.yin', 'chinese.yang', 'chineseZodiac.yinYang', 'today.ev.eclipse', 'today.dayHeading', 'compat.pairValue'],
  tr: ['zodiac.planets.mars', 'chinese.elements.metal', 'chinese.yin', 'chinese.yang', 'signFinder.element', 'signFinder.colElement',
    'chineseZodiac.resultLine', 'chineseZodiac.yinYang', 'chineseZodiac.element', 'signPage.element', 'today.aspects.quincunx', 'compat.pairValue'],
  az: ['zodiac.planets.mars', 'zodiac.planets.saturn', 'chinese.elements.metal', 'chinese.yin', 'signFinder.element', 'signFinder.colElement',
    'chineseZodiac.element', 'signPage.element', 'today.colPlanet', 'calendar.colPlanet', 'compat.pairValue'],
  ru: ['compat.pairValue'],
};

describe('localization', () => {
  const en = strings('en');
  for (const l of ['it', 'tr', 'az', 'ru'] as const) {
    it(`${l}: no string is left in English`, () => {
      const same = [...strings(l)].filter(([k, v]) => en.get(k) === v && /\p{L}{2}/u.test(v)).map(([k]) => k);
      expect(same.filter((k) => !SAME_AS_EN[l].includes(k) && !BRAND_NAMES.includes(k))).toEqual([]);
    });
  }
  for (const l of ['en', 'it', 'tr', 'az', 'ru'] as const) {
    it(`${l}: no wording the glossary rules out`, () => {
      const hits: string[] = [];
      for (const text of allText(l)) for (const { re, why } of AVOID[l]) {
        const m = text.match(re);
        if (m) hits.push(`"${m[0]}" (${why}) in: ${text.slice(Math.max(0, (m.index ?? 0) - 40), (m.index ?? 0) + 40)}`);
      }
      expect(hits).toEqual([]);
    });
  }
  it('the daily horoscope never repeats a passage within a section', () => {
    for (const l of ['en', 'it', 'tr', 'az', 'ru']) {
      const h = JSON.parse(read(`src/content/${l}/horoscope.json`)) as Record<string, string[] | Record<string, string> | string>;
      for (const v of Object.values(h)) {
        const list = typeof v === 'string' ? [v] : Object.values(v);
        expect(new Set(list).size, l).toBe(list.length);
      }
    }
  });
});
