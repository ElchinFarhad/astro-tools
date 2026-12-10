import { describe, expect, it } from 'vitest';
import { tzOffsetMinutes, utcToZoned, zonedToUtc } from '../src/lib/tz';

describe('tz', () => {
  it('Italy: CET in winter, CEST in summer (1980)', () => {
    expect(zonedToUtc(1980, 1, 15, 12, 0, 'Europe/Rome').offsetMinutes).toBe(60);
    expect(zonedToUtc(1980, 7, 1, 12, 0, 'Europe/Rome').offsetMinutes).toBe(120);
  });
  it('Turkey: UTC+2 winter / +3 summer until 2016, then +3 all year', () => {
    expect(zonedToUtc(2015, 1, 1, 12, 0, 'Europe/Istanbul').offsetMinutes).toBe(120);
    expect(zonedToUtc(2015, 7, 1, 12, 0, 'Europe/Istanbul').offsetMinutes).toBe(180);
    expect(zonedToUtc(2017, 1, 1, 12, 0, 'Europe/Istanbul').offsetMinutes).toBe(180);
  });
  it('spring-forward gap (Rome 2024-03-31 02:30 does not exist)', () => {
    const r = zonedToUtc(2024, 3, 31, 2, 30, 'Europe/Rome');
    expect(r.status).toBe('gap');
    expect(utcToZoned(r.utcMs, 'Europe/Rome')).toMatchObject({ h: 3, mi: 30 });
  });
  it('fall-back overlap (Rome 2024-10-27 02:30 happens twice; first = CEST)', () => {
    const r = zonedToUtc(2024, 10, 27, 2, 30, 'Europe/Rome');
    expect(r).toMatchObject({ status: 'ambiguous', offsetMinutes: 120 });
    expect(new Date(r.utcMs).toISOString()).toBe('2024-10-27T00:30:00.000Z');
  });
  it('round trip', () => {
    const ms = Date.UTC(1975, 5, 15, 10, 45);
    const z = utcToZoned(ms, 'America/New_York');
    expect(zonedToUtc(z.y, z.mo, z.d, z.h, z.mi, 'America/New_York').utcMs).toBe(ms);
    expect(tzOffsetMinutes(ms, 'UTC')).toBe(0);
  });
});
