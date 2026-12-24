// Where the board is looked at from: how close, and at what.
//
// The spot looked at is kept in design px on the board (see iso.js), so it
// survives a change of window size. `zoom` 1 shows the whole map.
import { clamp } from '../rng.js';
import { boardBounds, boardPoint, fitScale, HH } from './iso.js';

const CLOSEST = 4;      // largest scale: beyond it the art turns to mush
const EASE = 95;        // ms; how lazily the view catches up with its goal
const SETTLE = 160;     // ms without zooming before the art is redrawn sharp
const HANDS_OFF = 1200; // ms after a drag during which the game leaves the view alone
const KEY = 'avernus_camera';

function remembered() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
}

export class Camera {
  /** @param {string} kind  scenes of one kind share a remembered zoom */
  constructor(kind) {
    this.kind = kind;
    const zoom = Number(remembered()[kind]);
    this.zoom = this.goalZoom = zoom >= 1 ? zoom : 1;
    this.at = null;     // {x, y} on the board in the middle of the screen
    this.goal = null;
    this.anchor = null; // {px, py, x, y}: board point held under a screen point while zooming
    this.last = 0;
    this.zoomedAt = -1e9;
    this.touchedAt = -1e9;
    this.view = null;
    this.moved = false; // did the latest view differ from the one before?
  }

  get maxZoom() { return clamp(CLOSEST / this.fit, 1.5, 5); }
  get canPan() { return this.goalZoom > 1.001; }
  get busy() { return !!this.at && (this.zoom !== this.goalZoom || this.at.x !== this.goal.x || this.at.y !== this.goal.y); }

  /**
   * The view for this frame.
   * @param {boolean} glide  move there gradually; false jumps
   */
  frame(map, cw, ch, dpr, now, glide) {
    this.bounds = boardBounds(map);
    this.fit = fitScale(map, cw, ch);
    this.cw = cw; this.ch = ch;
    this.zoom = clamp(this.zoom, 1, this.maxZoom);
    this.goalZoom = clamp(this.goalZoom, 1, this.maxZoom);
    if (!this.at) { this.at = this._keep({ x: 0, y: 0 }, this.zoom); this.goal = { ...this.at }; }
    this._ease(glide ? 1 - Math.exp(-Math.min(100, now - this.last) / EASE) : 1);
    this.last = now;

    const s = this.fit * this.zoom, snap = (v) => Math.round(v * dpr) / dpr; // whole pixels keep the ground crisp
    const view = {
      s, cw, ch, dpr, ox: snap(cw / 2 - this.at.x * s), oy: snap(ch / 2 - this.at.y * s),
      gradual: glide, // more frames will follow, so work may be spread over them
      zooming: glide && (this.zoom !== this.goalZoom || now - this.zoomedAt < SETTLE),
    };
    const v = this.view;
    this.moved = !v || v.s !== s || v.ox !== view.ox || v.oy !== view.oy || v.cw !== cw || v.ch !== ch;
    return this.view = view;
  }

  _ease(k) {
    const ratio = this.goalZoom / this.zoom;
    this.zoom = Math.abs(ratio - 1) < 0.002 ? this.goalZoom : this.zoom * ratio ** k;
    this.goal = this._keep(this.goal, this.goalZoom);
    const a = this.anchor;
    if (a) {
      this.at = this._keep(this._centre(a, this.zoom), this.zoom);
      if (this.zoom === this.goalZoom) { this.anchor = null; this.at = { ...this.goal }; }
      return;
    }
    const dx = this.goal.x - this.at.x, dy = this.goal.y - this.at.y;
    this.at = Math.hypot(dx, dy) * this.fit * this.zoom < 0.5 ? { ...this.goal }
      : this._keep({ x: this.at.x + dx * k, y: this.at.y + dy * k }, this.zoom);
  }

  // What must be in the middle for the anchor to sit under its screen point.
  _centre(a, zoom) {
    const s = this.fit * zoom;
    return { x: a.x - (a.px - this.cw / 2) / s, y: a.y - (a.py - this.ch / 2) / s };
  }

  // Never look off the edge of the map, bar a small border when close up.
  _keep(p, zoom) {
    const { left, right, top, bottom } = this.bounds, s = this.fit * zoom;
    const axis = (v, lo, hi, size) => {
      const half = size / s / 2, spare = half * 0.3 * Math.min(1, zoom - 1);
      return hi - lo <= half * 2 ? (lo + hi) / 2 : clamp(v, lo + half - spare, hi - half + spare);
    };
    return { x: axis(p.x, left, right, this.cw), y: axis(p.y, top, bottom, this.ch) };
  }

  /** Zoom by a factor, keeping what is under (px, py) where it is. */
  zoomBy(factor, now, px = this.cw / 2, py = this.ch / 2) {
    if (!this.at) return false;
    const to = clamp(this.goalZoom * factor, 1, this.maxZoom);
    if (to === this.goalZoom) return false;
    const s = this.fit * this.zoom;
    this.anchor = { px, py, x: this.at.x + (px - this.cw / 2) / s, y: this.at.y + (py - this.ch / 2) / s };
    this.goalZoom = to;
    this.goal = this._keep(this._centre(this.anchor, to), to);
    this.zoomedAt = this.touchedAt = now;
    this._remember();
    return true;
  }

  /** Follow a finger: no easing. `factor` is the change in finger spacing. */
  drag(dx, dy, now, factor = 1, px = 0, py = 0) {
    if (!this.at) return;
    const old = this.fit * this.zoom;
    const x = this.at.x + (px - dx - this.cw / 2) / old, y = this.at.y + (py - dy - this.ch / 2) / old;
    if (factor !== 1) { this.zoom = clamp(this.zoom * factor, 1, this.maxZoom); this.zoomedAt = now; }
    this.goalZoom = this.zoom;
    if (factor !== 1) this._remember();
    this.anchor = null;
    this.at = this._keep(this._centre({ px, py, x, y }, this.zoom), this.zoom);
    this.goal = { ...this.at };
    this.touchedAt = now;
  }

  /** Slide by screen px, eased. */
  slide(dx, dy, now) {
    if (!this.at) return;
    const s = this.fit * this.goalZoom;
    this.anchor = null;
    this.goal = this._keep({ x: this.goal.x + dx / s, y: this.goal.y + dy / s }, this.goalZoom);
    this.touchedAt = now;
  }

  /** The whole map again. */
  reset(now) {
    this.anchor = null;
    this.goalZoom = 1;
    if (this.at) this.goal = this._keep(this.goal, 1);
    this.zoomedAt = now;
    this._remember();
  }

  /**
   * Bring tiles into view, moving only if one of them is near the edge or out
   * of sight. The last one matters most if they cannot all fit.
   * @param {Array<{x:number,y:number,z:number}>} tiles
   * @param {number} [margin]  share of the screen on each side that counts as edge
   */
  show(tiles, now, margin = 0.25) {
    if (!this.at || !this.canPan || now - this.touchedAt < HANDS_OFF) return;
    const s = this.fit * this.goalZoom;
    const w = this.cw * (0.5 - margin) / s, h = this.ch * (0.5 - margin) / s;
    const pts = tiles.map(t => { const p = boardPoint(t.x + 0.5, t.y + 0.5, t.z); return { x: p.x, y: p.y - HH }; });
    if (pts.every(p => Math.abs(p.x - this.goal.x) <= w && Math.abs(p.y - this.goal.y) <= h)) return;
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const all = x1 - x0 <= w * 2 && y1 - y0 <= h * 2;
    this.anchor = null;
    this.goal = this._keep(all ? { x: (x0 + x1) / 2, y: (y0 + y1) / 2 } : pts[pts.length - 1], this.goalZoom);
  }

  _remember() {
    try { localStorage.setItem(KEY, JSON.stringify({ ...remembered(), [this.kind]: +this.goalZoom.toFixed(3) })); } catch (e) { /* storage is blocked */ }
  }
}

const DRAG = 8; // px of travel that make a press a drag

/**
 * Wheel, drag and pinch on a scene.
 * @param {HTMLElement} wrap  holds the canvas and whatever lies over it
 * @param {object} on
 * @param {() => ?Camera} on.camera
 * @param {() => void} on.moved   the camera has a new goal: draw
 * @param {() => void} on.grab    a press turned out to be a drag, so it is no click
 * @param {boolean} [on.scrolls]  the page behind may scroll when the camera has no use for it
 */
export function steer(wrap, on) {
  const down = new Map(); // pointer id → {x, y} last seen
  let start = null, dragging = false;

  wrap.addEventListener('wheel', (e) => {
    const cam = on.camera();
    if (!cam || !cam.at) return;
    const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1, now = performance.now();
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      if (!cam.canPan) return;
      cam.slide(e.deltaX * unit, 0, now);
    } else {
      const r = wrap.getBoundingClientRect(), px = clamp(e.deltaY * unit, -250, 250);
      const done = cam.zoomBy(Math.exp(-px * (e.ctrlKey ? 0.01 : 0.0018)), now, e.clientX - r.left - wrap.clientLeft, e.clientY - r.top - wrap.clientTop);
      if (!done && on.scrolls && !e.ctrlKey) return;
    }
    e.preventDefault();
    on.moved();
  }, { passive: false });

  wrap.addEventListener('pointerdown', (e) => {
    if (e.button === 2) return;
    if (e.button === 1) e.preventDefault(); // no autoscroll
    if (!down.size) { dragging = false; start = { x: e.clientX, y: e.clientY }; }
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (down.size === 2) { dragging = true; on.grab(); }
  }, true);

  wrap.addEventListener('pointermove', (e) => {
    const p = down.get(e.pointerId), cam = on.camera();
    if (!p || !cam) return;
    if (e.pointerType === 'mouse' && !e.buttons) { up(e); return; } // let go somewhere else
    if (!dragging) {
      if (!cam.canPan || Math.hypot(e.clientX - start.x, e.clientY - start.y) <= DRAG) return;
      dragging = true;
      on.grab();
      try { wrap.setPointerCapture(e.pointerId); } catch (err) { /* unsupported */ }
      wrap.classList.add('grabbing');
    }
    e.stopPropagation(); // the tiles underneath are not being pointed at
    const r = wrap.getBoundingClientRect();
    const middle = () => {
      const [a, b = a] = [...down.values()];
      return { x: (a.x + b.x) / 2 - r.left - wrap.clientLeft, y: (a.y + b.y) / 2 - r.top - wrap.clientTop, gap: Math.hypot(a.x - b.x, a.y - b.y) };
    };
    const was = middle();
    p.x = e.clientX; p.y = e.clientY;
    const is = middle();
    cam.drag(is.x - was.x, is.y - was.y, performance.now(), was.gap > 10 && is.gap > 10 ? is.gap / was.gap : 1, is.x, is.y);
    on.moved();
  }, true);

  const up = (e) => {
    if (!down.delete(e.pointerId)) return;
    if (down.size) return;
    wrap.classList.remove('grabbing');
    setTimeout(() => { if (!down.size) dragging = false; }, 60); // a touch drag ends without a click
  };
  wrap.addEventListener('pointerup', up, true);
  wrap.addEventListener('pointercancel', up, true);
  // letting go after a drag is not a click on what happens to be there
  wrap.addEventListener('click', (e) => {
    if (!dragging) return;
    dragging = false;
    e.stopPropagation();
    e.preventDefault();
  }, true);
}
