import { describe, expect, it } from 'vitest';
import { schemaFor, trail, pageName } from '../src/lib/schema';
import { ogCard, ogName, OG_ROUTES } from '../src/lib/og';
import { LOCALES, ROUTE_IDS, pathFor } from '../src/i18n';

const ORIGIN = 'https://example.com';

describe('structured data', () => {
  it('home: WebSite with publisher logo, no breadcrumbs', () => {
    const [w, ...rest] = schemaFor('home', 'it', ORIGIN, { title: 'x', description: 'd' });
    expect(w['@type']).toBe('WebSite');
    expect(w.url).toBe(ORIGIN + '/it/');
    expect(w.inLanguage).toBe('it');
    expect((w.publisher as { logo: string }).logo).toMatch(/\/img\/umay-mark-480\.webp$/);
    expect(rest).toHaveLength(0);
  });

  it('sign page: Home › Signs › sign, with localised names and URLs', () => {
    const [b] = schemaFor('sign-leo', 'tr', ORIGIN, { title: 'x', description: 'd' });
    const items = b.itemListElement as { position: number; name: string; item: string }[];
    expect(items.map((i) => i.name)).toEqual(['Ana sayfa', 'Burçlar', 'Aslan']);
    expect(items.map((i) => i.position)).toEqual([1, 2, 3]);
    expect(items[2].item).toBe(ORIGIN + pathFor('sign-leo', 'tr'));
  });

  it('pair page sits under compatibility', () => {
    expect(trail('pair-aries-leo')).toEqual(['home', 'compatibility', 'pair-aries-leo']);
    expect(pageName('pair-aries-leo', 'en')).toBe('Aries and Leo');
  });

  it('calculators are free WebApplications; the signs index and legal pages are not', () => {
    const app = (r: Parameters<typeof schemaFor>[0]) => schemaFor(r, 'en', ORIGIN, { title: 't', description: 'd' }).find((j) => j['@type'] === 'WebApplication');
    for (const r of ['signFinder', 'rising', 'chineseZodiac', 'compatibility', 'today'] as const) {
      expect(app(r)?.isAccessibleForFree).toBe(true);
      expect((app(r)?.offers as { price: string }).price).toBe('0');
    }
    expect(app('signs')).toBeUndefined();
    expect(app('privacy')).toBeUndefined();
  });

  it('every page has a breadcrumb name in every language', () => {
    for (const l of LOCALES) for (const r of ROUTE_IDS) expect(pageName(r, l), `${l} ${r}`).toBeTruthy();
  });
});

describe('share images', () => {
  it('legal pages reuse the home image; everything else has its own', () => {
    expect(ogName('privacy', 'az')).toBe('az-home');
    expect(ogName('sign-aries', 'en')).toBe('en-sign-aries');
    expect(OG_ROUTES).toHaveLength(ROUTE_IDS.length - 5);
  });

  it('card text: sign dates and element, pair aspect, tool title', () => {
    const leo = ogCard('sign-leo', 'en');
    expect(leo.title).toBe('Leo');
    expect(leo.sub).toContain('July');
    expect(leo.sub).toContain('Fire');
    const pair = ogCard('pair-aries-leo', 'tr');
    expect(pair.title).toBe('Koç ve Aslan');
    expect(pair.art).toMatchObject({ kind: 'glyphs' });
    expect(pair.sub.split(' · ')[1]).toMatch(/^\p{Lu}/u);
    expect(ogCard('pair-leo-leo', 'en').art).toMatchObject({ kind: 'glyphs', items: [{}] });
    expect(ogCard('rising', 'it').art.kind).toBe('icon');
    expect(ogCard('home', 'az').art.kind).toBe('logo');
  });
});

describe('hreflang and legal redirects', () => {
  it('every page has en, it-IT, tr-TR, az-AZ, ru-RU and one x-default', async () => {
    const { ROUTE_IDS, hreflangLinks, pathFor } = await import('../src/i18n');
    for (const route of ROUTE_IDS) {
      const links = hreflangLinks(route);
      expect(links.map((l) => l.hreflang)).toEqual(['en', 'it-IT', 'tr-TR', 'az-AZ', 'ru-RU', 'x-default']);
      expect(links[5].path).toBe(route === 'home' ? '/' : pathFor(route, 'en'));
    }
  });
  it('dated legal URLs redirect permanently to the clean legal pages', async () => {
    const { readFileSync } = await import('node:fs');
    const { LOCALES, pathFor } = await import('../src/i18n');
    const rules = readFileSync('public/_redirects', 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(' '));
    for (const route of ['about', 'contact', 'privacy', 'cookies', 'disclaimer'] as const) {
      for (const l of LOCALES) {
        const clean = pathFor(route, l);
        expect(rules).toContainEqual([`${clean}2026-12-11`, clean, '301']);
        expect(rules).toContainEqual([`${clean}2026-12-11/`, clean, '301']);
        expect(clean).not.toMatch(/\d{4}-\d\d-\d\d/);
      }
    }
  });
});
