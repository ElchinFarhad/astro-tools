import type { APIRoute } from 'astro';
import { origin, site, withBase } from '../config/site';
import { LOCALES, LOCALE_META, ROUTE_IDS, alternates, pathFor, type RouteId } from '../i18n';

/**
 * Every page in every language, each with its hreflang alternates (and x-default
 * for the home pages, pointing at the language redirect on "/"). No <lastmod>:
 * only the legal pages have a real "last changed" date, so it is given only for them.
 */
const LEGAL: RouteId[] = ['about', 'contact', 'privacy', 'cookies', 'disclaimer'];
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const GET: APIRoute = () => {
  const urls = ROUTE_IDS.flatMap((route) => {
    const alts = alternates(route)
      .map((a) => `<xhtml:link rel="alternate" hreflang="${LOCALE_META[a.locale].htmlLang}" href="${esc(origin + a.path)}"/>`)
      .concat(route === 'home' ? [`<xhtml:link rel="alternate" hreflang="x-default" href="${esc(origin + withBase('/'))}"/>`] : [])
      .join('');
    const lastmod = LEGAL.includes(route) ? `<lastmod>${site.legalUpdated}</lastmod>` : '';
    return LOCALES.map((l) => `<url><loc>${esc(origin + pathFor(route, l))}</loc>${lastmod}${alts}</url>`);
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
