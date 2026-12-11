import { sunLongitude } from '../lib/sky';
import { SIGNS, type Sign } from '../lib/zodiac';
import { trail } from '../lib/wheel';
import { $, readData } from './dom';

interface Data { names: Record<Sign, string> }

const R_TRACK = 98;

let data: Data;

export function initSky() {
  data = readData<Data>('sky-data');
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
  initPeek();
}

/** While a sign is hovered or focused, the centre of the wheel shows its glyph, name, element and dates. */
function initPeek() {
  const dial = document.querySelector<HTMLElement>('.dial');
  if (!dial) return;
  const glyph = document.getElementById('peek-glyph');
  const set = (id: string, v: string) => { $(id).textContent = v; };
  const show = (sector: Element | null) => {
    if (!(sector instanceof SVGAElement)) return;
    const d = sector.dataset;
    glyph?.setAttribute('d', sector.querySelector('.sector-glyph')?.getAttribute('d') ?? '');
    dial.dataset.el = sector.classList.value.match(/el-(\w+)/)?.[1] ?? '';
    set('peek-el', d.el ?? '');
    set('peek-name', data.names[d.sign as Sign]);
    set('peek-dates', d.dates ?? '');
    dial.classList.add('is-peek');
  };
  const hide = () => dial.classList.remove('is-peek');
  for (const s of dial.querySelectorAll('.sector')) {
    s.addEventListener('pointerenter', (e) => { if ((e as PointerEvent).pointerType === 'mouse') show(s); });
    s.addEventListener('pointerleave', hide);
    s.addEventListener('focus', () => show(s));
    s.addEventListener('blur', hide);
  }
}
