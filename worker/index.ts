/**
 * Runs only for "/" and /yandex_*.html (see run_worker_first in wrangler.jsonc);
 * every other path is served straight from static assets without invoking this code.
 */
import { chooseLocale } from './locale';

const SUPPORTED = ['en', 'it', 'tr', 'az', 'ru'] as const; // keep in sync with src/i18n/locales.ts
const FALLBACK = 'en';

interface Env { ASSETS: Fetcher }

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/') {
      // request.cf.country is Cloudflare's country for the visitor's IP; it is not stored anywhere.
      const country = (request as Request & { cf?: { country?: string } }).cf?.country ?? null;
      const locale = chooseLocale({
        cookie: request.headers.get('cookie'), country, acceptLanguage: request.headers.get('accept-language'),
      }, SUPPORTED, FALLBACK);
      return new Response(null, {
        status: 302,
        headers: {
          Location: `/${locale}/`,
          Vary: 'Accept-Language, Cookie',
          'Cache-Control': 'private, max-age=0',
        },
      });
    }
    // Yandex verification files (public/yandex_*.html) must answer 200 at their exact
    // .html address; the asset handler would otherwise redirect to the address without .html.
    if (/^\/yandex_[0-9a-f]+\.html$/.test(url.pathname)) {
      url.pathname = url.pathname.slice(0, -5);
      const res = await env.ASSETS.fetch(new Request(url, request));
      return new Response(res.body, { status: res.status, headers: { 'Content-Type': 'text/html; charset=UTF-8' } });
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
