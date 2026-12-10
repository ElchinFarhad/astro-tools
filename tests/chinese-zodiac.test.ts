import { describe, expect, it } from 'vitest';
import table from '../src/data/cny.json';
import { chineseZodiac, yearProperties } from '../src/lib/chinese-zodiac';

const ymd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };

describe('Chinese New Year table', () => {
  // Spring Festival dates as printed in the standard conversion tables (Hong Kong
  // Observatory "Gregorian-Lunar Calendar Conversion Table", Purple Mountain
  // Observatory). Chosen to cover the hard cases: 1900–1928 (Beijing local time,
  // pre-120°E), 1985 (a common error in naive implementations), and 2033/2034
  // (the "2033 problem": leap 11th month).
  // Note: values transcribed by hand; the HKO host was not reachable from the build
  // environment, so a full automated 1901–2100 comparison is still TODO.
  const published: Record<number, string> = {
    1900: '01-31', 1912: '02-18', 1916: '02-03', 1920: '02-20', 1929: '02-10',
    1949: '01-29', 1966: '01-21', 1976: '01-31', 1985: '02-20', 1988: '02-17',
    1990: '01-27', 2000: '02-05', 2004: '01-22', 2007: '02-18', 2015: '02-19',
    2020: '01-25', 2021: '02-12', 2022: '02-01', 2023: '01-22', 2024: '02-10',
    2025: '01-29', 2026: '02-17', 2033: '01-31', 2034: '02-19',
  };
  for (const [year, md] of Object.entries(published)) {
    it(`${year}-${md}`, () => {
      const v = table.cny[Number(year) - table.firstYear];
      expect(`${String(Math.floor(v / 100)).padStart(2, '0')}-${String(v % 100).padStart(2, '0')}`).toBe(md);
    });
  }

  it('every New Year falls between 21 Jan and 20 Feb; years last 353–355 or 383–385 days', () => {
    const days = table.cny.map((v, i) => Date.UTC(table.firstYear + i, Math.floor(v / 100) - 1, v % 100) / 86400000);
    for (const v of table.cny) expect(v >= 121 && v <= 220).toBe(true);
    for (let i = 1; i < days.length; i++) {
      const len = days[i] - days[i - 1];
      expect((len >= 353 && len <= 355) || (len >= 383 && len <= 385), `year ${table.firstYear + i - 1}: ${len}`).toBe(true);
    }
  });

  it('Lichun falls on 3–5 February', () => {
    for (const v of table.lichun) expect([203, 204, 205]).toContain(v);
  });
});

describe('chineseZodiac', () => {
  it('1990-01-20 is still the Earth Snake year (New Year was 27 Jan 1990)', () => {
    expect(chineseZodiac(table, ymd('1990-01-20'))).toMatchObject({
      chineseYear: 1989, animal: 'snake', element: 'earth', yinYang: 'yin', beforeNewYear: true,
      newYear: { y: 1989, m: 2, d: 6 }, nextNewYear: { y: 1990, m: 1, d: 27 },
    });
  });
  it('1990-01-30 is the Metal Horse', () => {
    expect(chineseZodiac(table, ymd('1990-01-30'))).toMatchObject({
      chineseYear: 1990, animal: 'horse', element: 'metal', yinYang: 'yang', beforeNewYear: false,
    });
  });
  it('New Year day itself belongs to the new year', () => {
    expect(chineseZodiac(table, ymd('1990-01-27')).animal).toBe('horse');
    expect(chineseZodiac(table, ymd('1990-01-26')).animal).toBe('snake');
  });
  it('Lichun year can differ from the lunar year (1990-02-01: lunar Horse, Lichun still Snake)', () => {
    const r = chineseZodiac(table, ymd('1990-02-01'));
    expect(r.animal).toBe('horse');
    expect(r.lichunYear).toBe(1989);
  });
  it('range edges: Jan 1900 = Earth Pig (1899), Dec 2100 = Metal Monkey', () => {
    expect(chineseZodiac(table, ymd('1900-01-15'))).toMatchObject({ chineseYear: 1899, animal: 'pig', element: 'earth' });
    expect(chineseZodiac(table, ymd('2100-12-31'))).toMatchObject({ chineseYear: 2100, animal: 'monkey', element: 'metal' });
  });
  it('60-year cycle anchors', () => {
    expect(yearProperties(1984)).toEqual({ animal: 'rat', element: 'wood', yinYang: 'yang' });
    expect(yearProperties(2024)).toEqual({ animal: 'dragon', element: 'wood', yinYang: 'yang' });
    expect(yearProperties(2025)).toEqual({ animal: 'snake', element: 'wood', yinYang: 'yin' });
    expect(yearProperties(2026)).toEqual({ animal: 'horse', element: 'fire', yinYang: 'yang' });
  });
});

describe('Lichun boundary', () => {
  it('reports the Lichun of the birth year in both disagreement cases', () => {
    // After New Year, before Lichun (1990: NY 27 Jan, Lichun 4 Feb)
    expect(chineseZodiac(table, ymd('1990-02-01')).lichun).toEqual({ y: 1990, m: 2, d: 4 });
    // After Lichun, before New Year (2024: Lichun 4 Feb, NY 10 Feb)
    const r = chineseZodiac(table, ymd('2024-02-06'));
    expect(r).toMatchObject({ animal: 'rabbit', lichunYear: 2024, lichun: { y: 2024, m: 2, d: 4 } });
  });
});
