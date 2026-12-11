/**
 * Pre-launch check of src/config/site.ts (see LAUNCH.md). Lists everything still
 * missing and exits with 1 if anything blocks a public launch.
 * Usage: npm run check:launch
 */
import { site } from '../src/config/site.ts';

const blockers: string[] = [];
const notes: string[] = [];

if (!site.domain) blockers.push('domain is empty: every page is noindex and robots.txt blocks crawling.');
else if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/.test(site.domain)) blockers.push(`domain "${site.domain}" should look like https://example.com (https, no trailing slash).`);

for (const key of ['controllerName', 'controllerCountry', 'contactEmail'] as const) {
  if (site[key].includes('TODO')) blockers.push(`${key} is still a placeholder (shown on the privacy, contact and about pages).`);
}
if (!site.contactEmail.includes('TODO') && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(site.contactEmail)) blockers.push(`contactEmail "${site.contactEmail}" is not an email address.`);

if (!site.cfAnalyticsToken) notes.push('cfAnalyticsToken is empty: no visitor statistics (optional).');

const { client, slots, preview } = site.ads;
if (preview) blockers.push('ads.preview is on: dashed ad placeholders would show to visitors.');
if (!client) notes.push('ads.client is empty: no ads yet (fine until AdSense approves the site).');
else {
  if (!/^ca-pub-\d{16}$/.test(client)) blockers.push(`ads.client "${client}" should look like ca-pub-1234567890123456.`);
  for (const [name, id] of Object.entries(slots)) if (!/^\d{10}$/.test(id)) notes.push(`ads.slots.${name} has no ad unit ID: that slot stays empty.`);
}

for (const n of notes) console.log(`  note: ${n}`);
for (const b of blockers) console.log(`✗ ${b}`);
if (blockers.length) {
  console.log(`\n${blockers.length} item(s) to fix in src/config/site.ts before launch (see LAUNCH.md).`);
  process.exit(1);
}
console.log('✓ Ready to launch.');
