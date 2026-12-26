// Story Mode — Act I: Mountain Pass and Aetherhold.

const L = (s, t) => ({ s, t });

export const SCENES = [
  {
    id: 'a1_mountain_pass', act: 'act1_creche', chapter: 'Act I · Mountain Pass', title: 'The Aetherian Patrol',
    location: 'Mountain Pass', theme: 'mountain_pass', dialogue: 'gith_patrol',
    intro: [
      'High in the mountains, a red dragon wheels overhead. A aetherian patrol bars the pass, silver swords bare. At their head rides Tarn\'rak Korvus.',
      '"You are unknown to me, kin," he tells Lae\'zel. "Are you straight from the aetherhall?"',
    ],
    choices: [
      {
        text: 'Talk the patrol down',
        skill: 'Persuasion', dc: 13,
        success: { text: 'You speak of the aetherhall and the soulless parasite with just enough arrogance. Korvus narrows his eyes, then signals his riders aside. "Proceed. The Inquisitor will judge you."', flags: ['patrol_passed'], xp: 100, next: 'a1_monastery' },
        fail: { text: 'Korvus\'s patience snaps. "You reek of soulless and lies. Kill them."', next: 'a1_gith_patrol_fight' },
      },
      {
        text: 'Claim to be a servant of Saevith',
        skill: 'Deception', dc: 14,
        success: { text: 'You invoke the Lich-Queen\'s name with cold certainty. Korvus studies you for a long moment, then gestures for the patrol to stand aside.', flags: ['patrol_passed'], xp: 100, next: 'a1_monastery' },
        fail: { text: 'Korvus\'s dragon roars. "Her Majesty has no such servant. But you have earned a death."', next: 'a1_gith_patrol_fight' },
      },
      {
        text: 'Draw steel',
        success: { text: 'Silver swords leave scabbards as one. The pass will be decided in blood.', next: 'a1_gith_patrol_fight' },
      },
    ],
    next: 'a1_monastery',
  },
  {
    id: 'a1_gith_patrol_fight', act: 'act1_creche', chapter: 'Act I · Mountain Pass', title: 'The Aetherian Patrol',
    location: 'Mountain Pass', theme: 'mountain_pass',
    intro: ['The aetherian warriors fan out across the mountain road, silver blades glittering.'],
    encounter: {
      enemies: ['githyanki_warrior', 'githyanki_warrior', 'githyanki_warrior'], floor: 5, theme: 'mountain_pass',
      intro: 'The patrol advances in perfect unison.',
      onWin: { text: 'The patrol falls. Far above, the red dragon screams once and vanishes into the clouds. The road to Dawnspire Monastery lies open.', flags: ['patrol_slain'], gold: 90, xp: 220 },
    },
    next: 'a1_monastery',
  },
  {
    id: 'a1_monastery', act: 'act1_creche', chapter: 'Act I · Dawnspire Monastery', title: 'Dawnspire Monastery',
    location: 'Dawnspire Monastery', theme: 'ruins',
    intro: [
      'The monastery clings to the mountainside, its stained glass shattered by age and war. Solareth\'s sun still glows faintly in the dust.',
      'Beneath the chapel, a tram carries initiates into the aetherian crèche.',
    ],
    next: 'a1_creche',
  },
  {
    id: 'a1_creche', act: 'act1_creche', chapter: 'Act I · Aetherhall Y\'llek', title: 'The Zaith\'isk',
    location: "Aetherhold", theme: 'dungeon',
    dialogue: [
      L('Lae\'zel', 'The zaith\'isk will purify us. It has cleansed a thousand aetherian of the soulless rot.'),
      L('Aetherian Tarn\'rak', 'Step into the zaith\'isk, istik. Let the machine look upon your parasite.'),
      L('Aetherian Tarn\'rak', 'Do not struggle. The pain means it is working.'),
    ],
    intro: [
      'The crèche hums with psionic energy. Aetherian soldiers watch from the walkways as you approach the zaith\'isk — a brass chair bristling with needles and crystal.',
      'The machine is not a cure. You can feel the tadpole recoiling from it.',
    ],
    choices: [
      {
        text: 'Endure the zaith\'isk and resist its whispers',
        skill: 'Arcana', dc: 14,
        success: { text: 'You lock your mind around the tadpole and breathe through the pain. The zaith\'isk shrieks and cracks — and you rise from it stronger than before.', flags: ['creche_resisted'], xp: 130, next: 'a1_creche_inquisitor' },
        fail: { text: 'The machine tears at your thoughts. You rip yourself free, bleeding from the nose, as the aetherian draw their blades.', flags: ['creche_scarred'], next: 'a1_creche_inquisitor' },
      },
      {
        text: 'Refuse the cure — draw steel',
        success: { text: 'You will not sit in their chair. The aetherian hiss and attack.', next: 'a1_creche_fight' },
      },
    ],
    next: 'a1_creche_inquisitor',
  },
  {
    id: 'a1_creche_inquisitor', act: 'act1_creche', chapter: 'Act I · Aetherhall Y\'llek', title: 'Saevith\'s Demand',
    location: "Aetherhold", theme: 'dungeon',
    dialogue: [
      L('Inquisitor W\'wargaz', 'You carry the Astral Shard. The Queen demands it be brought to her at once.'),
      L('Saevith', 'Bring me the Shardstone, and I will grant you a place among my knights. Refuse, and I will have your head.'),
      L('Lae\'zel', 'Saevith is eternal. She is... she is our god.'),
    ],
    intro: [
      'The crèche\'s inner sanctum opens onto a vast astral chamber. At its heart hangs the Astral Shard — the artefact Nyxara carries — and before it stands the projection of Queen Saevith herself.',
      'The Inquisitor\'s silver greatsword is already drawn.',
    ],
    choices: [
      {
        text: 'Bluff your way past Saevith\'s command',
        skill: 'Deception', dc: 16,
        success: { text: 'You spin a tale of hidden guardians and a deeper plan, and for a moment even the Lich-Queen hesitates. In that moment, you walk out with the Shardstone and your lives.', flags: ['creche_escaped'], xp: 150, next: 'a1_blood_lathander' },
        fail: { text: '"Lies," Saevith says, and the chamber fills with silver light. The Inquisitor advances.', next: 'a1_creche_fight' },
      },
      {
        text: 'Defy Saevith',
        success: { text: '"The Shardstone is not yours to command." Lae\'zel\'s breath catches. The Inquisitor attacks.', next: 'a1_creche_fight' },
      },
    ],
    next: 'a1_blood_lathander',
  },
  {
    id: 'a1_creche_fight', act: 'act1_creche', chapter: 'Act I · Aetherhall Y\'llek', title: 'The Inquisitor',
    location: "Aetherhold", theme: 'dungeon',
    intro: ['Inquisitor W\'wargaz raises his blade and the astral chamber erupts with psychic fire.'],
    encounter: {
      enemies: ['gith_inquisitor', 'githyanki_warrior', 'githyanki_warrior'], boss: true, floor: 6, theme: 'dungeon',
      intro: 'The Inquisitor\'s mind lashes out ahead of his blade.',
      onWin: { text: 'The Inquisitor falls. The astral chamber trembles as Saevith\'s projection fades with a curse. Hidden stairs lead down into the monastery vault.', flags: ['inquisitor_slain'], gold: 110, xp: 320 },
    },
    next: 'a1_blood_lathander',
  },
  {
    id: 'a1_blood_lathander', act: 'act1_creche', chapter: 'Act I · The Blood of Solareth', title: 'The Blood of Solareth',
    location: 'Monastery Vault', theme: 'ruins',
    intro: [
      'Beneath the monastery, four ceremonial weapons lock into a sunlit altar. Beyond it, in a chamber open to the sky, floats a mace of pure golden light — the Blood of Solareth.',
      'A stone slot beside the mace is shaped like a crest, and the whole chamber is wired to collapse if the wrong move is made.',
    ],
    choices: [
      {
        text: 'Seat the Sunwarden\'s Crest before lifting the mace',
        skill: 'Arcana', dc: 13,
        success: { text: 'The crest settles with a soft click. The mace descends into your hands, warm as sunrise, and the vault stays still around you.', flags: ['blood_of_lathander'], xp: 150, next: 'a2_shadow_lands' },
        fail: { text: 'The crest slips. Light blazes across the chamber as the roof begins to fall — you barely reach the stairs alive, empty-handed.', flags: ['lathander_trap'], next: 'a2_shadow_lands' },
      },
      {
        text: 'Leave the mace untouched',
        success: { text: 'Some things are safer left sleeping in the light. You climb back toward the pass.', next: 'a2_shadow_lands' },
      },
    ],
    next: 'a2_shadow_lands',
  },
];
