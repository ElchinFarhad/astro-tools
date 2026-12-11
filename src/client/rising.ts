import { parseISODate, parseTime, type YMD } from '../lib/dates';
import { decodeIngress, type IngressTable } from '../lib/sun-sign';
import { fold, shardKey, squash } from '../lib/fold';
import { HOME_COUNTRY, matchPlaces, type CityRow } from '../lib/places';
import { calcNoTime, calcRising, type Place, type Position } from '../lib/rising';
import type { Sign } from '../lib/zodiac';
import { populateTimeZones } from './sign-finder';
import { $, dateFormatter, esc, fmtHtml, readData, showError } from './dom';

interface SignInfo { name: string; glyph: string; el: string; url: string }
interface Data { months: string[]; s: Record<string, string>; signs: Record<Sign, SignInfo>; countries: Record<string, string> }
interface Chosen extends Place { label: string }

const EDGE_MINUTES = 15;

let tablePromise: Promise<IngressTable> | null = null;
const loadTable = () =>
  (tablePromise ??= import('../data/sun-ingress.json').then((m) => decodeIngress(m.default)));

const shards = new Map<string, Promise<CityRow[]>>();
function loadShard(key: string): Promise<CityRow[]> {
  let p = shards.get(key);
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/cities/${key}.json`).then((r) => {
      if (r.status === 404) return [];
      if (!r.ok) throw new Error(`cities ${key}: ${r.status}`);
      return r.json() as Promise<CityRow[]>;
    });
    p.catch(() => shards.delete(key)); // let a later keystroke retry
    shards.set(key, p);
  }
  return p;
}

const pad = (n: number) => String(n).padStart(2, '0');
const degMin = (p: Position) => `${p.deg}°${pad(p.min)}′`;

function utcOffset(minutes: number): string {
  const m = Math.round(minutes);
  const sign = m < 0 ? '−' : '+';
  const a = Math.abs(m);
  return `UTC${sign}${Math.floor(a / 60)}${a % 60 ? ':' + pad(a % 60) : ''}`;
}

function coordLabel(lat: number, lon: number): string {
  const f = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(2)}° ${v >= 0 ? pos : neg}`;
  return `${f(lat, 'N', 'S')}, ${f(lon, 'E', 'W')}`;
}

/** "41.9", "41,9" or "-12.5" → number; null if not a plain decimal. */
function parseCoord(s: string): number | null {
  const t = s.trim().replace(',', '.').replace('−', '-');
  return /^[-+]?\d{1,3}(\.\d+)?$/.test(t) ? Number(t) : null;
}

export function initRising() {
  const data = readData<Data>('rs-data');
  const s = data.s;
  const form = $<HTMLFormElement>('rs-form');
  const dateEl = $<HTMLInputElement>('rs-date');
  const timeEl = $<HTMLInputElement>('rs-time');
  const noTimeEl = $<HTMLInputElement>('rs-notime');
  const placeEl = $<HTMLInputElement>('rs-place');
  const listEl = $<HTMLUListElement>('rs-list');
  const statusEl = $('rs-status');
  const coordsEl = $<HTMLDetailsElement>('rs-coords');
  const latEl = $<HTMLInputElement>('rs-lat');
  const lonEl = $<HTMLInputElement>('rs-lon');
  const tzEl = $<HTMLSelectElement>('rs-tz');
  const errEl = $('rs-error');
  const out = $('rs-result');
  const fmtDate = dateFormatter(data.months);

  const country = (cc: string) => data.countries[cc] ?? cc;
  const rowLabel = (r: CityRow) => [r[0], r[3] && fold(r[3]) !== fold(r[0]) ? r[3] : '', country(r[2])].filter(Boolean).join(', ');

  populateTimeZones(tzEl);
  dateEl.addEventListener('focus', () => void loadTable(), { once: true });
  noTimeEl.addEventListener('change', () => {
    timeEl.disabled = noTimeEl.checked;
    if (noTimeEl.checked) timeEl.value = '';
  });

  // ---------- Place combobox (ARIA 1.2 pattern: focus stays in the input, aria-activedescendant moves) ----------
  let chosen: Chosen | null = null;
  let options: CityRow[] = [];
  let active = -1;
  let seq = 0;
  let timer = 0;

  const setActive = (i: number) => {
    active = i;
    [...listEl.children].forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
    if (i >= 0) {
      const li = listEl.children[i] as HTMLElement;
      placeEl.setAttribute('aria-activedescendant', li.id);
      li.scrollIntoView({ block: 'nearest' });
    } else placeEl.removeAttribute('aria-activedescendant');
  };
  const close = () => {
    listEl.hidden = true;
    placeEl.setAttribute('aria-expanded', 'false');
    setActive(-1);
  };
  const choose = (i: number) => {
    const r = options[i];
    if (!r) return;
    chosen = { label: rowLabel(r), lat: r[4], lon: r[5], tz: r[6] };
    placeEl.value = chosen.label;
    statusEl.textContent = `${coordLabel(r[4], r[5])}, ${r[6].replace(/_/g, ' ')}`;
    // Mirror the place in the coordinate fields so it can be checked or adjusted there.
    latEl.value = String(r[4]);
    lonEl.value = String(r[5]);
    if (![...tzEl.options].some((o) => o.value === r[6])) tzEl.add(new Option(r[6].replace(/_/g, ' '), r[6]));
    tzEl.value = r[6];
    close();
  };
  const render = (rows: CityRow[]) => {
    options = rows;
    listEl.replaceChildren(...rows.map((r, i) => {
      const li = document.createElement('li');
      li.id = `rs-opt-${i}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      const name = document.createElement('span');
      name.textContent = r[0];
      const where = document.createElement('span');
      where.className = 'where';
      where.textContent = [r[3] && fold(r[3]) !== fold(r[0]) ? r[3] : '', country(r[2])].filter(Boolean).join(', ');
      li.append(name, where);
      li.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus in the input
      li.addEventListener('click', () => choose(i));
      return li;
    }));
    listEl.hidden = rows.length === 0;
    placeEl.setAttribute('aria-expanded', String(rows.length > 0));
    setActive(-1);
  };

  const search = async () => {
    const q = placeEl.value.split(',')[0];
    const mine = ++seq;
    if (squash(q).length < 2) { render([]); statusEl.textContent = ''; return; }
    statusEl.textContent = s.placeLoading;
    try {
      const rows = matchPlaces(await loadShard(shardKey(q)), q, HOME_COUNTRY[document.documentElement.lang]);
      if (mine !== seq) return; // a newer keystroke won
      render(rows);
      statusEl.textContent = rows.length ? '' : s.placeNone;
    } catch (err) {
      if (mine !== seq) return;
      console.error(err);
      render([]);
      statusEl.textContent = s.placeError;
    }
  };

  placeEl.addEventListener('input', () => {
    if (chosen) {
      // The visitor is changing the place: forget the previous one and the coordinates it filled in.
      if (latEl.value === String(chosen.lat) && lonEl.value === String(chosen.lon)) { latEl.value = ''; lonEl.value = ''; }
      chosen = null;
    }
    clearTimeout(timer);
    timer = window.setTimeout(search, 120);
  });
  placeEl.addEventListener('keydown', (e) => {
    const open = !listEl.hidden && options.length > 0;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (open) setActive((active + 1) % options.length); else void search();
    } else if (e.key === 'ArrowUp' && open) {
      e.preventDefault();
      setActive(active <= 0 ? options.length - 1 : active - 1);
    } else if (e.key === 'Enter' && open) {
      e.preventDefault(); // pick the place, don't submit yet
      choose(active >= 0 ? active : 0);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      close();
    }
  });
  placeEl.addEventListener('blur', () => close());

  // ---------- Result ----------
  const glyph = (sign: Sign) => {
    const i = data.signs[sign];
    return `<svg class="glyph-${i.el}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${i.glyph}"/></svg>`;
  };
  const signName = (sign: Sign) => esc(data.signs[sign].name);
  /** A Sun/Moon box: one sign with its degree, or two possible signs when the day alone can't decide. */
  const point = (label: string, signs: Sign[], deg?: string) => `
    <div class="point">
      <h3>${esc(label)}</h3>
      <p class="point-sign">${signs.map((x) => `${glyph(x)}<a href="${data.signs[x].url}">${signName(x)}</a>`).join(` <span class="or">${esc(s.or)}</span> `)}</p>
      ${deg ? `<p class="deg">${deg}</p>` : ''}
    </div>`;
  const note = (title: string | null, html: string) =>
    `<div class="note">${title ? `<span class="note-title">${esc(title)}</span>` : ''}${html}</div>`;

  function readPlace(): Place & { label: string } | null | 'bad' {
    const latText = latEl.value.trim(), lonText = lonEl.value.trim();
    const typed = coordsEl.open && (latText || lonText) &&
      !(chosen && latText === String(chosen.lat) && lonText === String(chosen.lon) && tzEl.value === chosen.tz);
    if (typed) {
      const lat = parseCoord(latText), lon = parseCoord(lonText);
      if (lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180) return 'bad';
      return { lat, lon, tz: tzEl.value || 'UTC', label: coordLabel(lat, lon) };
    }
    return chosen;
  }

  function renderTimed(table: IngressTable, date: YMD, time: { h: number; mi: number }, place: Place & { label: string }) {
    const r = calcRising(table, date, time, place);
    const w = r.window;
    let html = `<h2>${esc(s.resultHeading)}</h2>`;
    html += `<div class="point point-rising">
      <p class="big">${glyph(r.rising.sign)}${signName(r.rising.sign)}</p>
      <p class="deg">${degMin(r.rising)}</p>
      <p><a href="${data.signs[r.rising.sign].url}">${esc(s.moreAbout.replace('{sign}', data.signs[r.rising.sign].name))}</a></p>
    </div>`;
    if (w.minutesToEdge < EDGE_MINUTES) {
      html += note(s.edgeTitle, fmtHtml(s.edgeText, { minutes: String(w.minutesToEdge + 1), other: data.signs[w.nearSign].name }));
    }
    html += `<div class="points">${point(s.sunLabel, [r.sun.sign], degMin(r.sun))}${point(s.moonLabel, [r.moon.sign], degMin(r.moon))}</div>`;
    html += `<p>${fmtHtml(s.window, {
      sign: data.signs[r.rising.sign].name, from: w.from, to: w.to,
      before: data.signs[w.fromSign].name, after: data.signs[w.toSign].name,
    })}</p>`;
    if (r.lmt) html += note(null, fmtHtml(s.lmtNote, { offset: utcOffset(r.offsetMinutes) }));
    if (r.dst === 'gap') html += note(null, esc(s.gapNote));
    if (r.dst === 'ambiguous') html += note(null, esc(s.ambNote));
    if (r.polar) html += note(null, esc(s.polarNote));
    html += `<p class="small">${fmtHtml(s.calcFor, {
      date: fmtDate(date.y, date.m, date.d), time: `${pad(time.h)}:${pad(time.mi)}`, place: place.label, offset: utcOffset(r.offsetMinutes),
    })}</p>`;
    return html;
  }

  function renderNoTime(table: IngressTable, date: YMD, place: Place & { label: string }) {
    const r = calcNoTime(table, date, place);
    let html = `<h2>${esc(s.noTimeTitle)}</h2>`;
    html += note(null, esc(s.noTimeText));
    const sunSigns = r.sunChange ? [r.sunChange.from, r.sunChange.to] : [r.sun.sign];
    const moonSigns = r.moonChange ? [r.moonChange.from, r.moonChange.to] : [r.moon.sign];
    html += `<div class="points">${point(s.sunLabel, sunSigns)}${point(s.moonLabel, moonSigns)}</div>`;
    if (r.moonChange) {
      html += `<p>${fmtHtml(s.moonChange, {
        from: data.signs[r.moonChange.from].name, to: data.signs[r.moonChange.to].name, time: r.moonChange.at,
      })}</p>`;
    }
    if (r.sunChange) {
      html += `<p>${fmtHtml(s.sunChange, { from: data.signs[r.sunChange.from].name, to: data.signs[r.sunChange.to].name })}</p>`;
    }
    html += `<p class="small">${esc(place.label)}</p>`;
    return html;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    out.hidden = true;
    const date = parseISODate(dateEl.value);
    if (!date) { showError(errEl, s.invalidDate); dateEl.focus(); return; }
    const time = parseTime(timeEl.value);
    if (!time && !noTimeEl.checked) { showError(errEl, s.needTime); timeEl.focus(); return; }
    const place = readPlace();
    if (place === 'bad') { showError(errEl, s.badCoords); latEl.focus(); return; }
    if (!place) { showError(errEl, s.needPlace); placeEl.focus(); return; }
    showError(errEl, null);
    try {
      const table = await loadTable();
      out.innerHTML = time ? renderTimed(table, date, time, place) : renderNoTime(table, date, place);
      out.hidden = false;
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      console.error(err);
      showError(errEl, err instanceof RangeError ? s.invalidDate : s.error);
    }
  });
}
