import { parseISODate, parseTime, type YMD } from '../lib/dates';
import { decodeIngress, type IngressTable } from '../lib/sun-sign';
import { calcNoTime, calcRising, type Place, type Position } from '../lib/rising';
import type { Sign } from '../lib/zodiac';
import { $, dateFormatter, esc, fmtHtml, readData, showError } from './dom';
import { track } from './track';
import { placePicker } from './place-picker';

interface SignInfo { name: string; glyph: string; el: string; url: string }
interface Data { months: string[]; s: Record<string, string>; signs: Record<Sign, SignInfo>; countries: Record<string, string> }

const EDGE_MINUTES = 15;

let tablePromise: Promise<IngressTable> | null = null;
const loadTable = () =>
  (tablePromise ??= import('../data/sun-ingress.json').then((m) => decodeIngress(m.default)));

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

/** Time zones for the advanced coordinates fallback only; the city list gives the zone otherwise. */
function populateTimeZones(select: HTMLSelectElement) {
  const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  let zones: string[] = [];
  try { zones = Intl.supportedValuesOf('timeZone'); } catch { /* older browsers */ }
  if (!zones.includes(browserTz)) zones.unshift(browserTz);
  if (!zones.includes('UTC')) zones.push('UTC');
  const frag = document.createDocumentFragment();
  for (const z of zones) frag.append(new Option(z.replace(/_/g, ' '), z, false, z === browserTz));
  select.replaceChildren(frag);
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

  populateTimeZones(tzEl);
  dateEl.addEventListener('focus', () => void loadTable(), { once: true });
  noTimeEl.addEventListener('change', () => {
    timeEl.disabled = noTimeEl.checked;
    if (noTimeEl.checked) timeEl.value = '';
  });

  // ---------- Place: city autocomplete; the coordinate fields are an optional fallback ----------
  const picker = placePicker({
    input: placeEl, list: listEl, status: statusEl, idPrefix: 'rs', countries: data.countries,
    strings: { placeLoading: s.placeLoading, placeNone: s.placeNone, placeError: s.placeError },
    onPick: (p) => {
      // Mirror the place in the coordinate fields so it can be checked or adjusted there.
      latEl.value = String(p.lat);
      lonEl.value = String(p.lon);
      if (![...tzEl.options].some((o) => o.value === p.tz)) tzEl.add(new Option(p.tz.replace(/_/g, ' '), p.tz));
      tzEl.value = p.tz;
    },
    onClear: (prev) => {
      // The visitor is changing the place: forget the coordinates it filled in.
      if (latEl.value === String(prev.lat) && lonEl.value === String(prev.lon)) { latEl.value = ''; lonEl.value = ''; }
    },
  });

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
    const chosen = picker.chosen();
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
      track('umay_tool', 'rising_sign');
      out.hidden = false;
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      console.error(err);
      showError(errEl, err instanceof RangeError ? s.invalidDate : s.error);
    }
  });
}
