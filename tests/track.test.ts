import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { track } from '../src/client/track';

afterEach(() => vi.unstubAllGlobals());

describe('action counts', () => {
  it('sends fixed names and clears the share method of an earlier action', () => {
    const dataLayer: object[] = [];
    vi.stubGlobal('window', { dataLayer });
    track('umay_share', 'oracle', 'copy');
    track('umay_card', 'oracle');
    expect(dataLayer[0]).toEqual({ event: 'umay_share', tool: 'oracle', method: 'copy' });
    expect(dataLayer[1]).toHaveProperty('method', undefined);
  });

  it('does nothing when the statistics tag is absent or blocked', () => {
    vi.stubGlobal('window', {});
    expect(() => track('umay_card', 'oracle')).not.toThrow();
  });

  it('is only ever called with fixed names, never with a value from the page', () => {
    const dir = new URL('../src/client/', import.meta.url);
    const calls = readdirSync(dir).filter((f) => f !== 'track.ts')
      .flatMap((f) => readFileSync(new URL(f, dir), 'utf8').match(/\btrack\([^)]*\)/g) ?? []);
    expect(calls.length).toBeGreaterThan(8);
    for (const c of calls) expect(c).toMatch(/^track\('umay_share', o\.from, method\)$|^track\('umay_\w+', '\w+'\)$/);
  });
});
