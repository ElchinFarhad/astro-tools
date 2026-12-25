/**
 * End-to-end smoke test in a real browser (Playwright's Chromium).
 * Usage: node scripts/smoke.mjs [baseUrl]   (default http://127.0.0.1:8788, i.e. `npm run preview`)
 * Optional: SCREENSHOTS=dir to save mobile screenshots of the results.
 */
import { createRequire } from 'node:module';
// Uses the globally installed Playwright (or a local one if you add it as a devDependency).
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const base = process.argv[2] ?? 'http://127.0.0.1:8788';
const shots = process.env.SCREENSHOTS;
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['Pixel 5'], timezoneId: 'Europe/Rome', locale: 'it-IT' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
// Third-party Google tag: answered with an empty script, so the test needs no outside network.
await page.route('https://www.googletagmanager.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
let failed = 0;
const check = (name, ok) => { console.log(`${ok ? '✓' : '✗'} ${name}`); if (!ok) failed++; };

// Root redirect by Accept-Language
const res = await page.goto(base + '/');
check('/ redirects to /it/ for an Italian browser', page.url().endsWith('/it/') && res.ok());

const cases = [
  { path: '/it/calcolo-segno-zodiacale/', date: '2024-03-20', expect: ['Pesci', 'Ariete', 'cuspide'] },
  { path: '/en/zodiac-sign-calculator/', date: '1985-07-04', expect: ['Cancer', 'Water'] },
  { path: '/tr/burc-hesaplama/', date: '1990-03-21', expect: ['Koç', 'Ateş'] },
  { path: '/en/chinese-zodiac-calculator/', date: '1990-01-20', expect: ['Earth Snake', 'before Chinese New Year'] },
  { path: '/it/oroscopo-cinese/', date: '1990-01-30', expect: ['Cavallo di Metallo'] },
  { path: '/tr/cin-burcu-hesaplama/', date: '2024-02-06', expect: ['Su Tavşan', 'Lichun'] },
  { path: '/az/burc-hesablama/', date: '1990-03-21', expect: ['Qoç', 'Od'] },
  { path: '/az/serq-teqvimi/', date: '2023-02-01', expect: ['Dovşan (Su)'] },
];
for (const c of cases) {
  await page.goto(base + c.path);
  const input = page.locator('input[type=date]');
  await input.fill(c.date);
  await page.locator('main .tool form button[type=submit], main form.tool button[type=submit]').click();
  const result = page.locator('.result:not([hidden])');
  await result.waitFor({ timeout: 5000 }).catch(() => {});
  const text = (await result.textContent().catch(() => '')) ?? '';
  check(`${c.path} ${c.date} → ${c.expect.join(', ')}`, c.expect.every((e) => text.includes(e)));
  if (shots) await page.screenshot({ path: `${shots}/${c.path.split('/').filter(Boolean).join('_')}.png`, fullPage: false });
}

// Sun sign: the date alone is enough away from a sign change; birth time and birthplace only on a cusp
await page.goto(base + '/it/calcolo-segno-zodiacale/');
check('sign finder: no time zone selector', (await page.locator('#sf-tz, select').count()) === 0);
await page.locator('#sf-date').fill('1990-07-15');
await page.locator('#sf-form button[type=submit]').click();
check('sign finder: plain date asks for nothing more', await page.locator('#sf-more').isHidden()
  && ((await page.locator('#sf-result').textContent()) ?? '').includes('Cancro'));
await page.locator('#sf-date').fill('2024-03-20');
await page.locator('#sf-form button[type=submit]').click();
check('sign finder: cusp date asks for time and birthplace', await page.locator('#sf-more').isVisible()
  && await page.locator('#sf-place').isVisible());
await page.locator('#sf-time').fill('05:00');
await page.locator('#sf-form button[type=submit]').click();
check('sign finder: time without a place asks for the birthplace', !(await page.locator('#sf-error').isHidden()));
await page.locator('#sf-place').pressSequentially('Roma');
await page.locator('#sf-list [role=option]').first().waitFor();
check('sign finder: city option shows region and country', ((await page.locator('#sf-list [role=option]').first().textContent()) ?? '').includes('Italia'));
await page.locator('#sf-list [role=option]').first().click();
await page.locator('#sf-form button[type=submit]').click();
check('cusp + time 05:00 Rome → Ariete', ((await page.locator('#sf-result').textContent()) ?? '').includes('il tuo segno è Ariete'));
await page.locator('#sf-place').fill('Romaqqzx');
await page.waitForTimeout(400);
check('sign finder: unknown city says so in Italian', /nessun|non trov/i.test((await page.locator('#sf-status').textContent()) ?? ''));

// Azerbaijani browser → /az/
{
  const azCtx = await browser.newContext({ locale: 'az-AZ' });
  const azPage = await azCtx.newPage();
  await azPage.goto(base + '/');
  check('/ redirects to /az/ for an Azerbaijani browser', azPage.url().endsWith('/az/'));
  await azCtx.close();
  const ruCtx = await browser.newContext({ locale: 'ru-RU' });
  const ruPage = await ruCtx.newPage();
  await ruPage.goto(base + '/');
  check('/ redirects to /ru/ for a Russian browser', ruPage.url().endsWith('/ru/'));
  await ruCtx.close();
}

// Home: the dial animates to today's sign and the sky panel is filled
await page.goto(base + '/en/');
await page.locator('.dial.is-live').waitFor({ timeout: 5000 }).catch(() => {});
check('home dial is live', (await page.locator('.dial.is-live').count()) === 1);
check('home dial highlights one sector', (await page.locator('.sector.is-now').count()) === 1);
check('home wheel shows the Sun\'s degree', ((await page.locator('#dial-deg').textContent()) ?? '').includes('°'));
check('home (phone): both buttons on the first screen, inside its width', await page.evaluate(() => [...document.querySelectorAll('.home-cta .btn')]
  .every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })
  && document.documentElement.scrollWidth <= innerWidth));
await page.click('details.langs summary');
check('language dropdown lists 5 languages', await page.locator('.langs-menu a').evaluateAll((as) => as.length === 5 && as.every((a) => a.offsetParent !== null)));
await page.keyboard.press('Escape');
check('language dropdown closes on Escape', !(await page.locator('details.langs').evaluate((d) => d.open)));
check('header: the four main links fit without scrolling', await page.locator('.nav').evaluate((n) => n.scrollWidth <= n.clientWidth && n.querySelectorAll('a').length === 4));
await page.click('details.menu summary');
check('menu lists the nine sections and twelve signs', await page.locator('.menu-panel').evaluate((n) => [...n.querySelectorAll('.menu-cols a')].filter((a) => a.offsetParent).length === 9 && n.querySelectorAll('.menu-signs a').length === 12));
await page.fill('#search-menu', '30 April');
check('search: a birthday finds the sign', ((await page.locator('.menu-panel .search-results a').first().textContent().catch(() => '')) ?? '').includes('Taurus'));
await page.fill('#search-menu', '');
await page.locator('#search-menu').press('Escape');
check('menu closes on Escape', !(await page.locator('details.menu').evaluate((d) => d.open)));
await page.fill('#search-home', 'leo aries');
await page.locator('.home-body .search-results a').first().waitFor({ timeout: 5000 }).catch(() => {});
await page.locator('#search-home').press('Enter');
await page.waitForURL('**/compatibility/aries-leo/', { timeout: 5000 }).catch(() => {});
check('search: two signs + Enter opens their guide', page.url().endsWith('/en/compatibility/aries-leo/'));
check('footer links to every section and sign', await page.locator('.footer-nav a').count() === 26);
await page.goto(base + '/az/bele-sehife-yoxdur/');
check('404 shows only the language of the address, with links', await page.evaluate(() => [...document.querySelectorAll('.lost')].filter((s) => s.offsetParent).map((s) => s.lang).join() === 'az'));
errors.splice(0, errors.length, ...errors.filter((e) => !e.includes('404')));
await page.goto(base + '/en/');
await page.locator('.dial.is-live').waitFor({ timeout: 5000 }).catch(() => {});
check('home shows the UMAY logo and hero art', (await page.locator('.brand img.logo-mark').count()) === 1 && (await page.locator('img.hero-art').count()) === 1);
await page.hover('.sector[data-sign="leo"]');
check('hovering a sign shows it in the wheel centre', (await page.locator('.dial.is-peek').count()) === 1
  && (await page.locator('#peek-name').textContent()) === 'Leo' && ((await page.locator('#peek-dates').textContent()) ?? '').includes('July'));
await page.mouse.move(0, 0);
check('leaving the sign restores the Sun readout', (await page.locator('.dial.is-peek').count()) === 0);
check('clicking a sign shows no browser focus box', await page.locator('.sector[data-sign="leo"]').evaluate((a) => {
  a.focus(); const cs = getComputedStyle(a); return cs.outlineStyle === 'none' && cs.webkitTapHighlightColor === 'rgba(0, 0, 0, 0)';
}));

// Desktop hero: the logo never overlaps the headline, in any language
{
  const desk = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  for (const l of ['en', 'it', 'tr', 'az', 'ru']) {
    await desk.goto(`${base}/${l}/`);
    const clear = await desk.evaluate(() => {
      const a = document.querySelector('img.hero-art').getBoundingClientRect();
      return [...document.querySelectorAll('.home-head h1 span')].every((s) => {
        const b = s.getBoundingClientRect();
        return b.top >= a.bottom || b.left >= a.right || b.right <= a.left;
      });
    });
    check(`home ${l}: hero logo clear of the headline at 1440px`, clear);
  }
  await desk.close();
}

// Daily horoscope: an old #sign link on the picker page opens that sign's own page, which fills the reading, the planets table and the event lists
await page.goto(base + '/it/cielo-di-oggi/#ariete');
await page.waitForURL('**/it/oroscopo-oggi/ariete/', { timeout: 5000 }).catch(() => {});
await page.locator('#td-for :is(p, li)').first().waitFor({ timeout: 5000 }).catch(() => {});
check('today: #ariete opens the Aries daily page', page.url().endsWith('/it/oroscopo-oggi/ariete/'));
check('today: Aries marked in the sign links', (await page.locator('.sign-pick a[aria-current=page]').getAttribute('data-sign')) === 'aries');
check('today: sign page h1 names the sign', ((await page.locator('h1').textContent()) ?? '').includes('Ariete'));
check('today: sign page has no FAQ, links to the sign guide', (await page.locator('.faq').count()) === 0
  && (await page.locator('.horo-more a[href="/it/segni/ariete/"]').count()) === 1);
check('today: per-sign box filled', ((await page.locator('#td-for').textContent()) ?? '').length > 400);
check('today: planets table filled', !((await page.locator('#td-planets').textContent()) ?? '').includes('–\n') && (await page.locator('#td-planets a').count()) === 10);
check('today: upcoming events listed', (await page.locator('#td-upcoming li').count()) > 0);
check('today: moon card filled', ((await page.locator('#td-moon').textContent()) ?? '').trim().length > 0);
check('today: day mood from the Moon sign', ((await page.locator('#td-for').textContent()) ?? '').includes("L'atmosfera è"));
check('today: six horoscope sections, no method text', (await page.locator('#td-for .horo-sec').count()) === 6
  && (await page.locator('#td-for .horo-basis, #td-method').count()) === 0);
check('today: next day disabled on today', await page.locator('#td-next').isDisabled());
{
  const max = await page.locator('#td-date').getAttribute('max');
  const d = new Date();
  const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  check('today: date picker stops at the local today', max === local);
}
check('today: horoscope heading names the sign', ((await page.locator('#td-horo-h').textContent()) ?? '').includes('Ariete'));
check('today: sky section shows calculation time and zone', /UTC[+-]\d/.test((await page.locator('#td-calc').textContent()) ?? ''));
check('today: moon card holds facts only', (await page.locator('#td-moon .phase-note').count()) === 0);
const ariesOverall = await page.locator('#td-for .horo-sec').first().textContent();
await page.locator('.sign-pick a[data-sign="libra"]').click();
await page.waitForURL('**/it/oroscopo-oggi/bilancia/');
await page.locator('#td-for .horo-sec').first().waitFor({ timeout: 5000 });
check('today: another sign gets a different reading', (await page.locator('#td-for .horo-sec').first().textContent()) !== ariesOverall);
await page.locator('.sign-pick a[data-sign="aries"]').click();
await page.waitForURL('**/it/oroscopo-oggi/ariete/');
await page.locator('#td-for .horo-sec').first().waitFor({ timeout: 5000 });
check('today: planet cards read as sentences', ((await page.locator('#td-pf-list .pf-line').first().textContent()) ?? '').startsWith('Il Sole'));
check('today: nine planet cards for the sign', !(await page.locator('#td-pf').isHidden()) && (await page.locator('#td-pf-list .pf-item').count()) === 9
  && (await page.locator('#td-pf-list .pf-item.is-ruler').count()) === 1);
await page.locator('#td-date').fill('2024-04-08');
await page.locator('#td-date').dispatchEvent('change');
await page.waitForTimeout(300);
check('today: 8 Apr 2024 shows the total solar eclipse', ((await page.locator('#td-events').textContent()) ?? '').toLowerCase().includes('eclissi'));
check('today: a past day travels in the sign links', (await page.locator('.sign-pick a[data-sign="leo"]').getAttribute('href'))?.endsWith('/it/oroscopo-oggi/leone/#2024-04-08'));
await page.locator('.sign-pick a[data-sign="leo"]').click();
await page.waitForURL('**/leone/#2024-04-08');
await page.locator('#td-for .horo-sec').first().waitFor({ timeout: 5000 });
check('today: the linked sign page opens on that day', (await page.locator('#td-date').inputValue()) === '2024-04-08');
await page.goto(base + '/it/oroscopo-oggi/ariete/#2099-01-01');
await page.waitForTimeout(500);
check('today: a future day in the link shows no reading', (await page.locator('#td-for .horo-sec').count()) === 0);
await page.goto(base + '/it/oroscopo-oggi/ariete/');
await page.locator('#td-for .horo-sec').first().waitFor({ timeout: 5000 });
if (shots) await page.screenshot({ path: `${shots}/today_it.png`, fullPage: true });
{
  const t = new Date(); t.setDate(t.getDate() + 1);
  await page.locator('#td-date').fill(`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`);
}
await page.locator('#td-date').dispatchEvent('change');
await page.waitForTimeout(300);
check('today: tomorrow is refused, no reading shown', (await page.locator('#td-for .horo-sec').count()) === 0
  && (await page.locator('#td-planets a').count()) === 0 && ((await page.locator('#td-error').textContent()) ?? '').includes('giorni passati'));
await page.locator('#td-date').fill('2019-06-01');
await page.locator('#td-date').dispatchEvent('change');
await page.waitForTimeout(300);
check('today: before 2020 says why', ((await page.locator('#td-error').textContent()) ?? '').includes('2020'));

// Compatibility tool: a hash preselects both signs and the result links to the written pair page
await page.goto(base + '/en/compatibility/#leo-scorpio');
await page.locator('#cp-result:not([hidden])').waitFor({ timeout: 5000 }).catch(() => {});
const cp = (await page.locator('#cp-result').textContent()) ?? '';
check('compat: Leo + Scorpio is a square, fire and water', cp.toLowerCase().includes('square') && cp.toLowerCase().includes('fire') && cp.toLowerCase().includes('water'));
check('compat: links to the written Leo–Scorpio page', (await page.locator('#cp-result a[href="/en/compatibility/leo-scorpio/"]').count()) === 1);
await page.locator('#cp-a').selectOption('gemini');
await page.locator('#cp-b').selectOption('sagittarius');
await page.locator('#cp-form button').click();
check('compat: Gemini + Sagittarius is an opposition', ((await page.locator('#cp-result').textContent()) ?? '').toLowerCase().includes('opposition'));
check('compat: index lists 12 signs × 12 partners', (await page.locator('.pair-index details').count()) === 12 && (await page.locator('.pair-index .partner-grid a').count()) === 144);

// Same-sign pair page: one set of dates, one partner grid, current pair marked
await page.goto(base + '/az/burc-uygunlugu/qoc-qoc/');
check('pair: Qoç–Qoç has one partner grid of 12', (await page.locator('.partner-grid').count()) === 1 && (await page.locator('.partner-grid a').count()) === 12);
check('pair: current pair is marked', (await page.locator('.partner-grid a[aria-current="page"]').getAttribute('href')) === '/az/burc-uygunlugu/qoc-qoc/');
await page.goto(base + '/en/signs/pisces/');
check('sign page: partner grid links all 12 pairs', (await page.locator('.partner-grid a').count()) === 12);

// Rising sign: coordinates path, Diana's AA-rated chart (Sandringham, 1 Jul 1961 19:45 BST) → Sagittarius 18°
await page.goto(base + '/en/rising-sign-calculator/');
await page.locator('#rs-date').fill('1961-07-01');
await page.locator('#rs-form button').click();
check('rising: asks for a time first', ((await page.locator('#rs-error').textContent()) ?? '').includes('birth time'));
await page.locator('#rs-time').fill('19:45');
await page.locator('#rs-coords summary').click();
await page.locator('#rs-lat').fill('52.833');
await page.locator('#rs-lon').fill('0.5');
await page.locator('#rs-tz').selectOption('Europe/London');
await page.locator('#rs-form button').click();
let rs = (await page.locator('#rs-result').textContent()) ?? '';
check('rising: Diana → Sagittarius 18° (UTC+1, summer time)', rs.includes('Sagittarius') && rs.includes('18°2') && rs.includes('UTC+1'));
check('rising: Sun in Cancer, Moon in Aquarius', /Cancer[\s\S]*Aquarius/.test(rs));

// Place search in Azerbaijani: "Bakı" → Baku, keyboard selection, Baku in 1985 = UTC+4
await page.goto(base + '/az/yukselen-burc-hesablama/');
await page.locator('#rs-place').pressSequentially('Bakı');
await page.locator('#rs-list [role=option]').first().waitFor();
await page.locator('#rs-place').press('ArrowDown');
check('rising: arrow key marks an option', (await page.locator('#rs-list [aria-selected=true]').count()) === 1);
await page.locator('#rs-place').press('Enter');
check('rising: Bakı → Bakı, Azərbaycan (names in the page language)', ((await page.locator('#rs-place').inputValue()) ?? '') === 'Bakı, Azərbaycan');
await page.locator('#rs-date').fill('1985-01-15');
await page.locator('#rs-time').fill('12:00');
await page.locator('#rs-form button').click();
rs = (await page.locator('#rs-result').textContent()) ?? '';
check('rising: Baku 1985 uses UTC+4', rs.includes('UTC+4') && (await page.locator('#rs-result .point-rising').count()) === 1);

// Italian: Roma, summer 1975 (ora legale, UTC+2); then without a time
await page.goto(base + '/it/calcolo-ascendente/');
await page.locator('#rs-place').pressSequentially('Roma');
await page.locator('#rs-list [role=option]').first().click();
await page.locator('#rs-date').fill('1975-07-15');
await page.locator('#rs-time').fill('08:30');
await page.locator('#rs-form button').click();
check('rising: Roma 1975 uses UTC+2', ((await page.locator('#rs-result').textContent()) ?? '').includes('UTC+2'));
await page.locator('#rs-notime').check();
await page.locator('#rs-form button').click();
check('rising: no time → Sun and Moon only', (await page.locator('#rs-result .point-rising').count()) === 0 && (await page.locator('#rs-result .points .point').count()) === 2);

// Every page in every language returns 200 and has hreflang (5 languages + x-default)
for (const p of [
  '/en/', '/it/', '/tr/', '/az/', '/en/about/', '/it/informativa-privacy/', '/tr/cerez-politikasi/', '/it/note-legali/',
  '/tr/iletisim/', '/az/mexfilik-siyaseti/', '/en/signs/', '/it/segni/', '/tr/burclar/', '/az/burclar/',
  '/en/signs/aries/', '/it/segni/scorpione/', '/tr/burclar/oglak/', '/az/burclar/qoc/',
  '/en/sky-today/', '/it/cielo-di-oggi/', '/tr/gunluk-gokyuzu/', '/az/gunun-semasi/',
  '/en/compatibility/', '/it/compatibilita/', '/tr/burc-uyumu/', '/az/burc-uygunlugu/',
  '/en/compatibility/aries-libra/', '/it/compatibilita/toro-cancro/', '/tr/burc-uyumu/aslan-akrep/', '/az/burc-uygunlugu/qoc-terezi/',
  '/en/rising-sign-calculator/', '/it/calcolo-ascendente/', '/tr/yukselen-burc-hesaplama/', '/az/yukselen-burc-hesablama/',
  '/en/compatibility/aries-aries/', '/it/compatibilita/capricorno-pesci/', '/tr/burc-uyumu/basak-yay/', '/az/burc-uygunlugu/baliqlar-baliqlar/',
  '/ru/', '/ru/znaki-zodiaka/', '/ru/znaki-zodiaka/skorpion/', '/ru/goroskop-na-segodnya/', '/ru/sovmestimost/', '/ru/sovmestimost/oven-vesy/',
  '/ru/sovmestimost/ryby-ryby/', '/ru/raschet-astsendenta/', '/ru/kalkulyator-znaka-zodiaka/', '/ru/vostochnyj-goroskop/', '/ru/o-nas/', '/ru/politika-konfidentsialnosti/',
]) {
  const r = await page.goto(base + p);
  const hreflangs = await page.locator('link[rel=alternate][hreflang]').count();
  check(`${p} 200, ${hreflangs} hreflang links`, r?.status() === 200 && hreflangs === 6);
}
// SEO files, structured data, share images, related links, ads off by default
const host = new URL(base).origin;
const text = async (p) => { const r = await page.request.get(base + p); return { status: r.status(), body: await r.text() }; };
const robots = await text('/robots.txt');
check('robots.txt served (blocks crawling until site.domain is set)', robots.status === 200 && /^User-agent: \*/m.test(robots.body) && /Disallow: \/|Sitemap:/.test(robots.body));
const sitemap = await text('/sitemap.xml');
const locs = [...sitemap.body.matchAll(/<loc>/g)].length;
check(`sitemap.xml lists ${locs} pages with hreflang alternates`, sitemap.status === 200 && locs >= 400 && sitemap.body.includes('hreflang="x-default"') && sitemap.body.includes('/az/burclar/qoc/'));
const adsTxt = await text('/ads.txt');
check('ads.txt served', adsTxt.status === 200);
for (const p of ['/en/signs/leo/', '/tr/burc-uyumu/koc-aslan/', '/it/calcolo-ascendente/', '/az/']) {
  await page.goto(base + p);
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  const types = ld.map((s) => JSON.parse(s)['@type']);
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  const img = await page.request.get(host + new URL(og).pathname);
  check(`${p} structured data (${types.join(', ')}) and share image`, types.length > 0
    && (p === '/az/' ? types.includes('WebSite') : types.includes('BreadcrumbList'))
    && img.status() === 200 && img.headers()['content-type'] === 'image/jpeg' && (await img.body()).length > 20000);
}
await page.goto(base + '/en/rising-sign-calculator/');
const more = await page.locator('.more-tools .explore a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
check('tool page links to the eight other tools', more.length === 8 && !more.some((h) => h.includes('rising')));

// Wave 1: Oracle, Big Three profile, friend invite
await page.goto(base + '/en/oracle/');
await page.click('.or-theme >> nth=2'); await page.click('#or-shuffle');
await page.waitForSelector('.or-cards:not([hidden])', { timeout: 8000 }); await page.waitForTimeout(1200);
await page.click('.or-card >> nth=0');
await page.waitForSelector('.or-reveal', { timeout: 8000 });
const orHash = await page.evaluate(() => location.hash);
check('oracle: picking a theme and a card reveals it, with a shareable link', /^#career-[a-z]+$/.test(orHash)
  && (await page.locator('#or-share [data-act="whatsapp"]').count()) === 1);
await page.goto('about:blank'); await page.goto(base + '/it/oracolo/' + orHash);
check('oracle: a shared card opens directly', (await page.locator('.or-reveal').count()) === 1 && (await page.locator('#or-shared').isVisible()));
await page.goto(base + '/en/big-three/#s=leo&m=cancer&r=virgo');
check('profile: shared link shows three signs and no birth data', (await page.locator('.b3').count()) === 3
  && !(await page.evaluate(() => location.href)).match(/\d{4}-\d\d/));
await page.goto(base + '/en/compatibility/');
await page.selectOption('#iv-sign', 'leo'); await page.click('#iv-form button[type=submit]');
// The app's address is caught instead of opened.
await page.evaluate(() => { window.open = (u) => { window.opened = u; return null; }; });
await page.click('#iv-result [data-act="telegram"]');
const inv = await page.evaluate(() => window.opened);
check('invite: creates a link with only the sign', decodeURIComponent(inv ?? '').includes('#invite=leo'));
await page.goto('about:blank'); await page.goto(base + '/tr/burc-uyumu/#invite=leo&n=Ada');
check('invite: recipient sees the invitation and 12 signs', (await page.locator('#cp-invited').isVisible()) && (await page.locator('.invited-signs a').count()) === 12);
// Action counts: fixed names only, never what was entered (see src/client/track.ts)
const counted = () => page.evaluate(() => window.dataLayer.filter((e) => /^umay_/.test(e.event ?? '')));
await page.goto('about:blank'); await page.goto(base + '/en/compatibility/');
await page.selectOption('#iv-sign', 'leo'); await page.fill('#iv-name', 'Ada'); await page.click('#iv-form button[type=submit]');
await page.evaluate(() => { window.open = () => null; });
await page.click('#iv-result [data-act="whatsapp"]');
const acts = JSON.stringify(await counted());
check('counts: invitation and share are counted without the name or sign', acts === JSON.stringify([
  { event: 'umay_invite', tool: 'compatibility' }, { event: 'umay_share', tool: 'invite', method: 'whatsapp' }]));
await page.goto(base + '/en/zodiac-sign-calculator/');
await page.locator('#sf-date').fill('1990-07-15'); await page.locator('#sf-form button[type=submit]').click();
await page.locator('#sf-result:not([hidden])').waitFor();
check('counts: calculator use is counted once, by name only', JSON.stringify(await counted()) === JSON.stringify([{ event: 'umay_tool', tool: 'sign_finder' }]));

// Saved sign: the home page opens with that sign's reading, matching the full page
await page.goto(base + '/en/');
check('home: first visit shows the headline and the sign picker', await page.locator('.home-head h1').isVisible()
  && await page.locator('#my-sign').isVisible() && await page.locator('#my-day').isHidden());
await page.click('#my-sign button[data-sign="virgo"]');
await page.locator('#my-day.is-ready').waitFor({ timeout: 5000 });
check('home: picking a sign shows its reading and stores only the sign',
  ((await page.locator('#my-day-h').textContent()) ?? '').includes('Virgo')
  && (await page.evaluate(() => localStorage.getItem('umay_signs'))) === '{"sun":"virgo"}');
await page.reload();
await page.locator('#my-day.is-ready').waitFor({ timeout: 5000 });
const [homeRead, homeThought] = [await page.locator('#my-day-text p').allTextContents(), await page.locator('#my-day-thought').textContent()];
check('home: the saved sign is still there on the next visit, headline and picker away', homeRead.length === 2
  && await page.locator('.home-cta').isHidden() && await page.locator('#my-sign').isHidden());
await page.click('#my-day-more');
await page.locator('.horo-grid').waitFor();
const full = (await page.locator('.horo-grid').textContent()) ?? '';
check('home: the short reading matches the full page', page.url().includes('virgo') && homeRead.concat(homeThought).every((p) => p && full.includes(p)));
check('daily page: says this sign is saved', await page.locator('#td-saved').isVisible() && await page.locator('#td-save-btn').isHidden());
await page.goto(base + '/az/');
await page.locator('#my-day.is-ready').waitFor({ timeout: 5000 });
await page.click('#my-day-change'); await page.click('#my-sign button[data-sign="leo"]');
check('home: the sign can be changed, in every language', ((await page.locator('#my-day-h').textContent()) ?? '').includes('Şir')
  && (await page.evaluate(() => localStorage.getItem('umay_signs'))) === '{"sun":"leo"}');
await page.goto(base + '/en/big-three/');
check('profile: opens with a sign saved on its own', (await page.locator('.b3').count()) === 3);
await page.goto(base + '/en/');
await page.click('#my-day-forget');
check('home: forgetting brings the first page back', await page.locator('.home-head h1').isVisible() && await page.locator('#my-sign').isVisible()
  && (await page.evaluate(() => localStorage.getItem('umay_signs'))) === null);

check('no ad code while AdSense is not configured', (await page.locator('ins.adsbygoogle, .ad, script[src*="googlesyndication"]').count()) === 0);

check('no JS errors', errors.length === 0);
if (errors.length) console.log(errors);
await browser.close();
process.exit(failed ? 1 : 0);
