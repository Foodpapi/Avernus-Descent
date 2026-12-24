// Appearance system: generated hair catalog integrity + the creation-screen
// "mirror" editor flow (open, pick a style, done, persist on the hero).
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body><div id="app"><div id="ui"></div></div></body></html>', {
  url: 'http://localhost:8080/index.html',
  pretendToBeVisual: true,
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.localStorage = dom.window.localStorage;
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
globalThis.requestAnimationFrame = fn => setTimeout(fn, 16);
globalThis.confirm = () => true;
globalThis.alert = () => {};
dom.window.HTMLCanvasElement.prototype.getContext = function () {
  const store = {};
  return new Proxy(store, {
    get: (t, p) => {
      if (p === 'measureText') return () => ({ width: 20 });
      if (p in t) return t[p];
      return () => {};
    },
    set: (t, p, v) => { t[p] = v; return true; },
  });
};

const errors = [];
dom.window.addEventListener('error', e => errors.push(e.message));

let failed = 0;
const ok = (cond, msg) => {
  if (cond) console.log(`  ✔ ${msg}`);
  else { failed++; console.error(`  ✘ ${msg}`); }
};

const A = await import('../src/render/appearance.js');
const ui = await import('../src/ui.js');
const Run = await import('../src/game/run.js');
const { makeRng } = await import('../src/rng.js');

console.log('— hair catalog');
let total = 0;
for (const race of Object.keys(A.RACE_STYLE)) {
  const styles = A.hairStylesFor(race);
  total += styles.length;
  ok(styles.length >= 100, `${race}: ${styles.length} styles (>= 100)`);
  ok(new Set(styles.map(s => s.id)).size === styles.length, `${race}: style ids unique`);
  const app = A.defaultAppearance(race);
  ok(!!A.hairStylesFor(race).find(s => s.id === app.hairStyle), `${race}: default appearance resolves`);
  const c = document.createElement('canvas');
  c.width = 120; c.height = 160;
  let drew = true;
  try { A.drawPortrait(c.getContext('2d'), 120, 160, app, race, { classId: 'fighter' }); } catch (e) { drew = false; }
  ok(drew, `${race}: portrait draws without throwing`);
}
ok(total >= Object.keys(A.RACE_STYLE).length * 100, `total catalog is ${total} styles`);
ok(A.appearanceSummary(A.randomAppearance('elf', makeRng(7)), 'elf').includes('Elf'), 'summary names the race');

console.log('— MapleStory rig');
const { cellRect, GRID, MS_SHEET, HAIR_FIT } = await import('../src/render/mshair.js');
const { RIG, BODY } = await import('../src/render/avatar.js');
const { readFileSync } = await import('node:fs');
const pngSize = f => { const b = readFileSync(new URL(`../${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const [sheetW, sheetH] = pngSize(MS_SHEET.src);
ok(GRID.x0 + 10 * GRID.pitchX === sheetW && GRID.y0 + MS_SHEET.rows * GRID.pitchY === sheetH, 'cell grid tiles the hair sheet exactly');
ok(cellRect(19).x === 752 && cellRect(19).y === 86, 'last column does not drift');
// Offsets matched against an in-game stand1 character.
ok(BODY.torso === 116 && BODY.arm === 115 && `${BODY.torsoAt}|${BODY.armAt}` === '6,33|24,35', 'body is the in-game stand1 pose');
ok(BODY.torsoAt[1] + pngSize(`assets/body/white-${BODY.torso}.png`)[1] === BODY.ground, 'feet stand on the ground line');
ok(A.BODY_PRESETS.map(p => `${p.id}:${p.scale}`).join() === 'slim:0.9,average:1,broad:1.1', 'slim/broad scale the body by 10%');
// Baked-in head (x 13-65, chin 64) and face features (eyes 17/60 @ 38, mouth 58).
ok(Math.abs(HAIR_FIT.dy + 64 * HAIR_FIT.scale - 34) < 1, 'hair sheet chin lands on the head sprite chin');
ok(Math.abs(HAIR_FIT.dx + 13 * HAIR_FIT.scale - 1) < 1, 'hair sheet skull lands on the head sprite skull');
ok(Math.abs(RIG.eyes.dx + 38.6 * RIG.eyes.scale - 15.2) < 1, 'eyes centre on the 3/4-view face');
ok(Math.abs(RIG.eyes.dy + 38 * RIG.eyes.scale - 24) < 1, 'eyes sit on the eye line');
const inRange = (g, lo, hi) => A.OUTFIT_GROUPS[g].every(o => o.index >= lo && o.index <= hi);
ok(inRange('bottoms', 39, 77) && inRange('shoes', 78, 123) && A.OUTFIT_GROUPS.tops.every(o => o.index <= 38 || (o.index >= 124 && o.index <= 131)), 'outfit groups only hold their own kind');

const { outfitFor } = await import('../src/render/outfits.js');
const cells = g => [...new Set(A.OUTFIT_GROUPS[g].flatMap(o => [o.male, o.female]).filter(i => i !== undefined))].length;
ok(cells('tops') === 47 && cells('bottoms') === 39 && cells('shoes') === 46, 'every clothing icon belongs to a design');
ok(outfitFor('bottoms', 44, 'male').icon === 44 && outfitFor('bottoms', 44, 'female').icon === 45, 'a design swaps icon with the fit');
ok(outfitFor('tops', 10, 'male').cut === 'female', "women's designs only have the female cut");
ok(outfitFor('shoes', 95).icon === 95, 'heroes saved without a fit keep their icon');

console.log('— mirror editor flow');
const G = { meta: { ...Run.defaultMeta(), shards: 5000 }, hero: null, run: null, combat: null };
ui.setG(G);
const clickBtn = (label) => {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes(label));
  if (!b) throw new Error('button not found: ' + label);
  b.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
};
const clickCard = (label) => {
  const c = [...document.querySelectorAll('.card')].find(x => x.textContent.includes(label));
  if (!c) throw new Error('card not found: ' + label);
  c.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
};

ui.titleScreen();
clickBtn('New Hero');
clickCard('Dwarf');
clickCard('Hill Dwarf');
ok(!!document.querySelector('.look-strip'), 'look strip appears once a race is chosen');
clickBtn('Customize Appearance');
ok(!!document.querySelector('.appearance-overlay'), 'mirror overlay opens');
const hairOpts = [...document.querySelectorAll('.hair-opt')];
ok(hairOpts.length >= 100, `gallery renders ${hairOpts.length} hair styles`);
const preview = document.querySelector('.appearance-canvas');
ok(!!preview, 'live preview canvas present');
hairOpts[7].dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
ok(hairOpts[7].classList.contains('selected'), 'picked style is marked selected');
const swatches = [...document.querySelectorAll('.swatch')];
ok(swatches.length > 10, `color swatches rendered (${swatches.length})`);
swatches[3].dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
ok(swatches[3].classList.contains('selected'), 'picked swatch is marked selected');
clickBtn('Female');
ok([...document.querySelectorAll('.opt.selected')].some(b => b.dataset.value === 'female'), 'clothing fit can be switched');
clickBtn('Randomize');
ok(document.querySelector('.hair-opt.selected'), 'randomize keeps a valid selection');
clickBtn('Done');
ok(!document.querySelector('.appearance-overlay'), 'mirror closes');

clickCard('Paladin');
clickCard('Oath of Devotion');
clickBtn('Continue');
const input = document.querySelector('.name-input');
input.value = 'Mirrorborn';
input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
clickBtn('Descend');
ok(!!(G.meta.hero && G.meta.hero.appearance && G.meta.hero.appearance.hairStyle), 'hero keeps the chosen appearance');
ok(errors.length === 0, `no page errors (${errors.join('; ') || 'none'})`);

console.log(failed ? `\n✘ ${failed} FAILURES` : '\nAPPEARANCE TEST OK');
process.exit(failed ? 1 : 0);
