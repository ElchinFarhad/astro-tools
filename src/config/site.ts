/**
 * Site-wide settings. Fill in every TODO before launch (see README → Launch checklist).
 */
export const site = {
  /** Brand name shown in the header and page titles. */
  name: 'UMAY',
  /**
   * Production origin, e.g. 'https://example.com'. While empty, every page is
   * served with noindex and robots.txt disallows crawling, so preview
   * deployments (*.workers.dev) never get indexed.
   */
  domain: 'https://umayastro.com' as string,
  /** Used for canonical/hreflang/OG URLs while `domain` is empty (astro.config `site`, set by SITE_ORIGIN at build). */
  previewOrigin: ((import.meta as { env?: { SITE?: string } }).env?.SITE ?? 'https://astro-tools.elchin-farhadov.workers.dev').replace(/\/$/, ''),
  /** Legal pages (GDPR data controller). TODO: fill in before applying for AdSense. */
  controllerName: '[TODO: your full name]',
  controllerCountry: '[TODO: country of residence]',
  contactEmail: '[TODO: contact email]',
  /** Date shown on the legal pages; bump when you change them. */
  legalUpdated: '2026-12-14',
  /** Cloudflare Web Analytics token (Dashboard → Web Analytics → Add site). Empty = disabled. */
  cfAnalyticsToken: '',
  /** Google Tag Manager container (tagmanager.google.com). Empty = no Google tag on any page. */
  gtmId: 'GTM-M5J7SQQZ',
  /**
   * Google AdSense. While `client` is empty there is no ad code at all: no script,
   * no ad slots, no "Privacy settings" link, and ads.txt lists no sellers.
   */
  ads: {
    /** Publisher ID from AdSense → Account → Settings, e.g. 'ca-pub-1234567890123456'. */
    client: '',
    /** Ad unit IDs (AdSense → Ads → By ad unit → Display ads, "responsive"). A slot with no ID stays empty. */
    slots: {
      /** Inside the long text of sign and pair pages, before the mythology / astronomy section. */
      inArticle: '',
      /** At the end of every tool, sign and pair page, after the FAQ and before "More tools". */
      endOfPage: '',
    },
    /** Show dashed boxes where the ads will go, to check the layout before AdSense approval. Never on in production. */
    preview: false,
  },
} as const;

export type AdSlotName = keyof typeof site.ads.slots;
export const adsEnabled = site.ads.client !== '';

export const isIndexable = site.domain !== '';
export const origin = site.domain || site.previewOrigin;

/**
 * Path prefix the site is served under: '' at a domain root (Cloudflare),
 * '/astro-tools' on GitHub Pages. Set by SITE_BASE at build (astro.config.mjs).
 */
export const base = ((import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/').replace(/\/$/, '');
/** A root-relative path ('/favicon-32.png') under the base path. */
export const withBase = (path: string) => base + path;
