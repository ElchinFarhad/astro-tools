import { compare } from '../lib/compat';
import { SIGNS, type Sign } from '../lib/zodiac';
import { $, esc, readData } from './dom';
import { track } from './track';
import { renderShare, type ShareStrings } from './share';
import { loadSigns } from './saved';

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
  invite: Record<string, string>;
  share: ShareStrings;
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

  initInvite(data, glyph);

  // A link like #ariete-bilancia preselects and shows a pair.
  const bySlug = new Map(SIGNS.map((sg) => [data.signs[sg].slug, sg] as const));
  const [ha, hb] = decodeURIComponent(location.hash.slice(1)).split('-').map((x) => bySlug.get(x));
  if (ha && hb) { aEl.value = ha; bEl.value = hb; render(ha, hb); }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const a = aEl.value as Sign, b = bEl.value as Sign;
    history.replaceState(null, '', `#${data.signs[a].slug}-${data.signs[b].slug}`);
    render(a, b);
    track('umay_tool', 'compatibility');
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}

const isSign = (x: string | null): x is Sign => !!x && (SIGNS as readonly string[]).includes(x);
const pairKey = (a: Sign, b: Sign) => (SIGNS.indexOf(a) <= SIGNS.indexOf(b) ? `${a}-${b}` : `${b}-${a}`);

/**
 * Friend invitations. The link carries only the inviter's sign and, if they typed it, a first name,
 * in the #fragment (never sent to the server): #invite=leo&n=Ayla.
 */
function initInvite(data: Data, glyph: (s: Sign) => string) {
  const v = data.invite;
  const q = new URLSearchParams(location.hash.slice(1));
  const saved = loadSigns();
  const signEl = $<HTMLSelectElement>('iv-sign');
  const nameEl = $<HTMLInputElement>('iv-name');
  const ivOut = $('iv-result');
  const from = q.get('from');
  if (isSign(from)) signEl.value = from;
  else if (saved) signEl.value = saved.sun;
  if (saved) $<HTMLSelectElement>('cp-a').value = saved.sun;

  // Someone invited this visitor: let them pick their sign and go to the pair guide.
  const inviter = q.get('invite');
  if (isSign(inviter)) {
    const nm = (q.get('n') ?? '').trim().slice(0, 24);
    const box = $('cp-invited');
    const hash = (mine: Sign) => `#${new URLSearchParams({ with: inviter, ...(nm ? { n: nm } : {}) })}`;
    box.innerHTML = `
      <h2>${esc(nm ? fill(v.invitedH, { name: nm }) : v.invitedHAnon)}</h2>
      <p>${esc(fill(v.invitedText, { sign: data.signs[inviter].name }))}</p>
      <p class="invited-label" id="iv-choose">${esc(v.chooseYours)}</p>
      <ul class="sign-pick invited-signs" aria-labelledby="iv-choose">${SIGNS.map((mine) => `
        <li><a href="${data.pairs[pairKey(inviter, mine)]}${hash(mine)}">${glyph(mine)}${esc(data.signs[mine].name)}</a></li>`).join('')}
      </ul>`;
    box.hidden = false;
    $<HTMLSelectElement>('cp-b').value = inviter;
    return;
  }

  $<HTMLFormElement>('iv-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const sign = signEl.value as Sign;
    const nm = nameEl.value.trim().slice(0, 24);
    const url = `${location.origin}${location.pathname}#${new URLSearchParams({ invite: sign, ...(nm ? { n: nm } : {}) })}`;
    ivOut.innerHTML = `<p>${esc(v.inviteReady)}</p><div class="share" id="iv-share"></div>`;
    ivOut.hidden = false;
    track('umay_invite', 'compatibility');
    renderShare($('iv-share'), {
      from: 'invite', url, title: v.title, strings: data.share,
      text: nm ? fill(v.inviteShareName, { name: nm, sign: data.signs[sign].name }) : fill(v.inviteShareAnon, { sign: data.signs[sign].name }),
    });
  });
}
