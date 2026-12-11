import type { APIRoute } from 'astro';
import { site, adsEnabled } from '../config/site';

/**
 * Authorised digital sellers (IAB ads.txt). Lists Google once site.ads.client is set;
 * f08c47fec0942fa0 is Google's certification authority ID, the same for every publisher.
 * Must be reachable at the root of the production domain (https://example.com/ads.txt).
 */
export const GET: APIRoute = () =>
  new Response(
    adsEnabled
      ? `google.com, ${site.ads.client.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`
      : '# No advertising sellers are authorised yet (site.ads.client is empty).\n',
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
