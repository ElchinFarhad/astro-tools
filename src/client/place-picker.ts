/**
 * Birthplace combobox over the city shards in public/cities/ (ARIA 1.2 pattern:
 * focus stays in the input, aria-activedescendant moves). Each option shows
 * city, region and country; picking one gives its coordinates and IANA time zone,
 * so visitors never choose a time zone themselves. Used by the rising-sign and
 * sign-finder pages.
 */
import { fold, shardKey, squash } from '../lib/fold';
import { HOME_COUNTRY, cityName, matchPlaces, regionName, type CityRow } from '../lib/places';
import type { Place } from '../lib/rising';

export interface PickedPlace extends Place { label: string }

const shards = new Map<string, Promise<CityRow[]>>();
function loadShard(key: string): Promise<CityRow[]> {
  let p = shards.get(key);
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/cities/${key}.json`).then((r) => {
      if (r.status === 404) return [];
      if (!r.ok) throw new Error(`cities ${key}: ${r.status}`);
      return r.json() as Promise<CityRow[]>;
    });
    p.catch(() => shards.delete(key)); // let a later keystroke retry
    shards.set(key, p);
  }
  return p;
}

interface Options {
  input: HTMLInputElement;
  list: HTMLUListElement;
  status: HTMLElement;
  /** Prefix for option ids, unique on the page. */
  idPrefix: string;
  strings: { placeLoading: string; placeNone: string; placeError: string };
  /** Country names in the page's language, by ISO code. */
  countries: Record<string, string>;
  onPick?: (place: PickedPlace) => void;
  /** The visitor started editing after a place was picked. */
  onClear?: (previous: PickedPlace) => void;
}

export function placePicker(o: Options) {
  const { input, list, status, strings } = o;
  const country = (cc: string) => o.countries[cc] ?? cc;
  const lang = document.documentElement.lang;
  const city = (r: CityRow) => cityName(r, lang);
  const where = (r: CityRow) => {
    const region = regionName(r, lang);
    return [region && fold(region) !== fold(city(r)) ? region : '', country(r[2])].filter(Boolean).join(', ');
  };
  let chosen: PickedPlace | null = null;
  let options: CityRow[] = [];
  let active = -1;
  let seq = 0;
  let timer = 0;

  const setActive = (i: number) => {
    active = i;
    [...list.children].forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
    if (i >= 0) {
      const li = list.children[i] as HTMLElement;
      input.setAttribute('aria-activedescendant', li.id);
      li.scrollIntoView({ block: 'nearest' });
    } else input.removeAttribute('aria-activedescendant');
  };
  const close = () => {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    setActive(-1);
  };
  const choose = (i: number) => {
    const r = options[i];
    if (!r) return;
    chosen = { label: [city(r), where(r)].filter(Boolean).join(', '), lat: r[4], lon: r[5], tz: r[6] };
    input.value = chosen.label;
    status.textContent = '';
    close();
    o.onPick?.(chosen);
  };
  const render = (rows: CityRow[]) => {
    options = rows;
    list.replaceChildren(...rows.map((r, i) => {
      const li = document.createElement('li');
      li.id = `${o.idPrefix}-opt-${i}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      const name = document.createElement('span');
      name.textContent = city(r);
      const w = document.createElement('span');
      w.className = 'where';
      w.textContent = where(r);
      li.append(name, w);
      li.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus in the input
      li.addEventListener('click', () => choose(i));
      return li;
    }));
    list.hidden = rows.length === 0;
    input.setAttribute('aria-expanded', String(rows.length > 0));
    setActive(-1);
  };
  const search = async () => {
    const q = input.value.split(',')[0];
    const mine = ++seq;
    if (squash(q).length < 2) { render([]); status.textContent = ''; return; }
    status.textContent = strings.placeLoading;
    try {
      const rows = matchPlaces(await loadShard(shardKey(q)), q, HOME_COUNTRY[document.documentElement.lang]);
      if (mine !== seq) return; // a newer keystroke won
      render(rows);
      status.textContent = rows.length ? '' : strings.placeNone;
    } catch (err) {
      if (mine !== seq) return;
      console.error(err);
      render([]);
      status.textContent = strings.placeError;
    }
  };

  input.addEventListener('input', () => {
    if (chosen) { const prev = chosen; chosen = null; o.onClear?.(prev); }
    clearTimeout(timer);
    timer = window.setTimeout(search, 120);
  });
  input.addEventListener('keydown', (e) => {
    const open = !list.hidden && options.length > 0;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (open) setActive((active + 1) % options.length); else void search();
    } else if (e.key === 'ArrowUp' && open) {
      e.preventDefault();
      setActive(active <= 0 ? options.length - 1 : active - 1);
    } else if (e.key === 'Enter' && open) {
      e.preventDefault(); // pick the place, don't submit yet
      choose(active >= 0 ? active : 0);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      close();
    }
  });
  input.addEventListener('blur', () => close());

  return { chosen: () => chosen };
}
