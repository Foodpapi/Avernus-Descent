// Story Mode, played as an RPG: walk the zone, talk to people in a dialogue box,
// start fights by running into them, loot, trade and make camp. The campaign
// rules stay in game/story.js; this file is only how it is played.

import * as Story from './game/story.js';
import * as World from './game/story_world.js';
import { ZONES, ZONE_MAP, NPC_LOOKS } from './data/story_world.js';
import { speakerInfo, COMPANION_DEFS, NPC_DEFS } from './data/story_chars.js';
import { STORY_BANTER } from './data/story_dialogue.js';
import { STORY_BESTIARY } from './data/story_bestiary.js';
import { MONSTERS } from './data/monsters.js';
import { LOCATION_MAP } from './data/locations.js';
import { CONSUMABLES } from './data/items.js';
import { isoTheme } from './data/isothemes.js';
import { drawUnitSprite } from './render/sprites.js';
import { onAssetsChanged } from './render/assets.js';
import { Camera, steer } from './render/camera.js';
import { HH, tileCenter, pick, Decals, drawScene, ellipse, viewRatio } from './render/iso.js';
import { findWalkPath } from './game/walk.js';
import { changeGearChar, XP_THRESHOLDS, ABILITIES, mod, computeAc } from './5e/rules.js';
import { feel, motionOn } from './game/feel.js';
import * as Audio from './game/audio.js';
import { makeRng, clamp } from './rng.js';

let ctx = null;          // what ui.js lends us: screens, overlays, battles
let S = null;            // the zone on screen
let calm = null;         // a foe we stepped away from: don't re-trigger until we leave
let wired = false;
const flash = [];        // reward notices waiting for the next screen

const STEP_MS = 130;
const UNIT_SCALE = 1.35;

// ───────────────────────────── tiny DOM helpers ─────────────────────────────
function h(tag, cls, text) {
  const d = document.createElement(tag);
  if (cls) d.className = cls;
  if (text != null) d.textContent = String(text);
  return d;
}
function div(cls, ...kids) {
  const d = h('div', cls);
  for (const k of kids) if (k) d.appendChild(k);
  return d;
}
function btn(label, fn, cls = '') {
  const b = h('button', `btn ${cls}`, label);
  b.type = 'button';
  b.addEventListener('click', (e) => { e.stopPropagation(); fn(e); });
  return b;
}
const story = () => ctx.story();
const hero = () => Story.getStoryHero(story());

// ───────────────────────────── sprites & portraits ─────────────────────────────
const lookCache = new Map();

function companionChar(id) {
  const s = story();
  const have = s.roster.find(c => c.storyOrigin === id);
  if (have) return have;
  if (!lookCache.has(id)) {
    const def = COMPANION_DEFS[id];
    lookCache.set(id, { classId: def.classId, raceId: def.raceId });
  }
  return lookCache.get(id);
}

function monsterChar(id) {
  return STORY_BESTIARY[id] || MONSTERS[id] || null;
}

/** Something drawUnitSprite can draw for a companion or NPC id. */
function lookFor(who) {
  if (!who) return null;
  if (COMPANION_DEFS[who]) return companionChar(who);
  const l = NPC_LOOKS[who];
  if (!l) return null;
  if (Array.isArray(l)) return { raceId: l[0], classId: l[1] };
  return monsterChar(l.monster);
}

const WHO_BY_NAME = new Map();
for (const [id, d] of Object.entries(NPC_DEFS)) WHO_BY_NAME.set(d.name, id);
for (const [id, d] of Object.entries(COMPANION_DEFS)) WHO_BY_NAME.set(d.name, id);

const nameOf = (who) => (COMPANION_DEFS[who] || NPC_DEFS[who] || {}).name || 'Stranger';

function portrait(char, emoji, color) {
  const box = div('rpg-portrait');
  if (color) box.style.borderColor = color;
  if (!char) { box.textContent = emoji || '📜'; return box; }
  const cv = h('canvas');
  cv.width = cv.height = 96;
  box.appendChild(cv);
  const paint = () => {
    const g = cv.getContext('2d');
    if (!g) return;
    const sp = drawUnitSprite({ char });
    const sw = sp._dispW || sp.width, sh = sp._dispH || sp.height;
    const k = Math.min(92 / sw, 92 / sh) * 1.12;
    g.clearRect(0, 0, 96, 96);
    g.imageSmoothingEnabled = !!sp._isArt;
    g.drawImage(sp, 48 - sw * k / 2, 96 - sh * k, sw * k, sh * k);
  };
  paint();
  if (motionOn()) setTimeout(paint, 500); // art may still have been loading
  return box;
}

// ───────────────────────────── rewards ─────────────────────────────
function rewardLines(a) {
  const out = [];
  if (!a) return out;
  if (a.xp) out.push(`✨ +${a.xp} XP`);
  if (a.gold) out.push(a.gold > 0 ? `💰 +${a.gold} gold` : `💸 ${-a.gold} gold lost`);
  if (a.recruit) out.push(`🤝 ${a.recruit.name} joins the party`);
  for (const l of a.leveled || []) out.push(`🎉 ${l.char.name} reached level ${l.level}!`);
  return out;
}

function walkthroughMenu() {
  const s = S.story;
  const scene = Story.currentStoryScene(s);
  const actId = scene?.act || 'prologue';
  const panel = div('overlay-content rpg-menu rpg-menu-wide');
  panel.appendChild(h('h2', 'accent', 'Walkthrough'));
  panel.appendChild(h('p', 'center muted', 'Follow this path to beat the game. Side content is marked optional, but the main steps below are the canonical route.'));
  const wrap = div('rpg-walkthrough');
  for (const section of (WALKTHROUGH || [])) {
    const sec = div('rpg-walk-sec' + (section.act && String(section.act).toLowerCase().includes(String(actId).replace('act1_underdark','act 1').replace('act1_creche','act 1').replace('act2','act 2').replace('act3','act 3').replace('prologue','prologue')) ? ' current' : ''));
    sec.appendChild(h('h3', '', section.act));
    const ol = document.createElement('ol');
    ol.className = 'rpg-walk-list';
    for (const step of section.steps) {
      const li = document.createElement('li');
      li.textContent = step;
      ol.appendChild(li);
    }
    sec.appendChild(ol);
    wrap.appendChild(sec);
  }
  panel.appendChild(wrap);
  panel.appendChild(div('rpg-actions', btn('Close', closeOverlay, 'primary'), btn('🧭 Go to objective', () => { closeOverlay(); walkToObjective(); })));
  showOverlay(panel);
}

function showFlash() {
  const host = document.querySelector('.rpg-flash');
  if (!host || !flash.length) return;
  for (const line of flash.splice(0)) {
    const chip = h('div', 'rpg-chip', line);
    host.appendChild(chip);
    if (motionOn()) setTimeout(() => chip.remove(), 4200);
  }
  Audio.play('items/gold', { vol: 0.5 });
}

function enterScene(id) {
  const res = Story.enterStoryScene(story(), id);
  if (res && res.enter) flash.push(...rewardLines(res.enter));
  return res;
}

// ───────────────────────────── zone state ─────────────────────────────
function currentScene() {
  const s = story();
  let scene = Story.currentStoryScene(s);
  // a battle already won (or an unresolved branch) moves straight on
  for (let i = 0; i < 5 && scene && !scene.ending; i++) {
    if (scene.branch && scene.branch.length) { enterScene(scene.id); }
    else if (scene.encounter && s.battlesWon[scene.id] && scene.next && !(scene.choices || []).length) { enterScene(scene.next); }
    else break;
    const nxt = Story.currentStoryScene(s);
    if (nxt === scene) break;
    scene = nxt;
  }
  return scene;
}

function sceneActor(scene, spot) {
  if (scene.encounter && !story().battlesWon[scene.id]) {
    const ids = scene.encounter.enemies || [];
    const lead = monsterChar(ids[0]);
    return {
      type: 'foes', scene, x: spot.x, y: spot.y, char: lead, icon: '⚔️',
      name: lead ? lead.name + (ids.length > 1 ? ` +${ids.length - 1}` : '') : 'Enemies',
      verb: 'Fight', marker: scene.encounter.boss ? '☠' : '⚔',
      pack: ids.slice(1, 4).map(monsterChar).filter(Boolean),
    };
  }
  const cast = World.castFor(scene.id) || { who: null, icon: '❗', name: scene.title, verb: 'Investigate' };
  return {
    type: 'story', scene, who: cast.who, x: spot.x, y: spot.y,
    char: lookFor(cast.who), icon: cast.icon,
    name: cast.name || nameOf(cast.who), verb: cast.verb, marker: '❗',
  };
}

function buildState() {
  const s = story();
  const rpg = World.rpgState(s);
  const scene = currentScene();
  const camp = rpg.zone === World.CAMP_ID;
  const map = camp ? World.buildCamp() : World.buildZone(rpg.zone);
  const actors = [];
  const target = World.zoneOfScene(scene.id);

  if (camp) {
    actors.push({ type: 'fire', x: map.fire.x, y: map.fire.y, icon: '🔥', name: 'Campfire', verb: 'Rest at' });
    actors.push({ type: 'shop', x: map.merchant.x, y: map.merchant.y, char: monsterChar('skeleton'), name: 'Withers', verb: 'Trade with' });
    let i = 0;
    for (const c of s.roster) {
      if (c.id === s.heroId) continue;
      const p = map.memberSpots[i++ % map.memberSpots.length];
      actors.push({ type: 'companion', x: p.x, y: p.y, char: c, name: c.name, verb: 'Talk to' });
    }
    actors.push({ type: 'leave', x: map.entry.x, y: map.entry.y + 2, icon: '🚩', name: 'Back to the road', verb: 'Take' });
  } else {
    // the story beat waiting here
    if (target === rpg.zone) actors.push(sceneActor(scene, map.sceneSpots[scene.id]));
    else actors.push({ type: 'travel', x: map.exit.x, y: map.exit.y, icon: '🚪', name: `To ${World.zoneInfo(target).name}`, verb: 'Travel', marker: '❗', to: target });
    // people you have already met stay around
    const taken = new Set(actors.map(a => `${a.x},${a.y}`));
    for (const id of [...map.zone.scenes].reverse()) {
      const cast = World.castFor(id);
      const spot = map.sceneSpots[id];
      if (!cast || !cast.who || id === scene.id || !s.visited[id] || taken.has(`${spot.x},${spot.y}`)) continue;
      if (COMPANION_DEFS[cast.who] && s.roster.some(c => c.storyOrigin === cast.who)) continue;
      taken.add(`${spot.x},${spot.y}`);
      actors.push({ type: 'memory', scene: Story.getStoryScene(id), who: cast.who, x: spot.x, y: spot.y, char: lookFor(cast.who), name: nameOf(cast.who), verb: 'Recall with' });
    }
    for (const e of map.extras) {
      if (e.type === 'chest') actors.push({ ...e, icon: rpg.opened[e.key] ? '📭' : '🧰', name: rpg.opened[e.key] ? 'Empty Chest' : 'Chest', verb: 'Open' });
      else if (e.type === 'shop') actors.push({ ...e, char: { raceId: 'halfling', classId: 'bard' }, verb: 'Trade with', marker: '💰' });
      else if (e.type === 'lore' && !rpg.done[e.key]) actors.push({ ...e, icon: '✨', name: 'Something odd', verb: 'Examine' });
      else if (e.type === 'bystander') actors.push({ ...e, char: e.race ? { raceId: e.race, classId: e.cls } : monsterChar(e.cls), verb: 'Talk to' });
      else if (e.type === 'skirmish' && !rpg.done[e.key]) {
        const lead = monsterChar(e.enemies[0]);
        if (lead) actors.push({ ...e, char: lead, name: `${lead.name} (optional)`, verb: 'Fight', pack: [] });
      }
    }
  }

  // hero: where we left off, unless that is no longer a free tile
  const blocked = new Set(actors.map(a => `${a.x},${a.y}`));
  const grid = map.cells.map((row, y) => row.map((c, x) => ({ obstacle: c.obstacle || (c.hazard === 'water' ? 'water' : null) || (blocked.has(`${x},${y}`) ? 'actor' : null) })));
  const saved = rpg.pos && rpg.pos.zone === rpg.zone ? rpg.pos : null;
  const free = (p) => p && grid[p.y] && grid[p.y][p.x] && !grid[p.y][p.x].obstacle;
  const start = free(saved) ? saved : map.entry;

  return {
    map, rpg, scene, actors, camp,
    w: map.w, h: map.h, grid, x: start.x, y: start.y,
    drawn: { x: start.x, y: start.y }, trail: [], path: null, then: null, timer: null, cam: null, raf: null,
  };
}

function isoMap(st) {
  if (st.iso) return st.iso;
  const themeId = st.map.zone.theme;
  const ground = (LOCATION_MAP[themeId] || LOCATION_MAP.dungeon).ground;
  const theme = isoTheme(themeId);
  st.iso = {
    w: st.w, h: st.h, theme, loc: { ground }, sight: () => 'clear',
    grid: st.map.cells.map((row, y) => row.map((c, x) => ({ ground: ground[(x * 7 + y * 13) % ground.length], obstacle: c.obstacle, hazard: c.hazard, elevation: 0 }))),
  };
  return st.iso;
}

// ───────────────────────────── the explore screen ─────────────────────────────
export function exploreStory(host) {
  ctx = host || ctx;
  stopWalking();
  const s = story();
  S = buildState();
  const scene = S.scene;
  if (scene.ending) { ctx.ending(s, scene); return; }
  const act = Story.getStoryAct(scene.act);

  const root = div('story-rpg story-screen');
  const stage = div('rpg-stage');
  const canvas = h('canvas');
  canvas.id = 'rpg-canvas';
  const tags = div('rpg-tags');
  stage.append(canvas, tags);

  const party = div('rpg-hud rpg-party');
  for (const c of Story.activeParty(s)) {
    const bar = div('rpg-hp'); const fill = div('rpg-hp-fill');
    fill.style.width = `${clamp((c.hp / c.maxHp) * 100, 0, 100)}%`;
    bar.appendChild(fill);
    const card = div('rpg-member', portrait(c), div('rpg-member-info', h('div', 'rpg-member-name', c.name), bar, h('div', 'rpg-member-hp', `Lv${c.level} · ${c.hp}/${c.maxHp}`)));
    card.addEventListener('click', () => packMenu(c.id));
    party.appendChild(card);
  }
  party.appendChild(h('div', 'rpg-gold', `💰 ${s.gold || 0}`));

  const quest = div('rpg-hud rpg-quest');
  // Scene chapters usually already start with the act name ("Act I · The Wilderness").
  quest.appendChild(h('div', 'rpg-kicker', scene.chapter || `${act.numeral} · ${act.title}`));
  quest.appendChild(h('div', 'rpg-zone', `📍 ${S.map.zone.name}`));
  quest.appendChild(h('div', 'rpg-quest-title', scene.title));
  quest.appendChild(h('div', 'rpg-objective', objectiveText()));
  quest.addEventListener('click', () => walkToObjective());

  stage.append(party, quest, div('rpg-prompt'), div('rpg-flash'));
  root.appendChild(stage);

  const bar = div('rpg-bar');
  bar.append(
    btn('🧭 Go to objective (G)', walkToObjective, 'primary'),
    btn('📜 Journal (J)', journalMenu),
    btn('🎒 Pack (I)', () => packMenu()),
    btn('👥 Party (P)', partyMenu),
    btn('🗺 Map (V)', worldMenu),
    S.camp ? btn('🚩 Break camp (C)', leaveCamp) : btn('🏕 Camp (C)', goCamp),
    btn('🏠 Title', () => { Story.persistStory(s); ctx.title(); }, 'subtle'),
  );
  root.appendChild(bar);
  ctx.screen('story', root, { cls: 'story-rpg-wrap' });

  steer(stage, { camera: () => S && S.cam, moved: () => render(), grab: () => {}, scrolls: false });
  canvas.addEventListener('click', onCanvasClick);
  wireKeys();
  render();
  loop();
  showFlash();
  Story.persistStory(s);

  // the very first moment of a new story plays by itself
  if (!S.camp && scene.id === Story.STORY_START && !S.rpg.done.intro) {
    S.rpg.done.intro = true;
    const a = S.actors.find(x => x.type === 'story');
    if (a) talkScene(a);
  }
}

function objectiveText() {
  if (S.camp) return 'Rest, trade, or talk with your companions.';
  const a = S.actors.find(x => x.type === 'story' || x.type === 'foes' || x.type === 'travel');
  if (!a) return 'Explore.';
  if (a.type === 'travel') return `▶ ${a.name.replace(/^To /, 'Travel to ')}`;
  return `▶ ${a.verb} ${a.name}`;
}

// ───────────────────────────── drawing ─────────────────────────────
function render() {
  if (!S) return;
  const canvas = document.getElementById('rpg-canvas');
  if (!canvas) return;
  const g = canvas.getContext('2d');
  const map = isoMap(S);
  const host = canvas.parentElement;
  const cw = Math.round(host.clientWidth || Math.min(1100, window.innerWidth || 900));
  const ch = Math.round(Math.max(360, Math.min((window.innerHeight || 800) - 96, cw * Math.max(viewRatio(map), 1.1))));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const bw = Math.round(cw * dpr), bh = Math.round(ch * dpr);
  if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
  canvas.style.width = cw + 'px';
  canvas.style.height = ch + 'px';
  g.setTransform(dpr, 0, 0, dpr, 0, 0);

  const now = performance.now();
  const animated = motionOn();
  if (!S.cam) {
    S.cam = new Camera('story');
    if (S.cam.zoom <= 1) S.cam.zoom = S.cam.goalZoom = cw < 700 ? 2.4 : 1.6;
    S.cam.frame(map, cw, ch, dpr, now, false);
  }
  // glide the party toward its tiles
  const d = S.drawn;
  const k = animated ? Math.min(1, (now - (S.last || now)) / STEP_MS) : 1;
  S.last = now;
  d.x += clamp(S.x - d.x, -k, k); d.y += clamp(S.y - d.y, -k, k);
  const followKey = `${S.x},${S.y}`;
  if (S.followed !== followKey) {
    S.followed = followKey;
    S.cam.touchedAt = -1e9;
    if (feel.follow) S.cam.show([{ x: S.x, y: S.y, z: 0 }], now, 0.35);
  }
  const view = S.view = S.cam.frame(map, cw, ch, dpr, now, animated);

  const decals = new Decals(map);
  const things = [];
  const bob = (seed, amp = 1.2) => (animated ? Math.sin(now / 320 + seed) * amp : 0) * view.s;
  const sprite = (char, x, y, { scale = 1, hop = 0, alpha = 1 } = {}) => {
    const sp = drawUnitSprite({ char });
    things.push({
      x: Math.round(x), y: Math.round(y),
      draw: () => {
        const c = tileCenter(view, map, x, y);
        const w = (sp._dispW || sp.width) * UNIT_SCALE * view.s * scale;
        const hh = (sp._dispH || sp.height) * UNIT_SCALE * view.s * scale;
        g.fillStyle = 'rgba(8,6,16,0.35)';
        ellipse(g, c.x, c.y + 3 * view.s, 11 * view.s * scale, 6.5 * view.s * scale); g.fill();
        g.globalAlpha = alpha;
        g.imageSmoothingEnabled = !!sp._isArt;
        g.drawImage(sp, c.x - w / 2, c.y + HH * 0.4 * view.s - hh - hop, w, hh);
        g.imageSmoothingEnabled = true;
        g.globalAlpha = 1;
      },
    });
  };
  const icon = (text, x, y, seed) => things.push({
    x, y,
    draw: () => {
      const c = tileCenter(view, map, x, y);
      g.font = `${Math.round(22 * view.s)}px serif`;
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillStyle = '#fff';
      g.fillText(text, c.x, c.y + 4 * view.s - Math.abs(bob(seed, 1.5)));
    },
  });

  const trailSet = S.map.trail || [];
  for (const p of trailSet) decals.fill(p.x, p.y, 'rgba(214,180,120,0.10)');

  S.actors.forEach((a, i) => {
    const color = a.type === 'foes' || a.type === 'skirmish' ? 'rgba(255,80,60,0.85)'
      : a.type === 'story' || a.type === 'travel' ? 'rgba(255,216,70,0.9)' : 'rgba(255,255,255,0.35)';
    decals.ring(a.x, a.y, color, a.marker ? 2 : 1.2, 0.12);
    if (a.char) sprite(a.char, a.x, a.y, { hop: Math.abs(bob(i * 1.7, 0.8)) });
    else icon(a.icon || '❔', a.x, a.y, i);
    // the rest of an enemy pack stands around its leader
    (a.pack || []).forEach((m, j) => {
      const [dx, dy] = [[1, 0], [0, 1], [-1, 0]][j];
      const t = S.grid[a.y + dy] && S.grid[a.y + dy][a.x + dx];
      if (t && !t.obstacle) sprite(m, a.x + dx, a.y + dy, { scale: 0.92, alpha: 0.95 });
    });
  });

  // companions trail the hero
  const lead = hero();
  if (lead) {
    const followers = S.camp ? [] : Story.activeParty(story()).filter(c => c.id !== lead.id);
    followers.forEach((c, i) => {
      const p = S.trail[i];
      if (p) sprite(c, p.x, p.y, { scale: 0.95 });
    });
    const moving = Math.abs(S.x - d.x) + Math.abs(S.y - d.y) > 0.01;
    decals.ring(S.x, S.y, 'rgba(255,232,60,0.9)', 2);
    sprite(lead, d.x, d.y, { hop: moving ? Math.abs(Math.sin(now / 55)) * 4 * view.s : 0 });
  }

  drawScene(g, view, { map, decals, actors: things });
  syncTags(view, map);
}

function syncTags(view, map) {
  const layer = document.querySelector('.rpg-tags');
  if (!layer) return;
  if (layer.childElementCount !== S.actors.length) {
    layer.textContent = '';
    for (const a of S.actors) {
      const tag = div(`rpg-tag rpg-tag-${a.type}`, a.marker ? h('div', 'rpg-marker', a.marker) : null, h('div', 'rpg-name', a.name));
      tag.addEventListener('click', () => approach(a));
      layer.appendChild(tag);
    }
  }
  const near = nearest();
  S.actors.forEach((a, i) => {
    const el = layer.children[i];
    const c = tileCenter(view, map, a.x, a.y);
    el.style.left = c.x + 'px';
    el.style.top = (c.y - (a.char ? 44 : 30) * view.s) + 'px';
    el.classList.toggle('near', a === near);
  });
  const prompt = document.querySelector('.rpg-prompt');
  if (prompt) prompt.textContent = near ? `[E] ${near.verb} ${near.name}` : 'WASD / arrows or click to walk · G objective · W walkthrough';
}

function loop() {
  if (!motionOn() || !S || S.raf) return;
  const st = S;
  let prev = 0;
  const tick = (t) => {
    st.raf = null;
    if (S !== st || !document.getElementById('rpg-canvas')) return;
    const busy = Math.abs(st.x - st.drawn.x) + Math.abs(st.y - st.drawn.y) > 0.01 || st.cam?.busy;
    if (busy || (t - prev > 80 && !document.querySelector('.overlay'))) { prev = t; render(); }
    st.raf = requestAnimationFrame(tick);
  };
  st.raf = requestAnimationFrame(tick);
}

// ───────────────────────────── movement & interaction ─────────────────────────────
const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
function nearest() {
  return S.actors.filter(a => dist(a, S) <= 1).sort((a, b) => (b.marker ? 1 : 0) - (a.marker ? 1 : 0))[0] || null;
}
const open = (x, y) => !!(S.grid[y] && S.grid[y][x] && !S.grid[y][x].obstacle);
const paused = () => !!document.querySelector('.overlay');

function stopWalking() {
  if (S && S.timer) clearTimeout(S.timer);
  if (S) { S.timer = null; S.path = null; S.then = null; }
}

function stepTo(x, y) {
  S.trail.unshift({ x: S.x, y: S.y });
  S.trail.length = Math.min(S.trail.length, 3);
  S.x = x; S.y = y;
  S.rpg.pos = { zone: S.rpg.zone, x, y };
  Audio.footstepWalk(S.camp ? 'camp' : 'town');
  render();
  return !checkAggro();
}

/** Walking too close to a waiting enemy starts the encounter. */
function checkAggro() {
  const foe = S.actors.find(a => a.type === 'foes');
  if (!foe) return false;
  if (dist(foe, S) > 2) { calm = null; return false; }
  if (calm === foe.scene.id) return false;
  stopWalking();
  talkScene(foe);
  return true;
}

function keyStep(dx, dy) {
  if (!S || paused()) return;
  const now = performance.now();
  if (motionOn() && now - (S.steppedAt || 0) < STEP_MS - 10) return;
  stopWalking();
  if (!open(S.x + dx, S.y + dy)) return;
  S.steppedAt = now;
  stepTo(S.x + dx, S.y + dy);
}

function walkPath(path, then) {
  stopWalking();
  S.path = path.slice();
  S.then = then;
  const st = S;
  const next = () => {
    st.timer = null;
    if (S !== st || paused() || !st.path) return;
    const p = st.path.shift();
    if (p && !stepTo(p.x, p.y)) return;
    if (!st.path || !st.path.length) {
      const done = st.then;
      st.path = null; st.then = null;
      if (done) done();
      return;
    }
    if (motionOn()) st.timer = setTimeout(next, STEP_MS);
    else next();
  };
  if (!st.path.length) { st.path = null; st.then = null; if (then) then(); return; }
  next();
}

/** Walk up to something and use it. */
function approach(a) {
  if (!S || paused()) return;
  if (dist(a, S) <= 1) { stopWalking(); interact(a); return; }
  let best = null;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if ((!dx && !dy) || !open(a.x + dx, a.y + dy)) continue;
    const p = findWalkPath(S, a.x + dx, a.y + dy, 200);
    if (p && (!best || p.length < best.length)) best = p;
  }
  if (best) walkPath(best, () => interact(a));
}

function walkToObjective() {
  if (!S) return;
  const a = S.actors.find(x => x.type === 'story' || x.type === 'foes' || x.type === 'travel') || S.actors.find(x => x.type === 'leave');
  if (!a) return;
  if (a.type === 'foes') calm = null; // asked for: start it on arrival
  approach(a);
}

function onCanvasClick(e) {
  if (!S || !S.view || paused()) return;
  const rect = e.currentTarget.getBoundingClientRect();
  const at = pick(S.view, isoMap(S), e.clientX - rect.left, e.clientY - rect.top);
  if (!at) return;
  const a = S.actors.find(x => x.x === at.x && x.y === at.y);
  if (a) { approach(a); return; }
  if (!open(at.x, at.y)) return;
  const path = findWalkPath(S, at.x, at.y, 200);
  if (path) walkPath(path, null);
}

function interact(a) {
  Audio.play('ui/open', { vol: 0.5 });
  switch (a.type) {
    case 'story': case 'foes': talkScene(a); break;
    case 'memory': talk(sceneBeats(a.scene), { title: a.name, actor: a, end: (box, close) => box.appendChild(btn('Farewell', close, 'primary')) }); break;
    case 'travel': travelCard(a.to); break;
    case 'shop': shopMenu(a.name); break;
    case 'chest': openChestAt(a); break;
    case 'lore': lookAt(a); break;
    case 'bystander': talk([{ who: a.name, char: a.char, text: a.line }], { title: a.name, end: (box, close) => box.appendChild(btn('Goodbye', close, 'primary')) }); break;
    case 'skirmish': confirmSkirmish(a); break;
    case 'fire': campfire(); break;
    case 'companion': campTalk(a.char); break;
    case 'leave': leaveCamp(); break;
  }
}

function openChestAt(a) {
  const got = World.openChest(story(), S.rpg.zone, a.key, hero());
  if (!got) { ctx.toast('The chest is empty.'); return; }
  Audio.play('items/chest_open', { vol: 0.8 });
  flash.push(`💰 +${got.gold} gold`, `🎁 ${got.item}`);
  exploreStory();
}

function lookAt(a) {
  const applied = World.inspectLore(story(), a.key);
  flash.push(...rewardLines(applied));
  talk([{ who: null, text: a.text }], { title: 'You look closer', end: (box) => box.appendChild(btn('Continue ▶', () => exploreStory(), 'primary')) });
}

// ───────────────────────────── the dialogue box ─────────────────────────────
function sceneBeats(scene) {
  const beats = (scene.intro || []).map(text => ({ who: null, text }));
  for (const line of Story.storyDialogueBlocks(scene).flat()) {
    beats.push({ speaker: line.s, who: null, text: line.t });
  }
  return beats;
}

function speakerOf(beat) {
  if (beat.speaker === undefined) return { name: beat.who || '', char: beat.char || null, emoji: '📜', color: '#a89a7a' };
  if (beat.speaker === null) return { name: '', char: null, emoji: '📜', color: '#a89a7a' };
  const info = speakerInfo(beat.speaker);
  if (info.kind === 'player') { const c = hero(); return { name: c ? c.name : 'You', char: c, emoji: info.emoji, color: info.color }; }
  return { name: info.name, char: lookFor(WHO_BY_NAME.get(info.name)), emoji: info.emoji, color: info.color };
}

/**
 * Play lines one at a time, then hand the box to `end(box, close)` for
 * whatever comes next: choices, a fight, a farewell.
 */
function talk(beats, { title, end, actor, onClose } = {}) {
  stopWalking();
  document.querySelectorAll('.rpg-talk').forEach(o => o.remove());
  const overlay = div('overlay rpg-talk');
  const panel = div('overlay-panel rpg-talk-panel');
  const face = div('rpg-face');
  const nameEl = h('div', 'rpg-speaker');
  const textEl = h('div', 'rpg-line');
  const actions = div('rpg-actions');
  const close = () => { clearInterval(typing); overlay.remove(); if (onClose) onClose(); };
  const head = div('rpg-talk-head', h('div', 'rpg-talk-title', title || ''), btn('✕', close, 'subtle rpg-close'));
  panel.append(head, div('rpg-talk-body', face, div('rpg-talk-text', nameEl, textEl)), actions);
  overlay.appendChild(panel);

  let i = 0, typing = null, full = '', finished = false;
  const show = () => {
    const beat = beats[i];
    const sp = speakerOf(beat);
    face.textContent = '';
    face.appendChild(portrait(sp.char, sp.emoji, sp.color));
    nameEl.textContent = sp.name || 'Narrator';
    nameEl.style.color = sp.color || '';
    textEl.classList.toggle('narration', !sp.name);
    full = beat.text;
    clearInterval(typing); typing = null;
    if (motionOn()) {
      let n = 0;
      textEl.textContent = '';
      typing = setInterval(() => {
        n += 2;
        textEl.textContent = full.slice(0, n);
        if (n >= full.length) { clearInterval(typing); typing = null; }
      }, 18);
    } else textEl.textContent = full;
  };
  const finish = () => {
    if (finished) return;
    finished = true;
    clearInterval(typing); typing = null;
    if (full) textEl.textContent = full;
    actions.textContent = '';
    if (end) end(actions, close, { face, nameEl, textEl, panel });
    else actions.appendChild(btn('Close', close, 'primary'));
  };
  const advance = () => {
    if (finished) return;
    if (typing) { clearInterval(typing); typing = null; textEl.textContent = full; return; }
    if (i < beats.length - 1) { i++; show(); counter(); } else finish();
  };
  const nav = div('rpg-nav');
  const count = h('span', 'rpg-count');
  const counter = () => { count.textContent = `${i + 1}/${beats.length}`; };
  const next = btn('Next ▶', advance, 'primary rpg-next');
  const skip = btn('Skip ⏭', () => { i = beats.length - 1; show(); finish(); }, 'subtle rpg-skip');
  overlay.advance = advance;
  textEl.parentElement.addEventListener('click', advance);

  ctx.overlay(overlay);
  if (!beats.length) { finish(); return; }
  show(); counter();
  if (beats.length > 1) { nav.append(count, skip, next); actions.appendChild(nav); }
  else finish();
}

// ───────────────────────────── story beats ─────────────────────────────
/** The combat screen does not clear overlays itself, so close the talk box first. */
function fight(skirmish) {
  document.querySelectorAll('.rpg-talk').forEach(o => o.remove());
  ctx.battle(skirmish);
}

function talkScene(actor) {
  const scene = actor.scene;
  talk(sceneBeats(scene), {
    title: scene.title,
    actor,
    onClose: () => { calm = scene.id; },
    end: (box, close, ui) => {
      const s = story();
      const choices = Story.availableStoryChoices(s, scene);
      if (actor.type === 'foes') {
        const enc = scene.encounter;
        const counts = {};
        for (const id of enc.enemies || []) { const n = Story.storyEnemyName(id); counts[n] = (counts[n] || 0) + 1; }
        box.appendChild(div('rpg-foes', h('div', 'rpg-kicker', enc.boss ? '☠ BOSS BATTLE' : '⚔ BATTLE'),
          h('div', 'rpg-foe-names', Object.entries(counts).map(([n, c]) => (c > 1 ? `${n} ×${c}` : n)).join(' · ')),
          enc.intro ? h('p', 'rpg-foe-intro', enc.intro) : null));
        box.appendChild(div('rpg-row', btn('⚔ To Battle!', () => fight(), 'primary huge'), btn('Step back', close, 'subtle')));
      } else if (choices.length) {
        const list = div('rpg-choices');
        choices.forEach((ch, n) => {
          const b = btn('', () => choose(scene, ch, box, ui), 'rpg-choice');
          b.append(h('span', 'rpg-choice-num', n + 1), h('span', 'rpg-choice-text', ch.text));
          if (ch.skill && ch.dc) {
            const best = Story.bestForSkill(s, ch.skill);
            const odds = best ? clamp((21 - (ch.dc - best.mod)) * 5, 5, 95) : 0;
            b.appendChild(h('span', 'rpg-choice-tag', `🎲 ${ch.skill} DC ${ch.dc}${best ? ` · ${best.char.name} ${odds}%` : ''}`));
          }
          list.appendChild(b);
        });
        box.appendChild(list);
      } else {
        box.appendChild(btn('Continue ▶', () => {
          if (scene.next) enterScene(scene.next);
          exploreStory();
        }, 'primary huge'));
      }
    },
  });
}

/** After a decision: roll the die, tell what happened, and move the world on. */
function choose(scene, choice, box, ui) {
  const s = story();
  const res = Story.resolveStoryChoice(s, scene, choice, makeRng());
  const nextId = res.nextId;
  const entered = nextId && Story.getStoryScene(nextId) ? Story.enterStoryScene(s, nextId) : null;
  ui.panel.querySelector('.rpg-close').remove(); // no walking away from a decision made
  box.textContent = '';

  const reveal = () => {
    const c = res.check;
    ui.face.textContent = '';
    ui.face.appendChild(portrait(c && c.char, '📜'));
    ui.nameEl.textContent = c ? (c.success ? '✔ Success!' : '✖ Failure') : 'What happens';
    ui.nameEl.style.color = c ? (c.success ? '#7ee08a' : '#ff7a6a') : '#e8d8b0';
    ui.textEl.classList.add('narration');
    ui.textEl.textContent = res.text || choice.text;
    const lines = [...rewardLines(res.applied), ...rewardLines(entered && entered.enter)];
    if (lines.length) box.appendChild(div('rpg-rewards', ...lines.map(t => h('span', 'rpg-chip', t))));
    box.appendChild(btn('Continue ▶', () => {
      exploreStory();
      // a choice that leads to blows here and now springs the fight at once
      const foe = S.actors.find(a => a.type === 'foes');
      if (foe && World.zoneOfScene(scene.id) === S.rpg.zone) { calm = null; talkScene(foe); }
    }, 'primary huge'));
  };

  if (!res.check) { reveal(); return; }
  const c = res.check;
  const die = h('div', 'rpg-die', c.die);
  const math = h('div', 'rpg-math', `d20 ${c.die} ${c.mod >= 0 ? '+' : '−'} ${Math.abs(c.mod)} (${c.char ? c.char.name : 'No one'} · ${c.skill}) = ${c.total} vs DC ${c.dc}`);
  box.append(die, math);
  Audio.play('ui/click', { vol: 0.8 });
  const land = () => {
    die.textContent = c.die;
    die.classList.remove('rolling');
    die.classList.add(c.success ? 'good' : 'bad');
    math.style.visibility = 'visible';
    Audio.play(c.success ? 'items/gold' : 'ui/close', { vol: 0.7 });
    reveal();
  };
  if (!motionOn()) { land(); return; }
  die.classList.add('rolling');
  math.style.visibility = 'hidden';
  let n = 0;
  const spin = setInterval(() => {
    die.textContent = 1 + Math.floor(Math.random() * 20);
    if (++n >= 14 || !die.isConnected) { clearInterval(spin); if (die.isConnected) land(); }
  }, 65);
}

function confirmSkirmish(a) {
  const scene = World.skirmishScene(S.rpg.zone, a);
  talk([{ who: null, text: 'They have not seen you yet. Picking this fight is optional — there is experience and coin in it.' }], {
    title: scene.title,
    end: (box, close) => box.appendChild(div('rpg-row', btn('⚔ Attack', () => fight(scene), 'primary'), btn('Leave them', close, 'subtle'))),
  });
}

function travelCard(to) {
  const zone = World.zoneInfo(to);
  const act = Story.getStoryAct(zone.act);
  talk([{ who: null, text: `The road leads on to ${zone.name}.` }], {
    title: `${act.numeral} · ${act.title}`,
    end: (box, close) => box.appendChild(div('rpg-row', btn('Set out ▶', () => {
      S.rpg.zone = to;
      S.rpg.pos = null;
      calm = null;
      exploreStory();
    }, 'primary huge'), btn('Not yet', close, 'subtle'))),
  });
}

// ───────────────────────────── camp ─────────────────────────────
function goCamp() {
  const s = story();
  const rpg = World.rpgState(s);
  if (rpg.zone === World.CAMP_ID) return;
  rpg.back = { zone: rpg.zone, pos: rpg.pos };
  rpg.zone = World.CAMP_ID;
  rpg.pos = null;
  exploreStory();
}

function leaveCamp() {
  const rpg = World.rpgState(story());
  const back = rpg.back || {};
  rpg.zone = back.zone && ZONE_MAP[back.zone] ? back.zone : World.zoneOfScene(story().sceneId);
  rpg.pos = back.pos || null;
  exploreStory();
}

function campfire() {
  const s = story();
  talk([{ who: null, text: `The fire crackles in the quiet between chapters. Long rests taken: ${s.rests || 0}.` }], {
    title: 'Campfire',
    end: (box, close) => box.appendChild(div('rpg-row',
      btn('🔥 Long Rest — heal everyone', () => {
        Story.longRestStory(s);
        flash.push('🔥 The party is fully healed.');
        exploreStory();
      }, 'primary'),
      btn('🎭 Hear a tale', () => campTalk(null), ''),
      btn('Not now', close, 'subtle'))),
  });
}

function campTalk(char) {
  const s = story();
  const name = char && char.storyOrigin && COMPANION_DEFS[char.storyOrigin] ? COMPANION_DEFS[char.storyOrigin].name : null;
  const mine = name ? STORY_BANTER.filter(b => (b.lines || []).some(l => speakerInfo(l.s).name === name)) : STORY_BANTER;
  const tale = mine.length ? mine[Math.floor(Math.random() * mine.length)] : null;
  const beats = tale ? tale.lines.map(l => ({ speaker: l.s, text: l.t }))
    : [{ who: char ? char.name : null, char, text: char ? `${char.name} nods at the fire and lets the silence sit a while.` : 'A quiet night.' }];
  const benched = char && !s.active.includes(char.id);
  talk(beats, {
    title: char ? char.name : 'Around the fire',
    end: (box, close) => box.appendChild(div('rpg-row',
      char ? btn(benched ? '⚔ Join Active Party' : '⛺ Stay at Camp', () => {
        const res = Story.toggleStoryActive(s, char.id);
        ctx.toast(res.msg);
        close();
      }) : null,
      btn('Another tale', () => campTalk(char), 'subtle'),
      btn('Goodnight', close, 'primary'))),
  });
}

// ───────────────────────────── menus ─────────────────────────────
function menu(cls, title, build) {
  stopWalking();
  document.querySelectorAll('.rpg-menu').forEach(o => o.remove());
  const overlay = div(`overlay rpg-menu ${cls}`);
  const panel = div('overlay-panel rpg-menu-panel');
  const close = () => { overlay.remove(); };
  panel.appendChild(div('rpg-talk-head', h('h3', 'accent', title), btn('✕', close, 'subtle rpg-close')));
  build(panel, close);
  overlay.appendChild(panel);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  ctx.overlay(overlay);
}

/** Close a menu and redraw the HUD so HP, gold and gear are current. */
function refresh(again) {
  exploreStory();
  again();
}

function journalMenu() {
  const s = story();
  const scene = Story.currentStoryScene(s);
  const prog = Story.storyProgress(s);
  menu('rpg-journal', '📜 Journal', (panel) => {
    panel.appendChild(h('div', 'rpg-kicker', 'CURRENT QUEST'));
    panel.appendChild(h('div', 'rpg-quest-title', `${scene.title} — ${scene.location || ''}`));
    panel.appendChild(h('p', 'rpg-objective', objectiveText()));
    panel.appendChild(h('div', 'muted', `📖 ${prog.visited}/${prog.total} chapters · ⚔ ${prog.battles} battles won · 🔥 ${s.rests || 0} rests`));
    const list = div('rpg-scroll');
    for (const id of Story.STORY_SCENE_ORDER) {
      if (!s.visited[id] || id === scene.id) continue;
      const sc = Story.getStoryScene(id);
      list.appendChild(h('div', 'rpg-log', `✔ ${sc.chapter || ''} — ${sc.title}`));
    }
    for (const entry of s.journal) list.appendChild(h('div', 'rpg-log note', `• ${entry}`));
    panel.appendChild(list);
  });
}

function packMenu(charId) {
  const s = story();
  const c = s.roster.find(x => x.id === charId) || hero();
  menu('rpg-pack', `🎒 ${c.name}`, (panel) => {
    const tabs = div('rpg-tabs');
    for (const m of s.roster) tabs.appendChild(btn(m.name, () => packMenu(m.id), m === c ? 'primary' : 'subtle'));
    panel.appendChild(tabs);
    const next = XP_THRESHOLDS[c.level];
    const sheet = div('rpg-sheet', portrait(c), div('',
      h('div', 'rpg-quest-title', `Lv${c.level} ${c.race ? c.race.name : ''} ${c.cls ? c.cls.name : c.classId}`),
      h('div', '', `❤ ${c.hp}/${c.maxHp} · 🛡 AC ${computeAc(c)} · XP ${c.xp || 0}${next ? ' / ' + next : ''}`),
      h('div', 'muted', ABILITIES.map(a => `${a} ${c.abilities[a]} (${mod(c.abilities[a]) >= 0 ? '+' : ''}${mod(c.abilities[a])})`).join(' · ')),
    ));
    panel.appendChild(sheet);
    const gearName = (g) => (g ? g.replace(/_/g, ' ') : 'none');
    panel.appendChild(h('div', 'rpg-equipped', `⚔ Weapon: ${gearName(c.weapon && c.weapon.base)} · 🦺 Armor: ${gearName(c.armor)}`));
    const list = div('rpg-scroll');
    for (const it of c.gearBag || []) {
      list.appendChild(div('rpg-item', div('', h('div', 'rpg-item-name', it.name), h('div', 'muted', it.desc || it.kind)),
        it.kind === 'weapon' || it.kind === 'armor' ? btn('Equip', () => {
          const res = changeGearChar(c, `equip_${it.kind}`, { itemUid: it.uid });
          ctx.toast(res.msg);
          Story.persistStory(s);
          refresh(() => packMenu(c.id));
        }) : null));
    }
    for (const it of c.inventory || []) {
      const def = CONSUMABLES[it.id] || {};
      list.appendChild(div('rpg-item', div('', h('div', 'rpg-item-name', it.name), h('div', 'muted', def.desc || it.desc || '')),
        def.heal ? btn('Drink', () => {
          const res = World.drinkPotion(s, c, it.uid);
          ctx.toast(res.msg);
          refresh(() => packMenu(c.id));
        }) : h('span', 'badge', 'in battle')));
    }
    if (!list.childElementCount) list.appendChild(h('p', 'muted', 'Nothing in the pack. Look for chests, or find a merchant.'));
    panel.appendChild(list);
  });
}

function shopMenu(name, buyerId) {
  const s = story();
  const buyer = s.roster.find(x => x.id === buyerId) || hero();
  menu('rpg-shop', `💰 ${name} — you have ${s.gold || 0} gold`, (panel) => {
    panel.appendChild(h('div', 'muted', 'Buying for:'));
    const tabs = div('rpg-tabs');
    for (const m of s.roster) tabs.appendChild(btn(m.name, () => shopMenu(name, m.id), m === buyer ? 'primary' : 'subtle'));
    panel.appendChild(tabs);
    const list = div('rpg-scroll');
    for (const offer of World.shopStock(S.rpg.zone)) {
      const b = btn(`${offer.price} g`, () => {
        const res = World.buyItem(s, offer, buyer);
        ctx.toast(res.msg);
        if (res.ok) { Audio.play('items/gold', { vol: 0.7 }); refresh(() => shopMenu(name, buyer.id)); }
      });
      b.disabled = (s.gold || 0) < offer.price;
      list.appendChild(div('rpg-item', div('', h('div', 'rpg-item-name', offer.name), h('div', 'muted', offer.desc)), b));
    }
    panel.appendChild(list);
  });
}

function partyMenu() {
  const s = story();
  const active = Story.activeParty(s);
  menu('story-party-overlay', `👥 Party — ${active.length}/4 active · ${s.roster.length} in roster`, (panel, close) => {
    panel.appendChild(h('p', 'muted', 'Your hero always fights. Bring up to 3 companions (4 total); everyone else waits at camp.'));
    const grid = div('grid story-party-grid');
    for (const c of s.roster) {
      const isHero = c.id === s.heroId || c.hero;
      const isActive = isHero || s.active.includes(c.id);
      const card = div('card story-party-card' + (isActive ? ' active' : ''), portrait(c),
        h('div', 'card-title', `${isHero ? '👑 ' : ''}${c.name}`),
        h('div', 'card-sub', `Lv${c.level} ${c.cls ? c.cls.name : c.classId}${c.storyTitle ? ' · ' + c.storyTitle : ''}`),
        h('div', 'story-hp-text', `❤ ${c.hp}/${c.maxHp} HP · ${isActive ? '⚔ Active' : '⛺ At camp'}`));
      if (!isHero) card.appendChild(btn(isActive ? '⛺ Stay at Camp' : '⚔ Join Active Party', () => {
        const res = Story.toggleStoryActive(s, c.id);
        ctx.toast(res.msg);
        if (res.ok) refresh(partyMenu);
      }));
      grid.appendChild(card);
    }
    panel.append(grid, div('rpg-row', btn('Close', close, 'primary')));
  });
}

function worldMenu() {
  const s = story();
  const here = World.rpgState(s).zone;
  const goal = World.zoneOfScene(s.sceneId);
  menu('rpg-world', '🗺 The World', (panel) => {
    const list = div('rpg-scroll');
    let act = null;
    for (const z of ZONES) {
      if (z.act !== act) { act = z.act; const a = Story.getStoryAct(act); list.appendChild(h('div', 'rpg-kicker', `${a.numeral} · ${a.title}`)); }
      const seen = z.scenes.some(id => s.visited[id]);
      const mark = z.id === goal ? '❗' : z.id === here ? '📍' : seen ? '✔' : '·';
      list.appendChild(h('div', 'rpg-log' + (seen || z.id === goal ? '' : ' unseen'), `${mark} ${seen || z.id === goal ? z.name : '???'}`));
    }
    panel.appendChild(list);
  });
}

// ───────────────────────────── keyboard ─────────────────────────────
const KEYS = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };

function onKey(e) {
  if (!S || e.ctrlKey || e.metaKey || e.altKey || (e.target && e.target.tagName === 'INPUT')) return;
  if (!document.querySelector('.story-rpg') || document.querySelector('.console-overlay')) return;
  const k = e.key.toLowerCase();
  const box = document.querySelector('.rpg-talk');
  if (box) {
    if (k === ' ' || k === 'enter' || k === 'e') {
      e.preventDefault();
      if (box.querySelector('.rpg-next')) box.advance();
    } else if (/^[1-9]$/.test(k)) {
      const b = box.querySelectorAll('.rpg-choice')[Number(k) - 1];
      if (b) { e.preventDefault(); b.click(); }
    }
    return;
  }
  const openMenu = document.querySelector('.rpg-menu');
  if (openMenu) { if (k === 'escape') openMenu.remove(); return; }
  if (document.querySelector('.overlay')) return;
  const acts = {
    e: () => { const n = nearest(); if (n) { if (n.type === 'foes') calm = null; interact(n); } },
    g: walkToObjective, j: journalMenu, i: () => packMenu(), p: partyMenu, v: worldMenu,
    c: () => (S.camp ? leaveCamp() : goCamp()),
    '+': () => zoom(1.3), '=': () => zoom(1.3), '-': () => zoom(1 / 1.3), 0: () => { S.cam.reset(performance.now()); render(); },
  };
  acts.enter = acts.e;
  if (KEYS[k]) { e.preventDefault(); keyStep(...KEYS[k]); }
  else if (acts[k]) { e.preventDefault(); acts[k](); }
}

function zoom(f) {
  if (S.cam && S.cam.zoomBy(f, performance.now())) render();
}

function wireKeys() {
  if (wired === window) return;
  wired = window;
  window.addEventListener('keydown', onKey);
  // art that finishes loading must show even while a dialogue box pauses the loop
  // (deferred: the sprite cache is cleared just after listeners are told)
  onAssetsChanged(() => setTimeout(() => { if (document.getElementById('rpg-canvas')) render(); }, 0));
  window.addEventListener('resize', () => { if (document.getElementById('rpg-canvas')) render(); });
}

/** Called when a fight is lost or fled, so it does not restart on arrival. */
export function calmFoes(sceneId) { calm = sceneId; }
