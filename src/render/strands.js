// Hair that hangs and swings. The hair sprite is treated as a row of locks;
// each lock is a chain of points held at the root (verlet integration), pulled
// by gravity, a light breeze and its neighbours. The sprite's pixels are then
// slid sideways to follow the chains, blending from lock to lock so that the
// hair bends and never tears.
import { makeCanvas } from './sprites.js';
import { clamp } from '../rng.js';

const LOCKS = 9, JOINTS = 5;
const ROOT = 0.34;    // part of the cell above this is scalp and never moves
const REACH = 0.04;   // furthest a tip may swing, as a part of the cell
const SEG = (1 - ROOT) / (JOINTS - 1);

export class Strands {
  constructor() {
    // px,py: position in cell fractions · ox,oy: where it was a step ago
    this.locks = Array.from({ length: LOCKS }, (_, i) => Array.from({ length: JOINTS }, (_, j) => {
      const x = (i + 0.5) / LOCKS, y = ROOT + j * SEG;
      return { x, y, ox: x, oy: y, home: x };
    }));
    this.t = 0;
    this.sheets = new WeakMap(); // hair sprite → its pixels
  }

  step(dt) {
    for (let left = Math.min(dt, 80); left > 0; left -= 16) {
      this.t += 0.016;
      this.locks.forEach((lock, i) => {
        const wind = (Math.sin(this.t * 1.3 + i * 0.5) + 0.6 * Math.sin(this.t * 2.9 + i * 0.9)) * 0.00035;
        for (let j = 1; j < JOINTS; j++) {
          const p = lock[j];
          const vx = (p.x - p.ox) * 0.95, vy = (p.y - p.oy) * 0.95;
          p.ox = p.x; p.oy = p.y;
          const lean = [i - 1, i + 1].filter(n => this.locks[n]).map(n => this.locks[n][j].x - this.locks[n][j].home);
          const beside = lean.reduce((a, b) => a + b, 0) / lean.length;
          p.x += vx + wind * j + (p.home - p.x) * 0.012 + (beside - (p.x - p.home)) * 0.2;
          p.x = clamp(p.x, p.home - REACH, p.home + REACH);
          p.y += vy + 0.0012;
        }
        // keep every segment its own length, root first
        for (let pass = 0; pass < 3; pass++) {
          for (let j = 1; j < JOINTS; j++) {
            const a = lock[j - 1], b = lock[j];
            const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, off = (d - SEG) / d;
            const share = j === 1 ? 1 : 0.5;
            b.x -= dx * off * share; b.y -= dy * off * share;
            if (j > 1) { a.x += dx * off * 0.5; a.y += dy * off * 0.5; }
          }
        }
      });
    }
  }

  /** Sideways shift of a lock at height v (0 top … 1 bottom), in cell fractions. */
  shift(i, v) {
    if (v <= ROOT) return 0;
    const f = Math.min(JOINTS - 1.001, (v - ROOT) / SEG), j = Math.floor(f), lock = this.locks[i];
    const a = lock[j].x - lock[j].home, b = lock[j + 1].x - lock[j + 1].home;
    return a + (b - a) * (f - j);
  }

  /** The same for any point across the hair, blended between the nearest locks. */
  shiftAt(u, v) {
    const f = clamp(u * LOCKS - 0.5, 0, LOCKS - 1), i = Math.min(LOCKS - 2, Math.floor(f));
    return this.shift(i, v) * (1 - f + i) + this.shift(i + 1, v) * (f - i);
  }

  /** Draw a sprite filling (x, y, size, size) with its locks where they hang. */
  draw(ctx, img, x, y, size) {
    const W = img.width, H = img.height;
    let own = this.sheets.get(img);
    if (!own) {
      const canvas = makeCanvas(W, H), cx = canvas.getContext('2d');
      const src = makeCanvas(W, H).getContext('2d');
      src.drawImage(img, 0, 0);
      own = { canvas, cx, from: src.getImageData(0, 0, W, H).data, to: cx.createImageData(W, H) };
      this.sheets.set(img, own);
    }
    const { from, to } = own, out = to.data;
    for (let py = 0; py < H; py++) {
      // the shift changes slowly, so work it out at a few columns and blend
      const at = Array.from({ length: LOCKS + 1 }, (_, i) => this.shiftAt(i / LOCKS, (py + 0.5) / H) * W);
      for (let px = 0; px < W; px++) {
        const c = px / W * LOCKS, i = Math.floor(c);
        const sx = px - (at[i] + (at[i + 1] - at[i]) * (c - i));
        const x0 = Math.floor(sx), f = sx - x0, o = (py * W + px) * 4;
        const a = x0 >= 0 && x0 < W ? (py * W + x0) * 4 : -1, b = x0 + 1 >= 0 && x0 + 1 < W ? (py * W + x0 + 1) * 4 : -1;
        const aa = a < 0 ? 0 : from[a + 3] * (1 - f), ba = b < 0 ? 0 : from[b + 3] * f, sum = aa + ba;
        out[o + 3] = sum;
        if (sum) for (let n = 0; n < 3; n++) out[o + n] = ((aa && from[a + n] * aa) + (ba && from[b + n] * ba)) / sum;
      }
    }
    own.cx.putImageData(to, 0, 0);
    ctx.drawImage(own.canvas, x, y, size, size);
  }
}
