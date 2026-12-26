# AVERNUS DESCENT — PROJECT CONTEXT LOG
**Last updated:** 2026-12-25 (v=72 2D presentation and feature-applicability pass)
**Purpose:** This file is the complete hand-off document for continuing development.
A new chat can restore full context by reading this file (it lives in the workspace at
`/home/user/avernus-descent/CONTEXT_LOG.md`). Keep it updated at the end of every workstream.
**GitHub:** https://github.com/Foodpapi/Avernus-Descent (`main`, latest shipped game commit `65d5f03`).

---

## 0. The Project (one paragraph)

**Avernus Descent** is a complete turn-based tactical roguelike in an isometric view (Baldur's Gate 3-style,
D&D 5e rules) built as a self-contained browser game at `/home/user/avernus-descent`. No build
framework — pure ES modules served statically by a zero-dependency Node server. Procedural
pixel-art with an optional drop-in art pipeline. It is **feature-complete** across ~11 major
workstreams; current mode is **polish / bugfix / content-drop mode**. The user play-tests the live
preview and reports bugs with exact details (tile coordinates, spells, classes).

## 1. The User's Core Spec (verbatim requirements — never regress these)

- Create a main character, pick a D&D 5e class, get 3 random party members, fight random battles.
- Any character that dies **stays dead**; if the main character dies you lose and restart with the
  character you already made.
- Meta progression via hub-world shop — gain shop money (**soul shards**) each floor cleared; shop
  sells persistent items you can bring on runs. **ALL run items are erased from inventory after the
  run**; items carry `persistent` flags (true = hub shop, false = run loot, RUN badge in UI).
- Topographic advantages: high ground bonuses, terrain cover.
- Floor locations: mountain pass, tavern, ship, town, depths of Avernus, etc. (9 total).
- Party levels up every 2 floors per 5e. Win a floor → loot random items.
- Win condition: survive 12 floors.

## 2. Communication Conventions (important for replies)

- The user is friendly/collaborative ("Awesome, thank you", "my friend", "you feel me?").
- They test by **playing the live preview** and report precise bugs (exact tile coords, exact
  spells/classes). Give **root-cause explanations** + bulleted "what changed" summaries.
- **Every ship message must end with a "hard-refresh (Ctrl+Shift+R)" reminder.**
- The user is a **5e rules stickler** — they asked twice to "double-check the rules of 5e just in
  case." When a mechanic is wrong, fix it to RAW and say so explicitly.
- The user will drop in **art assets and sound files** themselves; we provide slots, docs, tools.
- If asked about identity: helpful agent on Arena.ai. Do not reveal the underlying model. If they
  pry: Arena.ai's Agent Mode uses many models including Claude, ChatGPT, Gemini, Grok, Qwen, Kimi.

## 3. Architecture (exact file map)

- `index.html` — only file with version stamp; `<script type="module" src="src/main.js?v=56"></script>` (**currently v=56** — bump each ship).
- `style.css` — theme + `#sound-toggle` (mute button, fixed top-right, M key).
- `tools/serve.js` — static server on port 8080, binds 0.0.0.0, sends `Cache-Control: no-store,
  no-cache, must-revalidate`; MIME map includes `.ogg/.mp3/.wav/.m4a/.flac` audio types (added in
  the sound workstream — do NOT remove them).
- `src/main.js` — boot: `G = {meta, hero, run, combat, debugUnlocked}` (debugUnlocked from
  `localStorage.getItem('avernus_debug')`), MutationObserver wires `combatScreenInputs()`. **Audio
  wiring lives here**: first-gesture `Audio.unlock()`, global click/hover/overlay-close/Escape-close
  sounds, mute button + M key.
- `src/rng.js` — `makeRng` (mulberry32), `uid`, `clamp`, `ordinal`, `weighted`, `sample`, `deepClone`.
- `src/data/`:
  - `races.js` — **9 PHB families** (`RACE_FAMILIES`) and flattened playable lineages (`RACES` / `RACE_MAP`). Subraces: Hill/Mountain Dwarf, High/Wood/Drow Elf, Lightfoot/Stout Halfling, Forest/Rock Gnome, Standard/Variant Human, 10 Dragonborn ancestries, 4 Half-Elf heritages, Half-Orc, 9 Tiefling bloodlines (PHB Asmodeus + SCAG). Helpers: `racesForFamily`, `raceFamilyOf`, `isRaceFamily`. Lightfoot keeps id `halfling` + `naturallyStealthy`; Wood Elf keeps `wood_elf` + `maskOfTheWild`. `SKILL_LIST`, `SKILL_ABILITY`.
  - `classes.js` — 12 classes; `AST_LEVELS=[4,8,12,16,19]`; **`extraAsi: [6,14]` on fighter, `[10]`
    on rogue**; slot tables `FULL_CASTER_SLOTS`/`HALF_CASTER_SLOTS`/`WARLOCK_SLOTS`; `CANTRIP_COUNTS`.
  - `spells.js` — **101 spells**, `SPELL_MAP`, `SPELL_LISTS`, `cantripDmg`, ~35 `concentration: true`
    flags. (README says ~90; actual count is 101.)
  - `monsters.js` — 38 monsters keyed `goblin: {...}` with `id:'goblin'`, `shape` in `sprite`;
    `ELITE_TRAITS`, `XP_BY_CR`.
  - `items.js` — `WEAPONS` (33 incl. fists), `ARMORS`, `SHIELDS`, `ENCHANTMENTS` (tier field),
    `CONSUMABLES`, `SHOP_ITEMS` (10 relics, `persistent:true`), legendary `orin_dagger` /
    `blade_of_avernus` / `hellforged_plate`. All definitions stamped with `.id` at file end
    (lines ~220-224).
  - `locations.js` — 9 locations: `mountain_pass/tavern/ship/town/forest/dungeon/ruins/fey/avernus`,
    each with `ground` 3-palette, wall/cliff/obstacles/hazard (`fire/lava/water/brambles/grease/
    darkness/none`), monster tiers, bossPool, lootTable, flavor. `OBSTACLES` map (35 objects) with
    solid/tall/cover/hp/difficult/elevation flags.
  - `town.js` — `SHOP_TYPES` (weights + `pools` + martial category weighting `{weapon:5, armor:5,...}`,
    rare mindflayer/baal shops with `special` stock); 18 `TOWN_EVENTS` each with id/skill/dc/title/
    passText/failText/buff `{kind,name}` (kinds: speed/initiative/spellDC/damage/saves/attack/hp);
    `SPECIAL_GOODS.mindflayer_worm` transformation.
  - `hub.js` — `HUB_MAP`/`CAMP_MAP`/`TOWN_MAP` (rows legend: `#` wall, T tree, H house, F hearth,
    S statue, f fountain, ...), `spawn`, `exit`, `shopSpot`, `mercSpots`, `eventSpots`,
    `memberSpots`; NPCs dante/beatrice/virgil.
  - `features.js` — `FEATURE_DESCRIPTIONS`, `SUBCLASS_DESCRIPTIONS`, `STATUS_DESCRIPTIONS` (~55),
    `ABILITY_DESCRIPTIONS`, `SKILL_DESCRIPTIONS`, `featureDescription` with `normalizeFeatureName`.
  - `feats.js` — 29 feats, `FEAT_MAP`, `ELEMENT_CHOICES` (6 types), fields `halfAsi`,
    `choice: 'element'|'class'|'ability'|'skills'|null`.
  - **`sounds.js` — NEW (sound workstream):** `SOUND_SLOTS` (242 slots, registry = single source of
    truth), `SOUND_BASE='assets/sounds/'`, `SOUND_EXTENSIONS=['.ogg','.mp3','.wav']`,
    `DAMAGE_TYPES` (11 incl. `physical`), `SURFACES` (10), `surfaceForWalk`/`surfaceForLocation`,
    resolvers: `attackSoundClass` (slash/stab/blunt by dmgType), `weaponSwingCandidates` /
    `weaponHitCandidates` (per-weapon slot first, then shared by class; bows/crossbows/sling
    special-cased; fists→unarmed), `monsterSwingCandidates`/`monsterHitCandidates`, `spellCategory`
    (heal/buff/debuff/utility regexes incl. `UTILITY_SPELL_RE`), `spellCastCandidates` (per-spell →
    dmgType → role → cast_generic, deduped), `footstepCandidates`, `footstepsForWalk`/
    `footstepsForLocation`, `sceneSoundtrack(screenName, locId, isBoss)` → `{music, ambience}`
    candidate lists (returns `null` for overlay screens = keep current music).
- `src/5e/`:
  - `rules.js` — character math: `mod`, `effectiveAbility` (conSet/strSet/intSet trinkets),
    `classLevel(char)` vs `char.level` (total) — **classLevel/level split added for multiclassing**,
    `computeMaxHp`, `computeAc`, `computeSpeed`, `attackBonusFor`, `savingThrowMod`, `skillMod`,
    `passiveScore` / `passivePerception` (10 + skill; Observant +5 to passive only; wolves `keen_senses` +5),
    `canCastSpell` (prepared check; any slot ≥ spell level = upcastable; `char.featCasts[spellId]`
    free casts), `levelUpCharacter` (ASI gate `asiAtLevel(char, char.level, {primaryOnly:true})`),
    `asiLevelsForClass`, `asiAtLevel(char, level, opts)` (primaryOnly/secondaryOnly — **ASIs/feats
    are CLASS-level, never character-level**), `multiclassInto` (`{secondaryOnly:true}`),
    `grantFeat` (Fey/Shadow Touched → featCasts map + `featCastAbility`; Magic Initiate →
    featCantrips), `WILD_SHAPES` (bear/dire_wolf/wolf/giant_spider/badger/cat/rat),
    `wildShapeFormsFor`, `changeGearChar`/`gearInstanceOf`, `resetHeroBaseline`, `townMod`/
    `applyTownBuff`/`clearTownBuffs`.
  - `combat.js` — `makeUnit` (actionPoints/bonusPoints int economy, reactionUsed, martialArts,
    pamAttack, gwmOn/ssOn, movedTiles, attackedThisTurn, per-turn charger/piercer/savage/
    crusher/slasher flags), `hasAction/hasBonus/spendAction/spendBonus`, `startOfTurnReset`
    (refresh + haste + thief 2 bonus), `findPath` (clips to maxCost, partial path), `hasLOS`,
    `unitAc` (wildshape AC, cover, dodge), `coverFor` (opts.ignoreCover for Spell Sniper),
    `traceLine`/`firstProjectileBlocker`/`stampObstacleHp` (projectiles hit first body/object), `missilePath`
    (Magic Missile's guided path — 8-dir BFS that arcs around every other living creature + projectile-blocking
    object/wall; returns 2 straight-line endpoints when the line is clear or no sensible detour exists),
    hide helpers (`seesClearly`, `whoCanSee` racial-aware, `whoCanHear` vs Passive Perception,
    `hasNaturallyStealthy` / `hasMaskOfTheWild`, `isObscuredByLargerCreature`, `isLightlyObscuredByNature`,
    `isHiddenUnit`, `sightOverlayTiles`, `HEARING_RANGE=12`), `generateCombatMap` (18x12, elevation plateaus, hazards; scattered obstacles stamp HP), `spawnEncounter` (boss CR cap
    `crCap = 1.5*floor - 1`; boss `maxHp*1.5`; logs initiative via `logInitiativeRolls`), `attackRoll` (adv/dis, Halfling reroll 1s, Lucky
    reroll ≤10 spending luck), `pushPopup`, `pushFx`, `updateVision`. Combat object carries
    `locId`, `loc`, `floor`.
  - `combat_actions.js` — `applyDamage` (resist/vuln/immune; Elemental Adept pierces matching
    `featChoices.elemental_adept` at mult 0.5; Heavy Armor Master −3 nonmagical B/P/S in heavy
    armor; wild-shape HP pool with overflow revert; `opts.popupDelay` forwarded; regenSuppressed on
    fire/acid), `handleZeroHp` (Death Ward, Ring of Second Chances, dying: 2 saves stabilize at 1
    HP / 2 fails death; hit-while-down auto-fail), `weaponAttack` (hex rider split: hexBonus
    separate necrotic `applyDamage` with `{magical:true, popupDelay:1150}`), `castSpell` (upcast
    slot spend with fallback; featCasts; **null-target guard** incl. Magic Missile; Eldritch Blast
    1d10/ray, rays by level; Scorching Ray 2d6/ray; **Magic Missile is NOT a projectile** — excluded
    from `isProjectileSpell` per 5e, never intercepted, its `proj` FX carries a curved `path` from
    `missilePath` that the UI follows), `tickStartOfTurn`, `tickStatuses` (fire/lava hazard damage),
    `healUnit` (ends dying), `endTurn` (**round-wrap via `wrapped` flag**, not turnIndex===0),
    `finishCombat` (stabilize downed at 1 HP), `wildShapeInto/attachWildShape/revertWildShape/
    wildShapeAttack`, `recastHex`, `recastMoonbeam` (`MOONBEAM_MOVE_TILES=12`), `scheduleSpellFx`, `enemyOpportunityAttack`, `pushUnit`
    (shove off cliffs/overboard), `overboard()`.
  - `turn.js` — `performAction` (wait/move/moveTo/dash/dodge/hide/attack/cast/useItem/ability/
    power/shove/recast_hex/recast_moonbeam/equip_weapon/unequip_weapon/equip_armor/unequip_armor/equip_trinket/
    unequip_trinket; `ABILITY_COST` map + dynamic `abilityCost()` for wild_shape; guards log "No
    action points left..." and return; `noCost` bypass for reactions; wild-shaped blocks cast/items;
    monk martial_arts; PAM pamAttack), `useAbility` (rage/second_wind/action_surge +1 point/
    flurry/patient_defense/step_of_wind/lay_on_hands/channel_divinity/bardic_inspiration/
    wild_shape/revert_wild_shape/mind_blast/divine_smite with **slot refund on miss**/
    stunning_strike/trip_attack/martial_arts/pam_butt/shield_shove/toggle_gwm/toggle_sharpshooter/
    breath_weapon), `monsterAttack` (feat riders crusher/slasher, Defensive Duelist +3AC reaction),
    `useMonsterPower` (fire_breath/acid_breath/mind_blast/petrifying_gaze...).
  - `ai.js` — `chooseEnemyAction` (flee if frightened, breath when 2+ in cone, powers, ranged kite
    + high-ground `bestRangedSpot`), `planEnemySteps`/`performEnemyStep`/`executeEnemyTurn`
    (synchronous fallback for tests), `reactionPromptsForStep` (PAM entering-reach; Sentinel
    ignores disengage; War Caster cantrip), `reactionPromptsAfterStep` (Hellish Rebuke),
    `playerMeleeReach` (fists = 1).
- `src/game/`:
  - `run.js` — `newRun` (resetHeroBaseline → applyHubGear → level to startLevel (Veteran's
    Manual=3) → clearPendingChoices → **FULLY READY block**), `levelUpParty`, pending chooser
    helpers, `rollTown`/`generateTownStock`, `buyTownItem`, `hireRecruit`,
    `transformIntoMindFlayer`, `doLongRest`, `rollTownEvent`/`bestForSkill`, `togglePrepared`,
    `activeFighters`/`toggleActive` (4 cap), `tradeGear`, `saveHubGear`/`applyHubGear`, `endRun`
    (wipes non-persistent inventory/trinkets/armorEnchant; resetHeroBaseline sets level=1,
    classLevel=1, feats=[], featChoices={}, featSaves=[], featSpells=[], featCantrips=[],
    featCasts={}, featCastAbility=null, gearBag=[], secondClass=null, transformed=null),
    `shortRestParty` (Durable min-heal), `SAVE_KEY`, memStore localStorage fallback.
  - `walk.js` — walkable scene state machine (`createWalk`, `addNpc`, `isWalkable`, `tryMove`,
    `npcNear`, `findWalkPath`, `findWalkPathToNpc`). **Footstep sound on successful `tryMove`**
    (sound workstream).
  - **`audio.js` — NEW (sound workstream):** Web Audio engine. `play(candidates, opts)` — candidate
    list, first file that exists wins (.ogg→.mp3→.wav), 404-cached as missing, silent no-op
    without window/AudioContext/fetch. Channels sfx/music/ambience → master. Throttle per slot
    (default 40ms, footsteps 95ms). Jitter (pitch), delay(ms), vol, rate, loop, fade.
    `setScene(screenName, locId, isBoss)` crossfades looping music/ambience (1.1s fades) — called
    from `ui.js screen()`. `sting()` = one-shot through music channel (victory/defeat).
    Semantic helpers: `footstep/footstepWalk/footstepCombat`, `weaponSwing/weaponHit`,
    `spellCast`, `grunt()` (grunt_1-3 random). `unlock()` (first gesture), `init()`,
    `muted()/toggleMute()/setVolume()/getVolume()`, `preloadCommon(screen, locId, isBoss)`,
    `slotCount()`. Prefs in `localStorage['avernus_audio']`; defaults master 0.9 / sfx 0.8 /
    music 0.5 / ambience 0.4. FADE_MS = 1.1. **Boot-order fix (v=50):** `resolveFile` waits on
    `waitForCtx()` before `ctx.decodeAudioData` — tracks/sounds fetched before the first user
    gesture (e.g. `setScene('title')` at boot) no longer throw on a null `ctx` and get
    permanently 404-cached as missing; `unlock()` flushes the waiters via `notifyCtxReady()`.
- `src/render/`:
  - `sprites.js` — `TILE_SIZE=28`, `SPRITE_W=20`, `SPRITE_H=24`; `UNIT_DISP_W = {tiny:18,
    small:21, medium:24, large:31, huge:35}`; `UNIT_ART_MAX_H` (18→1.6, 21→1.7, 24→1.8, 31→2.1,
    35→2.4 — was 3.2×, caused "wolf hat" bug); `UNIT_ART_RES=2`; `drawImageCover` (smooth when
    scale<0.75); `drawUnitArt` (bottom-anchored contain with trimBounds source rect); `drawTile`
    (3 layers: tiles/* art, objects/* art replaces procedural obstacle, hazard art overlays; border
    walls procedural unless wall art); sprite cache key includes artId; `_isArt/_hasArt/_dispW/_dispH`.
  - `assets.js` — `BASE='assets/'`; imageCache/pending/trimCache; `loadAsset` (cache-backs 404 as
    null, `onAssetsChanged` notifies live re-render); `assetStatus(path)`; `tileAssetPaths(locId,
    tile, loc)` with `pick()` primary (`loc.artId||locId`) vs `fallbackArtId`, house/wall special
    cases; `unitAssetPaths` uses `char.templateId||char.monsterId||char.id` (**no shape fallback**);
    `trimBounds` (alpha scan, 4M px cap, tainted-canvas tolerant); `preloadAll`/`preloadPaths`/
    `hasUncachedAssets` (manifest fetch).
- `src/ui.js` (~4200+ lines) — `screen()` (clears overlays + **ui/close sound if overlays were
  open** + **routes `Audio.setScene`**), `titleScreen` (primary long-press → `unlockDebugConsole()`;
  quick click → `enterHubWithArt()` with loading screen + progress bar, which also calls
  `Audio.preloadCommon('hub',...)`), `hubScreen/campScreen/townScreen` → `walkScene()` (D-pad/E
  interact/click auto-walk; **footstep on each auto-walk step**), `combatScreen`/`render`
  (painter's algorithm `sortedUnitsForRender`, popups `popupAge`, spell fx beams/proj/rings/cones),
  radial menus (`openRadial('root'|'actions'|'bonus')`, `closeRadial(silent)` — **open/close
  sounds**), `openSpellbook` (upcast `<select>`, long-press `showSpellDetail`, recast-hex row, recast-moonbeam row),
  `showInspectModal`, `buildEquipmentUI` (combat equip costs action via `doGearAction`; camp free +
  Give-to trade), `campfireSheetModal`, `openFeatPicker`/`buildFeatGrid`, `levelUpScreen`
  (**ui/levelup sound**), debug console (Tab; skip floor/win/heal/gold/shards/level up/clear/close),
  `victoryScreen` (**music/victory sting + items/chest_open + items/gold**), `defeatScreen`
  (**music/defeat sting**), `showOverlay(overlay)` helper (**ui/open sound** — used by ALL 20
  modal append sites), `sortedUnitsForRender`, `popupAge`, `openLineupOverlay`,
  `showReactionModal` + `driveEnemySteps`, `startCombat` (**combat/start sound**), `toast`.
  ⚠ **LESSON LEARNED:** never blanket-`sed` `document.body.appendChild(overlay)` → it rewrote the
  new `showOverlay` helper itself (infinite recursion). When sed-editing ui.js, always verify the
  helper body afterwards. The fix: `showOverlay(overlay) { document.body.appendChild(overlay); Audio.play('ui/open', ...); }`.

## 4. Assets (drop-in pipelines — the user supplies files)

### Art (`assets/`, user drops PNGs)
- `assets/manifest.json` (278 slots), `node tools/gen_manifest.js` regenerates.
- Folders: `assets/tiles|objects|units/` (e.g. `assets/units/goblin.png`). Drop-in loader replaces
  procedural art; missing = procedural fallback; 404s remembered (refresh to pick up new files).
- Master generation prompt: **`ASSET_PROMPT.md`** (every filename listed) — give this to the user
  if they need to (re)generate art.
- `assets/README.md` documents the slots.

### Sound (`assets/sounds/`, user drops audio files) — NEW
- **242 named slots** across 9 folders: `music/ ambience/ ui/ combat/ weapons/ spells/ footsteps/
  units/ items/`. `.ogg` preferred; `.mp3`/`.wav` also accepted.
- **`assets/sounds/README.md`** = the human drop-list (folder tree, formats, fallback chains,
  starter pack of 14 core files, the full 242-file list with ★core/·optional markers). This is the
  file to present when the user asks about sounds.
- `assets/sounds/manifest.json` = machine-readable (paths + descriptions + optional flags).
- Tooling: `node tools/gen_sound_manifest.js` (regenerate both), `node tools/check_sounds.mjs`
  (coverage report + orphan-file detection).
- Engine tries candidate chains: per-weapon → shared swing/hit by damage class → combat/hit_flesh;
  per-spell → damage-type → role (heal/buff/debuff/utility) → cast_generic; per-location footsteps
  → surface → generic; music per-location → generic, boss first.
- Sound triggers wired: all UI clicks/hovers/panel open-close, weapon swings/hits/misses/crits,
  every spell cast (players, enemies, scrolls, reactions), hex tick (delayed 1150ms, synced with
  popup), potion drink/throw + glass break (+fire/acid/radiant burst), footsteps (walk + combat,
  throttled), grunts (≥5 dmg hits), deaths, rages (roar), breath weapons (roar + element),
  wild shape (shapeshift), shove/fall/prone, hazards (fire/lava/brambles/grease/water), combat
  start, victory/defeat stings, level-up fanfare, loot chest + coins, equip/error sounds.

## 5. Completed Workstreams (chronological arc — all verified by tests)

1. **Founding spec**: hero creation (race/class/subclass/standard array), 3 random companions,
   permadeath + hero-death ends run, soul-shard hub shop (10 `persistent:true` relics), run items
   `persistent:false` (RUN badge, wiped at run end), terrain (high ground +1/level to-hit, +2 AC
   defend; low cover +2; hazards), 9 themed locations incl. Avernus (floor 6+), level-up every 2
   floors, loot after each floor (boss floors better), 12-floor win.
2. **Bugfixes**: New Hero crash (createTextNode); `HD undefined`; monster HP parser NaN; findPath
   partial-path clipping; `unitAc` monster branch; map round-wrap (`wrapped` flag); `CS.mode` stale
   'enemy' → dead clicks; inverted fire-bolt enemy validation; prepared-spells wipe of feat spells;
   ASI by total level → **by class level**; new-run hero starting damaged (FULLY READY block);
   multiclass double-leveling (pending-level consumption + classLevel split); meta-test troll
   stalemate via missing round wrap; Eldritch Blast 2d6→1d10/ray; hex missing on spell attacks;
   Misty Step fizzle (null-target guard); castSpell slot-spend in canCastSpell (upcasting).
3. **Systems**: long-press inspect modal; radial menu (green/orange/grey + int action economy);
   spellbook (inline dice, long-press dictionary for all ~101 spells, upcast selector with dice
   previews); floating damage numbers (type colors, immune/heal/miss, **sequential delayed popups**
   via popupAge/popupDelay); campfire sheets + level-up notifications + multiclass + subclass-at-3
   + prepared spells (cleric/druid/wizard) + equipment management (equip/unequip costs action in
   combat, free at camp, Give-to trading) + trade; reactions (OA prompts pausing enemy turns,
   Hellish Rebuke, War Caster cantrip, PAM entering-reach, Sentinel anti-disengage + freeze, auto
   enemy OAs); walkable hub/camp/town (Dante/Beatrice/Virgil; WASD/E/click-to-walk); town every 3
   floors (long rest, hire mercs, 9 biased shop types incl. rare mindflayer/baal, 18 skill-check
   events with ±1 buffs until long rest); lineup management (4 active); hub gear persistence via
   Virgil; debug console; 29 feats with real mechanics (GWM/SS toggles, PAM, Sentinel, War Caster,
   EA, HAM, Lucky, Charger, Mobile, Resilient, Magic Initiate/Fey/Shadow Touched free casts); hex
   recast ("Recast Hex" bonus action, no slot) + hex 1d6 necrotic on ANY attack roll as separate
   delayed event; feats/ASI by class level; wild shape (form modal, separate HP pool, sprites,
   revert).
4. **Art pipeline**: ASSET_PROMPT.md, manifest (278 slots), drop-in loader, cover-fit/trim/
   bottom-anchor/2× res/size-category display, bandit-art bug (templateId + cache key artId),
   walk-scene fallback tilesets (hub→town, camp→forest), loading screen (preloadAll, progress bar,
   enterHubWithArt gate), live re-render via onAssetsChanged.
5. **Sound system (NEWEST)**: everything in sections 3–4 above. Version bumped to v=39.

## 6. Key Timings / Constants (don't break these)

- Long-press threshold 550 ms; popup dur 1100; hex `popupDelay: 1150` (sound synced to it);
  enemy turn 480 ms delay + 200 ms step gap; debug console key `avernus_debug`.
- Damage popup colors (`POPUP_STYLES` in ui.js): fire `#ff6a2a`🔥, cold `#6ac2ff`❄,
  acid `#7ae05a`🧪, lightning `#ffe83c`⚡, thunder `#f0a848`💥, poison `#c87ae8`☠,
  radiant `#fff2a0`✨, necrotic `#a06ae8`💀, psychic `#f07ad8`🧠, force `#5ae0e8`💫,
  slashing `#e8e8f0`⚔, piercing `#c8d0e0`🗡, bludgeoning `#c8b898`⚒; miss `#d8d8e0`;
  heal `#6ae08a`💚; immune `#9a9aa8`.
- Action economy: 1 action + 1 bonus per turn; Action Surge `actionPoints += 1`; Haste +1 point &
  doubled move; Thief (rogue 3+) `bonusPoints = 2`.
- Death saves: 2 fails = death, 2 successes = stabilize at 1 HP; healing ends dying; all-down ends
  combat in defeat.
- 5e milestones: ASI/feat by CLASS level — base 4/8/12/16/19, fighter +6/14, rogue +10;
  `asiAtLevel(char, level, {primaryOnly|secondaryOnly})`.
- Audio: fade 1.1s; default vols master .9/sfx .8/music .5/ambience .4; footstep throttle 95ms.

## 7. Data Counts to Preserve (tests partially enforce these)

9 locations · 35 objects (OBSTACLES) · 38 monsters · 12 classes · 29 feats · 18 town events ·
10 shop items · 101 spells · 33 weapons + fists · **242 sound slots** · 278 art slots.

## 8. Deploy Ritual (EVERY ship — never skip)

1. Fix code.
2. Run the **full battery** (below) — all must exit 0. Reinstall jsdom first if the suites fail
   with `ERR_MODULE_NOT_FOUND: Cannot find package 'jsdom'` → `npm install jsdom@24 --no-audit
   --no-fund` (jsdom does NOT persist across turns; this is expected nearly every turn).
3. Bump `index.html` version stamp (`?v=N` → `?v=N+1`). Currently v=72 → next is v=73.
4. `node tools/build.js` (regenerates dist/; it also runs a 40-battle headless sim).
5. Restart server if dead (server processes do NOT persist across turns): use the process tool,
   cwd `/home/user/avernus-descent`, command `node tools/serve.js`, port 8080. Kill old:
   `pkill -f "tools/serve.js"` if it's stale (it can be stale because serve.js code changes — e.g.
   MIME map — require a restart).
6. Verify: `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8080/index.html` → 200.
7. Reply with root-cause + "what changed" bullets + **hard-refresh (Ctrl+Shift+R)** reminder.

### Full test battery (29 suites)
```bash
cd /home/user/avernus-descent
fails=0; for t in meta_test dom_test flow_test inspect_test radial_test economy_test spellbook_test popup_test reaction_test campfire_test features_test console_test fixes_test spellfx_test gear_test walk_test sheetclick_test feats_test asset_test loading_test layering_test hex_test sounds_test moonbeam_test projectile_test hide_test breath_test playermove_test; do node tools/$t.mjs >/tmp/t_out.txt 2>&1; c=$?; if [ $c -ne 0 ]; then fails=$((fails+1)); echo "FAIL $t"; grep -v "scrollTo\|not-implemented\|at \|module.exports" /tmp/t_out.txt | tail -4; fi; done; node tools/headless.js >/tmp/h_out.txt 2>&1; hc=$?; echo "29 suites: $fails failures · headless exit $hc"
```
(jsdom suites print harmless `window.scrollTo` not-implemented warnings — ignore those; only exit
codes matter. Do NOT run suites through `headless.js` — that file is its own suite.)

## 9. Known Pitfalls & Lessons (avoid re-learning)

- jsdom doesn't persist across turns (see ritual).
- Server doesn't persist across turns (see ritual). Also kill stale servers before starting a new
  one, or serve.js changes won't be live.
- `screen()` in ui.js is the single choke point for music routing — any new screen gets music for
  free; overlay screens return `null` from `sceneSoundtrack` and keep current music.
- Audio engine is fully no-op safe in node/tests (no window/fetch/AudioContext) — never let an
  audio call throw outside `audioAvailable()` guards.
- `weapons/{id}` slot exists for every WEAPONS key + `fists`; per-spell slot exists for all 101
  spells; per-location footsteps/music/ambience slots exist for all 9 locations. Tests enforce
  these — if you add a weapon/spell/location, add its sound slot (the registry generates them
  automatically from data files, so just regenerate the manifest).
- `spells/heal` is BOTH the level-6 Heal spell's slot and the shared heal fallback — shared
  fallback slots are registered BEFORE per-spell slots so the per-spell description wins; chains
  are deduped.
- Blanket sed edits on ui.js are dangerous (see showOverlay recursion incident).
- The user hard-refreshes after every ship; they WILL report stale-UI bugs if the cache bump or
  server restart was missed.
- **Never blanket-sed `document.body.appendChild(overlay)` in `ui.js`** (showOverlay recursion).
- `jsdom@24` must be reinstalled with `--no-audit --no-fund` when suites fail to find it.
- Node 22: `globalThis.navigator = …` throws (navigator is a getter). Test harnesses use
  `Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true })`.
- Parallel edits + truncating leftover `scheduleSpellFx` garbage in `combat_actions.js` has
  overwritten in-flight inserts. After any truncate, re-verify `tryHide`/`scheduleWeaponFx` still
  exist after `log()`. File was corrupted twice with duplicate `scheduleSpellFx` + leftover
  `case 'toll_the_dead'` after the first `return combat;}`. Cut at first complete scheduleSpellFx end.
- `skillMod` needs `char.skills` / `char.skillExpertise` (PCs have them). `stealthBonusFor` try/catches.
- Hide tests: a **single** pillar at (6,5) leaks LOS to (3,4). Use `wallColumn` of pillars at x=6,
  y=1..h-2. Enemy-spot test: teleport foe to (4,6) **and set `moveRemaining`**, then step to (4,5).
- Attack-reveal must run **before** miss/fumble early returns.
- `performAction` attack: `const target = (action.aim && action.targetId == null) ? null : combat.units.find(...)`
  — **do not** use `action.targetId ? find` because `features_test` passes `targetId: enemy.id` when
  `enemy.id` is undefined (legacy find).
- UI attack click must still allow destroyable objects: `!unitHere && range > 1 && tile.maxHp` →
  `{ type:'attack', aim:{x,y}, opts:{weaponId, aim} }`. This was once dropped from `ui.js` and had
  to be restored.
- Ember / jsdom styles: `element.style.setProperty` is not a function — use `setAttribute('style', ...)`.
- **GitHub push needs a fine-grained PAT with Contents = Read and write** on
  `Foodpapi/Avernus-Descent`. Administration permission is NOT git write. Do not store tokens in
  the repo, CONTEXT_LOG, or git remotes. Tokens pasted in chat should be revoked after use.
- Do not break title-screen buttons (Continue / New Hero / long-press debug / How to Play / reset).

## 10. Current State / Next Steps

- **Where we are:** **v=56** — combat log now prints every initiative roll (d20 + DEX + bonuses) at
  the start of each floor and auto-scrolls to the newest line (see section 10.5). Previous: **v=55** —
  Magic Missile darts are guided: they no longer get intercepted by a
  body/object on the line (per 5e RAW) and visibly curve around whatever stands between caster and
  the chosen target (see section 10.4). Previous: v=54 object art floats at true aspect, bilinearly
  smoothed (section 10.3).
  The user dropped `assets/sounds/music/title.mp3`; SFX played but the title track stayed
  silent. Cause: `titleScreen()` → `screen('title')` → `Audio.setScene('title')` runs at boot,
  BEFORE the AudioContext exists (it is created on the first gesture). The old
  `resolveFile` called `ctx.decodeAudioData(ab)` with `ctx === null`, the TypeError was caught
  and `music/title.mp3` was added to the `missing` set forever; the loop never retried after
  `unlock()`. SFX "worked" because they are all triggered after the first gesture. Fix: decode
  now awaits `waitForCtx()` and `unlock()` flushes waiters; `tools/sounds_test.mjs` section 7
  regression-tests boot-before-gesture → decode+start after unlock (26 suites + headless green).
  Also flagged by `check_sounds.mjs`: `music/title2.mp3` is an **orphan** (no `music/title2`
  slot) — user likely dropped a second copy; play it by renaming to `title.mp3`, otherwise
  ignore/delete. Other orphan spell files: `chilling_touch` (slot is `chill_touch`),
  `hex uncut` (space in name), `thornwhip` (`thorn_whip`), `thunderclap` (no slot).
- **Race skins v=49 (loading priority):** `unitAssetPaths` in `src/render/assets.js` now tries,
  in order, for a player character: (1) `units/race_{family}_{subrace}_{class}.png` (per-subrace
  skin, only when the lineage differs from the family), (2) `units/race_{family}_{class}.png`
  (family skin), (3) `units/class_{class}.png` (class sprite), (4) procedural placeholder (drawn
  by the caller when no art loads). {family} is the race FAMILY token (human/elf/dwarf/halfling/
  halfelf/half_orc/tiefling/gnome/dragonborn) and {subrace} is the specific lineage id (e.g.
  `wood_elf`, `mountain_dwarf`, `dragonborn_black`, `tiefling_baalzebul`, `human_variant`).
  Example: a wood-elf fighter tries `race_elf_wood_elf_fighter.png` → `race_elf_fighter.png` →
  `class_fighter.png`. Subrace slots are intentionally NOT in the manifest yet (so the loading
  screen doesn't 404-load ~100 missing files); the drop-in loader picks them up lazily on first
  draw. Regenerate the manifest later if you want them preloaded. (v=48 established the family
  skin decoupling from `char.raceId`; v=49 adds the per-subrace layer on top.)
- **GitHub (this chat, 2026-08-19):** https://github.com/Foodpapi/Avernus-Descent is live.
  Workspace has `.git` tracking `origin/main`. Shipped commit:
  **`65d5f03` — Add full game source through v=44**.
  Earlier GitHub only had a web upload of root docs plus an accidental empty `node` file. That
  commit added `src/`, `tools/`, `assets/` (incl. title art), `.gitignore`, deleted `node`, and
  made `start.bat` launch `node tools/serve.js`.
  **This CONTEXT_LOG update is local only** — it is *not* in `65d5f03`. Push later if the user
  wants GitHub in sync (Contents: Read and write PAT; never store the token).
- **Hide / LOS (v=44) + racial hide + hearing (v=45):** PHB: you can't hide from a creature that
  can see you clearly. Moving does **not** break Hide unless a foe can now see or hear you.
  Attacking gives away position **hit or miss**. Hide fails if `whoCanSee` is non-empty (unless
  invisible). Failed Hide still spends the action. Stealth is `d20 + skillMod(Stealth)` (armor
  stealth disad, Boots of Elvenkind adv, Pass without Trace +10, Halfling Lucky reroll 1s);
  stored as `u.stealthScore`. Hidden = `u.hidden` plus status `{id:'hidden', name:'Hidden', rounds:99}`.
  After each `moveUnit` step: re-check every hidden unit for visual *or* hearing detection.
  Rogue **classLevel >= 2**: Cunning Action Hide via `performAction({ type:'hide', asBonus:true })`.
  While the current player is hidden, `drawEnemySight` paints a strong red hatch on
  `sightOverlayTiles` (every living enemy's visual cone, clipped to discovered/visible tiles — ducking
  behind a wall no longer erases the overlay). Hider sprite is ghosted at 0.55 alpha; a green ring
  means unseen, amber means in-cone but still hidden (racial), red means clearly seen. HUD banner
  explains the overlay. `STATUS_DESCRIPTIONS.hidden` in `src/data/features.js`. `canSee` wraps
  `observerCanSeeTile`. Do **not** treat whole-floor `combat.darkness` as a hard fail (game already
  models dim as reduced `u.vision`). Tests: `tools/hide_test.mjs` (incl. test 15 overlay).
- **Naturally Stealthy (v=45):** Halfling (`naturallyStealthy: true`). Can hide when a living
  creature at least one size larger is adjacent **and** at least as close to the observer as the
  hider is. `whoCanSee` / `seesClearly` honor this, so they stay hidden while the body remains
  between them and the watcher. A human standing next to an ally still cannot hide.
- **Mask of the Wild (v=45):** New **Wood Elf** race (`wood_elf`, +2 DEX +1 WIS, speed 35,
  `maskOfTheWild: true`). Can hide when lightly obscured by natural phenomena: adjacent/on
  `natural:true` obstacles (tree/bush/log/stump/vine/mushroom/flower), brambles, fog, or smoke.
  Existing Elf renamed **High Elf** (id stays `elf`).
- **Hearing / Passive Perception (v=45):** Hide DC is each foe's Passive Perception
  (`10 + Perception`; Observant +5 to **passive only** — RAW, not the old +1 to the active check;
  monster `keen_senses` +5). Stealth >= PP stays hidden; PP > Stealth hears you within
  `HEARING_RANGE` 12 tiles (60 ft), even through walls. Deafened observers cannot hear. Failed
  hide due to hearing is logged; walking into earshot of a high-PP foe reveals you without LOS.
- **Weapon projectiles (v=44):** `scheduleWeaponFx` in `combat_actions.js`: `kind:'arrow'` if
  `weapon.range` starts with `ranged`, else `kind:'thrown'` if thrown property. Colors `#e8d8a0` /
  `#c8a070`. Dur 380 / 460. Called from `weaponAttack`, `useItem` throw, `monsterAttack` ranged.
  UI `drawSpellFx` `case 'proj'`: if `f.kind === 'arrow'|'thrown'`, draw an oriented shaft +
  fletching instead of the spell orb.
- **Title screen (v=42):** Full-bleed `assets/ui/title_screen.png` + veil + ember motes + gold gradient wordmark. Existing title buttons (Continue / New Hero, long-press debug unlock, How to Play, reset) are unchanged — only restyled.
- **Projectiles / objects (v=43):** Ranged weapons, thrown weapons (dist > 1), thrown items, spell attacks, magic missile, and AoE-on-a-path now hit the first living body or blocking object (friendly fire). Mental/save spells (Hex, Hold Person, Sacred Flame, Vicious Mockery, Toll the Dead) are not projectiles. Destroyable objects stamp HP from `OBSTACLES`, have material resist/vuln/immune, sized HP bars, and inspect details. Walls/rifts/cliffs/flowers stay special-cased. AI skips shots that would hit an ally or object first. Tests: `tools/projectile_test.mjs`.
- **Moonbeam recast (v=40/v=41):** While concentrating, **Recast Moonbeam** is an action with
  **no spell slot**. Moves the beam up to 12 tiles (60 ft). Newly covered creatures take the
  radiant save. v=41 adds the same hover AoE circle (plus tile fill) the first cast uses.
  Engine: `recastMoonbeam` + `MOONBEAM_MOVE_TILES`; turn action `recast_moonbeam`; UI row +
  `drawAimOverlay` recast branch. Tests: `tools/moonbeam_test.mjs`.
- **Not implemented yet:** Halfling Naturally Stealthy / wood-elf Mask of the Wild (races.js
  doesn't have those feature texts). Hearing / Passive Perception contested hide (only visual LOS
  spotting). Whole-floor darkness is still reduced vision, not full heavily-obscured vs
  non-darkvision.
- **Expected next requests:** play-test bugs (exact tile coords / spells / classes), polish, sound
  or art drops, or class features for rogue/ranger. Follow the ritual + conventions. Next cache
  stamp is **v=57**.
- **When the user drops sound files:** run `node tools/check_sounds.mjs` to confirm coverage;
  remind them to hard-refresh so the 404 cache clears.
- **End of every workstream:** update THIS file (date + version bump + what changed), then ship.
  If they want GitHub updated too, commit + push (Contents write PAT; never commit secrets).

## 10.1 Reliability pass — v=52 (2026-08-22)

- **Root cause found:** the Breath Weapon update corrected `WARLOCK_SLOTS` into the natural 5e shape (one entry per spell level), but existing consumers treated `pactSlots.length` as the number of slots. A level-1 warlock therefore had the correct one slot by coincidence while higher-level warlocks could incorrectly receive only one cast. All slot availability, spending, smite, and UI checks now total the slots’ `max` values instead.
- **Dragon’s Breath is now usable:** its concentration-backed status exposes the same cone action to any affected creature, is reusable each round without consuming a dragonborn’s racial breath, uses the casting spell’s stored DC/damage/element, and is removed immediately when concentration ends. The racial breath remains once per floor and uses its CON-based RAW DC.
- **Test health:** repaired the Hex regression test’s shared, exhausted pact-slot fixture so `npm test` is green again. The default test script now executes every checked-in regression suite, including art/loading/LOS/projectiles/moonbeam and Breath Weapon.
- **Cache stamp:** `index.html` now requests `src/main.js?v=52`; hard-refresh after deploying.

## 10.2 Paced combat movement — v=53 (2026-08-22)

- Player-directed movement during combat is now queued as **one tile every 150 ms** instead of applying the full clicked path immediately. Each square visibly resolves its movement cost, footstep, hazard effects (including grease/prone), hidden-state reveal, and opportunity attack before the next begins.
- The input state is locked as `moving` while the path resolves, then returns to the normal action radial. Combat-ending state clears the pending movement timer.
- Teleport spells (including **Misty Step**) still use their normal immediate teleport behavior; only standard walking is paced.
- Cache stamp is now **v=53**.

## 10.3 Object art floats at true aspect, bilinearly smoothed — v=54 (2026-08-23)

- Object art (`boulder`, `arch`, `fountain`, `hearth`, `sarcophagus`, `rift`, etc.) was being crushed into a 28×28 tile canvas and then upscaled to ~56×56 on screen, making the user's 1600×1600 source PNGs look pixelated.
- Now, object art is rendered into a **2× internal canvas at its TRUE aspect ratio** (mirroring the unit-art system), bottom-anchored to the tile, and **bilinearly smoothed**. The combat `render()` and `renderWalk()` both read `_objSprite` off the base tile canvas and composite it on top with `imageSmoothingEnabled = true`.
- **Display widths** are sized by visual prominence (same shape as `UNIT_DISP_W`): small clutter ~20px, ordinary props ~28–34px, major landmarks ~40–50px (`arch=50, fountain=46, hearth=44, boulder=40, table=30`, etc.). `OBJECT_ART_MAX_H` (size-aware height caps) so adjacent-row objects don't totem-stack.
- Cache stamp is now **v=54**.

## 10.4 Magic Missile darts are guided — v=55 (2026-08-23)

- **Rules check (user asked):** PHB/SRD Magic Missile: "Each dart deals 1d4+1 force damage to a target of your choice that you can see within range. **A dart hits the target you chose**." No attack roll, no save, and no interception — the darts curve through the air. The user was RIGHT: the v=43 "first body/object on the flight path" interception (friendly fire included) must NOT apply to Magic Missile.
- **Root cause:** `isProjectileSpell` in `src/5e/combat_actions.js` returned true for `sp.fx === 'magic_missile'`, so `castSpell` ran it through `interceptProjectile` and the darts got redirected to / spent on whatever stood between caster and the chosen target.
- **Changes:**
  - `isProjectileSpell` no longer treats Magic Missile as a projectile (weapon projectiles, ray spells, and thrown AoE are unchanged — they still intercept).
  - New `missilePath(combat, from, to)` in `src/5e/combat.js`: if the straight line is clear it returns the 2 endpoints; otherwise an 8-directional BFS computes a short detour avoiding every OTHER living creature (ally or foe), projectile-blocking objects, and magical walls (stone_wall/wall). Collinear points are pruned; if no path exists or the detour is >40 edges / >3×Manhattan+6, it falls back to the straight line (the darts still hit — they're magic, they fly straight in that case).
  - `scheduleSpellFx` attaches `path: missilePath(...)` to the Magic Missile `proj` FX. `drawSpellFx` `case 'proj'` in `src/ui.js` now travels along any stored polyline (piecewise-length lerp) and paints a faint dashed guide of the remaining route behind the dart.
  - Aim preview: aiming Magic Missile now shows a dashed cyan **guided path** (new `drawMissileGuide`) curving around anything in the way, with the reticle on the chosen target — instead of the straight skill-shot line.
  - `castSpell` Magic Missile branch gained a null/dead-target fizzle guard (consistent with the Misty Step null-target guard).
  - Copy updates: How to Play projectile paragraph, `spellMechanicsLines` for Magic Missile, and the spell `desc` in `src/data/spells.js` now say the darts curve around whatever stands in the way.
- **Tests:** `tools/projectile_test.mjs` sections 11–12: darts hit the chosen target while an ally + crate (section 11) or an enemy (section 12) stands in the line — no friendly fire, no object damage, no intercept log, and the FX path starts at the caster, ends at the target, and avoids the bodies on the line; a clear line stays a straight 2-point path. Full battery green (29 suites + headless).
- Cache stamp is now **v=55**.

## 10.5 Combat log: initiative rolls + auto-scroll — v=56 (2026-08-23)

- The right-hand combat log showed turn-by-turn action but never the Dexterity checks that set
  turn order, and `buildHud` rebuilt `.hud-log` from scratch at `scrollTop = 0`, so new lines
  piled up off-screen at the bottom.
- **Changes:**
  - `spawnEncounter` now records each unit's d20, DEX mod, Alert (+5), Banner of Dawn (+3, party
    only), and town initiative blessings, then writes them to `combat.log` in turn order:
    `Name — 17 (14 + 3 DEX + 5 Alert)`. A floor banner and `Turn order: A → B → C` wrap the block.
    Surprise still appends the existing AMBUSH line after that.
  - Banner of Dawn no longer leaked onto enemy rolls (item text is party-only).
  - `buildHud` styles those lines (`.log-init` gold, `.log-warn` for ambush) and pins
    `.hud-log` to `scrollHeight` on every rebuild (sync + rAF) so the newest event is always visible.
- **Tests:** `tools/fixes_test.mjs` section 5 — every unit has a breakdown line matching
  `u.initiative`; Alert/Banner/blessing appear on the hero and not on enemies; the HUD log
  contains the header and `scrollTop` is pinned to the bottom.
- Cache stamp is now **v=56**.

## 10.6 Optimization & correctness sweep — v=57 (2026-12-23)

- **Engine hot paths (same results, much less CPU):**
  - `findPath` now flattens terrain into reusable typed arrays and runs a Dial bucket queue
    instead of `sort()` + `shift()` + `Map` per call. Partial-path clipping, neighbour order and
    occupied-target semantics are unchanged.
  - `isPassable`, `hasLOS` and `firstProjectileBlocker` use indexed loops and allocate nothing
    per step.
  - `updateVision` caches per combat: terrain snapshot + party roster/positions/vision. No-op
    calls do nothing, only party movement rescan (enemy moves cannot change party vision).
  - `headless.js` benchmark: ~4.4–4.8 s → ~1.6–1.8 s for the same 10W/30L outcome.
  - `deepClone` is a fast structural clone (JSON-equivalent fallback for exotic objects),
    4.3× faster on monster templates; monster HP dice strings are parsed once.
- **UI / render:** canvas backing store is only resized when dimensions actually change (a
  `width` write resets the whole 2d context); `computeReachable` uses a bucket queue instead of
  sorting the frontier; hover redraws are skipped when the tile did not change; `npcNear()` is
  computed once per walk render; duplicate `wild_shape` metadata key removed.
- **Lifecycle:** `screen()` clears combat/walk timers and settles the reaction-modal promise, so
  an enemy turn can no longer run against a torn-down screen or hang forever; auto-walk timer is
  cancelled on screen change; the player step driver no longer scheduled each hop twice.
- **Audio:** `play()` / `sting()` now actually walk their candidate fallback chains (previously
  only the first slot was tried); volume 0 reports 0 instead of 1; `setVolume` rejects NaN.
- **Rules / run correctness:** multiclass HP is included in `computeMaxHp`; spent spell/pact
  slots and the prepared list survive level-up rebuilds; resources are not refilled by
  level-up/subclass/feat; feat casts bypass the prepared check; half-casters have no spell level
  at class level 1; wild-shape AC/speed apply only while shaped (long rest no longer leaks beast
  AC); ranger keeps its bow (no forced rapier); fighter/paladin DEX builds get a rapier; the
  Mind Flayer +20 HP is part of `computeMaxHp` instead of a transient add; town event data is
  cloned instead of mutated; the town HP blessing is not double-counted; `buyTownItem` can no
  longer charge NaN; `tradeGear` clamps HP; `doLongRest` ends buffs before healing;
  `resetHeroBaseline` clears wild shape/save bonus/temp HP and restores base skills;
  `togglePrepared` / `applyPendingSpell` validate input; `ord(11..13)` is correct.
- **Data:** stale `shield_of_faith` filter removed; `spellSlotsAt` / `pactSlotsAt` tolerate
  out-of-range levels instead of throwing.
- **Tooling:** `sounds_test` now generates the manifest/README into a temp dir (`--out`), so the
  suite no longer rewrites tracked files; `check_hd` follows the subrace → class flow and passes;
  `races_test` + `check_hd` are part of `npm test` (31 suites + headless); `breath_test` exits
  non-zero on `*** BUG`; `serve.js` guards `decodeURIComponent`, uses `path.relative` for
  traversal containment, streams files with Content-Length and only allows GET/HEAD;
  `build.js` skips dev-only previews, unit preview sheets and the raw sound zip.
- **Cleanup:** removed the tracked stale patch `01a02a66-fd10-75b4-ba04-1883de44d1c5.patch`
  (a duplicate of the already-merged breath-weapon work).
- **Cache stamp:** `index.html` now requests `src/main.js?v=57`; hard-refresh after deploying.

## 10.7 Character-creation portraits — v=58 (2026-12-23)

- The race, subrace, class and specialization cards on the creation screen now show portrait
  art instead of text-only boxes. It reuses the existing unit art: `units/race_{family}_fighter.png`
  for races (9 families) and `units/class_{class}.png` for classes (12 classes); no new assets or
  dependencies.
- The raw PNGs are multi-megapixel images with huge transparent padding, so `portraitCanvas()`
  in `src/render/sprites.js` downscales to a small scratch canvas first, trims the alpha bounds,
  and draws the result at 2× resolution with the same aspect-preserving, bottom-anchored logic as
  combat sprites. `cardArt()` in `src/ui.js` is decorative (`aria-hidden`), loads the image, and
  silently drops the frame if the art is missing or canvas is unavailable.
- Styling in `style.css`: framed portrait area with an ember radial gradient and inner vignette,
  hover zoom, gold glow on the selected card, and a `prefers-reduced-motion` fallback.
- Full battery green (31 suites + headless). Cache stamp is now **v=58**; hard-refresh to see it.

## 10.8 BG3-style 2D appearance editor — v=59 (2026-12-23)

- **New module `src/render/appearance.js`:** a layered paper-doll portrait renderer (skin, eyes,
  eye shape, face shape, nose, body type, height, facial hair, horns, hair) drawn with plain
  canvas paths in a fixed 220×300 design space. Race-specific data drives skin palettes, ear
  shapes, scales, tusks, beard/horn availability and the hair label (dragonborn grow crests).
- **972 generated hairstyles** (108 per race × 9 races), not a downloaded pack: each style is a
  base silhouette (crop, bob, long, waves, ponytail, twin tails, bun, topknot, braids, mohawk,
  curls, side-swept) crossed with 9 variants (bangs, length, volume, braid/beads/ornament), with
  race-specific catalogs and stable ids. No external assets or licensing needed.
- **Creation screen:** a “visage” strip under the step pills shows a live mini portrait and a
  summary; **✨ Customize Appearance** opens the mirror overlay with a large live preview,
  randomize/reset, colour swatches, shape chips, and a 108-style thumbnail gallery per race.
  The chosen appearance is stored on the hero (`hero.appearance`) and survives run resets.
- **Styling:** new look-strip/mirror CSS, scrollable option columns, selected-state glows,
  responsive single-column layout under 760 px.
- **Tests:** new `tools/appearance_test.mjs` (catalog integrity for every race, portrait draw
  smoke test, full mirror flow and persistence) is part of `npm test`; full battery green
  (32 suites + headless). Cache stamp is **v=59**; hard-refresh to see it.

## 10.9 Anime (Toriyama-inspired) portrait pass — v=60 (2026-12-23)

- Reworked the procedural portrait renderer in `src/render/appearance.js` toward a
  Dragon Ball / Chrono Trigger feel: bold ink outlines on face, hair, horns and body; large
  expressive eyes with layered irises, thick tapered upper lids, outer lash tips, lower lids,
  creases and two catchlights; tapered expressive brows; a small anime nose wedge + bridge
  highlight; a wide confident smirk with lower-lip tone.
- Cel shading: a hard-edged shadow on the lit-from-top-left side of the face, forehead/cheek
  highlight, neck shadow, fabric folds and shoulder highlights.
- Hair: the cap silhouette is now a jagged clump-by-clump dome (more spikes with volume),
  with clipped inner strand lines and a glossy highlight band. Chunkier bangs come from the
  hairline shape itself rather than scratchy overlaid strokes.
- All 972 style combinations benefit; no new assets or dependencies.
- Full battery green (32 suites + headless). Cache stamp is **v=60**; hard-refresh.

## 10.10 Pre-made hair sprites (DiceBear Lorelei, CC0) — v=61 (2026-12-23)

- Spriters Resource is unreachable from this environment (Cloudflare challenge in curl, the
  in-app browser and the user's Brave; the Internet Archive is offline), and the only reachable
  hair pack on OpenGameArt was 16×18 pixel art that does not fit the portrait style.
- Replaced with an accessible, properly licensed source: **DiceBear "Lorelei"** hair by Lisa
  Wischofsky (design CC0 1.0) / DiceBear code (MIT). 48 pre-made vector hair variants were
  extracted from the source into `src/render/lorelei_hair.js` (geometry only; recolored at draw
  time), with a provenance/license header.
- `src/render/appearance.js` now appends the 48 sprites to every race's catalog (156 styles per
  race, 1404 total) and renders them with `Path2D` through the same back/front layering as the
  procedural hair. Alignment is head-relative (`premadeTransform`), so the same code works for
  the full portrait and the gallery thumbnails; environments without `Path2D` (jsdom) simply
  skip the sprite layer.
- Full battery green (32 suites + headless). Cache stamp is **v=61**; hard-refresh.

## 10.11 MapleStory hair sheet replaces the generated styles — v=62 (2026-12-23)

- The user supplied a MapleStory hair sheet at `src/data/mshair.png` (835×1726, 10×21 grid,
  206 sprites). `src/render/mshair.js` slices it at runtime: each cell is copied to an
  offscreen canvas, the blue grid and the baked-in face/neck skin are keyed out (plus a 2px
  dilation to remove the face outline), and the hair is cached per cell.
- Sprites are aligned to our portrait head by mapping the sheet's face oval width onto our head
  width, so the hole in the hair sits exactly over our face at any size (portrait and gallery
  thumbnails). Hair recolouring uses a canvas `color` blend masked back to the hair alpha, so
  the sheet's shading survives while the chosen hair colour applies.
- **All procedural hair styles were removed** (`HAIR_BASES`/`HAIR_VARIANTS`, the lock/cap
  drawing code) together with the temporary DiceBear Lorelei set; the catalog is now the 206
  sheet styles per race (1854 total). The appearance editor, race-specific options and the rest
  of the paper doll are unchanged.
- Degrades gracefully where canvas pixel access or image loading is unavailable (jsdom):
  the hair layer is skipped and the head/face still draws.
- Full battery green (32 suites + headless). Cache stamp is **v=62**; hard-refresh.

## 10.12 Full MapleStory chibi avatar — v=63 (2026-12-23)

- **New asset pipeline:** `Body.zip` was extracted to `assets/body/` (221 white,
  recolourable body parts: heads, torsos+legs, arms). `src/render/avatar.js` assembles them into
  three body presets (Slim/Average/Broad) by anchoring the head to the shared face oval and
  stacking the torso and mirrored arms; the white parts are recoloured with a multiply blend so
  shading and outlines survive any skin tone.
- **All layers now come from the supplied sheets:** eyes (150 pairs), outfits (tops, bottoms,
  shoes from the 10-column sheet) and hair (206) are drawn in the same character frame, with the
  baked-in blue grid borders keyed out. Hair recolouring still uses the colour blend.
- **Appearance editor rebuilt:** body type, skin tone, eye gallery, hair gallery, hair colour,
  and top/bottom/shoes galleries. The old procedural face shape/nose/height/facial hair/horns
  controls were removed along with their drawing code; the portrait is now a full-body chibi in
  the style of the reference art.
- **Performance:** 400+ gallery thumbnails are painted lazily with IntersectionObserver, so
  opening the mirror no longer blocks the main thread for seconds.
- `src/data/build.png` is an unrelated isometric room sheet and was left untouched; build output
  skips `src/data/*.zip` and the reference images.
- Full battery green (32 suites + headless). Cache stamp is **v=63**; hard-refresh.

## 10.13 Avatar body-part and feature alignment fixes — v=64 (2026-12-23)

- **Root cause:** the other-AI rework of `src/render/avatar.js` (v=63) assembled the MapleStory chibi with two alignment bugs. (1) The arm sprite is a left arm (shoulder on the left of the sprite, hand to the right), but `drawBody` mirrored the viewer's-right arm and drew the viewer's-left arm normal, then anchored both by the hand instead of the shoulder — so both arms attached backwards (hand at the torso, shoulder floating outward) and left/right were swapped. (2) `LAYER.eyes` drew the eye cell at `dx: 1`, landing the eyes at `~31` vs the face center `42` — about 11 px up-and-left of the face.
- **Changes:**
  - `drawBody` arms: anchor each arm at its shoulder point on the torso; the viewer's-right side (character's left arm) is drawn normal and the viewer's-left side (character's right arm) is mirrored, so both shoulders sit on the torso and both hands extend outward.
  - `LAYER.eyes`: `dx` moved from `1` to `12` so eye content centers on the face (centroid now `41.9` vs face center `42`, offset `-0.1` instead of `-11.1`).
  - Hair is unchanged: `drawMsHair` already aligns the hair's baked-in face oval to the head's face at `FACE`, so it was centered; the perceived hair drift was the misplaced eyes.
- **Verification:** `npm test` exit 0 (32 suites + headless, same 10W/30L report); `node tools/build.js` OK. Cache stamp bumped to **v=64**; hard-refresh to see it.

## 10.14 MapleStory rig rebuilt from measured offsets — v=65 (2026-12-23)

- **How it was measured:** the user's in-game character screenshot is a clean 3x upscale, so its
  native pixels were recovered and the `assets/body` sprites matched against its black outline.
  It is the `stand1` pose: head 024, torso 116 at (+6,+33) and arm 115 at (+24,+35) from the head
  sprite's top-left (arm outline matches 100%). Slim/Broad use the other two stand1 frames
  (114+113, 118+117).
- **Root causes of v=63/64 misalignment:** (1) sheets were sliced at `width / 10` = 83.5 px, but the
  real grid is 78 px cells on an 83x82 pitch with a 5/4 px border, so art drifted up to 5 px across
  a row; (2) torso/arm parts came from walk and attack poses, plus a mirrored arm that no MapleStory
  pose has (the far hand is part of the torso sprite); (3) hair was aligned to the visible face
  opening, not the skull; (4) the eye sheet is zoomed in more than the hair sheet (0.37 vs 0.66);
  (5) outfits are inventory icons and need fitting per item by bounding box; (6) the "shoes" list
  held robes, a stick and empty cells, and "bottoms" held a shoe.
- **Now:** `avatar.js` composes in native MapleStory pixels (`BODY_PRESETS`, `RIG`, `HAIR_FIT`) into
  a 2x buffer and scales it without smoothing. Layer order: back hair, torso, arm, bottom, shoes,
  top, hands, head, face, front hair. Long hair passes behind the body. Robes (cells 124-131) moved
  to the Top gallery and hide the bottoms.
- **Colour:** skin shading is warm rather than grey; hair colour remaps the black sheet's brightness
  so blonde/silver/etc. are actually visible, and ribbons/flowers keep their own colours.
- The creation strip and mirror now repaint when sheets finish loading (they could stay blank).
- `tools/appearance_test.mjs` asserts the grid, rig anchors and outfit groups. Cache stamp **v=65**.

## 10.15 Consistent anti-aliasing on the avatar — v=66 (2026-12-23)

- **Root cause:** body parts are 1:1 pixel art drawn with nearest-neighbour scaling, while the
  hair/face/outfit sheets hold 1.5-3 source pixels per native pixel with feathered edges; the whole
  frame then went through a 2x buffer that was also enlarged without smoothing.
- **Fix:** `smoothSprite()` in `avatar.js` rebuilds each body part at 4x: silhouette and ink lines
  are blurred and thresholded separately (stair-steps become curves with a soft edge, and the
  outline thins to match the hair's), and shading is blended. The low-res buffer is gone: every
  layer is drawn once, smoothed, at output resolution (supersedes that part of 10.14).
- Hands are cut out as closed sprites before smoothing (`nearHand`, `farHand`) so they have no
  square clip edges over clothes; sleeveless tops show the whole arm.
- `mshair.js`: feathered hairline and neck cut-out, removed jaw specks, and the behind-the-neck
  fill only applies to hair that really runs past the chin.
- Head keying is stricter (warm skin only), so pale hair (style 121) and white streaks survive; bald
  styles draw no hair; the baked forehead shine is removed so it no longer shows on dark skin.
- Cache stamp **v=66**.

## 10.16 Full body under the clothes, ±10% builds — v=67 (2026-12-23)

- **Root cause:** `compose()` skipped the arm sprite under sleeved tops and re-drew only closed-off
  hand cut-outs in front, so dressed characters had floating hands and no arms.
- **Now** the complete `stand1` body (`BODY` in `avatar.js`, re-verified against a second in-game
  screenshot: head and arm outlines match 100%) is always drawn, then bottoms, shoes and top on it.
  Each arm comes out in front of the garment below its cuff; `cuffY()` reads the sleeve length from
  the art, so short sleeves show forearms and long ones only hands.
- **Builds:** all three use the same sprites; Slim is 90% and Broad 110% of everything below the
  neck (clothes included). The head is unchanged and the feet stay on the same ground line. This
  replaces the three-frame builds of 10.14.
- Skin shading uses MapleStory's sampled colour ramp for warm skins; green/blue/purple hides just
  darken. Tops are wider so sleeves cover the shoulders; shoe icons are levelled so both soles
  touch the ground. Cache stamp **v=67**.

## 10.17 Worn clothes with male/female fits — v=68 (2026-12-23)

- **Root cause:** the inventory icon itself was scaled onto the body. In MapleStory the worn sprite is
  a different drawing. New `src/render/outfits.js` tailors one from each icon; the gallery still
  shows the icon.
- **Tops/bottoms:** pattern tables (`TOPS`, `BOTTOMS`) give icon coordinates for the front panel,
  sleeves, hips, legs or skirt; each panel is warped onto the body's shape and outlined. **Shoes** are
  drawn as flat side profiles from the colours/details in `SHOES`, sized to the in-game reference.
- **Fits:** look-alike icons are paired into one design (`m`/`f`), single icons get both cuts, and
  women-only pieces (4, 10, 43, 49, 55, 59, 87) have just a female cut. `appearance.fit` is
  `male`/`female`; saved `outfit*` indexes stay valid, and heroes without `fit` keep their icon.
- Arms are now layered over the clothes, each with its own sleeve. `RIG.top/robe/bottom/shoes`,
  `cuffY`, `soleTilt` and `drawForearm` are gone. Cache stamp **v=68**.

## 10.18 Isometric view — v=69 (2026-12-24)

- **Request:** replace the flat top-down view with a Disgaea / FFT style angle so height is readable,
  using the user's block-room sheet (`src/data/build.png`, only ever read).
- **Art:** `tools/art/cut_iso.py` (dev-only: Pillow, numpy, opencv) straightens block faces and cuts out
  scenery into `assets/iso/*.png` and writes `src/render/isoart.js`. Avernus faces are recoloured, since
  the sheet has no hell room. Which face goes where: `src/data/isothemes.js`.
- **Renderer:** `src/render/iso.js`. x runs down-right, y down-left, z is elevation. `project()` places
  things and `pick()` reads clicks; never compute tile positions any other way. Highlights go through
  `Decals` so nearer ledges cover them. Finished blocks are cached as bitmaps (`stampBlock`).
- **ui.js:** `render()`, `renderWalk()`, aiming, effects, tooltip, radial menu and input all use it. Area
  previews now mark the exact square of tiles the rules hit (was a circle). Units behind cover show as a
  faint copy; pointing at a body targets that unit. Tests click via `ui.combatTilePoint(x, y)`.
- **Rules touched:** lone `cliff_1`/`cliff_2` tiles now really have elevation 1/2 (they were only drawn as
  ledges), and scenery on a plateau is raised with it instead of sitting in a hole.
- `drawTile()` in `sprites.js` is no longer used by the game, only by `asset_test`. Cache stamp **v=69**.

## 10.19 Movement, light, sound and feel — v=70 (2026-12-23)

- **Request:** a long list of 3D-engine features. Built as what they mean for a 2D canvas sprite game:
  - *Shadows / GI:* `render/light.js` bakes sun, sky and coloured glow (one bounce) from the height field, 4x4
    samples per tile, only near changes. Laid over the cached blocks by `paintLight` in `iso.js`.
  - *Reflections:* `drawReflections` / `mirrorBanks` in `iso.js` (water tiles).
  - *Animation:* `render/motion.js` (state machine, walk blend, springs, strikes warped to the target, hit stop,
    shake) poses the jointed paper doll in `render/rig.js` (two-bone IK legs). Art is still one flat picture.
  - *Particles, fracture, hair:* `particles.js`, `fracture.js`, `strands.js` (hair: creation portraits only).
  - *Feel:* `game/feel.js` (settings, rumble), key buffering, late-[E] grace and early-click memory in `ui.js`.
  - *Sound:* `game/acoustics.js` (pan, distance, occlusion, generated impulse responses); `Audio.act/from/setSpace`.
  - *Budget:* `Governor` in `stage.js` thins effects when frames run long; ⚙ → "Show frame times". Unit and object
    art is shrunk to 512px on load (`slim` in `assets.js`): about 1.45 GB decoded → 126 MB.
- **Not applicable / not built:** bindless rendering, GPU-simulated particles, GPU timers (canvas exposes no
  GPU), virtual shadow maps, true skeletal meshes, world streaming (every map fits on one screen).
- **Painting cost:** script time says nothing about canvas painting, which is deferred. Without a graphics card a
  frame took ~105 ms to paint and queued frames froze the page for seconds. Now the board plus coloured tiles is one
  cached picture (`markedGround`), only blocks that hide something are repainted (`hides`), and `finishPainting` in
  `ui.js` times a real frame now and then so `Governor.pace` spaces the rest. ~39 ms, no pile-up. Measure with a
  pixel read-back, never with `performance.now()` around `render()`.
- **Timing:** `noteAct()` groups the popups, fx and sounds that follow it; `Stage` holds them until contact.
- Fixed on the way: Hex's delayed damage number could be dropped because the redraw loop stopped too early.
- Cache stamp **v=70**.

## 10.20 Camera: zoom, pan, follow — v=71 (2026-12-23)

- `render/camera.js`: `Camera` (zoom 1 = whole map, looks at a point in board px, eased, clamped to the map, zoom
  remembered per scene kind in `avernus_camera`) and `steer` (wheel, drag, pinch on the canvas wrapper; a press is a
  drag only past 8px and only when zoomed in). `makeView` remains the whole-map view.
- `followFight` in `ui.js` brings the acting unit and its target into view, never an unseen enemy, and not within
  1.2 s of the player moving the view. `feel.follow` switches it off.
- Block and ground bitmaps in `iso.js` are now in board px, so panning only slides them. After a zoom the old picture
  is stretched while sharp blocks are made ten a frame (`groundFor`); the whole-map picture is kept as a fallback.
  Baking everything at once froze a machine without a graphics card for 2-4 s.
- Fixed: tile highlights could paint over a raised block in front of them (`standsBefore`).

## 11. How to Resume in a New Chat

Start a new conversation and say something like:

"Continue Avernus Descent at `/home/user/avernus-descent`. Read CONTEXT_LOG.md first.
Latest shipped work is **v=72** (2D presentation/applicability pass). Previous: **v=71** (camera); **v=70** (movement, light, sound and feel); **v=69** (isometric view); **v=68** (worn clothes with male/female fits); **v=67** (full body under clothes, ±10% builds); **v=66** (consistent avatar anti-aliasing); **v=65** (MapleStory rig rebuilt from measured offsets); **v=64** (avatar alignment fixes); **v=63** (MapleStory chibi avatar); **v=62** (MapleStory hair sheet); **v=61** (pre-made CC0 hair sprites); **v=60** (anime/Toriyama portrait pass); **v=59** (BG3-style appearance editor); **v=58** (creation-screen portraits); **v=57** (optimization + correctness sweep); **v=56** (combat log prints initiative and auto-scrolls); **v=55** (Magic Missile darts are guided — they curve around intervening
creatures/objects and always hit the chosen target, per 5e). Stay ready for the next play-test bug or polish request."

The workspace (including this file and `.git`) persists across chats. GitHub
https://github.com/Foodpapi/Avernus-Descent `main` is at `65d5f03` (full game through v=44).
This handoff log update (now v=72) is newer than that commit.

Battery (36 including headless): `camera_test feel_test iso_test presentation_test` + `meta_test dom_test flow_test inspect_test radial_test economy_test spellbook_test
popup_test reaction_test campfire_test features_test console_test fixes_test spellfx_test
gear_test walk_test sheetclick_test feats_test asset_test loading_test layering_test hex_test
sounds_test moonbeam_test projectile_test hide_test breath_test playermove_test races_test
check_hd appearance_test` + `headless.js`.

## 12. 2D presentation & applicability pass — v=72 (2026-12-25)

- **Request/root cause:** the feature list mixed true 3D/GPU technologies with
  useful Canvas 2D equivalents. v=70 had already added baked light, water
  reflections, the paper-doll director, particles, fracture, spatial audio and
  the frame governor; this pass fills the remaining practical gaps without
  pretending that a 2D canvas has a ray tracer or GPU compute pipeline.
- **Input and animation:** `game/input.js` adds expiring input buffering and
  coyote-style interaction grace, wired into walking and early combat clicks.
  `motion.js` adds blend helpers, root-motion controls and root-local foot
  planting; `rig.js` adds general 2D two-bone IK and Catmull–Rom spline math.
  Existing hit stop, shake, springs, state clips and hair strands remain.
- **Rendering:** `post.js`/`color.js` add opt-in temporal motion blur, RGB
  colour LUTs and ACES/Reinhard SDR tone mapping. Auto/100%/75%/50% backing-store
  scaling, Auto/Smooth/Pixel sprite filtering, and the corresponding ⚙ controls
  are live. Post processing runs after the scene but before combat labels so
  text and reticles stay crisp. `atmosphere.js` adds layered height-density
  fog; `culling.js`/`iso.js` add explicit view and off-screen shadow culling.
- **Audio:** `acoustics.js` adds discrete stereo early reflections and spatial
  metadata. `audio.js` uses Web Audio HRTF panners when available (with stereo
  fallback), avoids double distance attenuation, and supports per-tile reverb
  zone routing in addition to the existing convolution rooms.
- **Materials:** `render/material.js` adds an energy-aware 2D diffuse/specular
  response, hazard defaults and optional `tile.material` metadata for
  metallic/roughness, sheen, clearcoat, anisotropy and subsurface tint. `iso.js`
  turns the response into restrained screen-space glints and invalidates cached
  blocks when material metadata or lighting changes.
- **Audit:** `FEATURE_AUDIT.md` records every requested concept as present,
  added, a 2D approximation, partial, or not applicable. True voxel/ray
  tracing, GPU compute/shaders, bindless rendering, vendor upscalers/frame
  generation, HDR display formats and 3D material pipelines are intentionally
  not claimed.
- **Verification:** `npm test` passed (40-battle headless sim + 35 regression
  suites, including new `presentation_test`), `npm run build` passed, and the
  static preview returned HTTP 200 for the page and new modules at port 4982.
- Cache stamp is now **v=72**. Hard-refresh (Ctrl+Shift+R) after deploying.

## 13. Story Mode (BG3 campaign) — v=73 (2026-12-26)

- **New game mode:** the title screen now opens a "Choose Your Path" chooser
  (Descent Mode / Story Mode) once per page load, and the title buttons include
  `📖 Story Mode`. Descent Mode is untouched: its card dismisses the chooser and
  the original `New Hero` / `Continue — The Hub` path behaves exactly as before.
- **Story campaign:** `src/data/story_campaign.js` aggregates 129 reachable
  scenes across 7 acts (Prologue, Act 1 Wilderness, Underdark/Grymforge,
  Crèche, Act 2, Act 3, Endgame), with 48 story battles and the `ending_epilogue`.
  Choice outcomes support ability/skill checks (`d20 + mod` vs DC), flags,
  recruiting, gold and quest XP (scaled ×1.5). The Minthara rescue scene branches
  on `minthara_spared`. `src/data/story_chars.js` defines the 6 origin
  companions, Custom Hero (Tav) via the existing 5e creator, 10 recruitable
  companions, NPC/speaker helpers and the 430-speaker corpus codex.
- **Real dialogue:** `src/data/story_dialogue.js` (generated by
  `tools/gen_story_dialogue.mjs` from `BG3 - parsed dialogue (EA patch 9)/`)
  supplies 94 curated dialogue scenes (1,865 lines) and 67 camp banter entries
  with original speaker names. Dialogue opens in a readable modal and camp
  banter rotates via "Another tale".
- **Bestiary & combat:** `src/data/story_bestiary.js` adds 54 story enemy
  templates (including bosses) layered over `MONSTERS`.
  `Combat.spawnStoryEncounter` (in `src/5e/combat.js`) spawns the party and
  encounter enemies (boss HP boost, non-overlapping placement, initiative
  sorting) into the existing combat engine. Story fights use the normal canvas
  combat screen, radial HUD and AI.
- **Story flow & UI** (`src/game/story.js`, `src/ui.js`, `style.css`): origin
  selection (6 companions + custom hero), story scene screen with intro,
  dialogue preview, skill-checked choices and encounter card; party modal with
  a 4-active cap; camp modal with long rest (full heal/revive, rest counter);
  one-off flags via `visited` so scenes do not re-grant rewards; separate save
  slot `avernus_story_save_v1` with Continue/New Story; pre-battle snapshots so
  defeat offers `⚔ Retry Battle` (restores snapshot and restarts combat) or
  `📖 Return to Story`; victory revives fallen party members at 1 HP, applies
  `onWin` rewards and shows a result screen with `Continue →`; ending screen
  shows a flag-driven epilogue (destroy/control variants, companion fates).
- **Fixes:** jsdom 31 exposes `matchMedia` (old jsdom 24 did not), which turned
  animations on for `inspect_test`/`console_test` and changed the combat-end
  delay. Both tests now explicitly set `window.matchMedia = undefined` to keep
  animation off as before; `feel_test` still opts in. Added jsdom canvas stubs
  guards in `src/render/iso.js` `paintLight` (`createImageData`, pixel data,
  gradient `addColorStop`).
- **Verification:** `npm test` passed (40-battle headless sim + 36 regression
  suites, including new `tools/story_test.mjs` covering campaign/dialogue data
  integrity, all 129 scenes reachable, engine save/load, skill checks,
  recruitment/party cap, branch routing, battle spawn/sync/rewards, long rest,
  snapshots, full engine playthrough to the epilogue, mode chooser, origin
  screen, dialogue/party/camp modals, defeat/retry/return, debug-console battle
  win, Continue, ending screen, New Story and custom hero creation). Headless
  sim still reports 10W/30L. `node tools/build.js` passed; the served page at
  port 4982 returned HTTP 200 for `index.html`, all Story modules and
  `style.css`; visually checked in the browser at 1280×679 desktop and 390×844
  narrow widths (mode chooser, origin cards, story screen and dialogue preview),
  with no page errors.
- Cache stamp is now **v=73** (`index.html` only). Hard-refresh (Ctrl+Shift+R)
  after deploying.

## 2026-12-26 — Story Mode original-name de-branding pass (`?v=74`)

**Root cause / goal:** Story Mode shipped with BG3/Forgotten Realms names in display content (characters, locations, deities, factions, terms, and title strings). Needed a reversible original-name pass so the campaign keeps the same structure/content but no longer uses copyrighted BG3/FR names.

**What changed:**
- Added `STORY_RENAME_MAP.json` (repo root) as the permanent source of truth for the rename: `524` replacement entries, `12` speaker-only entries, `38` title-word entries, and the 3 corpus path renames. Mapping is case-sensitive/longest-first/whole-word with apostrophe + accent folding, ALL-CAPS preservation, and a boundary rule that excludes `_` so internal IDs/flags (e.g. `nautiloid_corridor_clear`, `a1_creche`, `gith_patrol`, `minthara_spared`) stay unchanged. Revert is the reverse swap (canonical accented spellings are restored on revert).
- Added `tools/story_rename.mjs` (`check`/`apply`/`revert`) with map validation and round-trip checks.
- Rewrote `tools/gen_story_dialogue.mjs` to read the renamed corpus path and to map display strings (dialogue titles, speaker labels, line text, banter speakers/lines, codex names/samples) via the rename map while keeping dialogue keys, banter IDs, and engine IDs stable. Regenerated `src/data/story_dialogue.js` (still `94` dialogue scenes / `67` banter / `430` speakers).
- Renamed the raw corpus folders/files on disk for consistency: `BG3 - parsed dialogue (EA patch 9)` -> `Emberfall Dialogue Corpus`, nested duplicate folder -> `Emberfall Dialogue Corpus/Emberfall Dialogue Corpus`, and `Baldurs Gate 3 Walkthrough.txt` -> `Emberfall Walkthrough.txt`. Raw corpus contents were not edited.
- Applied renames to Story Mode data/source display text: `src/data/story_chars.js`, `story_campaign.js`, `story_prologue.js`, `story_act1_*.js`, `story_act2.js`, `story_act3a.js`, `story_act3b.js`, `story_endgame.js`, `story_bestiary.js`, and `src/game/story.js`. Kept internal IDs/flags/save key/alias keys stable; added `rook` handling and manually fixed the NPC name `Hope` -> `Solace` (speaker-only/common-word case).
- Updated Story Mode UI copy in `src/ui.js` (mode card, origin screen, dialogue corpus label/comment) to original names (`Emberfall` campaign, `Voidcrawler`, `Voidbrain`), while leaving base-game Avernus/Mind Flayer/Bhaal content untouched.
- Updated `tools/story_test.mjs` visible-name assertions only (`Nyxara`/`Vaelis`/`Kae'zra`/`Rook`/`Voidcrawler`/`Voidbrain`/`Dominion`/`Aurel`) and cleaned BG3 title refs in `README.md` / `ASSET_PROMPT.md`.

**Verification:** `node tools/story_test.mjs` pass; `npm test` pass (full battery, including headless sim 10W/30L). `node tools/build.js` pass. Bumped `index.html` cache stamp `?v=73` -> `?v=74`.

**Hard refresh:** Ctrl+Shift+R (cache stamp is now `?v=74`).

## 2026-12-26 — Story Mode rebuilt as an explorable RPG (`?v=75`)

**Root cause / goal:** Story Mode read like a book (text screens with buttons). It now plays like a game. Descent (roguelike) mode is unchanged.

**What changed:**
- New `src/data/story_world.js` (36 areas, scene cast, lore, bystanders), `src/game/story_world.js` (seeded maps, camp, chests, shop, potions, optional skirmishes) and `src/ui_story.js` (walkable isometric overworld, followers, aggro, dialogue box with animated d20, camp, pack, party, journal, world map).
- `src/ui.js`: old story screens/modals replaced by a call into `ui_story.js`; story battles accept optional skirmishes.
- `style.css`: appended "Story Mode RPG" block.
- `src/game/story.js` is unchanged, so scenes, checks, flags, battles and the save key are as before. New per-save side state lives in `story.rpg`.
- `tools/story_test.mjs`: overworld tests plus a full-campaign walkthrough to the ending.

**Known gap:** the story-only bestiary (54 entries) has no `assets/units/monster_*.png`, so those enemies show as procedural sprites on the map and in battle.

## 2026-12-26 — BG3 names reverted; Story Mode aligned to walkthrough path (`?v=76`)

**Request:** Revert the Emberfall/original-name pass back to BG3 names, then make Story Mode follow the BG3 walkthrough as the exact way to beat the game (while keeping the interactive isometric RPG format).

**What changed:**
- Reverted the rename pass across story data/source/UI/tests/docs and restored the corpus path/names to `BG3 - parsed dialogue (EA patch 9)` (including `Baldurs Gate 3 Walkthrough.txt`). Restored the original `tools/gen_story_dialogue.mjs` and regenerated `src/data/story_dialogue.js` with BG3 names (counts preserved: 94 dialogue scenes / 67 banters / 430 speakers). `STORY_RENAME_MAP.json` / `tools/story_rename.mjs` remain as history/artifacts.
- Reworked `src/data/story_world.js` to match the walkthrough structure/order (Prologue → Act 1 Wilderness → Underdark/Grymforge → Mountain Pass/Creche → Act 2 Shadow-Cursed Lands → Act 3 Rivington/Wyrm's Crossing/Lower City → Endgame). Kept the walkable isometric overworld and existing scene IDs; added a `WALKTHROUGH` export containing the canonical main-path steps from the walkthrough.
- Updated `src/ui_story.js` with a `Walkthrough (W)` panel (and prompt/key hint) so the walkthrough is shown in-game as the canonical route; gameplay remains walk-to/interact/fight isometric RPG, not a text-only click-through.
- Fixed a regression from the world edit (missing `SCENE_CAST` markers for several Act 3/endgame scenes) caught by `story_test.mjs`.

**Verification:** `node tools/story_test.mjs` pass. `npm test` pass (full battery, including STORY TEST OK). `node tools/build.js` pass. Cache stamp bumped `?v=75` -> `?v=76`.

**Hard refresh:** Ctrl+Shift+R (`?v=76`).
