// Story Mode — Endgame: the point of no return, the Envoy or Aurel,
// the climb up the Voidbrain and the final choice.

const L = (s, t) => ({ s, t });

export const SCENES = [
  {
    id: 'end_prep', act: 'endgame', chapter: 'Endgame · The Underdeep', title: 'Point of No Return',
    location: 'Underdeep Sewers', theme: 'dungeon',
    dialogue: [
      L('The Envoy', 'You hold all three Nullstones. The Voidbrain waits beneath the city, and it is no longer content to wait.'),
      L('The Envoy', 'I have kept you alive this far. Meet me in the Astral Shard before you descend. There is a choice you must make — and I will not make it for you.'),
      L('Mordain', 'Whatever happens down there, I am glad it was the lot of us. Even you, Vaelis.'),
      L('Vaelis', 'Do not make me regret saving your life, wizard.'),
    ],
    intro: [
      'The three Nullstones pulse in your pack like three black hearts. Above, the Dominion\'s army masses at the gates of Ember\'s Gate; below, the Voidbrain stirs in its prison.',
      'This is the point of no return. There will be no more long rests after this.',
    ],
    onEnter: { flags: ['endgame_ready'], xp: 200 },
    next: 'end_key_choice',
  },
  {
    id: 'end_key_choice', act: 'endgame', chapter: 'Endgame · The Astral Shard', title: 'The Envoy or Aurel',
    location: 'The Astral Shard', theme: 'fey',
    dialogue: [
      L('The Envoy', 'Aurel is the only mind that can challenge the Voidbrain while I hold its attention. But if I free him, he will kill me the moment he can.'),
      L('Prince Aurel', 'Soulless. Free me, and I will tear the brain from the sky. But one of you must become a mind flayer to wield the stones.'),
      L('Lae\'zel', 'The prince... or the Envoy. Choose, and choose quickly.'),
    ],
    intro: [
      'Inside the Astral Shard, the Envoy waits beside the chained aetherian prince Aurel. The astral air tastes of iron and destiny.',
      'To the Envoy, Aurel is a threat to be neutralised. To Aurel, the Envoy is a soulless monster. But only an illithid mind can command the Nullstones.',
    ],
    choices: [
      {
        text: 'Side with the Envoy',
        success: { text: '"I trust you, Envoy. Hold the brain." He inclines his head, and Aurel\'s chains tighten. The Envoy feeds, and his psionic power swells.', flags: ['emperor_allied'], next: 'end_brain' },
      },
      {
        text: 'Free Aurel with the Aurelian Hammer',
        requires: 'orphic_hammer',
        success: { text: 'One blow of the Aurelian Hammer shatters the chains. Aurel rises in fury, and the Envoy vanishes with a snarl — alone now, but free. "You will regret this," the Envoy whispers as he goes.', flags: ['orpheus_freed'], next: 'end_brain' },
      },
      {
        text: 'Call in Vesperin\'s contract for the hammer',
        requires: 'signed_raphael',
        success: { text: 'You invoke your contract and the Aurelian Hammer appears in your hand. Aurel stares at it, then at you, and cracks his neck. "Free him, and let us finish this."', flags: ['orpheus_freed', 'raphael_contract_paid'], next: 'end_brain' },
      },
      {
        text: 'Free Aurel — and become a mind flayer yourself',
        requires: 'orphic_hammer',
        success: { text: 'You shatter Aurel\'s chains and then, before anyone can stop you, you take the illithid tadpole\'s power into yourself. Your mind expands. Your body changes. Aurel regards you with something like respect.', flags: ['orpheus_freed', 'player_illithid'], next: 'end_brain' },
      },
    ],
    next: 'end_brain',
  },
  {
    id: 'end_brain', act: 'endgame', chapter: 'Endgame · The Mind Stem', title: 'The Mind Stem Approach',
    location: 'The Voidbrain', theme: 'dungeon',
    dialogue: [
      L('Envoy', 'The brain is awake. It has absorbed the Chosen and it is done hiding. Climb — do not fight everything, just climb.'),
      L('Nyxara', 'The illithids are already on the stem. Cut through them!'),
    ],
    intro: [
      'The Voidbrain tears itself free of the city below. Its tentacles coil skyward like a second skyline, and the brain stem rises through the smoke.',
      'Mind flayers and their horrors drop from the upper city to stop you.',
    ],
    encounter: {
      enemies: ['mind_flayer_story', 'mind_flayer_story', 'winged_horror', 'winged_horror'], floor: 13, theme: 'avernus',
      intro: 'The mind flayers descend in a ripple of psionic light.',
      onWin: { text: 'The last mind flayer falls, its body dissolving on the brain stem. Above you, the High Citadel of the Upper City glows through the smoke.', flags: ['stem_cleared'], xp: 400 },
    },
    next: 'end_ascent',
  },
  {
    id: 'end_ascent', act: 'endgame', chapter: 'Endgame · High Citadel', title: 'The High Citadel',
    location: 'High Citadel', theme: 'town',
    dialogue: [
      L('Dame Aelith', 'The allies you made in this city are here. Go — we will hold them!'),
      L('Isolde', 'Lunara\'s light be with you. Climb!'),
      L('Tessaly', 'Greycloak! Hold the line!'),
    ],
    intro: [
      'The High Citadel of the Upper City is a battlefield. Dominionists pour through the streets, and from the rooftops, your allies answer — Greycloaks, tieflings, Kaldari, deep gnomes, the freed spawn of Vayne Palace.',
      'You do not have to win this fight. You only have to reach the brain.',
    ],
    encounter: {
      enemies: ['cultist', 'cultist', 'steel_watcher', 'steel_watcher'], floor: 13, theme: 'town',
      intro: 'Dominionists and Iron Watchers surge up the High Citadel steps.',
      onWin: { text: 'Your allies hold the square behind you. Ahead, the Voidbrain\'s stem rises into the storm clouds — and at its summit, the brain itself waits.', flags: ['high_hall_held'], xp: 400 },
    },
    next: 'end_netherbrain',
  },
  {
    id: 'end_netherbrain', act: 'endgame', chapter: 'Endgame · Atop the Voidbrain', title: 'The Voidbrain',
    location: 'Atop the Voidbrain', theme: 'avernus',
    dialogue: [
      L('The Voidbrain', 'YOU ARE INSECTS. I HAVE SEEN EVERY FUTURE. IN ALL OF THEM, YOU KNEEL.'),
      L('The Voidbrain', 'I HAVE DEVOURED GODS AND CITIES. YOU ARE LESS THAN DUST.'),
      L('Mordain', 'Kaelor\'s Compulsion — use the stones! Weaken it while we still can!'),
    ],
    intro: [
      'You stand atop the Voidbrain in the middle of a killing storm. Thousands of red eyes turn toward you across its folded surface.',
      'It flings its will at you like a hammer. A dragon made of shadow and fire rises beside it, roaring.',
    ],
    encounter: {
      enemies: ['netherbrain', 'dragon_red_story'], boss: true, floor: 13, theme: 'avernus',
      intro: 'The Voidbrain\'s voice splits the sky, and its dragon swoops in with fire boiling in its throat.',
      onWin: { text: 'The Voidbrain reels, its surface splitting with golden light. The dragon crashes into the clouds. The brain is wounded — and for the first time, it is afraid.', flags: ['brain_weakened'], xp: 800 },
    },
    next: 'end_choice',
  },
  {
    id: 'end_choice', act: 'endgame', chapter: 'Endgame · The Final Choice', title: 'The Final Choice',
    location: 'Atop the Voidbrain', theme: 'avernus',
    dialogue: [
      L('The Voidbrain', 'STRIKE ME DOWN, AND YOU WILL HAVE NOTHING. SPARE ME, AND I WILL GIVE YOU EVERYTHING.'),
      L('The Envoy', 'Do not listen. Destroy it.'),
      L('Prince Aurel', 'Do not listen. Destroy it.'),
    ],
    intro: [
      'The Voidbrain is broken open, exposed, quivering beneath your feet. The three Nullstones burn hot in your palm.',
      'One action will decide the fate of Ember\'s Gate — and of you.',
    ],
    choices: [
      {
        text: 'Destroy the Voidbrain',
        success: { text: 'You drive the Nullstones into the exposed brain and command it to die. It screams through every mind on the Cinder Coast — and then, at last, it is still.', flags: ['ending_destroy'], next: 'ending_epilogue' },
      },
      {
        text: 'Claim the Voidbrain',
        success: { text: 'You close your fist around the Nullstones and feel the Voidbrain\'s vast will bow beneath your own. The Dominion has a new master.', flags: ['ending_control'], next: 'ending_epilogue' },
      },
    ],
    next: 'ending_epilogue',
  },
  {
    id: 'ending_epilogue', act: 'endgame', chapter: 'Epilogue', title: 'The Tale\'s End',
    location: "Emberfall", theme: 'town', ending: true,
    intro: [
      'The storm breaks over Ember\'s Gate. On the shore, the city begins to breathe again.',
    ],
    next: null,
  },
];
