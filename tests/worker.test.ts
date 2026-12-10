import { describe, expect, it } from 'vitest';
import { pickLocale } from '../worker/locale';
import { LOCALES } from '../src/i18n/locales';

const S = ['en', 'it', 'tr'];
describe('pickLocale', () => {
  it('worker locale list matches the site', () => {
    expect(S).toEqual([...LOCALES]);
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
    ['az-AZ,az;q=0.9,tr;q=0.8', 'tr'],
    ['it;q=0', 'en'],
  ])('%s → %s', (header, expected) => {
    expect(pickLocale(header, S, 'en')).toBe(expected);
  });
});
