# AstroTools

Multilingual (en / it / tr / az) astrology calculators and sign pages. Static Astro site on Cloudflare Workers static assets, all calculations client-side, no backend.

> Phase 1 of 4, plus the redesign (zodiac-wheel home page, 12 sign pages per language, Azerbaijani). Full launch checklist, ads and the city dataset are documented in Phase 4.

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
| `src/content/<lang>/` | Long-form pages (about, contact, privacy, cookies, disclaimer), Markdown with `{{placeholders}}`; `signs.json` holds the text of the 12 sign pages |
| `src/components/` | `Dial.astro` (the home-page zodiac wheel, pure SVG), `Glyph.astro` (sign symbols as SVG paths: Android renders the Unicode symbols as emoji) |
| `public/fonts/` | Unbounded (SIL OFL), subset to Latin + Turkish/Azerbaijani letters by `scripts/subset-font.sh`, display headings only |
| `src/lib/` | Pure calculation code (no DOM): sun sign, Chinese zodiac, time zones. Fully unit-tested. |
| `src/client/` | Small browser scripts for the tool pages |
| `src/views/`, `src/layouts/` | Page templates |
| `src/pages/[lang]/[...slug].astro` | Generates every page × language from the route table |
| `src/data/` | Generated astronomical tables (committed), see below |
| `worker/` | The `/` language redirect |
| `tests/` | Vitest suites; reference sources are documented in each file |

## Data tables

`src/data/sun-ingress.json` (every moment the Sun enters a sign, Dec 1899 – Jan 2101), `src/data/cny.json` (Chinese New Year and Lichun dates, 1899–2101) and `src/data/sun-constellations.json` (when the Sun is in each IAU constellation, 2025–2040, for the “real sky” section of sign pages) are generated with [astronomy-engine](https://github.com/cosinekitty/astronomy) and committed. Regenerate with `npm run gen:data`; the tests check them against published references.

## Adding a language (e.g. Russian)

1. Add `'ru'` to `LOCALES` in `src/i18n/locales.ts` and to `LOCALE_META`; also to `SUPPORTED` in `worker/index.ts`.
2. Copy `src/i18n/en.json` to `ru.json` and translate it.
3. Add a `ru` slug to every entry in `src/i18n/routes.ts` (including `SIGN_SLUGS`).
4. Add `src/content/ru/*.md` and `signs.json` (same files as `en`). If the script isn't Latin, extend the font subset (or let headings fall back to the system font).
5. `npm run build`: the build fails and lists anything missing (keys, placeholders, content files).
