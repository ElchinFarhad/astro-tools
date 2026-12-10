import { compare } from '../lib/compat';
import { SIGNS, type Sign } from '../lib/zodiac';
import { $, esc, readData } from './dom';

interface Data {
  s: Record<string, string>;
  distances: string[];
  polarity: Record<string, string>;
  aspects: Record<string, string>;
  aspectText: Record<string, string>;
  elementText: Record<string, string>;
  modalityText: Record<string, string>;
  elements: Record<string, string>;
  modalities: Record<string, string>;
  signs: Record<Sign, { name: string; glyph: string; el: string; slug: string }>;
  pairs: Record<string, string>;
}

const fill = (tpl: string, v: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);

export function initCompat() {
  const data = readData<Data>('cp-data');
  const s = data.s;
  const form = $<HTMLFormElement>('cp-form');
  const aEl = $<HTMLSelectElement>('cp-a');
  const bEl = $<HTMLSelectElement>('cp-b');
  const out = $('cp-result');
  const glyph = (sg: Sign) =>
    `<svg class="glyph-${data.signs[sg].el}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${data.signs[sg].glyph}"/></svg>`;
  const both = (pair: string, names: Record<string, string>) => {
    const [x, y] = pair.split('-');
    return fill(s.pairValue, { a: names[x], b: names[y] });
  };

  function render(a: Sign, b: Sign) {
    const c = compare(a, b);
    const [x, y] = SIGNS.indexOf(a) <= SIGNS.indexOf(b) ? [a, b] : [b, a];
    const page = data.pairs[`${x}-${y}`];
    out.innerHTML = `
      <p class="big pair-big">${glyph(a)}${esc(fill(s.resultHeading, { a: data.signs[a].name, b: data.signs[b].name }))}${a !== b ? glyph(b) : ''}</p>
      <dl class="facts">
        <div><dt>${esc(s.aspectLabel)}</dt><dd>${esc(data.aspects[c.aspect])} (${esc(data.distances[c.distance])})</dd></div>
        <div><dt>${esc(s.elementsLabel)}</dt><dd>${esc(both(c.elements, data.elements))}</dd></div>
        <div><dt>${esc(s.modalitiesLabel)}</dt><dd>${esc(both(c.modalities, data.modalities))}</dd></div>
        <div><dt>${esc(s.polarityLabel)}</dt><dd>${esc(data.polarity[c.polarity])}</dd></div>
      </dl>
      <p>${esc(data.aspectText[c.aspect])}</p>
      <p>${esc(data.elementText[c.elements])}</p>
      <p>${esc(data.modalityText[c.modalities])}</p>
      ${page ? `<p><a class="cta-check" href="${page}">${esc(fill(s.fullPage, { a: data.signs[x].name, b: data.signs[y].name }))}</a></p>` : ''}
      <p class="small">${esc(s.noScore)}</p>`;
    out.hidden = false;
  }

  // A link like #ariete-bilancia preselects and shows a pair.
  const bySlug = new Map(SIGNS.map((sg) => [data.signs[sg].slug, sg] as const));
  const [ha, hb] = decodeURIComponent(location.hash.slice(1)).split('-').map((x) => bySlug.get(x));
  if (ha && hb) { aEl.value = ha; bEl.value = hb; render(ha, hb); }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const a = aEl.value as Sign, b = bEl.value as Sign;
    history.replaceState(null, '', `#${data.signs[a].slug}-${data.signs[b].slug}`);
    render(a, b);
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}
