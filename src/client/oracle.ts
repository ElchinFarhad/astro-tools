import { CARDS, isCard, isTheme, type Card, type Theme } from '../lib/oracle';
import { $, esc, readData } from './dom';
import { track } from './track';
import { renderShare, type ShareStrings } from './share';
import { oracleImage } from './card-image';
import { Sparks } from './sparks';

type CardText = { name: string; idea: string; prompt: string; action: string } & Record<Theme, string>;
interface Data {
  base: string;
  s: Record<string, string> & { whispers: string[] };
  share: ShareStrings & { heading: string };
  themes: Record<Theme, string>;
  art: Record<Card, string>;
  deck: Record<Card, CardText>;
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/**
 * Gentle mode: when the device asks for reduced motion (iOS Reduce Motion, Android
 * "Remove animations", and many Android battery savers), nothing flies, turns or
 * shakes; the ritual keeps its pacing, glow, twinkles and fades instead.
 */
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const EASE = 'cubic-bezier(.45,.05,.25,1)';

/** Five different cards, uniformly at random. */
function deal(): Card[] {
  const pool = [...CARDS];
  const r = new Uint32Array(pool.length);
  crypto.getRandomValues(r);
  for (let i = pool.length - 1; i > 0; i--) { const j = r[i] % (i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, 5);
}

const centre = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

export function initOracle() {
  const data = readData<Data>('or-data');
  const s = data.s;
  const themeStep = $('or-step-theme');
  const stage = $('or-stage');
  const whisperEl = $('or-whisper');
  const pile = stage.querySelector<HTMLElement>('.or-pile')!;
  const pileCards = [...pile.querySelectorAll<HTMLElement>('.or-pc')];
  const cardsWrap = stage.querySelector<HTMLElement>('.or-cards')!;
  const shuffleBtn = $<HTMLButtonElement>('or-shuffle');
  const out = $('or-result');
  const shared = $('or-shared');
  const themeBtns = [...document.querySelectorAll<HTMLButtonElement>('.or-theme')];
  const cardBtns = [...cardsWrap.querySelectorAll<HTMLButtonElement>('.or-card')];
  const calm = reduced();
  stage.classList.toggle('calm', calm);
  const sparks = new Sparks(stage.querySelector('canvas')!, calm);
  let theme: Theme = 'general';
  let dealt: Card[] = deal();
  let revealed: Card | null = null;
  let busy = false;
  let run = 0; // bumps on every restart, so an old sequence stops where it is

  const art = (c: Card) => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${data.art[c]}"/></svg>`;
  /** Stage coordinates of an element's centre, for the particle canvas. */
  const local = (el: Element) => { const a = centre(el), b = stage.getBoundingClientRect(); return { x: a.x - b.left, y: a.y - b.top }; };

  function whisper(text: string) {
    whisperEl.classList.remove('is-in');
    void whisperEl.offsetWidth;
    whisperEl.textContent = text;
    whisperEl.classList.add('is-in');
  }

  const pileBase = (k: number) => `translate(${-k * 0.7}px, ${-k * 0.9}px)`;

  /** Two riffles and a cut, with the deck coming back square each time. */
  async function shuffleDeck(my: number) {
    if (calm) {
      // The deck glows and dims three times instead of being riffled.
      await pile.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.6) drop-shadow(0 0 28px rgb(243 220 164 / .8))' }, { filter: 'brightness(1)' }],
        { duration: 900, iterations: 3, easing: 'ease-in-out' }).finished;
      return;
    }
    const n = pileCards.length;
    for (let pass = 0; pass < 3 && my === run; pass++) {
      const flip = pass % 2 ? -1 : 1;
      const anims = pileCards.map((el, k) => {
        const side = (k % 2 ? 1 : -1) * flip;
        const lift = pass === 2 ? (k >= n - 5 ? -70 : 0) : 0;
        const mid = pass === 2
          ? `${pileBase(k)} translate(${k >= n - 5 ? 46 : -10}px, ${lift}px) rotate(${k >= n - 5 ? 10 : -4}deg)`
          : `${pileBase(k)} translate(${side * (62 + (k % 3) * 8)}px, ${-6 - k}px) rotate(${side * (9 + (k % 4) * 2)}deg)`;
        return el.animate([{ transform: pileBase(k) }, { transform: mid, offset: 0.45 }, { transform: pileBase(k) }],
          { duration: 760, delay: (pass === 2 ? (n - k) : k) * 22, easing: EASE });
      });
      await Promise.all(anims.map((a) => a.finished));
    }
  }

  /** The five cards fly out of the deck into a fan. */
  async function spread() {
    const from = centre(pile);
    await pile.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.85)' }], { duration: calm ? 400 : 260, fill: 'forwards' }).finished;
    pile.hidden = true;
    cardsWrap.hidden = false;
    if (calm) {
      await Promise.all(cardBtns.map((b, i) => b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: i * 180, fill: 'backwards' }).finished));
      return;
    }
    await Promise.all(cardBtns.map((b, i) => {
      const c = centre(b);
      return b.animate([
        { transform: `translate(${from.x - c.x}px, ${from.y - c.y}px) rotate(${(i - 2) * -8}deg) scale(.9)`, opacity: 0 },
        { opacity: 1, offset: 0.25 },
        { transform: 'none', opacity: 1 },
      ], { duration: 820, delay: i * 110, easing: 'cubic-bezier(.2,.8,.25,1.1)', fill: 'backwards' }).finished;
    }));
  }

  /** The five cards gather back into the deck (the reverse of spread). */
  async function gather() {
    if (!cardsWrap.hidden) {
      const to = centre(pile.hidden ? cardsWrap : pile);
      if (calm) await Promise.all(cardBtns.map((b) => b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).finished));
      else await Promise.all(cardBtns.map((b, i) => {
        const c = centre(b);
        return b.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${to.x - c.x}px, ${to.y - c.y}px) rotate(${(i - 2) * 6}deg) scale(.9)`, opacity: 0 }],
          { duration: 520, delay: (4 - i) * 60, easing: EASE, fill: 'forwards' }).finished;
      }));
    }
    cardsWrap.hidden = true;
    clearCards();
    pile.getAnimations().forEach((a) => a.cancel());
    pile.hidden = false;
  }

  function clearCards() {
    cardBtns.forEach((b) => {
      b.getAnimations().forEach((a) => a.cancel());
      b.classList.remove('is-flipped', 'is-dim', 'is-chosen', 'is-alone');
      b.hidden = false;
      b.querySelector('.or-front')!.innerHTML = '';
    });
  }

  /** Cards are selectable unless a shuffle or a reveal is under way. */
  function setBusy(on: boolean) {
    busy = on;
    cardBtns.forEach((b) => { b.disabled = on; });
    shuffleBtn.disabled = on;
  }

  function setTheme(th: Theme) {
    theme = th;
    themeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.theme === th)));
  }

  /** A fresh spread: new random cards, nothing chosen, the general reading, no result. */
  function newReading() {
    run++;
    setTheme('general');
    revealed = null;
    dealt = deal();
    out.hidden = true;
    shared.hidden = true;
    themeStep.hidden = false;
    stage.hidden = false;
    history.replaceState(null, '', location.pathname + location.search);
    stage.classList.remove('is-shuffling', 'is-chosen', 'is-revealed');
    stage.classList.add('is-spread');
    pile.hidden = true;
    cardsWrap.hidden = false;
    clearCards();
    setBusy(false);
    shuffleBtn.hidden = false;
    whisper(s.focus);
  }

  /** Gather, riffle and lay out a new random spread; every card is selectable again afterwards. */
  async function shuffle() {
    if (busy) return;
    const my = ++run;
    setBusy(true);
    stage.classList.remove('is-spread');
    stage.classList.add('is-shuffling');
    const [w1, w2, w3] = s.whispers;
    whisper(w1);
    await gather(); if (my !== run) return;
    const p = local(pile);
    sparks.vortex(p.x, p.y, 2600);
    const riffle = shuffleDeck(my);
    await wait(900); if (my !== run) return;
    whisper(w2);
    await riffle; if (my !== run) return;
    dealt = deal();
    whisper(w3);
    await wait(400); if (my !== run) return;
    stage.classList.remove('is-shuffling');
    stage.classList.add('is-spread');
    await spread(); if (my !== run) return;
    setBusy(false);
    whisper(s.pickPrompt);
  }

  async function choose(i: number) {
    if (busy || revealed) return;
    const my = run;
    const c = dealt[i];
    const b = cardBtns[i];
    setBusy(true);
    stage.classList.remove('is-spread');
    stage.classList.add('is-chosen');
    whisper(s.reading);
    b.classList.add('is-chosen');
    b.querySelector('.or-front')!.innerHTML = `${art(c)}<span>${esc(data.deck[c].name)}</span>`;
    if (!calm) {
      const to = centre(cardsWrap), at = centre(b);
      const scale = Math.min(2.3, Math.max(1.3, 132 / b.offsetWidth));
      cardBtns.forEach((x, j) => {
        if (x === b) return;
        x.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(60px) rotate(${(j - i) * 6}deg) scale(.9)`, opacity: 0 }],
          { duration: 600, delay: Math.abs(j - i) * 60, easing: EASE, fill: 'forwards' });
      });
      b.animate([{ transform: 'none' }, { transform: `translate(${to.x - at.x}px, ${to.y - at.y - 8}px) scale(${scale})` }],
        { duration: 900, easing: EASE, fill: 'forwards' });
    } else {
      // Gentle mode: the others fade away, then the chosen card fades in alone at the centre.
      await Promise.all(cardBtns.filter((x) => x !== b).map((x) => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, fill: 'forwards' }).finished));
      if (my !== run) return;
      cardBtns.forEach((x) => { if (x !== b) x.hidden = true; });
      b.classList.add('is-alone');
      b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600 });
    }
    await wait(2100); if (my !== run) return;
    b.classList.add('is-flipped');
    await wait(380); if (my !== run) return;
    const p = local(b);
    sparks.burst(p.x, p.y, 120);
    stage.classList.add('is-revealed');
    whisper(data.deck[c].idea);
    revealed = c;
    shuffleBtn.hidden = true;
    await wait(900); if (my !== run) return;
    showResult(theme, c);
    track('umay_card', 'oracle');
    out.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }

  function showResult(th: Theme, c: Card, fromLink = false) {
    const d = data.deck[c];
    const url = `${location.origin}${location.pathname}#${th}-${c}`;
    history.replaceState(null, '', `#${th}-${c}`);
    out.innerHTML = `
      <h2>${esc(th === 'general' ? s.yourCardGeneral : s.yourCard.replace('{theme}', data.themes[th].toLocaleLowerCase(document.documentElement.lang)))}</h2>
      <div class="or-reveal${fromLink ? '' : ' no-face'}">
        ${fromLink ? `<div class="or-face">${art(c)}<span>${esc(d.name)}</span></div>` : ''}
        <div class="or-text">
          <p class="or-name">${esc(d.name)}</p>
          <p class="or-idea">${esc(d.idea)}</p>
          <p>${esc(d[th])}</p>
          <h3>${esc(s.reflectH)}</h3><p class="or-q">${esc(d.prompt)}</p>
          <h3>${esc(s.actionH)}</h3><p>${esc(d.action)}</p>
        </div>
      </div>
      <div class="or-actions">
        <button type="button" class="btn" data-act="new">${esc(fromLink ? s.drawOwn : s.again)}</button>
      </div>
      <h3 class="share-h">${esc(s.shareH)}</h3>
      <div class="share" id="or-share"></div>`;
    out.hidden = false;
    out.classList.remove('is-in'); void out.offsetWidth; out.classList.add('is-in');
    renderShare($('or-share'), {
      from: 'oracle',
      url, title: s.title, strings: data.share, fileName: `umay-${c}.png`,
      text: s.shareText.replace('{card}', d.name).replace('{theme}', data.themes[th]),
      image: () => oracleImage({ base: data.base, kicker: data.themes[th], name: d.name, art: data.art[c], message: d[th], cta: s.title, url: location.host }),
    });
    out.querySelector('[data-act="new"]')?.addEventListener('click', () => {
      newReading();
      stage.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
      shuffleBtn.focus({ preventScroll: true });
    });
  }

  // The topic is optional and can change at any moment; after a reveal it re-reads the same card.
  themeBtns.forEach((b) => b.addEventListener('click', () => {
    setTheme(b.dataset.theme as Theme);
    if (revealed && !out.hidden) showResult(theme, revealed);
  }));
  shuffleBtn.addEventListener('click', () => void shuffle());
  cardBtns.forEach((b, i) => b.addEventListener('click', () => void choose(i)));

  // A trail of light follows the pointer over the stage.
  if (sparks) {
    let last = 0;
    stage.addEventListener('pointermove', (e) => {
      const now = performance.now();
      if (now - last < 28) return;
      last = now;
      const r = stage.getBoundingClientRect();
      sparks.trail(e.clientX - r.left, e.clientY - r.top);
    });
  }

  // A shared link (#love-lantern) shows that card directly.
  const [th, c] = location.hash.slice(1).split('-');
  if (th && c && isTheme(th) && isCard(c)) {
    shared.textContent = s.sharedNote;
    shared.hidden = false;
    themeStep.hidden = true;
    stage.hidden = true;
    setTheme(th);
    showResult(th, c, true);
  } else newReading();
}
