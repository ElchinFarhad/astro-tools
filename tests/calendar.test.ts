import { describe, expect, it } from 'vitest';
import { formatWhen, utcParts, yearCalendar } from '../src/lib/calendar';
import { CALENDAR_YEARS } from '../src/i18n';
import y26 from '../src/data/sky/2026.json';
import y27 from '../src/data/sky/2027.json';
import y28 from '../src/data/sky/2028.json';

const cal = yearCalendar(2027, [y26, y27, y28]);
const day = (t: number) => new Date(t).toISOString().slice(0, 10);

describe('astrology calendar 2027', () => {
  it('Mercury is retrograde three times, matching published dates', () => {
    const m = cal.retrogrades.filter((r) => r.body === 'mercury').map((r) => [day(r.start), day(r.end)]);
    expect(m).toEqual([['2027-02-09', '2027-03-03'], ['2027-06-10', '2027-07-04'], ['2027-10-07', '2027-10-28']]);
  });
  it('retrograde periods crossing New Year keep their real start and end', () => {
    const jup = cal.retrogrades.find((r) => r.body === 'jupiter')!;
    expect([day(jup.start), day(jup.end)]).toEqual(['2026-12-13', '2027-04-13']);
    const ura = cal.retrogrades.filter((r) => r.body === 'uranus').map((r) => day(r.end));
    expect(ura).toEqual(['2027-02-08', '2028-02-12']);
  });
  it('eclipses: annular 6 Feb, total solar 2 Aug, three penumbral lunar', () => {
    expect(cal.eclipses.map((e) => `${day(e.t)} ${e.kind}`)).toEqual([
      '2027-02-06 solarAnnular', '2027-02-20 lunarPenumbral', '2027-07-18 lunarPenumbral', '2027-08-02 solarTotal', '2027-08-17 lunarPenumbral',
    ]);
  });
  it('new and full moons alternate, with 12 full moons', () => {
    expect(cal.lunations.filter((l) => l.full)).toHaveLength(12);
    cal.lunations.forEach((l, i) => i && expect(l.full).not.toBe(cal.lunations[i - 1].full));
  });
  it('the Sun enters all twelve signs once; slow planets that stay put have no changes', () => {
    expect(cal.ingresses.sun).toHaveLength(12);
    for (const b of ['saturn', 'uranus', 'neptune', 'pluto'] as const) expect(cal.ingresses[b]).toEqual([]);
    expect([cal.startSigns.saturn, cal.startSigns.neptune, cal.startSigns.pluto]).toEqual(['aries', 'aries', 'aquarius']);
  });
  it('every calendar year has the neighbouring years of sky data', () => {
    for (const y of CALENDAR_YEARS) expect(() => yearCalendar(y, [y26, y27, y28])).not.toThrow();
  });
  it('dates show the year only when it is not the calendar year', () => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    expect(formatWhen(utcParts(Date.UTC(2027, 1, 6, 16, 0)), months, 2027, '{date} at {time}')).toBe('6 February at 16:00');
    expect(formatWhen(utcParts(Date.UTC(2026, 11, 13)), months, 2027)).toBe('13 December 2026');
  });
});
