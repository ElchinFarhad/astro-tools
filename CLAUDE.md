# Notes for Claude

- Project brief, phases and hard rules: see the original spec (no daily horoscopes, no bulk filler, accuracy first).
- The daily sky page is allowed because it only shows computed positions (`src/data/sky/`) and the fixed traditional meanings of houses and aspects. Never add predictive daily/weekly text to it.
- Pair pages: all 78 pairs have a hand-written guide in `src/content/<lang>/pairs.json`; edit them individually, never regenerate them in bulk or from a template.
- Never edit generated files in `src/data/` or `public/cities/` by hand; change `scripts/gen-*.ts` and run `npm run gen:data` (or `npm run gen:cities` for the place data).
- Every user-facing string lives in `src/i18n/*.json` or `src/content/<lang>/`; `npm run check:i18n` must pass.
- Before committing: `npm test && npm run build && npm run typecheck`.
