// Baked light for the isometric scenes.
//
// The map is a height field (each column is ground, block, or scenery of some
// height), and every tile gets a small patch of light samples from it:
//   sun   direct light, by marching a ray to the sun (soft-edged shadow map)
//   sky   how open the spot is (ambient occlusion)
//   glow  coloured light from lava, fire and braziers: straight from each
//         source with occlusion, then one bounce off the ground nearby
// Only tiles near something that changed are worked out again.

export const RES = 4;             // samples per tile edge
export const PATCH = RES + 2;     // a patch overlaps its neighbours by one sample
const REACH = 5;                  // tiles a change or a glow can affect
const STEP = 0.14;
// Towards the sun, in tiles; z climbs SLOPE levels per tile travelled.
export const SUN = { x: -0.27, y: 0.963, slope: 2 };

const hex = (c) => {
  const n = parseInt(String(c || '#808080').slice(1), 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
};

export class LightMap {
  /**
   * @param {number} w
   * @param {number} h
   */
  constructor(w, h) {
    this.w = w; this.h = h;
    this.cells = null;
    this.patches = new Array(w * h).fill(null); // {sun, sky, glow: Float32Array}
    this.version = new Uint32Array(w * h);
    this.lastMs = 0; this.lastTiles = 0;
  }

  /**
   * @param {(x:number,y:number)=>{z:number, top:number, radius:number, glow:?number[], albedo:string}} probe
   *   z: surface height · top/radius: scenery standing on it · glow: emitted colour
   * @returns {number} tiles rebaked
   */
  update(probe) {
    const { w, h } = this;
    const t0 = performance.now();
    const next = [];
    const changed = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const c = probe(x, y);
        c.sig = `${c.z}|${c.top}|${c.glow}`;
        c.rgb = hex(c.albedo);
        next.push(c);
        const old = this.cells && this.cells[y * w + x];
        if (!old || old.sig !== c.sig) changed.push([x, y]);
      }
    }
    if (!changed.length) return 0;
    this.cells = next;
    this.sources = [];
    next.forEach((c, i) => {
      if (c.glow) this.sources.push({ x: i % w + 0.5, y: Math.floor(i / w) + 0.5, z: c.z + (c.top ? c.top + 0.3 : 0.35), rgb: c.glow, k: i });
    });
    const dirty = new Set();
    for (const [cx, cy] of changed) {
      for (let y = Math.max(0, cy - REACH); y <= Math.min(h - 1, cy + REACH); y++) {
        for (let x = Math.max(0, cx - REACH); x <= Math.min(w - 1, cx + REACH); x++) dirty.add(y * w + x);
      }
    }
    // direct glow per tile first, so the bounce can gather it
    this.direct = next.map((c, i) => this._glowAt(i % w + 0.5, Math.floor(i / w) + 0.5, c.z + 0.05, i));
    for (const k of dirty) this._bake(k);
    this.lastMs = performance.now() - t0;
    this.lastTiles = dirty.size;
    return dirty.size;
  }

  // Height at a point; scenery counts as a round post.
  heightAt(x, y) {
    const tx = Math.floor(x), ty = Math.floor(y);
    if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return -9;
    const c = this.cells[ty * this.w + tx];
    if (c.top) {
      const dx = x - tx - 0.5, dy = y - ty - 0.5;
      if (dx * dx + dy * dy < c.radius * c.radius) return c.z + c.top;
    }
    return c.z;
  }

  _sunAt(x, y, z, own) {
    let lit = 0;
    for (let i = 0; i < 3; i++) {
      const a = (i - 1) * 0.12;
      const dx = SUN.x + a * SUN.y, dy = SUN.y - a * SUN.x;
      let clear = 1;
      for (let t = STEP; t < 2.4; t += STEP) {
        const px = x + dx * t, py = y + dy * t;
        if (Math.floor(py) * this.w + Math.floor(px) === own && !this.cells[own].top) continue;
        if (this.heightAt(px, py) > z + SUN.slope * t) { clear = 0; break; }
      }
      lit += clear;
    }
    return lit / 3;
  }

  _skyAt(x, y, z) {
    let open = 0;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.2;
      let up = 0;
      for (const t of [0.15, 0.4, 0.75]) {
        up = Math.max(up, (this.heightAt(x + Math.cos(a) * t, y + Math.sin(a) * t) - z) / t);
      }
      open += 1 / (1 + Math.max(0, up) * 0.45);
    }
    return open / 8;
  }

  _glowAt(x, y, z, own) {
    const out = [0, 0, 0];
    for (const s of this.sources) {
      const dx = s.x - x, dy = s.y - y, d = Math.hypot(dx, dy);
      if (d > REACH - 0.5) continue;
      let seen = 1;
      const n = Math.ceil(d / 0.3);
      for (let i = 1; i < n; i++) {
        const t = i / n, px = x + dx * t, py = y + dy * t;
        const k = Math.floor(py) * this.w + Math.floor(px);
        if (k === s.k || k === own) continue;
        if (this.heightAt(px, py) > z + (s.z - z) * t + 0.05) { seen = 0; break; }
      }
      if (!seen) continue;
      const fade = 1 - d / (REACH - 0.5);
      const f = fade * fade / (0.6 + d * d * 0.55);
      out[0] += s.rgb[0] * f; out[1] += s.rgb[1] * f; out[2] += s.rgb[2] * f;
    }
    return out;
  }

  // One bounce: light that landed on nearby ground, tinted by that ground.
  _bounceAt(tx, ty, z) {
    const out = [0, 0, 0];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const x = tx + dx, y = ty + dy;
        if ((!dx && !dy) || x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
        const k = y * this.w + x, c = this.cells[k], e = this.direct[k];
        if (c.z < z - 1.2) continue;
        for (let i = 0; i < 3; i++) out[i] += e[i] * c.rgb[i] * 0.11;
      }
    }
    return out;
  }

  _bake(k) {
    const tx = k % this.w, ty = Math.floor(k / this.w), c = this.cells[k];
    const p = this.patches[k] || (this.patches[k] = { sun: new Float32Array(PATCH * PATCH), sky: new Float32Array(PATCH * PATCH), glow: new Float32Array(PATCH * PATCH * 3) });
    const bounce = this.sources.length ? this._bounceAt(tx, ty, c.z) : [0, 0, 0];
    for (let j = 0; j < PATCH; j++) {
      for (let i = 0; i < PATCH; i++) {
        // The outer ring samples just over the border, so level ground blends;
        // a taller neighbour would swallow it, so then stay on this side.
        let x = tx + (i - 0.5) / RES, y = ty + (j - 0.5) / RES;
        if (this.heightAt(x, y) !== c.z) {
          x = Math.min(tx + 0.98, Math.max(tx + 0.02, x)); y = Math.min(ty + 0.98, Math.max(ty + 0.02, y));
        }
        const z = c.z + 0.04, at = j * PATCH + i;
        p.sun[at] = this._sunAt(x, y, z, k);
        p.sky[at] = this._skyAt(x, y, z);
        const g = this.sources.length ? this._glowAt(x, y, z, k) : bounce;
        for (let n = 0; n < 3; n++) p.glow[at * 3 + n] = g[n] + (this.sources.length ? bounce[n] : 0);
      }
    }
    this.version[k]++;
  }

  /** Light on whatever stands in the middle of a point: {sun, sky, glow:[r,g,b]} */
  sample(x, y) {
    const tx = Math.max(0, Math.min(this.w - 1, Math.floor(x))), ty = Math.max(0, Math.min(this.h - 1, Math.floor(y)));
    const p = this.patches[ty * this.w + tx];
    if (!p) return { sun: 1, sky: 1, glow: [0, 0, 0] };
    const i = Math.min(PATCH - 2, 1 + Math.floor((x - tx) * RES)), j = Math.min(PATCH - 2, 1 + Math.floor((y - ty) * RES));
    const at = j * PATCH + i;
    return { sun: p.sun[at], sky: p.sky[at], glow: [p.glow[at * 3], p.glow[at * 3 + 1], p.glow[at * 3 + 2]] };
  }

  /** Glow falling on a cliff face, at its foot. */
  glowAt(x, y, z) { return this.sources && this.sources.length ? this._glowAt(x, y, z, -1) : [0, 0, 0]; }
}
