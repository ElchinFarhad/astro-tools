import { parseISODate, parseTime } from '../lib/dates';
import { decodeIngress, type IngressTable } from '../lib/sun-sign';
import { calcNoTime, calcRising } from '../lib/rising';
import { SIGNS, type Sign } from '../lib/zodiac';
import { $, esc, readData, showError } from './dom';
import { track } from './track';
import { placePicker } from './place-picker';
import { renderShare, type ShareStrings } from './share';
import { profileImage, EL_COLOR } from './card-image';
import { loadSigns, saveSigns, forgetSigns } from './saved';

interface SignInfo { name: string; glyph: string; el: string; url: string }
interface Data {
  base: string;
  s: Record<string, string>;
  share: ShareStrings;
  texts: { sun: Record<Sign, string>; moon: Record<Sign, string>; rising: Record<Sign, string> };
  signs: Record<Sign, SignInfo>;
  countries: Record<string, string>;
  compatUrl: string;
  oracleUrl: string;
  risingUrl: string;
}
/** What the profile shows: one Sun sign, one or two possible Moon signs, maybe a rising sign. */
interface Big3 { sun: Sign; moon: Sign[]; rising?: Sign; noPlace?: boolean }

let tablePromise: Promise<IngressTable> | null = null;
const loadTable = () => (tablePromise ??= import('../data/sun-ingress.json').then((m) => decodeIngress(m.default)));
const isSign = (x: string | null): x is Sign => !!x && (SIGNS as readonly string[]).includes(x);

export function initProfile() {
  const data = readData<Data>('pf-data');
  const s = data.s;
  const form = $<HTMLFormElement>('pf-form');
  const dateEl = $<HTMLInputElement>('pf-date');
  const timeEl = $<HTMLInputElement>('pf-time');
  const noTimeEl = $<HTMLInputElement>('pf-notime');
  const errEl = $('pf-error');
  const out = $('pf-result');
  const sharedEl = $('pf-shared');
  const fill = (tpl: string, v: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
  const name = (x: Sign) => data.signs[x].name;

  dateEl.addEventListener('focus', () => void loadTable(), { once: true });
  noTimeEl.addEventListener('change', () => { timeEl.disabled = noTimeEl.checked; if (noTimeEl.checked) timeEl.value = ''; });
  const picker = placePicker({
    input: $('pf-place'), list: $('pf-list'), status: $('pf-status'), idPrefix: 'pf', countries: data.countries,
    strings: { placeLoading: s.placeLoading, placeNone: s.placeNone, placeError: s.placeError },
  });

  const glyph = (x: Sign) =>
    `<svg class="glyph-${data.signs[x].el}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${data.signs[x].glyph}"/></svg>`;
  const card = (role: string, signs: Sign[], text: string) => `
    <article class="b3 ${signs.length ? `el-${data.signs[signs[0]].el}` : 'b3-empty'}">
      <p class="b3-role">${esc(role)}</p>
      ${signs.length ? `<div class="b3-glyph">${glyph(signs[0])}</div>
        <p class="b3-sign">${signs.map((x) => `<a href="${data.signs[x].url}">${esc(name(x))}</a>`).join(` <span class="or">${esc(s.or)}</span> `)}</p>` : ''}
      <p class="b3-text">${esc(text)}</p>
    </article>`;

  function shareLink(b: Big3) {
    const q = new URLSearchParams({ s: b.sun });
    if (b.moon.length === 1) q.set('m', b.moon[0]);
    if (b.rising) q.set('r', b.rising);
    return `${location.origin}${location.pathname}#${q}`;
  }

  function render(b: Big3, mode: 'own' | 'shared' | 'saved') {
    const moonText = b.moon.length === 2 ? fill(b.noPlace ? s.moonEitherNoPlace : s.moonEither, { a: name(b.moon[0]), b: name(b.moon[1]) }) : b.moon.length ? data.texts.moon[b.moon[0]] : s.noMoon;
    const head = mode === 'shared' && !b.moon.length ? `${s.sunRole}: ${name(b.sun)}` : mode === 'shared'
      ? fill(b.rising && b.moon.length === 1 ? s.sharedH : s.sharedHNoRising, { sun: name(b.sun), moon: b.moon.map(name).join(` ${s.or} `), rising: b.rising ? name(b.rising) : '' })
      : s.resultH;
    let html = `<h2>${esc(head)}</h2>
      <div class="big3">
        ${card(s.sunRole, [b.sun], data.texts.sun[b.sun])}
        ${card(s.moonRole, b.moon, moonText)}
        ${card(s.risingRole, b.rising ? [b.rising] : [], b.rising ? data.texts.rising[b.rising] : s.noRising)}
      </div>
      <p class="hint b3-summary">${esc(s.summaryNote)}</p>`;
    if (mode !== 'shared') {
      const saved = loadSigns();
      const isSaved = saved?.sun === b.sun && saved.moon === (b.moon.length === 1 ? b.moon[0] : undefined) && saved.rising === b.rising;
      html += `<p class="b3-save">${isSaved
        ? `<span>${esc(s.remembered)}</span> <button type="button" class="link-button" data-act="forget">${esc(s.forget)}</button>`
        : `<label class="check"><input type="checkbox" data-act="remember"> ${esc(s.remember)}</label>`}</p>`;
      html += `<div class="or-actions">
        <a class="btn" href="${data.compatUrl}#from=${b.sun}">${esc(s.compareCta)}</a>
        <a class="btn btn-outline" href="${data.oracleUrl}">${esc(s.oracleCta)}</a></div>
        <p><a href="${data.risingUrl}">${esc(s.detailsCta)}</a></p>
        <h3 class="share-h">${esc(s.shareH)}</h3><div class="share" id="pf-share"></div>`;
    }
    out.innerHTML = html;
    out.hidden = false;
    if (mode === 'shared') return;
    out.querySelector<HTMLInputElement>('[data-act="remember"]')?.addEventListener('change', (e) => {
      if (!(e.target as HTMLInputElement).checked) return;
      saveSigns({ sun: b.sun, moon: b.moon.length === 1 ? b.moon[0] : undefined, rising: b.rising });
      track('umay_sign_saved', 'big_three');
      render(b, mode);
    });
    out.querySelector('[data-act="forget"]')?.addEventListener('click', () => { forgetSigns(); render(b, mode); });
    const moon = b.moon.map(name).join(` ${s.or} `);
    const rows = [
      { role: s.sunRole, sign: name(b.sun), glyph: data.signs[b.sun].glyph, color: EL_COLOR[data.signs[b.sun].el] },
      ...(b.moon.length === 1 ? [{ role: s.moonRole, sign: moon, glyph: data.signs[b.moon[0]].glyph, color: EL_COLOR[data.signs[b.moon[0]].el] }] : []),
      ...(b.rising ? [{ role: s.risingRole, sign: name(b.rising), glyph: data.signs[b.rising].glyph, color: EL_COLOR[data.signs[b.rising].el] }] : []),
    ];
    renderShare($('pf-share'), {
      from: 'big_three',
      url: shareLink(b), title: s.title, strings: data.share, fileName: 'umay-big-three.png',
      text: fill(b.rising ? s.shareText : s.shareTextNoRising, { sun: name(b.sun), moon, rising: b.rising ? name(b.rising) : '' }),
      image: () => profileImage({ base: data.base, heading: s.resultH, rows, cta: s.title, url: location.host }),
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    out.hidden = true;
    const date = parseISODate(dateEl.value);
    if (!date) { showError(errEl, s.invalidDate); dateEl.focus(); return; }
    const time = parseTime(timeEl.value);
    if (!time && !noTimeEl.checked) { showError(errEl, s.needTime); timeEl.focus(); return; }
    const place = picker.chosen();
    // The rising sign needs the place; without a birth time the place only narrows the day down.
    if (!place && time) { showError(errEl, s.needPlace); $('pf-place').focus(); return; }
    showError(errEl, null);
    try {
      const table = await loadTable();
      let b: Big3;
      if (time && place) {
        const r = calcRising(table, date, time, place);
        b = { sun: r.sun.sign, moon: [r.moon.sign], rising: r.rising.sign };
      } else {
        // No place: cover the whole calendar day in every time zone, from UTC+14 to UTC-12.
        const runs = place ? [calcNoTime(table, date, place)]
          : ['Etc/GMT-14', 'Etc/GMT+12'].map((tz) => calcNoTime(table, date, { lat: 0, lon: 0, tz }));
        const suns = new Set(runs.map((r) => r.sun.sign));
        // The Sun changed sign that day: only the birth time and place can settle it.
        if (suns.size > 1 || runs.some((r) => r.sunChange)) { showError(errEl, s.sunCusp); timeEl.focus(); return; }
        const moons = [...new Set(runs.flatMap((r) => r.moonChange ? [r.moonChange.from, r.moonChange.to] : [r.moon.sign]))];
        if (moons.length > 2) { showError(errEl, s.needPlace); $('pf-place').focus(); return; }
        b = { sun: runs[0].sun.sign, moon: moons, noPlace: !place };
      }
      sharedEl.hidden = true;
      history.replaceState(null, '', location.pathname);
      render(b, 'own');
      track('umay_tool', 'big_three');
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      console.error(err);
      showError(errEl, err instanceof RangeError ? s.invalidDate : s.error);
    }
  });

  // A shared link (#s=leo&m=pisces&r=virgo) shows those signs; otherwise the visitor's saved signs, if any.
  const q = new URLSearchParams(location.hash.slice(1));
  const hs = q.get('s'), hm = q.get('m'), hr = q.get('r');
  if (isSign(hs)) {
    sharedEl.textContent = s.sharedIntro;
    sharedEl.hidden = false;
    render({ sun: hs, moon: isSign(hm) ? [hm] : [], rising: isSign(hr) ? hr : undefined }, 'shared');
  } else {
    const saved = loadSigns();
    if (saved) render({ sun: saved.sun, moon: saved.moon ? [saved.moon] : [], rising: saved.rising }, 'saved');
  }
}
