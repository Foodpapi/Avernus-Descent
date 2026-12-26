// Story Mode engine: the Baldur's Gate campaign state machine, party roster, skill
// checks, rewards, level-ups, rest and save/load. Kept separate from the
// Descent run/meta save so both modes can coexist in the same browser.

import { makeRng, deepClone } from '../rng.js';
import {
  createCharacter, levelUpCharacter, recomputeDerived, computeMaxHp, initResources,
  longRestParty, classLevel, skillMod, clearPendingChoices, asiAtLevel, highestSpellLevel,
  XP_THRESHOLDS, ABILITIES, mod,
} from '../5e/rules.js';
import { CLASS_MAP } from '../data/classes.js';
import { SPELLS } from '../data/spells.js';
import { RACE_MAP } from '../data/races.js';
import { LOCATION_MAP } from '../data/locations.js';
import { STORY_BESTIARY } from '../data/story_bestiary.js';
import { MONSTERS } from '../data/monsters.js';
import { COMPANION_DEFS, COMPANION_IDS, ORIGINS, ORIGIN_IDS } from '../data/story_chars.js';
import {
  STORY_START, STORY_SCENES, STORY_ACTS, STORY_ACT_MAP, STORY_SCENE_ORDER,
  getStoryScene, getStoryAct, getStoryDialogue, choicesForScene, getStoryEpilogue,
} from '../data/story_campaign.js';

export const STORY_SAVE_KEY = 'avernus_story_save_v1';
export const STORY_XP_SCALE = 1.5;

// In-memory fallback when localStorage is unavailable (sandboxed iframes/tests).
const memStore = new Map();
function storage() {
  try {
    const k = '__ad_story_test__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return localStorage;
  } catch (e) {
    return {
      getItem: k => (memStore.has(k) ? memStore.get(k) : null),
      setItem: (k, v) => memStore.set(k, String(v)),
      removeItem: k => memStore.delete(k),
    };
  }
}

export function defaultStoryState() {
  return {
    version: 1,
    heroId: null,
    origin: null,
    roster: [],
    active: [],
    sceneId: STORY_START,
    flags: {},
    visited: {},
    entered: {},
    battlesWon: {},
    gold: 0,
    rests: 0,
    journal: [],
    finished: false,
    ending: null,
    createdAt: Date.now(),
  };
}

// ───────────────────────────── SAVE / LOAD ─────────────────────────────
export function normalizeStoryState(raw) {
  const base = defaultStoryState();
  const s = { ...base, ...(raw || {}) };
  s.flags = s.flags || {};
  s.visited = s.visited || {};
  s.entered = s.entered || {};
  s.battlesWon = s.battlesWon || {};
  s.roster = Array.isArray(s.roster) ? s.roster : [];
  s.active = Array.isArray(s.active) ? s.active : [];
  s.journal = Array.isArray(s.journal) ? s.journal : [];
  for (const c of s.roster) normalizeStoryChar(c);
  if (!s.heroId) {
    const h = s.roster.find(c => c.hero) || s.roster[0];
    if (h) s.heroId = h.id;
  }
  if (s.heroId && !s.active.includes(s.heroId)) s.active.unshift(s.heroId);
  // Keep at most 4 active and only real roster ids.
  const validIds = new Set(s.roster.map(c => c.id));
  s.active = [...new Set(s.active)].filter(id => validIds.has(id)).slice(0, 4);
  if (s.heroId && !s.active.includes(s.heroId)) {
    s.active = [s.heroId, ...s.active].slice(0, 4);
  }
  // Older saves may predate the branch fields.
  if (!STORY_SCENES[s.sceneId]) s.sceneId = STORY_START;
  return s;
}

function normalizeStoryChar(c) {
  if (!c || typeof c !== 'object') return c;
  const cls = CLASS_MAP[c.classId];
  if (cls) c.cls = cls;
  const baseRace = RACE_MAP[c.raceId];
  if (baseRace) {
    const race = { ...baseRace };
    if (c.raceName) race.name = c.raceName;
    if (c.storyDarkvision) race.darkvision = true;
    if (c.storySuperiorDarkvision) race.superiorDarkvision = true;
    c.race = race;
  }
  c.hero = !!c.hero;
  c.dead = false;
  return c;
}

export function loadStory() {
  try {
    const raw = storage().getItem(STORY_SAVE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.version === 1 && Array.isArray(s.roster) && s.roster.length) {
        return normalizeStoryState(s);
      }
    }
  } catch (e) { /* corrupt save falls through to null */ }
  return null;
}

export function persistStory(story) {
  if (!story) return;
  try {
    storage().setItem(STORY_SAVE_KEY, JSON.stringify(story));
  } catch (e) { /* ignore quota/sandbox errors */ }
}

export function clearStorySave() {
  try { storage().removeItem(STORY_SAVE_KEY); } catch (e) { /* ignore */ }
}

// ───────────────────────────── CHARACTERS ─────────────────────────────
export function createStoryChar(def, { level = 1, hero = false, rng } = {}) {
  const r = rng || makeRng();
  const race = RACE_MAP[def.raceId];
  const char = createCharacter({
    raceId: def.raceId,
    classId: def.classId,
    name: def.name,
    subclassId: def.subclassId,
    scoreAssign: { ...def.scoreAssign },
    level,
    hero,
    rng: r,
    racialChoices: race && race.variantHuman ? { asi: ['DEX', 'CON'], skill: 'Perception', featId: 'tough' } : null,
  });
  if (def.raceName && race && race.name !== def.raceName) {
    char.race = { ...char.race, name: def.raceName };
    char.raceName = def.raceName;
  }
  if (def.darkvision) {
    char.race = { ...(char.race || race), darkvision: true };
    char.storyDarkvision = true;
  }
  if (def.id) char.storyOrigin = def.id;
  char.storyTitle = def.title || '';
  if (hero) {
    char.hero = true;
    char.personality = 'The Hero';
  }
  char.dead = false;
  return char;
}

export function storySocialChar(id) {
  const def = COMPANION_DEFS[id] || null;
  return def;
}

export function getStoryHero(story) {
  if (!story) return null;
  return story.roster.find(c => c.id === story.heroId) || story.roster.find(c => c.hero) || story.roster[0] || null;
}

export function storyLevel(story) {
  if (!story || !story.roster || !story.roster.length) return 1;
  return story.roster.reduce((mx, c) => Math.max(mx, c.level || 1), 1);
}

export function activeParty(story) {
  if (!story || !story.roster) return [];
  const hero = getStoryHero(story);
  const ids = [];
  if (story.heroId) ids.push(story.heroId);
  else if (hero) ids.push(hero.id);
  for (const id of story.active || []) if (!ids.includes(id)) ids.push(id);
  const out = [];
  for (const id of ids) {
    const c = story.roster.find(x => x.id === id);
    if (c && !c.dead && !out.includes(c)) out.push(c);
    if (out.length >= 4) break;
  }
  if (!out.length && hero && !hero.dead) out.push(hero);
  return out;
}

export function allStoryParty(story) {
  return (story && story.roster ? story.roster : []).filter(c => !c.dead);
}

export function toggleStoryActive(story, charId) {
  if (!story) return { ok: false, msg: 'No story in progress.' };
  const c = story.roster.find(x => x.id === charId);
  if (!c) return { ok: false, msg: 'Unavailable.' };
  if (c.id === story.heroId || c.hero) return { ok: false, msg: 'Your hero must fight.' };
  const on = !story.active.includes(charId);
  if (on) {
    if (activeParty(story).length >= 4) return { ok: false, msg: 'The party is full (4).' };
    story.active.push(charId);
  } else {
    story.active = story.active.filter(id => id !== charId);
    if (story.heroId && !story.active.includes(story.heroId)) story.active.unshift(story.heroId);
  }
  persistStory(story);
  return { ok: true, on, msg: on ? `${c.name} joins the active party.` : `${c.name} stays at camp.` };
}

export function recruitCompanion(story, id, opts = {}) {
  if (!story || !COMPANION_DEFS[id]) return { ok: false };
  // An origin hero already *is* that companion (e.g. playing Shadowheart's
  // origin) — never add a duplicate sheet when the story later "recruits" them.
  const existing = story.roster.find(c => c.storyOrigin === id);
  if (existing) {
    story.flags[`recruited_${id}`] = true;
    return { ok: false, already: true, heroSelf: !!existing.hero, char: existing.hero ? null : existing };
  }
  const def = COMPANION_DEFS[id];
  const level = opts.level || storyLevel(story);
  const char = createStoryChar(def, { level, hero: false });
  story.roster.push(char);
  if (activeParty(story).length < 4 && !story.active.includes(char.id)) story.active.push(char.id);
  story.flags[`recruited_${id}`] = true;
  story.journal.push(`${char.name} joined the party.`);
  return { ok: true, char };
}

// ───────────────────────────── START / NEW GAME ─────────────────────────────
export function startStoryWithHero(G, hero, origin = 'custom') {
  const story = defaultStoryState();
  if (!hero) return null;
  hero.hero = true;
  if (!hero.id) hero.id = `story_${Date.now()}`;
  hero.storyOrigin = origin;
  hero.dead = false;
  hero.hp = Math.max(1, hero.hp || 1);
  story.heroId = hero.id;
  story.origin = origin;
  story.roster = [hero];
  story.active = [hero.id];
  story.flags[`origin_${origin}`] = true;
  story.journal.push(`${hero.name} woke in Avernus with a mind flayer tadpole behind their eye.`);
  enterStoryScene(story, STORY_START, { applyEnter: true });
  if (G) G.story = story;
  persistStory(story);
  return story;
}

export function startStory(G, originId, rng) {
  const id = originId || 'shadowheart';
  const def = COMPANION_DEFS[id] || COMPANION_DEFS.shadowheart;
  const hero = createStoryChar(def, { level: 1, hero: true, rng: rng || makeRng() });
  return startStoryWithHero(G, hero, def.id);
}

// ───────────────────────────── LEVELING / XP ─────────────────────────────
function autoAsiAbility(c) {
  const primary = c.cls && c.cls.spellAbility;
  if (primary && ABILITIES.includes(primary)) return primary;
  if (['rogue', 'monk', 'ranger', 'bard'].includes(c.classId)) return 'DEX';
  return 'STR';
}

function pickAutoSpell(c) {
  if (!c.cls || !c.cls.spellAbility) return null;
  const maxLvl = highestSpellLevel(c);
  if (maxLvl < 1) return null;
  const sp = SPELLS.find(s => s.level >= 1 && s.level <= maxLvl &&
    Array.isArray(s.classes) && s.classes.includes(c.classId) &&
    !c.spellsKnown.includes(s.id));
  return sp ? sp.id : null;
}

function autoLevelUpChar(c, rng) {
  const choices = {};
  if (c.cls && c.cls.spellAbility) {
    const sp = pickAutoSpell(c);
    if (sp) choices.spell = sp;
  }
  if (asiAtLevel(c, c.level + 1, { primaryOnly: true })) {
    choices.asi = [autoAsiAbility(c)];
  }
  const gained = levelUpCharacter(c, rng, choices);
  if (classLevel(c) >= 3 && (!c.subclassId || !c.cls.subclasses[c.subclassId])) {
    const subId = Object.keys(c.cls.subclasses)[0];
    if (subId) {
      c.subclassId = subId;
      const sub = c.cls.subclasses[subId];
      if (sub && sub.name && !c.features.includes(sub.name)) c.features.push(sub.name);
    }
  }
  if (c.subclassId && c.cls.subclasses[c.subclassId] && c.cls.id === 'druid') {
    // nothing extra: wild shape forms are derived
  }
  initResources(c, { preserve: true });
  c.pendingAsi = false;
  c.pendingSpellChoice = false;
  c.pendingSubclass = false;
  c.pendingLevelUp = false;
  clearPendingChoices(c);
  recomputeDerived(c);
  const oldMax = c.maxHp;
  c.maxHp = computeMaxHp(c);
  if (c.maxHp > oldMax && !c.hp) c.hp = c.maxHp;
  return gained;
}

export function grantStoryXp(story, amount) {
  const leveled = [];
  if (!story || !amount || amount <= 0) return leveled;
  const rng = makeRng();
  for (const c of story.roster) {
    if (c.dead) continue;
    c.xp = (c.xp || 0) + amount;
    let guard = 0;
    while (c.level < 20 && c.xp >= (XP_THRESHOLDS[c.level] ?? Infinity) && guard++ < 20) {
      const before = c.level;
      autoLevelUpChar(c, rng);
      if (c.level > before) {
        const entry = { char: c, level: c.level };
        leveled.push(entry);
        story.journal.push(`${c.name} reached level ${c.level}.`);
      }
    }
  }
  return leveled;
}

// ───────────────────────────── EFFECTS / CHECKS ─────────────────────────────
export function applyStoryEffect(story, effect) {
  const applied = { flags: [], recruit: null, gold: 0, xp: 0, leveled: [], text: '' };
  if (!story || !effect) return applied;
  applied.text = effect.text || '';
  for (const f of effect.flags || []) {
    if (!f) continue;
    story.flags[f] = true;
    applied.flags.push(f);
  }
  if (effect.recruit) {
    const res = recruitCompanion(story, effect.recruit);
    if (res.char) applied.recruit = res.char;
  }
  if (typeof effect.gold === 'number' && effect.gold !== 0) {
    const before = story.gold || 0;
    story.gold = Math.max(0, before + effect.gold);
    applied.gold = story.gold - before;
  }
  if (typeof effect.xp === 'number' && effect.xp > 0) {
    applied.xp = Math.round(effect.xp * STORY_XP_SCALE);
    applied.leveled = grantStoryXp(story, applied.xp);
  }
  return applied;
}

export function bestForSkill(story, skill) {
  const party = activeParty(story);
  const pool = party.length ? party : allStoryParty(story);
  let best = null;
  for (const c of pool) {
    if (c.dead) continue;
    const m = skillMod(c, skill);
    if (!best || m > best.mod) best = { char: c, mod: m };
  }
  return best;
}

export function rollStorySkillCheck(story, skill, dc, rng) {
  const r = rng || makeRng();
  const best = bestForSkill(story, skill);
  const die = r.int(1, 20);
  const m = best ? best.mod : 0;
  const total = die + m;
  const success = die === 20 || (die !== 1 && total >= dc);
  return { skill, dc, die, mod: m, total, success, char: best ? best.char : null };
}

export function resolveStoryChoice(story, scene, choice, rng) {
  const r = rng || makeRng();
  let check = null;
  let outcome;
  if (choice.skill && choice.dc) {
    check = rollStorySkillCheck(story, choice.skill, choice.dc, r);
    outcome = check.success ? (choice.success || {}) : (choice.fail || choice.success || {});
  } else {
    outcome = choice.success || {};
  }
  const applied = applyStoryEffect(story, outcome);
  const nextId = outcome.next || scene.next || null;
  story.lastChoice = { sceneId: scene.id, choice: choice.text || '', check };
  persistStory(story);
  return { check, outcome, applied, nextId, text: outcome.text || '', label: choice.text || '' };
}

// ───────────────────────────── SCENE FLOW ─────────────────────────────
function applyOnEnterOnce(story, scene) {
  if (!scene.onEnter) return null;
  story.entered = story.entered || {};
  if (story.entered[scene.id]) return null;
  story.entered[scene.id] = true;
  return applyStoryEffect(story, scene.onEnter);
}

export function enterStoryScene(story, sceneId, opts = {}) {
  if (!story) return null;
  let id = sceneId || STORY_START;
  let guard = 0;
  let enter = null;
  while (guard++ < 25) {
    const scene = STORY_SCENES[id];
    if (!scene) return null;
    if (scene.branch && scene.branch.length && !opts.ignoreBranch) {
      const match = scene.branch.find(br => requirementMetFlag(story.flags, br.flag || br.requires)) ||
        scene.branch.find(br => !br.flag && !br.requires);
      if (match && match.next && match.next !== id) { id = match.next; continue; }
    }
    story.sceneId = id;
    story.visited[id] = (story.visited[id] || 0) + 1;
    enter = applyOnEnterOnce(story, scene);
    if (scene.ending) {
      story.finished = true;
      if (!story.ending) story.ending = id;
    }
    persistStory(story);
    return { scene, enter };
  }
  const scene = STORY_SCENES[story.sceneId] || STORY_SCENES[STORY_START];
  return scene ? { scene, enter: null } : null;
}

function requirementMetFlag(flags, req) {
  if (!req) return true;
  if (Array.isArray(req)) return req.every(r => requirementMetFlag(flags, r));
  const s = String(req);
  if (s.startsWith('!')) return !flags || !flags[s.slice(1)];
  return !!(flags && flags[s]);
}

export function currentStoryScene(story) {
  return story ? STORY_SCENES[story.sceneId] || null : null;
}

export function availableStoryChoices(story, scene) {
  const sc = scene || currentStoryScene(story);
  if (!sc) return [];
  return choicesForScene(sc, story ? story.flags : {});
}

export function sceneHasUnwonBattle(story, scene) {
  if (!scene || !scene.encounter) return false;
  return !(story && story.battlesWon && story.battlesWon[scene.id]);
}

export function advanceStory(story) {
  const scene = currentStoryScene(story);
  if (!scene) return null;
  // battle scenes must be won before the story can move on
  if (scene.encounter && sceneHasUnwonBattle(story, scene)) return null;
  const nextId = scene.next || null;
  if (!nextId) {
    if (scene.ending) story.finished = true;
    persistStory(story);
    return null;
  }
  return enterStoryScene(story, nextId);
}

export function resolveStoryBattleVictory(story, scene) {
  const s = scene || currentStoryScene(story);
  const outcome = (s && s.encounter && s.encounter.onWin) ? s.encounter.onWin : {};
  const applied = applyStoryEffect(story, outcome);
  story.battlesWon = story.battlesWon || {};
  story.battlesWon[s.id] = true;
  story.flags[`battle_won_${s.id}`] = true;
  let nextId = null;
  if (!(s.choices && s.choices.length)) {
    nextId = outcome.next || s.next || null;
  }
  persistStory(story);
  return { outcome, applied, nextId, text: outcome.text || '' };
}

// ───────────────────────────── BATTLE SPEC ─────────────────────────────
export function buildStoryBattleSpec(story, scene) {
  const s = scene || currentStoryScene(story);
  const enc = (s && s.encounter) || {};
  const theme = enc.theme || s.theme || 'dungeon';
  const loc = LOCATION_MAP[theme] || LOCATION_MAP.dungeon;
  const floor = enc.floor || Math.max(1, Math.min(13, storyLevel(story) || 1));
  const party = activeParty(story).map(c => {
    c.dead = false;
    if (!c.hp || c.hp <= 0) c.hp = 1;
    return c;
  });
  const enemyIds = (enc.enemies || []).filter(id => STORY_BESTIARY[id] || MONSTERS[id]);
  return {
    sceneId: s.id,
    scene: s,
    theme, loc, floor,
    enemies: enemyIds,
    boss: !!enc.boss,
    intro: enc.intro || '',
    initiativeBonus: 0,
    party,
  };
}

// Sync party HP back from a finished story combat: survivors keep their HP,
// fallen allies are revived at 1 HP so story mode never permadies.
export function syncPartyAfterStoryCombat(story, combat) {
  if (!story || !combat) return;
  for (const u of combat.units) {
    if (u.team !== 'player') continue;
    const c = story.roster.find(x => x.id === u.id);
    if (!c) continue;
    const dead = u.dead || u.hp <= 0;
    c.hp = dead ? 1 : Math.max(1, Math.min(c.maxHp, Math.ceil(u.hp)));
    c.tempHp = 0;
    c.dead = false;
    c.statuses = [];
  }
  for (const c of story.roster) {
    c.dead = false;
    if (!c.hp || c.hp <= 0) c.hp = 1;
  }
}

export function longRestStory(story) {
  if (!story) return;
  for (const c of story.roster) {
    if (c.dead || !c.hp || c.hp <= 0) c.hp = 1;
    c.dead = false;
  }
  longRestParty(story.roster, makeRng(), null);
  for (const c of story.roster) c.hp = c.maxHp;
  story.rests = (story.rests || 0) + 1;
  story.journal.push('The party took a long rest.');
  persistStory(story);
}

export function snapshotStory(story) {
  return story ? deepClone(story) : null;
}

export function restoreStorySnapshot(G, snapshot) {
  if (!G || !snapshot) return null;
  const restored = normalizeStoryState(deepClone(snapshot));
  G.story = restored;
  persistStory(restored);
  return restored;
}

// ───────────────────────────── EPILOGUE / UI HELPERS ─────────────────────────────
export function storyEpilogue(story) {
  const hero = getStoryHero(story);
  const names = (story && story.roster ? story.roster : [])
    .filter(c => c.id !== (story ? story.heroId : null))
    .map(c => c.name);
  return getStoryEpilogue(story ? story.flags : {}, hero ? hero.name : 'The Hero', names);
}

export function storyProgress(story) {
  const visited = Object.keys((story && story.visited) || {}).filter(id => STORY_SCENES[id]).length;
  const total = STORY_SCENE_ORDER.length;
  const battles = Object.keys((story && story.battlesWon) || {}).length;
  return { visited, total, battles, pct: total ? Math.round((visited / total) * 100) : 0 };
}

export function storyDialogueBlocks(scene) {
  return getStoryDialogue(scene);
}

export function storyBanterPick(rng) {
  // UI imports STORY_BANTER directly; this helper exists for tests/engine use.
  return null;
}

export function storyEnemyName(id) {
  const tpl = STORY_BESTIARY[id] || MONSTERS[id];
  return tpl ? tpl.name : String(id || 'Unknown foe');
}

export {
  STORY_START, STORY_SCENES, STORY_ACTS, STORY_ACT_MAP, STORY_SCENE_ORDER,
  getStoryScene, getStoryAct, getStoryDialogue, choicesForScene, getStoryEpilogue,
  COMPANION_DEFS, COMPANION_IDS, ORIGINS, ORIGIN_IDS,
};
