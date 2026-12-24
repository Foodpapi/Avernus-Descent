// Scenery that breaks: the picture is cut into jagged pieces that fly apart,
// tumble, bounce on the ground they stood on and fade.
const GRAVITY = 620; // design px per second²
const LIFE = 1.25;   // seconds

/** Cut a w×h rectangle into triangles over a jittered grid. */
export function shatter(w, h, rand = Math.random, cols = 3, rows = 5) {
  const p = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const edgeX = i === 0 || i === cols, edgeY = j === 0 || j === rows;
      p.push([(i + (edgeX ? 0 : (rand() - 0.5) * 0.7)) * w / cols, (j + (edgeY ? 0 : (rand() - 0.5) * 0.7)) * h / rows]);
    }
  }
  const out = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
      const tris = rand() < 0.5 ? [[a, b, c], [b, d, c]] : [[a, b, d], [a, d, c]];
      for (const t of tris) out.push(t.map(k => p[k]));
    }
  }
  return out;
}

export class Debris {
  constructor() { this.bits = []; this.whole = []; }

  /** Break a sprite standing on a tile. Sizes in design px; `wait` ms before it goes. */
  add(img, tx, ty, z, w, h, foot, wait = 0, rand = Math.random) {
    if (wait > 0) this.whole.push({ img, tx, ty, z, w, h, foot, left: wait });
    for (const tri of shatter(w, h, rand)) {
      const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
      this.bits.push({
        img, w, h, tx, ty, z, tri: tri.map(([x, y]) => [x - cx, y - cy]), cx, cy,
        x: cx - w / 2, up: Math.max(0, h - cy), foot,
        vx: (cx - w / 2) * 3 + (rand() - 0.5) * 60, vup: 60 + rand() * 110 + (h - cy) * 0.8,
        a: 0, va: (rand() - 0.5) * 14, age: -wait / 1000,
      });
    }
  }

  /** @returns {boolean} true while pieces are still moving */
  step(dt) {
    for (const o of this.whole) o.left -= dt;
    this.whole = this.whole.filter(o => o.left > 0);
    const s = Math.min(0.05, dt / 1000);
    for (const b of this.bits) {
      b.age += s;
      if (b.age < 0) continue; // the blow has not landed yet
      b.vup -= GRAVITY * s;
      b.x += b.vx * s; b.up += b.vup * s; b.a += b.va * s;
      if (b.up < 0) { b.up = 0; b.vup *= -0.38; b.vx *= 0.6; b.va *= 0.5; }
    }
    this.bits = this.bits.filter(b => b.age < LIFE);
    return this.bits.length > 0;
  }

  /** Pieces of what stood on one tile. center(x, y, z) is a tile's centre on screen. */
  draw(ctx, scale, center, tx, ty) {
    for (const o of this.whole) {
      if (o.tx !== tx || o.ty !== ty) continue;
      const c = center(tx, ty, o.z);
      ctx.drawImage(o.img, c.x - o.w * scale / 2, c.y + (o.foot - o.h) * scale, o.w * scale, o.h * scale);
    }
    for (const b of this.bits) {
      if (b.age < 0) continue;
      if (b.tx !== tx || b.ty !== ty) continue;
      const c = center(b.tx, b.ty, b.z);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (LIFE - b.age) * 2.5);
      ctx.translate(c.x + b.x * scale, c.y + (b.foot - b.up) * scale);
      ctx.rotate(b.a);
      ctx.scale(scale, scale);
      ctx.beginPath();
      b.tri.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(b.img, -b.cx, -b.cy, b.w, b.h);
      ctx.restore();
    }
  }
}
