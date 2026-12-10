import { describe, expect, it } from 'vitest';
import json from '../src/data/sun-ingress.json';
import { decodeIngress, findSunSign, sunSignAt, typicalRanges } from '../src/lib/sun-sign';
import { SIGNS } from '../src/lib/zodiac';

const table = decodeIngress(json);
const ymd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };

describe('ingress table vs published equinox/solstice times', () => {
  // Source: U.S. Naval Observatory, "Earth's Seasons — Equinoxes, Solstices,
  // Perihelion, and Aphelion" (aa.usno.navy.mil/data/Earth_Seasons), times UTC
  // rounded to the minute. Equinox/solstice = Sun at 0°/90°/180°/270° = ingress
  // into Aries/Cancer/Libra/Capricorn.
  const reference: [string, string][] = [
    ['1990-03-20T21:19Z', 'aries'],
    ['2000-03-20T07:35Z', 'aries'],
    ['2020-03-20T03:50Z', 'aries'],
    ['2024-03-20T03:06Z', 'aries'],
    ['2024-06-20T20:51Z', 'cancer'],
    ['2024-09-22T12:44Z', 'libra'],
    ['2024-12-21T09:21Z', 'capricorn'],
    ['2023-12-22T03:27Z', 'capricorn'],
  ];
  for (const [iso, sign] of reference) {
    it(`${sign} ingress at ${iso} (±2 min)`, () => {
      const ms = Date.parse(iso.replace('Z', ':00Z'));
      const i = Array.from(table.times).findIndex((t) => Math.abs(t - ms) <= 2 * 60000);
      expect(i, 'no ingress within 2 minutes').toBeGreaterThanOrEqual(0);
      expect(sunSignAt(table, table.times[i] + 1)).toBe(sign);
    });
  }
});

describe('findSunSign', () => {
  it('cusp day reports both signs and the local change time (Rome, 2024-03-20)', () => {
    const r = findSunSign(table, ymd('2024-03-20'), 'Europe/Rome');
    expect(r.certain).toBe(false);
    expect(r.cusp).toMatchObject({ from: 'pisces', to: 'aries' });
    expect(r.cusp!.atLocal).toMatch(/^04:0[5-7]$/); // 03:06 UTC = 04:06 CET
  });

  it('birth time resolves a cusp day', () => {
    expect(findSunSign(table, ymd('2024-03-20'), 'Europe/Rome', { h: 3, mi: 0 }).sign).toBe('pisces');
    expect(findSunSign(table, ymd('2024-03-20'), 'Europe/Rome', { h: 5, mi: 0 }).sign).toBe('aries');
  });

  it('the cusp day depends on the time zone (New York: 2024-03-19)', () => {
    expect(findSunSign(table, ymd('2024-03-19'), 'America/New_York').cusp?.to).toBe('aries');
    expect(findSunSign(table, ymd('2024-03-20'), 'America/New_York')).toMatchObject({ sign: 'aries', certain: true });
  });

  it('1990: Aries began late on 20 March in Italy, so 21 March is certain Aries', () => {
    const cusp = findSunSign(table, ymd('1990-03-20'), 'Europe/Rome');
    expect(cusp.cusp?.atLocal).toMatch(/^22:(1[89]|20)$/); // 21:19 UTC = 22:19 CET (DST began 25 March)
    expect(findSunSign(table, ymd('1990-03-21'), 'Europe/Rome')).toMatchObject({ sign: 'aries', certain: true });
  });

  it('Turkey (Istanbul) 2023-12-22: Capricorn starts 06:27 local (UTC+3 all year)', () => {
    const r = findSunSign(table, ymd('2023-12-22'), 'Europe/Istanbul');
    expect(r.cusp).toMatchObject({ from: 'sagittarius', to: 'capricorn' });
    expect(r.cusp!.atLocal).toMatch(/^06:2[6-8]$/);
  });

  it('leap days', () => {
    expect(findSunSign(table, ymd('2000-02-29'), 'Europe/Rome').sign).toBe('pisces');
    expect(findSunSign(table, ymd('1996-02-29'), 'Europe/Istanbul').sign).toBe('pisces');
    expect(findSunSign(table, ymd('1904-02-29'), 'UTC').sign).toBe('pisces');
  });

  it('range edges', () => {
    expect(findSunSign(table, ymd('1900-01-01'), 'UTC').sign).toBe('capricorn');
    expect(findSunSign(table, ymd('2100-12-31'), 'UTC').sign).toBe('capricorn');
    expect(() => findSunSign(table, ymd('1899-11-01'), 'UTC')).toThrow(RangeError);
  });

  it('mid-sign dates are certain', () => {
    const cases: [string, string][] = [
      ['1985-07-04', 'cancer'], ['1972-11-05', 'scorpio'], ['2010-01-10', 'capricorn'],
      ['1999-08-15', 'leo'], ['1963-05-01', 'taurus'], ['2005-10-10', 'libra'],
    ];
    for (const [d, s] of cases) {
      expect(findSunSign(table, ymd(d), 'Europe/Rome')).toMatchObject({ sign: s, certain: true });
    }
  });

  it('sweep 1900–2100 (Rome): consecutive signs, at most one change per day', () => {
    let prev = findSunSign(table, ymd('1900-01-01'), 'Europe/Rome');
    let changes = 0, midnightIngresses = 0;
    for (let ms = Date.UTC(1900, 0, 2); ms <= Date.UTC(2100, 11, 31); ms += 86400000) {
      const d = new Date(ms);
      const r = findSunSign(table, { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }, 'Europe/Rome');
      const expected = prev.cusp ? prev.cusp.to : prev.sign;
      if (r.sign !== expected) {
        // Only allowed when the ingress fell exactly on local midnight (e.g. 2042-01-20 00:00 Rome).
        expect(SIGNS.indexOf(r.sign)).toBe((SIGNS.indexOf(expected) + 1) % 12);
        expect(prev.cusp).toBeUndefined();
        midnightIngresses++;
      }
      if (r.cusp) {
        changes++;
        expect(SIGNS.indexOf(r.cusp.to)).toBe((SIGNS.indexOf(r.cusp.from) + 1) % 12);
      }
      prev = r;
    }
    expect(changes + midnightIngresses).toBe(201 * 12);
    expect(midnightIngresses).toBeLessThan(5);
  }, 60000);
});

describe('typicalRanges', () => {
  it('gives the familiar ranges (±1 day)', () => {
    const r = Object.fromEntries(typicalRanges(table).map((x) => [x.sign, x]));
    expect([20, 21]).toContain(r.aries.start.d); expect(r.aries.start.m).toBe(3);
    expect([21, 22]).toContain(r.cancer.start.d); expect(r.cancer.start.m).toBe(6);
    expect([21, 22, 23]).toContain(r.capricorn.start.d); expect(r.capricorn.start.m).toBe(12);
    expect(r.pisces.end.m).toBe(3);
  });
});
