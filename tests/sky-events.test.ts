import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as Astronomy from 'astronomy-engine';
import { longitude, speed } from '../scripts/gen-sky-events';
import {
  BODIES, eventsBetween, nextEvent, signAspect, solarHouse, stateAt, timeline, type SkyEvent, type YearJSON,
} from '../src/lib/sky-events';
import { SIGNS } from '../src/lib/zodiac';

const year = (y: number) => JSON.parse(readFileSync(new URL(`../src/data/sky/${y}.json`, import.meta.url), 'utf8')) as YearJSON;
const ENUM = {
  sun: Astronomy.Body.Sun, moon: Astronomy.Body.Moon, mercury: Astronomy.Body.Mercury, venus: Astronomy.Body.Venus,
  mars: Astronomy.Body.Mars, jupiter: Astronomy.Body.Jupiter, saturn: Astronomy.Body.Saturn,
  uranus: Astronomy.Body.Uranus, neptune: Astronomy.Body.Neptune, pluto: Astronomy.Body.Pluto,
};
const iso = (t: number) => new Date(t).toISOString().slice(0, 16);

describe('sky event tables', () => {
  const tl = timeline([year(2024), year(2025), year(2026)]);

  it('state at random instants matches astronomy-engine for every body', () => {
    let seed = 42;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let n = 0; n < 150; n++) {
      const t = tl.from + rand() * (tl.to - tl.from - 86400000);
      // Skip instants within 10 minutes of an event: the tables are rounded to the minute.
      if (eventsBetween(tl, t - 600000, t + 600000).length) continue;
      const s = stateAt(tl, t);
      for (const b of BODIES) {
        expect(s[b].sign, `${b} at ${iso(t)}`).toBe(SIGNS[Math.floor(longitude(ENUM[b], t) / 30)]);
        if (b !== 'sun' && b !== 'moon') expect(s[b].retro, `${b} retro at ${iso(t)}`).toBe(speed(ENUM[b], t) < 0);
      }
    }
  });

  // Reference times (UTC) as published in standard ephemerides (Swiss Ephemeris tables, NASA eclipse catalogue).
  it('Mercury retrograde April 2024: 1 Apr 22:14 to 25 Apr 12:54 UTC (±5 min)', () => {
    const r = nextEvent(tl, Date.UTC(2024, 2, 1), (e) => e.type === 'station' && e.body === 'mercury')!;
    const d = nextEvent(tl, r.t, (e) => e.type === 'station' && e.body === 'mercury')!;
    expect(Math.abs(r.t - Date.UTC(2024, 3, 1, 22, 14))).toBeLessThan(5 * 60000);
    expect(Math.abs(d.t - Date.UTC(2024, 3, 25, 12, 54))).toBeLessThan(5 * 60000);
  });

  it('total solar eclipse 8 Apr 2024 (greatest 18:17 UTC) in Aries', () => {
    const e = nextEvent(tl, Date.UTC(2024, 3, 1), (x) => x.type === 'eclipse')!;
    expect(e).toMatchObject({ kind: 'solarTotal', sign: 'aries' });
    expect(Math.abs(e.t - Date.UTC(2024, 3, 8, 18, 17))).toBeLessThan(3 * 60000);
  });

  it('total lunar eclipse 14 Mar 2025 (greatest 06:59 UTC) in Virgo', () => {
    const e = nextEvent(tl, Date.UTC(2025, 2, 1), (x) => x.type === 'eclipse')!;
    expect(e).toMatchObject({ kind: 'lunarTotal', sign: 'virgo' });
    expect(Math.abs(e.t - Date.UTC(2025, 2, 14, 6, 59))).toBeLessThan(3 * 60000);
  });

  it('Saturn enters Aries on 25 May 2025 (slow planets: same UTC date)', () => {
    const e = nextEvent(tl, Date.UTC(2025, 0, 1), (x): x is Extract<SkyEvent, { type: 'ingress' }> => x.type === 'ingress' && x.body === 'saturn')!;
    expect(e.sign).toBe('aries');
    expect(iso(e.t).slice(0, 10)).toBe('2025-05-25');
  });

  it('full moon of 15 Dec 2024 is in Gemini', () => {
    const e = nextEvent(tl, Date.UTC(2024, 11, 10), (x): x is Extract<SkyEvent, { type: 'phase' }> => x.type === 'phase' && x.quarter === 2)!;
    expect(e.sign).toBe('gemini');
    expect(iso(e.t).slice(0, 10)).toBe('2024-12-15');
  });

  it('every year file has a full set of phases and 4–7 eclipses', () => {
    for (let y = 2020; y <= 2040; y++) {
      const ev = year(y).ev;
      expect(ev.filter((e) => e[1] === 2).length).toBeGreaterThanOrEqual(48);
      const ecl = ev.filter((e) => e[1] === 3).length;
      expect(ecl).toBeGreaterThanOrEqual(4);
      expect(ecl).toBeLessThanOrEqual(7);
    }
  });
});

describe('sign geometry', () => {
  it('solar houses count from the sun sign', () => {
    expect(solarHouse('aries', 'aries')).toBe(1);
    expect(solarHouse('aries', 'libra')).toBe(7);
    expect(solarHouse('pisces', 'aries')).toBe(2);
    expect(solarHouse('leo', 'cancer')).toBe(12);
  });
  it('sign aspects are symmetric', () => {
    expect(signAspect('aries', 'libra')).toBe('opposition');
    expect(signAspect('taurus', 'cancer')).toBe('sextile');
    expect(signAspect('leo', 'scorpio')).toBe('square');
    expect(signAspect('pisces', 'cancer')).toBe('trine');
    expect(signAspect('virgo', 'aries')).toBe('quincunx');
    expect(signAspect('aries', 'pisces')).toBe('semisextile');
  });
});

describe('compatibility', async () => {
  const { compare, ELEMENT_PAIRS, MODALITY_PAIRS } = await import('../src/lib/compat');
  it('describes opposite signs', () => {
    expect(compare('libra', 'aries')).toEqual({ aspect: 'opposition', distance: 6, elements: 'fire-air', modalities: 'cardinal-cardinal', polarity: 'positive' });
  });
  it('is symmetric for every pair, and the aspect rules hold', () => {
    for (const a of SIGNS) for (const b of SIGNS) {
      const x = compare(a, b), y = compare(b, a);
      expect(x).toEqual(y);
      // Trines share the element, squares and oppositions the quality, sextiles the polarity.
      if (x.aspect === 'trine') expect(x.elements.split('-')[0]).toBe(x.elements.split('-')[1]);
      if (x.aspect === 'square' || x.aspect === 'opposition') expect(x.modalities.split('-')[0]).toBe(x.modalities.split('-')[1]);
      if (x.aspect === 'sextile') expect(x.polarity).not.toBe('mixed');
      if (x.aspect === 'quincunx' || x.aspect === 'semisextile') expect(x.polarity).toBe('mixed');
      expect(ELEMENT_PAIRS).toContain(x.elements);
      expect(MODALITY_PAIRS).toContain(x.modalities);
    }
  });
  it('has a text for every element and quality pair', () => {
    const en = JSON.parse(readFileSync('src/i18n/en.json', 'utf8'));
    expect(Object.keys(en.compat.elementText).sort()).toEqual([...ELEMENT_PAIRS].sort());
    expect(Object.keys(en.compat.modalityText).sort()).toEqual([...MODALITY_PAIRS].sort());
  });
});
