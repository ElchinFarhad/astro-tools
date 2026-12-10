# Notes for Claude

- Project brief, phases and hard rules: see the original spec (no daily horoscopes, no bulk filler, accuracy first).
- The daily sky page is allowed because it only shows computed positions (`src/data/sky/`) and the fixed traditional meanings of houses and aspects. Never add predictive daily/weekly text to it.
- Pair pages: only for pairs with a hand-written guide in `src/content/<lang>/pairs.json`; never generate them in bulk.
- Never edit generated files in `src/data/` by hand; change `scripts/gen-*.ts` and run `npm run gen:data`.
- Every user-facing string lives in `src/i18n/*.json` or `src/content/<lang>/`; `npm run check:i18n` must pass.
- Before committing: `npm test && npm run build && npm run typecheck`.
