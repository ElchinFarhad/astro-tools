/**
 * Runs only for "/" (see run_worker_first in wrangler.jsonc); every other path
 * is served straight from static assets without invoking this code.
 */
import { pickLocale } from './locale';

const SUPPORTED = ['en', 'it', 'tr', 'az'] as const; // keep in sync with src/i18n/locales.ts
const FALLBACK = 'en';

interface Env { ASSETS: Fetcher }

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/') {
      const locale = pickLocale(request.headers.get('accept-language'), SUPPORTED, FALLBACK);
      return new Response(null, {
        status: 302,
        headers: {
          Location: `/${locale}/`,
          Vary: 'Accept-Language',
          'Cache-Control': 'private, max-age=0',
        },
      });
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
