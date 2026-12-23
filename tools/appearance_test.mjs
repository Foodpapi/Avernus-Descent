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
