import { describe, expect, it } from 'vitest';
import { chooseLocale, pickLocale } from '../worker/locale';
import { LOCALES } from '../src/i18n/locales';

const S = ['en', 'it', 'tr', 'az', 'ru'];
describe('pickLocale', () => {
  it('worker locale list matches the site', async () => {
    expect(S).toEqual([...LOCALES]);
    const src = (await import('node:fs')).readFileSync(new URL('../worker/index.ts', import.meta.url), 'utf8');
    expect(src).toContain(`['${S.join("', '")}']`);
  });
  it.each([
    [null, 'en'],
    ['', 'en'],
    ['it-IT,it;q=0.9,en-US;q=0.8,en;q=0.7', 'it'],
    ['tr-TR,tr;q=0.9', 'tr'],
    ['de-DE,de;q=0.9,tr;q=0.8,en;q=0.5', 'tr'],
    ['en;q=0.5,it;q=0.8', 'it'],
    ['fr-FR,fr;q=0.9', 'en'],
    ['*', 'en'],
    ['az-AZ,az;q=0.9,tr;q=0.8', 'az'],
    ['ru-RU,ru;q=0.9,az;q=0.8', 'ru'],
    ['uk-UA,uk;q=0.9,ru;q=0.8,en;q=0.5', 'ru'],
    ['it;q=0', 'en'],
  ])('%s → %s', (header, expected) => {
    expect(pickLocale(header, S, 'en')).toBe(expected);
  });
});

describe('chooseLocale', () => {
  const pick = (cookie: string | null, country: string | null, acceptLanguage: string | null) =>
    chooseLocale({ cookie, country, acceptLanguage }, S, 'en');
  it('uses the country when it has one of our languages', () => {
    expect(pick(null, 'IT', 'en-US,en;q=0.9')).toBe('it');
    expect(pick(null, 'TR', null)).toBe('tr');
    expect(pick(null, 'AZ', 'ru-RU,ru;q=0.9')).toBe('az');
    expect(pick(null, 'SM', null)).toBe('it');
    expect(pick(null, 'RU', 'en-US')).toBe('ru');
    expect(pick(null, 'KZ', null)).toBe('ru');
  });
  it('falls back to the browser languages elsewhere, then English', () => {
    expect(pick(null, 'DE', 'de-DE,de;q=0.9,tr;q=0.8')).toBe('tr');
    expect(pick(null, 'US', 'en-US')).toBe('en');
    expect(pick(null, null, 'az-AZ')).toBe('az');
    expect(pick(null, 'XX', null)).toBe('en');
  });
  it('a language the visitor picked wins over country and browser', () => {
    expect(pick('umay_lang=en', 'IT', 'it-IT')).toBe('en');
    expect(pick('a=1; umay_lang=az; b=2', 'TR', 'tr')).toBe('az');
  });
  it('ignores unknown or malformed saved languages', () => {
    expect(pick('umay_lang=fr', 'TR', null)).toBe('tr');
    expect(pick('xumay_lang=en', 'IT', null)).toBe('it');
  });
});
