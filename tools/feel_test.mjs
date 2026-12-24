// Movement, light, sound and feel: the pure parts on their own, then the real
// screens with animation switched on (the other suites run with it off).
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body><div id="app"><div id="ui"></div></div></body></html>', { url: 'http://localhost:8080/', pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.localStorage = dom.window.localStorage;
dom.window.matchMedia = () => ({ matches: false });
const buzzes = [];
Object.defineProperty(dom.window.navigator, 'vibrate', { value: ms => buzzes.push(ms) });
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
globalThis.requestAnimationFrame = fn => setTimeout(() => fn(performance.now()), 16);
dom.window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, {
  get: (t, p) => {
    if (p in t) return t[p];
    if (p === 'measureText') return () => ({ width: 20 });
    if (p === 'createImageData' || p === 'getImageData') return (...a) => ({ data: new Uint8ClampedArray(a.at(-2) * a.at(-1) * 4) });
    if (/Gradient$/.test(String(p))) return () => ({ addColorStop() {} });
    return () => {};
  },
  set: (t, p, v) => { t[p] = v; return true; },
});

const { Director, strikeCurve } = await import('../src/render/motion.js');
const { solveKnee } = await import('../src/render/rig.js');
const { LightMap } = await import('../src/render/light.js');
const { shatter, Debris } = await import('../src/render/fracture.js');
const { Strands } = await import('../src/render/strands.js');
const { Governor } = await import('../src/render/stage.js');
const { hear, impulse, ROOMS } = await import('../src/game/acoustics.js');
const { WINDUP } = await import('../src/game/feel.js');
const { MOODS, ISO_THEMES } = await import('../src/data/isothemes.js');

const assert = (ok, m) => { if (!ok) { console.log('✘ FAIL:', m); process.exit(1); } };
const step = m => console.log('✔', m);
const sleep = ms => new Promise(r => setTimeout(r, ms));

{
  const d = new Director();
  const hero = { id: 'a', x: 2, y: 2, z: 0, dead: false }, foe = { id: 'b', x: 3, y: 2, z: 0, dead: false };
  let now = 0;
  const run = (ms) => { for (const end = now + ms; now < end; now += 10) d.tick(now); };
  d.observe([hero, foe], 200); run(50);
  hero.y = 3;
  d.observe([hero, foe], 200); run(100);
  const mid = d.pose('a');
  assert(mid.state === 'walk' && mid.y > 2.2 && mid.y < 2.8 && mid.legs, 'half way through a step the figure is between the tiles');
  run(400);
  assert(d.pose('a').y === 3 && d.pose('a').state === 'idle', 'it arrives and comes to rest');
  hero.y = 2; hero.z = 1; d.observe([hero, foe], 200); run(110);
  assert(d.pose('a').state === 'jump' && d.pose('a').z > 1, 'a ledge is jumped, clearing its edge');
  run(400);
  d.strike('a', 3, 2, true);
  d.impact(WINDUP, { id: 'b', kind: 'dmg', crit: true, fromX: 2, fromY: 2 });
  foe.dead = true; d.observe([hero, foe], 200);
  assert(!d.get('b').dead, 'the victim stays up while the blow is on its way');
  run(100);
  assert(d.pose('a').x < 2, 'it draws back first');
  run(60); d.observe([hero, foe], 200);
  assert(d.get('b').dead && d.freeze > 0 && d.trauma > 0, 'contact: it falls, time stops, the view shakes');
  const t = d.time; run(50);
  assert(d.time === t, 'nothing moves during the hit stop');
  run(1500);
  assert(d.pose('b').fall === 1 && d.pose('a').x === 2, 'the fallen lie down and the attacker is back in place');
  assert(Math.abs(strikeCurve(WINDUP) - 1) < 0.01, 'the reach is full exactly at contact');
  step('walking, jumping, striking, hit stop and falling');
}
{
  for (const [fwd, lift] of [[0, 0], [6, 0], [-5, 4]]) {
    const k = solveKnee(fwd, lift, 30, 1), bone = 30 * 0.505;
    const thigh = Math.hypot(k.x, 30 - k.y), shin = Math.hypot(k.x - fwd, k.y - lift);
    assert(Math.abs(thigh - shin) < 0.01 && thigh <= bone + 0.7, `leg bones keep their length (${thigh.toFixed(2)}, ${shin.toFixed(2)})`);
  }
  step('knees bend without stretching the leg');
}
{
  const cells = (over = {}) => (x, y) => ({ z: 0, top: 0, radius: 0, glow: null, albedo: '#808080', ...(over[`${x},${y}`] || {}) });
  const l = new LightMap(9, 9);
  l.update(cells({ '4,4': { z: 3 } }));
  assert(l.sample(4.5, 3.5).sun < 0.3 && l.sample(4.5, 5.6).sun > 0.9, 'a block shades the ground away from the sun, not towards it');
  assert(l.sample(4.5, 5.05).sky < l.sample(4.5, 7.5).sky, 'its foot is darker than open ground');
  assert(l.update(cells({ '4,4': { z: 3 } })) === 0, 'nothing is worked out again when nothing changed');
  const n = l.update(cells());
  assert(n > 0 && l.sample(4.5, 3.5).sun > 0.9, 'removing the block lets the sun back in');
  l.update(cells({ '1,4': { glow: [1, 0.4, 0.1] }, '3,4': { z: 3 } }));
  assert(l.sample(2.5, 4.5).glow[0] > 0.2 && l.sample(2.5, 4.5).glow[0] > l.sample(2.5, 4.5).glow[2], 'lava lights the ground beside it red');
  assert(l.sample(4.5, 4.5).glow[0] < 0.08, 'but not the ground behind a wall');
  step('shadows, corners and coloured light');
}
{
  const area = shatter(20, 40).reduce((s, [a, b, c]) => s + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2, 0);
  assert(Math.abs(area - 800) < 0.01, `the pieces make up the whole picture (${area})`);
  const d = new Debris();
  d.add({ width: 20, height: 40 }, 0, 0, 0, 20, 40, 5, 150);
  assert(d.whole.length === 1, 'it stands until the blow lands');
  for (let i = 0; i < 10; i++) d.step(20);
  assert(!d.whole.length && d.bits.length, 'then flies apart');
  for (let i = 0; i < 100; i++) d.step(20);
  assert(!d.bits.length && !d.whole.length, 'and is cleared away');
  const s = new Strands();
  let most = 0;
  for (let i = 0; i < 2000; i++) { s.step(16); for (let k = 0; k < 9; k++) most = Math.max(most, Math.abs(s.shift(k, 1))); }
  assert(most > 0.003 && most < 0.06, `hair sways but stays put (${most.toFixed(3)})`);
  step('fracture and hair');
}
{
  const near = hear(-0.8, 1, false, 'hall'), far = hear(0.8, 9, true, 'hall');
  assert(near.pan < 0 && far.pan > 0, 'sounds come from their side of the screen');
  assert(far.gain < near.gain && far.cutoff < near.cutoff, 'distance and walls muffle');
  for (const id in ISO_THEMES) assert(MOODS[id] && ROOMS[MOODS[id].room], `${id} has light and an echo`);
  const [l, r] = impulse('hall', 8000);
  const power = (a, from, to) => a.slice(from, to).reduce((s, v) => s + v * v, 0);
  assert(l.length === r.length && power(l, 0, 4000) > power(l, 12000, 16000) * 50, 'the echo dies away');
  const g = new Governor();
  for (let i = 0; i < 200; i++) g.add(30, 30);
  assert(g.level === 2, 'long frames thin out the effects');
  for (let i = 0; i < 400; i++) g.add(1, 16);
  assert(g.level === 0, 'and they come back when there is room');
  g.painted(60);
  assert(g.pace > 60, 'slow painting spreads the frames out');
  g.painted(4);
  assert(g.pace === 0, 'quick painting does not');
  step('acoustics and the frame budget');
}

// ---------------------------------------------------------------- the real screens
const ui = await import('../src/ui.js');
const Run = await import('../src/game/run.js');
const Turn = await import('../src/5e/turn.js');
const { makeRng } = await import('../src/rng.js');
const { createCharacter } = await import('../src/5e/rules.js');
const { RACES } = await import('../src/data/races.js');
const { CLASS_MAP } = await import('../src/data/classes.js');
const { LOCATION_MAP } = await import('../src/data/locations.js');
const rng = makeRng(5);
const hero = createCharacter({ raceId: RACES[0].id, classId: 'fighter', name: 'Mover', subclassId: 'champion', scoreAssign: Run.autoAssignScores(CLASS_MAP.fighter, RACES[0], rng), level: 1, hero: true, rng });
const meta = { shards: 0, shopItems: {}, runs: 0, wins: 0, bestFloor: 0, deaths: 0, hero };
const G = { meta, hero, run: null, combat: null, walk: null };
ui.setG(G);
{
  ui.hubScreen();
  const press = (type, key) => document.body.dispatchEvent(new dom.window.KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
  const x = G.walk.x;
  for (let i = 0; i < 2; i++) { press('keydown', 'd'); press('keyup', 'd'); }
  assert(G.walk.x === x + 1, 'the second of two quick taps waits its turn');
  await sleep(500);
  assert(G.walk.x === x + 2, `and is then taken, once (moved ${G.walk.x - x})`);
  press('keydown', 'a'); await sleep(230); press('keyup', 'a');
  await sleep(400);
  assert(G.walk.x === x, `a held key keeps walking and stops on release (at ${G.walk.x - x})`);
  step('no key press is lost while walking');
}
{
  G.run = Run.newRun(meta, hero);
  Object.assign(G.run, { location: LOCATION_MAP.dungeon, floor: 1 });
  ui.startCombat();
  const c = G.combat;
  await sleep(100);
  const u = c.units.find(q => q.char === hero), foe = c.units.find(q => q.team === 'enemy');
  // nobody else near, and nobody else's turn getting in between
  c.units.forEach((q, i) => { q.x = 1 + (i % 3); q.y = 1 + Math.floor(i / 3); });
  u.x = 5; u.y = 5; foe.x = 6; foe.y = 5; foe.hp = foe.maxHp = 500;
  for (let y = 4; y < 7; y++) for (let x = 4; x < 8; x++) Object.assign(c.grid[y][x], { obstacle: null, hazard: null, elevation: 0 });
  c.popups = [];
  for (let i = 0; i < 30 && !(c.popups || []).some(p => p.kind === 'dmg'); i++) {
    c.popups.length = 0;
    Turn.performAction(c, u.id, { type: 'attack', targetId: foe.id, opts: { noCost: true } });
  }
  assert(foe.hp < 500, 'the rules resolve at once');
  const act = c.acts.filter(a => a.id === u.id).at(-1);
  assert(act && act.melee, `the attack was announced (${JSON.stringify(c.acts)})`);
  window.dispatchEvent(new dom.window.Event('resize'));
  assert(c.popups.at(-1).delay >= WINDUP, 'the number waits for the blow');
  buzzes.length = 0;
  for (let i = 0; i < 100 && !buzzes.length; i++) await sleep(50);
  assert(buzzes.length, 'the hit buzzes the phone');
  step('combat: rules now, picture when the blow lands');
}
console.log('\nFEEL TEST OK');
process.exit(0);
