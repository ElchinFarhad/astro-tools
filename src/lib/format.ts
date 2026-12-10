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

/** "27 January 1990" / "27 gennaio 1990" / "27 Ocak 1990" */
export const fullDate = (locale: Locale, y: number, m: number, d: number) => {
  const dt = new Date(Date.UTC(2000, m - 1, d));
  dt.setUTCFullYear(y);
  return f(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(dt);
};
