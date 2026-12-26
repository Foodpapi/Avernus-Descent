// Story Mode regression test (jsdom): campaign data integrity, engine
// save/load, skill checks, recruitment, branch routing, long rests, snapshots,
// and the full title -> mode chooser -> origin -> dialogue -> camp -> party ->
// battle (defeat / retry / return / win) -> ending -> custom hero UI flow.
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';

const dom = new JSDOM('<!DOCTYPE html><html><body><div id="app"><div id="ui"></div></div></body></html>', {
  url: 'http://localhost:8080/index.html',
  pretendToBeVisual: true,
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.localStorage = dom.window.localStorage;
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
globalThis.requestAnimationFrame = fn => setTimeout(() => fn(Date.now()), 16);
globalThis.cancelAnimationFrame = id => clearTimeout(id);
globalThis.confirm = () => true;
globalThis.alert = () => {};
// These suites run with animation off (the original jsdom had no matchMedia);
// feel_test explicitly turns it on for its own timing checks.
dom.window.matchMedia = undefined;

const errors = [];
dom.window.addEventListener('error', e => errors.push(e.message));

dom.window.HTMLCanvasElement.prototype.getContext = function () {
  const store = {};
  return new Proxy(store, {
    get: (t, p) => {
      if (p in t) return t[p];
      if (p === 'measureText') return () => ({ width: 20 });
      if (p === 'createImageData' || p === 'getImageData') return (...a) => ({ data: new Uint8ClampedArray(a.at(-2) * a.at(-1) * 4) });
      if (/Gradient$/.test(String(p))) return () => ({ addColorStop() {} });
      return () => {};
    },
    set: (t, p, v) => { t[p] = v; return true; },
  });
};

const step = m => console.log('✔', m);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const click = el => {
  if (!el) throw new Error('click: element missing');
  el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
};
const clickBtn = (labelPart, root = document) => {
  const b = [...root.querySelectorAll('button')].find(x => (x.textContent || '').includes(labelPart));
  if (!b) throw new Error(`Button not found: ${labelPart}`);
  click(b);
  return b;
};
const clickCard = labelPart => {
  const c = [...document.querySelectorAll('.card')].find(x => (x.textContent || '').includes(labelPart));
  if (!c) throw new Error(`Card not found: ${labelPart}`);
  click(c);
  return c;
};
const setInput = (input, value) => {
  if (!input) throw new Error('Set input: input missing');
  input.value = value;
  input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
};
async function waitFor(fn, what = 'condition', ms = 3500) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = fn();
    if (v) return v;
    await sleep(20);
  }
  throw new Error(`Timed out waiting for ${what}`);
}

const Story = await import('../src/game/story.js');
const { makeRng } = await import('../src/rng.js');
const Combat = await import('../src/5e/combat.js');
const Run = await import('../src/game/run.js');
const {
  STORY_SCENES, STORY_SCENE_ORDER, STORY_START, STORY_ACTS, STORY_ACT_MAP,
  getStoryDialogue, choicesForScene, requirementMet,
} = await import('../src/data/story_campaign.js');
const { STORY_DIALOGUES, STORY_BANTER, STORY_SPEAKERS } = await import('../src/data/story_dialogue.js');
const { STORY_BESTIARY } = await import('../src/data/story_bestiary.js');
const { MONSTERS } = await import('../src/data/monsters.js');
const { LOCATION_MAP } = await import('../src/data/locations.js');
const { ORIGINS, COMPANION_DEFS, speakerInfo } = await import('../src/data/story_chars.js');

// ============================== 1. CAMPAIGN DATA ==============================
assert.equal(STORY_SCENE_ORDER.length, 129, 'campaign has 129 unique scenes');
assert.equal(new Set(STORY_SCENE_ORDER).size, 129, 'scene order has no duplicate ids');
assert.equal(Object.keys(STORY_SCENES).length, 129);
assert.equal(STORY_ACTS.length, 7, 'seven acts');
for (const id of STORY_SCENE_ORDER) assert(STORY_SCENES[id], `scene exists: ${id}`);

assert.equal(Object.keys(STORY_DIALOGUES).length, 94, '94 parsed dialogue scenes');
assert.equal(STORY_BANTER.length, 67, '67 camp banter entries');
assert.equal(STORY_SPEAKERS.length, 430, '430 speaking characters in the corpus codex');
let dialogueLines = 0;
for (const [alias, d] of Object.entries(STORY_DIALOGUES)) {
  assert(Array.isArray(d.blocks) && d.blocks.length > 0, `dialogue ${alias} has blocks`);
  for (const block of d.blocks) {
    assert(block.length > 0, `dialogue ${alias} block is not empty`);
    for (const line of block) {
      dialogueLines++;
      assert(typeof line.t === 'string' && line.t.trim().length > 0, `dialogue ${alias} line text`);
      assert.doesNotThrow(() => speakerInfo(line.s));
    }
  }
}
assert(dialogueLines >= 1500, 'corpus supplies real dialogue lines');
for (const entry of STORY_BANTER) {
  assert(entry.id && Array.isArray(entry.lines) && entry.lines.length > 0, `banter ${entry.id} has lines`);
  for (const line of entry.lines) assert(typeof line.t === 'string' && line.t.trim(), 'banter line text');
}
assert.equal(ORIGINS.length, 7, 'six origins + custom hero');
assert.deepEqual(ORIGINS.map(o => o.id), ['custom', 'shadowheart', 'astarion', 'gale', 'laezel', 'wyll', 'karlach']);
for (const id of ['shadowheart', 'astarion', 'gale', 'laezel', 'wyll', 'karlach']) assert(COMPANION_DEFS[id], `origin def ${id}`);

let battleScenes = 0;
for (const scene of Object.values(STORY_SCENES)) {
  assert(STORY_ACT_MAP[scene.act], `scene ${scene.id} act is known`);
  assert(typeof scene.title === 'string' && scene.title.length > 0, `scene ${scene.id} title`);
  assert(Array.isArray(scene.intro) && scene.intro.length > 0, `scene ${scene.id} intro`);
  if (scene.dialogue) {
    const blocks = getStoryDialogue(scene);
    assert(blocks.length > 0, `scene ${scene.id} dialogue resolves`);
  }
  if (scene.theme) assert(LOCATION_MAP[scene.theme], `scene ${scene.id} theme maps to a combat location`);
  if (scene.encounter) {
    battleScenes++;
    const enc = scene.encounter;
    assert(Array.isArray(enc.enemies) && enc.enemies.length > 0, `battle ${scene.id} has enemies`);
    for (const id of enc.enemies) assert(STORY_BESTIARY[id] || MONSTERS[id], `enemy ${id} in ${scene.id} resolves`);
    if (enc.theme) assert(LOCATION_MAP[enc.theme], `battle ${scene.id} theme ${enc.theme}`);
  }
  for (const ch of scene.choices || []) {
    assert(typeof ch.text === 'string' && ch.text.length > 0, `choice text in ${scene.id}`);
    assert(ch.success || ch.fail, `choice outcome in ${scene.id}`);
    if (ch.skill) assert(Number.isFinite(ch.dc) && ch.dc > 0, `skill DC in ${scene.id}`);
  }
  const targets = [];
  if (scene.next) targets.push(scene.next);
  for (const br of scene.branch || []) if (br.next) targets.push(br.next);
  for (const ch of scene.choices || []) {
    if (ch.success && ch.success.next) targets.push(ch.success.next);
    if (ch.fail && ch.fail.next) targets.push(ch.fail.next);
  }
  if (scene.encounter && scene.encounter.onWin && scene.encounter.onWin.next) targets.push(scene.encounter.onWin.next);
  for (const t of targets) assert(STORY_SCENES[t], `scene ${scene.id} target ${t} exists`);
  if (scene.choices && scene.choices.length && !scene.next) {
    assert(choicesForScene(scene, {}).length > 0, `scene ${scene.id} has an unconditional choice`);
  }
}
assert.equal(battleScenes, 48, '48 story battles');
assert.deepEqual(Object.values(STORY_SCENES).filter(s => s.ending).map(s => s.id), ['ending_epilogue']);

// Every scene is reachable through some edge, including alternate branches.
const reachable = new Set([STORY_START]);
const queue = [STORY_START];
while (queue.length) {
  const sc = STORY_SCENES[queue.shift()];
  const edges = [];
  if (sc.next) edges.push(sc.next);
  for (const br of sc.branch || []) if (br.next) edges.push(br.next);
  for (const ch of sc.choices || []) {
    if (ch.success && ch.success.next) edges.push(ch.success.next);
    if (ch.fail && ch.fail.next) edges.push(ch.fail.next);
  }
  if (sc.encounter && sc.encounter.onWin && sc.encounter.onWin.next) edges.push(sc.encounter.onWin.next);
  for (const id of edges) {
    if (!reachable.has(id)) { reachable.add(id); queue.push(id); }
  }
}
assert.equal(reachable.size, 129, 'all 129 scenes are reachable');
assert(requirementMet({ minthara_spared: true }, 'minthara_spared'), 'flag requirement met');
assert(!requirementMet({}, 'minthara_spared'), 'flag requirement unmet');
assert(requirementMet({}, '!minthara_spared'), 'negated requirement met');
assert(requirementMet({ a: true, b: true }, ['a', 'b']), 'array requirement all met');
const mockChoices = { choices: [{ text: 'always' }, { text: 'flagged', requires: 'x' }, { text: 'unflagged', requires: '!x' }] };
assert.deepEqual(choicesForScene(mockChoices, { x: true }).map(c => c.text), ['always', 'flagged']);
step('campaign data: 129 reachable scenes, 48 battles, 94 dialogue scenes, 67 banter entries');

// ============================== 2. ENGINE ==============================
Story.clearStorySave();
assert.equal(Story.loadStory(), null, 'no save before starting');

const st = Story.startStory(null, 'shadowheart', makeRng(42));
assert(st, 'story starts');
assert.equal(st.origin, 'shadowheart');
assert.equal(st.sceneId, STORY_START);
assert.equal(st.roster.length, 1);
assert.equal(st.roster[0].name, 'Shadowheart');
assert.equal(st.roster[0].hero, true);
assert.equal(st.roster[0].classId, 'cleric');
assert(st.active.includes(st.heroId), 'hero is active');
assert.equal(Story.getStoryHero(st).name, 'Shadowheart');
assert.equal(Story.storyLevel(st), 1);
assert.equal(Story.activeParty(st).length, 1);

// Save/load round trip.
Story.persistStory(st);
const loaded = Story.loadStory();
assert(loaded && loaded.roster.length === 1 && loaded.roster[0].name === 'Shadowheart', 'save/load round trip');
assert.equal(loaded.sceneId, STORY_START);
assert(loaded.roster[0].cls && loaded.roster[0].cls.id === 'cleric', 'loaded char has class def');

// Skill checks: forced natural 20 succeeds, natural 1 fails.
const wakeScene = Story.getStoryScene('prologue_1_wake');
const wakeChoices = Story.availableStoryChoices(st, wakeScene);
assert.equal(wakeChoices.length, 2, 'prologue_1_wake has two choices');
const skillChoice = wakeChoices.find(c => c.skill === 'Arcana');
assert(skillChoice && skillChoice.dc === 12, 'Arcana DC 12 choice exists');
const okCheck = Story.resolveStoryChoice(st, wakeScene, skillChoice, { int: () => 20 });
assert.equal(okCheck.check.success, true, 'natural 20 succeeds');
assert.equal(okCheck.check.die, 20);
assert.equal(okCheck.check.total, 20 + okCheck.check.mod);
assert.equal(okCheck.nextId, 'prologue_2_mindflayer');
assert.equal(st.flags.tadpole_sensed, true, 'success flag applied');
assert.equal(okCheck.applied.xp, 60, 'quest XP scaled x1.5');
assert.equal(st.roster[0].xp, 60);

const stFail = Story.startStory(null, 'gale', makeRng(7));
const failCheck = Story.resolveStoryChoice(stFail, wakeScene, skillChoice, { int: () => 1 });
assert.equal(failCheck.check.success, false, 'natural 1 fails');
assert.equal(stFail.flags.tadpole_rebuffed, true, 'failure flag applied');
assert(failCheck.text.includes('rebounds'), 'failure text returned');
assert.equal(stFail.roster[0].xp || 0, 0, 'failed check grants no XP');

// Recruitment, rewards and the active-party cap.
const party = Story.startStory(null, 'gale', makeRng(5));
const rec = Story.applyStoryEffect(party, { recruit: 'astarion', flags: ['met_astarion'], gold: 25, xp: 100 });
assert.equal(rec.recruit && rec.recruit.name, 'Astarion');
assert.equal(party.roster.length, 2);
assert(party.active.includes(rec.recruit.id), 'new companion joins the active party');
assert.equal(party.flags.met_astarion, true);
assert.equal(party.gold, 25);
assert.equal(rec.xp, 150, 'effect XP scaled x1.5');
assert.equal(party.roster[0].xp, 150, 'story XP goes to the roster');
assert.equal(party.journal.length, 2);

// Playing an origin hero never duplicates that companion when the story recruits them.
const selfStory = Story.startStory(null, 'shadowheart', makeRng(8));
const selfRecruit = Story.applyStoryEffect(selfStory, { recruit: 'shadowheart' });
assert.equal(selfRecruit.recruit, null, 'origin hero is not recruited twice');
assert.equal(selfStory.roster.length, 1);
assert.equal(selfStory.flags.recruited_shadowheart, true);

for (const id of ['shadowheart', 'wyll', 'karlach', 'halsin', 'minthara']) {
  Story.recruitCompanion(party, id);
}
assert.equal(party.roster.length, 7, 'party roster grows');
assert.equal(Story.activeParty(party).length, 4, 'active party capped at four');
const activeIds = Story.activeParty(party).map(c => c.id);
assert(activeIds.includes(party.heroId), 'hero always active');
const bench = party.roster.find(c => c.id !== party.heroId && !party.active.includes(c.id));
assert(bench, 'some companions wait at camp');
const fullResult = Story.toggleStoryActive(party, bench.id);
assert.equal(fullResult.ok, false, 'cannot exceed four active');
assert(fullResult.msg.includes('full'));
const heroSwitch = Story.toggleStoryActive(party, party.heroId);
assert.equal(heroSwitch.ok, false, 'hero cannot be benched');
const leaving = party.roster.find(c => c.id !== party.heroId && party.active.includes(c.id));
assert.equal(Story.toggleStoryActive(party, leaving.id).ok, true, 'companion can stay at camp');
assert.equal(Story.toggleStoryActive(party, bench.id).ok, true, 'benched companion can join');
assert.equal(Story.activeParty(party).length, 4);
assert.equal(Story.toggleStoryActive(party, 'nobody').ok, false, 'unknown companion rejected');

// Branch routing: sparing Minthara changes the Moonrise dungeon scene.
const branchA = Story.startStory(null, 'wyll', makeRng(9));
branchA.flags.minthara_spared = true;
Story.enterStoryScene(branchA, 'a2_minthara_rescue');
assert.equal(branchA.sceneId, 'a2_minthara_free', 'Minthara spared branch');
const branchB = Story.startStory(null, 'wyll', makeRng(9));
Story.enterStoryScene(branchB, 'a2_minthara_rescue');
assert.equal(branchB.sceneId, 'a2_mausoleum', 'default branch skips the cell');

// Battle spec, spawn, party sync, battle rewards and turns.
const battleStory = Story.startStory(null, 'laezel', makeRng(11));
Story.recruitCompanion(battleStory, 'astarion');
Story.enterStoryScene(battleStory, 'prologue_2_mindflayer');
const impScene = Story.getStoryScene('prologue_2_mindflayer');
assert.equal(Story.advanceStory(battleStory), null, 'unwon battle blocks story advance');
const spec = Story.buildStoryBattleSpec(battleStory, impScene);
assert.equal(spec.sceneId, impScene.id);
assert.equal(spec.enemies.length, 2);
assert.equal(spec.theme, 'avernus');
assert.equal(spec.party.length, 2);
const mapRng = makeRng(99);
const combat = Combat.generateCombatMap(spec.loc, spec.floor, mapRng, { revealed: true });
Combat.spawnStoryEncounter(combat, spec.party, spec, mapRng);
assert.equal(combat.story, true, 'combat is flagged as a story battle');
assert.equal(combat.units.filter(u => u.team === 'player').length, 2, 'party units spawned');
assert.equal(combat.units.filter(u => u.team === 'enemy').length, 2, 'two imps spawned');
assert(combat.units.every(u => u.initiative !== undefined));
assert(combat.order.length === combat.units.length);

const heroUnit = combat.units.find(u => u.team === 'player' && u.name === "Lae'zel");
const allyUnit = combat.units.find(u => u.team === 'player' && u.name === 'Astarion');
heroUnit.hp = 0; heroUnit.dead = true;
allyUnit.hp = 3;
Story.syncPartyAfterStoryCombat(battleStory, combat);
const heroChar = battleStory.roster.find(c => c.name === "Lae'zel");
const allyChar = battleStory.roster.find(c => c.name === 'Astarion');
assert.equal(heroChar.dead, false, 'fallen hero revived');
assert.equal(heroChar.hp, 1, 'fallen hero restored at 1 HP');
assert.equal(allyChar.hp, 3, 'surviving ally keeps combat HP');
assert.equal(allyChar.dead, false);

const winResult = Story.resolveStoryBattleVictory(battleStory, impScene);
assert.equal(battleStory.battlesWon[impScene.id], true);
assert.equal(battleStory.flags.battle_won_prologue_2_mindflayer, true);
assert.equal(winResult.applied.xp, 120, 'battle XP scaled');
assert.equal(winResult.applied.flags.includes('nautiloid_corridor_clear'), true);
assert.equal(winResult.nextId, 'prologue_3_shadowheart');
const advanced = Story.advanceStory(battleStory);
assert(advanced && advanced.scene.id === 'prologue_3_shadowheart', 'won battle advances');

// Long rest heals everyone and counts the rest.
const restStory = Story.startStory(null, 'karlach', makeRng(13));
restStory.roster[0].hp = 1;
restStory.roster[0].dead = true;
Story.longRestStory(restStory);
assert.equal(restStory.roster[0].hp, restStory.roster[0].maxHp, 'long rest heals');
assert.equal(restStory.roster[0].dead, false, 'long rest revives');
assert.equal(restStory.rests, 1);

// Snapshots restore a complete pre-battle state.
const snapStory = Story.startStory(null, 'astarion', makeRng(17));
snapStory.flags.test_flag = true;
snapStory.gold = 9;
snapStory.roster[0].hp = 2;
const snap = Story.snapshotStory(snapStory);
snapStory.flags.test_flag = false;
snapStory.gold = 0;
snapStory.roster[0].hp = 1;
snapStory.roster[0].dead = true;
const snapG = {};
const restored = Story.restoreStorySnapshot(snapG, snap);
assert(snapG.story === restored, 'restored into G.story');
assert.equal(restored.gold, 9);
assert.equal(restored.flags.test_flag, true);
assert.equal(restored.roster[0].hp, 2);
assert.equal(restored.roster[0].dead, false);
assert.equal(Story.loadStory().gold, 9, 'restored state persisted');

// Progress, epilogue and helpers.
const prog = Story.storyProgress(snapStory);
assert.equal(prog.total, 129);
assert(prog.visited >= 1 && prog.pct >= 0 && prog.pct <= 100);
assert.equal(Story.storyEnemyName('imp_guard'), STORY_BESTIARY.imp_guard.name);
const epiDestroy = Story.storyEpilogue({
  flags: { ending_destroy: true, ending_control: false, orpheus_freed: true, nightsong_spared: true, shadowheart_parents_freed: true },
  roster: [], heroId: null,
});
assert(epiDestroy.title.includes('DESTROYED'), 'destroy ending title');
assert(epiDestroy.lines.some(l => l.includes('Orpheus')), 'epilogue mentions Orpheus');
assert(epiDestroy.companions.length > 0, 'epilogue has companion fates');
const epiControl = Story.storyEpilogue({ flags: { ending_control: true }, roster: [], heroId: null });
assert(epiControl.title.includes('ABSOLUTE REIGNS'), 'control ending title');

// One full engine playthrough reaches the ending and recruits companions.
const sim = Story.startStory(null, 'karlach', makeRng(123));
let simSteps = 0;
while (simSteps++ < 400) {
  const sc = Story.currentStoryScene(sim);
  assert(sc, 'simulation has a current scene');
  if (sc.ending) break;
  if (sc.encounter && Story.sceneHasUnwonBattle(sim, sc)) {
    const res = Story.resolveStoryBattleVictory(sim, sc);
    const next = res.nextId || sc.next;
    assert(next, `battle ${sc.id} has an exit`);
    Story.enterStoryScene(sim, next);
    continue;
  }
  const chs = Story.availableStoryChoices(sim, sc);
  if (chs.length) {
    const res = Story.resolveStoryChoice(sim, sc, chs[0], makeRng(simSteps * 7919 + 1));
    assert(res.nextId, `choice in ${sc.id} has an exit`);
    Story.enterStoryScene(sim, res.nextId);
    continue;
  }
  assert(sc.next, `scene ${sc.id} has an exit`);
  Story.enterStoryScene(sim, sc.next);
}
assert(Story.currentStoryScene(sim).ending, 'campaign playthrough reaches the epilogue');
assert.equal(sim.finished, true);
assert.equal(sim.ending, 'ending_epilogue');
assert(Object.keys(sim.battlesWon).length >= 30, 'campaign fights many battles');
assert(sim.roster.length >= 8, 'campaign recruits companions along the way');
assert(sim.roster.every(c => c.level >= 1 && c.hp > 0 && c.hp <= c.maxHp), 'story party stays valid');
const simEpi = Story.storyEpilogue(sim);
assert(simEpi.lines.length > 0 && simEpi.companions.length > 0, 'finished campaign has epilogue');
step('engine: save/load, skill checks, recruitment, branches, battles, rests, snapshots, epilogue, full playthrough');

// ============================== 3. UI / MODE CHOOSER ==============================
Story.clearStorySave();
const G = { meta: Run.defaultMeta(), hero: null, run: null, combat: null, debugUnlocked: false };
const uiDescent = await import('../src/ui.js?story-test-descent');
const uiStory = await import('../src/ui.js?story-test-story');
uiDescent.setG(G);
uiStory.setG(G);

// Descent choice closes the chooser and keeps the original title flow.
uiDescent.titleScreen();
const chooser = document.querySelector('.mode-overlay');
assert(chooser, 'first title visit asks Descent or Story Mode');
assert.equal(chooser.querySelectorAll('.mode-card').length, 2, 'two mode cards');
assert(chooser.textContent.includes('Descent Mode') && chooser.textContent.includes('Story Mode'));
const titlePrimary = [...document.querySelectorAll('.title-btns button')][0];
assert(titlePrimary.textContent.includes('New Hero'), 'original primary title button stays first');
click(chooser.querySelector('.mode-card.mode-descent button'));
assert.equal(document.querySelector('.mode-overlay'), null, 'Descent Mode closes the chooser');
assert(document.querySelector('.title-stage .game-title'), 'title screen remains visible');
uiDescent.titleScreen();
assert.equal(document.querySelector('.mode-overlay'), null, 'chooser does not reopen later in the session');
clickBtn('New Hero');
assert(document.querySelector('.creation'), 'Descent primary still opens hero creation');
step('mode chooser: Descent Mode closes overlay and preserves the original New Hero flow');

// Fresh page load in Story Mode: the chooser's Story button opens origin selection.
uiStory.titleScreen();
assert(document.querySelector('.mode-overlay'), 'fresh load asks again');
const storyChoice = document.querySelector('.mode-overlay .mode-card.mode-story button');
assert(storyChoice && storyChoice.textContent.includes('Story Mode'));
click(storyChoice);
assert.equal(document.querySelector('.mode-overlay'), null, 'Story Mode closes the chooser');
assert(document.querySelector('.story-origin'), 'Story Mode opens origin selection');
assert.equal(document.querySelectorAll('.story-origin-card').length, 7, 'six origins + custom hero');
assert(document.querySelector('.story-origin').textContent.includes('Custom Hero (Tav)'));
assert(document.querySelector('.story-origin').textContent.includes('Shadowheart'));
clickBtn('Back to Title');
assert.equal(document.querySelector('.mode-overlay'), null, 'chooser not reshown on title return');
const titleStory = [...document.querySelectorAll('.title-btns button')].find(b => b.textContent.includes('Story Mode'));
assert(titleStory, 'title also offers Story Mode directly');
click(titleStory);
assert(document.querySelector('.story-origin'), 'title Story Mode button opens origin selection');
step('mode chooser: Story Mode and title button open origin selection');

// ============================== 4. THE OVERWORLD ==============================
const World = await import('../src/game/story_world.js');
const { ZONES, SCENE_CAST } = await import('../src/data/story_world.js');
const { findWalkPath } = await import('../src/game/walk.js');

const placed = ZONES.flatMap(z => z.scenes);
assert.equal(placed.length, STORY_SCENE_ORDER.length, 'every scene is placed once');
assert.equal(new Set(placed).size, placed.length);
for (const id of STORY_SCENE_ORDER) assert(placed.includes(id), `scene on the map: ${id}`);
for (const id of STORY_SCENE_ORDER) {
  const sc = STORY_SCENES[id];
  if (!sc.encounter && !sc.ending) assert(SCENE_CAST[id], `someone or something stands for ${id}`);
}
for (const z of [...ZONES.map(z => z.id), World.CAMP_ID]) {
  const map = z === World.CAMP_ID ? World.buildCamp() : World.buildZone(z);
  const things = [...Object.values(map.sceneSpots), ...map.extras, map.exit];
  if (z === World.CAMP_ID) things.push(map.fire, map.merchant, ...map.memberSpots);
  const taken = new Set(things.map(p => `${p.x},${p.y}`));
  const walk = {
    w: map.w, h: map.h, x: map.entry.x, y: map.entry.y,
    grid: map.cells.map((row, y) => row.map((c, x) => ({ obstacle: c.obstacle || c.hazard || (taken.has(`${x},${y}`) ? 'actor' : null) }))),
  };
  for (const p of things) {
    let ok = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = p.x + dx, y = p.y + dy;
      if ((x === walk.x && y === walk.y) || (walk.grid[y] && walk.grid[y][x] && !walk.grid[y][x].obstacle && findWalkPath(walk, x, y, 400))) ok = true;
    }
    assert(ok, `${z}: ${p.x},${p.y} can be walked up to`);
  }
}
step('all 129 scenes are placed and every point of interest is reachable');

const ui = () => document.querySelector('#ui');
const talkBox = () => document.querySelector('.rpg-talk');
const skipTalk = () => { const b = talkBox() && talkBox().querySelector('.rpg-skip'); if (b) click(b); };
const key = k => window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: k, bubbles: true }));

clickBtn('Begin as Shadowheart');
assert(G.story, 'origin start creates story state');
assert.equal(G.story.origin, 'shadowheart');
assert.equal(G.story.sceneId, 'prologue_1_wake');
assert.equal(G.meta.hero, null, 'Story Mode leaves the Descent hero slot untouched');
assert(document.querySelector('#rpg-canvas'), 'the area is drawn');
assert(ui().textContent.includes('Waking Hell') && ui().textContent.includes('Prologue · The Nautiloid'), 'quest tracker');
assert(talkBox(), 'the opening beat plays by itself');
const first = talkBox().querySelector('.rpg-line').textContent;
key(' ');
assert.notEqual(talkBox().querySelector('.rpg-line').textContent, first, 'Space advances one line');
skipTalk();
assert.equal(talkBox().querySelectorAll('.rpg-choice').length, 2, 'choices in the dialogue box');
step('new story opens on the map with the first scene playing line by line');

clickBtn('✕', talkBox());
assert.equal(talkBox(), null);
const before = { ...G.story.rpg.pos };
key('d'); key('w'); key('d');
assert.notDeepEqual(G.story.rpg.pos, before, 'WASD walks the hero');
key('g');
assert(talkBox(), 'G walks to the objective and starts talking');
skipTalk();
step('walk with the keys and return to the objective');

const recA = Story.recruitCompanion(G.story, 'astarion');
assert(recA.ok);
clickBtn('✕', talkBox());
uiStory.storyScreen();
clickBtn('Party (P)');
let pm = () => document.querySelector('.story-party-overlay');
assert(pm().textContent.includes('2/4 active'));
const card = () => [...pm().querySelectorAll('.story-party-card')].find(c => c.textContent.includes('Astarion'));
clickBtn('Stay at Camp', card());
assert.equal(G.story.active.includes(recA.char.id), false);
clickBtn('Join Active Party', card());
assert.equal(G.story.active.includes(recA.char.id), true);
clickBtn('Close', pm());
step('party menu benches and re-activates companions');

G.story.gold = 500;
clickBtn('Camp (C)');
assert.equal(G.story.rpg.zone, World.CAMP_ID, 'camp is a place');
assert(ui().textContent.includes('Withers') && ui().textContent.includes('Astarion'), 'merchant and companions at camp');
key('g'); // nothing urgent in camp: walks to the way out
assert.notEqual(G.story.rpg.zone, World.CAMP_ID, 'the flag leads back to the road');
clickBtn('Camp (C)');
const tagFor = name => [...document.querySelectorAll('.rpg-tag')].find(t => t.textContent.includes(name));
click(tagFor('Withers'));
let shop = document.querySelector('.rpg-shop');
assert(shop, 'trading');
const potions = () => Story.getStoryHero(G.story).inventory.filter(i => i.id === 'healing_potion').length;
const had = potions();
const row = [...shop.querySelectorAll('.rpg-item')].find(r => r.textContent.includes('Potion of Healing'));
click(row.querySelector('button'));
assert.equal(potions(), had + 1, 'bought a potion');
assert.equal(G.story.gold, 450);
clickBtn('✕', document.querySelector('.rpg-shop'));
Story.getStoryHero(G.story).hp = 1;
uiStory.storyScreen();
clickBtn('Pack (I)');
clickBtn('Drink', document.querySelector('.rpg-pack'));
assert(Story.getStoryHero(G.story).hp > 1, 'potion heals outside battle');
clickBtn('✕', document.querySelector('.rpg-pack'));
click(tagFor('Astarion'));
assert(talkBox(), 'companions can be spoken to');
skipTalk();
clickBtn('Goodnight', talkBox());
click(tagFor('Campfire'));
clickBtn('Long Rest', talkBox());
assert.equal(G.story.rests, 1);
assert(G.story.roster.every(c => c.hp === c.maxHp));
clickBtn('Break camp');
assert.notEqual(G.story.rpg.zone, World.CAMP_ID);
step('camp: merchant, potion, companions, long rest and back to the road');

const chest = [...document.querySelectorAll('.rpg-tag')].find(t => t.textContent === 'Chest');
const goldBefore = G.story.gold;
click(chest);
assert(G.story.gold > goldBefore, 'chest pays out');
clickBtn('Journal (J)');
assert(document.querySelector('.rpg-journal').textContent.includes('CURRENT QUEST'));
clickBtn('✕', document.querySelector('.rpg-journal'));
clickBtn('Map (V)');
assert(document.querySelector('.rpg-world').textContent.includes('The Nautiloid'));
clickBtn('✕', document.querySelector('.rpg-world'));
step('chests, journal and world map');

key('g');
skipTalk();
const freeChoice = [...talkBox().querySelectorAll('.rpg-choice')].find(b => b.textContent.includes('Tear yourself free of the pod'));
click(freeChoice);
assert(talkBox().textContent.includes('The pod splits with a wet crack'), 'outcome told in the box');
assert.equal(G.story.sceneId, 'prologue_2_mindflayer', 'the decision is saved at once');
clickBtn('Continue', talkBox());
assert(talkBox(), 'the choice springs the ambush');
skipTalk();
assert(talkBox().querySelector('.rpg-foes'), 'the fight is offered after the dialogue');
assert(talkBox().textContent.includes('Imp'), 'enemy names shown');
step('choice → outcome → the fight comes to you');

// ============================== 5. STORY BATTLES ==============================
clickBtn('To Battle!');
assert(G.combat && G.storyBattle, 'battle starts');
assert.equal(G.storyBattle.sceneId, 'prologue_2_mindflayer');
assert.equal(G.combat.story, true);
assert.equal(document.querySelector('.rpg-talk'), null, 'the dialogue box does not cover the battle');
assert(document.querySelector('#combat-canvas'), 'combat canvas rendered');
assert(document.querySelector('.combat-hud'), 'combat HUD rendered');
assert(G.combat.units.some(u => u.team === 'player' && u.name === 'Shadowheart'), 'hero unit in battle');
assert(G.combat.units.some(u => u.team === 'player' && u.name === 'Astarion'), 'active companion in battle');
assert.equal(G.combat.units.filter(u => u.team === 'enemy').length, 2, 'two imps spawned');
const preBattleHp = G.story.roster.map(c => c.hp);
const firstCombat = G.combat;
step('To Battle starts a real story combat with party and encounter enemies');

// Forced defeat → Defeated screen → Retry restores snapshot and new battle.
G.combat.over = true;
G.combat.won = false;
uiStory.combatEnded();
await waitFor(() => document.querySelector('.story-battle-defeat'), 'story defeat screen');
let deadText = document.querySelector('#ui').textContent;
assert(deadText.includes('Defeated'), 'defeat heading');
assert([...document.querySelectorAll('#ui button')].some(b => b.textContent.includes('Retry Battle')));
assert([...document.querySelectorAll('#ui button')].some(b => b.textContent.includes('Return to Story')));
clickBtn('Retry Battle');
assert(G.combat && G.combat !== firstCombat, 'Retry starts a fresh combat');
assert.equal(G.story.sceneId, 'prologue_2_mindflayer');
assert.equal(G.story.battlesWon.prologue_2_mindflayer, undefined, 'retry restored pre-battle flags');
assert.deepEqual(G.story.roster.map(c => c.hp), preBattleHp, 'retry restored pre-battle HP');
assert(document.querySelector('#combat-canvas'), 'retry shows combat screen');
step('story defeat → Retry Battle restores snapshot and restarts combat');

// Forced defeat again → Return to Story restores scene.
G.combat.over = true;
G.combat.won = false;
uiStory.combatEnded();
await waitFor(() => document.querySelector('.story-battle-defeat'), 'second story defeat screen');
clickBtn('Return to Story');
assert(document.querySelector('#ui').textContent.includes('Devourers in the Dark'), 'returned to the map');
assert.equal(document.querySelector('.rpg-talk'), null, 'the foe waits instead of re-ambushing');
key('g');
skipTalk();
assert(document.querySelector('#ui') && talkBox().textContent.includes('To Battle!'), 'battle still available');
assert.equal(G.story.sceneId, 'prologue_2_mindflayer');
assert.equal(G.story.battlesWon.prologue_2_mindflayer, undefined);
step('story defeat → Return to Story restores the pre-battle scene');

// Win battle via debug console; verify sync/revive/rewards and Continue.
clickBtn('To Battle!', talkBox());
const winCombat = G.combat;
const heroU = winCombat.units.find(u => u.team === 'player' && u.name === 'Shadowheart');
const allyU = winCombat.units.find(u => u.team === 'player' && u.name === 'Astarion');
heroU.hp = 0; heroU.dead = true;
allyU.hp = 3;
uiStory.openConsole();
const conInput = document.querySelector('.console-in');
assert(conInput, 'debug console input opened');
setInput(conInput, 'win');
clickBtn('Run');
await waitFor(() => document.querySelector('.story-battle-result'), 'story battle result screen');
assert.equal(document.querySelector('.console-overlay'), null, 'console overlay cleared by result screen');
let resultText = document.querySelector('#ui').textContent;
assert(resultText.includes('Victory'), 'victory heading');
assert(resultText.includes('Devourers in the Dark'), 'battle name on result screen');
assert(resultText.includes('+120 XP'), 'battle XP reward shown');
assert.equal(G.combat, null, 'combat cleared after victory');
assert.equal(G.storyBattle, null, 'story battle marker cleared');
assert.equal(G.story.battlesWon.prologue_2_mindflayer, true, 'battle marked won');
assert.equal(G.story.flags.nautiloid_corridor_clear, true, 'onWin flag applied');
const heroAfter = Story.getStoryHero(G.story);
const allyAfter = G.story.roster.find(c => c.name === 'Astarion');
assert.equal(heroAfter.dead, false, 'fallen hero revived after battle');
assert.equal(heroAfter.hp, 1, 'fallen hero returns at 1 HP');
assert.equal(allyAfter.hp, 3, 'surviving companion keeps combat HP');
clickBtn('Continue');
assert.equal(G.story.sceneId, 'prologue_3_shadowheart', 'result Continue enters next chapter');
assert(document.querySelector('#ui').textContent.includes('The Rune and the Pod'));
key('g'); skipTalk();
assert.equal(talkBox().querySelectorAll('.rpg-choice').length, 3, 'next chapter choices offered');
clickBtn('✕', talkBox());
step('story battle victory → revive/rewards → Continue to next chapter');

// ============================== 6. SAVE / CONTINUE / ENDING ==============================
uiStory.titleScreen();
assert.equal(document.querySelector('.mode-overlay'), null, 'mode chooser stays dismissed');
const titleStory2 = [...document.querySelectorAll('.title-btns button')].find(b => b.textContent.includes('Story Mode'));
click(titleStory2);
assert(document.querySelector('.story-start'), 'existing story opens Continue screen');
let startText = document.querySelector('#ui').textContent;
assert(startText.includes('Continue Your Story'));
assert(startText.includes('Shadowheart'));
assert(startText.includes('Chapters'));
assert(startText.includes('Battles Won'));
clickBtn('Continue Story');
assert(document.querySelector('#ui').textContent.includes('The Rune and the Pod'), 'Continue Story resumes saved scene');
step('title Story Mode with save → Continue Your Story → resumes campaign');

// Walk the entire campaign through the screens, winning every fight.
let guard = 0, fights = 0, travels = 0;
const zonesSeen = new Set();
while (!document.querySelector('.story-ending')) {
  assert(guard++ < 500, `stuck at ${G.story.sceneId} in ${G.story.rpg.zone}`);
  if (document.querySelector('.story-battle-result')) { clickBtn('Continue'); continue; }
  zonesSeen.add(G.story.rpg.zone);
  if (!talkBox()) { key('g'); assert(talkBox(), `the objective answers at ${G.story.sceneId}`); }
  skipTalk();
  const box = talkBox();
  const has = label => [...box.querySelectorAll('button')].find(b => b.textContent.includes(label));
  const choice = box.querySelector('.rpg-choice');
  if (has('Set out')) { travels++; click(has('Set out')); }
  else if (has('To Battle')) {
    click(has('To Battle'));
    G.combat.units.filter(u => u.team === 'enemy').forEach(u => { u.hp = 0; u.dead = true; });
    G.combat.over = true; G.combat.won = true; fights++;
    uiStory.combatEnded();
    await waitFor(() => document.querySelector('.story-battle-result'), `victory at ${G.story.sceneId}`);
  } else if (choice) { click(choice); clickBtn('Continue', talkBox()); }
  else click(has('Continue'));
}
assert(fights > 20 && travels > 20, `played through: ${fights} fights, ${travels} journeys`);
step(`walked the whole campaign to the ending (${fights} fights, ${zonesSeen.size} areas)`);

// Ending / epilogue screen from the final scene.
G.story.sceneId = 'ending_epilogue';
G.story.finished = true;
G.story.ending = 'ending_epilogue';
G.story.flags.ending_destroy = true;
G.story.flags.ending_control = false;
G.story.flags.orpheus_freed = true;
G.story.flags.nightsong_spared = true;
uiStory.storyScreen();
assert(document.querySelector('.story-ending'), 'ending screen renders');
const endText = document.querySelector('#ui').textContent;
assert(endText.includes('THE NETHERBRAIN IS DESTROYED'), 'destroy ending title');
assert(endText.includes('Those Who Stood Beside You'), 'companion fates section');
assert(endText.includes('Shadowheart'), 'epilogue companion entries');
assert([...document.querySelectorAll('#ui button')].some(b => b.textContent.includes('Return to Title')));
assert([...document.querySelectorAll('#ui button')].some(b => b.textContent.includes('New Story')));
clickBtn('Return to Title');
assert(document.querySelector('.title-stage'), 'Return to Title shows title');
step('ending screen shows flag-driven epilogue and returns to title');

// New Story clears the save and returns to origin selection.
click([...document.querySelectorAll('.title-btns button')].find(b => b.textContent.includes('Story Mode')));
assert(document.querySelector('.story-start'), 'ending save opens Continue screen');
clickBtn('New Story');
assert.equal(Story.loadStory(), null, 'New Story clears localStorage save');
assert.equal(G.story, null, 'New Story clears in-memory story');
assert(document.querySelector('.story-origin'), 'New Story returns to origin selection');
step('New Story clears save and returns to origin selection');

// Custom hero uses the full 5e creator and begins Story Mode.
clickBtn('Forge Custom Hero');
assert(document.querySelector('.creation'), 'custom origin opens the creation suite');
clickCard('Dwarf');
clickCard('Hill Dwarf');
clickCard('Fighter');
clickCard('Champion');
for (let i = 0; i < 6; i++) {
  const card = [...document.querySelectorAll('.score-card')].find(c => c.textContent.includes('click to assign'));
  if (!card) break;
  click(card);
}
clickBtn('Continue');
const nameInput = document.querySelector('.name-input');
assert(nameInput, 'creation naming input appears');
setInput(nameInput, 'Tav Story');
assert([...document.querySelectorAll('#ui button')].some(b => b.textContent.includes('Begin Story')), 'story creation primary says Begin Story');
clickBtn('Begin Story');
assert(G.story && G.story.origin === 'custom', 'custom hero starts story');
const customHero = Story.getStoryHero(G.story);
assert.equal(customHero.name, 'Tav Story');
assert.equal(customHero.classId, 'fighter');
assert.equal(G.meta.hero, null, 'custom story hero does not overwrite Descent meta hero');
assert(document.querySelector('#ui').textContent.includes('Waking Hell'), 'custom story begins at prologue');
assert.equal(Story.loadStory().origin, 'custom', 'custom story saved');
step('custom hero uses full creator → begins Story Mode');

console.log('errors captured:', errors.length ? errors : 'none');
if (errors.length) process.exit(1);
console.log('\nSTORY TEST OK');
process.exit(0);
