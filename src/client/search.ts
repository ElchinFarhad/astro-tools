/** Site search boxes (header menu and home page): results appear as you type; Enter opens the first one. */
import { search, type SearchIndex } from '../lib/search';
import { esc } from './dom';

const indexes = new Map<string, Promise<SearchIndex>>();
const load = (url: string) => {
  let p = indexes.get(url);
  if (!p) {
    p = fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<SearchIndex>; });
    p.catch(() => indexes.delete(url)); // a failed load is tried again on the next key press
    indexes.set(url, p);
  }
  return p;
};

export function initSearch() {
  document.querySelectorAll<HTMLFormElement>('form.site-search').forEach((form) => {
    const input = form.querySelector('input')!;
    const list = form.querySelector<HTMLUListElement>('.search-results')!;
    const status = form.querySelector<HTMLElement>('.search-status')!;
    const { index = '', none = '', count = '' } = form.dataset;
    const links = () => [...list.querySelectorAll('a')];
    form.hidden = false;

    const show = async () => {
      const q = input.value.trim();
      if (q.length < 2) { list.hidden = true; list.innerHTML = ''; status.textContent = ''; return; }
      const ix = await load(index);
      if (q !== input.value.trim()) return; // typed on while the index was loading
      const found = search(ix, q);
      list.innerHTML = found.map((e) => `<li><a href="${esc(e.u)}"><strong>${esc(e.t)}</strong>${e.d ? `<span>${esc(e.d)}</span>` : ''}</a></li>`).join('');
      list.hidden = !found.length;
      status.textContent = found.length ? count.replace('{n}', String(found.length)) : none;
      status.classList.toggle('visually-hidden', found.length > 0);
    };
    const refresh = () => show().catch(() => { /* offline: the links around the box still work */ });

    input.addEventListener('focus', () => { load(index).catch(() => {}); }, { once: true });
    input.addEventListener('input', refresh);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      await refresh();
      links()[0]?.click();
    });
    form.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && input.value) { e.stopPropagation(); input.value = ''; refresh(); input.focus(); return; }
      const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (!step || !links().length) return;
      e.preventDefault();
      const all: HTMLElement[] = [input, ...links()];
      all[(all.indexOf(document.activeElement as HTMLElement) + step + all.length) % all.length].focus();
    });
  });
}
