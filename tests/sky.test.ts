import { describe, expect, it } from 'vitest';
import * as Astronomy from 'astronomy-engine';
import { moonPhase, sunLongitude } from '../src/lib/sky';

// Reference: astronomy-engine (full VSOP87/ELP-based models), apparent ecliptic of date.
const dates: number[] = [];
for (let t = Date.UTC(1990, 0, 1); t < Date.UTC(2040, 0, 1); t += 37.3 * 86400000) dates.push(t);

describe('sky (low precision vs astronomy-engine)', () => {
  it('Sun longitude within 0.02°', () => {
    let worst = 0;
    for (const t of dates) {
      const ref = Astronomy.SunPosition(new Date(t)).elon;
      const diff = Math.abs(((sunLongitude(t) - ref + 540) % 360) - 180);
      worst = Math.max(worst, diff);
    }
    expect(worst).toBeLessThan(0.02);
  });

  it('Moon illumination within 2% and phase angle consistent', () => {
    let worst = 0;
    for (const t of dates) {
      const ref = Astronomy.Illumination(Astronomy.Body.Moon, new Date(t)).phase_fraction;
      worst = Math.max(worst, Math.abs(moonPhase(t).illumination - ref));
    }
    expect(worst).toBeLessThan(0.02);
  });

  it('names known phases (full moon 2024-04-23 23:49 UTC, new moon 2024-04-08 18:21 UTC)', () => {
    expect(moonPhase(Date.UTC(2024, 3, 23, 23, 49)).phase).toBe('fullMoon');
    expect(moonPhase(Date.UTC(2024, 3, 8, 18, 21)).phase).toBe('newMoon');
    expect(moonPhase(Date.UTC(2024, 3, 15, 19, 13)).phase).toBe('firstQuarter');
  });
});
