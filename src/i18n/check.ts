/**
 * Translation completeness check, shared by scripts/check-i18n.ts (runs before
 * every build) and tests/i18n.test.ts. Plain TS with explicit .ts imports so
 * Node can run it directly.
 */
import { readFileSync, existsSync } from 'node:fs';

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

const placeholders = (s: string) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join(',');

function compare(ref: Json, other: Json, path: string, errors: string[]) {
  if (typeof ref === 'string') {
    if (typeof other !== 'string') return void errors.push(`${path}: expected string`);
    if (!other.trim()) errors.push(`${path}: empty`);
    else if (placeholders(ref) !== placeholders(other))
      errors.push(`${path}: placeholders {${placeholders(ref)}} vs {${placeholders(other)}}`);
    return;
  }
  if (Array.isArray(ref)) {
    if (!Array.isArray(other)) return void errors.push(`${path}: expected array`);
    if (ref.length !== other.length) errors.push(`${path}: ${other.length} items, expected ${ref.length}`);
    ref.forEach((r, i) => other[i] !== undefined && compare(r, other[i], `${path}[${i}]`, errors));
    return;
  }
  if (ref && typeof ref === 'object') {
    if (!other || typeof other !== 'object' || Array.isArray(other)) return void errors.push(`${path}: expected object`);
    for (const k of Object.keys(ref)) {
      if (!(k in other)) errors.push(`${path}.${k}: missing`);
      else compare(ref[k], (other as Record<string, Json>)[k], `${path}.${k}`, errors);
    }
    for (const k of Object.keys(other)) if (!(k in ref)) errors.push(`${path}.${k}: not in en.json (typo or stale key?)`);
  }
}

/** Long-form content files every locale must provide (src/content/<locale>/<name>.md). */
export const CONTENT_FILES = ['about', 'contact', 'privacy', 'cookies', 'disclaimer'];

/** Structured content every locale must provide with the same keys as English. */
export const JSON_CONTENT_FILES = ['signs.json', 'pairs.json', 'pairs-more.json', 'horoscope.json', 'oracle.json', 'bigthree.json'];

export function checkI18n(root: URL, locales: readonly string[], ref = 'en'): string[] {
  const load = (l: string) => JSON.parse(readFileSync(new URL(`src/i18n/${l}.json`, root), 'utf8')) as Json;
  const errors: string[] = [];
  const base = load(ref);
  for (const l of locales) {
    if (!existsSync(new URL(`src/i18n/${l}.json`, root))) { errors.push(`${l}.json: missing file`); continue; }
    if (l !== ref) compare(base, load(l), l, errors);
    for (const f of JSON_CONTENT_FILES) {
      const refJson = JSON.parse(readFileSync(new URL(`src/content/${ref}/${f}`, root), 'utf8')) as Json;
      const p = new URL(`src/content/${l}/${f}`, root);
      if (!existsSync(p)) errors.push(`src/content/${l}/${f}: missing`);
      else if (l !== ref) compare(refJson, JSON.parse(readFileSync(p, 'utf8')) as Json, `${l}/${f}`, errors);
    }
    for (const f of CONTENT_FILES) {
      const p = new URL(`src/content/${l}/${f}.md`, root);
      if (!existsSync(p)) errors.push(`src/content/${l}/${f}.md: missing`);
      else if (!readFileSync(p, 'utf8').trim()) errors.push(`src/content/${l}/${f}.md: empty`);
    }
  }
  return errors;
}
