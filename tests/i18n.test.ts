import { expect, it } from 'vitest';
import { checkI18n } from '../src/i18n/check';
import { LOCALES } from '../src/i18n/locales';
import { readFileSync } from 'node:fs';
import { PAIRS, ROUTES } from '../src/i18n/routes';
import { SIGNS } from '../src/lib/zodiac';

it('every locale has every translation key and content file', () => {
  expect(checkI18n(new URL('../', import.meta.url), LOCALES)).toEqual([]);
});

it('every route has a unique slug per locale', () => {
  for (const l of LOCALES) {
    const slugs = Object.values(ROUTES).map((r) => r[l]);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]*(\/[a-z0-9-]+)?$/);
  }
});

it('every pair page has a written guide, and every guide has a page', () => {
  const en = JSON.parse(readFileSync(new URL('../src/content/en/pairs.json', import.meta.url), 'utf8'));
  expect(Object.keys(en).sort()).toEqual(PAIRS.map(([a, b]) => `${a}-${b}`).sort());
  for (const [a, b] of PAIRS) expect(SIGNS.indexOf(a)).toBeLessThanOrEqual(SIGNS.indexOf(b));
  expect(PAIRS).toHaveLength(78);
});

it('longer pair guides belong to real pairs and are complete', () => {
  const keys = new Set(PAIRS.map(([a, b]) => `${a}-${b}`));
  const more = JSON.parse(readFileSync(new URL('../src/content/en/pairs-more.json', import.meta.url), 'utf8'));
  for (const [k, v] of Object.entries(more) as [string, { talk: string; tips: string[]; faq: { q: string; a: string }[] }][]) {
    expect(keys.has(k), k).toBe(true);
    expect(v.talk.length, k).toBeGreaterThan(200);
    expect(v.tips.length, k).toBeGreaterThanOrEqual(3);
    expect(v.faq.length, k).toBeGreaterThanOrEqual(2);
  }
});
