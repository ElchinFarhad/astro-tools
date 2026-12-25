/**
 * "Remember my signs" (Big Three page) and "Save your sign" (home and daily pages): sign names only,
 * in localStorage, and only after the visitor asks for it. Never birth dates, times or places.
 */
import { SIGNS, type Sign } from '../lib/zodiac';

const KEY = 'umay_signs';
export interface SavedSigns { sun: Sign; moon?: Sign; rising?: Sign }
const isSign = (x: unknown): x is Sign => typeof x === 'string' && (SIGNS as readonly string[]).includes(x);

export function loadSigns(): SavedSigns | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!v || !isSign(v.sun)) return null;
    return { sun: v.sun, moon: isSign(v.moon) ? v.moon : undefined, rising: isSign(v.rising) ? v.rising : undefined };
  } catch { return null; }
}
export function saveSigns(v: SavedSigns) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } }
/** Saves a Sun sign on its own. The Moon and rising signs saved with the same Sun sign stay; with another one they would no longer belong together. */
export function saveSun(sun: Sign) { if (loadSigns()?.sun !== sun) saveSigns({ sun }); }
export function forgetSigns() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } }
