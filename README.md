# AstroTools

Multilingual (en / it / tr) astrology calculators. Static Astro site on Cloudflare Workers static assets, all calculations client-side, no backend.

> Phase 1 of 4. Full launch checklist, ads and the city dataset are documented in Phase 4.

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

Only `/` runs the Worker (`worker/index.ts`, Accept-Language → 302 to `/it/`, `/tr/` or `/en/`). Every other path is a static asset (`run_worker_first: ["/"]` in `wrangler.jsonc`), which is free and unmetered.

**Indexing is off until you set `domain`** in `src/config/site.ts`: while it is empty, every page has `noindex` so preview URLs never end up in Google.

## Project layout

| Path | What |
|---|---|
| `src/config/site.ts` | Brand name, domain, legal placeholders (TODO before launch), analytics token |
| `src/i18n/` | `en.json` / `it.json` / `tr.json` UI strings, `routes.ts` (localized slugs), `locales.ts` |
| `src/content/<lang>/` | Long-form pages (about, contact, privacy, cookies, disclaimer), Markdown with `{{placeholders}}` |
| `src/lib/` | Pure calculation code (no DOM): sun sign, Chinese zodiac, time zones. Fully unit-tested. |
| `src/client/` | Small browser scripts for the tool pages |
| `src/views/`, `src/layouts/` | Page templates |
| `src/pages/[lang]/[...slug].astro` | Generates every page × language from the route table |
| `src/data/` | Generated astronomical tables (committed), see below |
| `worker/` | The `/` language redirect |
| `tests/` | Vitest suites; reference sources are documented in each file |

## Data tables

`src/data/sun-ingress.json` (every moment the Sun enters a sign, Dec 1899 – Jan 2101) and `src/data/cny.json` (Chinese New Year and Lichun dates, 1899–2101) are generated with [astronomy-engine](https://github.com/cosinekitty/astronomy) and committed. Regenerate with `npm run gen:data`; the tests check them against published references.

## Adding a language (e.g. Azerbaijani)

1. Add `'az'` to `LOCALES` in `src/i18n/locales.ts` and to `LOCALE_META`; also to `SUPPORTED` in `worker/index.ts`.
2. Copy `src/i18n/en.json` to `az.json` and translate it.
3. Add an `az` slug to every entry in `src/i18n/routes.ts`.
4. Add `src/content/az/*.md` (same files as `en`).
5. `npm run build`: the build fails and lists anything missing (keys, placeholders, content files).
