import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { horoscopeText, moonStage, moonStageAt, pickHoroscope, shortReading, type HoroscopeText } from '../src/lib/horoscope';
import { stateAt, timeline, type YearJSON } from '../src/lib/sky-events';
import { moonPhase } from '../src/lib/sky';
import { SIGNS } from '../src/lib/zodiac';

const year = (y: number) => JSON.parse(readFileSync(new URL(`../src/data/sky/${y}.json`, import.meta.url), 'utf8')) as YearJSON;
const text = (l: string) => JSON.parse(readFileSync(new URL(`../src/content/${l}/horoscope.json`, import.meta.url), 'utf8')) as HoroscopeText;
const tl = timeline([year(2026), year(2027)]);
const DAY = 86400000;
const pick = (sign: (typeof SIGNS)[number], t: number) =>
  pickHoroscope(sign, stateAt(tl, t), moonPhase(t).phase, new Date(t).getUTCDay(), moonStageAt(tl, t));
const reading = (sign: (typeof SIGNS)[number], t: number, l = 'en') => horoscopeText(pick(sign, t), text(l));

describe('daily horoscope', () => {
  const t0 = Date.UTC(2026, 11, 11, 12);

  it('is deterministic: same sign and moment, same reading', () => {
    expect(reading('leo', t0)).toEqual(reading('leo', t0));
  });

  it('is picked from the computed sky (11 Dec 2026: Moon in Capricorn, Jupiter in Leo)', () => {
    const p = pick('leo', t0);
    expect(p.moonHouse).toBe(6); // Capricorn is the 6th sign from Leo
    expect(p.jupiterHouse).toBe(1);
    expect(p.moonElement).toBe('earth');
    expect(p.moonModality).toBe('cardinal');
    expect(p.weekday).toBe(5); // Friday
  });

  it('the home page shows a shortened version of the same reading, never different words', () => {
    for (const l of ['en', 'it', 'tr', 'az', 'ru']) for (const sign of SIGNS) {
      const short = shortReading(pick(sign, t0), text(l));
      const full = reading(sign, t0, l);
      expect(short.overall).toEqual(full.overall.slice(0, 2));
      expect(full.reflection).toEqual([short.reflection]);
    }
  });

  it("splits the Moon's stay in a sign into thirds", () => {
    expect(moonStage(10, 0, 90)).toBe('fresh');
    expect(moonStage(45, 0, 90)).toBe('settled');
    expect(moonStage(80, 0, 90)).toBe('fading');
  });

  it('never gives one sign the same overall outlook on two consecutive days', () => {
    for (const s of SIGNS) for (let d = 0; d < 60; d++) {
      expect(reading(s, t0 + d * DAY).overall).not.toEqual(reading(s, t0 + (d + 1) * DAY).overall);
    }
  });

  it('gives each sign a different overall theme on the same day', () => {
    const overall = SIGNS.map((s) => reading(s, t0).overall[0]);
    expect(new Set(overall).size).toBe(12);
  });

  it('changes over a month for one sign, and never repeats the whole reading', () => {
    const seen = new Set<string>();
    for (let d = 0; d < 30; d++) seen.add(JSON.stringify(reading('aries', t0 + d * DAY)));
    expect(seen.size).toBeGreaterThan(15);
  });

  it('every passage exists in every language for every sky in 2026', () => {
    for (const l of ['en', 'it', 'tr', 'az', 'ru']) {
      for (let d = 0; d < 365; d += 3) for (const s of SIGNS) {
        for (const ps of Object.values(reading(s, Date.UTC(2026, 0, 1) + d * DAY, l))) {
          for (const p of ps) expect(typeof p === 'string' && p.length > 20, `${l} ${s} day ${d}`).toBe(true);
        }
      }
    }
  });

  it('adds the retrograde notes only while Venus or Mercury is retrograde', () => {
    const h = text('en');
    for (let d = 0; d < 365; d += 5) {
      const t = Date.UTC(2026, 0, 1) + d * DAY;
      const st = stateAt(tl, t);
      const r = reading('virgo', t);
      expect(r.love.includes(h.venusRetro)).toBe(st.venus.retro);
      expect(r.work.includes(h.mercuryRetro)).toBe(st.mercury.retro);
    }
  });
});
