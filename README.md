# UMAY

*Discover Your Cosmic Story.* Multilingual (en / it / tr / az) astrology calculators and sign pages, named after Umay, the mother goddess of old Turkic belief. Static Astro site on Cloudflare Workers static assets, all calculations client-side, no backend.

> Phase 2 of 4: Phase 1 tools, the redesign (zodiac-wheel home page, 12 sign pages per language, Azerbaijani), the daily sky page, the compatibility tool and written guides for all 78 sign pairs in every language, plus the UMAY rebrand. Full launch checklist, ads and the city dataset are documented in Phase 4.

## Local development

```bash
npm install
npm run dev          # Astro dev server, http://localhost:4321/en/
npm test             # unit tests (Vitest)
npm run build        # i18n check + static build into dist/
npm run preview      # serves dist/ through the real Worker (wrangler dev) on :8788
npm run smoke        # browser smoke test against the preview (needs Playwright + Chromium)
npm run typecheck
```

## Deploy

```bash
npx wrangler login   # once
npm run deploy       # build + wrangler deploy
```

Only `/` runs the Worker (`worker/index.ts`, Accept-Language → 302 to `/it/`, `/tr/`, `/az/` or `/en/`). Every other path is a static asset (`run_worker_first: ["/"]` in `wrangler.jsonc`), which is free and unmetered.

**Indexing is off until you set `domain`** in `src/config/site.ts`: while it is empty, every page has `noindex` so preview URLs never end up in Google.

## Project layout

| Path | What |
|---|---|
| `src/config/site.ts` | Brand name, domain, legal placeholders (TODO before launch), analytics token |
| `src/i18n/` | `en.json` / `it.json` / `tr.json` / `az.json` UI strings, `routes.ts` (localized slugs), `locales.ts` |
| `src/content/<lang>/` | Long-form pages (about, contact, privacy, cookies, disclaimer), Markdown with `{{placeholders}}`; `signs.json` holds the text of the 12 sign pages, `pairs.json` the written pair guides |
| `src/components/` | `Dial.astro` (the home-page zodiac wheel, pure SVG), `Glyph.astro` (sign symbols as SVG paths: Android renders the Unicode symbols as emoji) |
| `public/fonts/` | Cormorant Garamond (SIL OFL), subset to Latin + Turkish/Azerbaijani letters by `scripts/subset-font.sh`, display headings only; body text uses the system font |
| `src/components/Logo.astro`, `public/favicon.svg` | The UMAY mark: a cradle moon holding an eight-pointed star |
| `public/stars.svg`, `public/constellation.svg` | Star-field tile and Big Dipper ornament for the night bands |
| Brand colours | `--navy` #0F1433, `--purple` #6A4FC0, `--gold` #D9C08E, `--ivory` #F8F4EA at the top of `src/styles/global.css`; element colours (fire, earth, air, water) carry meaning and stay separate |
| `src/lib/` | Pure calculation code (no DOM): sun sign, Chinese zodiac, time zones. Fully unit-tested. |
| `src/client/` | Small browser scripts for the tool pages |
| `src/views/`, `src/layouts/` | Page templates |
| `src/pages/[lang]/[...slug].astro` | Generates every page × language from the route table |
| `src/data/` | Generated astronomical tables (committed), see below |
| `worker/` | The `/` language redirect |
| `tests/` | Vitest suites; reference sources are documented in each file |

## Data tables

`src/data/sun-ingress.json` (every moment the Sun enters a sign, Dec 1899 – Jan 2101), `src/data/cny.json` (Chinese New Year and Lichun dates, 1899–2101) and `src/data/sun-constellations.json` (when the Sun is in each IAU constellation, 2025–2040, for the “real sky” section of sign pages) are generated with [astronomy-engine](https://github.com/cosinekitty/astronomy) and committed. Regenerate with `npm run gen:data`; the tests check them against published references.

`src/data/sky/<year>.json` (2020–2040, ~1.5 KB gzipped each) feeds the daily sky page. Each file holds the sign and direction of the Sun, Moon and planets on 1 January, then every sign change, retrograde/direct station, lunar quarter and eclipse of the year, to the minute. The page loads only the year it needs. Accuracy against published ephemerides: Sun, Moon, Mercury, Venus and Mars within a few minutes (shown with a time); Jupiter to Pluto within ~2 hours (shown as a date only, because a slow planet near a sign boundary makes the exact minute meaningless). To extend past 2040, change the year loop in `scripts/gen-sky-events.ts` and `LATEST_YEAR` in `src/lib/sky-events.ts`.

The daily sky page is not a horoscope: it shows computed positions and the traditional meaning of solar houses and aspects, never predictions.

## Editing the compatibility pair guides

All 78 pairs (same-sign pairs included) have a written guide in every language, so `PAIRS` in `src/i18n/routes.ts` lists them all; each sign page and the compatibility page link to them through `PartnerGrid`.

- Text lives in `src/content/<lang>/pairs.json`, keyed `"<a>-<b>"` in zodiac order (e.g. `"gemini-sagittarius"`, `"aries-aries"`): `intro`, 3 `works`, 3 `friction`, `love`, `together`.
- Each guide is written from the pair's real relationship (aspect, elements, qualities, traditional and modern rulers), so no two pages say the same thing. Keep it that way when editing.
- A test checks that every pair has a guide in every language, and `npm run check:i18n` fails if one is missing.

## Adding a language (e.g. Russian)

1. Add `'ru'` to `LOCALES` in `src/i18n/locales.ts` and to `LOCALE_META`; also to `SUPPORTED` in `worker/index.ts`.
2. Copy `src/i18n/en.json` to `ru.json` and translate it.
3. Add a `ru` slug to every entry in `src/i18n/routes.ts` (including `SIGN_SLUGS`).
4. Add `src/content/ru/*.md`, `signs.json` and `pairs.json` (same files as `en`). If the script isn't Latin, extend the font subset (or let headings fall back to the system font).
5. `npm run build`: the build fails and lists anything missing (keys, placeholders, content files).
