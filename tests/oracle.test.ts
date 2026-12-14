import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CARDS, CARD_ART, THEMES } from '../src/lib/oracle';
import { SIGNS } from '../src/lib/zodiac';

const read = (p: string) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const LOCALES = ['en', 'it', 'tr', 'az', 'ru'];

describe('UMAY Oracle and Big Three content', () => {
  it('has art for every card', () => {
    expect(CARDS).toHaveLength(12);
    for (const c of CARDS) expect(CARD_ART[c]).toBeTruthy();
  });
  for (const l of LOCALES) {
    it(`${l}: every card has a name, idea, a message per theme, a question and a step`, () => {
      const deck = read(`src/content/${l}/oracle.json`);
      expect(Object.keys(deck).sort()).toEqual([...CARDS].sort());
      for (const c of CARDS) for (const k of ['name', 'idea', ...THEMES, 'prompt', 'action']) expect(deck[c][k]?.trim(), `${c}.${k}`).toBeTruthy();
      const names = CARDS.map((c) => deck[c].name);
      expect(new Set(names).size).toBe(12);
    });
    it(`${l}: a Big Three passage for every sign and role`, () => {
      const b = read(`src/content/${l}/bigthree.json`);
      for (const role of ['sun', 'moon', 'rising']) for (const s of SIGNS) expect(b[role][s]?.trim(), `${role}.${s}`).toBeTruthy();
    });
  }
});
