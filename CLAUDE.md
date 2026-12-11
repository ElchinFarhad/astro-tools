# Notes for Claude

- Project brief, phases and hard rules: see the original spec (no bulk filler, accuracy first; the owner later asked for the rule-based daily horoscope below).
- The daily page has two separate parts. "Today's sky" shows only computed values from `src/data/sky/` (never interpretation). "Your daily horoscope" is rule-based: `src/lib/horoscope.ts` picks fixed passages from `src/content/<lang>/horoscope.json` (plus the per-sign lines in `src/i18n/*.json` `today.*`) by the computed positions. Never add free-written, generated or per-date predictive text; never claim certainty, use fear, or give medical/legal/financial advice. Method and limits: `docs/localization.md` (internal only: never explain on the site how passages are chosen). Readings only for today and past days in the visitor's local calendar; never for future dates.
- Terminology: follow the glossary in `docs/localization.md` / `src/i18n/glossary.ts`; `tests/localization.test.ts` rejects avoided terms and strings left identical to English.
- Pair pages: all 78 pairs have a hand-written guide in `src/content/<lang>/pairs.json`; edit them individually, never regenerate them in bulk or from a template.
- Never edit generated files in `src/data/` or `public/cities/` by hand; change `scripts/gen-*.ts` and run `npm run gen:data` (or `npm run gen:cities` for the place data).
- Every user-facing string lives in `src/i18n/*.json` or `src/content/<lang>/`; `npm run check:i18n` must pass.
- Before committing: `npm test && npm run build && npm run typecheck`.
