// The angled view: a grid of blocks seen from above and to one side.
//
// The map's x axis runs down-right on screen and y runs down-left, so "nearer
// the camera" means a larger x+y. z is height, counted in elevation levels.
// Everything on screen that belongs to a tile must go through project(), and
// every click through pick(), so the picture and the mouse cannot disagree.
//
// Sizes below are design px; `view.s` scales them to the canvas.
import { FACE, FACES, PROPS } from './isoart.js';
import { getCached, loadAsset } from './assets.js';
import { makeCanvas, objectSprite } from './sprites.js';
import { COMMON_PROPS } from '../data/isothemes.js';

export const HW = 22;      // half a tile's width on screen
export const HH = 15;      // half its height: the camera looks down at ~45°
export const LEVEL = 17;   // screen height of one elevation level
export const WALL_Z = 2.2; // walls at the back
const CURB_Z = 0.45;       // walls at the front stay low so they hide nothing
const INNER_WALL_Z = 1.7;
const BASE_Z = -1.3;       // how far the whole map drops below ground
const COURSE_Z = 1.45;     // height of one square face
const PROP_SCALE = 0.37;   // props.png px → design px: a house fills one tile
const HEADROOM = 26;

const TILES_PNG = 'iso/tiles.png', PROPS_PNG = 'iso/props.png';
const PROP_SIZE = { house: 1.12, house_purple: 1.12, tree: 1.35, tree_blue: 1.4, tree_orange: 1.35, table: 1.25, barrel: 0.85, bush: 1.35, tree_small: 1.4, brazier: 1.3, logs: 1.25, stump: 1.15, firepit: 1.15 };

// ---------------------------------------------------------------- geometry

/**
 * @typedef {object} IsoMap  what the drawing code needs to know about a map
 * @property {number} w
 * @property {number} h
 * @property {Array<Array<object>>} grid  tiles: {ground, obstacle, elevation, hazard}
 * @property {object} loc                 location ({ground})
 * @property {object} theme               from data/isothemes.js
 * @property {(x:number,y:number)=>('hidden'|'dim'|'clear')} sight
 * @property {Map<number,number>} [raised] extra block height by tile key (conjured walls)
 */

export function makeView(map, cw, ch, dpr = 1, maxScale = 3) {
  const w = (map.w + map.h) * HW + 16;
  const h = (map.w + map.h) * HH + WALL_Z * LEVEL + HEADROOM - BASE_Z * LEVEL + 8;
  const s = Math.min(cw / w, ch / h, maxScale);
  return {
    s, cw, ch, dpr,
    ox: cw / 2 + ((map.h - map.w) * HW * s) / 2,
    oy: (ch - h * s) / 2 + (WALL_Z * LEVEL + HEADROOM) * s,
  };
}

// Height ÷ width of the map in this view: lets a scene size its canvas.
export function viewRatio(map) {
  return ((map.w + map.h) * HH + WALL_Z * LEVEL + HEADROOM - BASE_Z * LEVEL + 8) / ((map.w + map.h) * HW + 16);
}

export function project(view, x, y, z = 0) {
  return { x: view.ox + (x - y) * HW * view.s, y: view.oy + ((x + y) * HH - z * LEVEL) * view.s };
}

// Height of what you would stand on. Unseen tiles give nothing away.
export function groundZ(map, x, y) {
  const t = map.grid[y] && map.grid[y][x];
  if (!t || map.sight(x, y) === 'hidden') return 0;
  if (t.obstacle === 'rift') return -1;
  if (t.hazard === 'water' || t.hazard === 'lava') return -0.4;
  return t.elevation || 0;
}

function blockZ(map, x, y) {
  const t = map.grid[y] && map.grid[y][x];
  if (!t) return BASE_Z;
  const z = groundZ(map, x, y);
  if (map.sight(x, y) === 'hidden') return z;
  if (t.obstacle === 'wall') {
    if (x === map.w - 1 || y === map.h - 1) return x === 0 || y === 0 ? WALL_Z : CURB_Z;
    return z + (x === 0 || y === 0 ? WALL_Z : INNER_WALL_Z);
  }
  return z + ((map.raised && map.raised.get(y * map.w + x)) || 0);
}

export function tileCenter(view, map, x, y) {
  return project(view, x + 0.5, y + 0.5, groundZ(map, x, y));
}

// Tile under a canvas point, or null. Walks front to back, so a tall block
// wins over what it hides; its visible sides count as the tile too.
export function pick(view, map, px, py) {
  for (let d = map.w + map.h - 2; d >= 0; d--) {
    for (let x = Math.min(d, map.w - 1); x >= 0 && d - x < map.h; x--) {
      const y = d - x;
      const z = blockZ(map, x, y);
      const c = project(view, x + 0.5, y + 0.5, z);
      const u = Math.abs(px - c.x) / (HW * view.s);
      if (u > 1) continue;
      const half = (1 - u) * HH * view.s;
      const nz = px < c.x ? blockZ(map, x, y + 1) : blockZ(map, x + 1, y);
      const drop = Math.max(0, z - nz) * LEVEL * view.s;
      if (py >= c.y - half && py <= c.y + half + drop) return { x, y };
    }
  }
  return null;
}

// ---------------------------------------------------------------- overlays

// Highlights are collected first and painted tile by tile with the terrain,
// so a ledge in front properly covers the glow on the ground behind it.
export class Decals {
  constructor(map) { this.map = map; this.by = new Map(); }

  _add(x, y, d) {
    if (x < 0 || y < 0 || x >= this.map.w || y >= this.map.h) return;
    const k = y * this.map.w + x;
    if (!this.by.has(k)) this.by.set(k, []);
    this.by.get(k).push(d);
  }

  fill(x, y, color) { this._add(x, y, { fill: color }); }

  // inset is a fraction of the tile; width is in design px
  ring(x, y, color, width = 2, inset = 0.08) { this._add(x, y, { stroke: color, width, inset }); }

  // Everything within r tiles, counting diagonals as one: the shape the rules use.
  area(cx, cy, r, fill, edge, width = 2) {
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if (fill) this._add(x, y, { fill });
        if (edge) this._add(x, y, { edge, width, sides: [y === cy - r, x === cx + r, y === cy + r, x === cx - r] });
      }
    }
  }
}

function diamond(ctx, view, x, y, z, inset = 0) {
  const a = inset, b = 1 - inset;
  const p = [project(view, x + a, y + a, z), project(view, x + b, y + a, z), project(view, x + b, y + b, z), project(view, x + a, y + b, z)];
  ctx.beginPath();
  ctx.moveTo(p[0].x, p[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(p[i].x, p[i].y);
  ctx.closePath();
  return p;
}

function drawDecals(ctx, view, x, y, z, list) {
  for (const d of list) {
    if (d.fill) {
      diamond(ctx, view, x, y, z);
      ctx.fillStyle = d.fill;
      ctx.fill();
    } else if (d.stroke) {
      diamond(ctx, view, x, y, z, d.inset);
      ctx.strokeStyle = d.stroke;
      ctx.lineWidth = d.width * view.s;
      ctx.stroke();
    } else if (d.edge) {
      const p = diamond(ctx, view, x, y, z, 0.03);
      ctx.strokeStyle = d.edge;
      ctx.lineWidth = d.width * view.s;
      ctx.beginPath();
      d.sides.forEach((on, i) => {
        if (!on) return;
        const q = p[(i + 1) % 4];
        ctx.moveTo(p[i].x, p[i].y);
        ctx.lineTo(q.x, q.y);
      });
      ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------- blocks

function sheet(path) {
  const img = getCached(path);
  if (!img) loadAsset(path);
  return img;
}

// Paint a face with its corner at p, `u` along its top edge and `v` down it.
// The slight overlap hides the hairlines between neighbouring faces.
function face(ctx, name, p, u, v, sy = 0, sh = FACE) {
  const img = sheet(TILES_PNG);
  const at = FACES[name];
  if (!img || !at) return false;
  ctx.save();
  ctx.transform(u.x / FACE, u.y / FACE, v.x / sh, v.y / sh, p.x, p.y);
  // 2px in from the sides: the cut edges carry a little of the next block
  ctx.drawImage(img, at[0] + 2, at[1] + sy, FACE - 4, sh, -0.6, -0.6, FACE + 1.2, sh + 1.2);
  ctx.restore();
  return true;
}

function drawSide(ctx, view, a, b, z1, z0, look, lit, color) {
  const s = view.s;
  const u = { x: b.x - a.x, y: b.y - a.y };
  const height = (z1 - z0) * LEVEL * s;
  const course = COURSE_Z * LEVEL * s;
  for (let done = 0, i = 0; done < height - 0.01; done += course, i++) {
    const h = Math.min(course, height - done);
    const p = { x: a.x, y: a.y + done };
    // Lower courses skip the grass or beam that trims the top one.
    const own = i > 0 && !look.rest;
    const sy = own ? FACE / 2 : 0, full = own ? FACE / 2 : FACE;
    const name = (i > 0 && look.rest) || look.side;
    if (!face(ctx, name + (lit ? '_l' : '_r'), p, u, { x: 0, y: h }, sy, Math.max(1, full * (h / course)))) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + u.x, p.y + u.y);
      ctx.lineTo(p.x + u.x, p.y + u.y + h); ctx.lineTo(p.x, p.y + h);
      ctx.fill();
    }
  }
}

function hazardTop(ctx, view, map, t, x, y, z, corner, u, v) {
  const img = (n) => sheet(`tiles/hazard_${n}.png`);
  const flat = (im, alpha) => {
    if (!im) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.transform(u.x / FACE, u.y / FACE, v.x / FACE, v.y / FACE, corner.x, corner.y);
    ctx.drawImage(im, -0.6, -0.6, FACE + 1.2, FACE + 1.2);
    ctx.restore();
  };
  if (t.hazard === 'lava' || t.obstacle === 'rift') flat(img('lava'), 1);
  else if (t.hazard === 'fire') flat(img('fire'), 0.7);
  else if (t.hazard === 'brambles') flat(img('brambles'), 0.75);
  else if (t.hazard === 'grease') {
    const c = project(view, x + 0.5, y + 0.5, z);
    ctx.fillStyle = 'rgba(70,58,10,0.55)';
    ellipse(ctx, c.x, c.y, 17 * view.s, 10 * view.s); ctx.fill();
    ctx.fillStyle = 'rgba(240,225,130,0.5)';
    ellipse(ctx, c.x - 5 * view.s, c.y - 3 * view.s, 5 * view.s, 2 * view.s); ctx.fill();
  }
}

export function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function drawBlock(ctx, view, map, x, y) {
  const t = map.grid[y][x];
  const z = blockZ(map, x, y);
  const hidden = map.sight(x, y) === 'hidden';
  const theme = map.theme;
  const wall = !hidden && t.obstacle === 'wall';
  const raised = !hidden && map.raised && map.raised.has(y * map.w + x);
  const look = wall ? theme.wall : raised ? { side: 'block' } : theme;
  const n = project(view, x, y, z), e = project(view, x + 1, y, z);
  const s = project(view, x + 1, y + 1, z), w = project(view, x, y + 1, z);
  const u = { x: e.x - n.x, y: e.y - n.y }, v = { x: w.x - n.x, y: w.y - n.y };

  // sides, only as far down as the neighbour leaves them visible
  const zl = blockZ(map, x, y + 1), zr = blockZ(map, x + 1, y);
  if (hidden) {
    for (const [a, b, z0] of [[w, s, zl], [s, e, zr]]) {
      if (z <= z0) continue;
      ctx.fillStyle = '#0b0b14';
      const h = (z - z0) * LEVEL * view.s;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x, b.y + h); ctx.lineTo(a.x, a.y + h);
      ctx.fill();
    }
    diamond(ctx, view, x, y, z);
    ctx.fillStyle = '#12121d'; ctx.fill();
    ctx.strokeStyle = '#1b1b2a'; ctx.lineWidth = 1; ctx.stroke();
    return;
  }
  if (z > zl) drawSide(ctx, view, w, s, z, zl, look, true, '#55504a');
  if (z > zr) drawSide(ctx, view, s, e, z, zr, look, false, '#3a3632');

  // top
  const gi = Math.max(0, map.loc.ground.indexOf(t.ground));
  const top = wall ? theme.wall.top : raised ? 'brickcap'
    : t.hazard === 'water' ? theme.water || 'deep'
      : t.obstacle === 'flower' ? 'flowers'
        : theme.tops[gi % theme.tops.length];
  if (!face(ctx, top, n, u, v)) {
    diamond(ctx, view, x, y, z);
    ctx.fillStyle = t.ground || '#444'; ctx.fill();
  }
  hazardTop(ctx, view, map, t, x, y, z, n, u, v);
  if (wall) return;

  // Raised ground catches more light, one step per level.
  if (z > 0) {
    diamond(ctx, view, x, y, z);
    ctx.fillStyle = `rgba(255,250,225,${0.07 * z})`; ctx.fill();
  }
  // Shade falls along the foot of anything higher behind.
  for (const [bx, by, p, q, inward] of [[x - 1, y, n, w, u], [x, y - 1, n, e, v]]) {
    const rise = Math.min(2, blockZ(map, bx, by) - z);
    if (rise < 0.35) continue;
    const f = 0.16 + rise * 0.12;
    ctx.fillStyle = 'rgba(10,8,20,0.2)';
    for (const k of [f, f * 0.55]) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
      ctx.lineTo(q.x + inward.x * k, q.y + inward.y * k); ctx.lineTo(p.x + inward.x * k, p.y + inward.y * k);
      ctx.fill();
    }
  }
  diamond(ctx, view, x, y, z);
  ctx.strokeStyle = 'rgba(20,16,30,0.16)';
  ctx.lineWidth = Math.max(0.75, 0.7 * view.s);
  ctx.stroke();
  // A bright lip marks every drop in front.
  ctx.strokeStyle = 'rgba(255,250,220,0.6)';
  ctx.lineWidth = Math.max(1, 1.3 * view.s);
  ctx.beginPath();
  if (z - zl >= 0.9) { ctx.moveTo(w.x, w.y); ctx.lineTo(s.x, s.y); }
  if (z - zr >= 0.9) { ctx.moveTo(s.x, s.y); ctx.lineTo(e.x, e.y); }
  ctx.stroke();
}

// Out of sight but remembered: the block under a veil.
function drawVeil(ctx, view, map, x, y, z) {
  const zl = Math.min(z, blockZ(map, x, y + 1)), zr = Math.min(z, blockZ(map, x + 1, y));
  const pts = [project(view, x, y, z), project(view, x + 1, y, z), project(view, x + 1, y, zr), project(view, x + 1, y + 1, zr),
    project(view, x + 1, y + 1, zl), project(view, x, y + 1, zl), project(view, x, y + 1, z)];
  ctx.fillStyle = 'rgba(8,8,18,0.55)';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.fill();
}

// Warping textures onto block faces is slow, and a battlefield has hundreds,
// so each finished block is kept as a bitmap until something about it changes.
const blockCache = new WeakMap(); // grid → {view, tiles: Map<key, {sig, img, x, y, w, h}>}

function stampBlock(ctx, view, map, x, y, z) {
  const viewSig = [view.s, view.ox, view.oy, view.dpr, map.theme.side, map.theme.wall.side].join();
  let store = blockCache.get(map.grid);
  if (!store || store.view !== viewSig) blockCache.set(map.grid, store = { view: viewSig, tiles: new Map() });
  const k = y * map.w + x, t = map.grid[y][x];
  const zl = blockZ(map, x, y + 1), zr = blockZ(map, x + 1, y);
  const art = [TILES_PNG, `tiles/hazard_${t.obstacle === 'rift' ? 'lava' : t.hazard}.png`].map(p => (getCached(p) ? 1 : 0));
  const sig = [t.ground, t.obstacle, t.hazard, map.sight(x, y), z, zl, zr, blockZ(map, x - 1, y), blockZ(map, x, y - 1), art].join('|');
  let b = store.tiles.get(k);
  if (!b || b.sig !== sig) {
    // whole device pixels, so the copy lands exactly where it was drawn
    const d = view.dpr, c = project(view, x + 0.5, y + 0.5, z);
    const px = Math.floor((c.x - HW * view.s) * d) - 3, py = Math.floor((c.y - HH * view.s) * d) - 3;
    const w = Math.ceil(HW * 2 * view.s * d) + 7;
    const h = Math.ceil((HH * 2 + (z - Math.min(z, zl, zr)) * LEVEL) * view.s * d) + 7;
    const img = b && b.img.width === w && b.img.height === h ? b.img : makeCanvas(w, h);
    const cx = img.getContext('2d');
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, w, h);
    cx.setTransform(d, 0, 0, d, -px, -py);
    cx.imageSmoothingEnabled = true;
    cx.imageSmoothingQuality = 'high';
    drawBlock(cx, view, map, x, y);
    if (map.sight(x, y) === 'dim') drawVeil(cx, view, map, x, y, z);
    b = { sig, img, x: px / d, y: py / d, w: w / d, h: h / d };
    store.tiles.set(k, b);
  }
  ctx.drawImage(b.img, b.x, b.y, b.w, b.h);
}

// ---------------------------------------------------------------- standing things

const spriteCache = new Map();

// Darkened copy of a sprite, for things remembered but out of sight.
function dimmed(src) {
  if (spriteCache.has(src)) return spriteCache.get(src);
  const w = src.width, h = src.height;
  const c = makeCanvas(w, h);
  const cx = c.getContext('2d');
  cx.drawImage(src, 0, 0, w, h);
  cx.globalCompositeOperation = 'source-atop';
  cx.fillStyle = 'rgba(8,8,16,0.6)';
  cx.fillRect(0, 0, w, h);
  spriteCache.set(src, c);
  return c;
}

function propSprite(name) {
  const key = 'prop_' + name;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const img = sheet(PROPS_PNG);
  if (!img) return null;
  const [sx, sy, w, h] = PROPS[name];
  const c = makeCanvas(w, h);
  c.getContext('2d').drawImage(img, sx, sy, w, h, 0, 0, w, h);
  const k = PROP_SCALE * (PROP_SIZE[name] || 1);
  c._dispW = w * k; c._dispH = h * k;
  spriteCache.set(key, c);
  return c;
}

function obstacleSprite(map, id) {
  const prop = (map.theme.props && map.theme.props[id]) || COMMON_PROPS[id];
  return prop ? propSprite(prop) : objectSprite(id);
}

const FLAT = new Set(['wall', 'rift', 'flower', 'cliff_1', 'cliff_2']);

function drawObstacle(ctx, view, map, x, y, z) {
  const t = map.grid[y][x];
  if (!t.obstacle || FLAT.has(t.obstacle)) return;
  const sp = obstacleSprite(map, t.obstacle);
  if (!sp) return;
  const s = view.s;
  const c = project(view, x + 0.5, y + 0.5, z);
  const w = sp._dispW * s, h = sp._dispH * s;
  const foot = Math.min(HH * 0.92, sp._dispW * 0.33) * s;
  ctx.fillStyle = 'rgba(10,8,20,0.28)';
  ellipse(ctx, c.x, c.y + foot * 0.25, w * 0.5, w * 0.32); ctx.fill();
  const img = map.sight(x, y) === 'dim' ? dimmed(sp) : sp;
  ctx.drawImage(img, c.x - w / 2, c.y + foot - h, w, h);
}

// Little flames, for burning ground and conjured walls of fire.
function drawFlames(ctx, view, x, y, z, tall) {
  const now = typeof performance !== 'undefined' ? performance.now() : 0;
  const s = view.s;
  const spots = [[0.3, 0.3, 0.8], [0.72, 0.36, 0.9], [0.34, 0.74, 0.9], [0.62, 0.66, 1.15]];
  spots.forEach(([dx, dy, k], i) => {
    const p = project(view, x + dx, y + dy, z);
    const h = tall * k * (0.9 + 0.12 * Math.sin(now / 140 + i * 2 + x + y)) * s;
    for (const [m, color] of [[1, 'rgba(226,70,18,0.9)'], [0.66, 'rgba(255,150,40,0.95)'], [0.34, 'rgba(255,232,140,0.95)']]) {
      const w = 5.4 * m * s, t = h * m;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(p.x - w, p.y);
      ctx.quadraticCurveTo(p.x - w, p.y - t * 0.5, p.x + w * 0.2, p.y - t);
      ctx.quadraticCurveTo(p.x + w * 0.3, p.y - t * 0.6, p.x + w, p.y);
      ctx.quadraticCurveTo(p.x, p.y + 3 * m * s, p.x - w, p.y);
      ctx.fill();
    }
  });
}

/**
 * Paint a whole scene, back to front.
 * @param {object} scene
 * @param {IsoMap} scene.map
 * @param {Decals} [scene.decals]
 * @param {Array<{x:number,y:number,draw:(c:{x:number,y:number},z:number)=>void}>} [scene.actors]
 *   things standing on a tile; `draw` gets the tile's centre on screen
 * @param {Array<{x:number,y:number,draw:Function}>} [scene.airs]  mist and the like, over the tile's actor
 * @param {Set<number>} [scene.flames]  tile keys holding a wall of fire
 */
export function drawScene(ctx, view, scene) {
  const { map, decals } = scene;
  const sky = ctx.createRadialGradient(view.cw / 2, view.ch / 2, 0, view.cw / 2, view.ch / 2, Math.max(view.cw, view.ch) * 0.65);
  if (sky && sky.addColorStop) { sky.addColorStop(0, map.theme.sky[0]); sky.addColorStop(1, map.theme.sky[1]); }
  ctx.fillStyle = sky || map.theme.sky[1];
  ctx.fillRect(0, 0, view.cw, view.ch);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const group = (list) => {
    const by = new Map();
    for (const it of list || []) {
      const k = it.y * map.w + it.x;
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(it);
    }
    return by;
  };
  const actors = group(scene.actors), airs = group(scene.airs);

  for (let d = 0; d <= map.w + map.h - 2; d++) {
    for (let x = Math.max(0, d - map.h + 1); x <= Math.min(d, map.w - 1); x++) {
      const y = d - x, k = y * map.w + x;
      const t = map.grid[y][x];
      const z = blockZ(map, x, y);
      const sight = map.sight(x, y);
      stampBlock(ctx, view, map, x, y, z);
      if (decals && decals.by.has(k)) drawDecals(ctx, view, x, y, z, decals.by.get(k));
      if (sight !== 'hidden') {
        drawObstacle(ctx, view, map, x, y, z);
        if (t.hazard === 'fire' && sight === 'clear') drawFlames(ctx, view, x, y, z, 13);
      }
      const c = project(view, x + 0.5, y + 0.5, z);
      for (const a of actors.get(k) || []) a.draw(c, z);
      if (scene.flames && scene.flames.has(k)) drawFlames(ctx, view, x, y, z, 34);
      for (const a of airs.get(k) || []) a.draw(c, z);
    }
  }
}

// Is someone on this tile hidden behind something nearer the camera?
export function isCovered(map, x, y) {
  const z = groundZ(map, x, y);
  for (const [dx, dy, need] of [[1, 0, 1.2], [0, 1, 1.2], [1, 1, 1.2], [2, 1, 3], [1, 2, 3], [2, 2, 4]]) {
    const nx = x + dx, ny = y + dy;
    const t = map.grid[ny] && map.grid[ny][nx];
    if (!t || map.sight(nx, ny) === 'hidden') continue;
    if (blockZ(map, nx, ny) - z >= need) return true;
    if (t.obstacle && !FLAT.has(t.obstacle)) {
      const sp = obstacleSprite(map, t.obstacle);
      const top = sp ? sp._dispH / LEVEL : 0;
      // straight ahead on screen is (+1,+1); the side neighbours only cover half
      if (dx === dy && top + groundZ(map, nx, ny) - z >= need + 1) return true;
    }
  }
  return false;
}
