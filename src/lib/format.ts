import { LOCALE_META, type Locale } from '../i18n/locales';

const cache = new Map<string, Intl.DateTimeFormat>();
function f(locale: Locale, opts: Intl.DateTimeFormatOptions) {
  const key = locale + JSON.stringify(opts);
  let fmt = cache.get(key);
  if (!fmt) cache.set(key, (fmt = new Intl.DateTimeFormat(LOCALE_META[locale].intl, { ...opts, timeZone: 'UTC' })));
  return fmt;
}

/** "21 March" / "21 marzo" / "21 Mart" */
export const dayMonth = (locale: Locale, m: number, d: number) =>
  f(locale, { day: 'numeric', month: 'long' }).format(Date.UTC(2001, m - 1, d));

/**
 * Month names as they appear after a day number ("21 marzo"), computed at build
 * time with Node's full ICU. Browsers get these instead of using Intl: Chromium
 * reports Azerbaijani as supported but has no month data and prints "M03".
 * All site locales write dates as "day month year".
 */
export const monthNames = (locale: Locale) =>
  Array.from({ length: 12 }, (_, i) => dayMonth(locale, i + 1, 15).replace(/^15\s*/, ''));

/** Weekday names, Monday first (index = (getDay() + 6) % 7), computed at build time for the same reason. */
export const weekdayNames = (locale: Locale) =>
  Array.from({ length: 7 }, (_, i) => f(locale, { weekday: 'long' }).format(Date.UTC(2024, 0, 1 + i)));

/** "27 January 1990" / "27 gennaio 1990" / "27 Ocak 1990" */
export const fullDate = (locale: Locale, y: number, m: number, d: number) => {
  const dt = new Date(Date.UTC(2000, m - 1, d));
  dt.setUTCFullYear(y);
  // Intl adds a year abbreviation in Russian ("1990 г."); drop it so build-time and browser dates match.
  return f(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(dt).replace(/\s*г\.$/, '');
};
