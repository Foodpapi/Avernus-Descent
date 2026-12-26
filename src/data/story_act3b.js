// Story Mode — Act III, part 2: the Iron Throne, Steel Watch Foundry, Ansur,
// the Murder Tribunal, Orin and Gortash — the last two Netherstones.

const L = (s, t) => ({ s, t });

export const SCENES = [
  {
    id: 'a3_iron_throne', act: 'act3', chapter: 'Act III · The Iron Throne', title: 'The Iron Throne',
    location: 'The Iron Throne', theme: 'dungeon',
    dialogue: [
      L('Duke Ulder Ravengard', 'Wyll! You should not have come. The water is rising — Gortash means to drown us all.'),
      L('Wyll', 'Then we had better be quick. Father — hold on.'),
      L('Mizora', 'Careful, Wyll. Every life you save costs you something.'),
    ],
    intro: [
      'A submersible carries you down to the Iron Throne, Gortash\'s underwater prison. The lower levels are already flooding, and prisoners hammer at their cell doors.',
      'Gortash\'s voice crackles over the speakers: "You have a few minutes. Use them well."',
    ],
    choices: [
      {
        text: 'Break the cell locks before the water rises',
        skill: 'Athletics', dc: 13,
        success: { text: 'You force the last lock as the water reaches your chest. Duke Ravengard and a dozen prisoners climb into the submersible ahead of you. Wyll grips his father\'s arm and says nothing at all.', flags: ['ravengard_saved'], xp: 180, next: 'a3_steel_foundry' },
        fail: { text: 'The door holds a moment too long. The Duke shoves Wyll toward the submersible. "Go! Live!" The water closes over the cells.', flags: ['ravengard_lost'], next: 'a3_steel_foundry' },
      },
      {
        text: 'Map the flooding and split the party',
        skill: 'Investigation', dc: 13,
        success: { text: 'You send everyone along marked paths with a count of seconds. Nobody is left behind — not even the Duke, who emerges last, coughing seawater and glaring at his son with pride.', flags: ['ravengard_saved'], xp: 180, next: 'a3_steel_foundry' },
        fail: { text: 'The flooding is faster than your map. You save who you can, but the Duke\'s cell is already dark.', flags: ['ravengard_lost'], next: 'a3_steel_foundry' },
      },
    ],
    next: 'a3_steel_foundry',
  },
  {
    id: 'a3_steel_foundry', act: 'act3', chapter: 'Act III · Steel Watch Foundry', title: 'The Steel Watch Foundry',
    location: 'Steel Watch Foundry', theme: 'town',
    dialogue: [
      L('Gondian Engineer', 'The Watchers answer to the Foundry core. Destroy it, and the Steel Watch falls — all of them.'),
      L('Gondian Engineer', 'But the Titan guards the core. It has no mind, no fear, and no mercy.'),
    ],
    intro: [
      'The Steel Watch Foundry is all fire and iron and the endless clang of assembly lines. Enslaved Gondian engineers look up as you creep in.',
      'At the heart of the foundry, a Steel Watcher Titan guards the core that controls every Watcher in Baldur\'s Gate.',
    ],
    encounter: {
      enemies: ['steel_watcher', 'steel_watcher', 'steel_watcher_titan'], boss: true, floor: 11, theme: 'town',
      intro: 'The Titan turns, steam hissing from its joints, and raises a cannon the size of a cart.',
      onWin: { text: 'The Titan crashes through the catwalks, and the core implodes in a shower of black oil. Across the city, Steel Watchers drop mid-stride. The Gondians are free.', flags: ['steel_watch_destroyed'], gold: 180, xp: 440 },
    },
    next: 'a3_ansur',
  },
  {
    id: 'a3_ansur', act: 'act3', chapter: "Act III · The Wyrmway",  title: 'Ansur, the Waiting Storm',
    location: "Wyrmway",  theme: 'dungeon',
    dialogue: [
      L('The Emperor', 'Ansur was my friend. My companion. He waited beneath the city for a thousand years for me to return.'),
      L('The Emperor', 'I killed him. Now his undead husk guards this place. If you want the truth of me, face him.'),
      L('Ansur', 'BALDURAN. AFTER ALL THESE YEARS. ONE LAST FLIGHT?'),
    ],
    intro: [
      "Deep beneath Wyrm's Rock, the Wyrmway opens into a vast cavern where a bronze dragon once slept. Lightning crawls across the bones of an undead Ansur.",
      'The Emperor watches from the shadows of your mind, saying nothing.',
    ],
    encounter: {
      enemies: ['ansur'], boss: true, floor: 12, theme: 'dungeon',
      intro: 'Ansur raises his head, and a storm gathers in his ribcage.',
      onWin: { text: 'The dragon collapses, lightning fading from his bones. "Ansur..." the Emperor murmurs. "He was the only one who stayed." You have learned the truth: the Emperor was Balduran.', flags: ['ansur_slain', 'emperor_truth'], gold: 200, xp: 460 },
    },
    next: 'a3_sarevok',
  },
  {
    id: 'a3_sarevok', act: 'act3', chapter: 'Act III · The Murder Tribunal', title: 'Sarevok Anchev',
    location: 'Murder Tribunal', theme: 'dungeon',
    dialogue: [
      L('Sarevok Anchev', 'Another supplicant. You wish to enter Bhaal\'s temple? Then prove yourself worthy of the Lord of Murder.'),
      L('Jaheira', 'Sarevok. I killed you once. I see you have not learned when to stay dead.'),
      L('Sarevok Anchev', 'Harper. Still clinging to the light. Come, then. Let us finish what began decades ago.'),
    ],
    intro: [
      'In a subterranean tribunal lit by blood-red glyphs, Sarevok Anchev — Bhaalspawn, tyrant and murderer — rises from his throne with a sword of chaos in his hand.',
      'Behind him, a door of living flesh leads down to the Temple of Bhaal.',
    ],
    encounter: {
      enemies: ['sarevok', 'shadow', 'shadow'], boss: true, floor: 12, theme: 'dungeon',
      intro: 'Sarevok laughs and swings his blade in a great, howling arc.',
      onWin: { text: 'Sarevok falls, and the Amulet of Bhaal rolls free of his armor. The flesh-door grinds open, revealing a stairway of bone descending into the dark.', flags: ['sarevok_slain'], gold: 180, xp: 420 },
    },
    next: 'a3_orin',
  },
  {
    id: 'a3_orin', act: 'act3', chapter: 'Act III · The Temple of Bhaal', title: 'Orin the Red',
    location: 'Temple of Bhaal', theme: 'dungeon',
    dialogue: [
      L('Orin the Red', 'The Chosen of Bhaal welcomes you to the temple of murder. I have kept a place for you — a stall, like cattle.'),
      L('Orin the Red', 'Shall we make this a duel, or a slaughter? I am content with either.'),
    ],
    intro: [
      'The Temple of Bhaal is a cathedral of bone and blood. Orin the Red waits at its centre in a ring of sacrificial victims, her dagger already wet.',
      'The second Netherstone gleams at her throat.',
    ],
    choices: [
      {
        text: 'Duel Orin alone',
        success: { text: 'You step forward alone and raise your weapon. Orin\'s eyes widen with delight. "Oh, you understand ritual. Good."', flags: ['orin_duel'], next: 'a3_orin_fight' },
      },
      {
        text: 'Fight her with the whole party',
        success: { text: 'You will not play her game. Orin snarls as your companions fan out around her.', next: 'a3_orin_fight' },
      },
    ],
    next: 'a3_orin_fight',
  },
  {
    id: 'a3_orin_fight', act: 'act3', chapter: 'Act III · The Temple of Bhaal', title: 'The Chosen of Bhaal',
    location: 'Temple of Bhaal', theme: 'dungeon',
    intro: ['Orin the Red melts from her form into something larger and far less human.'],
    encounter: {
      enemies: ['orin', 'shadow', 'shadow'], boss: true, floor: 12, theme: 'dungeon',
      intro: 'Orin shrieks and hurls herself at you with a crimson dagger.',
      onWin: { text: 'Orin the Red dies in a spray of blood and shapeshifting light. The second Netherstone cools in your palm. In the sudden silence, you hear the temple\'s victims breathe.', flags: ['orin_slain', 'netherstone_2'], gold: 220, xp: 460 },
    },
    next: 'a3_gortash',
  },
  {
    id: 'a3_gortash', act: 'act3', chapter: 'Act III · Wyrm\'s Rock', title: 'Enver Gortash',
    location: "Wyrm's Rock Throne Room", theme: 'town',
    dialogue: [
      L('Enver Gortash', 'You have been busy. Orin dead, the Foundry in ruins, my Steel Watch shattered. I suppose I should be impressed.'),
      L('Karlach', 'You sold me to Zariel. Ten years in the Blood War because of you.'),
      L('Enver Gortash', 'And look what you became. My finest work.'),
      L('Karlach', 'I am going to enjoy this.'),
    ],
    intro: [
      'On the battlements of Wyrm\'s Rock, Enver Gortash waits with his remaining guards, the third Netherstone hanging at his throat. The trap-lined throne room is yours to cross.',
      'The last Chosen of the Dead Three.',
    ],
    encounter: {
      enemies: ['gortash', 'steel_watcher', 'steel_watcher'], boss: true, floor: 12, theme: 'town',
      intro: 'Gortash activates the room\'s traps and draws a gauntlet wreathed in black fire.',
      onWin: { text: 'Gortash falls against his own throne. Karlach stands over him, breathing hard, flames guttering low. "It\'s done," she says. "Now let\'s finish the brain." The third Netherstone is yours.', flags: ['gortash_slain', 'netherstone_3'], gold: 250, xp: 500 },
    },
    next: 'end_prep',
  },
];
