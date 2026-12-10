import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    // The whole stylesheet is ~6 KB: inlining it removes the only render-blocking request.
    inlineStylesheets: 'always',
  },
  compressHTML: true,
  // Hashed JS chunks under /_astro/ get immutable caching via public/_headers.
});
