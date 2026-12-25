import { parseISODate } from '../lib/dates';
import { chineseZodiac, yearProperties, type Animal, type CnElement, type CnyTable } from '../lib/chinese-zodiac';
import { $, dateFormatter, esc, fmtHtml, readData, showError } from './dom';
import { track } from './track';

interface Data {
  months: string[];
  s: Record<string, string>;
  animals: Record<Animal, { name: string; traits: string }>;
  elements: Record<CnElement, string>;
}

let tablePromise: Promise<CnyTable> | null = null;
const loadTable = () => (tablePromise ??= import('../data/cny.json').then((m) => m.default as CnyTable));

export function initChineseZodiac() {
  const data = readData<Data>('cz-data');
  const s = data.s;
  const form = $<HTMLFormElement>('cz-form');
  const dateEl = $<HTMLInputElement>('cz-date');
  const errEl = $('cz-error');
  const out = $('cz-result');
  const fmtDate = dateFormatter(data.months);
  dateEl.addEventListener('focus', () => void loadTable(), { once: true });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const date = parseISODate(dateEl.value);
    if (!date) { showError(errEl, s.invalidDate); out.hidden = true; dateEl.focus(); return; }
    showError(errEl, null);
    try {
      const r = chineseZodiac(await loadTable(), date);
      const animal = data.animals[r.animal];
      const element = data.elements[r.element];
      const end = new Date(Date.UTC(2000, r.nextNewYear.m - 1, r.nextNewYear.d - 1));
      let html = `<h2>${esc(s.resultHeading)}</h2>
        <p class="big">${esc(s.resultLine.replace('{element}', element).replace('{animal}', animal.name))}</p>
        <dl class="facts">
          <div><dt>${esc(s.element)}</dt><dd>${esc(element)}</dd></div>
          <div><dt>${esc(s.yinYang)}</dt><dd>${esc(r.yinYang === 'yin' ? s.yin : s.yang)}</dd></div>
          <div><dt>${esc(s.yearRange)}</dt><dd>${esc(s.yearRangeValue
            .replace('{start}', fmtDate(r.newYear.y, r.newYear.m, r.newYear.d))
            .replace('{end}', fmtDate(r.nextNewYear.y, end.getUTCMonth() + 1, end.getUTCDate())))}</dd></div>
        </dl>
        <p>${esc(animal.traits)}</p>`;
      if (r.beforeNewYear) {
        const ny = r.nextNewYear;
        html += `<div class="note">${fmtHtml(s.beforeNewYear, { date: fmtDate(ny.y, ny.m, ny.d), animal: animal.name })}</div>`;
      }
      if (r.lichunYear !== r.chineseYear) {
        const lc = r.lichun;
        const lcAnimal = data.animals[yearProperties(r.lichunYear).animal].name;
        html += `<p class="small">${fmtHtml(s.lichunNote, { date: fmtDate(lc.y, lc.m, lc.d), animal: lcAnimal })}</p>`;
      }
      out.innerHTML = html;
      track('umay_tool', 'chinese_zodiac');
      out.hidden = false;
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      console.error(err);
      showError(errEl, err instanceof RangeError ? s.invalidDate : s.error);
    }
  });
}
