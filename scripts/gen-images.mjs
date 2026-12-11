/**
 * Builds the served logo and hero images in public/ from the source art in design/.
 * Run with `npm run gen:images` after changing anything in design/.
 *
 * design/umay-mark-4x.webp is the logo mark (design/umay-logo.png cropped to
 * 91,32–520,450, without the lettering) upscaled 4× with the EDSR super-resolution
 * model, so it stays sharp on 3× phone screens and in the large hero illustration.
 * design/hero-sky-2x.webp is design/bg-hero.jpg lightly denoised and upscaled 2×
 * the same way. Neither upscale is reproduced here (it needs a 38 MB model and
 * a few minutes of CPU); these masters are the inputs.
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const MARK = 'design/umay-mark-4x.webp';
const NAVY = { r: 15, g: 20, b: 51, alpha: 1 };
mkdirSync('public/img', { recursive: true });

// Logo mark: widths used by the srcset in src/components/Logo.astro.
for (const w of [112, 168, 240, 320, 480, 720, 960]) {
  const info = await sharp(MARK).resize({ width: w, kernel: 'lanczos3' })
    .webp({ quality: 86, alphaQuality: 100, smartSubsample: true, effort: 6 })
    .toFile(`public/img/umay-mark-${w}.webp`);
  console.log(`umay-mark-${w}.webp`, `${info.width}×${info.height}`, `${(info.size / 1024).toFixed(1)} KB`);
}

// Favicon (transparent) and Apple touch icon (on navy, with breathing room).
await sharp(MARK).resize(28, 28, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .extend({ top: 2, bottom: 2, left: 2, right: 2, background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png({ compressionLevel: 9 }).toFile('public/favicon-32.png');
const touch = await sharp(MARK).resize(144, 144, { fit: 'contain', background: { ...NAVY, alpha: 0 } }).toBuffer();
await sharp({ create: { width: 180, height: 180, channels: 4, background: NAVY } })
  .composite([{ input: touch, top: 18, left: 18 }]).png({ compressionLevel: 9 }).toFile('public/apple-touch-icon.png');

// Hero sky, wide enough for large desktops and for 3× phones (which show its middle third).
const hero = await sharp('design/hero-sky-2x.webp').resize({ width: 2400, kernel: 'lanczos3' })
  .webp({ quality: 78, effort: 6 }).toFile('public/img/hero-sky.webp');
console.log('hero-sky.webp', `${hero.width}×${hero.height}`, `${(hero.size / 1024).toFixed(1)} KB`);
