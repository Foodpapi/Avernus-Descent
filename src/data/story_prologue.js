// Story Mode — Prologue: The Nautiloid.
// Scene schema lives in src/data/story_campaign.js.

const L = (s, t) => ({ s, t });

export const SCENES = [
  {
    id: 'prologue_1_wake', act: 'prologue', chapter: 'Prologue · The Nautiloid', title: 'Waking Hell',
    location: 'Nautiloid Pod Room', theme: 'avernus', dialogue: 'prologue_wake',
    intro: [
      'A scream of metal and psychic pressure tears you awake inside a fleshy pod. The ship shudders around you — the Nautiloid is under attack.',
      'A mind flayer has put something behind your eye. If you do not escape, it will turn you into one of them.',
    ],
    choices: [
      {
        text: 'Steady your mind and feel for the tadpole behind your eye',
        skill: 'Arcana', dc: 12,
        success: { text: 'The tadpole twists at your touch — and for a heartbeat, you feel the ship\'s living corridors as if they were your own.', flags: ['tadpole_sensed'], xp: 40 },
        fail: { text: 'Your probe rebounds in a flash of white pain. The tadpole only laughs inside your skull.', flags: ['tadpole_rebuffed'] },
      },
      {
        text: 'Tear yourself free of the pod',
        success: { text: 'The pod splits with a wet crack. You stumble into a corridor that breathes.' },
      },
    ],
    next: 'prologue_2_mindflayer',
  },
  {
    id: 'prologue_2_mindflayer', act: 'prologue', chapter: 'Prologue · The Nautiloid', title: 'Devourers in the Dark',
    location: 'Nautiloid Corridor', theme: 'avernus', dialogue: 'prologue_mindflayer',
    intro: [
      'Something small and clever scuttles between the pods — an intellect devourer, all legs and exposed brain. Farther off, a githyanki warrior cuts her way through the chaos.',
      'Imps dive down the corridor on leathery wings. The Nautiloid groans and tilts.',
    ],
    encounter: {
      enemies: ['imp_guard', 'imp_guard'], floor: 1, theme: 'avernus',
      intro: 'Imps shriek and dive from the upper catwalks.',
      onWin: { text: 'The imps burst into ash. The githyanki warrior glances at you, blade raised, then turns toward the pod bay.', flags: ['nautiloid_corridor_clear'], xp: 80 },
    },
    next: 'prologue_3_shadowheart',
  },
  {
    id: 'prologue_3_shadowheart', act: 'prologue', chapter: 'Prologue · The Nautiloid', title: 'The Rune and the Pod',
    location: 'Nautiloid Pod Bay', theme: 'avernus', dialogue: 'shadowheart_pod',
    intro: [
      'A half-elf is trapped inside a pulsing mind-flayer pod. Her hand presses against the glass — a strange artefact glows at her hip.',
      'A console beside the pod blinks in an unfamiliar rune-script.',
    ],
    choices: [
      {
        text: 'Use the rune console to release her cleanly',
        skill: 'Arcana', dc: 12,
        success: { text: 'The runes align; the pod irises open and the half-elf steps free, steadying herself on your arm. "Shadowheart," she says. "Remember that."', flags: ['shadowheart_freed_cleanly'], recruit: 'shadowheart', xp: 60, next: 'prologue_4_zhalk' },
        fail: { text: 'The console sparks and the pod ruptures. Shadowheart tumbles out choking — alive, but she will remember the rough landing.', flags: ['shadowheart_freed_roughly'], recruit: 'shadowheart', next: 'prologue_4_zhalk' },
      },
      {
        text: 'Smash the pod open with your bare hands',
        success: { text: 'The glass gives way on the third blow. Shadowheart picks herself up and dusts off her armour. "Subtle," she mutters. "But thank you."', flags: ['shadowheart_freed_roughly'], recruit: 'shadowheart', next: 'prologue_4_zhalk' },
      },
      {
        text: 'Leave her — the transponder matters more',
        success: { text: 'You turn away. Behind you the pod hums; she will have to find her own way out.', next: 'prologue_4_zhalk' },
      },
    ],
    next: 'prologue_4_zhalk',
  },
  {
    id: 'prologue_4_zhalk', act: 'prologue', chapter: 'Prologue · The Nautiloid', title: 'Commander Zhalk',
    location: 'Transponder Bridge', theme: 'avernus', dialogue: 'prologue_mindflayer2',
    intro: [
      'On the bridge, a mind flayer grapples with a winged devil — Commander Zhalk — while imps harry them both. Beyond them shimmers the transponder.',
      'If you are going to leave this ship, you will have to cut through Zhalk first.',
    ],
    encounter: {
      enemies: ['commander_zhalk', 'imp_guard', 'imp_guard'], boss: true, floor: 1, theme: 'avernus',
      intro: 'Zhalk roars and swings his greatsword in a wide arc of hellfire.',
      onWin: { text: 'Zhalk falls, his greatsword clattering across the deck. You seize the burning blade — the Everburn Blade — and slam your palm on the transponder.', flags: ['everburn_blade'], xp: 150 },
    },
    next: 'prologue_5_crash',
  },
  {
    id: 'prologue_5_crash', act: 'prologue', chapter: 'Prologue · The Nautiloid', title: 'The Crash',
    location: 'Ravaged Beach', theme: 'forest', dialogue: 'laezel_wake',
    intro: [
      'The transponder tears the Nautiloid out of the sky. You wake in wreckage on a burning beach, salt in your mouth and a githyanki warrior standing over you.',
      'The ship is gone. The tadpole is not.',
    ],
    onEnter: { flags: ['nautiloid_crashed'], xp: 40 },
    next: 'a1_beach',
  },
];
