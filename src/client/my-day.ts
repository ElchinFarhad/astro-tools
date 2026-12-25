/**
 * The home page for a returning visitor: today's reading for the sign saved on this device takes the
 * headline's place. An inline script in Home.astro switches the layout before the first paint
 * (.has-sign); this module fills it in and handles saving, changing and forgetting the sign.
 */
import { moonStageAt, pickHoroscope, shortReading, type HoroscopeText } from '../lib/horoscope';
import { EARLIEST_YEAR, LATEST_YEAR, stateAt } from '../lib/sky-events';
import { moonPhase } from '../lib/sky';
import type { Sign } from '../lib/zodiac';
import { $, esc } from './dom';
import { forgetSigns, loadSigns, saveSun } from './saved';
import { loadTimeline } from './sky-years';
import { track } from './track';

/** Served by src/pages/[lang]/my-day.json.ts. */
export interface MyDayText {
  months: string[];
  weekdays: string[];
  horoscope: Pick<HoroscopeText, 'overall' | 'moonStage' | 'reflection'>;
}

export function initMyDay() {
  const grid = document.querySelector<HTMLElement>('.home-grid')!;
  const panel = $('my-day');
  const picker = $('my-sign');
  const home = picker.parentElement!; // the picker's own place on the page, for first-time visitors
  const heading = $('my-day-h');
  const change = $<HTMLButtonElement>('my-day-change');
  const buttons = [...picker.querySelectorAll<HTMLButtonElement>('button[data-sign]')];
  const { url = '', forSign = '', dayHeading = '' } = panel.dataset;
  let text: Promise<MyDayText> | null = null;
  const loadText = () => {
    text ??= fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<MyDayText>; });
    text.catch(() => { text = null; });
    return text;
  };
  let shown: Sign | null = null;
  let shownDay = '';

  async function show(sign: Sign) {
    const now = new Date();
    const btn = buttons.find((b) => b.dataset.sign === sign)!;
    shown = sign;
    shownDay = now.toDateString();
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    grid.classList.add('has-sign');
    panel.hidden = false;
    heading.innerHTML = `${btn.querySelector('svg')!.outerHTML}<span>${esc(forSign.replace('{sign}', btn.textContent!.trim()))}</span>`;
    $<HTMLAnchorElement>('my-day-more').href = btn.dataset.daily!;
    const y = now.getFullYear();
    try {
      if (y < EARLIEST_YEAR || y > LATEST_YEAR) throw new RangeError(String(y));
      const [t, tl] = await Promise.all([loadText(), loadTimeline(y)]);
      if (shown !== sign) return; // changed meanwhile
      const at = now.getTime();
      const r = shortReading(pickHoroscope(sign, stateAt(tl, at), moonPhase(at).phase, now.getDay(), moonStageAt(tl, at)), t.horoscope);
      $('my-day-date').textContent = dayHeading
        .replace('{weekday}', t.weekdays[(now.getDay() + 6) % 7]).replace('{date}', `${now.getDate()} ${t.months[now.getMonth()]}`);
      $('my-day-text').innerHTML = r.overall.map((p) => `<p>${esc(p)}</p>`).join('');
      $('my-day-thought').textContent = r.reflection;
      panel.classList.add('is-ready');
    } catch (err) {
      // Offline or an unexpected date: the heading and the link to the full page still work.
      console.warn(err);
      panel.classList.remove('is-ready');
      $('my-day-date').innerHTML = '&nbsp;';
      $('my-day-text').innerHTML = '';
    }
  }

  function closePicker() {
    change.setAttribute('aria-expanded', 'false');
    picker.hidden = true;
  }

  buttons.forEach((b) => b.addEventListener('click', () => {
    const sign = b.dataset.sign as Sign;
    if (loadSigns()?.sun !== sign) { saveSun(sign); track('umay_sign_saved', 'home'); }
    closePicker();
    void show(sign);
    heading.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }));

  change.addEventListener('click', () => {
    if (change.getAttribute('aria-expanded') === 'true') { closePicker(); return; }
    panel.append(picker);
    picker.hidden = false;
    change.setAttribute('aria-expanded', 'true');
    (buttons.find((b) => b.dataset.sign === shown) ?? buttons[0]).focus();
  });

  /** Back to the page a first-time visitor sees. */
  function reset() {
    shown = null;
    closePicker();
    buttons.forEach((b) => b.setAttribute('aria-pressed', 'false'));
    home.prepend(picker);
    picker.hidden = false;
    panel.hidden = true;
    panel.classList.remove('is-ready');
    grid.classList.remove('has-sign');
  }

  $('my-day-forget').addEventListener('click', () => {
    forgetSigns();
    reset();
    const h1 = grid.querySelector<HTMLElement>('h1')!;
    h1.tabIndex = -1;
    h1.focus({ preventScroll: true });
  });

  const saved = loadSigns();
  if (saved) void show(saved.sun); else reset();
  // A tab left open overnight, or a page restored by the back button: move on to the new day or sign.
  const refresh = () => {
    const s = loadSigns();
    if (!s && shown) reset();
    else if (s && (s.sun !== shown || new Date().toDateString() !== shownDay)) { closePicker(); void show(s.sun); }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) refresh(); });
}
