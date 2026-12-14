/**
 * A small particle layer for the Oracle stage: drifting gold motes, bursts
 * and a pointer trail. Runs only while the canvas is on screen and never when
 * the visitor prefers reduced motion.
 */
interface P { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; hue: number; star: boolean }

const COLORS = [[243, 220, 164], [217, 192, 142], [196, 170, 255], [255, 244, 214]];

export class Sparks {
  private ctx: CanvasRenderingContext2D;
  private ps: P[] = [];
  private w = 0;
  private h = 0;
  private dpr = 1;
  private raf = 0;
  private visible = false;
  private swirl: { x: number; y: number; until: number } | null = null;
  ambient = true;

  /** `calm`: particles twinkle almost in place instead of flying (reduced motion). */
  constructor(private canvas: HTMLCanvasElement, private calm = false) {
    this.ctx = canvas.getContext('2d')!;
    new ResizeObserver(() => this.resize()).observe(canvas);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.kick(); }).observe(canvas);
    this.resize();
  }

  private resize() {
    this.dpr = Math.min(2, devicePixelRatio || 1);
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  }

  private add(x: number, y: number, vx: number, vy: number, max: number, size: number, star = false) {
    if (this.ps.length > 420) return;
    if (this.calm) { vx *= 0.08; vy *= 0.08; }
    this.ps.push({ x, y, vx, vy, life: 0, max, size, hue: Math.floor(Math.random() * COLORS.length), star });
  }

  /** A radial burst of light at (x, y), in canvas pixels. */
  burst(x: number, y: number, n = 90) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 1.2 + Math.random() * 4.5;
      if (this.calm) { const r = 30 + Math.random() * 110; this.add(x + Math.cos(a) * r, y + Math.sin(a) * r, 0, 0, 50 + Math.random() * 60, 0.8 + Math.random() * 2, Math.random() < 0.35); continue; }
      this.add(x, y, Math.cos(a) * v, Math.sin(a) * v, 50 + Math.random() * 50, 1 + Math.random() * 2.6, Math.random() < 0.25);
    }
    this.kick();
  }

  /** Sparks circling a point for `ms` milliseconds (used while the deck is shuffled). */
  vortex(x: number, y: number, ms: number) { this.swirl = { x, y, until: performance.now() + ms }; this.kick(); }

  trail(x: number, y: number) {
    this.add(x, y, (Math.random() - 0.5) * 0.8, -0.3 - Math.random() * 0.8, 30 + Math.random() * 25, 0.8 + Math.random() * 1.6, Math.random() < 0.2);
    this.kick();
  }

  private kick() { if (!this.raf && this.visible) this.raf = requestAnimationFrame(this.frame); }

  private frame = () => {
    this.raf = 0;
    const { ctx, w, h } = this;
    if (this.ambient && Math.random() < 0.35) this.add(Math.random() * w, this.calm ? Math.random() * h : h + 4, (Math.random() - 0.5) * 0.25, -0.25 - Math.random() * 0.45, 260 + Math.random() * 200, 0.6 + Math.random() * 1.4);
    const sw = this.swirl;
    if (sw) {
      if (performance.now() > sw.until) this.swirl = null;
      else for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 70;
        this.add(sw.x + Math.cos(a) * r, sw.y + Math.sin(a) * r * 0.75, -Math.sin(a) * 2.4, Math.cos(a) * 1.8 - 0.4, 40 + Math.random() * 30, 0.8 + Math.random() * 1.8, Math.random() < 0.2);
      }
    }
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    this.ps = this.ps.filter((p) => {
      p.life++;
      p.x += p.vx; p.y += p.vy;
      p.vx *= 0.975; p.vy *= 0.975;
      const t = p.life / p.max;
      if (t >= 1) return false;
      const a = Math.sin(Math.PI * t) * 0.9;
      const [r, g, b] = COLORS[p.hue];
      const s = p.size;
      const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s * 4);
      grd.addColorStop(0, `rgba(${r},${g},${b},${a})`);
      grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grd;
      ctx.fillRect(p.x - s * 4, p.y - s * 4, s * 8, s * 8);
      if (p.star) {
        ctx.strokeStyle = `rgba(255,248,225,${a})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(p.x - s * 3, p.y); ctx.lineTo(p.x + s * 3, p.y);
        ctx.moveTo(p.x, p.y - s * 3); ctx.lineTo(p.x, p.y + s * 3);
        ctx.stroke();
      }
      return true;
    });
    if (this.visible && (this.ambient || this.ps.length || this.swirl)) this.kick();
  };
}
