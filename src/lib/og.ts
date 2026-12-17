/**
 * Share images (Open Graph, 1200×630) built at build time by src/pages/og/[name].jpg.ts:
 * the hero sky, dimmed, with the UMAY mark, the page's title and one line of facts,
 * and on the right the sign glyph(s) or the tool's icon.
 * Legal pages use their language's home image.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { GLYPHS } from './glyphs';
import { compare } from './compat';
import { signDates } from './sign-data';
import { signFacts, type Sign } from './zodiac';
import { TOOLS, isTool } from './tools';
import { dict, fmt, isSignRoute, isPairRoute, isDailyRoute, dailySign, pairOf, ROUTE_IDS, type Locale, type RouteId } from '../i18n';

export const OG_W = 1200, OG_H = 630;
const EL_COLOR = { fire: '#ee7859', earth: '#a9ba6a', air: '#8bcfdc', water: '#8299f4' } as const;
const LEGAL = new Set<RouteId>(['about', 'contact', 'privacy', 'cookies', 'disclaimer']);

/** Routes that get their own image. */
export const OG_ROUTES = ROUTE_IDS.filter((r) => !LEGAL.has(r));
/** File name (under /og/) of a page's share image. */
export const ogName = (route: RouteId, locale: Locale) => `${locale}-${LEGAL.has(route) ? 'home' : route}`;

const cap = (s: string, l: Locale) => s.charAt(0).toLocaleUpperCase(l) + s.slice(1);

type Art = { kind: 'logo' } | { kind: 'glyphs'; items: { d: string; color: string }[] } | { kind: 'icon'; svg: string };
export interface OgCard { title: string; sub: string; art: Art }

export function ogCard(route: RouteId, locale: Locale): OgCard {
  const t = dict(locale);
  const glyph = (s: Sign) => ({ d: GLYPHS[s], color: EL_COLOR[signFacts(s).element] });
  if (isSignRoute(route)) {
    const s = route.slice(5) as Sign;
    return { title: t.zodiac.signs[s].name, sub: `${signDates(locale)[s]} · ${t.zodiac.elements[signFacts(s).element]}`, art: { kind: 'glyphs', items: [glyph(s)] } };
  }
  if (isPairRoute(route)) {
    const [a, b] = pairOf(route);
    return {
      title: `${t.zodiac.signs[a].name} ${t.common.and} ${t.zodiac.signs[b].name}`,
      sub: `${t.compat.h1} · ${cap(t.today.aspects[compare(a, b).aspect], locale)}`,
      art: { kind: 'glyphs', items: a === b ? [glyph(a)] : [glyph(a), glyph(b)] },
    };
  }
  if (isDailyRoute(route)) {
    const s = dailySign(route);
    return { title: fmt(t.today.signH1, { sign: t.zodiac.signs[s].name }), sub: `${signDates(locale)[s]} · ${t.today.horoscopeH}`, art: { kind: 'glyphs', items: [glyph(s)] } };
  }
  const tool = TOOLS.find((x) => x.route === route);
  if (tool && isTool(route)) return { title: tool.title(t), sub: tool.card(t), art: { kind: 'icon', svg: tool.icon } };
  return { title: `${t.home.titleLead} ${t.home.titleAccent}`, sub: t.site.tagline, art: { kind: 'logo' } };
}

// ---------- rendering ----------
const root = process.cwd();
const font = (pkg: string, file: string) => readFileSync(join(root, 'node_modules/@fontsource', pkg, 'files', file));
let assets: Promise<{ bg: Buffer; mark: string; markBig: string; fonts: Parameters<typeof satori>[1]['fonts'] }> | undefined;

function load() {
  assets ??= (async () => {
    // Same dimming as the home hero (src/styles/global.css → .home-band), a little darker on the left behind the text.
    const shade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${OG_W}" height="${OG_H}">
      <defs><linearGradient id="l" x2="1"><stop offset="0" stop-color="#0a0922" stop-opacity=".82"/><stop offset=".55" stop-color="#0a0922" stop-opacity=".45"/><stop offset="1" stop-color="#0a0922" stop-opacity=".3"/></linearGradient></defs>
      <rect width="100%" height="100%" fill="url(#l)"/></svg>`);
    const bg = await sharp(join(root, 'public/img/hero-sky.webp')).resize(OG_W, OG_H, { fit: 'cover', position: 'bottom' })
      .composite([{ input: shade }]).toBuffer();
    const png = async (w: number) => 'data:image/png;base64,' + (await sharp(join(root, 'public/img/umay-mark-480.webp')).resize({ width: w }).png().toBuffer()).toString('base64');
    return {
      bg, mark: await png(140), markBig: await png(480),
      fonts: [
        { name: 'Cormorant', data: font('cormorant-garamond', 'cormorant-garamond-latin-600-normal.woff'), weight: 600, style: 'normal' },
        { name: 'CormorantExt', data: font('cormorant-garamond', 'cormorant-garamond-latin-ext-600-normal.woff'), weight: 600, style: 'normal' },
        { name: 'Inter', data: font('inter', 'inter-latin-500-normal.woff'), weight: 500, style: 'normal' },
        { name: 'InterExt', data: font('inter', 'inter-latin-ext-500-normal.woff'), weight: 500, style: 'normal' },
        { name: 'CormorantCyr', data: font('cormorant-garamond', 'cormorant-garamond-cyrillic-600-normal.woff'), weight: 600, style: 'normal' },
        { name: 'InterCyr', data: font('inter', 'inter-cyrillic-500-normal.woff'), weight: 500, style: 'normal' },
      ],
    };
  })();
  return assets;
}

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, props: Record<string, unknown>, ...children: (Node | string)[]): Node =>
  ({ type, props: { ...props, children: children.length === 1 ? children[0] : children } });

function artNode(art: Art, markBig: string): Node {
  const box = { position: 'absolute', right: 70, top: 105, width: 420, height: 420, display: 'flex', alignItems: 'center', justifyContent: 'center' };
  const halo = (c: string) => `radial-gradient(circle, ${c}55 0%, ${c}18 45%, transparent 70%)`;
  if (art.kind === 'logo') return h('div', { style: box }, h('img', { src: markBig, width: 400, height: 390 }));
  if (art.kind === 'icon') {
    return h('div', { style: { ...box, backgroundImage: halo('#d9c08e') } },
      h('svg', { width: 260, height: 260, viewBox: '0 0 24 24', fill: 'none', stroke: '#e6cf9a', strokeWidth: 0.9, strokeLinecap: 'round', strokeLinejoin: 'round' }, ...svgChildren(art.svg)));
  }
  const n = art.items.length, size = n === 1 ? 300 : 210;
  return h('div', { style: { ...box, flexDirection: n === 1 ? 'row' : 'column', gap: 6 } },
    ...art.items.map((g) => h('div', { style: { display: 'flex', width: size, height: size, alignItems: 'center', justifyContent: 'center', borderRadius: size, backgroundImage: halo(g.color) } },
      h('svg', { width: size * 0.78, height: size * 0.78, viewBox: '0 0 24 24', fill: 'none', stroke: g.color, strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: g.d })))));
}

/** The tool icons are stored as SVG markup; satori needs element objects. */
function svgChildren(markup: string): Node[] {
  return [...markup.matchAll(/<(\w+)([^>]*)\/>/g)].map(([, tag, attrs]) =>
    h(tag, Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k.replace(/-(\w)/g, (_, c) => c.toUpperCase()), v]))));
}

export async function renderOg(card: OgCard): Promise<Buffer> {
  const { bg, mark, markBig, fonts } = await load();
  const long = card.title.length > 26;
  const tree = h('div', { style: { width: OG_W, height: OG_H, display: 'flex', position: 'relative', color: '#f6f1e6' } },
    h('div', { style: { position: 'absolute', left: 72, top: 56, display: 'flex', alignItems: 'center', gap: 18 } },
      h('img', { src: mark, width: 70, height: 68 }),
      h('div', { style: { fontFamily: 'Cormorant, CormorantExt, CormorantCyr', fontSize: 44, letterSpacing: 9, color: '#e2c892' } }, 'UMAY')),
    h('div', { style: { position: 'absolute', left: 72, bottom: 66, width: 640, display: 'flex', flexDirection: 'column' } },
      h('div', { style: { fontFamily: 'Cormorant, CormorantExt, CormorantCyr', fontSize: long ? 68 : 86, lineHeight: 1.02 } }, card.title),
      h('div', { style: { fontFamily: 'Inter, InterExt, InterCyr', fontSize: 28, lineHeight: 1.35, marginTop: 22, color: '#d6cfe6' } }, card.sub)),
    artNode(card.art, markBig));
  const svg = await satori(tree as Parameters<typeof satori>[0], { width: OG_W, height: OG_H, fonts });
  return sharp(bg).composite([{ input: Buffer.from(svg) }]).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}
