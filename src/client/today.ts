import {
  BODIES, EARLIEST_YEAR, FAST_BODIES, LATEST_YEAR, nextEvent, eventsBetween, solarHouse, stateAt,
  type Body, type SignAspect, type SkyEvent, type Timeline,
} from '../lib/sky-events';
import { horoscopeText, moonStageAt, pickHoroscope, type HoroscopeText } from '../lib/horoscope';
import { moonPhase, type MoonPhase } from '../lib/sky';
import { SIGNS, type Planet, type Sign } from '../lib/zodiac';
import { $, esc, readData, showError } from './dom';
import { forgetSigns, loadSigns, saveSun } from './saved';
import { loadTimeline } from './sky-years';
import { track } from './track';

interface SignInfo { name: string; glyph: string; el: string; path: string; daily: string; slug: string; ruler: Planet }
interface Data {
  /** Set on a sign's own daily page; null on the page with the sign picker. */
  sign: Sign | null;
  months: string[];
  weekdays: string[];
  s: Record<string, string>;
  ev: Record<string, string>;
  eclipseKinds: Record<string, string>;
  moon: Record<MoonPhase, string>;
  planets: Record<Planet, string>;
  signs: Record<Sign, SignInfo>;
  horoscope: HoroscopeText;
  moonTones: Record<Sign, string>;
  phaseNotes: Record<MoonPhase, string>;
  moonAspects: Record<Exclude<SignAspect, 'conjunction'>, string>;
  areasIn: string[];
  planetLines: Record<Exclude<Body, 'moon'>, string>;
  retroNotes: Record<Exclude<Body, 'sun' | 'moon'>, string>;
}

const DAY = 86400000;
const fill = (tpl: string, v: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
/** Like fill, but values are escaped and emphasised; the template comes from our own dictionary. */
const fillHtml = (tpl: string, v: Record<string, string>) =>
  esc(tpl).replace(/\{(\w+)\}/g, (m, k) => (k in v ? `<strong>${v[k]}</strong>` : m));
const pad = (n: number) => String(n).padStart(2, '0');
/** "UTC+1", "UTC+5:30", "UTC-3": the device's offset at that instant. */
const utcOffset = (t: number) => {
  const m = -new Date(t).getTimezoneOffset();
  const a = Math.abs(m);
  return `UTC${m < 0 ? '-' : '+'}${Math.floor(a / 60)}${a % 60 ? `:${pad(a % 60)}` : ''}`;
};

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
  const nextEl = $<HTMLButtonElement>('td-next');
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  /** The visitor's own calendar day (local midnight), read fresh each time so the page survives midnight. */
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  /** yyyy-mm-dd from local date parts; toISOString() would shift to UTC and can give the wrong day. */
  const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hash = decodeURIComponent(location.hash.slice(1));
  // Old links to the picker page (#ariete) open that sign's own daily page.
  const bySlug = new Map(SIGNS.map((sg) => [data.signs[sg].slug, sg] as const));
  const legacy = bySlug.get(hash);
  if (!data.sign && legacy) { location.replace(data.signs[legacy].daily); return; }
  const sign: Sign | null = data.sign;
  // A past day travels between sign pages as #yyyy-mm-dd (never a future one: render() refuses those).
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(hash);
  let day = m ? new Date(+m[1], +m[2] - 1, +m[3]) : today();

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

  function renderForSign(tl: Timeline, at: number, phase: MoonPhase) {
    const box = $('td-for');
    const pf = $('td-pf');
    const heading = $('td-horo-h');
    if (!sign) {
      heading.textContent = s.horoscopeH;
      box.innerHTML = `<p class="muted">${esc(s.chooseSign)}</p>`;
      pf.hidden = true;
      return;
    }
    const st = stateAt(tl, at);
    const me = sign;
    const moonSign = st.moon.sign;
    // Which hand-written passages apply is decided by src/lib/horoscope.ts from the computed sky only.
    const pick = pickHoroscope(me, st, phase, day.getDay(), moonStageAt(tl, at));
    const text = horoscopeText(pick, data.horoscope);
    // {areaIn} is a solar house as an area of life.
    const area = (sg: Sign) => esc(data.areasIn[solarHouse(me, sg) - 1]);
    // Planet names inside a sentence ("the Sun" in English, "il Sole" in Italian).
    const inText = (b: Body) => esc(b === 'sun' ? s.theSun : data.planets[b]);
    const inSign = (sg: Sign) => BODIES.filter((b) => b !== 'moon' && st[b].sign === sg).map(inText);

    const overall = text.overall.map(esc);
    const here = inSign(me);
    if (here.length) overall.push(fillHtml(s.planetsHere, { list: list(here) }));
    const ruler = data.signs[me].ruler as Body;
    if (ruler !== 'moon') {
      const rs = st[ruler].sign;
      overall.push(fillHtml(s.rulerLine, { ruler: inText(ruler), rulerSign: signName(rs), areaIn: area(rs) }));
      if (st[ruler].retro) {
        const d = nextEvent(tl, at, (e) => e.type === 'station' && e.body === ruler);
        if (d) overall.push(fillHtml(s.rulerRetro, { ruler: inText(ruler), when: esc(when(d.t, FAST_BODIES.includes(ruler))) }));
      }
    }
    // Where the bodies up to Saturn gather: the solar house holding most of them, if two or more share one.
    const byHouse = new Map<number, Body[]>();
    for (const b of BODIES.slice(0, 7)) {
      const h = solarHouse(me, st[b].sign);
      byHouse.set(h, [...(byHouse.get(h) ?? []), b]);
    }
    const [busy, crowd] = [...byHouse].sort((x, y) => y[1].length - x[1].length || x[0] - y[0])[0];
    if (crowd.length > 1) overall.push(fillHtml(s.emphasis, { areaIn: esc(data.areasIn[busy - 1]), list: list(crowd.map(inText)) }));

    const love = text.love.map(esc);
    const opp = SIGNS[(SIGNS.indexOf(me) + 6) % 12];
    const there = inSign(opp);
    if (there.length) love.push(fillHtml(s.planetsOpposite, { sign: signName(opp), list: list(there) }));

    const mood = [`<strong>${esc(fill(s.moodLead, { moonSign: data.signs[moonSign].name }))}</strong> ${esc(data.moonTones[moonSign])}`];
    if (pick.moonHouse === 1) {
      const out = nextEvent(tl, at, (e) => e.type === 'ingress' && e.body === 'moon');
      if (out) mood.push(fillHtml(s.moonInYourSign, { when: esc(when(out.t, true)) }));
    } else {
      if (pick.moonAspect !== 'conjunction') mood.push(esc(data.moonAspects[pick.moonAspect]));
      const back = nextEvent(tl, at, (e) => e.type === 'ingress' && e.body === 'moon' && e.sign === me);
      if (back) mood.push(fillHtml(s.moonNextYourSign, { when: esc(when(back.t, true)) }));
    }
    mood.push(esc(data.phaseNotes[phase]));

    const sections: [string, string[]][] = [
      [s.secOverall, overall], [s.secLove, love], [s.secWork, text.work.map(esc)],
      [s.secMoney, text.money.map(esc)], [s.secMood, mood], [s.secReflection, text.reflection.map(esc)],
    ];
    heading.innerHTML = `${glyph(me)}${esc(fill(s.forSign, { sign: data.signs[me].name }))}`;
    box.innerHTML = `<div class="horo-grid">${sections.map(([title, ps], i) =>
      `<section class="horo-sec${i === 5 ? ' horo-thought' : ''}"><h3>${esc(title)}</h3>${ps.map((p) => `<p>${p}</p>`).join('')}</section>`).join('')}</div>`;

    $('td-pf-list').innerHTML = BODIES.filter((b): b is Exclude<Body, 'moon'> => b !== 'moon').map((b) => {
      const ps = st[b].sign;
      const retro = b !== 'sun' && st[b].retro ? `<p class="pf-retro">${esc(data.retroNotes[b])}</p>` : '';
      return `<li class="pf-item${b === data.signs[me].ruler ? ' is-ruler' : ''}">
        <p class="pf-head"><strong>${esc(data.planets[b])}</strong>${signLink(ps)}</p>
        <p class="pf-line">${fillHtml(data.planetLines[b], { areaIn: area(ps) })}</p>${retro}</li>`;
    }).join('');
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

  /** Unavailable state: never leave the previous day's values on screen next to an error. */
  function clearResults(msg: string) {
    showError(errEl, msg);
    $('td-horo-h').textContent = s.horoscopeH;
    $('td-for').innerHTML = `<p class="muted">${esc(msg)}</p>`;
    $('td-pf').hidden = true;
    $('td-moon').innerHTML = '';
    $('td-calc').innerHTML = '&nbsp;';
    document.querySelectorAll<HTMLTableRowElement>('#td-planets tr').forEach((row) => {
      for (let i = 1; i < row.cells.length; i++) row.cells[i].textContent = '–';
      row.classList.remove('is-retro');
    });
    $('td-events').innerHTML = '';
    $('td-upcoming').innerHTML = '';
  }

  async function render() {
    const y = day.getFullYear();
    const now = today();
    // The daily horoscope covers today and past days only: no readings for future dates.
    dateEl.max = isoDay(now);
    nextEl.disabled = day >= now;
    if (day > now) { $('td-day').innerHTML = '&nbsp;'; clearResults(s.futureError); return; }
    if (y < EARLIEST_YEAR || y > LATEST_YEAR) { $('td-day').innerHTML = '&nbsp;'; clearResults(s.rangeError); return; }
    showError(errEl, null);
    dateEl.value = isoDay(day);
    const isToday = day.getTime() === now.getTime();
    const dayHash = isToday ? '' : `#${isoDay(day)}`;
    history.replaceState(null, '', location.pathname + location.search + dayHash);
    document.querySelectorAll<HTMLAnchorElement>('.sign-pick a').forEach((a) => {
      a.href = data.signs[a.dataset.sign as Sign].daily + dayHash;
    });
    // Today: this moment. Any other day: local noon, a fair "typical" moment for that day.
    const at = isToday ? Date.now() : day.getTime() + DAY / 2;
    $('td-day').textContent = fill(s.dayHeading, {
      weekday: data.weekdays[(day.getDay() + 6) % 7], date: `${day.getDate()} ${data.months[day.getMonth()]} ${y}`,
    });
    const tzName = tz.replace(/_/g, ' ');
    $('td-tz').textContent = fill(s.timesNote, { tz: tzName });
    try {
      const tl = await loadTimeline(y);
      const phase = moonPhase(at).phase;
      renderForSign(tl, at, phase);
      renderMoon(tl, at);
      renderPlanets(tl, at);
      renderEvents(tl, day.getTime());
      $('td-calc').textContent = fill(s.calcAt, { when: when(at, true), tz: /^(UTC|Etc\/)/.test(tz) ? utcOffset(at) : `${tzName}, ${utcOffset(at)}` });
    } catch (err) {
      console.error(err);
      clearResults(s.error);
    }
  }

  const shift = (days: number) => { day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + days); void render(); };
  $('td-prev').addEventListener('click', () => shift(-1));
  nextEl.addEventListener('click', () => { if (day < today()) shift(1); });
  $('td-now').addEventListener('click', () => { day = today(); void render(); });
  dateEl.addEventListener('change', () => {
    const [y, m, d] = dateEl.value.split('-').map(Number);
    if (!y || !m || !d) return;
    day = new Date(y, m - 1, d);
    void render();
  });

  if (sign) initSave(sign);
  void render();
}

/** "Save as my sign" on a sign's own daily page: the home page then opens with this reading. */
function initSave(sign: Sign) {
  const box = $('td-save');
  const btn = $<HTMLButtonElement>('td-save-btn');
  const done = $('td-saved');
  const show = () => {
    const mine = loadSigns()?.sun === sign;
    btn.parentElement!.hidden = mine;
    done.hidden = !mine;
  };
  btn.addEventListener('click', () => {
    saveSun(sign);
    show();
    if (done.hidden) return; // storage is switched off in this browser
    track('umay_sign_saved', 'daily');
    done.focus();
  });
  $('td-forget').addEventListener('click', () => { forgetSigns(); show(); btn.focus(); });
  show();
  box.hidden = false;
}
