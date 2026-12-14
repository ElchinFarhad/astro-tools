/**
 * Branded share images (1080×1920, story format) drawn on a canvas in the
 * browser, so personal results never leave the device unless the visitor shares them.
 */
const W = 1080, H = 1920;
const DISPLAY = '"Cormorant Garamond", Garamond, serif';
const BODY = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const GOLD = '#e2c892', STAR = '#f6f1e6', MUTED = '#cfc6e2';
export const EL_COLOR: Record<string, string> = { fire: '#ee7859', earth: '#a9ba6a', air: '#8bcfdc', water: '#8299f4' };

const loadImage = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src;
});

async function base(base: string, texts: string[]) {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = c.getContext('2d')!;
  await Promise.all(texts.map((t) => document.fonts.load(`600 80px ${DISPLAY}`, t).catch(() => null)));
  const [sky, mark] = await Promise.all([loadImage(`${base}img/hero-sky.webp`), loadImage(`${base}img/umay-mark-240.webp`)]);
  // Sky, cover-fitted to the bottom (mountains), then darkened for legibility.
  const s = Math.max(W / sky.width, H / sky.height);
  ctx.drawImage(sky, (W - sky.width * s) / 2, H - sky.height * s, sky.width * s, sky.height * s);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(10,9,34,.80)'); g.addColorStop(.6, 'rgba(10,9,34,.62)'); g.addColorStop(1, 'rgba(10,9,34,.40)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(mark, W / 2 - 80, 90, 160, 156);
  ctx.fillStyle = GOLD; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = `600 54px ${DISPLAY}`;
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '14px';
  ctx.fillText('UMAY', W / 2 + 7, 320);
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
  return { c, ctx };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/); const lines: string[] = []; let line = '';
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws a path from a (box × box) grid, centred at (cx, cy), `size` px wide. */
function drawPath(ctx: CanvasRenderingContext2D, d: string, box: number, cx: number, cy: number, size: number, color: string, width: number) {
  ctx.save();
  const k = size / box;
  ctx.translate(cx - size / 2, cy - size / 2); ctx.scale(k, k);
  ctx.strokeStyle = color; ctx.lineWidth = width / k; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.stroke(new Path2D(d));
  ctx.restore();
}

function halo(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, color + '55'); g.addColorStop(.5, color + '1c'); g.addColorStop(1, color + '00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
}

function footer(ctx: CanvasRenderingContext2D, line: string, url: string) {
  ctx.textAlign = 'center'; ctx.fillStyle = STAR; ctx.font = `500 40px ${BODY}`;
  ctx.fillText(line, W / 2, H - 170);
  ctx.fillStyle = GOLD; ctx.font = `600 44px ${BODY}`;
  ctx.fillText(url, W / 2, H - 105);
}

const toBlob = (c: HTMLCanvasElement) => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('canvas'))), 'image/png'));

export interface ProfileRow { role: string; sign: string; glyph: string; color: string }

export async function profileImage(o: { base: string; heading: string; rows: ProfileRow[]; cta: string; url: string }): Promise<Blob> {
  const { c, ctx } = await base(o.base, [o.heading, ...o.rows.map((r) => r.sign)]);
  ctx.fillStyle = STAR; ctx.textAlign = 'center'; ctx.font = `600 92px ${DISPLAY}`;
  ctx.fillText(o.heading, W / 2, 500);
  const top = 640, step = (1600 - top) / o.rows.length;
  o.rows.forEach((r, i) => {
    const cy = top + step * i + step / 2 - 30;
    halo(ctx, 250, cy, 150, r.color);
    drawPath(ctx, r.glyph, 24, 250, cy, 170, r.color, 7);
    ctx.textAlign = 'left';
    ctx.fillStyle = GOLD; ctx.font = `500 40px ${BODY}`;
    wrap(ctx, r.role, 640).slice(0, 2).forEach((l, j) => ctx.fillText(l, 420, cy - 40 + j * 48));
    ctx.fillStyle = STAR; ctx.font = `600 104px ${DISPLAY}`;
    ctx.fillText(r.sign, 420, cy + 80);
  });
  footer(ctx, o.cta, o.url);
  return toBlob(c);
}

export async function oracleImage(o: { base: string; kicker: string; name: string; art: string; message: string; cta: string; url: string }): Promise<Blob> {
  const { c, ctx } = await base(o.base, [o.name, o.kicker]);
  ctx.fillStyle = MUTED; ctx.textAlign = 'center'; ctx.font = `500 44px ${BODY}`;
  ctx.fillText(o.kicker, W / 2, 430);
  // The card
  const cw = 600, ch = 840, cx = (W - cw) / 2, cy = 480;
  const grad = ctx.createLinearGradient(0, cy, 0, cy + ch);
  grad.addColorStop(0, '#2a2560'); grad.addColorStop(1, '#141235');
  ctx.fillStyle = grad; ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 36); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(cx + 22, cy + 22, cw - 44, ch - 44, 24); ctx.stroke();
  halo(ctx, W / 2, cy + 340, 260, '#d9c08e');
  drawPath(ctx, o.art, 48, W / 2, cy + 340, 380, '#ecd6a4', 7);
  ctx.fillStyle = STAR; ctx.font = `600 76px ${DISPLAY}`; ctx.textAlign = 'center';
  wrap(ctx, o.name, cw - 80).slice(0, 2).forEach((l, i, a) => ctx.fillText(l, W / 2, cy + ch - 90 - (a.length - 1 - i) * 76));
  // Message
  ctx.fillStyle = STAR; ctx.font = `400 44px ${BODY}`;
  wrap(ctx, o.message, 880).slice(0, 5).forEach((l, i) => ctx.fillText(l, W / 2, 1420 + i * 60));
  footer(ctx, o.cta, o.url);
  return toBlob(c);
}
