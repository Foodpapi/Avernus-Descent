// The isometric view: what is drawn at a point must be what a click there means.
globalThis.document = { createElement: () => ({ getContext: () => null }) };
const iso = await import('../src/render/iso.js');
const { ISO_THEMES, COMMON_PROPS, isoTheme } = await import('../src/data/isothemes.js');
const { FACES, PROPS } = await import('../src/render/isoart.js');
const { LOCATIONS, OBSTACLES } = await import('../src/data/locations.js');
const { generateCombatMap } = await import('../src/5e/combat.js');
const { makeRng } = await import('../src/rng.js');

const assert = (ok, m) => { if (!ok) { console.log('✘ FAIL:', m); process.exit(1); } };
const step = (m) => console.log('✔', m);
const board = (w = 18, h = 12) => ({
  w, h, loc: { ground: ['#000000'] }, theme: isoTheme('forest'), sight: () => 'clear',
  grid: Array.from({ length: h }, () => Array.from({ length: w }, () => ({ ground: '#000000', obstacle: null, elevation: 0, hazard: null }))),
});

{
  const map = board();
  for (const [cw, ch] of [[950, 800], [390, 430], [1600, 500]]) {
    const v = iso.makeView(map, cw, ch);
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
      const c = iso.tileCenter(v, map, x, y);
      assert(c.x > 0 && c.x < cw && c.y > 0 && c.y < ch, `tile ${x},${y} is off the ${cw}x${ch} canvas`);
      const p = iso.pick(v, map, c.x, c.y);
      assert(p && p.x === x && p.y === y, `centre of ${x},${y} picked ${JSON.stringify(p)}`);
    }
    assert(iso.pick(v, map, 1, 1) === null, 'the empty corner of the canvas picks nothing');
  }
  step('every tile fits the canvas and its centre picks itself, at three sizes');
}
{
  const map = board();
  map.grid[5][8].elevation = 2;
  const v = iso.makeView(map, 950, 800);
  const top = iso.tileCenter(v, map, 8, 5), flat = iso.project(v, 8.5, 5.5, 0);
  assert(Math.abs(flat.y - top.y - 2 * iso.LEVEL * v.s) < 1e-6, 'raised tile is drawn two levels higher');
  const p = iso.pick(v, map, top.x, top.y);
  assert(p.x === 8 && p.y === 5, 'top of the ledge picks the ledge');
  const face = iso.pick(v, map, top.x - 8 * v.s, top.y + (iso.HH + 12) * v.s);
  assert(face.x === 8 && face.y === 5, 'its cliff face picks the ledge too, not the ground it hides');
  step('height moves a tile up the screen and its cliff face belongs to it');
}
{
  const map = board();
  map.grid[5][8].elevation = 2;
  map.sight = (x, y) => (x === 8 && y === 5 ? 'hidden' : 'clear');
  assert(iso.groundZ(map, 8, 5) === 0, 'unexplored ground must not give away its height');
  step('unexplored tiles stay flat');
}
{
  const map = board();
  map.grid[6][6].elevation = 2;
  assert(iso.isCovered(map, 5, 5) && !iso.isCovered(map, 7, 7), 'only the unit behind the ledge is covered');
  step('units behind a ledge are recognised');
}
{
  const d = new iso.Decals(board());
  d.area(0, 0, 1, 'red', 'blue');
  assert(d.by.size === 4, `an area at the corner is clipped to the map (got ${d.by.size})`);
  const e = new iso.Decals(board());
  e.area(5, 5, 2, 'red');
  assert(e.by.size === 25, 'radius 2 covers 5x5 tiles, as the rules count it');
  step('area highlights match the rules and stay on the map');
}
{
  for (const l of LOCATIONS) assert(ISO_THEMES[l.id], `no isometric theme for ${l.id}`);
  for (const [id, t] of Object.entries(ISO_THEMES)) {
    for (const n of [...t.tops, t.wall.top, t.water || 'deep']) assert(FACES[n], `${id}: no face "${n}"`);
    for (const n of [t.side, t.rest, t.wall.side, t.wall.rest]) if (n) assert(FACES[n + '_l'] && FACES[n + '_r'], `${id}: no side "${n}"`);
    for (const n of Object.values(t.props || {})) assert(PROPS[n], `${id}: no prop "${n}"`);
  }
  for (const [o, n] of Object.entries(COMMON_PROPS)) assert(OBSTACLES[o] && PROPS[n], `bad prop mapping ${o} → ${n}`);
  step('every location has a theme and every theme names real art');
}
{
  for (let seed = 1; seed <= 150; seed++) {
    const c = generateCombatMap(LOCATIONS[seed % LOCATIONS.length], 1 + (seed % 9), makeRng(seed));
    for (const row of c.grid) for (const t of row) {
      const ledge = OBSTACLES[t.obstacle] && OBSTACLES[t.obstacle].elevation;
      if (ledge) assert(t.elevation === ledge, `seed ${seed}: ${t.obstacle} sits at elevation ${t.elevation}`);
      if (t.hazard) assert(t.elevation === 0, `seed ${seed}: ${t.hazard} on raised ground`);
    }
  }
  step('ledges drawn on generated maps are real high ground');
}
console.log('ISO TEST OK');
process.exit(0);
