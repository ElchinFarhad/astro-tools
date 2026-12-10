import { checkI18n } from '../src/i18n/check.ts';
import { readFileSync } from 'node:fs';

// Read the locale list from locales.ts without importing Astro-side modules.
const src = readFileSync(new URL('../src/i18n/locales.ts', import.meta.url), 'utf8');
const locales = JSON.parse(src.match(/LOCALES = (\[[^\]]+\])/)![1].replace(/'/g, '"')) as string[];

const errors = checkI18n(new URL('../', import.meta.url), locales);
if (errors.length) {
  console.error(`✗ i18n check failed (${errors.length}):\n  ` + errors.join('\n  '));
  process.exit(1);
}
console.log(`✓ i18n complete for: ${locales.join(', ')}`);
