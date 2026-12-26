// Story Mode overworld rules: zone maps, where things stand, loot, the shop,
// out-of-battle items and optional skirmishes. No DOM in here.

import { makeRng, hashString, uid } from '../rng.js';
import { ZONES, ZONE_MAP, SCENE_CAST, LORE, BYSTANDERS, ACT_LEVEL } from '../data/story_world.js';
import { STORY_SCENES } from '../data/story_campaign.js';
import { CONSUMABLES, WEAPONS, ARMORS } from '../data/items.js';
import { applyStoryEffect, persistStory, storyLevel } from './story.js';

export const MAP_W = 20, MAP_H = 14;
export const CAMP_ID = 'camp';

const SCENE_ZONE = {};
for (const z of ZONES) for (const id of z.scenes) SCENE_ZONE[id] = z.id;

export function zoneOfScene(sceneId) { return SCENE_ZONE[sceneId] || ZONES[0].id; }

export function rpgState(story) {
  const r = story.rpg || (story.rpg = {});
  r.opened = r.opened || {};
  r.done = r.done || {};
  if (!r.zone || (r.zone !== CAMP_ID && !ZONE_MAP[r.zone])) r.zone = zoneOfScene(story.sceneId);
  return r;
}

export function zoneInfo(zoneId) {
  if (zoneId === CAMP_ID) return { id: CAMP_ID, name: 'Your Camp', theme: 'forest', layout: 'arena', scenes: [], act: null };
  return ZONE_MAP[zoneId] || ZONES[0];
}

const PROPS = {
  forest: ['tree', 'tree', 'tree', 'bush', 'log', 'stump'],
  dungeon: ['pillar', 'rubble', 'sarcophagus', 'brazier', 'rubble'],
  ruins: ['pillar', 'rubble', 'statue', 'vine', 'bush'],
  fey: ['tree', 'mushroom', 'mushroom', 'bush', 'stone_circle'],
  mountain_pass: ['rock', 'boulder', 'rock', 'gravel'],
  town: ['house', 'house', 'cart', 'barrel', 'fountain'],
  tavern: ['table', 'table', 'barrel', 'chair', 'hearth'],
  avernus: ['pillar', 'rubble', 'brazier', 'chain', 'rock'],
};

/**
 * The same zone always builds the same map. A trail runs from the entrance to
 * the far exit; every point of interest hangs off it by a cleared spur, so
 * nothing can ever be walled in.
 */
export function buildZone(zoneId) {
  const zone = zoneInfo(zoneId);
  const rng = makeRng(hashString('zone:' + zone.id));
  const w = MAP_W, h = MAP_H;
  const cells = [];
  for (let y = 0; y < h; y++) {
    cells.push([]);
    for (let x = 0; x < w; x++) {
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      cells[y].push({ obstacle: edge ? 'wall' : null, hazard: null });
    }
  }
  const clear = new Set();
  const open = (x, y) => {
    if (x < 1 || y < 1 || x > w - 2 || y > h - 2) return;
    clear.add(y * w + x);
    cells[y][x].obstacle = null; cells[y][x].hazard = null;
  };
  const trail = [];
  const carve = (a, b, keep) => {
    let { x, y } = a;
    const step = () => { open(x, y); if (keep) keep.push({ x, y }); };
    step();
    while (x !== b.x) { x += Math.sign(b.x - x); step(); }
    while (y !== b.y) { y += Math.sign(b.y - y); step(); }
  };

  // scenery first, then the trail is cut through it
  const props = PROPS[zone.theme] || PROPS.dungeon;
  const count = { road: 44, cave: 56, town: 30, hall: 12, arena: 14 }[zone.layout] || 30;
  for (let i = 0; i < count; i++) {
    const x = rng.int(1, w - 2), y = rng.int(1, h - 2);
    cells[y][x].obstacle = rng.pick(props);
  }
  if (zone.layout === 'hall') {
    for (let x = 3; x < w - 3; x += 4) for (let y = 3; y < h - 2; y += 4) cells[y][x].obstacle = 'pillar';
  }
  if (zone.water) {
    for (let i = 0; i < 3; i++) {
      const px = rng.int(2, w - 6), py = rng.int(2, h - 5);
      for (let y = py; y < py + 3; y++) for (let x = px; x < px + 4; x++) { cells[y][x].obstacle = null; cells[y][x].hazard = 'water'; }
    }
  }

  const entry = { x: 2, y: h - 3 };
  const exit = { x: w - 3, y: 2 };
  const turns = [entry,
    { x: rng.int(5, 7), y: rng.int(5, 8) },
    { x: rng.int(11, 14), y: rng.int(6, 9) },
    exit];
  for (let i = 0; i + 1 < turns.length; i++) carve(turns[i], turns[i + 1], trail);

  // Spots: off the trail by two tiles, spread from entrance to exit.
  const taken = [entry, exit];
  const far = (p, d) => taken.every(q => Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) >= d);
  const spotNear = (at) => {
    const anchor = trail[Math.min(trail.length - 1, Math.max(0, at))];
    const tries = [[0, -2], [0, 2], [2, 0], [-2, 0], [2, -2], [-2, 2], [0, -3], [0, 3], [3, 0], [-3, 0], [2, 2], [-2, -2]];
    for (const gap of [3, 2]) {
      for (const [dx, dy] of rng.shuffle(tries)) {
        const p = { x: anchor.x + dx, y: anchor.y + dy };
        if (p.x < 2 || p.y < 2 || p.x > w - 3 || p.y > h - 3 || !far(p, gap)) continue;
        if (trail.some(t => t.x === p.x && t.y === p.y)) continue;
        return { p, anchor };
      }
    }
    return null;
  };
  const place = (frac) => {
    let found = null;
    for (let k = 0; k < trail.length && !found; k++) {
      const base = Math.round(frac * (trail.length - 1));
      found = spotNear(base + (k % 2 ? -1 : 1) * Math.ceil(k / 2));
    }
    const p = found ? found.p : { x: 3 + taken.length % 12, y: 3 };
    if (found) carve(found.anchor, p, null);
    for (let y = p.y - 1; y <= p.y + 1; y++) for (let x = p.x - 1; x <= p.x + 1; x++) open(x, y);
    taken.push(p);
    return p;
  };

  // Scenes that share a location share a spot.
  const places = [...new Set(zone.scenes.map(id => (STORY_SCENES[id] || {}).location || id))];
  const byPlace = {};
  places.forEach((name, i) => { byPlace[name] = place((i + 1) / (places.length + 1)); });
  const sceneSpots = {};
  for (const id of zone.scenes) sceneSpots[id] = byPlace[(STORY_SCENES[id] || {}).location || id];

  const extras = [];
  const add = (type, extra, frac) => extras.push({ type, key: `${zone.id}:${type}:${extras.length}`, ...place(frac), ...extra });
  if (zone.id !== CAMP_ID) {
    if (zone.shop) add('shop', { name: zone.shop }, 0.12);
    add('chest', {}, rng.rand());
    add('chest', {}, rng.rand());
    const lore = LORE[zone.act] || LORE.act1;
    add('lore', { text: lore[hashString(zone.id) % lore.length] }, rng.rand());
    for (const [name, race, cls, line] of BYSTANDERS[zone.id] || []) add('bystander', { name, race, cls, line }, rng.rand());
    if (zone.foes) add('skirmish', { enemies: zone.foes }, 0.5 + rng.rand() * 0.4);
  }

  return { id: zone.id, zone, w, h, cells, entry, exit, sceneSpots, extras, trail };
}

export function buildCamp() {
  const map = buildZone(CAMP_ID);
  for (let y = 1; y < map.h - 1; y++) for (let x = 1; x < map.w - 1; x++) {
    const inside = x >= 4 && x <= 15 && y >= 3 && y <= 11;
    const trail = map.trail.some(t => t.x === x && t.y === y);
    map.cells[y][x] = { obstacle: inside || trail ? null : ((x * 7 + y * 11) % 5 < 2 ? 'tree' : null), hazard: null };
  }
  map.entry = { x: 10, y: 10 };
  map.fire = { x: 10, y: 7 };
  map.merchant = { x: 14, y: 4 };
  map.memberSpots = [[8, 7], [12, 7], [10, 5], [8, 5], [12, 5], [7, 9], [13, 9], [6, 6], [14, 7], [6, 4]].map(([x, y]) => ({ x, y }));
  return map;
}

export function castFor(sceneId) {
  return SCENE_CAST[sceneId] || null;
}

// ───────────────────────────── LOOT / SHOP ─────────────────────────────
function makeConsumable(id) {
  const d = CONSUMABLES[id];
  return { uid: uid(), id, name: d.name, kind: d.kind, desc: d.desc, persistent: false };
}

export function addConsumable(char, id) {
  if (!CONSUMABLES[id]) return false;
  (char.inventory || (char.inventory = [])).push(makeConsumable(id));
  return true;
}

const tier = (zoneId) => ACT_LEVEL[zoneInfo(zoneId).act] || 1;

/** Open a chest once. Returns what was inside, or null if already looted. */
export function openChest(story, zoneId, key, hero) {
  const r = rpgState(story);
  if (r.opened[key]) return null;
  r.opened[key] = true;
  const t = tier(zoneId);
  const rng = makeRng(hashString(key + ':' + story.createdAt));
  const gold = rng.int(10, 25) * t;
  const pool = t >= 4 ? ['greater_healing', 'superior_healing', 'scroll_fireball', 'potion_speed']
    : t >= 3 ? ['greater_healing', 'healing_potion', 'holy_water', 'scroll_revivify']
      : ['healing_potion', 'healing_potion', 'alchemists_fire', 'acid_vial', 'smoke_bomb'];
  const item = rng.pick(pool);
  story.gold = (story.gold || 0) + gold;
  addConsumable(hero, item);
  persistStory(story);
  return { gold, item: CONSUMABLES[item].name };
}

export function inspectLore(story, key) {
  const r = rpgState(story);
  if (r.done[key]) return null;
  r.done[key] = true;
  const applied = applyStoryEffect(story, { xp: 10 });
  persistStory(story);
  return applied;
}

const STOCK = [
  [1, ['healing_potion', 'alchemists_fire', 'acid_vial', 'holy_water', 'smoke_bomb'], ['dagger', 'mace', 'shortbow', 'longsword', 'greataxe'], ['leather', 'studded_leather', 'chain_shirt']],
  [3, ['greater_healing', 'antitoxin', 'scroll_revivify'], ['greatsword', 'longbow', 'maul', 'rapier'], ['scale_mail', 'breastplate', 'chain_mail']],
  [4, ['superior_healing', 'scroll_fireball', 'scroll_lightning', 'potion_speed'], [], ['half_plate', 'splint', 'plate']],
];

export function shopStock(zoneId) {
  const t = zoneId === CAMP_ID ? 1 : tier(zoneId);
  const out = [];
  for (const [min, items, weapons, armors] of STOCK) {
    if (t < min) continue;
    for (const id of items) if (CONSUMABLES[id]) out.push({ kind: 'item', id, name: CONSUMABLES[id].name, desc: CONSUMABLES[id].desc, price: CONSUMABLES[id].value });
    for (const id of weapons) if (WEAPONS[id]) out.push({ kind: 'weapon', id, name: WEAPONS[id].name, desc: `${WEAPONS[id].dmg} ${WEAPONS[id].dmgType} · ${WEAPONS[id].type}`, price: Math.max(5, WEAPONS[id].value) });
    for (const id of armors) if (ARMORS[id]) out.push({ kind: 'armor', id, name: ARMORS[id].name, desc: armorText(ARMORS[id]), price: Math.max(5, ARMORS[id].value) });
  }
  return out;
}

function armorText(a) {
  const base = a.ac ?? a.baseAc ?? a.base;
  return `${a.type || 'armor'}${base ? ` · AC ${base}` : ''}`;
}

export function buyItem(story, offer, char) {
  if (!offer || !char) return { ok: false, msg: 'Choose who is buying.' };
  if ((story.gold || 0) < offer.price) return { ok: false, msg: 'Not enough gold.' };
  story.gold -= offer.price;
  if (offer.kind === 'item') addConsumable(char, offer.id);
  else (char.gearBag || (char.gearBag = [])).push({ uid: uid(), id: offer.id, kind: offer.kind, persistent: false, name: offer.name, desc: offer.desc, enchant: null });
  persistStory(story);
  return { ok: true, msg: `${char.name} bought ${offer.name}.` };
}

/** Drink a healing potion outside battle. */
export function drinkPotion(story, char, itemUid, rng = makeRng()) {
  const i = (char.inventory || []).findIndex(x => x.uid === itemUid);
  if (i < 0) return { ok: false, msg: 'Not in the pack.' };
  const def = CONSUMABLES[char.inventory[i].id];
  if (!def || !def.heal) return { ok: false, msg: 'That is best saved for a fight.' };
  if (char.hp >= char.maxHp) return { ok: false, msg: `${char.name} is already at full health.` };
  const m = /(\d+)d(\d+)(?:\+(\d+))?/.exec(def.heal);
  let total = Number(m[3] || 0);
  for (let n = 0; n < Number(m[1]); n++) total += rng.int(1, Number(m[2]));
  const healed = Math.min(total, char.maxHp - char.hp);
  char.hp += healed;
  char.inventory.splice(i, 1);
  persistStory(story);
  return { ok: true, msg: `${char.name} recovers ${healed} HP.` };
}

// ───────────────────────────── SKIRMISHES ─────────────────────────────
export function skirmishScene(zoneId, extra) {
  const zone = zoneInfo(zoneId);
  const t = tier(zoneId);
  return {
    id: 'skirmish:' + extra.key,
    title: `Skirmish — ${zone.name}`,
    chapter: zone.name,
    location: zone.name,
    theme: zone.theme,
    skirmishKey: extra.key,
    encounter: {
      enemies: extra.enemies, theme: zone.theme, intro: 'Something that was waiting for an easy meal picks you.',
      onWin: { text: 'The way is a little safer. You strip what is worth taking.', gold: 20 * t, xp: 30 + 20 * t },
    },
  };
}

export function resolveSkirmish(story, scene) {
  const outcome = scene.encounter.onWin;
  const applied = applyStoryEffect(story, outcome);
  rpgState(story).done[scene.skirmishKey] = true;
  persistStory(story);
  return { outcome, applied, nextId: null, text: outcome.text };
}

export { storyLevel };
