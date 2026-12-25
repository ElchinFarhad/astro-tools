import { parseISODate, parseTime } from '../lib/dates';
import { decodeIngress, findSunSign, type IngressTable, type SunSignResult } from '../lib/sun-sign';
import type { Sign } from '../lib/zodiac';
import { $, dateFormatter, esc, fmtHtml, readData, showError } from './dom';
import { track } from './track';
import { placePicker } from './place-picker';

interface SignInfo {
  name: string; glyph: string; el: string; traits: string; dates: string;
  element: string; modality: string; ruler: string; modernRuler: string | null;
}
interface Data {
  months: string[];
  s: Record<string, string>;
  signs: Record<Sign, SignInfo>;
  countries: Record<string, string>;
}

/**
 * The earliest and latest time zones on Earth: if the Sun changes sign on this
 * calendar date in neither of them nor in UTC, the date alone decides the sign
 * for anyone, wherever they were born.
 */
const EXTREME_ZONES = ['Etc/GMT+12', 'UTC', 'Etc/GMT-14'];

let tablePromise: Promise<IngressTable> | null = null;
// Loaded on first interaction as a separate, cacheable chunk (~3.5 KB gzipped).
const loadTable = () =>
  (tablePromise ??= import('../data/sun-ingress.json').then((m) => decodeIngress(m.default)));

export function initSignFinder() {
  const data = readData<Data>('sf-data');
  const s = data.s;
  const form = $<HTMLFormElement>('sf-form');
  const dateEl = $<HTMLInputElement>('sf-date');
  const timeEl = $<HTMLInputElement>('sf-time');
  const moreEl = $<HTMLFieldSetElement>('sf-more');
  const placeEl = $<HTMLInputElement>('sf-place');
  const errEl = $('sf-error');
  const out = $('sf-result');
  const fmtDate = dateFormatter(data.months);
  const picker = placePicker({
    input: placeEl, list: $<HTMLUListElement>('sf-list'), status: $('sf-status'), idPrefix: 'sf', countries: data.countries,
    strings: { placeLoading: s.placeLoading, placeNone: s.placeNone, placeError: s.placeError },
  });

  dateEl.addEventListener('focus', () => void loadTable(), { once: true });

  const signBlock = (sign: Sign) => {
    const i = data.signs[sign];
    const ruler = i.modernRuler ? s.rulerBoth.replace('{modern}', i.modernRuler).replace('{traditional}', i.ruler) : i.ruler;
    return `
      <p class="big"><svg class="glyph-${i.el}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${i.glyph}"/></svg>${esc(i.name)}</p>
      <dl class="facts">
        <div><dt>${esc(s.dates)}</dt><dd>${esc(i.dates)}</dd></div>
        <div><dt>${esc(s.element)}</dt><dd>${esc(i.element)}</dd></div>
        <div><dt>${esc(s.modality)}</dt><dd>${esc(i.modality)}</dd></div>
        <div><dt>${esc(s.ruler)}</dt><dd>${esc(ruler)}</dd></div>
      </dl>
      <p>${esc(i.traits)}</p>`;
  };
  const note = (html: string) => `<div class="note"><span class="note-title">${esc(s.cuspTitle)}</span>${html}</div>`;
  const show = (html: string) => {
    out.innerHTML = `<h2>${esc(s.resultHeading)}</h2>${html}`;
    track('umay_tool', 'sign_finder');
    out.hidden = false;
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const date = parseISODate(dateEl.value);
    if (!date) { showError(errEl, s.invalidDate); out.hidden = true; dateEl.focus(); return; }
    showError(errEl, null);
    try {
      const table = await loadTable();
      const anywhere = EXTREME_ZONES.map((z) => findSunSign(table, date, z)).find((r) => r.cusp);
      if (!anywhere) {
        // The date alone decides: no time or place needed.
        moreEl.hidden = true;
        show(signBlock(findSunSign(table, date, 'UTC').sign));
        return;
      }
      const wasHidden = moreEl.hidden;
      moreEl.hidden = false;
      const place = picker.chosen();
      const time = parseTime(timeEl.value);
      if (!place) {
        if (time) { showError(errEl, s.needPlace); placeEl.focus(); }
        const c = anywhere.cusp!;
        show(note(fmtHtml(s.cuspMaybe, { date: fmtDate(date.y, date.m, date.d), from: data.signs[c.from].name, to: data.signs[c.to].name }))
          + signBlock(c.from) + signBlock(c.to));
        if (wasHidden) timeEl.focus();
        return;
      }
      const r: SunSignResult = findSunSign(table, date, place.tz, time);
      let html = '';
      if (r.cusp) {
        const vars = {
          date: fmtDate(date.y, date.m, date.d), time: r.cusp.atLocal, place: place.label,
          from: data.signs[r.cusp.from].name, to: data.signs[r.cusp.to].name,
        };
        const extra = time
          ? fmtHtml(s.cuspResolved, { time: timeEl.value, place: place.label, sign: data.signs[r.sign].name })
          : esc(s.cuspAddTime);
        html += note(`${fmtHtml(s.cuspText, vars)} ${extra}`);
      }
      html += r.certain ? signBlock(r.sign) : signBlock(r.cusp!.from) + signBlock(r.cusp!.to);
      show(html);
    } catch (err) {
      console.error(err);
      showError(errEl, err instanceof RangeError ? s.invalidDate : s.error);
    }
  });
}
