import { CARDS, THEMES, isCard, isTheme, type Card, type Theme } from '../lib/oracle';
import { $, esc, readData } from './dom';
import { renderShare, type ShareStrings } from './share';
import { oracleImage } from './card-image';

interface CardText { name: string; idea: string; prompt: string; action: string; love: string; career: string; friendship: string; growth: string }
interface Data {
  base: string;
  s: Record<string, string>;
  share: ShareStrings & { heading: string };
  themes: Record<Theme, string>;
  art: Record<Card, string>;
  deck: Record<Card, CardText>;
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Five different cards, uniformly at random. */
function deal(): Card[] {
  const pool = [...CARDS];
  const r = new Uint32Array(pool.length);
  crypto.getRandomValues(r);
  for (let i = pool.length - 1; i > 0; i--) { const j = r[i] % (i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, 5);
}

export function initOracle() {
  const data = readData<Data>('or-data');
  const s = data.s;
  const themeStep = $('or-step-theme');
  const table = $('or-table');
  const out = $('or-result');
  const shared = $('or-shared');
  const themeBtns = [...document.querySelectorAll<HTMLButtonElement>('.or-theme')];
  const cardBtns = [...document.querySelectorAll<HTMLButtonElement>('.or-card')];
  let theme: Theme | null = null;
  let dealt: Card[] = [];

  const art = (c: Card) => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${data.art[c]}"/></svg>`;

  function reset() {
    cardBtns.forEach((b) => { b.classList.remove('is-flipped', 'is-dim'); b.disabled = false; b.querySelector('.or-front')!.innerHTML = ''; });
    out.hidden = true;
  }

  function startTable(th: Theme) {
    theme = th;
    themeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.theme === th)));
    reset();
    dealt = deal();
    table.hidden = false;
    table.classList.remove('is-dealing'); void table.offsetWidth; table.classList.add('is-dealing');
    if (!reduced()) table.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function showResult(th: Theme, c: Card, fromLink = false) {
    const d = data.deck[c];
    const url = `${location.origin}${location.pathname}#${th}-${c}`;
    history.replaceState(null, '', `#${th}-${c}`);
    out.innerHTML = `
      <h2>${esc(s.yourCard.replace('{theme}', data.themes[th].toLocaleLowerCase(document.documentElement.lang)))}</h2>
      <div class="or-reveal">
        <div class="or-face">${art(c)}<span>${esc(d.name)}</span></div>
        <div class="or-text">
          <p class="or-idea">${esc(d.idea)}</p>
          <p>${esc(d[th])}</p>
          <h3>${esc(s.reflectH)}</h3><p class="or-q">${esc(d.prompt)}</p>
          <h3>${esc(s.actionH)}</h3><p>${esc(d.action)}</p>
        </div>
      </div>
      <div class="or-actions">
        ${fromLink ? `<button type="button" class="btn" data-act="own">${esc(s.drawOwn)}</button>`
          : `<button type="button" class="btn" data-act="again">${esc(s.again)}</button>
             <button type="button" class="btn btn-outline" data-act="theme">${esc(s.changeTheme)}</button>`}
      </div>
      <h3 class="share-h">${esc(s.shareH)}</h3>
      <div class="share" id="or-share"></div>`;
    out.hidden = false;
    renderShare($('or-share'), {
      url, title: s.title, strings: data.share, fileName: `umay-${c}.png`,
      text: s.shareText.replace('{card}', d.name).replace('{theme}', data.themes[th]),
      image: () => oracleImage({ base: data.base, kicker: data.themes[th], name: d.name, art: data.art[c], message: d[th], cta: s.title, url: location.host }),
    });
    out.querySelector('[data-act="again"]')?.addEventListener('click', () => startTable(th));
    out.querySelector('[data-act="theme"]')?.addEventListener('click', () => {
      reset(); table.hidden = true; history.replaceState(null, '', location.pathname);
      themeBtns.find((b) => b.dataset.theme === th)?.focus();
    });
    out.querySelector('[data-act="own"]')?.addEventListener('click', () => {
      shared.hidden = true; out.hidden = true; themeStep.hidden = false;
      history.replaceState(null, '', location.pathname); themeBtns[0].focus();
    });
  }

  themeBtns.forEach((b) => b.addEventListener('click', () => startTable(b.dataset.theme as Theme)));

  cardBtns.forEach((b, i) => b.addEventListener('click', () => {
    if (!theme) return;
    const c = dealt[i];
    b.querySelector('.or-front')!.innerHTML = `${art(c)}<span>${esc(data.deck[c].name)}</span>`;
    cardBtns.forEach((x) => { x.disabled = true; if (x !== b) x.classList.add('is-dim'); });
    b.classList.add('is-flipped');
    const th = theme;
    setTimeout(() => { showResult(th, c); out.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); }, reduced() ? 0 : 900);
  }));

  // A shared link (#love-lantern) shows that card directly.
  const [th, c] = location.hash.slice(1).split('-');
  if (th && c && isTheme(th) && isCard(c)) {
    shared.textContent = s.sharedNote;
    shared.hidden = false;
    themeStep.hidden = true;
    showResult(th, c, true);
  }
  void THEMES;
}
