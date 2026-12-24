// ============================================================================
// MAPLESTORY CHIBI AVATAR
//
// Composes a full-body 2D character from the user-supplied MapleStory assets:
//   • assets/body/white-NNN.png  individual body parts (head, torso, arms)
//   • src/data/mseyes.png        eye pairs (10-column grid)
//   • src/data/msoutfits.png     tops / bottoms / shoes (10-column grid)
//   • src/data/mshair.png        hair (see mshair.js)
//
// Everything is positioned in native MapleStory pixels on a "stand1" pose. The
// body offsets were recovered by matching these exact part sprites, outline
// pixel for outline pixel, against an in-game character; see RIG below. White
// body parts are recoloured per pixel, which keeps their shading and
// outlines while adopting the chosen skin tone.
// ============================================================================

import { OUTFIT_GROUPS, FITS, wornPiece, drawWorn, outfitFor } from './outfits.js';
import { drawMsHair, preloadMsHair, onMsHairReady, cellRect, GRID, HAIR_FIT } from './mshair.js';

// Character frame in native pixels, and where the head sprite sits in it.
export const AVATAR_W = 56;
export const AVATAR_H = 78;
const HEAD = { x: 10, y: 12 };
// Body parts are 1:1 pixel art while the hair, face and outfit sheets hold 1.5-3
// source pixels per native pixel with feathered edges. Parts are smoothed up to
// this many pixels per native pixel so every layer has the same edge softness.
const PART_RES = 4;

// ---------------------------------------------------------------------------
// Sheets
// ---------------------------------------------------------------------------
const EYES = { src: 'src/data/mseyes.png', count: 150 };
const OUTFITS = { src: 'src/data/msoutfits.png' };

const sheets = new Map(); // src -> { img, state, cbs }
const bodyParts = new Map(); // part number -> { img, state }
const listeners = new Set();
// Screens subscribe so they can redraw as sheets/parts arrive.
export function onAvatarAssetsChanged(cb) { listeners.add(cb); return () => listeners.delete(cb); }
function notify() {
  for (const cb of [...listeners]) { try { cb(); } catch (e) { /* noop */ } }
}

function sheetFor(cfg) {
  let s = sheets.get(cfg.src);
  if (!s) {
    s = { img: null, state: 'idle', cbs: [] };
    sheets.set(cfg.src, s);
  }
  if (s.state === 'idle' && typeof document !== 'undefined' && typeof window !== 'undefined' && window.Image) {
    s.state = 'loading';
    const img = new window.Image();
    img.onload = () => {
      s.img = img;
      s.state = 'ready';
      for (const cb of s.cbs.splice(0)) { try { cb(); } catch (e) { /* noop */ } }
      notify();
    };
    img.onerror = () => { s.state = 'error'; };
    img.src = cfg.src;
  }
  return s;
}

function bodyPartFor(n) {
  let s = bodyParts.get(n);
  if (!s) {
    s = { img: null, state: 'idle' };
    bodyParts.set(n, s);
  }
  if (s.state === 'idle' && typeof document !== 'undefined' && typeof window !== 'undefined' && window.Image) {
    s.state = 'loading';
    const img = new window.Image();
    img.onload = () => { s.img = img; s.state = 'ready'; notify(); };
    img.onerror = () => { s.state = 'error'; };
    img.src = `assets/body/white-${String(n).padStart(3, '0')}.png`;
  }
  return s;
}

export function preloadAvatar() {
  preloadMsHair();
  onMsHairReady(notify);
  sheetFor(EYES);
  sheetFor(OUTFITS);
  for (const n of [BODY.head, BODY.torso, BODY.arm]) bodyPartFor(n);
}

// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------
// One body, three builds: Slim and Broad scale everything below the neck
// (clothes included) by 10%; the head never changes.
export const BODY_PRESETS = [
  { id: 'slim', name: 'Slim', scale: 0.9 },
  { id: 'average', name: 'Average', scale: 1 },
  { id: 'broad', name: 'Broad', scale: 1.1 },
];

// The "stand1" pose: parts are indices in assets/body/white-NNN.png, offsets
// are relative to the head sprite's top-left corner, in native pixels.
export const BODY = {
  head: 24,
  torso: 116, torsoAt: [6, 33], // includes the far arm, legs and feet
  arm: 115, armAt: [24, 35],    // near arm
  neck: { x: 20, y: 33.5 },     // builds scale around this point
  ground: 64,
};

export const EYE_STYLES = Array.from({ length: EYES.count }, (_, i) => ({
  id: `eye_${i + 1}`,
  index: i,
  name: `Eyes ${i + 1}`,
}));

export { OUTFIT_GROUPS, FITS };

// ---------------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------------
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

// Recolour a white/greyscale sprite. RAMP is MapleStory's own skin shading,
// sampled from an in-game body: how much of the base colour's green and blue
// is left at each grey level (red stays full), hence the warm orange shadows.
const RAMP = [
  [136, 0.643, 0.167], [153, 0.714, 0.333], [170, 0.786, 0.417], [187, 0.822, 0.6],
  [204, 0.857, 0.667], [221, 0.929, 0.78], [238, 0.945, 0.86], [255, 1, 1],
];
function shade(rgb, grey) {
  // Green, blue and purple hides just darken; orange shadows would look dirty.
  if (rgb[0] <= rgb[1] || rgb[0] <= rgb[2] || rgb[1] < rgb[2]) return rgb.map(c => c * (0.25 + 0.75 * grey / 255));
  let i = 1;
  while (i < RAMP.length - 1 && grey > RAMP[i][0]) i++;
  const [g0, a0, b0] = RAMP[i - 1], [g1, a1, b1] = RAMP[i];
  const t = Math.max(0, Math.min(1, (grey - g0) / (g1 - g0)));
  return [rgb[0], rgb[1] * (a0 + (a1 - a0) * t), rgb[2] * (b0 + (b1 - b0) * t)];
}

// Pixel art -> smooth sprite at PART_RES, with a 1 px margin so edges can
// feather outwards. The silhouette and the ink lines are each blurred and cut
// at a threshold, which turns stair-steps into curves with an anti-aliased
// edge; the shading in between is simply blended.
const BLUR = 0.6;       // gaussian sigma, native pixels
const EDGE_GAIN = 1.9;  // threshold steepness; higher is crisper
const INK = 50;         // grey level below which a pixel is outline
const edge = (v, at) => Math.max(0, Math.min(1, (v - at) * EDGE_GAIN + 0.5));
function smoothSprite(d, w, h) {
  const ow = (w + 2) * PART_RES, oh = (h + 2) * PART_RES;
  const c = makeCanvas(ow, oh);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(ow, oh);
  const o = img.data;
  const near = pos => {
    const list = [];
    for (let i = Math.floor(pos) - 2; i <= Math.floor(pos) + 2; i++) {
      list.push([i, Math.exp(-((i + 0.5 - pos) ** 2) / (2 * BLUR * BLUR))]);
    }
    return list;
  };
  const cols = Array.from({ length: ow }, (_, x) => near((x + 0.5) / PART_RES - 1));
  for (let y = 0; y < oh; y++) {
    const rows = near((y + 0.5) / PART_RES - 1);
    for (let x = 0; x < ow; x++) {
      let all = 0, solid = 0, ink = 0, fill = 0, r = 0, g = 0, b = 0;
      for (const [sy, wy] of rows) {
        for (const [sx, wx] of cols[x]) {
          const k = wx * wy;
          all += k;
          if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
          const i = (sy * w + sx) * 4;
          if (d[i + 3] < 128) continue;
          solid += k;
          if (!d[i] && !d[i + 1] && !d[i + 2]) { ink += k; continue; }
          fill += k;
          r += d[i] * k; g += d[i + 1] * k; b += d[i + 2] * k;
        }
      }
      const alpha = edge(solid / all, 0.58);
      if (!alpha) continue;
      const light = fill ? edge(fill / all, 0.46) / fill : 0;
      const i = (y * ow + x) * 4;
      o[i] = r * light; o[i + 1] = g * light; o[i + 2] = b * light;
      o[i + 3] = alpha * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function tinted(img, color, cacheKey, cache, fix) {
  if (!img) return null;
  if (cache.has(cacheKey)) return cache.get(cacheKey);
  const c = makeCanvas(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const x = c.getContext('2d', { willReadFrequently: true });
  if (!x || typeof x.getImageData !== 'function') return null;
  x.drawImage(img, 0, 0);
  let px;
  try { px = x.getImageData(0, 0, c.width, c.height); } catch (e) { return null; }
  if (!px || !px.data) return null;
  const d = px.data;
  if (fix) fix(d, c.width);
  const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] < INK) { d[i] = d[i + 1] = d[i + 2] = 0; continue; }
    const c3 = shade(rgb, d[i]);
    for (let k = 0; k < 3; k++) d[i + k] = c3[k] + 1;
  }
  const out = smoothSprite(d, c.width, c.height);
  cache.set(cacheKey, out);
  return out;
}

// The head's eye sockets are deeply shaded for the original faces; behind ours
// that reads as a smudge between the eyes, so keep only a hint of it.
function softSockets(d, w) {
  for (let y = 17; y <= 27; y++) {
    for (let x = 3; x <= 28; x++) {
      const i = (y * w + x) * 4;
      if (d[i] > 90) d[i] = 255 - (255 - d[i]) * 0.2;
    }
  }
}

// Last column of the far arm on each torso-sprite row.
const FAR_ARM = [-1, -1, 9, 9, 9, 9, 8, 8, 7, 7, 6, 6, 6, 6, 6, 6, 7, 7, 7, 7, 7];

// The far arm is painted on the torso sprite; isolate it so it can hang in
// front of a shirt like the near one.
function farArm(d, w) {
  for (let i = 0; i < d.length; i += 4) {
    const x = (i / 4) % w, y = Math.floor(i / 4 / w);
    if (y > 20 || x > FAR_ARM[y]) d[i + 3] = 0;
  }
}

const cellCache = new Map(); // `${src}:${index}` -> { canvas, box }

// Extract one 78x78 sheet cell and measure the art's bounding box inside it.
function sheetCell(cfg, index) {
  const key = `${cfg.src}:${index}`;
  if (cellCache.has(key)) return cellCache.get(key);
  const s = sheetFor(cfg);
  if (s.state !== 'ready' || !s.img) return null;
  const n = GRID.size;
  const r = cellRect(index);
  const c = makeCanvas(n, n);
  const x = c.getContext('2d', { willReadFrequently: true });
  if (!x || typeof x.getImageData !== 'function') return null;
  x.drawImage(s.img, r.x, r.y, n, n, 0, 0, n, n);
  let img;
  try { img = x.getImageData(0, 0, n, n); } catch (e) { return null; }
  if (!img || !img.data) return null;
  let x0 = n, y0 = n, x1 = -1, y1 = -1;
  for (let i = 3, px = 0; i < img.data.length; i += 4, px++) {
    if (img.data[i] < 100) continue;
    const cx = px % n, cy = (px - cx) / n;
    if (cx < x0) x0 = cx;
    if (cx > x1) x1 = cx;
    if (cy < y0) y0 = cy;
    if (cy > y1) y1 = cy;
  }
  const out = { canvas: c, data: img.data, size: n, box: { x: x0, y: y0, w: Math.max(1, x1 - x0 + 1), h: Math.max(1, y1 - y0 + 1) } };
  cellCache.set(key, out);
  return out;
}

// ---------------------------------------------------------------------------
// Rig: native pixels, relative to the head sprite's top-left corner
// ---------------------------------------------------------------------------
export const RIG = {
  // The sheet zooms faces in more than the hair sheet does. This puts the eyes
  // on the head's eye sockets (y 24) and the mouth above the chin (y 31),
  // shifted left of the skull's middle because the head is a 3/4 view.
  eyes: { scale: 0.37, dx: 0.9, dy: 9.8 },
};
const CHIN_Y = 34;
const FOOT_Y = 60.5;

const skinCache = new Map();

function drawPart(ctx, n, skin, at, prep) {
  const part = bodyPartFor(n);
  if (part.state !== 'ready' || !part.img) return;
  const sprite = tinted(part.img, skin, `${n}_${skin}_${prep ? prep.name : ''}`, skinCache, prep);
  if (!sprite) return;
  try { ctx.drawImage(sprite, at[0] - 1, at[1] - 1, sprite.width / PART_RES, sprite.height / PART_RES); } catch (e) { /* noop */ }
}

// Paint the layers back to front; one unit is one native pixel.
function compose(ctx, app, strands) {
  const { scale } = BODY_PRESETS.find(p => p.id === app.body) || BODY_PRESETS[1];
  const { skin } = app;
  const wear = (group, index) => wornPiece(group, index, app.fit, i => sheetCell(OUTFITS, i));
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // Feet stay on the ground, so the head rides up or down with the build.
  ctx.translate(0, (BODY.ground - BODY.neck.y) * (1 - scale));

  drawMsHair(ctx, app.hairIndex, 0, 0, 1, app.hairColor, 'back', strands);

  ctx.save();
  ctx.translate(BODY.neck.x, BODY.neck.y);
  ctx.scale(scale, scale);
  ctx.translate(-BODY.neck.x, -BODY.neck.y);
  // The whole body first, then the clothes on top of it.
  const shoes = wear('shoes', app.outfitShoes);
  const top = wear('tops', app.outfitTop);
  const bottom = !(top && top.robe) && wear('bottoms', app.outfitBottom);
  ctx.save();
  // Closed shoes hold the feet: drawn whole, they would show between the soles.
  if (shoes && !shoes.sandal) { ctx.beginPath(); ctx.rect(-HEAD.x, 0, AVATAR_W, FOOT_Y); ctx.clip(); }
  drawPart(ctx, BODY.torso, skin, BODY.torsoAt);
  ctx.restore();
  if (bottom) drawWorn(ctx, bottom.body);
  if (shoes) drawWorn(ctx, shoes.body);
  if (top) drawWorn(ctx, top.body);
  // Arms hang in front of the clothes, each in its own sleeve.
  if (bottom || top) drawPart(ctx, BODY.torso, skin, BODY.torsoAt, farArm);
  if (top) drawWorn(ctx, top.far);
  drawPart(ctx, BODY.arm, skin, BODY.armAt);
  if (top) { drawWorn(ctx, top.near); drawWorn(ctx, top.over); }
  ctx.restore();

  drawPart(ctx, BODY.head, skin, [0, 0], softSockets);
  const eyes = sheetCell(EYES, app.eyes !== undefined ? app.eyes : 0);
  if (eyes) {
    const size = GRID.size * RIG.eyes.scale;
    try { ctx.drawImage(eyes.canvas, RIG.eyes.dx, RIG.eyes.dy, size, size); } catch (e) { /* noop */ }
  }
  // Above the chin hair covers the face; below it, it stays behind the body.
  ctx.save();
  ctx.beginPath();
  ctx.rect(-HEAD.x, -HEAD.y * 2, AVATAR_W, HEAD.y * 2 + CHIN_Y);
  ctx.clip();
  drawMsHair(ctx, app.hairIndex, 0, 0, 1, app.hairColor, 'front', strands);
  ctx.restore();
}

export function drawAvatar(ctx, w, h, app, raceId, opts = {}) {
  if (!ctx) return;
  const S = Math.min(w / AVATAR_W, h / AVATAR_H);
  const ox = (w - AVATAR_W * S) / 2;
  const oy = (h - AVATAR_H * S) / 2;
  ctx.clearRect(0, 0, w, h);
  if (opts.background !== false) {
    ctx.fillStyle = 'rgba(201,162,39,0.07)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, AVATAR_W * S * 0.48, AVATAR_H * S * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Drawn straight at output resolution: one smoothing step for every layer.
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(S, S);
  ctx.translate(HEAD.x, HEAD.y);
  compose(ctx, app, opts.strands);
  ctx.restore();
}

// Head + hair only, for the hairstyle gallery.
export function drawHeadThumb(ctx, size, app) {
  if (!ctx) return;
  const s = size / (GRID.size * HAIR_FIT.scale);
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(s, s);
  ctx.translate(-HAIR_FIT.dx, -HAIR_FIT.dy);
  drawMsHair(ctx, app.hairIndex, 0, 0, 1, app.hairColor, 'back');
  drawPart(ctx, BODY.head, app.skin, [0, 0], softSockets);
  drawMsHair(ctx, app.hairIndex, 0, 0, 1, app.hairColor, 'front');
  ctx.restore();
}

// Thumbnails for the option galleries.
export function drawEyeThumb(ctx, size, index) {
  if (!ctx) return;
  const cell = sheetCell(EYES, index);
  if (!cell) return;
  ctx.clearRect(0, 0, size, size);
  try { ctx.drawImage(cell.canvas, 3, 6, 72, 72, 0, 0, size, size); } catch (e) { /* noop */ }
}

// The gallery shows the inventory icon of the chosen cut, as the game does.
export function drawOutfitThumb(ctx, size, group, index, fit) {
  if (!ctx) return;
  const pick = outfitFor(group, index, fit);
  const cell = pick && sheetCell(OUTFITS, pick.icon);
  if (!cell) return;
  ctx.clearRect(0, 0, size, size);
  try { ctx.drawImage(cell.canvas, 0, 0, size, size); } catch (e) { /* noop */ }
}
