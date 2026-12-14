import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fold, shardKey } from '../src/lib/fold';
import { cityName, matchPlaces, regionName, type CityRow } from '../src/lib/places';

const shard = (q: string): CityRow[] => JSON.parse(readFileSync(`public/cities/${shardKey(q)}.json`, 'utf8'));
/** The first suggestion the page would show for this text. */
const first = (q: string) => matchPlaces(shard(q), q)[0];

describe('place search folding', () => {
  it('folds Turkish and Azerbaijani letters', () => {
    expect(fold('Bakı')).toBe('baki');
    expect(fold('Gəncə')).toBe('gence');
    expect(fold('Şanlıurfa')).toBe('sanliurfa');
    expect(fold('İzmir')).toBe('izmir');
    expect(shardKey('İstanbul')).toBe('is');
    expect(shardKey('Ö')).toBe('_');
  });
  it('transliterates Cyrillic so Russian names share the Latin shards', () => {
    expect(fold('Москва')).toBe('moskva');
    expect(fold('Санкт-Петербург')).toBe('sankt-peterburg');
    expect(shardKey('Новосибирск')).toBe('no');
  });
});

describe('place data (public/cities, from GeoNames cities15000)', () => {
  it.each([
    ['Bakı', 'AZ', 'Asia/Baku'], ['Baku', 'AZ', 'Asia/Baku'], ['Gəncə', 'AZ', 'Asia/Baku'], ['Sumqayıt', 'AZ', 'Asia/Baku'],
    ['İstanbul', 'TR', 'Europe/Istanbul'], ['İzmir', 'TR', 'Europe/Istanbul'], ['Şanlıurfa', 'TR', 'Europe/Istanbul'],
    ['Roma', 'IT', 'Europe/Rome'], ['Rome', 'IT', 'Europe/Rome'], ['Milano', 'IT', 'Europe/Rome'], ['Napoli', 'IT', 'Europe/Rome'],
    ['London', 'GB', 'Europe/London'], ['Londra', 'GB', 'Europe/London'],
    ['Москва', 'RU', 'Europe/Moscow'], ['Новосибирск', 'RU', 'Asia/Novosibirsk'], ['Лондон', 'GB', 'Europe/London'],
  ])('%s: first suggestion is in %s, %s', (q, cc, tz) => {
    const r = first(q);
    expect(r, q).toBeDefined();
    expect(r[2]).toBe(cc);
    expect(r[6]).toBe(tz);
  });
  it('own names rank above other names ("King" → Kingston, not Brooklyn/Kings County)', () => {
    const rows = matchPlaces(shard('King'), 'King');
    expect(rows[0][0].startsWith('King')).toBe(true);
    expect(rows.findIndex((r) => r[0] === 'Brooklyn')).not.toBe(0);
  });
  it('the page language prefers its own country ("Gən" on the az page → Gəncə)', () => {
    expect(matchPlaces(shard('Gən'), 'Gən', 'AZ')[0][0]).toBe('Ganja');
    expect(matchPlaces(shard('Gen'), 'Gen', 'IT')[0][0]).toBe('Genoa');
    expect(matchPlaces(shard('Bak'), 'Bak', 'TR')[0][2]).toBe('TR');
  });
  it('short prefixes list the biggest places first, at most 8', () => {
    const rows = matchPlaces(shard('Is'), 'Is');
    expect(rows.length).toBe(8);
    expect(rows[0][0]).toBe('Istanbul');
    expect(matchPlaces(shard('x'), 'x')).toEqual([]);
  });
  it('shows names in the page language, falling back to the GeoNames default', () => {
    const milan = first('Milano');
    expect([cityName(milan, 'it'), regionName(milan, 'it')]).toEqual(['Milano', 'Lombardia']);
    expect(cityName(milan, 'en')).toBe('Milan');
    expect(cityName(first('London'), 'tr')).toBe('Londra');
    expect(cityName(first('Baku'), 'az')).toBe('Bakı');
    expect(cityName(first('Moscow'), 'ru')).toBe('Москва');
    expect(cityName(first('Рим'), 'ru')).toBe('Рим');
    expect(cityName(first('Gəncə'), 'az')).toBe('Gəncə');
    // No historical Italian exonyms for Turkish places
    expect(cityName(first('İzmir'), 'it')).toBe('İzmir');
  });
  it('coordinates are plausible (Rome ≈ 41.9 N, 12.5 E)', () => {
    const r = first('Roma');
    expect(r[4]).toBeCloseTo(41.9, 0);
    expect(r[5]).toBeCloseTo(12.5, 0);
  });
});
