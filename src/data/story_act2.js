// Story Mode — Act II: The Gloam-Cursed Lands (Last Ember Inn → Duskrise
// Towers → Gauntlet of Nyxa → the Moonchord → the Apostle of Vharos).

const L = (s, t) => ({ s, t });

export const SCENES = [
  {
    id: 'a2_shadow_lands', act: 'act2', chapter: 'Act II · The Gloam-Cursed Lands', title: 'Into the Shadows',
    location: 'Gloam-Cursed Lands', theme: 'ruins',
    dialogue: [
      L('Nyxara', 'The darkness here is not empty. It watches. Keep to the torchlight — and do not stray from the roads.'),
      L('Mordain', 'A curse of this magnitude needs an anchor. Something — or someone — is holding it in place.'),
      L('Lae\'zel', 'The shadows are a nuisance. The Dominion\'s fortress is the true target.'),
    ],
    intro: [
      'The Mountain Pass descends into a land bleached of colour. Shadows drift across the road like living smoke, and the air tastes of ash and old grief.',
      'Ahead, a cluster of lanterns resolves into a fortified inn: Last Ember.',
    ],
    onEnter: { flags: ['entered_shadow_lands'], xp: 60 },
    next: 'a2_last_light',
  },
  {
    id: 'a2_last_light', act: 'act2', chapter: 'Act II · Last Ember Inn', title: 'Last Ember Inn',
    location: 'Last Ember Inn', theme: 'tavern',
    dialogue: [
      L('Tessaly', 'Well. You are not shadows, and you are not Dominion. That makes you either allies or a very interesting problem.'),
      L('Tessaly', 'I am Tessaly. High Greycloak, and the reason this inn still stands. The curse will eat you alive out there — stay close to the light.'),
      L('Isolde', 'I am Isolde. Lunara\'s blessing keeps the shadows from the inn. As long as I live, these people have a refuge.'),
    ],
    intro: [
      'Inside Last Ember Inn, refugees and Greycloaks crowd around hearth-fires, their faces drawn but defiant. Tessaly holds court beside the bar, her gaze missing nothing.',
      'On the balcony, a pale-haired cleric of Lunara prays over a ward of silver light.',
    ],
    onEnter: { flags: ['last_light_found'], recruit: 'jaheira', xp: 80 },
    next: 'a2_isobel',
  },
  {
    id: 'a2_isobel', act: 'act2', chapter: 'Act II · Last Ember Inn', title: 'The Winged Horror',
    location: 'Last Ember Inn', theme: 'tavern',
    intro: [
      'The ward flares. A winged horror crashes through the balcony doors, shadows boiling around it — and behind it, a face you know from the Cinder Guard.',
      '"Isolde!" Marvik shouts. "The Dominion offers you a place at Maldrec\'s side. Come quietly."',
      'Isolde raises her holy symbol. "Never."',
    ],
    encounter: {
      enemies: ['marcus_winged', 'winged_horror', 'winged_horror'], boss: true, floor: 6, theme: 'tavern',
      intro: 'Marvik and his horrors dive at Isolde. Keep her alive!',
      onWin: { text: 'Marvik falls, his wings folding into smoke. Isolde lowers her symbol and touches your brow. "Lunara\'s light go with you. The shadows will still hunger for you out there — but they will not take you easily."', flags: ['isobel_saved'], gold: 80, xp: 260 },
    },
    next: 'a2_dammon_engine',
  },
  {
    id: 'a2_dammon_engine', act: 'act2', chapter: 'Act II · Last Ember Inn', title: 'A Cooler Heart',
    location: 'Last Ember Inn Forge', theme: 'tavern',
    dialogue: [
      L('Doran', 'This is the infernal iron I asked for. Hold still, Korra — this will sting a good deal less than the last ten years.'),
      L('Korra', 'Gods. I can feel my own heartbeat. I can feel cold air. I can... touch?'),
      L('Doran', 'Your engine is stable. Not cured — I will not lie to you — but stable. You can touch people again.'),
      L('Korra', 'Thank you. I mean it. Both of you.'),
    ],
    intro: ['Doran clears his workbench in the corner of the inn and sets to work on Korra\'s engine, hammer ringing against infernal iron.'],
    onEnter: { flags: ['karlach_engine_fixed', 'karlach_touchable'], xp: 100 },
    next: 'a2_moonlantern',
  },
  {
    id: 'a2_moonlantern', act: 'act2', chapter: 'Act II · The Gloamlantern', title: 'The Dominionist Convoy',
    location: 'Ruined Road', theme: 'forest',
    dialogue: [
      L('Kar\'niss', 'Praise the Dominion! The lantern is ours, and the shadows part for Her faithful.'),
      L('Tessaly', 'That drider is leading the convoy. Take the lantern — without it, we cannot cross the deep shadows to Duskrise.'),
    ],
    intro: [
      'A Greycloak ambush party waits in the ditch beside the road as a convoy of Dominionists approaches, led by a drider carrying a glowing moonlantern.',
      'Kar\'niss the drider skitters ahead of his cultists, hissing orders at the spider-riders around him.',
    ],
    encounter: {
      enemies: ['kar_niss', 'winged_horror', 'winged_horror'], boss: true, floor: 6, theme: 'forest',
      intro: 'The Greycloaks loose their arrows as Kar\'niss rears up, the moonlantern swinging from his claw.',
      onWin: { text: 'Kar\'niss screeches and scuttles into the dark, leaving the moonlantern rolling on the road. Inside, something tiny beats its wings against the glass.', flags: ['moonlantern_taken'], gold: 70, xp: 280 },
    },
    next: 'a2_moonlantern_pixie',
  },
  {
    id: 'a2_moonlantern_pixie', act: 'act2', chapter: 'Act II · The Gloamlantern', title: 'The Pixie in the Lantern',
    location: 'Ruined Road', theme: 'forest',
    intro: [
      'A pixie glares at you through the moonlantern\'s glass. "Let me out, and I\'ll give you a blessing that keeps the shadows off you for good. Or keep me caged and carry your lantern like a dullard. Your choice."',
    ],
    choices: [
      {
        text: 'Free the pixie from the Gloamlantern',
        skill: 'Arcana', dc: 12,
        success: { text: 'You pop the latch. The pixie zips to your shoulder, laughs, and dusts you with tiny gold sparks. "A blessing, as promised. The shadows won\'t touch you now, darling. Try not to die anyway."', flags: ['pixie_blessing'], xp: 120, next: 'a2_reithwin' },
        fail: { text: 'Your fingers slip on the catch and the lantern cracks — the pixie escapes in a huff, but her blessing settles on you all the same.', flags: ['pixie_blessing', 'pixie_grumpy'], next: 'a2_reithwin' },
      },
      {
        text: 'Keep the lantern as it is',
        success: { text: 'You carry the lantern yourself. The pixie sulks in her glass prison, but the light holds the shadows at bay.', flags: ['pixie_still_caged'], next: 'a2_reithwin' },
      },
    ],
    next: 'a2_reithwin',
  },
  {
    id: 'a2_reithwin', act: 'act2', chapter: 'Act II · Morrowmere Town', title: 'Morrowmere Town',
    location: 'Morrowmere Town', theme: 'town',
    intro: [
      'Morrowmere was once a prosperous town. Now it is a graveyard of grey stone and drifting shadow, its streets patrolled by things that remember being people.',
      'Three buildings still hold lights: a tollhouse, a tavern called the Dimming Moon, and the House of Mending.',
    ],
    next: 'a2_tollhouse',
  },
  {
    id: 'a2_tollhouse', act: 'act2', chapter: 'Act II · Morrowmere Town', title: 'The Tollhouse',
    location: 'Morrowmere Tollhouse', theme: 'ruins',
    dialogue: [
      L('Orvella Draeven', 'Toll! Nothing enters, nothing leaves. Nothing changes. Not while the gold is mine.'),
      L('Mordain', 'She is fused with the tollhouse\'s curse. If we untangle the logic of her greed, she might simply... let go.'),
    ],
    intro: [
      'Inside the tollhouse, piles of cursed gold brim from every corner. At their centre sits Orvella Draeven, daughter of Maldrec, her skin stiff with gold leaf.',
      'She does not so much attack as wait for you to pay — or die.',
    ],
    choices: [
      {
        text: 'Convince Orvella to let the tollhouse go',
        skill: 'Persuasion', dc: 14,
        success: { text: 'You refuse to pay, and name the one debt she can never settle: her father\'s curse. Gold runs from her eyes like tears. "Then... the toll is paid." She crumbles into a pile of empty coins.', flags: ['gerringothe_spared'], xp: 150, next: 'a2_waning_moon' },
        fail: { text: '"Then you have nothing worth paying," she hisses. The gold rises around her like a tide.', next: 'a2_tollhouse_fight' },
      },
      {
        text: 'Find the flaw in her golden logic',
        skill: 'Investigation', dc: 13,
        success: { text: 'You spot the one coin that does not betray itself as cursed. You flick it away, and Orvella\'s obsession collapses with it. She exhales centuries of greed and is gone.', flags: ['gerringothe_spared'], xp: 150, next: 'a2_waning_moon' },
        fail: { text: 'Every coin looks the same. A thousand frowns turn on you at once.', next: 'a2_tollhouse_fight' },
      },
      {
        text: 'Fight her',
        success: { text: 'You raise your weapons against the golden curse.', next: 'a2_tollhouse_fight' },
      },
    ],
    next: 'a2_waning_moon',
  },
  {
    id: 'a2_tollhouse_fight', act: 'act2', chapter: 'Act II · Morrowmere Town', title: 'Orvella Draeven',
    location: 'Morrowmere Tollhouse', theme: 'ruins',
    intro: ['Gold comes alive around you, whipping through the air like blades.'],
    encounter: {
      enemies: ['gerringothe_thorm', 'shadow', 'shadow'], boss: true, floor: 7, theme: 'ruins',
      intro: 'Orvella rises on a chair of coins, screaming about thieves.',
      onWin: { text: 'The golden woman shatters, and coins rain across the floor for a long moment before the curse takes them.', flags: ['gerringothe_slain'], gold: 140, xp: 280 },
    },
    next: 'a2_waning_moon',
  },
  {
    id: 'a2_waning_moon', act: 'act2', chapter: 'Act II · Morrowmere Town', title: 'The Dimming Moon',
    location: 'The Dimming Moon', theme: 'tavern',
    dialogue: [
      L('Thadrick Draeven', 'Another... another drinker! Come, come! Drink with Thadrick, and he will... tell you things. Or fight you. Mostly drink.'),
      L('Korra', 'That is not a man, that is a brewery with legs.'),
    ],
    intro: [
      'The tavern reeks of ale and rot. Thadrick Draeven, bloated and stitched with tap-taps, sprawls across the taproom floor among vats of cursed brew.',
      'He raises a tankard the size of a barrel and pushes three more toward you.',
    ],
    choices: [
      {
        text: 'Match Thadrick drink for drink and keep your story straight',
        skill: 'Deception', dc: 13,
        success: { text: 'You tell him a tale about a drunkard, a devil and a very rude goat. Thadrick laughs until the vats foam over — the curse boils out of him with the ale, and he sinks into a peaceful heap.', flags: ['thisobald_spared'], xp: 150, next: 'a2_house_of_healing' },
        fail: { text: 'Your story stumbles. Thadrick\'s laugh turns to a gurgling roar. "Liar! Liars don\'t get another round!"', next: 'a2_waning_moon_fight' },
      },
      {
        text: 'Spin a tale wilder than his ale',
        skill: 'Performance', dc: 14,
        success: { text: 'You climb onto the bar and give the performance of your life — a ballad of the Dimming Moon and its doomed brewer. Thadrick weeps, toasts you, and collapses in a puddle of freed curse and spilled ale.', flags: ['thisobald_spared'], xp: 150, next: 'a2_house_of_healing' },
        fail: { text: 'The tune is wrong, the rhyme is worse, and Thadrick decides to drink you instead.', next: 'a2_waning_moon_fight' },
      },
      {
        text: 'Draw steel',
        success: { text: 'You have a feeling this will get very wet.', next: 'a2_waning_moon_fight' },
      },
    ],
    next: 'a2_house_of_healing',
  },
  {
    id: 'a2_waning_moon_fight', act: 'act2', chapter: 'Act II · Morrowmere Town', title: 'Thadrick Draeven',
    location: 'The Dimming Moon', theme: 'tavern',
    intro: ['Thadrick lurches to his feet, cursed brew spewing from the vats around him.'],
    encounter: {
      enemies: ['thisobald_thorm', 'shadow'], boss: true, floor: 7, theme: 'tavern',
      intro: 'Thadrick swings a barrel-sized fist, roaring a toast.',
      onWin: { text: 'The brewer crashes onto his own bar. The cursed brew hisses away into the floorboards.', flags: ['thisobald_slain'], gold: 120, xp: 280 },
    },
    next: 'a2_house_of_healing',
  },
  {
    id: 'a2_house_of_healing', act: 'act2', chapter: 'Act II · Morrowmere Town', title: 'The House of Mending',
    location: 'House of Mending', theme: 'ruins',
    dialogue: [
      L('Vareth Draeven', 'Welcome, students, to today\'s lesson. Today we ask: what is the correct treatment for a patient who cannot be cured?'),
      L('Vareth Draeven', 'Do not be shy. Take up your blades. Show me your diagnosis.'),
      L('Nyxara', 'Those "nurses" were people once. He is using them as instruments.'),
    ],
    intro: [
      'The operating theatre is lit by ghostly blue flame. Vareth Draeven, Maldrec\'s son, presides over his nurses with a bone saw and a surgeon\'s smile.',
      'On a table near the back, a Cinder Guard soldier lies comatose — Ardyn Caldor.',
    ],
    choices: [
      {
        text: 'Turn Vareth\'s nurses against him with words',
        skill: 'Persuasion', dc: 14,
        success: { text: 'You twist his own lesson back on him: what is the treatment for a surgeon who delights in pain? The nurses pause, heads turning. Then they turn on Vareth with their blades and saws. He is dead before he finishes his next sentence.', flags: ['malus_spared'], xp: 150, next: 'a2_art_cullagh' },
        fail: { text: '"A poor diagnosis!" Vareth shrieks. The nurses lunge.', next: 'a2_malus_fight' },
      },
      {
        text: 'Show the nurses what a real healer does',
        skill: 'Medicine', dc: 13,
        success: { text: 'You kneel beside a wounded nurse and actually help. Something in the others wakes. They look at Vareth, and remember what he did to them. Then they pick up their blades and turn.', flags: ['malus_spared'], xp: 150, next: 'a2_art_cullagh' },
        fail: { text: 'Vareth laughs at your bedside manner. "Wrong instrument, student!"', next: 'a2_malus_fight' },
      },
      {
        text: 'Strike first',
        success: { text: 'You will not wait for his lesson to end.', next: 'a2_malus_fight' },
      },
    ],
    next: 'a2_art_cullagh',
  },
  {
    id: 'a2_malus_fight', act: 'act2', chapter: 'Act II · Morrowmere Town', title: 'Vareth Draeven',
    location: 'House of Mending', theme: 'ruins',
    intro: ['Vareth and his nurses surround you with drawn scalpels and dead eyes.'],
    encounter: {
      enemies: ['malus_thorm', 'shadow', 'shadow'], boss: true, floor: 7, theme: 'ruins',
      intro: 'Vareth raises a bone saw. "Hold still — this will only hurt forever."',
      onWin: { text: 'Vareth collapses in a heap of surgical tools. The nurses stand still for a moment, then simply fall where they are, released.', flags: ['malus_slain'], gold: 120, xp: 280 },
    },
    next: 'a2_art_cullagh',
  },
  {
    id: 'a2_art_cullagh', act: 'act2', chapter: 'Act II · Morrowmere Town', title: 'Ardyn Caldor\'s Lute',
    location: 'House of Mending', theme: 'ruins',
    dialogue: [
      L('Ardyn Caldor', 'Thanel... he\'s trapped. The shadow... Maldrec split him in two. One half sleeps in the lake. The other... plays in the dark.'),
      L('Faelan', 'Thanel is the spirit of this land. If both halves are brought together, the Gloam Curse can be lifted. I will need to go into the lake portal — protect it while I work.'),
    ],
    intro: ['Ardyn Caldor wakes with a gasp at the sound of his old lute, clutching your sleeve with surprising strength.'],
    onEnter: { flags: ['art_awake'], xp: 100 },
    next: 'a2_curse',
  },
  {
    id: 'a2_curse', act: 'act2', chapter: 'Act II · The Gloam Curse', title: 'Defend the Portal',
    location: 'Gloam-Cursed Lands', theme: 'ruins',
    intro: [
      'By a dark lake, Faelan kneels in the mud and opens a way into the Gloamrealm. His body goes still; his spirit dives through.',
      'The shadows sense the breach at once. They pour toward the portal like water downhill.',
    ],
    encounter: {
      enemies: ['shadow', 'shadow', 'shadow', 'shadow'], floor: 7, theme: 'ruins',
      intro: 'Shades claw out of the dark, reaching for the portal.',
      onWin: { text: 'The last shade disperses as Faelan\'s eyes open. "I have found him — the other half of Thanel. A child called Olven, playing hide-and-seek in the old house. We must bring him home."', flags: ['portal_defended'], xp: 260 },
    },
    next: 'a2_oliver',
  },
  {
    id: 'a2_oliver', act: 'act2', chapter: 'Act II · The Gloam Curse', title: 'Olven',
    location: 'House of Mending', theme: 'ruins',
    dialogue: [
      L('Olven', 'You found me! But I don\'t want to go back. It\'s safe here, in the dark. Nobody leaves, nobody dies, nobody changes.'),
      L('Faelan', 'The boy is a part of this land, not its prisoner. Show him what he is missing — gently, if you can.'),
    ],
    intro: [
      'In the ruined house at the edge of the lake, Olven sits at a tea table set for a family that is no longer there. Shadows gather behind him.',
      'When you step forward, he stamps his foot and the shadows rise.',
    ],
    encounter: {
      enemies: ['oliver', 'shadow', 'shadow'], boss: true, floor: 8, theme: 'ruins',
      intro: 'Olven\'s eyes go black. The shadows take shape and lunge.',
      onWin: { text: 'The shadows dissolve. Olven looks up at you, small and frightened and very tired. "Can I go home now?" Faelan takes his hand, and for the first time in a hundred years, sunlight breaks over the Gloam-Cursed Lands.', flags: ['thaniel_whole', 'shadow_curse_lifted'], gold: 80, xp: 340 },
    },
    next: 'a2_towers',
  },
  {
    id: 'a2_towers', act: 'act2', chapter: 'Act II · Duskrise Spire', title: 'Duskrise Spire',
    location: 'Duskrise Spire', theme: 'dungeon',
    dialogue: [
      L('Z\'rell', 'A Sworn Soul, and late. Maldrec does not like to be kept waiting. Go down to the prison and make yourself useful.'),
      L('Nyxara', 'Maldrec Draeven. The man who cursed this land. He is here — and the Dominion has given him a Nullstone.'),
    ],
    intro: [
      'Duskrise Spire rises from the shadows like a black fist. Inside, the Dominion\'s faithful move through halls of cold marble.',
      'A half-orc Sworn Soul named Z\'rell watches you pass from the main stair.',
    ],
    next: 'a2_prisoners',
  },
  {
    id: 'a2_prisoners', act: 'act2', chapter: 'Act II · Duskrise Spire', title: 'The Prisoners',
    location: 'Duskrise Spire Dungeon', theme: 'dungeon',
    dialogue: [
      L('Wurn Brindle', 'You! You\'re the one from Anvilforge! The cult\'s got tieflings and my gnomes locked up down here. Get us out, and we\'ll take the boat to Ember\'s Gate.'),
      L('Tiefling Prisoner', 'They\'re taking people up to the tower for... for "questioning". Please. We don\'t have long.'),
    ],
    intro: [
      'The dungeon reeks of iron and fear. Deep gnomes and tiefling refugees crowd behind iron bars while duergar guards pace the walkway.',
      'They look up as you enter — and recognize a face that might mean rescue.',
    ],
    encounter: {
      enemies: ['duergar_guard', 'duergar_guard', 'shadow'], floor: 8, theme: 'dungeon',
      intro: 'The duergar guards snap to attention and raise their picks.',
      onWin: { text: 'The guards fall, and the cell doors swing open. Wurn directs the freed prisoners to the boat while a tiefling presses a pouch of saved coin into your hand.', flags: ['prisoners_freed'], gold: 120, xp: 320 },
    },
    next: 'a2_minthara_rescue',
  },
  {
    id: 'a2_minthara_rescue', act: 'act2', chapter: 'Act II · Duskrise Spire', title: 'The Nightwarden\'s Cell',
    location: 'Duskrise Spire Dungeon', theme: 'dungeon',
    intro: [
      'At the far end of the dungeon, behind a reinforced door, a drow woman sits in the dark of a holding cell. Vindra.',
      'If you knocked her out at the goblin camp, she is still alive — and the Dominion is not finished with her.',
    ],
    branch: [
      { flag: 'minthara_spared', next: 'a2_minthara_free' },
      { next: 'a2_mausoleum' },
    ],
    next: 'a2_mausoleum',
  },
  {
    id: 'a2_minthara_free', act: 'act2', chapter: 'Act II · Duskrise Spire', title: 'Vindra\'s Freedom',
    location: 'Duskrise Spire Dungeon', theme: 'dungeon',
    dialogue: [
      L('Vindra', 'You. I remember you. You knocked me senseless and left me alive — a mistake the Dominion has been correcting with pain ever since.'),
      L('Vindra', 'They took my mind and put a parasite in it. You carry the Shardstone. You are the only reason I can still hear my own thoughts.'),
      L('Vindra', 'Let me out, and my blade is yours. Maldrec dies. The Dominion falls.'),
    ],
    intro: ['The cell door groans open. Vindra rises, steadying herself against the wall, and looks at you with cold, clear eyes.'],
    onEnter: { flags: ['minthara_recruited'], recruit: 'minthara', xp: 140 },
    next: 'a2_mausoleum',
  },
  {
    id: 'a2_mausoleum', act: 'act2', chapter: 'Act II · Gauntlet of Nyxa', title: 'The Grand Mausoleum',
    location: 'Grand Mausoleum', theme: 'dungeon',
    intro: [
      'Behind Duskrise Spire, a mausoleum door opens onto stairways that descend far beyond any Draeven tomb.',
      'The air grows colder with every step, the shadows less like weather and more like a presence.',
    ],
    next: 'a2_gauntlet',
  },
  {
    id: 'a2_gauntlet', act: 'act2', chapter: 'Act II · Gauntlet of Nyxa', title: 'The Gauntlet of Nyxa',
    location: 'Gauntlet of Nyxa', theme: 'dungeon',
    dialogue: [
      L('Nyxara', 'The Gauntlet of Nyxa. Lady Nyxa\'s trials. If I pass them, I may become a Gloomblade.'),
      L('Zaroth', 'Ah, visitors! I am Zaroth, necromancer in the service of Lord Maldrec. Do not mind my ghouls — they are quite house-trained.'),
    ],
    intro: [
      'The Gauntlet unfolds in darkness: a soft-step trial, a hall of mirrors, and a faith-leap across invisible paths above a chasm.',
      'Umbral gems unlock the lift down into the Gloamrealm.',
    ],
    choices: [
      {
        text: 'Cross the Faith-Leap trial by memory',
        skill: 'Acrobatics', dc: 13,
        success: { text: 'You close your eyes and follow the path you saw in the mosaic. Your feet find solid stone at every step, and the final Umbral Gem hums into your palm.', flags: ['trials_passed'], xp: 150, next: 'a2_yurgir' },
        fail: { text: 'Halfway across, your foot slips — you throw yourself forward and catch the ledge, bruised but alive. The trial yields its gem anyway.', flags: ['trials_bruised'], next: 'a2_yurgir' },
      },
      {
        text: 'Unravel the Self-Same trial\'s mirror magic',
        skill: 'Arcana', dc: 13,
        success: { text: 'You understand the trick before the mirror duplicates can strike: they are you, but slower. You out-think yourself, and the mirror shatters.', flags: ['trials_passed'], xp: 150, next: 'a2_yurgir' },
        fail: { text: 'Your reflection moves a heartbeat before you do. You weather the blows and break the mirror by force, bloodied.', flags: ['trials_bruised'], next: 'a2_yurgir' },
      },
    ],
    next: 'a2_yurgir',
  },
  {
    id: 'a2_yurgir', act: 'act2', chapter: 'Act II · Gauntlet of Nyxa', title: 'Khargul the Orthon',
    location: 'Gauntlet of Nyxa', theme: 'dungeon',
    dialogue: [
      L('Khargul', 'Another contract? No... you are not mine to hunt. Leave, or be added to the pile.'),
      L('Vaelis', 'That orthon is bound by a contract. If we learn its terms, we might turn it against itself.'),
    ],
    intro: [
      'In a vaulted hall hung with the bodies of Gloomblades, a massive orthon prowls amid his merregon pack. This is Khargul, bound by Vesperin\'s contract to kill every Duskblade in the Gauntlet.',
      'He has done his work well. He has been doing it for a very long time.',
    ],
    choices: [
      {
        text: 'Convince Khargul to break his contract',
        skill: 'Persuasion', dc: 15,
        success: { text: 'You find the loophole in Vesperin\'s wording: Khargul must kill all the Duskblades, but he was ordered to do it alone. His own merregons are witnesses — and accomplices. Enraged, he realizes the trick and destroys himself rather than serve that contract another moment.', flags: ['yurgir_spared'], xp: 180, next: 'a2_balthazar' },
        fail: { text: 'Khargul listens, then shakes his head. "Vesperin\'s words are a cage. If you want me free, come and break it."', next: 'a2_yurgir_fight' },
      },
      {
        text: 'Find the loophole in Vesperin\'s song',
        skill: 'Investigation', dc: 14,
        success: { text: 'You question the merregons and piece together Vesperin\'s hidden clauses. When you speak the trick aloud, Khargul roars with bitter laughter and turns his crossbow on his own pack before falling on it himself.', flags: ['yurgir_spared'], xp: 180, next: 'a2_balthazar' },
        fail: { text: 'The clauses tangle under your scrutiny. Khargul has no patience for scholars.', next: 'a2_yurgir_fight' },
      },
      {
        text: 'Fight the orthon',
        success: { text: 'You notch your weapons against a devil of the Nine Hells.', next: 'a2_yurgir_fight' },
      },
    ],
    next: 'a2_balthazar',
  },
  {
    id: 'a2_yurgir_fight', act: 'act2', chapter: 'Act II · Gauntlet of Nyxa', title: 'Khargul the Orthon',
    location: 'Gauntlet of Nyxa', theme: 'dungeon',
    intro: ['Khargul raises his infernal crossbow and roars. The shadows stir behind him.'],
    encounter: {
      enemies: ['yurgir', 'shadow', 'shadow'], boss: true, floor: 8, theme: 'dungeon',
      intro: 'A bolt of hellfire screams past your ear.',
      onWin: { text: 'The orthon crashes to the stone. In the silence afterward, one of his merregons presses Vesperin\'s contract into your hand before dissolving.', flags: ['yurgir_slain'], gold: 120, xp: 340 },
    },
    next: 'a2_balthazar',
  },
  {
    id: 'a2_balthazar', act: 'act2', chapter: 'Act II · Gauntlet of Nyxa', title: 'Zaroth',
    location: 'Gauntlet of Nyxa', theme: 'dungeon',
    dialogue: [
      L('Zaroth', 'You have done well to reach this far. Help me capture the Moonchord, and Maldrec will reward you beyond measure.'),
      L('Nyxara', 'The Moonchord is the source of Maldrec\'s immortality. If she dies, he can be killed.'),
    ],
    intro: [
      'Zaroth waits at the edge of the great chasm, a lantern of souls swinging from his staff and ghouls crowding the shadows at his back.',
      'He wants the Moonchord — and he has not yet decided whether to use you or kill you.',
    ],
    choices: [
      {
        text: 'Play along with Zaroth until the Moonchord is in sight',
        skill: 'Deception', dc: 14,
        success: { text: 'You offer to help him open the way. He turns his back to gloat at the chasm — and you take him then.', flags: ['balthazar_tricked'], xp: 120, next: 'a2_balthazar_fight' },
        fail: { text: '"A poor liar," Zaroth sneers. His ghouls rise.', next: 'a2_balthazar_fight' },
      },
      {
        text: 'Attack Zaroth now',
        success: { text: 'You will not let him near the Moonchord.', next: 'a2_balthazar_fight' },
      },
    ],
    next: 'a2_nightsong',
  },
  {
    id: 'a2_balthazar_fight', act: 'act2', chapter: 'Act II · Gauntlet of Nyxa', title: 'Zaroth\'s Ghouls',
    location: 'Gauntlet of Nyxa', theme: 'dungeon',
    intro: ['Zaroth\'s lantern flares and the dead lurch out of the darkness around him.'],
    encounter: {
      enemies: ['balthazar', 'shadow', 'shadow'], boss: true, floor: 8, theme: 'dungeon',
      intro: 'Zaroth lifts his staff and calls down waves of necrotic light.',
      onWin: { text: 'Zaroth\'s lantern shatters, and his ghouls collapse with him. The lift to the Gloamrealm waits below, open.', flags: ['balthazar_slain'], gold: 110, xp: 340 },
    },
    next: 'a2_nightsong',
  },
  {
    id: 'a2_nightsong', act: 'act2', chapter: 'Act II · The Moonchord', title: 'The Moonchord',
    location: 'Gloamrealm', theme: 'fey',
    dialogue: [
      L('Dame Aelith', 'I am Aelith, daughter of Lunara. For a hundred years I have been Maldrec\'s anchor — his life bound to my suffering.'),
      L('Dame Aelith', 'Nyxa\'s child. You carry her spear. You know what you are meant to do.'),
      L('Nyxara', 'Lady Nyxa would have me kill you. But... you have suffered enough. What do you want of me?'),
      L('Dame Aelith', 'I want you to choose. Not for Nyxa. Not for me. For yourself.'),
    ],
    intro: [
      'In the Gloamrealm, a winged woman hangs in chains of black stone, scarred and radiant. A hundred years of Maldrec\'s immortality have bled her drop by drop.',
      'Nyxara stands before her with the Spear of Night. Her hand shakes.',
    ],
    choices: [
      {
        text: 'Urge Nyxara to spare Aelith',
        skill: 'Persuasion', dc: 13,
        success: { text: '"You are not Nyxa\'s weapon," you tell her. Nyxara lowers the spear. The chains shatter, and Aelith rises in a blaze of moonlight.', flags: ['nightsong_spared'], xp: 180, next: 'a2_nightsong_spared' },
        fail: { text: 'Nyxara hears you — but Nyxa\'s voice in her blood is louder. The spear falls. Aelith\'s light goes out.', flags: ['nightsong_killed'], next: 'a2_nightsong_killed' },
      },
      {
        text: 'Let Nyxara choose for herself',
        skill: 'Insight', dc: 12,
        success: { text: 'You say nothing, and let her find her own answer. Nyxara looks at the spear, then at the woman she was meant to kill — and throws the spear into the dark. "No. I choose her." Nyxa\'s hold on her breaks.', flags: ['nightsong_spared', 'shadowheart_selune'], xp: 180, next: 'a2_nightsong_spared' },
        fail: { text: 'In the silence, Nyxa whispers. Nyxara\'s face closes. The spear drives home, and her goddess\'s approval floods the dark.', flags: ['nightsong_killed'], next: 'a2_nightsong_killed' },
      },
      {
        text: 'Tell Nyxara to finish it',
        success: { text: '"Nyxa demands it." Nyxara blinks — then nods, and the spear falls. Aelith dies with a curse on her lips.', flags: ['nightsong_killed'], next: 'a2_nightsong_killed' },
      },
    ],
    next: 'a2_moonrise_assault',
  },
  {
    id: 'a2_nightsong_spared', act: 'act2', chapter: 'Act II · The Moonchord', title: 'The Daughter of Lunara',
    location: 'Gloamrealm', theme: 'fey',
    dialogue: [
      L('Dame Aelith', 'Maldrec\'s immortality is broken. He is only a man now — and a man can die.'),
      L('Dame Aelith', 'I will stand beside you when you face him. This I swear on my mother\'s light.'),
    ],
    intro: ['Aelith spreads her wings, and the Gloamrealm breaks open around her like dawn through storm-cloud.'],
    onEnter: { flags: ['nightsong_spared'], xp: 100 },
    next: 'a2_moonrise_assault',
  },
  {
    id: 'a2_nightsong_killed', act: 'act2', chapter: 'Act II · The Moonchord', title: 'The Gloomblade',
    location: 'Gloamrealm', theme: 'fey',
    dialogue: [
      L('Nyxara', 'It is done. Lady Nyxa is pleased.'),
      L('Nyxara', 'The darkness... it is warmer than I expected. Do not look at me like that. It was necessary.'),
    ],
    intro: ['The Gloamrealm folds in on itself. Somewhere far above, Last Ember\'s ward gutters like a candle in a draft.'],
    onEnter: { flags: ['nightsong_killed'], xp: 100 },
    next: 'a2_moonrise_assault',
  },
  {
    id: 'a2_moonrise_assault', act: 'act2', chapter: 'Act II · Duskrise Spire', title: 'Maldrec Draeven',
    location: 'Duskrise Spire Rooftop', theme: 'dungeon',
    dialogue: [
      L('Maldrec Draeven', 'You have cost me much. My daughter. My house. My faith. But I have lived a hundred years, and I will not be buried by children.'),
      L('Maldrec Draeven', 'I am the Chosen of Vharos. I am the end of all things. Come and try me.'),
    ],
    intro: [
      'On the rooftop of Duskrise Spire, Maldrec Draeven stands alone against the storm. With the Moonchord gone, he is mortal — and he knows it.',
      'He draws a scythe as tall as a man and comes to meet you.',
    ],
    encounter: {
      enemies: ['ketheric_thorm', 'shadow', 'shadow'], boss: true, floor: 9, theme: 'dungeon',
      intro: 'Maldrec\'s scythe leaves a trail of necrotic fire in the rain.',
      onWin: { text: 'Maldrec falls to one knee, then topples from the rooftop — but something catches him below. A wave of cold erupts from the tower\'s foundations. He is retreating to the colony beneath.', flags: ['ketheric_roof_cleared'], gold: 140, xp: 380 },
    },
    next: 'a2_colony',
  },
  {
    id: 'a2_colony', act: 'act2', chapter: 'Act II · The Mind Flayer Colony', title: 'Vexia\'s Pod',
    location: 'Mind Flayer Colony', theme: 'dungeon',
    dialogue: [
      L('Vexia', 'Well, well. Talen\'s little friends. I am bound in this pod, and you are the only ones who can break the seal. Free me, and I will owe you a favour.'),
      L('Talen', 'She is the reason I am what I am. But if she dies here, she may take my powers with her. Choose wisely.'),
    ],
    intro: [
      'Beneath Duskrise Spire, the walls turn to flesh and pulsing membrane. The Mind Flayer Colony spreads in every direction.',
      'In a pod at the centre of the chamber, a cambion with leathery wings watches you through the glass: Vexia.',
    ],
    choices: [
      {
        text: 'Open Vexia\'s pod',
        skill: 'Arcana', dc: 13,
        success: { text: 'You open the pod. Vexia steps out, stretches her wings, and inclines her head to Talen. "You are not free of me yet — but I will not forget this."', flags: ['mizora_freed'], xp: 140, next: 'a2_myrkul' },
        fail: { text: 'The seal holds. Vexia sighs. "I suppose I will wait for someone more competent." You leave her where she is.', flags: ['mizora_caged'], next: 'a2_myrkul' },
      },
      {
        text: 'Leave her caged',
        success: { text: 'You turn away from the pod. Vexia\'s voice follows you down the corridor, amused and promising.', flags: ['mizora_caged'], next: 'a2_myrkul' },
      },
    ],
    next: 'a2_myrkul',
  },
  {
    id: 'a2_myrkul', act: 'act2', chapter: 'Act II · The Mind Flayer Colony', title: 'The Apostle of Vharos',
    location: 'Mind Flayer Colony', theme: 'dungeon',
    dialogue: [
      L('Maldrec Draeven', 'Vharos, Lord of Bones, hear me. The world has forgotten you. Let me show them your face.'),
      L('Nyxara', 'The stone — it is one of the Nullstones. Take it from his body!'),
    ],
    intro: [
      'At the heart of the colony, Maldrec stands before a throne of bone and the husk of a mind flayer elder mind. He drives a blade into his own chest — and offers his soul to Vharos.',
      'The floor splits. A giant of bone, scythe and necrotic fire climbs out of the dark.',
    ],
    encounter: {
      enemies: ['apostle_myrkul', 'shadow', 'shadow'], boss: true, floor: 9, theme: 'dungeon',
      intro: 'The Apostle of Vharos rises, its scythe trailing the cold of the grave.',
      onWin: { text: 'The Apostle crumbles to dust, and Maldrec Draeven falls with it. In the wreckage, a dark gem glows purple: the first Nullstone. Above, the Elder Mind stirs — and escapes into the sky.', flags: ['ketheric_defeated', 'netherstone_1'], gold: 220, xp: 500 },
    },
    next: 'a3_rivington',
  },
];
