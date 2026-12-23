// ============================================================================
// MAPLESTORY CHIBI AVATAR
//
// Composes a full-body 2D character from the user-supplied MapleStory assets:
//   • assets/body/white-NNN.png  individual body parts (head, torso, arms)
//   • src/data/mseyes.png        eye pairs (10-column grid)
//   • src/data/msoutfits.png     tops / bottoms / shoes (10-column grid)
//   • src/data/mshair.png        hair (see mshair.js)
//
// Every sheet shares the same character frame (a face oval at FACE), so the
// assembled body is anchored to that oval and the layers line up. The white
// body parts are recoloured with a multiply blend, which keeps their shading
// and outlines while adopting the chosen skin tone.
// ============================================================================

import { drawMsHair, preloadMsHair } from './mshair.js';

// Character frame used by every MapleStory sheet (in one sheet cell).
export const CELL_W = 83.5;
export const CELL_H = 82.2;
export const FACE = { x: 22, y: 34, w: 40, h: 42 };
// Full-body space: taller than one cell because legs extend below it.
export const AVATAR_W = CELL_W;
export const AVATAR_H = 150;

// ---------------------------------------------------------------------------
// Sheets
// ---------------------------------------------------------------------------
const EYES = { src: 'src/data/mseyes.png', cols: 10, rows: 15, count: 150, cellW: 835 / 10, cellH: 1234 / 15 };
const OUTFITS = { src: 'src/data/msoutfits.png', cols: 10, rows: 14, count: 140, cellW: 835 / 10, cellH: 1157 / 14 };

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
  sheetFor(EYES);
  sheetFor(OUTFITS);
  for (const preset of BODY_PRESETS) {
    for (const n of [preset.head, preset.torso, preset.arm]) bodyPartFor(n);
  }
}

// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------
export const BODY_PRESETS = [
  // part numbers are indices in assets/body/white-NNN.png
  { id: 'slim', name: 'Slim', head: 24, torso: 120, arm: 86 },
  { id: 'average', name: 'Average', head: 24, torso: 2, arm: 78 },
  { id: 'broad', name: 'Broad', head: 24, torso: 190, arm: 95 },
];

export const EYE_STYLES = Array.from({ length: EYES.count }, (_, i) => ({
  id: `eye_${i + 1}`,
  index: i,
  name: `Eyes ${i + 1}`,
}));

// Outfit cells: rows 1-4 tops, 5-8 bottoms, 9-14 shoes. Every item is drawn
// twice (animation frames), so only the first of each pair is offered.
function cellsOfRows(rows) {
  const out = [];
  rows.forEach(row => {
    for (let col = 0; col < 10; col += 2) out.push((row - 1) * 10 + col);
  });
  return out;
}

export const OUTFIT_GROUPS = {
  tops: cellsOfRows([1, 2, 3, 4]).map((index, i) => ({ id: `top_${i + 1}`, index, name: `Top ${i + 1}` })),
  bottoms: cellsOfRows([5, 6, 7, 8]).map((index, i) => ({ id: `bottom_${i + 1}`, index, name: `Bottom ${i + 1}` })),
  shoes: cellsOfRows([9, 10, 11, 12, 13, 14]).map((index, i) => ({ id: `shoe_${i + 1}`, index, name: `Shoes ${i + 1}` })),
};

// ---------------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------------
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

// Recolour a white/greyscale sprite: multiply by the tint, keep its alpha.
function tinted(img, color, cacheKey, cache) {
  if (!img) return null;
  if (cache.has(cacheKey)) return cache.get(cacheKey);
  const c = makeCanvas(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const x = c.getContext('2d');
  if (!x) return null;
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'source-over';
  cache.set(cacheKey, c);
  return c;
}

const cellCache = new Map(); // `${src}:${index}` -> canvas with grid lines removed

// Extract one sheet cell once and key out the blue grid border that the rips
// include around every sprite.
function sheetCell(cfg, index) {
  const key = `${cfg.src}:${index}`;
  if (cellCache.has(key)) return cellCache.get(key);
  const s = sheetFor(cfg);
  if (s.state !== 'ready' || !s.img) return null;
  const cw = Math.round(cfg.cellW), ch = Math.round(cfg.cellH);
  const c = makeCanvas(cw, ch);
  const x = c.getContext('2d', { willReadFrequently: true });
  if (!x || typeof x.getImageData !== 'function') return null;
  const col = index % cfg.cols;
  const row = Math.floor(index / cfg.cols);
  x.drawImage(s.img, col * cfg.cellW, row * cfg.cellH, cfg.cellW, cfg.cellH, 0, 0, cw, ch);
  let img;
  try { img = x.getImageData(0, 0, cw, ch); } catch (e) { return null; }
  if (!img || !img.data) return null;
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    if (d[i + 2] > 180 && d[i + 2] > d[i] + 60 && d[i + 1] > 100) d[i + 3] = 0; // grid blue
  }
  try { x.putImageData(img, 0, 0); } catch (e) { return null; }
  cellCache.set(key, c);
  return c;
}

function drawCell(ctx, cfg, index, t = {}) {
  const cell = sheetCell(cfg, index);
  if (!cell) return false;
  const scale = t.scale || 1;
  try {
    ctx.save();
    ctx.translate(t.dx || 0, t.dy || 0);
    ctx.scale(scale, scale);
    ctx.drawImage(cell, 0, 0);
    ctx.restore();
  } catch (e) { return false; }
  return true;
}

// Placement of each sheet layer in avatar space (tuned against the assembled
// body: face box x22-62 y34-79, torso y72-125).
export const LAYER = {
  eyes: { scale: 0.72, dx: 12, dy: 14 },
  top: { scale: 0.68, dx: 13, dy: 66 },
  bottom: { scale: 0.68, dx: 13, dy: 98 },
  shoes: { scale: 0.68, dx: 13, dy: 116 },
};

// Head geometry in sheet space (the hair sheet's face oval).
const SHEET_HEAD = { cx: FACE.x + FACE.w / 2, top: FACE.y, faceH: FACE.h, halfW: FACE.w / 2 };

// The assembled body is tuned in sheet-space units.
const BODY = {
  headFace: { x: 3, y: 7, w: 22, h: 25 }, // face inset inside the head part
  torsoNeckOverlap: 2,
  armShoulder: { x: 2, y: 2 },            // shoulder point inside the arm part
};

const skinCache = new Map();

export function drawBody(ctx, app) {
  const preset = BODY_PRESETS.find(p => p.id === app.body) || BODY_PRESETS[1];
  const headPart = bodyPartFor(preset.head);
  const torsoPart = bodyPartFor(preset.torso);
  const armPart = bodyPartFor(preset.arm);
  if (headPart.state !== 'ready' || torsoPart.state !== 'ready') return false;
  const s = FACE.w / BODY.headFace.w; // native px -> sheet units
  const hx = FACE.x - BODY.headFace.x * s;
  const hy = FACE.y - BODY.headFace.y * s;
  const skin = app.skin;

  // torso: neck at the head's chin
  const chinY = FACE.y + FACE.h;
  const tx = SHEET_HEAD.cx - (torsoPart.img.naturalWidth / 2) * s;
  const ty = chinY - BODY.torsoNeckOverlap * s;
  const torso = tinted(torsoPart.img, skin, `t_${preset.torso}_${skin}`, skinCache);
  if (torso) {
    try { ctx.drawImage(torso, tx, ty, torsoPart.img.naturalWidth * s, torsoPart.img.naturalHeight * s); } catch (e) { /* noop */ }
  }
  // arms: one on each side of the torso, each anchored at its shoulder so the
  // hand extends outward away from the body. The arm sprite is a left arm
  // (shoulder on the left of the sprite, hand to the right), so the viewer's
  // right side (character's left arm) is drawn normally and the viewer's left
  // side (character's right arm) is mirrored. The previous code mirrored the
  // wrong side and anchored by the hand, so both arms were attached backwards.
  if (armPart.state === 'ready' && armPart.img) {
    const arm = tinted(armPart.img, skin, `a_${preset.arm}_${skin}`, skinCache);
    if (arm) {
      const aw = armPart.img.naturalWidth * s;
      const ah = armPart.img.naturalHeight * s;
      const shoulderL = tx + BODY.armShoulder.x * s;
      const shoulderR = tx + torsoPart.img.naturalWidth * s - BODY.armShoulder.x * s;
      const ay = ty + BODY.armShoulder.y * s;
      try {
        // character's left arm (viewer's right): normal, shoulder at right shoulder, hand outward right
        ctx.drawImage(arm, shoulderR - BODY.armShoulder.x * s, ay, aw, ah);
        // character's right arm (viewer's left): mirrored, shoulder at left shoulder, hand outward left
        ctx.save();
        ctx.translate(shoulderL + BODY.armShoulder.x * s, ay);
        ctx.scale(-1, 1);
        ctx.drawImage(arm, 0, 0, aw, ah);
        ctx.restore();
      } catch (e) { /* noop */ }
    }
  }
  // head last (sits over the neck)
  const head = tinted(headPart.img, skin, `h_${preset.head}_${skin}`, skinCache);
  if (head) {
    try { ctx.drawImage(head, hx, hy, headPart.img.naturalWidth * s, headPart.img.naturalHeight * s); } catch (e) { /* noop */ }
  }
  return true;
}

export function drawAvatar(ctx, w, h, app, raceId, opts = {}) {
  if (!ctx) return;
  const S = Math.min(w / AVATAR_W, h / AVATAR_H);
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.translate((w - AVATAR_W * S) / 2, (h - AVATAR_H * S) / 2);
  ctx.scale(S, S);
  if (opts.background !== false) {
    ctx.fillStyle = 'rgba(201,162,39,0.07)';
    ctx.beginPath();
    ctx.ellipse(SHEET_HEAD.cx, 80, 40, 70, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // body, then clothes, then eyes + hair
  drawBody(ctx, app);
  if (app.outfitBottom !== undefined) drawCell(ctx, OUTFITS, app.outfitBottom, LAYER.bottom);
  if (app.outfitTop !== undefined) drawCell(ctx, OUTFITS, app.outfitTop, LAYER.top);
  if (app.outfitShoes !== undefined) drawCell(ctx, OUTFITS, app.outfitShoes, LAYER.shoes);
  drawCell(ctx, EYES, app.eyes !== undefined ? app.eyes : 0, LAYER.eyes);
  drawMsHair(ctx, app.hairIndex, SHEET_HEAD, app.hairColor);
  ctx.restore();
}

// Thumbnails for the option galleries.
export function drawEyeThumb(ctx, size, index) {
  if (!ctx) return;
  const cell = sheetCell(EYES, index);
  if (!cell) return;
  ctx.clearRect(0, 0, size, size);
  try { ctx.drawImage(cell, 8, 22, 68, 48, 0, 0, size, size); } catch (e) { /* noop */ }
}

export function drawOutfitThumb(ctx, size, index) {
  if (!ctx) return;
  const cell = sheetCell(OUTFITS, index);
  if (!cell) return;
  ctx.clearRect(0, 0, size, size);
  try { ctx.drawImage(cell, 0, 0, size, size); } catch (e) { /* noop */ }
}
