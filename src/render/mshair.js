// ============================================================================
// MAPLESTORY HAIR SHEET
//
// The user supplied a MapleStory hair sheet at src/data/mshair.png: a 10×21
// grid (206 sprites) of hair drawn around a baked-in head that sits at the same
// spot in every cell. We slice it at runtime in the browser: each cell's 78x78
// interior is copied out, the baked-in head/neck is keyed away, and the rest is
// split into a front layer (over the head) and a back layer (behind the body).
//
// Everything degrades gracefully where canvas pixel access or image loading
// is unavailable (jsdom tests): the hair simply isn't drawn.
// ============================================================================

export const MS_SHEET = {
  src: 'src/data/mshair.png',
  cols: 10,
  rows: 21,
  count: 206, // last row holds 6 sprites
};

// All three supplied sheets share this exact grid: 78x78 px cells separated by
// a 5 px (horizontal) / 4 px (vertical) blue border. Slicing by "image width /
// columns" (83.5) instead drifts up to 5 px sideways across a row.
export const GRID = { x0: 5, y0: 4, pitchX: 83, pitchY: 82, size: 78 };
export function cellRect(index, cols = 10) {
  return {
    x: GRID.x0 + (index % cols) * GRID.pitchX,
    y: GRID.y0 + Math.floor(index / cols) * GRID.pitchY,
    w: GRID.size,
    h: GRID.size,
  };
}

// The baked-in head inside a cell, measured on the shaved style (cell 15).
const BAKED = { left: 13, right: 65, hairline: 24, chin: 64, neckBottom: 75 };

export const MS_STYLES = Array.from({ length: MS_SHEET.count }, (_, i) => ({
  id: `ms_${i + 1}`,
  index: i,
  name: `Maple Cut ${i + 1}`,
}));

let sheet = null;
let state = 'idle'; // idle | loading | ready | error
const readyCbs = [];
const cells = new Map();

export function msHairState() { return state; }

export function onMsHairReady(cb) {
  if (state === 'ready') { try { cb(); } catch (e) { /* noop */ } return () => {}; }
  readyCbs.push(cb);
  return () => {
    const i = readyCbs.indexOf(cb);
    if (i >= 0) readyCbs.splice(i, 1);
  };
}

export function preloadMsHair() {
  if (state !== 'idle') return;
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof window.Image === 'undefined') return;
  state = 'loading';
  sheet = new window.Image();
  sheet.onload = () => {
    state = 'ready';
    for (const cb of readyCbs.splice(0)) { try { cb(); } catch (e) { /* noop */ } }
  };
  sheet.onerror = () => { state = 'error'; };
  sheet.src = MS_SHEET.src;
}

// The baked-in skin is bright and warm; pale hair is duller or more neutral.
function isSkin(r, g, b) {
  return r > 238 && g > 140 && b > 110 && (r - b) > 34 && r >= g && g >= b;
}
const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;

// -> { front, back }: `front` is the hair with the baked-in head removed;
// `back` also fills the gap the baked-in neck left, so long hair stays solid
// behind our (slimmer) neck.
function processCell(index) {
  const n = GRID.size;
  const r = cellRect(index, MS_SHEET.cols);
  const c = document.createElement('canvas');
  c.width = n; c.height = n;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx || typeof ctx.getImageData !== 'function') return null;
  ctx.drawImage(sheet, r.x, r.y, n, n, 0, 0, n, n);
  let img;
  try { img = ctx.getImageData(0, 0, n, n); } catch (e) { return null; }
  if (!img || !img.data) return null;
  const d = img.data;
  const src = new Uint8ClampedArray(d);
  const skin = new Uint8Array(n * n);
  for (let y = BAKED.hairline; y <= BAKED.neckBottom; y++) {
    for (let x = BAKED.left; x <= BAKED.right + 1; x++) {
      const i = (y * n + x) * 4;
      if (src[i + 3] > 128 && isSkin(src[i], src[i + 1], src[i + 2])) skin[y * n + x] = 1;
    }
  }
  // Bald styles bake in a skin-coloured scalp: there is no hair to keep.
  let scalp = 0;
  for (let i = 0; i < BAKED.hairline * n * 4; i += 4) {
    if (src[i + 3] > 128 && isSkin(src[i], src[i + 1], src[i + 2])) scalp++;
  }
  if (scalp > 200) {
    ctx.clearRect(0, 0, n, n);
    const bald = { front: c, back: c, level: 62 };
    cells.set(index, bald);
    return bald;
  }
  // Follow the forehead up into gaps between high bangs.
  for (let y = BAKED.hairline - 1; y > 0; y--) {
    for (let x = BAKED.left; x <= BAKED.right; x++) {
      const i = (y * n + x) * 4;
      if ((skin[(y + 1) * n + x] || skin[(y + 1) * n + x - 1] || skin[(y + 1) * n + x + 1]) && isSkin(src[i], src[i + 1], src[i + 2])) skin[y * n + x] = 1;
    }
  }
  // Some faces also carry a near-white shine; grow the skin into it.
  for (let grew = true; grew;) {
    grew = false;
    for (let y = 21; y <= 52; y++) {
      for (let x = BAKED.left + 1; x <= 54; x++) {
        const px = y * n + x, i = px * 4;
        if (skin[px] || src[i] < 247 || src[i + 1] < 230 || src[i] - src[i + 2] < 4) continue;
        if (skin[px - 1] || skin[px + 1] || skin[px - n] || skin[px + n]) { skin[px] = 1; grew = true; }
      }
    }
  }
  const near = (x, y, rad, test) => {
    for (let yy = y - rad; yy <= y + rad; yy++) {
      for (let xx = x - rad; xx <= x + rad; xx++) {
        if (test(xx, yy)) return true;
      }
    }
    return false;
  };
  const skinAt = (x, y) => x >= 0 && y >= 0 && x < n && y < n && skin[y * n + x] === 1;
  const emptyAt = (x, y) => x < 0 || y < 0 || x >= n || y >= n || src[(y * n + x) * 4 + 3] < 40;
  const darkAt = (x, y) => {
    const i = (y * n + x) * 4;
    return x >= 0 && y >= 0 && x < n && y < n && src[i + 3] > 128 && lum(src[i], src[i + 1], src[i + 2]) < 90;
  };
  const removed = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const px = y * n + x, i = px * 4;
      if (!src[i + 3]) continue;
      if (skin[px]) {
        // Feather the hairline: skin touching hair keeps the hair's share.
        const l = lum(src[i], src[i + 1], src[i + 2]);
        const edge = y < BAKED.chin - 4 && l < 218 && near(x, y, 1, darkAt);
        d[i] = 52; d[i + 1] = 46; d[i + 2] = 40;
        d[i + 3] = edge ? 255 * (225 - l) / 165 : 0;
        removed[px] = 1;
        continue;
      }
      if (!near(x, y, 2, skinAt)) continue;
      // Skin on one side and nothing on the other (or the bare neck): the head's own outline.
      if ((y > 40 && near(x, y, 2, emptyAt)) || (y >= BAKED.chin && near(x, y, 1, skinAt))) { d[i + 3] = 0; removed[px] = 1; continue; }
      // Anti-aliased hair edge: turn the skin mixed into it into transparency.
      // The darkest neighbour stands in for the pure hair colour.
      const l = lum(src[i], src[i + 1], src[i + 2]);
      let hair = i, hairL = l;
      for (let yy = Math.max(0, y - 3); yy <= Math.min(n - 1, y + 3); yy++) {
        for (let xx = Math.max(0, x - 3); xx <= Math.min(n - 1, x + 3); xx++) {
          const j = (yy * n + xx) * 4;
          const lj = lum(src[j], src[j + 1], src[j + 2]);
          if (src[j + 3] > 200 && lj < hairL) { hair = j; hairL = lj; }
        }
      }
      if (l > 60 && hairL < 170) {
        const a = Math.max(0, Math.min(1, (225 - l) / (225 - Math.max(60, hairL))));
        for (let k = 0; k < 3; k++) d[i + k] = src[hair + k];
        d[i + 3] = src[i + 3] * a;
      }
      if (y >= BAKED.chin - 2) removed[px] = 1;
    }
  }
  // Tidy the cut around the jaw and neck: drop leftover specks of the
  // baked-in outline, and feather the edge that the removal exposed.
  const seen = new Uint8Array(n * n);
  for (let start = 44 * n; start < n * n; start++) {
    if (seen[start] || d[start * 4 + 3] < 40) continue;
    const blob = [start];
    seen[start] = 1;
    for (let q = 0; q < blob.length; q++) {
      const px = blob[q], x = px % n;
      for (const to of [x > 0 ? px - 1 : -1, x < n - 1 ? px + 1 : -1, px - n, px + n]) {
        if (to < 0 || to >= n * n || seen[to] || d[to * 4 + 3] < 40) continue;
        seen[to] = 1;
        blob.push(to);
      }
    }
    if (blob.length < 24 && blob.some(px => near(px % n, Math.floor(px / n), 3, (x, y) => x >= 0 && x < n && removed[y * n + x]))) {
      for (const px of blob) d[px * 4 + 3] = 0;
    }
  }
  for (let y = BAKED.chin - 14; y < n; y++) {
    for (let x = 1; x < n - 1; x++) {
      const px = y * n + x;
      const open = to => removed[to] && d[to * 4 + 3] < 40;
      if (!removed[px] && (open(px - 1) || open(px + 1) || open(px - n) || open(px + n))) d[px * 4 + 3] *= 0.55;
    }
  }
  const back = document.createElement('canvas');
  back.width = n; back.height = n;
  const bctx = back.getContext('2d');
  try {
    ctx.putImageData(img, 0, 0);
    // Rows whose neck gap has hair on both sides; a few stray rows are just
    // strand tips, so only a run reaching well below the chin is filled.
    const gaps = [];
    for (let y = BAKED.chin - 4; y < n; y++) {
      let lo = -1, hi = -1;
      for (let x = 0; x < n; x++) if (removed[y * n + x]) { if (lo < 0) lo = x; hi = x; }
      if (lo < 0) break;
      // Hair must hug the neck on both sides.
      const solid = (from, to) => {
        for (let x = Math.max(0, from); x <= Math.min(n - 1, to); x++) if (d[(y * n + x) * 4 + 3] > 100) return true;
        return false;
      };
      if (!solid(lo - 3, lo - 1) || !solid(hi + 1, hi + 3)) break;
      gaps.push([y, lo, hi]);
    }
    if (gaps.length < 10) gaps.length = 0;
    for (const [y, lo, hi] of gaps) {
      // Close the feathered pixels bordering the gap too, or they show as a seam.
      for (let x = Math.max(0, lo - 2); x <= Math.min(n - 1, hi + 2); x++) {
        const i = (y * n + x) * 4;
        if (x < lo || x > hi) { if (d[i + 3] > 100) d[i + 3] = 255; continue; }
        d[i] = 34; d[i + 1] = 31; d[i + 2] = 28; d[i + 3] = 255;
      }
    }
    if (bctx) bctx.putImageData(img, 0, 0);
  } catch (e) { return null; }
  // Typical brightness: the few naturally pale styles recolour around their own.
  const levels = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) levels.push(lum(d[i], d[i + 1], d[i + 2]));
  levels.sort((p, q) => p - q);
  const mid = levels[levels.length >> 1] || 0;
  const out = { front: c, back, level: mid > 110 ? mid : 62 };
  cells.set(index, out);
  return out;
}

// Scratch canvas used to recolour a cell without touching the cached original.
// Nearly the whole sheet is black hair, so its brightness (about 20-130) is remapped
// onto the chosen colour; ribbons, flowers and other accessories are kept.
let tint = null;
function tintedCell(cell, color, level) {
  const n = cell.width;
  if (!tint) { tint = document.createElement('canvas'); tint.width = n; tint.height = n; }
  const t = tint.getContext('2d', { willReadFrequently: true });
  if (!t) return cell;
  const img = cell.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, n, n);
  const d = img.data;
  const base = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const l = lum(r, g, b);
    if ((l > 185 && level < 100) || Math.max(r, g, b) - Math.min(r, g, b) > 55) continue;
    const shade = Math.min(1, l / level);
    const shine = Math.max(0, l - level) / 190;
    for (let k = 0; k < 3; k++) d[i + k] = base[k] * shade + (255 - base[k]) * shine;
  }
  t.putImageData(img, 0, 0);
  return tint;
}

// Sheet cell -> MapleStory head sprite. One uniform scale maps the baked-in
// head (13..65 wide, chin at 64) onto the 39x35 in-game head (skull 1..35,
// chin at 34), which also lines the baked-in ear up with the real one.
export const HAIR_FIT = { scale: 0.66, dx: -7.6, dy: -8.4 };

// Draw one hairstyle with the head sprite's top-left at (x, y) and `s` canvas
// units per native MapleStory pixel. Returns true when something was drawn.
export function drawMsHair(ctx, index, x, y, s, color, layer = 'front', strands = null) {
  if (state !== 'ready' || !sheet || !ctx) return false;
  const cell = cells.get(index) || processCell(index);
  if (!cell) return false;
  const sprite = color ? tintedCell(cell[layer], color, cell.level) : cell[layer];
  const size = GRID.size * HAIR_FIT.scale * s;
  try {
    if (strands) strands.draw(ctx, sprite, x + HAIR_FIT.dx * s, y + HAIR_FIT.dy * s, size);
    else ctx.drawImage(sprite, x + HAIR_FIT.dx * s, y + HAIR_FIT.dy * s, size, size);
  } catch (e) { return false; }
  return true;
}
