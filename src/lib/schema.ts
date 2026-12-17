/**
 * schema.org structured data (JSON-LD) for each page. Only facts visible on the
 * page itself: no ratings, authors or dates that the page doesn't show.
 * The FAQ blocks carry their own FAQPage markup (src/components/Faq.astro).
 */
import { site, withBase } from '../config/site';
import { dict, fmt, LOCALE_META, pathFor, isSignRoute, isPairRoute, isCalendarRoute, calendarYear, isDailyRoute, dailySign, pairOf, type Locale, type RouteId } from '../i18n';
import { isTool } from './tools';
import type { Sign } from './zodiac';

type Json = Record<string, unknown>;

/** Short name of a page, as used in breadcrumbs. */
export function pageName(route: RouteId, locale: Locale): string {
  const t = dict(locale);
  if (isSignRoute(route)) return t.zodiac.signs[route.slice(5) as Sign].name;
  if (isPairRoute(route)) {
    const [a, b] = pairOf(route);
    return `${t.zodiac.signs[a].name} ${t.common.and} ${t.zodiac.signs[b].name}`;
  }
  if (isCalendarRoute(route)) return fmt(t.calendar.h1, { year: calendarYear(route) });
  if (isDailyRoute(route)) return t.zodiac.signs[dailySign(route)].name;
  const names: Record<string, string> = {
    home: t.nav.home, signs: t.nav.signs, today: t.nav.today, compatibility: t.nav.compatibility,
    signFinder: t.nav.signFinder, rising: t.nav.rising, chineseZodiac: t.nav.chineseZodiac,
    oracle: t.oracle.h1, profile: t.profile.h1,
    about: t.footer.about, contact: t.footer.contact, privacy: t.footer.privacy, cookies: t.footer.cookies, disclaimer: t.footer.disclaimer,
  };
  return names[route];
}

/** The chain of pages from home down to `route`. */
export function trail(route: RouteId): RouteId[] {
  if (route === 'home') return ['home'];
  if (isSignRoute(route)) return ['home', 'signs', route];
  if (isPairRoute(route)) return ['home', 'compatibility', route];
  if (isDailyRoute(route)) return ['home', 'today', route];
  return ['home', route];
}

export function schemaFor(route: RouteId, locale: Locale, origin: string, page: { title: string; description: string }): Json[] {
  const url = (r: RouteId) => origin + pathFor(r, locale);
  const lang = LOCALE_META[locale].htmlLang;
  const out: Json[] = [];
  if (route === 'home') {
    out.push({
      '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: url('home'), inLanguage: lang,
      description: page.description,
      publisher: { '@type': 'Organization', name: site.name, url: url('home'), logo: origin + withBase('/img/umay-mark-480.webp') },
    });
    return out;
  }
  out.push({
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: trail(route).map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: pageName(r, locale), item: url(r) })),
  });
  if (isTool(route) && route !== 'signs' && !isCalendarRoute(route)) {
    out.push({
      '@context': 'https://schema.org', '@type': 'WebApplication', name: page.title, url: url(route), inLanguage: lang,
      description: page.description, applicationCategory: 'LifestyleApplication', operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript', isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    });
  }
  return out;
}
