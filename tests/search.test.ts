/** Site search: the things people type (many taken from Search Console) lead to the right page. */
import { describe, expect, it } from 'vitest';
import { parseBirthday, search } from '../src/lib/search';
import { searchIndex } from '../src/lib/search-index';
import { LOCALES, pathFor, signRoute, dailyRoute, pairRoute, type Locale, type RouteId } from '../src/i18n';

const ix = Object.fromEntries(LOCALES.map((l) => [l, searchIndex(l)])) as Record<Locale, ReturnType<typeof searchIndex>>;
const first = (l: Locale, q: string) => search(ix[l], q)[0]?.u;

describe('site search', () => {
  it.each<[Locale, string, RouteId]>([
    ['en', 'libra zodiac sign', signRoute('libra')],
    ['en', 'april 30 zodiac sign', signRoute('taurus')],
    ['en', '23rd september', signRoute('libra')],
    ['en', 'leo aries', pairRoute('aries', 'leo')!],
    ['en', 'aries horoscope', dailyRoute('aries')],
    ['en', 'mercury retrograde', 'calendar-2027'],
    ['en', 'ascendant', 'rising'],
    ['it', 'che segno zodiacale è', 'signFinder'],
    ['it', 'ascendente', 'rising'],
    ['tr', 'boğa koç uyumu', pairRoute('aries', 'taurus')!],
    ['tr', 'burcum ne', 'signFinder'],
    ['tr', 'BOGA', signRoute('taurus')],
    ['az', 'Qoç', signRoute('aries')],
    ['az', 'qocun', signRoute('aries')],
    ['az', 'şir qız', pairRoute('leo', 'virgo')!],
    ['az', '30 aprel', signRoute('taurus')],
    ['az', '5 may', signRoute('taurus')],
    ['az', 'yüksələn bürc', 'rising'],
    ['ru', 'союз телец и телец', pairRoute('taurus', 'taurus')!],
    ['ru', 'восточный гороскоп', 'chineseZodiac'],
    ['ru', '7 май', signRoute('taurus')],
    ['ru', '01.01', signRoute('capricorn')],
  ])('%s: "%s" → %s', (l, q, route) => {
    expect(first(l, q)).toBe(pathFor(route, l));
  });

  it('a birthday next to a sign change also offers the neighbour and the calculator', () => {
    const u = search(ix.en, '20 march').map((e) => e.u);
    expect(u).toContain(pathFor(signRoute('pisces'), 'en'));
    expect(u).toContain(pathFor(signRoute('aries'), 'en'));
    expect(u).toContain(pathFor('signFinder', 'en'));
  });

  it('every day of the year has a sign, in every language', () => {
    for (const l of LOCALES) for (let i = 0; i < 366; i++) {
      const dt = new Date(Date.UTC(2024, 0, 1 + i));
      const q = `${dt.getUTCDate()} ${ix[l].months[dt.getUTCMonth()][0]}`;
      expect(parseBirthday(q, ix[l].months), `${l} ${q}`).toEqual({ m: dt.getUTCMonth() + 1, d: dt.getUTCDate() });
      expect(search(ix[l], q).length).toBeGreaterThan(0);
    }
  });

  it('impossible dates and nonsense find nothing', () => {
    expect(parseBirthday('31 april', ix.en.months)).toBeNull();
    expect(parseBirthday('45.45', ix.en.months)).toBeNull();
    expect(search(ix.en, 'xyzzyq')).toEqual([]);
    expect(search(ix.en, '  ')).toEqual([]);
  });
});
