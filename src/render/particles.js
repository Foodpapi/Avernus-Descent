// Small things in the air: embers, snow, dust, sparks, smoke. They live in the
// map (x, y in tiles, z in levels), so terrain in front of them covers them.
const LIMIT = 260;

// size in design px · up/grav in levels per second (²) · glow adds light
// soft: fades out where it meets the ground instead of being cut by it
const KINDS = {
  ember: { size: 1.7, life: 1.5, up: 1.9, wander: 0.35, glow: true },
  spark: { size: 1.6, life: 0.45, grav: -16, glow: true },
  chip: { size: 1.5, life: 0.6, grav: -18 },
  smoke: { size: 9, life: 1.8, up: 1.1, wander: 0.2, grow: 1.4, soft: true, alpha: 0.28 },
  dust: { size: 6, life: 0.6, up: 0.4, grow: 1.6, soft: true, alpha: 0.4 },
  snow: { size: 1.7, life: 6, up: -1.5, wander: 0.5, alpha: 0.85 },
  leaf: { size: 2.2, life: 6, up: -1.1, wander: 0.9, alpha: 0.9 },
  ash: { size: 1.4, life: 5, up: -0.7, wander: 0.6, alpha: 0.6 },
  mote: { size: 1.3, life: 6, up: 0.12, wander: 0.25, alpha: 0.5, glow: true },
  spray: { size: 1.5, life: 0.5, grav: -14, alpha: 0.8 },
};

export class Particles {
  constructor() { this.list = []; this.by = new Map(); this.debt = 0; this.dots = new Map(); }

  add(kind, x, y, z, color, v = {}) {
    if (this.list.length >= LIMIT) return;
    const k = KINDS[kind];
    this.list.push({ k, x, y, z, color, vx: v.x || 0, vy: v.y || 0, vz: (v.z || 0) + (k.up || 0),
      age: 0, life: k.life * (0.7 + Math.random() * 0.6), seed: Math.random() * 6.28 });
  }

  /** Throw a handful outwards from a point. dir leans the burst away from the blow. */
  burst(kind, n, x, y, z, color, speed = 1, dir = { x: 0, y: 0 }) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, s = speed * (0.3 + Math.random() * 0.7);
      this.add(kind, x, y, z, color, { x: Math.cos(a) * s + dir.x * speed, y: Math.sin(a) * s + dir.y * speed, z: KINDS[kind].grav ? 1.5 + Math.random() * 4 : 0 });
    }
  }

  /** `rate` things per second of weather, spread over a w×h map. */
  drift(dt, rate, spawn) {
    this.debt = Math.min(4, this.debt + rate * dt / 1000);
    while (this.debt >= 1) { this.debt--; spawn(); }
  }

  /** @param {(x:number,y:number)=>?number} ground height there, null off the map */
  step(dt, ground) {
    const s = Math.min(0.06, dt / 1000);
    this.by.clear();
    this.list = this.list.filter(p => {
      const { k } = p;
      p.age += s;
      if (p.age > p.life) return false;
      if (k.grav) p.vz += k.grav * s;
      const sway = k.wander ? Math.sin(p.age * 2.1 + p.seed) * k.wander : 0;
      p.x += (p.vx + sway) * s; p.y += (p.vy + sway * 0.6) * s; p.z += p.vz * s;
      const g = ground(Math.floor(p.x), Math.floor(p.y));
      if (g === null) return false;
      p.over = p.z - g;
      if (p.over < 0) {
        if (!k.grav) return false;
        p.z = g; p.over = 0; p.vz *= -0.35; p.vx *= 0.5; p.vy *= 0.5;
      }
      const key = Math.floor(p.y) * 1000 + Math.floor(p.x);
      if (!this.by.has(key)) this.by.set(key, []);
      this.by.get(key).push(p);
      return true;
    });
  }

  dot(color, make) {
    let c = this.dots.get(color);
    if (!c) {
      c = make(32, 32);
      const cx = c.getContext('2d');
      const g = cx.createRadialGradient(16, 16, 0, 16, 16, 16);
      if (g && g.addColorStop) {
        g.addColorStop(0, `rgba(${color},1)`); g.addColorStop(0.45, `rgba(${color},0.55)`); g.addColorStop(1, `rgba(${color},0)`);
      }
      cx.fillStyle = g || `rgb(${color})`;
      cx.fillRect(0, 0, 32, 32);
      this.dots.set(color, c);
    }
    return c;
  }

  /** Paint what hangs over one tile. */
  drawTile(ctx, x, y, scale, project, make) {
    const list = this.by.get(y * 1000 + x);
    if (!list) return;
    ctx.save();
    for (const p of list) {
      const { k } = p, t = p.age / p.life, q = project(p.x, p.y, p.z);
      const r = k.size * scale * (1 + (k.grow || 0) * t) * (k.soft ? 1 : 1.6);
      const fade = Math.min(1, t * 8) * Math.min(1, (1 - t) * 3);
      ctx.globalAlpha = fade * (k.alpha || 1) * (k.soft ? Math.min(1, 0.25 + p.over / 0.8) : 1);
      ctx.globalCompositeOperation = k.glow ? 'lighter' : 'source-over';
      ctx.drawImage(this.dot(p.color, make), q.x - r, q.y - r, r * 2, r * 2);
    }
    ctx.restore();
  }
}
