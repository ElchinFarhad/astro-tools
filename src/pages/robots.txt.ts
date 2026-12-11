import type { APIRoute } from 'astro';
import { isIndexable, origin, withBase } from '../config/site';

/** Crawling is allowed only once site.domain is set (see src/config/site.ts). */
export const GET: APIRoute = () =>
  new Response(
    isIndexable ? `User-agent: *\nAllow: /\n\nSitemap: ${origin}${withBase('/sitemap.xml')}\n` : 'User-agent: *\nDisallow: /\n',
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
