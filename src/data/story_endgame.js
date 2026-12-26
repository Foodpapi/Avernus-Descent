// Story Mode — Endgame: the point of no return, the Emperor or Orpheus,
// the climb up the Netherbrain and the final choice.

const L = (s, t) => ({ s, t });

export const SCENES = [
  {
    id: 'end_prep', act: 'endgame', chapter: 'Endgame · The Undercity', title: 'Point of No Return',
    location: 'Undercity Sewers', theme: 'dungeon',
    dialogue: [
      L('The Emperor', 'You hold all three Netherstones. The Netherbrain waits beneath the city, and it is no longer content to wait.'),
      L('The Emperor', 'I have kept you alive this far. Meet me in the Astral Prism before you descend. There is a choice you must make — and I will not make it for you.'),
      L('Gale', 'Whatever happens down there, I am glad it was the lot of us. Even you, Astarion.'),
      L('Astarion', 'Do not make me regret saving your life, wizard.'),
    ],
    intro: [
      'The three Netherstones pulse in your pack like three black hearts. Above, the Absolute\'s army masses at the gates of Baldur\'s Gate; below, the Netherbrain stirs in its prison.',
      'This is the point of no return. There will be no more long rests after this.',
    ],
    onEnter: { flags: ['endgame_ready'], xp: 200 },
    next: 'end_key_choice',
  },
  {
    id: 'end_key_choice', act: 'endgame', chapter: 'Endgame · The Astral Prism', title: 'The Emperor or Orpheus',
    location: 'The Astral Prism', theme: 'fey',
    dialogue: [
      L('The Emperor', 'Orpheus is the only mind that can challenge the Netherbrain while I hold its attention. But if I free him, he will kill me the moment he can.'),
      L('Prince Orpheus', 'Ghaik. Free me, and I will tear the brain from the sky. But one of you must become a mind flayer to wield the stones.'),
      L('Lae\'zel', 'The prince... or the Emperor. Choose, and choose quickly.'),
    ],
    intro: [
      'Inside the Astral Prism, the Emperor waits beside the chained githyanki prince Orpheus. The astral air tastes of iron and destiny.',
      'To the Emperor, Orpheus is a threat to be neutralised. To Orpheus, the Emperor is a ghaik monster. But only an illithid mind can command the Netherstones.',
    ],
    choices: [
      {
        text: 'Side with the Emperor',
        success: { text: '"I trust you, Emperor. Hold the brain." He inclines his head, and Orpheus\'s chains tighten. The Emperor feeds, and his psionic power swells.', flags: ['emperor_allied'], next: 'end_brain' },
      },
      {
        text: 'Free Orpheus with the Orphic Hammer',
        requires: 'orphic_hammer',
        success: { text: 'One blow of the Orphic Hammer shatters the chains. Orpheus rises in fury, and the Emperor vanishes with a snarl — alone now, but free. "You will regret this," the Emperor whispers as he goes.', flags: ['orpheus_freed'], next: 'end_brain' },
      },
      {
        text: 'Call in Raphael\'s contract for the hammer',
        requires: 'signed_raphael',
        success: { text: 'You invoke your contract and the Orphic Hammer appears in your hand. Orpheus stares at it, then at you, and cracks his neck. "Free him, and let us finish this."', flags: ['orpheus_freed', 'raphael_contract_paid'], next: 'end_brain' },
      },
      {
        text: 'Free Orpheus — and become a mind flayer yourself',
        requires: 'orphic_hammer',
        success: { text: 'You shatter Orpheus\'s chains and then, before anyone can stop you, you take the illithid tadpole\'s power into yourself. Your mind expands. Your body changes. Orpheus regards you with something like respect.', flags: ['orpheus_freed', 'player_illithid'], next: 'end_brain' },
      },
    ],
    next: 'end_brain',
  },
  {
    id: 'end_brain', act: 'endgame', chapter: 'Endgame · The Brain Stem', title: 'The Brain Stem Approach',
    location: 'The Netherbrain', theme: 'dungeon',
    dialogue: [
      L('Emperor', 'The brain is awake. It has absorbed the Chosen and it is done hiding. Climb — do not fight everything, just climb.'),
      L('Shadowheart', 'The illithids are already on the stem. Cut through them!'),
    ],
    intro: [
      'The Netherbrain tears itself free of the city below. Its tentacles coil skyward like a second skyline, and the brain stem rises through the smoke.',
      'Mind flayers and their horrors drop from the upper city to stop you.',
    ],
    encounter: {
      enemies: ['mind_flayer_story', 'mind_flayer_story', 'winged_horror', 'winged_horror'], floor: 13, theme: 'avernus',
      intro: 'The mind flayers descend in a ripple of psionic light.',
      onWin: { text: 'The last mind flayer falls, its body dissolving on the brain stem. Above you, the High Hall of the Upper City glows through the smoke.', flags: ['stem_cleared'], xp: 400 },
    },
    next: 'end_ascent',
  },
  {
    id: 'end_ascent', act: 'endgame', chapter: 'Endgame · High Hall', title: 'The High Hall',
    location: 'High Hall', theme: 'town',
    dialogue: [
      L('Dame Aylin', 'The allies you made in this city are here. Go — we will hold them!'),
      L('Isobel', 'Selûne\'s light be with you. Climb!'),
      L('Jaheira', 'Harper! Hold the line!'),
    ],
    intro: [
      'The High Hall of the Upper City is a battlefield. Absolutists pour through the streets, and from the rooftops, your allies answer — Harpers, tieflings, Gur, deep gnomes, the freed spawn of Szarr Palace.',
      'You do not have to win this fight. You only have to reach the brain.',
    ],
    encounter: {
      enemies: ['cultist', 'cultist', 'steel_watcher', 'steel_watcher'], floor: 13, theme: 'town',
      intro: 'Absolutists and Steel Watchers surge up the High Hall steps.',
      onWin: { text: 'Your allies hold the square behind you. Ahead, the Netherbrain\'s stem rises into the storm clouds — and at its summit, the brain itself waits.', flags: ['high_hall_held'], xp: 400 },
    },
    next: 'end_netherbrain',
  },
  {
    id: 'end_netherbrain', act: 'endgame', chapter: 'Endgame · Atop the Netherbrain', title: 'The Netherbrain',
    location: 'Atop the Netherbrain', theme: 'avernus',
    dialogue: [
      L('The Netherbrain', 'YOU ARE INSECTS. I HAVE SEEN EVERY FUTURE. IN ALL OF THEM, YOU KNEEL.'),
      L('The Netherbrain', 'I HAVE DEVOURED GODS AND CITIES. YOU ARE LESS THAN DUST.'),
      L('Gale', 'Karsus\'s Compulsion — use the stones! Weaken it while we still can!'),
    ],
    intro: [
      'You stand atop the Netherbrain in the middle of a killing storm. Thousands of red eyes turn toward you across its folded surface.',
      'It flings its will at you like a hammer. A dragon made of shadow and fire rises beside it, roaring.',
    ],
    encounter: {
      enemies: ['netherbrain', 'dragon_red_story'], boss: true, floor: 13, theme: 'avernus',
      intro: 'The Netherbrain\'s voice splits the sky, and its dragon swoops in with fire boiling in its throat.',
      onWin: { text: 'The Netherbrain reels, its surface splitting with golden light. The dragon crashes into the clouds. The brain is wounded — and for the first time, it is afraid.', flags: ['brain_weakened'], xp: 800 },
    },
    next: 'end_choice',
  },
  {
    id: 'end_choice', act: 'endgame', chapter: 'Endgame · The Final Choice', title: 'The Final Choice',
    location: 'Atop the Netherbrain', theme: 'avernus',
    dialogue: [
      L('The Netherbrain', 'STRIKE ME DOWN, AND YOU WILL HAVE NOTHING. SPARE ME, AND I WILL GIVE YOU EVERYTHING.'),
      L('The Emperor', 'Do not listen. Destroy it.'),
      L('Prince Orpheus', 'Do not listen. Destroy it.'),
    ],
    intro: [
      'The Netherbrain is broken open, exposed, quivering beneath your feet. The three Netherstones burn hot in your palm.',
      'One action will decide the fate of Baldur\'s Gate — and of you.',
    ],
    choices: [
      {
        text: 'Destroy the Netherbrain',
        success: { text: 'You drive the Netherstones into the exposed brain and command it to die. It screams through every mind on the Sword Coast — and then, at last, it is still.', flags: ['ending_destroy'], next: 'ending_epilogue' },
      },
      {
        text: 'Claim the Netherbrain',
        success: { text: 'You close your fist around the Netherstones and feel the Netherbrain\'s vast will bow beneath your own. The Absolute has a new master.', flags: ['ending_control'], next: 'ending_epilogue' },
      },
    ],
    next: 'ending_epilogue',
  },
  {
    id: 'ending_epilogue', act: 'endgame', chapter: 'Epilogue', title: 'The Tale\'s End',
    location: "Baldur's Gate", theme: 'town', ending: true,
    intro: [
      'The storm breaks over Baldur\'s Gate. On the shore, the city begins to breathe again.',
    ],
    next: null,
  },
];
