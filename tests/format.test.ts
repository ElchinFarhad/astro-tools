import { describe, expect, it } from 'vitest';
import { LOCALES } from '../src/i18n/locales';
import { dayMonth, fullDate, monthNames } from '../src/lib/format';
import { dateFormatter } from '../src/client/dom';

describe('month names shipped to the browser', () => {
  it.each(LOCALES)('%s has 12 distinct, real month names', (l) => {
    const m = monthNames(l);
    expect(new Set(m).size).toBe(12);
    for (const name of m) expect(name).toMatch(/^\p{L}+$/u);
  });

  it('matches the build-time formatter for every locale', () => {
    for (const l of LOCALES) {
      const fmt = dateFormatter(monthNames(l));
      expect(fmt(1990, 1, 27)).toBe(fullDate(l, 1990, 1, 27));
      expect(fmt(2024, 3, 20)).toBe(fullDate(l, 2024, 3, 20));
    }
  });

  it('Azerbaijani uses lower-case month names', () => {
    expect(dayMonth('az', 3, 20)).toBe('20 mart');
    expect(monthNames('az')[11]).toBe('dekabr');
  });
});
