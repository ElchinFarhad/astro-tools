import { LOCALES, type Locale } from './locales';

/**
 * Every page of the site, with its slug per language (without the /<lang>/ prefix).
 * Slugs use the terms people actually search for in each language.
 */
export const ROUTES = {
  home: { en: '', it: '', tr: '' },
  signFinder: { en: 'zodiac-sign-calculator', it: 'calcolo-segno-zodiacale', tr: 'burc-hesaplama' },
  chineseZodiac: { en: 'chinese-zodiac-calculator', it: 'oroscopo-cinese', tr: 'cin-burcu-hesaplama' },
  about: { en: 'about', it: 'chi-siamo', tr: 'hakkimizda' },
  contact: { en: 'contact', it: 'contatti', tr: 'iletisim' },
  privacy: { en: 'privacy-policy', it: 'informativa-privacy', tr: 'gizlilik-politikasi' },
  cookies: { en: 'cookie-policy', it: 'cookie-policy', tr: 'cerez-politikasi' },
  disclaimer: { en: 'disclaimer', it: 'note-legali', tr: 'sorumluluk-reddi' },
} as const satisfies Record<string, Record<Locale, string>>;

export type RouteId = keyof typeof ROUTES;
export const ROUTE_IDS = Object.keys(ROUTES) as RouteId[];

/** Absolute path, always with a trailing slash: /it/oroscopo-cinese/ */
export function pathFor(route: RouteId, locale: Locale): string {
  const slug = ROUTES[route][locale];
  return `/${locale}/${slug ? slug + '/' : ''}`;
}

/** Same page in every language, for hreflang and the language switcher. */
export function alternates(route: RouteId) {
  return LOCALES.map((locale) => ({ locale, path: pathFor(route, locale) }));
}
