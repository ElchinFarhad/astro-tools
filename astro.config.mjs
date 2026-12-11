import { defineConfig } from 'astro/config';

// GitHub Pages serves the site under /astro-tools/ (SITE_BASE=/astro-tools, see
// .github/workflows/pages.yml); Cloudflare serves it at the root (defaults).
export default defineConfig({
  site: process.env.SITE_ORIGIN || 'https://astro-tools.elchin-farhadov.workers.dev',
  base: process.env.SITE_BASE || '/',
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    // The whole stylesheet is ~6 KB: inlining it removes the only render-blocking request.
    inlineStylesheets: 'always',
    // The 388 share images (src/pages/og/) are rendered at build time; rendering several at once cuts the build from ~50 s to ~20 s.
    concurrency: 4,
  },
  compressHTML: true,
  // Hashed JS chunks under /_astro/ get immutable caching via public/_headers.
});
