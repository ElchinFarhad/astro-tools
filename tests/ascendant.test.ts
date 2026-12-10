import { describe, expect, it } from 'vitest';
import * as Astronomy from 'astronomy-engine';
import ingressJson from '../src/data/sun-ingress.json';
import { decodeIngress } from '../src/lib/sun-sign';
import { ascendant, greenwichSiderealTime, moonLongitudeApparent } from '../src/lib/ascendant';
import { birthInstant, calcNoTime, calcRising } from '../src/lib/rising';
import { SIGNS } from '../src/lib/zodiac';

const table = decodeIngress(ingressJson);
const angDiff = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
const dms = (sign: string, d: number, m: number) => SIGNS.indexOf(sign as never) * 30 + d + m / 60;

/**
 * Reference charts. Birth data and published positions from the Astro-Databank
 * (astro.com/astro-databank), all Rodden rating AA (birth certificate or
 * record); Einstein's figures also match Astrotheme's chart (Ascendant
 * 11°38' Cancer, Moon 14°32' Sagittarius). Times are converted to UTC by hand
 * here, so these tests check only the astronomy; the time-zone tests are below.
 */
const CHARTS = [
  // Diana, Princess of Wales: 1 July 1961, 19:45 BST (UTC+1), Sandringham 52N50 0E30.
  { name: 'Diana', utc: '1961-07-01T18:45:00Z', lat: 52 + 50 / 60, lon: 0.5, asc: dms('sagittarius', 18, 24), moon: dms('aquarius', 25, 2) },
  // Barack Obama: 4 Aug 1961, 19:24 AHST (UTC−10), Honolulu 21N18 157W51.
  { name: 'Obama', utc: '1961-08-05T05:24:00Z', lat: 21.3, lon: -(157 + 51 / 60), asc: dms('aquarius', 18, 3), moon: dms('gemini', 3, 21) },
  // Albert Einstein: 14 Mar 1879, 11:30 local mean time (UTC+0:40), Ulm 48N24 10E00.
  { name: 'Einstein', utc: '1879-03-14T10:50:00Z', lat: 48.4, lon: 10, asc: dms('cancer', 11, 38), moon: dms('sagittarius', 14, 32) },
  // Elizabeth II: 21 Apr 1926, 02:40 BST (UTC+1; summer time began 18 Apr 1926), London 51N30 0W10.
  { name: 'Elizabeth II', utc: '1926-04-21T01:40:00Z', lat: 51.5, lon: -10 / 60, asc: dms('capricorn', 21, 22), moon: dms('leo', 12, 7) },
  // Marilyn Monroe: 1 June 1926, 09:30 PST (UTC−8, no summer time), Los Angeles 34N03 118W15.
  { name: 'Marilyn Monroe', utc: '1926-06-01T17:30:00Z', lat: 34.05, lon: -118.25, asc: dms('leo', 13, 4), moon: dms('aquarius', 19, 5) },
];

describe('ascendant: reference charts', () => {
  for (const c of CHARTS) {
    it(`${c.name}: ascendant and Moon within 0.1° of the published chart`, () => {
      const t = Date.parse(c.utc);
      expect(angDiff(ascendant(t, c.lat, c.lon), c.asc)).toBeLessThan(0.1);
      expect(angDiff(moonLongitudeApparent(t), c.moon)).toBeLessThan(0.1);
    });
  }
});

describe('ascendant: astronomy against astronomy-engine, 1900–2100', () => {
  const instants = Array.from({ length: 300 }, (_, i) => Date.UTC(1900, 0, 1) + i * 24.35 * 86400000 * 10 + i * 3600000 * 5.3);
  it('Moon longitude within 0.01° (≈ 1 minute of the Moon\'s motion)', () => {
    for (const t of instants) expect(angDiff(moonLongitudeApparent(t), Astronomy.EclipticGeoMoon(new Date(t)).lon)).toBeLessThan(0.01);
  });
  it('sidereal time within 0.001°', () => {
    for (const t of instants) expect(angDiff(greenwichSiderealTime(t), Astronomy.SiderealTime(new Date(t)) * 15)).toBeLessThan(0.001);
  });
  it('the ascendant is on the eastern horizon (altitude 0°, azimuth east of the meridian)', () => {
    for (const t of instants.slice(0, 60)) {
      for (const [lat, lon] of [[41.01, 28.98], [40.41, 49.87], [41.9, 12.5], [-33.87, 151.21]]) {
        const asc = ascendant(t, lat, lon);
        const obs = new Astronomy.Observer(lat, lon, 0);
        // Ecliptic of date → equatorial of date → horizon.
        const eps = (Astronomy.e_tilt(Astronomy.MakeTime(new Date(t))).tobl) * Math.PI / 180;
        const l = asc * Math.PI / 180;
        const ra = Math.atan2(Math.sin(l) * Math.cos(eps), Math.cos(l)) * 12 / Math.PI;
        const dec = Math.asin(Math.sin(l) * Math.sin(eps)) * 180 / Math.PI;
        const hor = Astronomy.Horizon(new Date(t), obs, (ra + 24) % 24, dec);
        expect(Math.abs(hor.altitude)).toBeLessThan(0.05);
        expect(hor.azimuth).toBeLessThan(180);
      }
    }
  });
});

describe('rising: time zones and local mean time', () => {
  const london = { lat: 51.5, lon: -0.17, tz: 'Europe/London' };
  it('British Summer Time in April 1926 (Elizabeth II at 02:40 local)', () => {
    const r = calcRising(table, { y: 1926, m: 4, d: 21 }, { h: 2, mi: 40 }, london);
    expect(r.offsetMinutes).toBe(60);
    expect(r.rising.sign).toBe('capricorn');
    expect(r.rising.deg).toBe(21);
    expect(r.sun.sign).toBe('taurus');
    expect(r.moon.sign).toBe('leo');
  });
  it('Italy 1975: summer time in July, not in December', () => {
    const rome = { lat: 41.9, lon: 12.5, tz: 'Europe/Rome' };
    expect(birthInstant({ y: 1975, m: 7, d: 15 }, { h: 12, mi: 0 }, rome).offsetMinutes).toBe(120);
    expect(birthInstant({ y: 1975, m: 12, d: 15 }, { h: 12, mi: 0 }, rome).offsetMinutes).toBe(60);
    expect(birthInstant({ y: 1944, m: 7, d: 1 }, { h: 12, mi: 0 }, rome).offsetMinutes).toBe(120);
  });
  it('Turkey: UTC+3 in summer 1985, UTC+2 in winter 1990 (today it is +3 all year)', () => {
    const ist = { lat: 41.01, lon: 28.98, tz: 'Europe/Istanbul' };
    expect(birthInstant({ y: 1985, m: 7, d: 15 }, { h: 12, mi: 0 }, ist).offsetMinutes).toBe(180);
    expect(birthInstant({ y: 1990, m: 1, d: 15 }, { h: 12, mi: 0 }, ist).offsetMinutes).toBe(120);
  });
  it('Azerbaijan: Soviet-era UTC+4 in 1985', () => {
    const baku = { lat: 40.38, lon: 49.89, tz: 'Asia/Baku' };
    expect(birthInstant({ y: 1985, m: 1, d: 15 }, { h: 12, mi: 0 }, baku).offsetMinutes).toBe(240);
  });
  it('before standard time: the birthplace\'s own local mean time (Izmir 1905, Ganja 1910)', () => {
    const izmir = birthInstant({ y: 1905, m: 6, d: 1 }, { h: 12, mi: 0 }, { lat: 38.42, lon: 27.14, tz: 'Europe/Istanbul' });
    expect(izmir.lmt).toBe(true);
    expect(izmir.offsetMinutes).toBeCloseTo(108.56, 1); // 27.14° × 4 min, not Istanbul's 116.9
    const ganja = birthInstant({ y: 1910, m: 1, d: 1 }, { h: 12, mi: 0 }, { lat: 40.68, lon: 46.36, tz: 'Asia/Baku' });
    expect(ganja.lmt).toBe(true);
    expect(ganja.offsetMinutes).toBeCloseTo(185.44, 1);
  });
  it('spring-forward gap is reported', () => {
    const r = calcRising(table, { y: 2024, m: 3, d: 31 }, { h: 2, mi: 30 }, { lat: 41.9, lon: 12.5, tz: 'Europe/Rome' });
    expect(r.dst).toBe('gap');
  });
});

describe('rising: certainty information', () => {
  const rome = { lat: 41.9, lon: 12.5, tz: 'Europe/Rome' };
  it('the window brackets the birth time and the signs on either side differ', () => {
    const r = calcRising(table, { y: 1990, m: 5, d: 10 }, { h: 9, mi: 15 }, rome);
    expect(r.window.from <= '09:15' && r.window.to >= '09:15').toBe(true);
    expect(r.window.fromSign).not.toBe(r.rising.sign);
    expect(r.window.toSign).not.toBe(r.rising.sign);
    expect(SIGNS.indexOf(r.window.toSign)).toBe((SIGNS.indexOf(r.rising.sign) + 1) % 12);
  });
  it('near a sign change, the warning names the sign on the nearer side', () => {
    const r = calcRising(table, { y: 1990, m: 5, d: 10 }, { h: 9, mi: 15 }, rome);
    // Re-run at one minute past the end of the window: now the edge is 0 minutes behind.
    const [h, mi] = r.window.to.split(':').map(Number);
    const t = (h * 60 + mi + 1);
    const after = calcRising(table, { y: 1990, m: 5, d: 10 }, { h: Math.floor(t / 60), mi: t % 60 }, rome);
    expect(after.rising.sign).toBe(r.window.toSign);
    expect(after.window.minutesToEdge).toBe(0);
    expect(after.window.nearSign).toBe(r.rising.sign);
  });
  it('without a time: reports the Moon\'s change of sign during the day', () => {
    // Search a month for a day on which the Moon changes sign in Rome; there are ~13.
    let found = 0;
    for (let d = 1; d <= 30; d++) {
      const r = calcNoTime(table, { y: 2000, m: 6, d }, rome);
      if (r.moonChange) {
        found++;
        expect(r.moonChange.at).toMatch(/^\d\d:\d\d$/);
        expect(SIGNS.indexOf(r.moonChange.to)).toBe((SIGNS.indexOf(r.moonChange.from) + 1) % 12);
      }
    }
    expect(found).toBeGreaterThanOrEqual(12);
    expect(found).toBeLessThanOrEqual(15);
  });
  it('flags polar latitudes', () => {
    expect(calcRising(table, { y: 2000, m: 1, d: 1 }, { h: 12, mi: 0 }, { lat: 69.65, lon: 18.96, tz: 'Europe/Oslo' }).polar).toBe(true);
  });
});
