/**
 * Site-wide settings. Fill in every TODO before launch (see README → Launch checklist).
 */
export const site = {
  /** Brand name shown in the header and page titles. Working name until the domain is chosen. */
  name: 'AstroTools',
  /**
   * Production origin, e.g. 'https://example.com'. While empty, every page is
   * served with noindex and robots.txt disallows crawling, so preview
   * deployments (*.workers.dev) never get indexed.
   */
  domain: '',
  /** Used for canonical/hreflang/OG URLs while `domain` is empty. */
  previewOrigin: 'https://astro-tools.workers.dev',
  /** Legal pages (GDPR data controller). TODO: fill in before applying for AdSense. */
  controllerName: '[TODO: your full name]',
  controllerCountry: '[TODO: country of residence]',
  contactEmail: '[TODO: contact email]',
  /** Date shown on the legal pages; bump when you change them. */
  legalUpdated: '2026-12-10',
  /** Cloudflare Web Analytics token (Dashboard → Web Analytics → Add site). Empty = disabled. */
  cfAnalyticsToken: '',
} as const;

export const isIndexable = site.domain !== '';
export const origin = site.domain || site.previewOrigin;
