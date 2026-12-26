// Story Mode overworld: how the campaign's scenes are laid out as places you
// can walk around. Pure data — the campaign itself (scenes, choices, battles,
// flags) still lives in the story_*.js files and src/game/story.js.
// This layout follows the BG3 walkthrough (main path + major side content).

// theme: iso theme / floor location · layout: road | hall | cave | town | arena
// foes: an optional roaming skirmish · shop: a merchant trades here
const Z = (id, name, act, theme, layout, scenes, extra = {}) => ({ id, name, act, theme, layout, scenes: scenes.split(' '), ...extra });

export const ZONES = [
  // ── PROLOGUE ───────────────────────────────────────────────────────────
  Z('nautiloid', 'The Nautiloid', 'prologue', 'avernus', 'hall', 'prologue_1_wake prologue_2_mindflayer prologue_3_shadowheart prologue_4_zhalk'),

  // ── ACT 1: WILDERNESS (walkthrough 2.1–2.10) ──────────────────────────
  Z('shore', 'Ravaged Beach', 'act1', 'forest', 'road', 'prologue_5_crash a1_beach a1_astarion a1_gale', { water: true, foes: ['goblin_raider', 'wolf'] }),
  Z('crypt', 'Overgrown Ruins / Dank Crypt', 'act1', 'dungeon', 'hall', 'a1_ruins_crypt a1_crypt_fight a1_crypt_withers', { foes: ['skeleton', 'skeleton'] }),
  Z('enclave_road', 'Road to the Grove', 'act1', 'forest', 'road', 'a1_laezel_cage a1_grove_gate', { foes: ['goblin_raider', 'goblin_raider'] }),
  Z('grove', 'Emerald Grove', 'act1', 'forest', 'town', 'a1_grove a1_kagha a1_kagha_saved a1_nettie a1_dammon a1_ethel_grove a1_karlach_engine a1_celebration', { shop: 'Trader Arron' }),
  Z('owlbear', 'Owlbear Cave', 'act1', 'forest', 'cave', 'a1_owlbear a1_owlbear_fight a1_owlbear_cub_scene', { foes: ['wolf', 'wolf'] }),
  Z('witherfall', 'Blighted Village', 'act1', 'ruins', 'town', 'a1_village a1_spider_cave', { foes: ['giant_spider', 'giant_spider'] }),
  Z('wetlands', 'Sunlit Wetlands (Hag)', 'act1', 'fey', 'road', 'a1_hag a1_hag_lair a1_mayrina', { water: true, foes: ['wolf', 'harpy'] }),
  Z('wanderer', "Risen Road / Waukeen's Rest", 'act1', 'mountain_pass', 'road', 'a1_risen_road a1_waukeens a1_zhentarim a1_karlach', { foes: ['gnoll_warrior', 'gnoll_warrior'], shop: 'Wandering Peddler' }),
  Z('goblin_camp', 'Goblin Camp', 'act1', 'ruins', 'town', 'a1_goblin_camp_gate a1_goblin_gate_fight a1_goblin_camp a1_halsin_pens a1_gut a1_gut_fight a1_ragzlin a1_minthara a1_minthara_guards a1_minthara_kill', { foes: ['goblin_raider', 'goblin_raider', 'wolf'] }),

  // ── ACT 1: UNDERDARK / GRYMFORGE (walkthrough 3) ──────────────────────
  Z('underdark', 'The Underdark (Selunite Outpost)', 'act1_underdark', 'dungeon', 'cave', 'a1_underdark_entry a1_underdark_outpost a1_underdark_tower', { foes: ['duergar_guard', 'duergar_guard'] }),
  Z('myconid', 'Myconid Colony', 'act1_underdark', 'fey', 'cave', 'a1_underdark_colony a1_underdark_glut a1_underdark_duergar a1_sussur a1_bulette', { shop: 'Derryth the Forager', foes: ['hook_horror'] }),
  Z('grymforge', 'Grymforge / Adamantine Forge', 'act1_underdark', 'dungeon', 'hall', 'a1_grymforge_docks a1_nere a1_nere_confront a1_nere_fight a1_gnomes_saved a1_nere_ally a1_grymforge a1_grym', { water: true, foes: ['duergar_guard', 'duergar_guard'] }),

  // ── ACT 1: MOUNTAIN PASS / CRECHE (walkthrough 4, recommended before Act 2) ──
  Z('pass', 'Mountain Pass / Rosymorn Monastery', 'act1_creche', 'mountain_pass', 'road', 'a1_mountain_pass a1_gith_patrol_fight a1_monastery', { foes: ['githyanki_warrior'] }),
  Z('aetherhold', "Creche Y'llek", 'act1_creche', 'dungeon', 'hall', 'a1_creche a1_creche_inquisitor a1_creche_fight a1_blood_lathander', { foes: ['githyanki_warrior', 'githyanki_warrior'] }),

  // ── ACT 2: SHADOW-CURSED LANDS (walkthrough 5) ────────────────────────
  Z('gloam', 'Shadow-Cursed Lands', 'act2', 'ruins', 'road', 'a2_shadow_lands', { foes: ['shadow', 'shadow'] }),
  Z('last_ember', 'Last Light Inn', 'act2', 'tavern', 'town', 'a2_last_light a2_isobel a2_dammon_engine', { shop: 'Quartermaster Talli' }),
  Z('ruined_road', 'Moonlantern Ambush', 'act2', 'forest', 'road', 'a2_moonlantern a2_moonlantern_pixie', { foes: ['shadow', 'shadow', 'shadow'] }),
  Z('morrowmere', 'Reithwin Town', 'act2', 'town', 'town', 'a2_reithwin a2_tollhouse a2_tollhouse_fight a2_waning_moon a2_waning_moon_fight a2_house_of_healing a2_malus_fight a2_art_cullagh a2_curse a2_oliver', { foes: ['shadow', 'shadow', 'skeleton'] }),
  Z('duskrise', 'Moonrise Towers', 'act2', 'dungeon', 'hall', 'a2_towers a2_prisoners a2_minthara_rescue a2_minthara_free', { shop: 'Lann Tarv, Quartermaster', foes: ['duergar_guard', 'shadow'] }),
  Z('gauntlet', 'Gauntlet of Shar', 'act2', 'dungeon', 'hall', 'a2_mausoleum a2_gauntlet a2_yurgir a2_yurgir_fight a2_balthazar a2_balthazar_fight', { foes: ['shadow', 'shadow', 'skeleton'] }),
  Z('gloamrealm', 'The Shadowfell / Nightsong', 'act2', 'fey', 'arena', 'a2_nightsong a2_nightsong_spared a2_nightsong_killed'),
  Z('rooftop', 'Moonrise Assault', 'act2', 'dungeon', 'arena', 'a2_moonrise_assault'),
  Z('colony', 'Mind Flayer Colony', 'act2', 'dungeon', 'cave', 'a2_colony a2_myrkul', { foes: ['mind_flayer_story'] }),

  // ── ACT 3: RIVINGTON / WYRM'S CROSSING (walkthrough 6) ────────────────
  Z('brackenford', "Rivington / Wyrm's Crossing", 'act3', 'town', 'town', 'a3_rivington a3_circus a3_wyrms_crossing a3_raphael_contract a3_coronation', { shop: 'Gate Market', foes: ['cultist', 'cultist', 'bandit'] }),

  // ── ACT 3: LOWER CITY (walkthrough 7) ─────────────────────────────────
  Z('lower_city', 'Lower City (Elfsong / Sorcerous Sundries / Guild)', 'act3', 'town', 'town', 'a3_elfsong a3_sorcerous a3_lorroakan_fight a3_gale_annals a3_jaheira a3_minsc', { shop: 'Guild Fence', foes: ['thug', 'thug', 'bandit'] }),
  Z('vayne', "Cazador's Palace", 'act3', 'dungeon', 'hall', 'a3_cazador a3_astarion_choice', { foes: ['wight', 'shadow'] }),
  Z('sorrow', 'House of Grief', 'act3', 'dungeon', 'hall', 'a3_grief a3_shadowheart_parents', { foes: ['cultist', 'shadow'] }),
  Z('refuge', 'House of Hope', 'act3', 'tavern', 'hall', 'a3_house_hope a3_raphael', { shop: 'Helsik the Diabolist' }),
  Z('foundry', 'Iron Throne / Steel Watch Foundry', 'act3', 'town', 'hall', 'a3_iron_throne a3_steel_foundry', { water: true, foes: ['steel_watcher'] }),
  Z('deeps', 'Wyrmway / Temple of Bhaal', 'act3', 'dungeon', 'cave', 'a3_ansur a3_sarevok a3_orin a3_orin_fight', { foes: ['skeleton', 'wight', 'skeleton'] }),
  Z('drakes_rock', "Wyrm's Rock (Gortash)", 'act3', 'town', 'arena', 'a3_gortash'),

  // ── ENDGAME (walkthrough 8) ───────────────────────────────────────────
  Z('underdeep', 'The Undercity (Gather Allies)', 'endgame', 'dungeon', 'road', 'end_prep', { shop: 'The Last Merchant' }),
  Z('astral', 'The Astral Prism', 'endgame', 'fey', 'arena', 'end_key_choice'),
  Z('citadel', 'High Hall / Upper City', 'endgame', 'town', 'road', 'end_brain end_ascent', { foes: ['cultist', 'cultist'] }),
  Z('voidbrain', 'Atop the Netherbrain', 'endgame', 'avernus', 'arena', 'end_netherbrain end_choice ending_epilogue'),
];

export const ZONE_MAP = Object.fromEntries(ZONES.map(z => [z.id, z]));

// Canonical walkthrough path (shown in-game). Following this beats the game.
export const WALKTHROUGH = [
  { act: 'Prologue', steps: [
    'Leave the pod room and free the talking brain (Us) for a temporary ally.',
    "Meet Lae'zel and fight the imps.",
    'Free Shadowheart from the pod (use the rune/console nearby).',
    "Reach the transponder. Optional: grab Commander Zhalk's Everburn Blade before touching it.",
  ]},
  { act: 'Act 1 — Wilderness', steps: [
    'Ravaged Beach: recruit Shadowheart, Astarion, and Gale; unlock the waypoint.',
    'Overgrown Ruins/Dank Crypt: disarm traps, defeat the risen skeletons, open the sarcophagus to meet Withers.',
    "Road to the Grove: recruit Lae'zel; help fight off goblins at the gate.",
    'Emerald Grove: talk to Zevlor/Wyll/Kagha/Nettie/Dammon/Auntie Ethel; save Arabella; expose Kagha (optional).',
    'Owlbear Cave: spare/fight the owlbear; the cub may join later.',
    'Blighted Village: clear goblins, handle the ogres, search the cellar/well for the Necromancy of Thay clues.',
    "Sunlit Wetlands: follow Auntie Ethel (hag), save Mayrina (Hag's Hair is a possible reward).",
    "Risen Road/Waukeen's Rest: deal with gnolls/Zhentarim; rescue Counsellor Florrick (do not long rest once you see the fire). Recruit Karlach and deal with the fake paladins; give Dammon Infernal Iron.",
    'Goblin Camp: free Volo and Halsin; kill the three leaders (Gut, Dror Ragzlin, Minthara — non-lethal Minthara to recruit later). Avoid war drums. Celebrate at camp.',
  ]},
  { act: 'Act 1 — Underdark & Grymforge', steps: [
    'Enter via Defiled Temple moon puzzle (or spider lair).',
    'Selunite Outpost, Myconid Colony (Sovereign Spaw/Glut), Sussur Bark, Arcane Tower.',
    'Grymforge: free/protect the gnomes and deal with Nere (time-sensitive).',
    'Adamantine Forge: mould + mithral ore, then defeat Grym (superheat with lava / bludgeoning / hammer).',
    'Use the elevator toward Shadow-Cursed Lands, but do Mountain Pass/Creche first (recommended).',
  ]},
  { act: 'Act 1 — Mountain Pass & Creche', steps: [
    "Mountain Pass: meet the githyanki patrol; Lae'zel wants the creche cure.",
    "Rosymorn Monastery: solve puzzles and collect ceremonial weapons + Dawnmaster's Crest.",
    "Creche Y'llek: the zaith'isk is a trap; resist it. Face the Inquisitor/Vlaakith.",
    "Blood of Lathander: place weapons and insert the Dawnmaster's Crest BEFORE lifting the mace.",
  ]},
  { act: 'Act 2 — Shadow-Cursed Lands', steps: [
    'Last Light Inn: meet Jaheira/Isobel; KEEP ISOBEL ALIVE during the attack.',
    'Moonlantern ambush: take the lantern; free the pixie for a blessing.',
    "Reithwin: Toll House (Gerringothe), Waning Moon (Thisobald), House of Healing (Malus) and wake Art Cullagh.",
    "Lift the curse (Halsin): bring Art's lute, protect the portal, reunite Thaniel and Oliver before Act 2 ends.",
    'Moonrise Towers: enter as True Soul, free prisoners/Minthara, prepare before final assault.',
    'Gauntlet of Shar: complete trials, get Umbral Gems/Spear of Night; handle Balthazar and Yurgir.',
    'Shadowfell: spare Nightsong (recommended) so Aylin lives and Last Light is protected.',
    'Assault Moonrise Towers (point of no return) -> Mind Flayer Colony -> defeat Ketheric/ Apostle of Myrkul. Take the Netherstone.',
  ]},
  { act: "Act 3 — Rivington & Wyrm's Crossing", steps: [
    "Rivington: refugee camp, Open Hand murder, Circus (clown is not what he seems).",
    "Wyrm's Crossing: Sharess' Caress; Raphael's Orphic Hammer deal (you can steal it later).",
    "Wyrm's Rock: attend Gortash's coronation (avoid attacking him here).",
  ]},
  { act: 'Act 3 — Lower City', steps: [
    "Set up at Elfsong Tavern; visit Sorcerous Sundries, Jaheira's home, Guildhall/sewers.",
    'Recruit Minsc (use non-lethal, cleanse him).',
    'Sorcerous Sundries vault / Annals of Karsus; side with Aylin against Lorroakan.',
    "Cazador's Palace: free Astarion early; destroy ritual; choose Ascend or refuse.",
    "House of Grief: confront Viconia; Shadowheart's parents choice.",
    "House of Hope (optional but powerful): steal the Orphic Hammer / contracts; defeat Raphael (destroy soul pillars).",
    'Iron Throne + Steel Watch Foundry: save Gondian families first, destroy foundry, rescue hostages (turn limit).',
    'Wyrmway/Ansur (Wyll) then Temple of Bhaal/Murder Tribunal: defeat Orin (strip Unstoppable stacks), take Netherstone.',
    "Gortash at Wyrm's Rock (after Steel Watch is down): take Netherstone.",
  ]},
  { act: 'Endgame', steps: [
    'Gather allies and restock in the Undercity.',
    'Enter the Morphic Pool / confront the Elder Brain.',
    'Choose who uses the Netherstones / Orphic Hammer outcome in the Astral Prism.',
    'Climb to the High Hall and then atop the Netherbrain; dominate it and choose the ending.',
  ]},
];

// Who (or what) you walk up to in each scene without a battle.
//   who: a companion id, an NPC id from story_chars.js, or null for an object
//   icon: what an object looks like · name: its tag · verb: the prompt
const P = (who, verb, name) => ({ who, verb, name });
const O = (icon, name, verb = 'Examine') => ({ who: null, icon, name, verb });

export const SCENE_CAST = {
  prologue_1_wake: O('🫧', 'Your Pod', 'Wake'),
  prologue_3_shadowheart: P('shadowheart', 'Approach'),
  prologue_5_crash: P('laezel', 'Wake'),
  a1_beach: P('shadowheart', 'Talk to'),
  a1_astarion: P('astarion', 'Approach'),
  a1_gale: O('🌀', 'Rippling Portal'),
  a1_ruins_crypt: P('barton', 'Confront'),
  a1_crypt_withers: O('⚰️', 'Ornate Sarcophagus', 'Open'),
  a1_laezel_cage: P('laezel', 'Approach'),
  a1_grove: P('zevlor', 'Talk to'),
  a1_kagha: P('kagha', 'Confront'),
  a1_kagha_saved: P('zevlor', 'Talk to'),
  a1_nettie: P('nettie', 'Talk to'),
  a1_dammon: P('dammon', 'Talk to'),
  a1_ethel_grove: P('auntie_ethel', 'Talk to'),
  a1_owlbear: O('🦉', 'Owlbear Mother', 'Approach'),
  a1_owlbear_cub_scene: O('🐣', 'Owlbear Cub', 'Comfort'),
  a1_hag: P('auntie_ethel', 'Approach'),
  a1_mayrina: P('mayrina', 'Talk to'),
  a1_waukeens: O('🔥', 'Burning Inn', 'Enter'),
  a1_zhentarim: O('📦', 'Cartel Agent', 'Talk to the'),
  a1_karlach_engine: P('karlach', 'Talk to'),
  a1_goblin_camp_gate: P('olak', 'Approach'),
  a1_goblin_camp: P('volo', 'Talk to'),
  a1_gut: P('priestess_gut', 'Talk to'),
  a1_minthara: P('minthara', 'Confront'),
  a1_celebration: O('🍷', 'Celebration Fire', 'Join the'),
  a1_underdark_entry: O('🌙', 'Moon Puzzle', 'Solve the'),
  a1_underdark_tower: P('bernard', 'Talk to'),
  a1_underdark_colony: P('spaw', 'Commune with'),
  a1_underdark_glut: P('glut', 'Talk to'),
  a1_sussur: O('🌳', 'Sussur Tree'),
  a1_grymforge_docks: O('⛵', 'Old Ferry', 'Board the'),
  a1_nere: P('nere', 'Answer'),
  a1_nere_confront: P('nere', 'Face'),
  a1_gnomes_saved: P('wulbren', 'Talk to'),
  a1_nere_ally: P('nere', 'Follow'),
  a1_grymforge: O('⚒️', 'Adamantine Forge', 'Approach the'),
  a1_mountain_pass: P('voss', 'Parley with'),
  a1_monastery: O('⛪', 'Monastery Doors', 'Enter through the'),
  a1_creche: O('🪑', "The Zaith'isk", 'Approach'),
  a1_creche_inquisitor: P('vlaakith', 'Face'),
  a1_blood_lathander: O('✨', 'Sunlit Altar', 'Approach the'),
  a2_shadow_lands: P('shadowheart', 'Talk to'),
  a2_last_light: P('jaheira', 'Talk to'),
  a2_dammon_engine: P('dammon', 'Talk to'),
  a2_moonlantern_pixie: O('🏮', 'Moonlantern', 'Open the'),
  a2_reithwin: O('🪧', 'Town Signpost', 'Read the'),
  a2_tollhouse: P('gerringothe', 'Confront'),
  a2_waning_moon: P('thisobald', 'Drink with'),
  a2_house_of_healing: P('malus', 'Confront'),
  a2_art_cullagh: P('art_cullagh', 'Wake'),
  a2_towers: P('zrell', 'Report to'),
  a2_prisoners: P('wulbren', 'Talk to'),
  a2_minthara_rescue: O('🚪', 'Barred Cell', 'Look into the'),
  a2_minthara_free: P('minthara', 'Free'),
  a2_mausoleum: O('🏛️', 'Mausoleum Door', 'Open the'),
  a2_gauntlet: O('🗿', 'Trial Mosaic', 'Study the'),
  a2_yurgir: P('yurgir', 'Parley with'),
  a2_balthazar: P('balthazar', 'Talk to'),
  a2_nightsong: P('dame_aylin', 'Approach'),
  a2_nightsong_spared: P('dame_aylin', 'Talk to'),
  a2_nightsong_killed: P('shadowheart', 'Talk to'),
  a2_colony: P('mizora', 'Approach'),
  a3_coronation: P('gortash', 'Attend'),
  a3_grief: P('viconia', 'Confront'),
  a3_house_hope: P('hope', 'Free'),
  a3_raphael_contract: P('raphael', 'Hear out'),
  a3_ansur: O('🐉', 'Skeletal Dragon', 'Face'),
  a3_rivington: O('🏕️', 'Refugee Camp', 'Enter the'),
  a3_circus: O('🎪', 'Circus Tent', 'Enter the'),
  a3_wyrms_crossing: O('🌉', "Wyrm's Crossing", 'Cross'),
  a3_elfsong: O('🍺', 'Elfsong Tavern', 'Enter'),
  a3_sorcerous: O('📚', 'Sorcerous Sundries', 'Enter'),
  a3_gale_annals: O('📖', 'Annals of Karsus', 'Read the'),
  a3_jaheira: P('jaheira', 'Talk to'),
  a3_astarion_choice: P('astarion', 'Talk to'),
  a3_shadowheart_parents: P('shadowheart', 'Talk to'),
  a3_iron_throne: O('⚓', 'Submersible', 'Board the'),
  a3_orin: P('orin', 'Confront'),
  end_prep: O('🔥', 'Campfire', 'Gather at the'),
  end_key_choice: O('🧠', 'The Netherstones', 'Reach for'),
  end_choice: O('👑', 'The Crowned Brain', 'Decide the fate of'),
  a3_gortash: P('gortash', 'Confront'),
};

// Vignettes (a few with the actual dialogue from the parsed script)
export const VIGNETTES = {
  a1_astarion: { id: 'rec_astarion', caption: 'Astarion, a pale elf by the wreckage.' },
  a1_gale: { id: 'rec_gale', caption: 'A wizard trapped in a misfiring portal.' },
  a1_laezel_cage: { id: 'laezel_cage', caption: "Lae'zel, trapped in a tiefling cage." },
  a1_grove: { id: 'zevlor', caption: 'Zevlor, watching the grove fall apart.' },
  a1_hag: { id: 'ethel_greeting', caption: 'A sweet old woman with a hungry smile.' },
  a1_goblin_camp: { id: 'volo_cage', caption: 'Volo, on a stage, in mortal peril.' },
  a1_minthara: { id: 'minthara', caption: 'Minthara, the drow True Soul.' },
  a1_nere: { id: 'nere', caption: 'True Soul Nere, choking behind the rock.' },
  a2_towers: { id: 'karlach_inparty', caption: 'The dread throne of Ketheric Thorm.' },
};

// Ambient lore from actual lines spoken in these places.
export const LORE = {
  prologue: ['A torn membrane still twitches. Whatever grew here was not born — it was assembled.', 'Scratches on a pod wall: someone counted the hours until they stopped counting.'],
  act1: ['A scout’s marker carved into bark points away from the goblin drums.', 'A child’s wooden sword, dropped in a hurry. The hilt is still wrapped in red thread.', 'Cold ashes and three bedrolls. Whoever camped here left before dawn and did not come back.'],
  act1_underdark: ['Glowing lichen traces an old trade road nobody has walked in a century.', 'A rusted miner’s lamp. Its owner scratched a tally of days into the brass.'],
  act1_creche: ['A broken practice blade, its edge notched by someone very patient and very angry.', 'Faded sun mosaics. One tile has been carefully pried loose and taken.'],
  act2: ['A lantern, long dead. The glass is fogged from the inside.', 'A family table set for four. The dust on it is undisturbed.'],
  act3: ['A broadsheet promises the city has never been safer. Someone has drawn horns on the headline.', 'A refugee’s bundle with a tag: a name, a street, and the word "soon".'],
  endgame: ['The stone hums. Thousands of people are dreaming the same dream above you.', 'Someone has chalked "STILL HERE" on the wall, very large.'],
};

// Extra folk standing around (flavour only).
export const BYSTANDERS = {
  grove: [['Tiefling Lookout', 'halfling', 'rogue', 'Keep your head low past the gate. Goblins throw further than they look.'], ['Druid Acolyte', 'wood_elf', 'druid', 'The trader by the path buys in coin and sells in potions. Take the potions.']],
  last_ember: [['Harpers Sentry', 'human', 'fighter', 'Stay in the light. I have said it forty times tonight and I will say it again.']],
  brackenford: [['Dock Porter', 'hill_dwarf', 'fighter', 'Iron Watchers on one side, refugees on the other. Guess which side gets fed.']],
  lower_city: [['Street Urchin', 'halfling', 'rogue', 'I know every alley. Knowing is free. Showing costs.']],
  goblin_camp: [['Bored Goblin', null, 'goblin', 'You smell important. Important people go to the big room. Go bother them.']],
  myconid: [['Deep Gnome Refugee', 'gnome', 'rogue', 'Mind the spores. Friendly spores, mostly.']],
};

export const NPC_LOOKS = {
  withers: { monster: 'skeleton' }, zevlor: ['tiefling_asmodeus', 'paladin'], kagha: ['wood_elf', 'druid'],
  nettie: ['hill_dwarf', 'druid'], dammon: ['tiefling_asmodeus', 'fighter'], auntie_ethel: ['human', 'warlock'],
  mayrina: ['human', 'bard'], volo: ['human', 'bard'], priestess_gut: { monster: 'goblin' }, olak: { monster: 'goblin' },
  barton: { monster: 'bandit' }, bernard: ['human', 'monk'], spaw: ['gnome', 'druid'], glut: ['gnome', 'sorcerer'],
  nere: ['drow', 'rogue'], wulbren: ['gnome', 'rogue'], voss: ['human', 'fighter'], vlaakith: ['high_elf', 'wizard'],
  jaheira: ['halfelf_wood', 'druid'], gerringothe: ['human', 'sorcerer'], thisobald: { monster: 'ogre' },
  malus: ['human', 'warlock'], art_cullagh: ['human', 'fighter'], zrell: ['half_orc', 'warlock'],
  yurgir: { monster: 'bearded_devil' }, balthazar: ['human', 'wizard'], dame_aylin: ['human', 'paladin'],
  mizora: ['tiefling_asmodeus', 'warlock'], ninefingers: ['halfling', 'rogue'], raphael: ['tiefling_asmodeus', 'bard'],
  gortash: ['human', 'warlock'], lorroakan: ['human', 'wizard'], helsik: ['human', 'sorcerer'],
  ravengard: ['human', 'fighter'], orin: ['half_orc', 'rogue'], emperor: { monster: 'mind_flayer' },
  orpheus: ['human', 'monk'],
};

export const ACT_LEVEL = { prologue: 1, act1: 1, act1_underdark: 2, act1_creche: 2, act2: 3, act3: 4, endgame: 5 };
