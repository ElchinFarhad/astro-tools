import {
  BODIES, EARLIEST_YEAR, FAST_BODIES, LATEST_YEAR, nextEvent, eventsBetween, signAspect, solarHouse, stateAt, timeline,
  type Body, type SkyEvent, type Timeline, type YearJSON,
} from '../lib/sky-events';
import { moonPhase, type MoonPhase } from '../lib/sky';
import { SIGNS, type Planet, type Sign } from '../lib/zodiac';
import { $, esc, readData, showError } from './dom';

interface SignInfo { name: string; glyph: string; el: string; path: string; slug: string; ruler: Planet }
interface Data {
  months: string[];
  weekdays: string[];
  s: Record<string, string>;
  houses: string[];
  themes: string[];
  ev: Record<string, string>;
  eclipseKinds: Record<string, string>;
  aspects: Record<string, string>;
  aspectNotes: Record<string, string>;
  moon: Record<MoonPhase, string>;
  planets: Record<Planet, string>;
  signs: Record<Sign, SignInfo>;
  moonTones: Record<Sign, string>;
  phaseNotes: Record<MoonPhase, string>;
  planetRoles: Record<Exclude<Body, 'moon'>, string>;
  retroNotes: Record<Exclude<Body, 'sun' | 'moon'>, string>;
}

const DAY = 86400000;
// One lazily loaded chunk per year (~1.5 KB gzipped each).
const loaders = import.meta.glob<YearJSON>('../data/sky/*.json', { import: 'default' });
const yearCache = new Map<number, Promise<YearJSON>>();
const loadYear = (y: number) => {
  if (!yearCache.has(y)) yearCache.set(y, loaders[`../data/sky/${y}.json`]());
  return yearCache.get(y)!;
};
/** The selected year plus the next one, so "next change" works in late December. */
async function loadTimeline(y: number): Promise<Timeline> {
  const ys = [y, y + 1].filter((v) => v >= EARLIEST_YEAR && v <= LATEST_YEAR);
  return timeline(await Promise.all(ys.map(loadYear)));
}

const fill = (tpl: string, v: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
/** Like fill, but values are escaped and emphasised; the template comes from our own dictionary. */
const fillHtml = (tpl: string, v: Record<string, string>) =>
  esc(tpl).replace(/\{(\w+)\}/g, (m, k) => (k in v ? `<strong>${v[k]}</strong>` : m));
const pad = (n: number) => String(n).padStart(2, '0');

/** Moon phase drawing: lit part for a given elongation (0 new, 180 full), as seen from the northern hemisphere. */
function moonSvg(elongation: number, illumination: number) {
  const r = 20;
  const waxing = elongation < 180;
  const rx = Math.abs(1 - 2 * illumination) * r;
  const gibbous = illumination > 0.5;
  const lit = `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx.toFixed(2)} ${r} 0 0 ${gibbous ? 1 : 0} 0 ${-r}Z`;
  return `<svg class="moon-svg" viewBox="-24 -24 48 48" aria-hidden="true"><circle r="${r}" class="moon-dark"/>`
    + `<path d="${lit}" class="moon-lit" transform="${waxing ? '' : 'scale(-1 1)'}"/></svg>`;
}

export function initToday() {
  const data = readData<Data>('td-data');
  const s = data.s;
  const dateEl = $<HTMLInputElement>('td-date');
  const errEl = $('td-error');
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const bySlug = new Map(SIGNS.map((sg) => [data.signs[sg].slug, sg] as const));
  let sign: Sign | null = bySlug.get(decodeURIComponent(location.hash.slice(1))) ?? null;
  let day = new Date();
  day.setHours(0, 0, 0, 0);

  const glyph = (sg: Sign) =>
    `<svg class="glyph-${data.signs[sg].el}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${data.signs[sg].glyph}"/></svg>`;
  const signLink = (sg: Sign) => `<a href="${data.signs[sg].path}">${glyph(sg)}${esc(data.signs[sg].name)}</a>`;
  const signName = (sg: Sign) => esc(data.signs[sg].name);
  const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ${esc(s.and)} ${xs[xs.length - 1]}` : xs[0]);

  /** "15 December" (+ year if not the selected one) (+ time for the fast bodies). */
  const when = (t: number, withTime: boolean) => {
    const d = new Date(t);
    let date = `${d.getDate()} ${data.months[d.getMonth()]}`;
    if (d.getFullYear() !== day.getFullYear()) date += ` ${d.getFullYear()}`;
    return withTime ? fill(s.dateTime, { date, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` }) : date;
  };
  const timeOf = (t: number) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const precise = (e: SkyEvent) => e.type !== 'ingress' && e.type !== 'station' ? true : FAST_BODIES.includes(e.body);

  const eventText = (tl: Timeline, e: SkyEvent) => {
    switch (e.type) {
      case 'ingress': return fill(data.ev.ingress, { body: data.planets[e.body], sign: data.signs[e.sign].name });
      case 'station': return fill(e.retro ? data.ev.retro : data.ev.direct, {
        body: data.planets[e.body], sign: data.signs[stateAt(tl, e.t)[e.body].sign].name,
      });
      case 'phase': return fill(data.ev[`phase${e.quarter}`], { sign: data.signs[e.sign].name });
      case 'eclipse': return fill(data.ev.eclipse, { kind: data.eclipseKinds[e.kind], sign: data.signs[e.sign].name });
    }
  };

  function renderForSign(tl: Timeline, at: number) {
    const box = $('td-for');
    const pf = $('td-pf');
    if (!sign) { box.innerHTML = `<p class="muted">${esc(s.chooseSign)}</p>`; pf.hidden = true; return; }
    const st = stateAt(tl, at);
    const me = sign;
    const moonSign = st.moon.sign;
    const house = solarHouse(me, moonSign);
    const lines: string[] = [
      `<strong>${esc(fill(s.moodLead, { moonSign: data.signs[moonSign].name }))}</strong> ${esc(data.moonTones[moonSign])}`,
    ];
    if (house === 1) {
      const out = nextEvent(tl, at, (e) => e.type === 'ingress' && e.body === 'moon');
      if (out) lines.push(fillHtml(s.moonInYourSign, { when: esc(when(out.t, true)) }));
    } else {
      lines.push(fillHtml(s.moonHouse, { moonSign: signName(moonSign), house: esc(data.houses[house - 1]), theme: esc(data.themes[house - 1]) }));
      const back = nextEvent(tl, at, (e) => e.type === 'ingress' && e.body === 'moon' && e.sign === me);
      if (back) lines.push(fillHtml(s.moonNextYourSign, { when: esc(when(back.t, true)) }));
      const a = signAspect(moonSign, me);
      lines.push(fillHtml(s.aspectLine, { moonSign: signName(moonSign), sign: signName(me), aspect: esc(data.aspects[a]), note: esc(data.aspectNotes[a]) }));
    }
    const inSign = (sg: Sign) => BODIES.filter((b) => b !== 'moon' && st[b].sign === sg).map((b) => esc(data.planets[b]));
    const here = inSign(me);
    if (here.length) lines.push(fillHtml(s.planetsHere, { list: list(here) }));
    const opp = SIGNS[(SIGNS.indexOf(me) + 6) % 12];
    const there = inSign(opp);
    if (there.length) lines.push(fillHtml(s.planetsOpposite, { sign: signName(opp), list: list(there) }));
    const ruler = data.signs[me].ruler as Body;
    if (ruler !== 'moon') {
      const rs = st[ruler].sign;
      lines.push(fillHtml(s.rulerLine, { ruler: esc(data.planets[ruler]), rulerSign: signName(rs), house: esc(data.houses[solarHouse(me, rs) - 1]) }));
      if (st[ruler].retro) {
        const d = nextEvent(tl, at, (e) => e.type === 'station' && e.body === ruler);
        if (d) lines.push(fillHtml(s.rulerRetro, { ruler: esc(data.planets[ruler]), when: esc(when(d.t, FAST_BODIES.includes(ruler))) }));
      }
    }
    // Where the bodies up to Saturn gather: the solar house holding most of them, if two or more share one.
    const byHouse = new Map<number, Body[]>();
    for (const b of BODIES.slice(0, 7)) {
      const h = solarHouse(me, st[b].sign);
      byHouse.set(h, [...(byHouse.get(h) ?? []), b]);
    }
    const [busy, crowd] = [...byHouse].sort((a, b) => b[1].length - a[1].length || a[0] - b[0])[0];
    if (crowd.length > 1) {
      lines.push(fillHtml(s.emphasis, {
        house: esc(data.houses[busy - 1]), list: list(crowd.map((b) => esc(data.planets[b]))), theme: esc(data.themes[busy - 1]),
      }));
    }

    const rows = BODIES.filter((b): b is Exclude<Body, 'moon'> => b !== 'moon').map((b) => {
      const ps = st[b].sign;
      const h = solarHouse(me, ps);
      const retro = b !== 'sun' && st[b].retro
        ? `<p class="pf-retro">${esc(fill(s.retroNote, { note: data.retroNotes[b] }))}</p>`
        : '';
      return `<li class="pf-item${b === data.signs[me].ruler ? ' is-ruler' : ''}">
        <p class="pf-head"><strong>${esc(data.planets[b])}</strong>${signLink(ps)}</p>
        <p class="pf-role">${esc(data.planetRoles[b])}</p>
        <p class="pf-house"><strong>${esc(data.houses[h - 1])}:</strong> ${esc(data.themes[h - 1])}</p>${retro}</li>`;
    });

    box.innerHTML = `<h2>${glyph(me)}${esc(fill(s.forSign, { sign: data.signs[me].name }))}</h2>`
      + lines.map((l) => `<p>${l}</p>`).join('');
    $('td-pf-list').innerHTML = rows.join('');
    pf.hidden = false;
  }

  function renderMoon(tl: Timeline, at: number) {
    const st = stateAt(tl, at);
    const m = moonPhase(at);
    const out = nextEvent(tl, at, (e) => e.type === 'ingress' && e.body === 'moon');
    const full = nextEvent(tl, at, (e) => e.type === 'phase' && e.quarter === 2);
    const nw = nextEvent(tl, at, (e) => e.type === 'phase' && e.quarter === 0);
    const phases = [nw && { e: nw, tpl: s.nextNew }, full && { e: full, tpl: s.nextFull }]
      .filter(Boolean).sort((a, b) => a!.e.t - b!.e.t) as { e: SkyEvent & { sign: Sign }; tpl: string }[];
    $('td-moon').innerHTML = `
      <div class="moon-head">${moonSvg(m.elongation, m.illumination)}
        <div><p class="moon-sign">${signLink(st.moon.sign)}</p>
        <p class="muted">${esc(fill(s.lit, { phase: data.moon[m.phase], pct: String(Math.round(m.illumination * 100)) }))}</p></div>
      </div>
      <p class="phase-note">${esc(data.phaseNotes[m.phase])}</p>
      ${out && out.type === 'ingress' ? `<p>${fillHtml(s.entersOn, { sign: signName(out.sign), when: esc(when(out.t, true)) })}</p>` : ''}
      ${phases.map((p) => `<p>${fillHtml(p.tpl, { sign: signName(p.e.sign), when: esc(when(p.e.t, true)) })}</p>`).join('')}`;
  }

  function renderPlanets(tl: Timeline, at: number) {
    const st = stateAt(tl, at);
    for (const b of BODIES) {
      const row = document.querySelector<HTMLTableRowElement>(`#td-planets tr[data-body="${b}"]`)!;
      const next = nextEvent(tl, at, (e) => (e.type === 'ingress' || e.type === 'station') && e.body === b);
      let nextText = '–';
      if (next?.type === 'ingress') nextText = fill(s.entersOn, { sign: data.signs[next.sign].name, when: when(next.t, FAST_BODIES.includes(b)) });
      else if (next?.type === 'station') nextText = fill(next.retro ? s.turnsRetro : s.turnsDirect, { when: when(next.t, FAST_BODIES.includes(b)) });
      const retro = st[b].retro;
      row.cells[1].innerHTML = signLink(st[b].sign);
      row.cells[2].innerHTML = retro ? `<span class="badge-retro">${esc(s.retrograde)}</span>` : esc(s.direct);
      row.cells[3].textContent = nextText;
      row.classList.toggle('is-retro', retro);
    }
  }

  function renderEvents(tl: Timeline, from: number) {
    const today = eventsBetween(tl, from, from + DAY);
    $('td-events').innerHTML = today.length
      ? today.map((e) => `<li><span class="ev-when">${precise(e) ? timeOf(e.t) : ''}</span>${esc(eventText(tl, e))}</li>`).join('')
      : `<li class="muted">${esc(s.noEvents)}</li>`;
    const notable = (e: SkyEvent) => e.t >= from + DAY && !(e.type === 'ingress' && e.body === 'moon') && !(e.type === 'phase' && (e.quarter === 1 || e.quarter === 3));
    const upcoming: SkyEvent[] = [];
    let t = from + DAY - 1;
    for (let e = nextEvent(tl, t, notable); e && upcoming.length < 8; e = nextEvent(tl, t, notable)) { upcoming.push(e); t = e.t; }
    $('td-upcoming').innerHTML = upcoming
      .map((e) => `<li><span class="ev-when">${esc(when(e.t, false))}</span>${esc(eventText(tl, e))}</li>`).join('');
  }

  async function render() {
    const y = day.getFullYear();
    if (y < EARLIEST_YEAR || y > LATEST_YEAR) { showError(errEl, s.rangeError); return; }
    showError(errEl, null);
    dateEl.value = `${y}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
    const isToday = new Date().toDateString() === day.toDateString();
    // Today: this moment. Any other day: local noon, a fair "typical" moment for that day.
    const at = isToday ? Date.now() : day.getTime() + DAY / 2;
    $('td-day').textContent = fill(s.dayHeading, {
      weekday: data.weekdays[(day.getDay() + 6) % 7], date: `${day.getDate()} ${data.months[day.getMonth()]} ${y}`,
    });
    $('td-tz').textContent = fill(s.timesNote, { tz: tz.replace(/_/g, ' ') });
    try {
      const tl = await loadTimeline(y);
      renderForSign(tl, at);
      renderMoon(tl, at);
      renderPlanets(tl, at);
      renderEvents(tl, day.getTime());
    } catch (err) {
      console.error(err);
      showError(errEl, s.error);
    }
  }

  const shift = (days: number) => { day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + days); void render(); };
  $('td-prev').addEventListener('click', () => shift(-1));
  $('td-next').addEventListener('click', () => shift(1));
  $('td-now').addEventListener('click', () => { day = new Date(); day.setHours(0, 0, 0, 0); void render(); });
  dateEl.addEventListener('change', () => {
    const [y, m, d] = dateEl.value.split('-').map(Number);
    if (!y || !m || !d) return;
    day = new Date(y, m - 1, d);
    void render();
  });

  const buttons = [...document.querySelectorAll<HTMLButtonElement>('.sign-pick button')];
  const markSign = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sign === sign)));
  buttons.forEach((b) => b.addEventListener('click', () => {
    sign = b.dataset.sign as Sign;
    history.replaceState(null, '', `#${data.signs[sign].slug}`);
    markSign();
    void render();
  }));
  markSign();
  void render();
}
