import { moonPhase, sunLongitude, type MoonPhase } from '../lib/sky';
import { SIGNS, type Sign } from '../lib/zodiac';
import { trail } from '../lib/wheel';
import { decodeIngress } from '../lib/sun-sign';
import { utcToZoned } from '../lib/tz';
import { $, dayMonthFormatter, readData } from './dom';

interface Data {
  months: string[];
  names: Record<Sign, string>;
  moon: Record<MoonPhase, string>;
  s: { sunNow: string; nextIngress: string; moonNow: string };
}

const R_TRACK = 98;
const fill = (tpl: string, v: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);

export function initSky() {
  const data = readData<Data>('sky-data');
  const now = Date.now();
  const lon = sunLongitude(now);
  const sign = SIGNS[Math.floor(lon / 30)];
  const deg = Math.floor(lon % 30);

  // Dial: highlight current sign, fill centre readout, animate the Sun from 0° Aries.
  document.querySelector(`.sector[data-sign="${sign}"]`)?.classList.add('is-now');
  $('dial-deg').textContent = `${deg}°`;
  $('dial-sign').textContent = data.names[sign];
  const sun = document.getElementById('dial-sun') as unknown as SVGGElement;
  const trailEl = document.getElementById('dial-trail') as unknown as SVGPathElement;
  const place = (l: number) => {
    sun.setAttribute('transform', `rotate(${(-l).toFixed(2)})`);
    trailEl.setAttribute('d', trail(R_TRACK, l));
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) place(lon);
  else {
    const t0 = performance.now(), dur = 1600;
    const ease = (x: number) => 1 - Math.pow(1 - x, 3);
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      place(lon * ease(p));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  document.querySelector('.dial')?.classList.add('is-live');

  // Sky panel.
  $('sky-sun').textContent = fill(data.s.sunNow, { deg: String(deg), sign: data.names[sign] });
  const m = moonPhase(now);
  $('sky-moon').textContent = fill(data.s.moonNow, {
    phase: data.moon[m.phase], pct: String(Math.round(m.illumination * 100)),
  });
  import('../data/sun-ingress.json').then(({ default: json }) => {
    const table = decodeIngress(json);
    let i = 0;
    while (i < table.times.length && table.times[i] <= now) i++;
    if (i >= table.times.length) return;
    const at = table.times[i];
    const next = SIGNS[(table.firstSign + i) % 12];
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const z = utcToZoned(at, tz);
    const date = dayMonthFormatter(data.months)(z.mo, z.d);
    const time = `${String(z.h).padStart(2, '0')}:${String(z.mi).padStart(2, '0')}`;
    $('sky-next').textContent = fill(data.s.nextIngress, { sign: data.names[next], date, time });
  });
}
