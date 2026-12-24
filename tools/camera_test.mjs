// The camera: zooming, panning and following, and that clicks still land.
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost:8080/' });
globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.localStorage = dom.window.localStorage;
const { Camera, steer } = await import('../src/render/camera.js');
const { pick, project, makeView } = await import('../src/render/iso.js');

const assert = (ok, m) => { if (!ok) { console.log('✘ FAIL:', m); process.exit(1); } };
const step = m => console.log('✔', m);
const near = (a, b, d = 1) => Math.abs(a - b) <= d;
const map = { w: 18, h: 12, grid: Array.from({ length: 12 }, () => Array.from({ length: 18 }, () => ({ elevation: 0 }))), sight: () => 'clear' };
const CW = 950, CH = 800;
let now = 0;
const look = (c, w = CW, h = CH) => c.frame(map, w, h, 1, now, true);
const settle = (c, w, h) => { let v; for (let i = 0; i < 120; i++) { now += 16; v = look(c, w, h); } return v; };

const cam = new Camera('fight');
{
  const v = look(cam), full = makeView(map, CW, CH);
  assert(near(v.s, full.s, 1e-6) && near(v.ox, full.ox) && near(v.oy, full.oy), 'it starts with the whole map');
  cam.drag(200, 100, now); cam.slide(300, 0, now);
  const w = settle(cam);
  assert(near(w.ox, v.ox) && near(w.oy, v.oy), 'and there is nowhere to pan to');
  assert(!cam.zoomBy(0.5, now), 'nor any further to zoom out');
  step('the whole map');
}
{
  const spot = project(cam.view, 6, 5);
  cam.zoomBy(2, now, spot.x, spot.y);
  for (let i = 0; i < 60; i++) {
    now += 16; const v = look(cam), p = project(v, 6, 5);
    assert(near(p.x, spot.x, 1.1) && near(p.y, spot.y, 1.1), `what is under the pointer stays there while zooming (${p.x - spot.x}, ${p.y - spot.y})`);
  }
  assert(near(cam.zoom, 2, 1e-6) && !cam.busy && !settle(cam).zooming, 'and it comes to rest');
  for (let y = 0; y < 12; y++) for (let x = 0; x < 18; x++) {
    const p = project(cam.view, x + 0.5, y + 0.5), t = pick(cam.view, map, p.x, p.y);
    assert(t && t.x === x && t.y === y, `the tile clicked is the tile meant (${x},${y})`);
  }
  step('zooming holds the spot under the pointer');
}
{
  const a = project(cam.view, 6, 5);
  cam.drag(-60, -40, now);
  const b = project(look(cam), 6, 5);
  assert(near(b.x, a.x - 60) && near(b.y, a.y - 40), 'the map follows the finger exactly');
  for (let i = 0; i < 80; i++) cam.drag(-200, -200, now);
  const v = look(cam), corner = project(v, 18, 12);
  assert(corner.x > 0 && corner.y > CH * 0.5, 'it cannot be dragged out of sight');
  const c = project(v, 9, 6);
  cam.drag(0, 0, now, 1.25, c.x, c.y);
  const d = project(look(cam), 9, 6);
  assert(near(cam.zoom, 2.5, 1e-6) && near(c.x, d.x, 2) && near(c.y, d.y, 2), 'a pinch zooms about the fingers');
  step('dragging and pinching');
}
{
  now += 5000;
  cam.show([{ x: 1, y: 1, z: 0 }], now);
  let p = project(settle(cam), 1.5, 1.5);
  assert(p.x > 0 && p.x < CW && p.y > 0 && p.y < CH, 'it goes to whoever acts');
  const ox = cam.view.ox;
  cam.show([{ x: 1, y: 2, z: 0 }], now);
  assert(settle(cam).ox === ox, 'but does not stir for a step in plain sight');
  cam.drag(-30, 0, now);
  const held = look(cam).ox;
  cam.show([{ x: 16, y: 1, z: 0 }], now + 100);
  now += 100;
  assert(look(cam).ox === held, 'and leaves the view alone while the player is moving it');
  now += 5000;
  settle(cam, 390, 400);
  assert(cam.zoom >= 1 && cam.zoom <= cam.maxZoom, 'a new window size is fine');
  assert(near(new Camera('fight').zoom, 2.5, 1e-6) && new Camera('walk').zoom === 1, 'the zoom is remembered, per kind of scene');
  cam.reset(now); settle(cam);
  assert(near(cam.view.s, makeView(map, CW, CH).s, 1e-6), 'reset shows everything again');
  step('following, remembering, resetting');
}
{
  const wrap = document.createElement('div'), tile = document.createElement('canvas');
  wrap.appendChild(tile); document.body.appendChild(wrap);
  let clicks = 0, grabs = 0;
  tile.addEventListener('click', () => clicks++);
  steer(wrap, { camera: () => cam, moved: () => {}, grab: () => grabs++, scrolls: true });
  const send = (type, x, y, more = {}) => {
    const e = new dom.window.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: 1 });
    Object.assign(e, { pointerId: 1, pointerType: 'mouse' }); Object.entries(more).forEach(([k, v]) => Object.defineProperty(e, k, { value: v }));
    tile.dispatchEvent(e); return e;
  };
  const press = (dx) => { send('pointerdown', 100, 100); send('pointermove', 100 + dx, 100); send('pointerup', 100 + dx, 100); send('click', 100 + dx, 100); };
  const wheel = (dy) => { const e = new dom.window.WheelEvent('wheel', { deltaY: dy, clientX: 400, clientY: 300, bubbles: true, cancelable: true }); tile.dispatchEvent(e); return e; };
  press(60);
  assert(clicks === 1 && grabs === 0, 'with the whole map in view a press is always a click');
  assert(!wheel(100).defaultPrevented, 'and the page may scroll');
  assert(wheel(-100).defaultPrevented && cam.goalZoom > 1.1, 'the wheel zooms in');
  settle(cam);
  press(3);
  assert(clicks === 2, 'a click with a shaky hand is a click');
  press(60);
  assert(clicks === 2 && grabs === 1, 'a drag is not');
  press(0);
  assert(clicks === 3, 'and the next click counts again');
  send('pointerdown', 100, 100);
  const ox = look(cam).ox;
  send('pointermove', 300, 100, { buttons: 0 });
  assert(look(cam).ox === ox, 'a button let go outside does not leave the map stuck to the pointer');
  step('wheel, clicks and drags on the page');
}
console.log('\nCAMERA TEST OK');
process.exit(0);
