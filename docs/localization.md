# Localization and daily horoscope

How UMAY's five languages are written and checked, and how the daily horoscope is put together.

## Where text lives

| What | File | Checked by |
|---|---|---|
| Interface strings, metadata, labels, FAQs | `src/i18n/<lang>.json` | `npm run check:i18n` (keys and `{placeholders}` match English) |
| Sign profiles | `src/content/<lang>/signs.json` | same |
| 78 pair guides | `src/content/<lang>/pairs.json` (edit one by one) | same |
| Daily horoscope passages | `src/content/<lang>/horoscope.json` | same, plus `tests/horoscope.test.ts` |
| UMAY Oracle cards (12 cards × name, idea, 4 theme messages, question, step) | `src/content/<lang>/oracle.json` | same, plus `tests/oracle.test.ts` |
| Big Three passages (Sun, Moon, rising × 12 signs) | `src/content/<lang>/bigthree.json` | same, plus `tests/oracle.test.ts` |
| Legal and about pages | `src/content/<lang>/*.md` | file must exist and not be empty |
| Terminology | `src/i18n/glossary.ts` (this page explains it) | `tests/localization.test.ts` |

Calculation code (`src/lib/`) never contains wording. Components and client scripts read strings from the files above, so the wording can change without touching the astronomy.

**Fallback.** There is none at runtime: every locale must have every key. A missing or empty key, a changed placeholder, or a string still identical to English (outside a short allowlist of names and loanwords) fails the build and the tests. A mixed-language page can't ship silently.

**Locale selection.** The URL decides the language (`/en/`, `/it/`, `/tr/`, `/az/`, `/ru/`). Only `/` picks one for you: first a language chosen earlier in the menu (the `umay_lang` cookie), then the visitor's country (Italy, San Marino and the Vatican: `it`; Turkey: `tr`; Azerbaijan: `az`; Russia, Belarus, Kazakhstan and Kyrgyzstan: `ru`), then the browser's languages, otherwise English. See `worker/locale.ts`.

**Dates and times.** Month and weekday names come from each dictionary. Times are shown in the visitor's own time zone; on the daily page the calculation moment is shown with the IANA zone and UTC offset (for example "Europe/Rome, UTC+1"). The underlying instant is never shifted.

**SEO.** Each page has a localized `<title>`, meta description and Open Graph image text, `<html lang>`, a self-referencing canonical, and `hreflang` links (plus `x-default`) to the same page in the other languages, also listed in the sitemap.

## Voice per language

- **ru**: contemporary Russian, the reader is addressed politely as *вы* (lower case). Sign and planet names are inserted in the nominative, so templates are built around them (*в знаке {sign}*, *{a} и {b}*). No Latin letters inside Cyrillic words.
- **az**: contemporary Azerbaijani, the reader is addressed as *siz*. Watch for Turkish leaking in (*burç*, *için*, *değil*, *yükselen*, *-iyor*): the tests reject these. Write short, spoken sentences and say who does what. Avoid calques from English:
  - *X-in himayəsində* for a ruler (write *Marsın idarə etdiyi Qoç*, *idarəçi planeti Veneradır*); *bürcü paylaşır* (*eyni bürcdəndir*); *bir uyğunluq görür* (*bu sevgi … dır*); *ilə əlaqələndirilir, kimi təsvir edilir* (*… bürcüdür*, *deyirlər ki …*); *məkan vermək* (*sıxmamaq*); *intensiv*, *harmoniya*, *rutin* (*güclü*, *ahəng*, *hər gün eyni iş*).
  - *əfsanə*, not *mif*; *xasiyyət*, not *xüsusiyyətlər*, for a person; *doğum saatı*, not *doğum vaxtı*; *yazın*, not *daxil edin*; *aralarında dörd addım var* for the distance between signs; *bugünkü* before a noun, *bu gün* on its own.
- **tr**: contemporary Turkish, friendly *sen*. No Azerbaijani letters or spellings (*ə*, *bürc*).
- **it**: natural Italian with *tu*, short sentences, established astrological terms; masculine generic agreement where unavoidable (*sei nato*).
- **en**: plain international English. English is one of five locales, not the source text to translate from.

Brand name **UMAY** stays the same everywhere.

## Terminology glossary

Preferred terms; use them in navigation, headings, metadata, labels and help text alike.

| Concept | en | it | tr | az | ru |
|---|---|---|---|---|---|
| zodiac sign | zodiac sign, sign | segno zodiacale, segno | burç | bürc | знак зодиака, знак |
| horoscope | horoscope | oroscopo | burç yorumu | ulduz falı | гороскоп |
| daily horoscope | daily horoscope | oroscopo del giorno | günlük burç yorumu | gündəlik ulduz falı | гороскоп на сегодня |
| weekly / monthly horoscope | not offered | non offerto | sunulmuyor | təqdim olunmur | не предлагается |
| birth / natal chart | birth chart | tema natale | doğum haritası | doğum xəritəsi | натальная карта |
| rising sign / ascendant | rising sign (ascendant) | ascendente | yükselen burç | yüksələn bürc | асцендент (восходящий знак) |
| ruling planet | ruling planet | pianeta governatore | yönetici gezegen | idarəçi planet | планета-управитель |
| planetary position | position | posizione | konum | mövqe | положение |
| planetary transit (sign change) | enters (sign) | entra in (segno) | (burcuna) geçiş | (bürcünə) keçid | входит в знак (из знака в знак) |
| retrograde motion | retrograde | moto retrogrado, retrogrado | retro, geri hareket | retroqrad hərəkət | ретроградное движение, ретроградный |
| astrological house | house, solar house | casa, casa solare | ev, güneş evi | ev, günəş evi | дом, солнечный дом |
| Moon phase | Moon phase | fase lunare | Ay evresi | Ay fazası | фаза Луны |
| new moon / full moon | new moon / full moon | luna nuova / luna piena | yeni ay / dolunay | yeni ay / bədirlənmiş ay | новолуние / полнолуние |
| zodiac compatibility | compatibility | compatibilità | burç uyumu | bürclərin uyğunluğu | совместимость |
| elements | Fire, Earth, Air, Water | Fuoco, Terra, Aria, Acqua | Ateş, Toprak, Hava, Su | Od, Torpaq, Hava, Su | Огонь, Земля, Воздух, Вода |
| qualities | cardinal, fixed, mutable | cardinale, fisso, mobile | öncü, sabit, değişken | kardinal, sabit, dəyişkən | кардинальный, фиксированный, мутабельный |
| aspects | sextile, square, trine, quincunx, opposition | sestile, quadratura, trigono, quinconce, opposizione | sekstil, kare, üçgen, quincunx, karşıtlık | sekstil, kvadrat, trin, kvinkunks, oppozisiya | секстиль, квадрат, трин, квинкунс, оппозиция |

**Avoid** (enforced by `tests/localization.test.ts` from `src/i18n/glossary.ts`):

- **it**: *pianeta dominante* or *pianeta guida* (use *pianeta governatore*); *oroscopo giornaliero* (use *oroscopo del giorno*); Turkish or Azerbaijani letters.
- **tr**: *fal* (it means fortune-telling; use *burç yorumu*); Azerbaijani *ə*, *bürc*, *ulduz*.
- **az**: Turkish forms *burç*, *yükselen*, *gezegen*, *yorum*, *için*, *değil*, *çok*, *şimdi*, *gibi*, *bugün*, *haritası*, present tense *-iyor*; *tam Ay* for the full moon (it's *bədirlənmiş ay*; *tam Ay tutulması* means a total lunar eclipse and is correct).
- **ru**: *планета-правитель*, *правящая планета* (use *планета-управитель*); *ежедневный гороскоп* (use *гороскоп на сегодня*); *гадание*; Turkish or Azerbaijani letters; Latin letters mixed into a Cyrillic word.
- **all**: presenting the horoscope as a prediction, certainty ("will happen"), fear, or medical, legal or financial advice.

Accepted loanwords that equal English: *Mars*, *Saturn* (az), *Metal*, *Element*, *yin/yang*, *quincunx* (tr, as used by Turkish astrologers), *Home* and *Cookie policy* (it).

## The daily page: two separate parts

**Today's sky** shows only computed values:

- the sign of the Sun, Moon and eight planets;
- the Moon's phase and percentage lit;
- retrograde status;
- the next sign change or station of each body;
- the day's events;
- the upcoming sign changes, phases and eclipses.

It also shows the calculation moment with time zone and UTC offset. The source is `src/data/sky/<year>.json`, precomputed for 2020–2040 with astronomy-engine (tropical zodiac) by `scripts/gen-sky-events.ts` and checked against independent ephemerides in `tests/sky-events.test.ts`. Before 2020, or if the data fails to load, the page shows a localized message and clears every value. It never shows stale or made-up numbers.

**Future dates are refused.** The daily page covers today and past days only. The date picker's `max` is the visitor's local today (built from local date parts, never `toISOString()`, which would shift to UTC), the "next day" button is disabled on today, and any later date typed in is rejected with `today.futureError` and no values. There is no date URL parameter; the hash only picks the sign. "Coming up" still lists genuine upcoming sky events.

**Your daily horoscope** is interpretation, labelled as such on the page with one short disclaimer (`today.horoscopeNote`).

### Method (internal only)

This section is for developers and editors. **Do not explain it on the site**: visitors see the reading and the short disclaimer, never how passages are chosen (owner's rule).

Sun-sign astrology with solar houses: the reader's sign is the 1st house, the next sign the 2nd, and so on. `src/lib/horoscope.ts` turns the computed sky into a pick, and the pick selects fixed passages from `src/content/<lang>/horoscope.json`:

| Section | Chosen by | Passages |
|---|---|---|
| Overall outlook | Moon's solar house | 12 |
| | + how far into its stay in that sign the Moon is (first, middle or last third, from the real ingress times) | 3 |
| | + the weekday's traditional planetary ruler (Sunday Sun … Saturday Saturn), in the visitor's calendar | 7 |
| | + planets in your sign, your ruling planet's sign and house, the busiest house | existing per-sign lines |
| Love and relationships | Venus's solar house | 12 |
| | + Moon's element | 4 |
| | + Venus retrograde | 1 |
| | + planets in your opposite sign | |
| Work and career | Mars's solar house | 12 |
| | + Moon's modality | 3 |
| | + Mercury retrograde | 1 |
| Money and practical matters | Jupiter's solar house | 12 |
| | + Moon phase | 8 |
| Mood and wellbeing | Moon's sign | 12 |
| | + Moon's aspect to your sign, or the Moon in your sign | 6 + 1 |
| | + Moon phase | 8 |
| A thought for today | Moon's solar house | 12 |

Under the sections, "What each planet is doing for you" gives one line per planet for the house it occupies, plus a note while it is retrograde.

The passages are fixed text, written in advance for each language rather than translated sentence by sentence. They were drafted with an AI writing assistant (Claude) and still need a native-speaker review. Nothing is generated at view time: the same sign and moment always give the same reading.

### Limitations

- Sun sign only, not a personal birth chart. Everyone with the same sign sees the same reading on the same day.
- The Moon changes sign about every 2½ days, Venus and Mercury every few weeks, Mars every 6–7 weeks and Jupiter yearly. So the reflection stays the same for 2–3 days and the money and love openings change slowly. The weekday line and the Moon-stage line change the overall outlook every day; `tests/horoscope.test.ts` checks that no sign gets the same overall outlook on two consecutive days, that a month never repeats a whole reading and that all 12 signs differ on any day.
- For reflection and entertainment. No predictions of events, no medical, legal or financial advice. Passages use "may", "can" and "traditionally", never certainty or fear.

### Editing

Edit a passage in place in each language; keep the same keys and the 12/8/7/4/3 counts. Write the meaning naturally in each language rather than translating the English. Run `npm test` (structure, coverage, no duplicates, glossary) and `npm run check:i18n`.

## Longer pair guides

`src/content/<lang>/pairs-more.json` adds three sections to a pair page: how the two signs talk (`talk`), practical tips (`tips`) and a short FAQ (`faq`, with FAQPage markup). Written one pair at a time, in all five languages together (`npm run check:i18n` requires the same keys everywhere); pairs not in the file show the short guide only. Answers never promise an outcome: they say what tradition describes and that the two people and their full charts matter more than Sun signs.

## Per-sign daily pages

Each sign has its own daily page (`daily-<sign>` routes, e.g. `/en/daily-horoscope/aries/`), rendered by `src/views/Today.astro` with a `sign` prop: same reading, same rules (today and past days only). The sign links carry a chosen past day as `#yyyy-mm-dd`; old `#<sign>` links on the picker page redirect to the sign's page. Strings: `today.sign*`, `today.otherSigns`, `today.allSigns`, `today.aboutSign`.

## Astrology calendar (one page per year)

`src/views/CalendarPage.astro` lists only computed facts from `src/data/sky/` via `src/lib/calendar.ts`: retrograde periods, eclipses, new and full moons, Sun ingresses and planet sign changes. No interpretation, no predictions. Dates are rendered in UTC at build time and re-rendered in the visitor's local time zone by `src/client/calendar.ts`. Years are listed in `CALENDAR_YEARS` in `src/i18n/routes.ts`; the strings live under `calendar.*` in `src/i18n/*.json`.

## Review status and what's still open

- All five languages were reviewed across navigation, home, sign pages, calculators, compatibility, the daily page, legal pages, metadata and accessibility labels, by an AI editor (Claude).
- A review by fluent native speakers (az, tr, it, ru) is still recommended before calling the copy final: automated checks can't certify natural writing.
- Russian (`ru`) was added at the owner's request with the whole journey localized (dictionary, sign pages, 78 pair guides, daily passages, legal pages, Russian place names in the city search). It is AI-written and the newest locale, so it most needs a native read-through.
- Weekly and monthly horoscopes don't exist on the site and weren't added.

## UMAY Oracle and the Big Three profile

**Oracle** (`/oracle/`): the visitor picks a theme (love, work, friendship, personal growth) and one of five face-down cards drawn at random from twelve original cards (`src/lib/oracle.ts`, art drawn for this site; not tarot). Each card has fixed, hand-written text per language: a one-line idea, a message per theme, a question to reflect on and one small step. Rules for this text:

- Reflection, not prophecy: no events, outcomes, timing or certainty ("you will…"). Write invitations ("notice", "you could"), never warnings.
- No card is good or bad; nothing frightening, no guilt, no medical, legal or financial advice.
- Concrete, small, safe steps that anyone can take today.
- Every card reads sensibly for every theme; keep messages short (two sentences).

**Big Three** (`/big-three/` and localized slugs): Sun, Moon and rising computed with the rising-sign code (`src/lib/rising.ts`). One fixed sentence or two per sign and role in `bigthree.json`: Sun = core self, Moon = inner world, rising = first impression. Describe tendencies in plain, warm words; avoid flattering statements so general they fit everyone, and never verdicts.

Without a birth time the birthplace is optional: the client then checks the whole calendar day from UTC+14 to UTC−12 (`Etc/GMT-14`, `Etc/GMT+12`), shows two possible Moon signs if the Moon changed sign anywhere in that span, and asks for time and place if the Sun did. The result always states that it is a summary of three points, not a full natal chart (the site has no full chart).

**Oracle topics.** `general` is the default topic and comes first; choosing a topic is optional, before or after the card is turned. Shuffling only moves the cards and never reveals one; the tapped card is the one that opens.

**Sharing and privacy.** Share links carry only what is shown: sign ids (`#s=leo&m=cancer&r=virgo`), a card and theme (`#love-key`), or an invitation (`#invite=leo&n=Ada`, the first name optional). Birth date, time and place never leave the browser. "Remember my signs" (Big Three), "Save your sign" (home) and "Save as my sign" (daily pages) store only sign names in `localStorage` (`umay_signs`); the home page then opens with that sign's reading (`src/client/my-day.ts`, a shortened version of the same daily horoscope). WhatsApp and Telegram are buttons rather than links, so no statistics tool can record the message. The privacy and cookie pages say so in every language. Sign names in sentences are written as labels ("Sun: Leo", "Солнце — Лев") so no language needs case endings.
