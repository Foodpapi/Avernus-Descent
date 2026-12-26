// Story Mode — Act I: The Goblin Camp, Underdark and Grymforge.

const L = (s, t) => ({ s, t });

export const SCENES = [
  {
    id: 'a1_goblin_camp_gate', act: 'act1', chapter: 'Act I · The Goblin Camp', title: 'The Checkpoint',
    location: 'Goblin Camp Gate', theme: 'ruins', dialogue: 'goblin_gate',
    intro: [
      'A crude barricade blocks the old Selûnite road. Goblins with wargs and a bad-tempered ogre jeer down at you from the checkpoint.',
      '"Lookit, Klaw! Supper\'s here!"',
    ],
    choices: [
      {
        text: 'Claim to be a True Soul on pilgrimage',
        skill: 'Deception', dc: 12,
        success: { text: 'You let the tadpole\'s authority bleed into your voice. The goblins bow and wave you through, squabbling over who gets to carry your packs.', flags: ['goblin_camp_entered'], xp: 80, next: 'a1_goblin_camp' },
        fail: { text: '"A True Soul? You? Pull the other one!" The goblins reach for their blades.', next: 'a1_goblin_gate_fight' },
      },
      {
        text: 'Order them to open the gate',
        skill: 'Intimidation', dc: 13,
        success: { text: 'Something in your bearing makes the goblins think better of arguing. They haul the barricade aside, muttering.', flags: ['goblin_camp_entered'], xp: 80, next: 'a1_goblin_camp' },
        fail: { text: 'The goblins exchange a look — then burst out laughing and draw steel.', next: 'a1_goblin_gate_fight' },
      },
      {
        text: 'Attack the checkpoint',
        success: { text: 'You draw your weapon. The goblins shriek a war cry.', next: 'a1_goblin_gate_fight' },
      },
    ],
    next: 'a1_goblin_camp',
  },
  {
    id: 'a1_goblin_gate_fight', act: 'act1', chapter: 'Act I · The Goblin Camp', title: 'The Checkpoint',
    location: 'Goblin Camp Gate', theme: 'ruins',
    intro: ['The checkpoint erupts into chaos as goblins swarm over the barricade.'],
    encounter: {
      enemies: ['goblin_raider', 'goblin_raider', 'goblin_raider'], floor: 3, theme: 'ruins',
      intro: 'Goblins scramble over the barricade, scimitars flashing.',
      onWin: { text: 'The last goblin drops. Beyond the barricade, the old road climbs toward the shattered temple the Absolute has claimed.', flags: ['goblin_camp_entered'], gold: 40, xp: 120 },
    },
    next: 'a1_goblin_camp',
  },
  {
    id: 'a1_goblin_camp', act: 'act1', chapter: 'Act I · The Goblin Camp', title: 'The Goblin Camp',
    location: 'Goblin Camp', theme: 'ruins', dialogue: 'volo_cage',
    intro: [
      'The ruined temple courtyard is packed with goblins, bugbears and drums. Overhead, a familiar bard hangs in an iron cage, composing a ballad at the top of his lungs.',
      '"Ha-HA! My friend! I knew I could count on you! A slight matter of a cage — perhaps a key, a lockpick, a well-aimed fireball?"',
    ],
    choices: [
      {
        text: 'Pick the lock on Volo\'s cage',
        skill: 'Sleight of Hand', dc: 13,
        success: { text: 'The lock clicks open. Volo drops out in a flurry of robes and pumps your hand. "Splendid! I shall write of this — in the third person!"', flags: ['volo_freed'], xp: 80, next: 'a1_halsin_pens' },
        fail: { text: 'The pick snaps in the lock. A sentry turns his head; you melt back into the crowd before he can place you.', flags: ['volo_left_behind'], next: 'a1_halsin_pens' },
      },
      {
        text: 'Leave Volo to his fate',
        success: { text: 'Volo\'s voice follows you across the courtyard, narrating your virtues to an uninterested bugbear.', flags: ['volo_left_behind'], next: 'a1_halsin_pens' },
      },
    ],
    next: 'a1_halsin_pens',
  },
  {
    id: 'a1_halsin_pens', act: 'act1', chapter: 'Act I · The Goblin Camp', title: 'The Worg Pens',
    location: 'Worg Pens', theme: 'dungeon', dialogue: 'halsin_pens',
    intro: [
      'In the stinking pens below the temple, a huge brown bear fights in a cage while goblins prod it with spears. You would know those eyes anywhere — it is Halsin.',
      '"Pardon the viscera. One should cherish all of nature\'s bounty — but not the goblin kind."',
    ],
    encounter: {
      enemies: ['goblin_raider', 'goblin_raider', 'wolf'], floor: 3, theme: 'dungeon',
      intro: 'The goblin beast-handlers snatch up their weapons as the bear roars.',
      onWin: { text: 'Halsin shifts back into his elven form, breathing hard. "You have my thanks — and my aid. The Grove needs its Archdruid. But first, these three True Souls must fall."', flags: ['halsin_freed'], recruit: 'halsin', gold: 40, xp: 160 },
    },
    next: 'a1_gut',
  },
  {
    id: 'a1_gut', act: 'act1', chapter: 'Act I · The Goblin Camp', title: 'Priestess Gut',
    location: 'Goblin Camp Chapel', theme: 'dungeon', dialogue: 'gut',
    intro: [
      'Priestess Gut beams at you from behind her altar, brandishing a brand marked with the Absolute\'s eye. "Another special visitor. You\'ve been touched by the Absolute!"',
      '"Come, come. Let us speak somewhere private. I can help you with that little parasite."',
    ],
    choices: [
      {
        text: 'Follow her somewhere private',
        skill: 'Deception', dc: 12,
        success: { text: 'You let her lead you out of sight of the camp — and strike before she can raise her brand. She staggers back, screaming for her guards.', flags: ['gut_isolated'], xp: 60, next: 'a1_gut_fight' },
        fail: { text: 'She realizes you are not so easily led and whistles for her guards.', next: 'a1_gut_fight' },
      },
      {
        text: 'Strike her down where she stands',
        success: { text: 'You cut her down before she can finish her prayer. The guards look up in shock.', next: 'a1_gut_fight' },
      },
    ],
    next: 'a1_gut_fight',
  },
  {
    id: 'a1_gut_fight', act: 'act1', chapter: 'Act I · The Goblin Camp', title: 'Priestess Gut',
    location: 'Goblin Camp Chapel', theme: 'dungeon',
    intro: ['Gut\'s guards rush to her defence, shrieking the Absolute\'s name.'],
    encounter: {
      enemies: ['priestess_gut', 'goblin_raider', 'goblin_raider'], boss: true, floor: 4, theme: 'dungeon',
      intro: 'Priestess Gut raises her holy symbol and calls down the Absolute\'s fire.',
      onWin: { text: 'Gut falls. Her guards scatter into the dark corridors of the temple.', flags: ['gut_slain'], gold: 50, xp: 180 },
    },
    next: 'a1_ragzlin',
  },
  {
    id: 'a1_ragzlin', act: 'act1', chapter: 'Act I · The Goblin Camp', title: 'Dror Ragzlin',
    location: 'Goblin Camp Throne Room', theme: 'dungeon', dialogue: 'ragzlin',
    intro: [
      'At the foot of the old temple throne, Dror Ragzlin is interrogating the corpse of a mind flayer, surrounded by chanting goblins and bugbears.',
      '"Praise the Absolute! What you needing, drow?" He squints at you, hand closing on his warhammer.',
    ],
    encounter: {
      enemies: ['dror_ragzlin', 'goblin_raider', 'goblin_raider'], boss: true, floor: 4, theme: 'dungeon',
      intro: 'Ragzlin hefts his warhammer and bellows. Goblins pour in from the side chambers.',
      onWin: { text: 'The hobgoblin warlord crashes down the steps. The temple goes quiet, save for the distant beat of war drums.', flags: ['ragzlin_slain'], gold: 70, xp: 200 },
    },
    next: 'a1_minthara',
  },
  {
    id: 'a1_minthara', act: 'act1', chapter: 'Act I · The Goblin Camp', title: 'Nightwarden Minthara',
    location: 'Goblin Camp Bridge', theme: 'dungeon', dialogue: 'minthara',
    intro: [
      'On the bridge above the old chasm, the drow commander Minthara surveys the camp with cold satisfaction. "It is time to continue the hunt, True Soul. I hunger for the Grove."',
      'She has not yet decided whether you are an ally, a rival, or prey.',
    ],
    choices: [
      {
        text: 'Knock her out with the flat of your blade',
        success: { text: 'You catch her across the temple with the flat of your sword. She drops, alive — but her guards surge forward in fury.', flags: ['minthara_spared'], next: 'a1_minthara_guards' },
      },
      {
        text: 'Cut her down',
        success: { text: 'You draw steel. Minthara smiles thinly. "So be it."', next: 'a1_minthara_kill' },
      },
      {
        text: 'Convince her the Absolute is using her',
        skill: 'Persuasion', dc: 15,
        success: { text: 'For one heartbeat, doubt crosses the Nightwarden\'s face. She lowers her blade — then her guards attack anyway, and she lets them. "We will speak again," she says, withdrawing into the dark.', flags: ['minthara_spared', 'minthara_turned'], xp: 100, next: 'a1_minthara_guards' },
        fail: { text: '"The Absolute does not use me. I am Her sword." She draws her blade.', next: 'a1_minthara_kill' },
      },
    ],
    next: 'a1_celebration',
  },
  {
    id: 'a1_minthara_guards', act: 'act1', chapter: 'Act I · The Goblin Camp', title: 'Minthara\'s Guards',
    location: 'Goblin Camp Bridge', theme: 'dungeon',
    intro: ['Minthara\'s guard detail sees their commander fall and charges with a roar.'],
    encounter: {
      enemies: ['goblin_raider', 'goblin_raider', 'goblin_raider'], floor: 4, theme: 'dungeon',
      intro: 'The goblin guards swarm across the bridge.',
      onWin: { text: 'The bridge falls silent. Minthara still breathes — unconscious, and for now, out of the Absolute\'s reach.', flags: ['minthara_knocked_out'], gold: 50, xp: 160 },
    },
    next: 'a1_celebration',
  },
  {
    id: 'a1_minthara_kill', act: 'act1', chapter: 'Act I · The Goblin Camp', title: 'Nightwarden Minthara',
    location: 'Goblin Camp Bridge', theme: 'dungeon',
    intro: ['Minthara\'s blade sings as she closes. Her guards fall in around you.'],
    encounter: {
      enemies: ['minthara_boss', 'goblin_raider', 'goblin_raider'], boss: true, floor: 4, theme: 'dungeon',
      intro: 'Minthara fights with the precision of a house guard and the fury of a zealot.',
      onWin: { text: 'Minthara falls. The Absolute\'s grip on the goblin camp is broken.', flags: ['minthara_dead'], gold: 90, xp: 240 },
    },
    next: 'a1_celebration',
  },
  {
    id: 'a1_celebration', act: 'act1', chapter: 'Act I · The Grove', title: 'A Night of Celebration',
    location: 'Camp', theme: 'forest', dialogue: 'camp_intro',
    intro: [
      'The tieflings throw a celebration in the Grove. Wine flows, Alfira sings, and for one night the shadow of the Absolute feels very far away.',
      'Halsin draws you aside before the fire burns low. "The goblins are routed, but the Absolute is far from finished. There are two paths to Moonrise Towers: the Underdark below us, or the Mountain Pass and the githyanki creche. We should search both before committing."',
    ],
    onEnter: { flags: ['grove_celebration'], xp: 60 },
    next: 'a1_underdark_entry',
  },

  // ─────────────────────────── THE UNDERDARK ───────────────────────────
  {
    id: 'a1_underdark_entry', act: 'act1_underdark', chapter: 'Act I · The Underdark', title: 'The Defiled Temple',
    location: 'Defiled Temple', theme: 'dungeon',
    intro: [
      'Behind the goblin camp\'s Defiled Temple, a moon puzzle guards a plunging shaft. Solving it opens a lift into the dark below.',
      'The air grows cold and mineral. Faerûn has a basement, and it is enormous.',
    ],
    next: 'a1_underdark_outpost',
  },
  {
    id: 'a1_underdark_outpost', act: 'act1_underdark', chapter: 'Act I · The Underdark', title: 'The Selûnite Outpost',
    location: 'Selûnite Outpost', theme: 'ruins',
    intro: [
      'A ruined outpost of Selûne guards the entrance to the Underdark. A great horned minotaur and duergar scouts have made a camp among its statues.',
    ],
    encounter: {
      enemies: ['minotaur', 'duergar_guard', 'duergar_guard'], floor: 5, theme: 'ruins',
      intro: 'The minotaur lowers its horns and charges.',
      onWin: { text: 'The outpost falls quiet. A stone lift and a twisting path lead deeper into the cavern.', flags: ['outpost_cleared'], gold: 60, xp: 200 },
    },
    next: 'a1_underdark_tower',
  },
  {
    id: 'a1_underdark_tower', act: 'act1_underdark', chapter: 'Act I · The Underdark', title: 'The Arcane Tower',
    location: 'Arcane Tower', theme: 'dungeon', dialogue: 'bernard',
    intro: [
      'A tower of impossible stone rises from the cavern floor. Its lifts are dead, its garden overgrown with sussur blooms — and in the study, a brass automaton waits beside a shelf of poetry.',
      '"Command as you see fit, my lord, my liege."',
    ],
    choices: [
      {
        text: 'Answer Bernard\'s poem with the right verse',
        skill: 'Arcana', dc: 13,
        success: { text: 'You complete the verse about the darkest me. Bernard\'s brass shoulders ease. "You are known to me, my lord. Take what you need from the tower."', flags: ['bernard_calmed'], xp: 110, next: 'a1_underdark_colony' },
        fail: { text: 'The wrong verse dies on your lips. Bernard\'s lenses flicker and dim. "Command unknown. Please leave the tower." The lift doors click shut.', flags: ['bernard_offended'], next: 'a1_underdark_colony' },
      },
      {
        text: 'Search the tower\'s generator',
        skill: 'Investigation', dc: 12,
        success: { text: 'You coax the old machinery back to life with a bloom of sussur light. The tower\'s secrets — and its stores — lie open.', flags: ['tower_powered'], gold: 70, xp: 90, next: 'a1_underdark_colony' },
        fail: { text: 'The old pipes will not answer. The tower remains dark and silent as you leave.', next: 'a1_underdark_colony' },
      },
    ],
    next: 'a1_underdark_colony',
  },
  {
    id: 'a1_underdark_colony', act: 'act1_underdark', chapter: 'Act I · The Underdark', title: 'The Myconid Colony',
    location: 'Myconid Colony', theme: 'fey', dialogue: 'spaw',
    intro: [
      'A circle of towering mushroom-folk hums in unison. They lay their hands on your brow and show you images of duergar raiders, a dark lake, and a mind flayer who does not sing with the rest.',
      'The Sovereign Spaw steps forward. "We would be rid of the duergar. You are a sun child. You have teeth."',
    ],
    onEnter: { flags: ['spaw_met'], xp: 50 },
    next: 'a1_underdark_glut',
  },
  {
    id: 'a1_underdark_glut', act: 'act1_underdark', chapter: 'Act I · The Underdark', title: 'Sovereign Glut',
    location: 'Myconid Colony', theme: 'fey', dialogue: 'glut',
    intro: [
      'Sovereign Glut draws you aside beneath a shelf of cap mushrooms. "((*Circle Spaw is weak. Circle Glut would be strong. Kill Spaw. Eat Spaw. Lead us to the duergar.*))"',
    ],
    choices: [
      {
        text: 'Convince Glut to bide his time',
        skill: 'Persuasion', dc: 13,
        success: { text: 'You convince Glut that a dead Spaw serves no one. The myconid grumbles, but settles back into the dark.', flags: ['glut_pacified'], xp: 80, next: 'a1_underdark_duergar' },
        fail: { text: 'Glut\'s spores flare with rage. "((*Then Circle Glut will wait no longer.*))" He vanishes into the colony, plotting.', flags: ['glut_hostile'], next: 'a1_underdark_duergar' },
      },
      {
        text: 'Refuse Glut outright',
        success: { text: '"The colony has enough enemies." You turn your back on him and return to Spaw.', flags: ['glut_refused'], next: 'a1_underdark_duergar' },
      },
    ],
    next: 'a1_underdark_duergar',
  },
  {
    id: 'a1_underdark_duergar', act: 'act1_underdark', chapter: 'Act I · The Underdark', title: 'Duergar Raiders',
    location: 'Myconid Colony', theme: 'dungeon',
    intro: ['The duergar raiding party storms the colony, axes high, as Spaw\'s people scatter.'],
    encounter: {
      enemies: ['duergar_guard', 'duergar_guard', 'duergar_guard'], floor: 5, theme: 'dungeon',
      intro: 'The duergar form a shield wall, grey faces grinning beneath their helms.',
      onWin: { text: 'The duergar fall. The myconids sing a low, grateful chord, and Spaw presses a packet of spores into your hands.', flags: ['duergar_defeated'], gold: 80, xp: 200 },
    },
    next: 'a1_sussur',
  },
  {
    id: 'a1_sussur', act: 'act1_underdark', chapter: 'Act I · The Underdark', title: 'The Sussur Tree',
    location: 'Sussur Tree', theme: 'fey', dialogue: 'sussur_tree',
    intro: [
      'A vast tree hangs over a black lake, its branches full of flowers that drink magic from the air. Even your enchanted gear feels muted here.',
      'Sussur bark grows on the lower trunk — the key to a masterwork weapon.',
    ],
    choices: [
      {
        text: 'Harvest the Sussur Bark without waking the bloom',
        skill: 'Arcana', dc: 13,
        success: { text: 'You work with quiet hands and quiet spells. A length of sussur bark comes free, humming softly.', flags: ['sussur_bark'], xp: 100, next: 'a1_bulette' },
        fail: { text: 'The tree shudders. Magic drains from your fingertips in a rush — but you wrench a strip of bark free before the blooms close.', flags: ['sussur_bark', 'sussur_drained'], next: 'a1_bulette' },
      },
      {
        text: 'Leave the tree untouched',
        success: { text: 'You leave the strange tree to its silence and continue down the cavern.', next: 'a1_bulette' },
      },
    ],
    next: 'a1_bulette',
  },
  {
    id: 'a1_bulette', act: 'act1_underdark', chapter: 'Act I · The Underdark', title: 'The Landshark',
    location: 'Underdark Caverns', theme: 'dungeon',
    intro: [
      'The cavern floor explodes. A bulette — an armored landshark of the deep earth — breaches in a shower of stone, mandibles wide.',
    ],
    encounter: {
      enemies: ['bulette_story'], boss: true, floor: 5, theme: 'dungeon',
      intro: 'The bulette dives back under the rock. The ground ripples toward you.',
      onWin: { text: 'The bulette crashes down for the last time. Beyond it, you can smell smoke and hear the distant clang of hammers: Grymforge.', flags: ['bulette_slain'], gold: 70, xp: 220 },
    },
    next: 'a1_grymforge_docks',
  },
  {
    id: 'a1_grymforge_docks', act: 'act1_underdark', chapter: 'Act I · Grymforge', title: 'The Duergar Docks',
    location: 'Grymforge Docks', theme: 'dungeon',
    intro: [
      'A ancient ferry waits at a rickety dock, run by a duergar crew who accept your coin and your silence in equal measure.',
      'Across the dark water, forge-fires paint the cavern walls red. Grymforge.',
    ],
    next: 'a1_nere',
  },
  {
    id: 'a1_nere', act: 'act1_underdark', chapter: 'Act I · Grymforge', title: 'The Trapped Drow',
    location: 'Grymforge', theme: 'dungeon', dialogue: 'nere',
    intro: [
      'Deep gnome slaves haul at rubble blocking a tunnel while a duergar captain shouts orders. Behind the rockfall, a voice rings out with cold command: "Finally."',
      'Nere, a drow True Soul, is trapped. The gnomes say he will kill them the moment he is free.',
    ],
    choices: [
      {
        text: 'Clear the rubble trapping Nere',
        skill: 'Athletics', dc: 13,
        success: { text: 'You heave the last boulder aside and pull Nere free — before he can draw his sword, the deep gnomes press in around him, and the choice is yours.', flags: ['rubble_cleared', 'gnomes_ready'], xp: 90, next: 'a1_nere_confront' },
        fail: { text: 'The rubble shifts slowly, bruising your shoulder. By the time Nere crawls out, the deep gnomes are already cornered. He looks at you with contempt and expectation.', flags: ['rubble_cleared'], next: 'a1_nere_confront' },
      },
      {
        text: 'Leave him buried and lead the deep gnomes out',
        success: { text: 'You turn your back on the drow\'s furious shouts and lead the deep gnomes up the dock stairs to safety.', flags: ['nere_buried', 'gnomes_saved'], xp: 100, next: 'a1_gnomes_saved' },
      },
    ],
    next: 'a1_nere_confront',
  },
  {
    id: 'a1_nere_confront', act: 'act1_underdark', chapter: 'Act I · Grymforge', title: 'Nere\'s Choice',
    location: 'Grymforge', theme: 'dungeon', dialogue: 'nere_follow',
    intro: [
      'Nere straightens his collar, unbothered by the blood on his hands. "You worthless, treacherous little rats," he tells the gnomes. Then he looks at you. "You. You look capable. Side with me, and the Absolute\'s favour is yours."',
      'The deep gnomes look at you with desperate hope.',
    ],
    choices: [
      {
        text: 'Stand with the deep gnomes',
        success: { text: 'You step between Nere and the gnomes. His blade is already out.', flags: ['gnomes_saved'], next: 'a1_nere_fight' },
      },
      {
        text: 'Stand with Nere',
        success: { text: 'You let the gnomes be taken. Nere nods, satisfied, and leads you toward the forge.', flags: ['gnomes_lost', 'nere_ally'], next: 'a1_nere_ally' },
      },
      {
        text: 'Make Nere back down and free the gnomes',
        skill: 'Intimidation', dc: 14,
        success: { text: 'You remind Nere exactly how many duergar are dead at your feet. He hesitates — then spits and lowers his blade, stalking off toward the forge. The gnomes run for the boats.', flags: ['gnomes_saved', 'nere_cowed'], xp: 110, next: 'a1_grymforge' },
        fail: { text: 'Nere laughs in your face. "You think I fear you?" He lunges.', next: 'a1_nere_fight' },
      },
    ],
    next: 'a1_grymforge',
  },
  {
    id: 'a1_nere_fight', act: 'act1_underdark', chapter: 'Act I · Grymforge', title: 'Nere the True Soul',
    location: 'Grymforge', theme: 'dungeon',
    intro: ['Nere and his duergar guards fall upon you in a storm of steel.'],
    encounter: {
      enemies: ['nere_boss', 'duergar_guard', 'duergar_guard'], boss: true, floor: 6, theme: 'dungeon',
      intro: 'Nere\'s shortswords blur. "Die in the Absolute\'s name!"',
      onWin: { text: 'Nere falls. The deep gnomes erupt from the tunnel and seize the docks. Their leader, Wulbren Bongle, clasps your hand. "We won\'t forget this. Moonrise Towers — we\'ll meet again."', flags: ['nere_slain', 'gnomes_saved'], gold: 100, xp: 260 },
    },
    next: 'a1_grymforge',
  },
  {
    id: 'a1_gnomes_saved', act: 'act1_underdark', chapter: 'Act I · Grymforge', title: 'The Deep Gnomes',
    location: 'Grymforge Docks', theme: 'dungeon',
    dialogue: [
      L('Wulbren Bongle', 'You left that drow to rot in the dark. You have no idea what that means to us.'),
      L('Barcus Wroot', 'I told you I would find him! Now — shall we see this forge everyone keeps whispering about?'),
    ],
    intro: ['The freed deep gnomes crowd around you on the docks, filthy, bleeding, and fiercely grateful.'],
    onEnter: { flags: ['gnomes_saved'], xp: 80 },
    next: 'a1_grymforge',
  },
  {
    id: 'a1_nere_ally', act: 'act1_underdark', chapter: 'Act I · Grymforge', title: 'Nere\'s Path',
    location: 'Grymforge', theme: 'dungeon',
    dialogue: [
      L('Nere', 'A sensible choice. The gnomes were always going to die — at least now it is not your problem.'),
      L('Nere', 'The forge lies below. Keep close, and do not touch anything that looks older than the rock.'),
    ],
    intro: ['Nere leads you down the forge stairs, stepping over the broken chains of the deep gnomes as though they were rubble.'],
    onEnter: { flags: ['nere_ally'], xp: 80 },
    next: 'a1_grymforge',
  },
  {
    id: 'a1_grymforge', act: 'act1_underdark', chapter: 'Act I · Grymforge', title: 'The Adamantine Forge',
    location: 'Grymforge', theme: 'dungeon', dialogue: 'forge',
    intro: [
      'The forge chamber opens before you, vast and hot. A platform hangs over a sea of magma, and an ancient mould waits beside a great hammer.',
      'Something moves in the lava — a huge silhouette of metal and heat.',
    ],
    next: 'a1_grym',
  },
  {
    id: 'a1_grym', act: 'act1_underdark', chapter: 'Act I · Grymforge', title: 'Grym',
    location: 'The Adamantine Forge', theme: 'dungeon',
    intro: [
      'The forge roars to life. Lava floods the channels, and from the crucible rises Grym — an adamantine guardian forged to protect the hammer.',
      'Only heat and bludgeoning will crack its shell.',
    ],
    encounter: {
      enemies: ['grym', 'duergar_guard'], boss: true, floor: 6, theme: 'dungeon',
      intro: 'Grym steps from the lava, its adamantine body glowing white-hot.',
      onWin: { text: 'Under the last blow, Grym cracks from crown to heel. The forge hammer cools in its cradle — and in the mould waits a finished piece of adamantine gear.', flags: ['adamantine_forged'], gold: 120, xp: 300 },
    },
    next: 'a1_mountain_pass',
  },
];
