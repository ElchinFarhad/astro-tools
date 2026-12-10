import { parseISODate, parseTime } from '../lib/dates';
import { decodeIngress, findSunSign, type IngressTable } from '../lib/sun-sign';
import type { Sign } from '../lib/zodiac';
import { $, dateFormatter, esc, fmtHtml, readData, showError } from './dom';

interface SignInfo {
  name: string; glyph: string; el: string; traits: string; dates: string;
  element: string; modality: string; ruler: string; modernRuler: string | null;
}
interface Data {
  months: string[];
  s: Record<string, string>;
  signs: Record<Sign, SignInfo>;
}

let tablePromise: Promise<IngressTable> | null = null;
// Loaded on first interaction as a separate, cacheable chunk (~3.5 KB gzipped).
const loadTable = () =>
  (tablePromise ??= import('../data/sun-ingress.json').then((m) => decodeIngress(m.default)));

export function populateTimeZones(select: HTMLSelectElement) {
  const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  let zones: string[] = [];
  try { zones = Intl.supportedValuesOf('timeZone'); } catch { /* older browsers */ }
  if (!zones.includes(browserTz)) zones.unshift(browserTz);
  if (!zones.includes('UTC')) zones.push('UTC');
  const frag = document.createDocumentFragment();
  for (const z of zones) frag.append(new Option(z.replace(/_/g, ' '), z, false, z === browserTz));
  select.replaceChildren(frag);
}

export function initSignFinder() {
  const data = readData<Data>('sf-data');
  const s = data.s;
  const form = $<HTMLFormElement>('sf-form');
  const dateEl = $<HTMLInputElement>('sf-date');
  const timeEl = $<HTMLInputElement>('sf-time');
  const tzEl = $<HTMLSelectElement>('sf-tz');
  const errEl = $('sf-error');
  const out = $('sf-result');
  const fmtDate = dateFormatter(data.months);

  populateTimeZones(tzEl);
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

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const date = parseISODate(dateEl.value);
    if (!date) { showError(errEl, s.invalidDate); out.hidden = true; dateEl.focus(); return; }
    showError(errEl, null);
    const time = parseTime(timeEl.value);
    const tz = tzEl.value || 'UTC';
    try {
      const r = findSunSign(await loadTable(), date, tz, time);
      let html = `<h2>${esc(s.resultHeading)}</h2>`;
      if (r.cusp) {
        const vars = {
          date: fmtDate(date.y, date.m, date.d), time: r.cusp.atLocal, tz: tz.replace(/_/g, ' '),
          from: data.signs[r.cusp.from].name, to: data.signs[r.cusp.to].name,
        };
        const extra = time
          ? fmtHtml(s.cuspResolved, { time: timeEl.value, tz: vars.tz, sign: data.signs[r.sign].name })
          : esc(s.cuspAddTime);
        html += `<div class="note"><span class="note-title">${esc(s.cuspTitle)}</span>${fmtHtml(s.cuspText, vars)} ${extra}</div>`;
      }
      html += r.certain ? signBlock(r.sign) : signBlock(r.cusp!.from) + signBlock(r.cusp!.to);
      out.innerHTML = html;
      out.hidden = false;
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      console.error(err);
      showError(errEl, err instanceof RangeError ? s.invalidDate : s.error);
    }
  });
}
