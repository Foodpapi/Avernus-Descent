// Story Mode — Act I: Wilderness (Ravaged Beach through Karlach and the Risen Road).

export const SCENES = [
  {
    id: 'a1_beach', act: 'act1', chapter: 'Act I · Wilderness', title: 'Ravaged Beach',
    location: 'Ravaged Beach', theme: 'forest', dialogue: 'rec_shadowheart',
    intro: [
      'Wreckage from the Nautiloid litters the beach. The sun is too bright after the ship\'s red dark.',
      'Shadowheart is picking her way through the debris, the strange artefact still at her hip.',
    ],
    onEnter: { recruit: 'shadowheart', flags: ['beach_landed'], xp: 20 },
    next: 'a1_astarion',
  },
  {
    id: 'a1_astarion', act: 'act1', chapter: 'Act I · Wilderness', title: 'A Pale Stranger',
    location: 'Beach Wreckage', theme: 'forest', dialogue: 'rec_astarion',
    intro: [
      'Up the path, a pale elf in fine clothes waves you over. "You there! I could use a hand — one of those brain things has me cornered."',
      'His smile is all charm. His eyes are calculating.',
    ],
    choices: [
      {
        text: 'Read him carefully before you step closer',
        skill: 'Insight', dc: 12,
        success: { text: 'You spot the knife under his sleeve before he moves. When he lunges, you are ready — and he laughs, delighted. "Clever thing. Fine, I\'ll travel with you."', flags: ['astarion_trusted'], recruit: 'astarion', xp: 60, next: 'a1_gale' },
        fail: { text: 'He pins you to the sand, dagger at your throat — then the tadpole connects you both. He releases you with a theatrical sigh. "Well. That was embarrassing for everyone."', recruit: 'astarion', gold: -10, next: 'a1_gale' },
      },
      {
        text: 'Offer him a place at your fire',
        success: { text: 'Astarion studies you for a long beat, then sheathes his dagger. "Astarion. I do hope you\'re better at killing illithids than you are at small talk."', recruit: 'astarion', next: 'a1_gale' },
      },
    ],
    next: 'a1_gale',
  },
  {
    id: 'a1_gale', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Unstable Portal',
    location: 'Roadside Portal', theme: 'ruins', dialogue: 'rec_gale',
    intro: [
      'A rune-carved portal ripples beside the road like disturbed water. A hand thrusts out of it, grasping at air.',
      '"A hand! Please! Something helpful — a rope, a vine, a particularly firm handshake!"',
    ],
    choices: [
      {
        text: 'Steady the Weave and pull him through the portal',
        skill: 'Arcana', dc: 12,
        success: { text: 'You trace the portal\'s sigil and it calms beneath your palm. A bearded man stumbles free, robes singed. "Gale of Waterdeep, at your service. You have excellent instincts."', flags: ['gale_portal_stable'], recruit: 'gale', xp: 60, next: 'a1_ruins_crypt' },
        fail: { text: 'The portal snaps at your fingers and spits Gale onto the road in a heap of singed robes. "Ah. Thank you. I think."', recruit: 'gale', next: 'a1_ruins_crypt' },
      },
      {
        text: 'Grab his hand and haul',
        success: { text: 'You drag the wizard out by main force. He lands in the dust, catches his breath, and beams at you. "Gale of Waterdeep. I owe you a meal — and a mystery."', recruit: 'gale', next: 'a1_ruins_crypt' },
      },
    ],
    next: 'a1_ruins_crypt',
  },
  {
    id: 'a1_ruins_crypt', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Overgrown Ruins',
    location: 'Dank Crypt Entrance', theme: 'ruins', dialogue: 'crypt_bandits',
    intro: [
      'Moss-covered steps descend into an old chapel crypt. Voices echo from below — mercenaries, and by the sound of it, they have already found the door.',
      '"Clear off — we got here first!" a man shouts.',
    ],
    choices: [
      {
        text: 'Talk the mercenaries into walking away',
        skill: 'Persuasion', dc: 12,
        success: { text: 'A few careful words and the mercenaries decide the crypt is not worth dying in. They leave a little coin behind in their haste.', flags: ['bandits_talked_down'], gold: 40, xp: 60, next: 'a1_crypt_withers' },
        fail: { text: 'The leader spits and draws steel. "Words are cheap. Blades aren\'t."', next: 'a1_crypt_fight' },
      },
      {
        text: 'Order them off the steps',
        skill: 'Intimidation', dc: 13,
        success: { text: 'One look at the gore on your armour and the mercenaries decide to become adventurers somewhere else. They leave a dropped purse behind.', flags: ['bandits_fled'], gold: 30, xp: 60, next: 'a1_crypt_withers' },
        fail: { text: 'They laugh — then see you are serious, and draw their weapons.', next: 'a1_crypt_fight' },
      },
      {
        text: 'Draw steel and clear the ruins',
        success: { text: 'You descend into the dark, weapon first.', next: 'a1_crypt_fight' },
      },
    ],
    next: 'a1_crypt_withers',
  },
  {
    id: 'a1_crypt_fight', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Dank Crypt',
    location: 'Dank Crypt', theme: 'dungeon',
    intro: ['The crypt\'s dead do not rest quietly. Sarcophagi scrape open as the mercenaries make their stand.'],
    encounter: {
      enemies: ['bandit', 'bandit', 'skeleton', 'skeleton'], floor: 1, theme: 'dungeon',
      intro: 'Bandits and skeletons alike turn toward you in the guttering torchlight.',
      onWin: { text: 'Silence returns to the crypt. Dust settles over broken blades and old bones.', flags: ['crypt_cleared'], gold: 50, xp: 100 },
    },
    next: 'a1_crypt_withers',
  },
  {
    id: 'a1_crypt_withers', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Sarcophagus',
    location: 'Dank Crypt Sanctum', theme: 'dungeon', dialogue: 'withers_sarcophagus',
    intro: [
      'An ornate sarcophagus stands at the heart of the sanctum. As you approach, the lid slides back and a desiccated figure sits up, unbothered by the centuries.',
      '"So thou hast come at last. I am Withers. I shall await thee at thy camp — there are matters of life, death and coin we may discuss."',
    ],
    onEnter: { flags: ['withers_met'], xp: 60 },
    next: 'a1_laezel_cage',
  },
  {
    id: 'a1_laezel_cage', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Cage on the Road',
    location: 'Road to the Grove', theme: 'forest', dialogue: 'laezel_cage',
    intro: [
      'A githyanki cage hangs from a crude frame beside the road, two tieflings standing guard. Inside, Lae\'zel glares at you with yellow eyes.',
      '"You\'ve but one chance. Join me, or die."',
    ],
    choices: [
      {
        text: 'Bend the cage bars apart',
        skill: 'Athletics', dc: 12,
        success: { text: 'The bars groan and give. Lae\'zel drops to the road and gives you a curt nod — from her, a high honour.', flags: ['laezel_respect'], recruit: 'laezel', xp: 60, next: 'a1_grove_gate' },
        fail: { text: 'The bars hold. Lae\'zel kicks the cage loose herself, drops, and stalks past you toward the grove. "Try to keep up."', recruit: 'laezel', next: 'a1_grove_gate' },
      },
      {
        text: 'Shoot the latch off the cage',
        success: { text: 'Your bolt snaps the latch. Lae\'zel steps out and draws her silver sword. "We go to the creche. There is a cure for the ghaik parasite."', recruit: 'laezel', next: 'a1_grove_gate' },
      },
    ],
    next: 'a1_grove_gate',
  },
  {
    id: 'a1_grove_gate', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Emerald Grove Gate',
    location: 'Emerald Grove Gate', theme: 'forest', dialogue: 'zevlor_intro',
    intro: [
      'A stone gate rises out of the hillside. Tiefling refugees crowd behind it while goblins swarm the steps outside.',
      'A one-eyed tiefling commander is shouting orders. "Hold the line! Archers on the ridge!"',
    ],
    encounter: {
      enemies: ['goblin_raider', 'goblin_raider', 'goblin_raider'], floor: 1, theme: 'forest',
      intro: 'Goblins shriek and rush the gate. The tiefling archers loose from above.',
      onWin: { text: 'The last goblin falls on the steps. The tiefling commander grips your arm. "Zevlor. You have the Grove\'s thanks — come inside."', flags: ['grove_gate_saved'], gold: 30, xp: 100 },
    },
    next: 'a1_grove',
  },
  {
    id: 'a1_grove', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Emerald Grove',
    location: 'Emerald Grove', theme: 'forest', dialogue: 'zevlor',
    intro: [
      'Inside the Grove, druids chant around the Idol of Silvanus while tieflings wait in nervous clusters. Zevlor explains the situation: the Archdruid Halsin is missing, the druids are divided, and Kagha is about to seal the Grove.',
      'At the training ring, the Blade of Frontiers is showing tiefling children the right way to hold a sword.',
    ],
    onEnter: { flags: ['grove_entered'], recruit: 'wyll', xp: 40 },
    next: 'a1_kagha',
  },
  {
    id: 'a1_kagha', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Snake Court',
    location: 'Emerald Grove', theme: 'forest', dialogue: 'kagha_court',
    intro: [
      'Kagha, acting First Druid, stands in a ring of stone with a viper coiled at her feet. A young tiefling girl, Arabella, trembles before her.',
      '"A thief is a thief. The snake will judge her."',
    ],
    choices: [
      {
        text: 'Speak for Arabella',
        skill: 'Persuasion', dc: 12,
        success: { text: 'Your words find the druid under the dogma. Kagha\'s jaw tightens, and she calls the viper back. Arabella runs to her mother.', flags: ['arabella_saved'], xp: 80, next: 'a1_kagha_saved' },
        fail: { text: 'Kagha\'s voice cracks like a whip. "You do not know our laws." The viper strikes. Arabella goes still, and the Grove falls silent.', flags: ['arabella_lost'], next: 'a1_kagha_saved' },
      },
      {
        text: 'Read the Shadow Druid sigil at Kagha\'s side',
        skill: 'Insight', dc: 13,
        success: { text: 'You catch the hidden mark on her sash — Shadow Druid work. You name it aloud, and for a moment her composure cracks. Arabella is released while Kagha retreats to confer with her circle.', flags: ['arabella_saved', 'kagha_exposed'], xp: 80, next: 'a1_kagha_saved' },
        fail: { text: 'You cannot make sense of the symbols at her belt. Kagha notices your stare and tightens her hand on her staff.', next: 'a1_kagha_saved' },
      },
      {
        text: 'Step aside — let the druids judge her',
        success: { text: 'You hold your tongue. Kagha nods once, satisfied, and the viper approaches.', flags: ['arabella_lost'], next: 'a1_nettie' },
      },
    ],
    next: 'a1_kagha_saved',
  },
  {
    id: 'a1_kagha_saved', act: 'act1', chapter: 'Act I · Wilderness', title: 'After the Court',
    location: 'Emerald Grove', theme: 'forest', dialogue: 'kagha',
    intro: [
      'The druids return to their chanting around the Idol. Kagha stalks away toward the inner sanctum, her viper trailing behind.',
      'Zevlor is waiting by the stairs. "If Halsin is dead, the ritual will seal the Grove. If he lives, he is at the goblin camp. Either way, we need answers."',
    ],
    next: 'a1_nettie',
  },
  {
    id: 'a1_nettie', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Healer\'s Quarters',
    location: 'Emerald Grove Infirmary', theme: 'forest', dialogue: 'nettie',
    intro: [
      'Nettie, Halsin\'s apprentice, examines the tadpole\'s mark behind your eye. "The only sure cure is the tadpole\'s death — and yours. I can make it painless."',
      'She lifts a small vial from a shelf. Poison, or mercy, depending on where you stand.',
    ],
    choices: [
      {
        text: 'Read her hand before it moves',
        skill: 'Insight', dc: 12,
        success: { text: 'You catch the flicker of her fingers toward the vial and hold her gaze. "I think not." Nettie sighs, sets it down, and tells you everything she knows about Halsin and the goblin camp.', flags: ['nettie_warned'], xp: 60, next: 'a1_dammon' },
        fail: { text: 'She is quick. The vial is at your lips before you think — then she hesitates, and sets it aside. "I\'m sorry. You seem decent."', next: 'a1_dammon' },
      },
      {
        text: 'Tell her you will take your chances',
        success: { text: '"Most do," Nettie says, and tells you where Halsin was headed. "The goblin camp, west of here. Bring him back if he still breathes."', xp: 30, next: 'a1_dammon' },
      },
    ],
    next: 'a1_dammon',
  },
  {
    id: 'a1_dammon', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Infernal Smith',
    location: 'Emerald Grove Forge', theme: 'forest', dialogue: 'dammon',
    intro: [
      'Dammon works a forge tucked behind the druids\' storehouse. The heat rolls off him in waves.',
      '"If you find any infernal iron out there, bring it to me. I have a feeling someone will need it."',
    ],
    onEnter: { flags: ['dammon_met'], xp: 30 },
    next: 'a1_ethel_grove',
  },
  {
    id: 'a1_ethel_grove', act: 'act1', chapter: 'Act I · Wilderness', title: 'Auntie Ethel\'s Stall',
    location: 'Emerald Grove', theme: 'forest', dialogue: 'ethel_grove',
    intro: [
      'A sweet old woman with a stall of potions waves you over. "Hello, petal! Need anything? Cures, tinctures, little miracles?"',
      'Her smile shows rather too many teeth.',
    ],
    next: 'a1_owlbear',
  },
  {
    id: 'a1_owlbear', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Owlbear Cave',
    location: 'Owlbear Cave', theme: 'forest', dialogue: 'owlbear',
    intro: [
      'The cave stinks of blood and musk. An owlbear mother rears up between you and her cub, screeching loud enough to shake dust from the ceiling.',
      'She is not hunting. She is defending.',
    ],
    choices: [
      {
        text: 'Back away slowly, eyes lowered',
        skill: 'Animal Handling', dc: 13,
        success: { text: 'You step back, keeping your voice low. The mother huffs, settles back onto her haunches, and lets you retreat with your skin intact. The cub watches you go with round curious eyes.', flags: ['owlbear_spared'], xp: 90, next: 'a1_owlbear_cub_scene' },
        fail: { text: 'Your foot slips on a loose stone. The owlbear takes it as a charge and lunges.', next: 'a1_owlbear_fight' },
      },
      {
        text: 'Raise your weapons and strike first',
        success: { text: 'You rush her before she can move. It will be bloody.', next: 'a1_owlbear_fight' },
      },
    ],
    next: 'a1_village',
  },
  {
    id: 'a1_owlbear_fight', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Owlbear Mother',
    location: 'Owlbear Cave', theme: 'forest',
    intro: ['The owlbear charges with a scream that echoes off the cave walls.'],
    encounter: {
      enemies: ['owlbear_mother'], boss: true, floor: 2, theme: 'forest',
      intro: 'The mother owlbear rears up, claws wide.',
      onWin: { text: 'The owlbear collapses. In the shadows behind her, a small cub trembles and does not run.', flags: ['owlbear_slain'], gold: 40, xp: 140 },
    },
    next: 'a1_owlbear_cub_scene',
  },
  {
    id: 'a1_owlbear_cub_scene', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Cub',
    location: 'Owlbear Cave', theme: 'forest', dialogue: 'owlbear_cub',
    intro: [
      'The owlbear cub sniffs at your boots, lets out a small chirp, and follows you to the cave mouth.',
      'It does not follow you into the trees — but you have a feeling it knows where to find you.',
    ],
    onEnter: { flags: ['owlbear_cub_friend'], xp: 40 },
    next: 'a1_village',
  },
  {
    id: 'a1_village', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Blighted Village',
    location: 'Blighted Village', theme: 'ruins',
    intro: [
      'The village is quiet in the wrong way. Goblin lookouts crouch on the rooftops, and the windmill\'s sails turn without any wind.',
      'At the well in the square, something skitters far below.',
    ],
    encounter: {
      enemies: ['goblin_raider', 'goblin_raider', 'goblin_raider'], floor: 2, theme: 'ruins',
      intro: 'Goblin lookouts howl and drop from the rooftops as you enter the square.',
      onWin: { text: 'The village falls quiet again. You find a heavy purse in the goblins\' stash and a wide hole beneath the well.', flags: ['village_cleared'], gold: 50, xp: 120 },
    },
    next: 'a1_spider_cave',
  },
  {
    id: 'a1_spider_cave', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Spider Lair',
    location: 'Spider Lair', theme: 'dungeon',
    intro: [
      'Webs fill the cavern beneath the well. Egg sacs pulse in the dark, and something enormous shifts above you on the ceiling.',
      'The Phase Spider Matriarch descends.',
    ],
    encounter: {
      enemies: ['phase_spider_matriarch', 'giant_spider', 'giant_spider'], boss: true, floor: 2, theme: 'dungeon',
      intro: 'The Matriarch phases out of the Ethereal Plane and strikes.',
      onWin: { text: 'You cut your way free of the web, dripping venom and silk. In the Matriarch\'s nest lies a purple gem — and a hint of the Dark Justiciar temple below.', flags: ['spider_matriarch_slain', 'purple_gem'], gold: 60, xp: 180 },
    },
    next: 'a1_hag',
  },
  {
    id: 'a1_hag', act: 'act1', chapter: 'Act I · Wilderness', title: 'Sunlit Wetlands',
    location: 'Sunlit Wetlands', theme: 'fey', dialogue: 'ethel_swamp',
    intro: [
      'A cheerful old woman is being menaced by two brothers with a grudge. "Auntie Ethel! Give us our sister back!"',
      'The idyllic marsh around you smells faintly of rot.',
    ],
    next: 'a1_hag_lair',
  },
  {
    id: 'a1_hag_lair', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Riverside Teahouse',
    location: 'Riverside Teahouse', theme: 'ruins', dialogue: 'ethel_lair',
    intro: [
      'The tea house\'s hearth swings open onto a stairway of damp stone. Below, the air is thick with herbs, rot and old magic.',
      'Auntie Ethel waits at the bottom, her shape twisting between that of a sweet granny and something much older.',
    ],
    encounter: {
      enemies: ['masked_thrall', 'masked_thrall', 'auntie_ethel'], boss: true, floor: 3, theme: 'ruins',
      intro: 'Masked servants lurch from the shadows as Ethel cackles. "Come to my home, interfere in my business — now see what you get!"',
      onWin: { text: 'Ethel sinks to her knees, bleeding and dangerous still. "Wait! Wait just a tick. Let\'s talk, petal. There\'s a bargain to be made."', flags: ['ethel_defeated'], gold: 80, xp: 220 },
    },
    next: 'a1_mayrina',
  },
  {
    id: 'a1_mayrina', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Bargain',
    location: 'Hag\'s Lair', theme: 'ruins', dialogue: 'mayrina_cage',
    intro: [
      'Mayrina hammered in a hanging cage, screaming at you through the bars. "He\'s dead because of her! She promised to bring him back — she promised!"',
      'Ethel kneels in the muck, one hand raised. "The girl can walk free. You can have something more. A little gift of power. What do you say?"',
    ],
    choices: [
      {
        text: 'Convince Mayrina that Ethel\'s bargain was a lie',
        skill: 'Persuasion', dc: 13,
        success: { text: 'You get the cage open and hold Mayrina\'s gaze until the fight goes out of her. She drops the locket Ethel gave her and walks out on her own feet.', flags: ['mayrina_saved'], xp: 100, next: 'a1_risen_road' },
        fail: { text: 'She screams at you and runs into the tunnel without looking back. At least she is alive to hate you.', flags: ['mayrina_saved', 'mayrina_bitter'], next: 'a1_risen_road' },
      },
      {
        text: 'Take the hag\'s offered bargain',
        skill: 'Intimidation', dc: 12,
        success: { text: 'You leave Ethel alive, hair shorn and pride bruised, an old deal struck. Mayrina walks free with a curse on her lips — and a strand of hag\'s hair now rest in your pouch.', flags: ['hag_bargain', 'mayrina_saved'], gold: 100, xp: 80, next: 'a1_risen_road' },
        fail: { text: 'Ethel\'s smile curdles. "A deal needs two willing parties, petal." She vanishes in a cloud of smoke, and you are left cutting Mayrina down yourself.', flags: ['mayrina_saved', 'hag_refused'], next: 'a1_risen_road' },
      },
    ],
    next: 'a1_risen_road',
  },
  {
    id: 'a1_risen_road', act: 'act1', chapter: 'Act I · Wilderness', title: "The Risen Road",
    location: "Risen Road",  theme: 'mountain_pass', dialogue: 'gnoll_flind',
    intro: [
      'A pack of gnolls surrounds a cave mouth where two Zhentarim survivors are pinned down. Their leader, Flind, carries a flail that hums with psychic hunger.',
      'The gnolls turn as one.',
    ],
    encounter: {
      enemies: ['gnoll_warrior', 'gnoll_warrior', 'gnoll_flind'], boss: true, floor: 3, theme: 'mountain_pass',
      intro: 'Flind snarls and the pack surges forward.',
      onWin: { text: 'With their leader fallen, the gnolls scatter. The Zhentarim survivors emerge, shaken, and press a pouch into your hands.', flags: ['gnolls_defeated'], gold: 60, xp: 200 },
    },
    next: 'a1_waukeens',
  },
  {
    id: 'a1_waukeens', act: 'act1', chapter: 'Act I · Wilderness', title: 'Waukeen\'s Rest',
    location: "Waukeen's Rest", theme: 'town',
    intro: [
      'The inn is burning. Flaming Fists run between flames, and from the upper floor comes a woman\'s voice — Counsellor Florrick, trapped behind a barred door.',
      'The roof groans.',
    ],
    choices: [
      {
        text: 'Force the burning door open',
        skill: 'Athletics', dc: 13,
        success: { text: 'The door splinters inward. You drag Florrick through the smoke and down the stairs as the roof collapses behind you. "My thanks," she coughs. "The Grand Duke has been taken. Find him."', flags: ['florrick_saved'], xp: 100, next: 'a1_zhentarim' },
        fail: { text: 'Heat and smoke beat you back. A Flaming Fist smashes the door from the other side — too late. Florrick\'s body is not among the survivors.', flags: ['florrick_lost'], next: 'a1_zhentarim' },
      },
      {
        text: 'Find another way through the smoke',
        skill: 'Investigation', dc: 12,
        success: { text: 'You spot a servant\'s hatch behind the taproom fire. Through it, you reach Florrick and lead her to safety.', flags: ['florrick_saved'], xp: 100, next: 'a1_zhentarim' },
        fail: { text: 'By the time you find a path, the upper floor has fallen. Waukeen\'s Rest is lost.', flags: ['florrick_lost'], next: 'a1_zhentarim' },
      },
    ],
    next: 'a1_zhentarim',
  },
  {
    id: 'a1_zhentarim', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Zhentarim Hideout',
    location: 'Zhentarim Hideout', theme: 'dungeon', dialogue: 'zhentarim',
    intro: [
      "Below the Risen Road, a cellar door hides a Zhentarim hideout. A wounded agent watches you from behind a crate, hand on a crossbow.",
      '"You\'re not with the Absolute, are you? We had a cargo. Something in a chest. It\'s gone now."',
    ],
    next: 'a1_karlach',
  },
  {
    id: 'a1_karlach', act: 'act1', chapter: 'Act I · Wilderness', title: 'The Blade and the Devil',
    location: "Risen Road Toll House", theme: 'mountain_pass', dialogue: 'rec_karlach',
    intro: [
      'Wyll has tracked a devil to the old toll house. Inside, a tall tiefling woman with one horn and fire in her chest raises her hands.',
      '"Hold up! One more step and I put a bolt through you — wait. You\'re not with the paladins, are you?"',
      'The false paladins of Tyr burst in behind you, blades already drawn.',
    ],
    encounter: {
      enemies: ['anders_paladin', 'masked_thrall', 'masked_thrall'], boss: true, floor: 3, theme: 'mountain_pass',
      intro: 'Anders raises his greatsword. "The devil dies — and so do her new friends."',
      onWin: { text: 'Anders falls. Karlach lowers her bolt and grins, steam curling from her chest. "Well! Look at that. Traitors dealt with, and a new crew to run with. I\'m Karlach. Let\'s find that smith of yours."', flags: ['karlach_recruited'], recruit: 'karlach', gold: 60, xp: 220 },
    },
    next: 'a1_karlach_engine',
  },
  {
    id: 'a1_karlach_engine', act: 'act1', chapter: 'Act I · Wilderness', title: 'Infernal Iron',
    location: 'Emerald Grove Forge', theme: 'forest', dialogue: 'rec_karlach_healed',
    intro: [
      'Dammon studies Karlach\'s engine by the light of the forge. "I can patch it, not fix it. Not yet. Bring me more infernal iron and I\'ll try something bolder in the shadow-cursed lands."',
      'Karlach flexes her hands, feeling the first cool breath of relief in ten years.',
    ],
    onEnter: { flags: ['karlach_engine_cooled'], xp: 80 },
    next: 'a1_goblin_camp_gate',
  },
];
