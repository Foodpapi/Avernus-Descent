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
import { LightMap, RES, PATCH, SUN } from './light.js';
import { pointInView, rectInView } from './culling.js';
import { materialForTile, materialResponse } from './material.js';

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
const OVERHANG = 150;      // how far anything reaches from the tile it stands on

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
 * @property {?LightMap} [light]  baked light, when the scene is lit (see lightFor)
 * @property {Map<number,number>} [raised] extra block height by tile key (conjured walls)
 */

/** The space a map takes up, in design px from the corner of tile 0,0. */
export function boardBounds(map) {
  return { left: -map.h * HW - 8, right: map.w * HW + 8, top: -(WALL_Z * LEVEL + HEADROOM), bottom: (map.w + map.h) * HH - BASE_Z * LEVEL + 8 };
}

// Scale at which the whole map just fits the canvas.
export function fitScale(map, cw, ch, maxScale = 3) {
  const b = boardBounds(map);
  return Math.min(cw / (b.right - b.left), ch / (b.bottom - b.top), maxScale);
}

// The view of the whole map. Closer ones come from camera.js.
export function makeView(map, cw, ch, dpr = 1, maxScale = 3) {
  const b = boardBounds(map), s = fitScale(map, cw, ch, maxScale);
  return { s, cw, ch, dpr, ox: cw / 2 - (b.left + b.right) / 2 * s, oy: ch / 2 - (b.top + b.bottom) / 2 * s };
}

// Height ÷ width of the map in this view: lets a scene size its canvas.
export function viewRatio(map) {
  const b = boardBounds(map);
  return (b.bottom - b.top) / (b.right - b.left);
}

export function boardPoint(x, y, z = 0) {
  return { x: (x - y) * HW, y: (x + y) * HH - z * LEVEL };
}

export function project(view, x, y, z = 0) {
  const p = boardPoint(x, y, z);
  return { x: view.ox + p.x * view.s, y: view.oy + p.y * view.s };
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

/** Tiles whose projected centres can contribute to the current camera view. */
export function visibleTiles(view, map, margin = 40) {
  const out = [];
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const c = project(view, x + 0.5, y + 0.5, blockZ(map, x, y));
    if (pointInView(view, c, margin)) out.push({ x, y });
  }
  return out;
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
  if (map.light && t.hazard === 'water') mirrorBanks(ctx, view, map, x, y, z);
  if (map.light) {
    paintLight(ctx, view, map, x, y, z, n, u, v);
    paintMaterial(ctx, view, map, x, y, z);
  }
  if (wall) return;

  // Raised ground catches more light, one step per level.
  if (z > 0) {
    diamond(ctx, view, x, y, z);
    ctx.fillStyle = `rgba(255,250,225,${0.07 * z})`; ctx.fill();
  }
  // Shade falls along the foot of anything higher behind.
  // (The light map does this, and better, when the scene is lit.)
  for (const [bx, by, p, q, inward] of map.light ? [] : [[x - 1, y, n, w, u], [x, y - 1, n, e, v]]) {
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
// Bitmaps are made in a view of their own whose origin is the board's, so moving
// the camera leaves them valid; only a new scale makes them anew.
function blockImage(tiles, view, map, x, y, z) {
  const k = y * map.w + x, t = map.grid[y][x], theme = map.theme;
  const zl = blockZ(map, x, y + 1), zr = blockZ(map, x + 1, y);
  const art = [TILES_PNG, `tiles/hazard_${t.obstacle === 'rift' ? 'lava' : t.hazard}.png`].map(p => (getCached(p) ? 1 : 0));
  const sig = [theme.side, theme.wall.side, t.ground, t.obstacle, t.hazard, t.material ? JSON.stringify(t.material) : '', map.sight(x, y), z, zl, zr, blockZ(map, x - 1, y), blockZ(map, x, y - 1), art, map.light ? map.light.version[k] : ''].join('|');
  let b = tiles.get(k);
  if (!b || b.sig !== sig) {
    stats.blocks++;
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
    tiles.set(k, b);
  }
  return b;
}

// Copy a block to where the camera sees it. `k` is the camera's scale over the
// one the bitmap was made at; at 1 its pixels are copied as they are.
function stamp(ctx, b, ox = 0, oy = 0, k = 1) {
  ctx.imageSmoothingEnabled = k !== 1;
  ctx.imageSmoothingQuality = 'low';
  ctx.drawImage(b.img, ox + b.x * k, oy + b.y * k, b.w * k, b.h * k);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
}

// The bare board, as one picture. Painting two hundred blocks takes long
// without a graphics card; painting one picture does not. Close up it holds
// what is on screen and some way around it, so panning seldom repaints it.
//
// After a zoom the pictures at hand are stretched, and sharp ones made a few
// blocks a frame until they can take over. The picture of the whole map is
// kept for good, so there is always something to show.
const grounds = new WeakMap(); // grid → {now, next, whole}, each a ground
const SPARE = 0.3;  // of the screen, painted around it on each side
const TIGHT = 0.1;  // with less than this left, a new picture is begun
const BATCH = 10;   // blocks made per frame meanwhile

// Is what is on screen, and `spare` of a screen around it, in this picture?
function covers(g, view, spare = 0) {
  const k = g.scale / view.s, { board } = g;
  const x = -view.ox * k, y = -view.oy * k, w = view.cw * k, h = view.ch * k;
  return g.dpr === view.dpr && g.x <= Math.max(x - w * spare, board.x) && g.y <= Math.max(y - h * spare, board.y) &&
    g.x + g.w >= Math.min(x + w * (1 + spare), board.x + board.w) && g.y + g.h >= Math.min(y + h * (1 + spare), board.y + board.h);
}

// An empty picture for this view. `tiles` are the blocks known at its scale.
function planGround(view, map, tiles) {
  const { s, dpr, cw, ch } = view, b = boardBounds(map);
  const board = { x: b.left * s, y: b.top * s, w: (b.right - b.left) * s, h: (b.bottom - b.top) * s };
  const x0 = Math.floor(Math.max(board.x, -view.ox - cw * SPARE) * dpr), y0 = Math.floor(Math.max(board.y, -view.oy - ch * SPARE) * dpr);
  const x1 = Math.ceil(Math.min(board.x + board.w, -view.ox + cw * (1 + SPARE)) * dpr), y1 = Math.ceil(Math.min(board.y + board.h, -view.oy + ch * (1 + SPARE)) * dpr);
  const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
  return {
    scale: s, dpr, board, tiles, x: x0 / dpr, y: y0 / dpr, w: w / dpr, h: h / dpr, img: null, pw: w, ph: h, blocks: [], marked: null,
    own: { s, ox: 0, oy: 0, dpr, cw, ch }, // the view its blocks are made in: the board's origin at 0,0
  };
}

// Bring a picture up to date. With a `limit` it may stop early, returning false.
function fillGround(g, map, limit = Infinity) {
  const { own, scale: s, tiles } = g, stopAt = stats.blocks + limit;
  const blocks = [];
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      const z = blockZ(map, x, y), c = project(own, x + 0.5, y + 0.5, z);
      const out = c.x + HW * s < g.x || c.x - HW * s > g.x + g.w || c.y - HH * s > g.y + g.h || c.y + (HH + 5 * LEVEL) * s < g.y;
      if (!out && stats.blocks >= stopAt) return false;
      blocks.push(out ? null : blockImage(tiles, own, map, x, y, z));
    }
  }
  g.fresh = !!g.img && blocks.every((b, k) => b === g.blocks[k]);
  if (g.fresh) return true;
  g.blocks = blocks;
  if (!g.img) g.img = makeCanvas(g.pw, g.ph);
  stats.grounds++;
  const cx = g.img.getContext('2d');
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.clearRect(0, 0, g.pw, g.ph);
  cx.setTransform(g.dpr, 0, 0, g.dpr, -g.x * g.dpr, -g.y * g.dpr);
  for (let e = 0; e <= map.w + map.h - 2; e++) {
    for (let x = Math.min(e, map.w - 1); x >= Math.max(0, e - map.h + 1); x--) {
      const block = blocks[(e - x) * map.w + x];
      if (block) stamp(cx, block);
    }
  }
  return true;
}

function groundFor(view, map) {
  let set = grounds.get(map.grid);
  if (!set) grounds.set(map.grid, set = { now: null, next: null, whole: null });
  const sharp = (g, spare) => !!g && g.scale === view.s && covers(g, view, spare);
  const plan = () => {
    const kin = [set.now, set.whole].find(g => g && g.scale === view.s && g.dpr === view.dpr);
    return planGround(view, map, kin ? kin.tiles : new Map());
  };
  if (view.gradual) {
    if (sharp(set.now, TIGHT)) set.next = null;
    else if (!view.zooming) {
      if (!sharp(set.next, TIGHT)) set.next = plan();
      if (fillGround(set.next, map, BATCH)) { set.now = set.next; set.next = null; }
    }
  }
  let g = sharp(set.now) ? set.now : view.gradual && [set.now, set.whole].find(q => q && covers(q, view));
  if (!g) { g = set.now = plan(); set.next = null; }
  fillGround(g, map);
  if (g.scale === view.s && g.w >= g.board.w && g.h >= g.board.h) set.whole = g;
  return g;
}

// Does this block rise in front of a tile for which `matters` holds?
function standsBefore(map, x, y, matters) {
  const z = blockZ(map, x, y);
  for (let dy = -3; dy <= 1; dy++) for (let dx = -3; dx <= 1; dx++) {
    if (dx + dy <= 0 && (dx || dy) && matters(x + dx, y + dy) && z > blockZ(map, x + dx, y + dy) + 0.01) return true;
  }
  return false;
}

// The board with its coloured tiles, kept until either changes.
function markedGround(g, map, decals) {
  if (!decals || !decals.by.size) return g.img;
  const sig = JSON.stringify([...decals.by]);
  if (g.fresh && g.marked && g.marked.sig === sig) return g.marked.img;
  const old = g.marked && g.marked.img;
  const img = old && old.width === g.img.width && old.height === g.img.height ? old : makeCanvas(g.img.width, g.img.height);
  g.marked = { img, sig };
  const cx = img.getContext('2d'), own = { s: g.scale, ox: 0, oy: 0, dpr: g.dpr };
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.clearRect(0, 0, img.width, img.height);
  cx.drawImage(g.img, 0, 0);
  cx.setTransform(g.dpr, 0, 0, g.dpr, -g.x * g.dpr, -g.y * g.dpr);
  const marked = (x, y) => x >= 0 && y >= 0 && x < map.w && decals.by.has(y * map.w + x);
  for (let e = 0; e <= map.w + map.h - 2; e++) {
    for (let x = Math.min(e, map.w - 1); x >= Math.max(0, e - map.h + 1); x--) {
      const y = e - x, k = y * map.w + x;
      if (!g.blocks[k]) continue;
      if (standsBefore(map, x, y, marked)) stamp(cx, g.blocks[k]); // it covers the colour behind it
      if (decals.by.has(k)) drawDecals(cx, own, x, y, blockZ(map, x, y), decals.by.get(k));
    }
  }
  return img;
}

// ---------------------------------------------------------------- standing things

const spriteCache = new Map();
const tints = new WeakMap(); // sprite → Map<colour, tinted copy>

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

// Copy of a sprite washed with a colour.
function tinted(src, color) {
  let by = tints.get(src);
  if (!by) tints.set(src, by = new Map());
  let c = by.get(color);
  if (!c) {
    c = makeCanvas(src.width, src.height);
    const cx = c.getContext('2d');
    cx.drawImage(src, 0, 0, src.width, src.height);
    cx.globalCompositeOperation = 'source-atop';
    cx.fillStyle = color;
    cx.fillRect(0, 0, src.width, src.height);
    by.set(color, c);
  }
  return c;
}

/**
 * What light does to something standing at (x, y): colours to wash it with.
 * Steps are coarse so that tinted copies can be reused.
 */
export function washAt(map, x, y) {
  if (!map.light) return [];
  const l = map.light.sample(x, y), out = [];
  const dark = Math.round((1 - l.sun * 0.75 - l.sky * 0.25) * map.theme.mood.shade * 8) / 8;
  if (dark > 0.05) out.push(`rgba(12,10,44,${dark})`);
  const top = Math.max(...l.glow), a = Math.round(Math.min(0.24, top * 0.3) * 16) / 16;
  if (a > 0.05) out.push(`rgba(${l.glow.map(v => Math.round(v / top * 5) * 51).join()},${a})`);
  return out;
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
  let img = map.sight(x, y) === 'dim' ? dimmed(sp) : sp;
  if (img === sp) for (const wash of washAt(map, x + 0.5, y + 0.5)) img = tinted(img, wash);
  ctx.drawImage(img, c.x - w / 2, c.y + foot - h, w, h);
}

// ---------------------------------------------------------------- light and water

export const stats = { blocks: 0, grounds: 0, lightMs: 0, lightTiles: 0 }; // for the profiler

const lights = new WeakMap(); // grid → LightMap
const GLOW = { lava: [1, 0.4, 0.12], fire: [1, 0.52, 0.18] };
const GLOWING = { rift: [0.9, 0.25, 0.08], brazier: [1, 0.62, 0.26], hearth: [1, 0.55, 0.2], campfire: [1, 0.55, 0.2], mushroom: [0.2, 0.42, 0.62], stone_circle: [0.2, 0.17, 0.4] };

/**
 * The light map of a map, brought up to date.
 * @param {Map<number, number[]>} [extra]  glow of conjured things, by tile key
 */
export function lightFor(map, extra) {
  let light = lights.get(map.grid);
  if (!light) lights.set(map.grid, light = new LightMap(map.w, map.h));
  const n = light.update((x, y) => {
    const t = map.grid[y][x], seen = map.sight(x, y) !== 'hidden';
    const sp = seen && t.obstacle && !FLAT.has(t.obstacle) ? obstacleSprite(map, t.obstacle) : null;
    const glow = (extra && extra.get(y * map.w + x)) || GLOWING[t.obstacle] || GLOW[t.hazard];
    return {
      z: blockZ(map, x, y),
      top: sp ? Math.round(sp._dispH / LEVEL * 8) / 10 : 0,
      radius: sp ? Math.min(0.46, sp._dispW / HW / 5) : 0,
      glow: seen && glow ? glow : null,
      albedo: t.ground,
    };
  });
  if (n) { stats.lightMs = light.lastMs; stats.lightTiles = n; }
  return light;
}

let patchCanvas = null;

// Lay a block's light patch over its top, and glow on the faces below it.
function paintLight(ctx, view, map, x, y, z, corner, u, v) {
  const p = map.light.patches[y * map.w + x];
  if (!p || !ctx.createImageData) return;
  if (!patchCanvas) patchCanvas = makeCanvas(PATCH, PATCH);
  const pc = patchCanvas && patchCanvas.getContext ? patchCanvas.getContext('2d') : null;
  if (!pc || typeof pc.createImageData !== 'function') return;
  const lay = (mode, value) => {
    const im = pc.createImageData(PATCH, PATCH);
    if (!im || !im.data) return; // headless/stub canvases have no pixel buffer
    let any = false;
    for (let i = 0; i < PATCH * PATCH; i++) {
      const c = value(i);
      for (let n = 0; n < 3; n++) { im.data[i * 4 + n] = c[n] * 255; if (c[n] > 0.02) any = true; }
      im.data[i * 4 + 3] = 255;
    }
    if (!any) return;
    pc.putImageData(im, 0, 0);
    ctx.save();
    diamond(ctx, view, x, y, z, -0.012);
    ctx.clip();
    ctx.globalCompositeOperation = mode;
    ctx.transform(u.x / RES, u.y / RES, v.x / RES, v.y / RES, corner.x, corner.y);
    ctx.drawImage(patchCanvas, -1, -1, PATCH, PATCH);
    ctx.restore();
  };
  const shade = map.theme.mood.shade;
  lay('multiply', (i) => {
    const m = (1 - shade * (1 - p.sun[i])) * (0.5 + 0.5 * p.sky[i]);
    return [m * (1 - 0.12 * (1 - p.sun[i])), m * (1 - 0.06 * (1 - p.sun[i])), Math.min(1, m * (1 + 0.1 * (1 - p.sun[i])))];
  });
  lay('screen', i => [0, 1, 2].map(n => Math.min(0.5, p.glow[i * 3 + n] * 0.42)));

  // faces catch the glow of whatever burns at their foot
  for (const [ax, ay, bx, by, nz, fx, fy] of [
    [x, y + 1, x + 1, y + 1, blockZ(map, x, y + 1), x + 0.5, y + 1.1],
    [x + 1, y + 1, x + 1, y, blockZ(map, x + 1, y), x + 1.1, y + 0.5]]) {
    if (z - nz < 0.3 || fx >= map.w || fy >= map.h) continue;
    const g = map.light.glowAt(fx, fy, nz + 0.4), top = Math.max(...g);
    if (top < 0.05) continue;
    const a = project(view, ax, ay, z), b = project(view, bx, by, z), drop = (z - nz) * LEVEL * view.s;
    const rgb = g.map(q => Math.round(q / top * 255)).join();
    const grad = ctx.createLinearGradient(0, Math.min(a.y, b.y), 0, Math.max(a.y, b.y) + drop);
    if (!grad || typeof grad.addColorStop !== 'function') continue;
    grad.addColorStop(0, `rgba(${rgb},0)`); grad.addColorStop(1, `rgba(${rgb},${Math.min(0.45, top * 0.5)})`);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x, b.y + drop); ctx.lineTo(a.x, a.y + drop); ctx.fill();
    ctx.restore();
  }
}

// A restrained 2D material glint. The response supplies energy-aware colour;
// the radial highlight is only a screen-space approximation of a reflection.
function paintMaterial(ctx, view, map, x, y, z) {
  const material = materialForTile(map.grid[y][x]);
  if (!material) return;
  const response = materialResponse(material, map.light.sample(x + 0.5, y + 0.5));
  const peak = Math.max(...response.glint);
  if (peak < 0.012) return;
  const c = project(view, x + 0.5, y + 0.5, z), radius = 24 * view.s;
  const gradient = ctx.createRadialGradient(c.x - radius * 0.25, c.y - radius * 0.2, 0, c.x, c.y, radius);
  if (!gradient || !gradient.addColorStop) return;
  const rgb = response.glint.map(v => Math.round(Math.min(1, v / peak) * 255)).join();
  gradient.addColorStop(0, `rgba(${rgb},${Math.min(0.2, peak * 0.2).toFixed(3)})`);
  gradient.addColorStop(1, `rgba(${rgb},0)`);
  ctx.save();
  diamond(ctx, view, x, y, z); ctx.clip();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.restore();
}

// The banks behind a water tile, upside down in it.
function mirrorBanks(ctx, view, map, x, y, z) {
  const n = project(view, x, y, z), e = project(view, x + 1, y, z), w = project(view, x, y + 1, z);
  ctx.save();
  diamond(ctx, view, x, y, z); ctx.clip();
  ctx.globalAlpha = 0.45;
  for (const [bx, by, a, b, lit] of [[x - 1, y, w, n, '_r'], [x, y - 1, n, e, '_l']]) {
    const t = map.grid[by] && map.grid[by][bx];
    const rise = blockZ(map, bx, by) - z;
    if (!t || rise < 0.2 || map.sight(bx, by) === 'hidden') continue;
    const h = Math.min(rise, COURSE_Z) * LEVEL * view.s;
    face(ctx, (t.obstacle === 'wall' ? map.theme.wall.side : map.theme.side) + lit, { x: a.x, y: a.y + h }, { x: b.x - a.x, y: b.y - a.y }, { x: 0, y: -h }, 0, Math.max(1, FACE * Math.min(1, rise / COURSE_Z)));
  }
  ctx.restore();
}

// Everything standing near the water, mirrored in this one tile of it.
function drawReflections(ctx, view, map, x, y, z, things) {
  const now = performance.now(), s = view.s;
  ctx.save();
  diamond(ctx, view, x, y, z); ctx.clip();
  for (const r of things) {
    const dx = x + 0.5 - r.x, dy = y + 0.5 - r.y;
    if (dx < -0.7 || dy < -0.7 || dx > 3.2 || dy > 3.2) continue;
    const f = project(view, r.x, r.y, 2 * z - r.z);
    ctx.save();
    ctx.globalAlpha = 0.42 * (r.alpha || 1);
    ctx.translate(f.x, f.y + r.foot * s);
    ctx.transform(1, 0, Math.sin(now / 700 + x + y) * 0.05, -1, 0, 0); // ripples lean it to and fro
    ctx.drawImage(r.img, -r.w * s / 2, -r.h * s, r.w * s, r.h * s);
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(235,250,255,0.35)';
  ctx.lineWidth = Math.max(0.8, 0.8 * s);
  for (let i = 0; i < 2; i++) {
    const t = (now / 2600 + i * 0.5 + (x * 7 + y * 3) * 0.13) % 1;
    const c = project(view, x + 0.25 + i * 0.45, y + 0.2 + t * 0.6, z), l = 5 * s * Math.sin(Math.PI * t);
    ctx.globalAlpha = Math.sin(Math.PI * t);
    ctx.beginPath(); ctx.moveTo(c.x - l, c.y); ctx.lineTo(c.x + l, c.y); ctx.stroke();
  }
  ctx.restore();
}

/**
 * Shadow of something standing at (x, y, z), thrown along the ground away from
 * the sun. `w`×`h` and `foot` in design px.
 */
export function castShadow(ctx, view, map, img, x, y, z, w, h, foot) {
  const strength = map.light.sample(x, y).sun * map.theme.mood.shade;
  if (strength < 0.04) return;
  const c = project(view, x, y, z), s = view.s;
  // Do not even tint/draw a shadow whose sprite cannot reach the viewport.
  if (!rectInView(view, c.x - w * s, c.y - h * s, w * 2 * s, h * 2 * s, Math.max(w, h) * s)) return;
  // screen shift per px of height: one level up is LEVEL px, and throws the
  // shadow 1/slope tiles
  const gx = -SUN.x / SUN.slope, gy = -SUN.y / SUN.slope;
  ctx.save();
  ctx.globalAlpha = Math.min(0.5, strength * 1.15);
  ctx.translate(c.x, c.y + foot * 0.6 * s);
  ctx.transform(1, 0, -(gx - gy) * HW / LEVEL, -(gx + gy) * HH / LEVEL, 0, 0);
  ctx.drawImage(tinted(img, 'rgb(14,10,34)'), -w * s / 2, -h * s, w * s, h * s);
  ctx.restore();
}

/** Picture and size of the scenery on a tile, for breaking it. */
export function scenerySprite(map, id) {
  if (!id || FLAT.has(id)) return null;
  const sp = obstacleSprite(map, id);
  return sp && { img: sp, w: sp._dispW, h: sp._dispH, foot: Math.min(HH * 0.92, sp._dispW * 0.33) };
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
 * @param {Array<object>} [scene.mirrors]  what water reflects: {img, x, y, z, w, h, foot, alpha}
 * @param {(x:number,y:number)=>void} [scene.over]  drawn last on each tile
 * @param {Set<number>} [scene.flames]  tile keys holding a wall of fire
 */
export function drawScene(ctx, view, scene) {
  const { map, decals } = scene;
  const sky = ctx.createRadialGradient(view.cw / 2, view.ch / 2, 0, view.cw / 2, view.ch / 2, Math.max(view.cw, view.ch) * 0.65);
  if (sky && sky.addColorStop) { sky.addColorStop(0, map.theme.sky[0]); sky.addColorStop(1, map.theme.sky[1]); }
  ctx.fillStyle = sky || map.theme.sky[1];
  ctx.fillRect(0, 0, view.cw, view.ch);
  const ground = groundFor(view, map), blocks = ground.blocks, stretch = view.s / ground.scale;
  const { ox, oy } = view;
  ctx.imageSmoothingEnabled = stretch !== 1;
  ctx.imageSmoothingQuality = 'low';
  ctx.drawImage(markedGround(ground, map, decals), ox + ground.x * stretch, oy + ground.y * stretch, ground.w * stretch, ground.h * stretch);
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
  let mirrors = null;
  if (map.light && map.grid.some(row => row.some(t => t.hazard === 'water'))) {
    mirrors = [...(scene.mirrors || [])];
    map.grid.forEach((row, y) => row.forEach((t, x) => {
      const sp = t.obstacle && map.sight(x, y) === 'clear' && scenerySprite(map, t.obstacle);
      if (sp) mirrors.push({ ...sp, x: x + 0.5, y: y + 0.5, z: blockZ(map, x, y) });
    }));
  }

  // A block is painted again only where it may stand in front of something.
  const busy = (x, y) => {
    const t = map.grid[y] && map.grid[y][x], k = y * map.w + x;
    return !!t && (actors.has(k) || airs.has(k) || (scene.flames && scene.flames.has(k)) ||
      t.hazard === 'fire' || (mirrors && t.hazard === 'water') || (t.obstacle && !FLAT.has(t.obstacle)));
  };
  for (let d = 0; d <= map.w + map.h - 2; d++) {
    // right to left, so a shadow thrown to the right lands on finished ground
    for (let x = Math.min(d, map.w - 1); x >= Math.max(0, d - map.h + 1); x--) {
      const y = d - x, k = y * map.w + x;
      const t = map.grid[y][x];
      const z = blockZ(map, x, y);
      const sight = map.sight(x, y);
      const c = project(view, x + 0.5, y + 0.5, z);
      const m = OVERHANG * view.s; // things on a tile off screen may still reach into it
      if (!pointInView(view, c, m)) continue;
      const again = blocks[k] && standsBefore(map, x, y, busy), wet = mirrors && t.hazard === 'water' && sight === 'clear';
      if (again) stamp(ctx, blocks[k], ox, oy, stretch);
      if (wet) drawReflections(ctx, view, map, x, y, z, mirrors);
      if ((again || wet) && decals && decals.by.has(k)) drawDecals(ctx, view, x, y, z, decals.by.get(k));
      if (sight !== 'hidden') {
        drawObstacle(ctx, view, map, x, y, z);
        if (t.hazard === 'fire' && sight === 'clear') drawFlames(ctx, view, x, y, z, 13);
      }
      for (const a of actors.get(k) || []) a.draw(c, z);
      if (scene.flames && scene.flames.has(k)) drawFlames(ctx, view, x, y, z, 34);
      for (const a of airs.get(k) || []) a.draw(c, z);
      if (scene.over) scene.over(x, y);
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
