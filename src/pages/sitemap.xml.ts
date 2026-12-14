import type { APIRoute } from 'astro';
import { origin, site } from '../config/site';
import { LOCALES, ROUTE_IDS, hreflangLinks, pathFor, type RouteId } from '../i18n';

/**
 * Every indexable page in every language (canonical URLs only; "/" is a language
 * redirect and is not listed), each with the same hreflang set as its HTML head
 * (hreflangLinks). <lastmod> only where a real "last changed" date exists: the legal
 * pages (site.legalUpdated). Dates never go into URLs.
 */
const LEGAL: RouteId[] = ['about', 'contact', 'privacy', 'cookies', 'disclaimer'];
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = () => {
  const urls = ROUTE_IDS.flatMap((route) => {
    const alts = hreflangLinks(route)
      .map((a) => `    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${esc(origin + a.path)}"/>`)
      .join('\n');
    const lastmod = LEGAL.includes(route) ? `\n    <lastmod>${site.legalUpdated}</lastmod>` : '';
    return LOCALES.map((l) => `  <url>\n    <loc>${esc(origin + pathFor(route, l))}</loc>${lastmod}\n${alts}\n  </url>`);
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
