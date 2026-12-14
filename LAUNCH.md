# Launch checklist

Work through this top to bottom. `npm run check:launch` checks the settings in `src/config/site.ts` and lists what is still missing.

## 1. Domain and hosting (Cloudflare)

- [x] Buy a domain and add it to Cloudflare (Dashboard → Add a domain). A neutral, brandable name works best across five languages.
- [ ] In `wrangler.jsonc`, add the domain so the Worker serves it:
  ```jsonc
  "routes": [{ "pattern": "example.com", "custom_domain": true }],
  ```
  Optionally add `www.example.com` too, and a redirect rule (Rules → Redirect rules) from `www` to the bare domain.
- [x] Hosting on Cloudflare Workers, deployed automatically on every push to `main` (Workers Builds); GitHub Pages workflow removed.
- [ ] Push the `wrangler.jsonc` change: Workers Builds deploys it and Cloudflare creates the DNS record and certificate for the domain.
- [ ] Open `https://example.com/`: it should redirect to your browser's language.

## 2. Site settings (`src/config/site.ts`)

- [ ] `domain: 'https://example.com'`. This switches on indexing: pages lose `noindex`, `robots.txt` allows crawling and points to the sitemap, and canonical, hreflang, share-image and sitemap URLs all use the domain.
- [ ] `controllerName`, `controllerCountry`, `contactEmail`: these fill the privacy policy (GDPR data controller), the contact page and the about page. Use an address you read; AdSense reviewers and visitors use it.
- [ ] `cfAnalyticsToken` (optional): Cloudflare Dashboard → Web Analytics → Add a site → copy the token from the snippet. Cookie-free, so it needs no consent.
- [x] `gtmId: 'GTM-M5J7SQQZ'`: Google Tag Manager, loaded first in every page's `<head>` by `src/components/GoogleTag.astro`, with Consent Mode storage denied in the EU/EEA, the UK and Switzerland (no consent banner yet). If the container gets new kinds of tags (ads, remarketing), update the privacy and cookie pages, and add a consent banner before granting anything in those regions.
- [ ] `npm run check:launch` shows no ✗, then `npm test && npm run build && npm run typecheck` and `npm run deploy`.

## 3. Search engines

- [ ] [Google Search Console](https://search.google.com/search-console): add a **Domain** property (verify with the DNS TXT record in Cloudflare), then **Sitemaps → add `sitemap.xml`**. It lists all 408 pages with their language versions.
- [ ] [Bing Webmaster Tools](https://www.bing.com/webmasters): import the site from Search Console (also covers DuckDuckGo and Yahoo).
- [ ] Spot-check a few pages with the [Rich Results Test](https://search.google.com/test/rich-results): sign and pair pages have breadcrumbs; tool pages have breadcrumbs and FAQ markup. Google shows FAQ results only for a few authoritative sites, so don't expect them in search.
- [ ] Check share previews with the [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) and [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/). Each page has a 1200×630 image under `/og/`.
- [ ] After about a week: Search Console → Pages (indexing problems) and hreflang errors under Legacy tools → International targeting, if shown.

## 4. Advertising (Google AdSense)

AdSense reviews the site before showing ads; approval can take from a few days to a few weeks. Apply once the site is live on its own domain with the legal pages filled in.

- [ ] Apply at [adsense.google.com](https://adsense.google.com) with the domain. While it is under review, put the publisher ID in `ads.client` and deploy: this adds the `google-adsense-account` meta tag that AdSense uses to verify the site, loads the AdSense script and publishes `ads.txt` (`google.com, pub-…, DIRECT, f08c47fec0942fa0`). Check `https://example.com/ads.txt`.
- [ ] **Consent (required for EU/EEA, UK and Switzerland visitors, so for Italy):** AdSense → Privacy & messaging → **European regulations** → create a message (it uses Google's certified consent platform, IAB TCF), choose "Consent" + "Manage options", publish it for the site. Do the same for **US state regulations** if you expect US visitors. No code change is needed: the AdSense script shows the message.
- [ ] After approval, create two **display ad units** (Ads → By ad unit → Display ads → Responsive) and put their IDs in `ads.slots`:
  - `inArticle`: inside sign and pair pages, before the mythology / astronomy section;
  - `endOfPage`: end of every tool, sign and pair page, before "More tools".

  Home, legal pages and the tools' input areas have no ads, on purpose. To see where the slots sit before approval, set `ads.preview: true` locally (never deploy it).
- [ ] Leave **Auto ads** off at first: it can drop ads into the tools and the home hero. If you try it later, exclude the home page and check Lighthouse afterwards.
- [ ] From an EU connection (or a VPN), open the site in a private window: the consent message appears, and the **Privacy settings** link in the footer reopens it.
- [ ] Re-run Lighthouse on the live site. The AdSense script loads only after the page has finished loading, but ads themselves cost speed; keep Performance ≥ 90 on mobile.

## 5. Keep it accurate

- [ ] When you edit a legal page, bump `legalUpdated` in `site.ts` (shown on the page and used as `<lastmod>` in the sitemap).
- [ ] Sky data runs to 2040 (`src/data/sky/`); see README → Data tables to extend it.
- [ ] No daily/weekly horoscope text and no bulk-generated articles: every page computes something or carries distinct, accurate information (see `CLAUDE.md`).
