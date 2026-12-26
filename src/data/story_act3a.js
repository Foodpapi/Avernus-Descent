// Story Mode — Act III, part 1: Rivington, Wyrm's Crossing, the Lower City
// companion quests and the House of Hope.

const L = (s, t) => ({ s, t });

export const SCENES = [
  {
    id: 'a3_rivington', act: 'act3', chapter: 'Act III · Rivington', title: 'Rivington',
    location: 'Rivington', theme: 'town',
    dialogue: [
      L('Shadowheart', 'Baldur\'s Gate. I never thought I would see these walls again.'),
      L('Wyll', 'The Absolute\'s army is camped outside the Gate. If we do not stop this, there will be nothing left of my city to save.'),
      L('Gale', 'Three Chosen. Three Netherstones. We have one — the other two are somewhere in this city.'),
    ],
    intro: [
      'Baldur\'s Gate sprawls beneath the walls of the Upper City: refugee camps, smoke, and the constant clang of Steel Watchers on patrol.',
      'Three Netherstones will decide everything. One is already yours.',
    ],
    onEnter: { flags: ['reached_baldurs_gate'], xp: 100 },
    next: 'a3_circus',
  },
  {
    id: 'a3_circus', act: 'act3', chapter: 'Act III · Rivington', title: 'The Circus of the Last Days',
    location: 'Circus of the Last Days', theme: 'town',
    dialogue: [
      L('Circus Barker', 'Step right up, step right up! See the incredible Dribbles, master of mirth! No refunds.'),
      L('Astarion', 'That clown is not breathing. Look at the neck.'),
    ],
    intro: [
      'Tents and bunting stand incongruously against the smoke-black sky. A crowd laughs at a painted clown on a tiny stage.',
      'Something about the clown is very wrong.',
    ],
    choices: [
      {
        text: 'See through the clown\'s disguise',
        skill: 'Investigation', dc: 13,
        success: { text: 'Dribbles is a doppelganger — and not the only one in the circus. You expose it before it can strike, and the crowd surges back as it flees into the shadows.', flags: ['clown_unmasked'], xp: 130, next: 'a3_wyrms_crossing' },
        fail: { text: 'You stare at the clown a moment too long. It winks at you, and you lose it in the crowd. Something dark is moving in Baldur\'s Gate.', next: 'a3_wyrms_crossing' },
      },
      {
        text: 'Enjoy the show and move on',
        success: { text: 'The crowd roars. For a moment, the city almost looks normal.', next: 'a3_wyrms_crossing' },
      },
    ],
    next: 'a3_wyrms_crossing',
  },
  {
    id: 'a3_wyrms_crossing', act: 'act3', chapter: 'Act III · Wyrm\'s Crossing', title: 'Wyrm\'s Crossing',
    location: "Wyrm's Crossing", theme: 'town',
    dialogue: [
      L('Nine-Fingers Keene', 'You\'re the ones kicking the Absolute\'s anthill. Good. The Guild won\'t fight your war, but we won\'t get in your way either.'),
      L('Nine-Fingers Keene', 'Watch the Steel Watchers. They answer to Gortash, and Gortash answers to nobody.'),
    ],
    intro: [
      'The twin bridges of Wyrm\'s Crossing are clogged with merchants, pilgrims and Steel Watchers. The Guild\'s mark appears chalked on a dozen walls.',
      'At the end of the bridge, Sharess\' Caress glows pink and gold.',
    ],
    next: 'a3_raphael_contract',
  },
  {
    id: 'a3_raphael_contract', act: 'act3', chapter: 'Act III · Wyrm\'s Crossing', title: 'Raphael\'s Contract',
    location: "Sharess' Caress", theme: 'tavern',
    dialogue: [
      L('Raphael', 'My favourite mortals! You have done so well — one Netherstone already. The other two are within reach.'),
      L('Raphael', 'I can give you the Orphic Hammer. It will break the chains of a certain githyanki prince — and make a mind flayer very nervous. All I ask is a signature.'),
      L('Astarion', 'Never sign a devil\'s contract without reading it twice.'),
    ],
    intro: [
      'In a private room above the festhall, Raphael lounges in a leather chair beside a crackling fire. The Orphic Hammer lies on a velvet cushion, glowing faintly with astral light.',
      'A contract waits on the table, ink already wet.',
    ],
    choices: [
      {
        text: 'Read the fine print of Raphael\'s contract',
        skill: 'Insight', dc: 15,
        success: { text: 'You spot the clause that would hand Raphael a claim on the Netherbrain itself. You smile, set the contract down, and tell him you will think about it — on your terms.', flags: ['contract_read'], xp: 140, next: 'a3_coronation' },
        fail: { text: 'The script swims before your eyes; every clause seems fair until you look at it again. You decline to sign for now.', next: 'a3_coronation' },
      },
      {
        text: 'Refuse to sign',
        success: { text: 'Raphael sighs, wounded. "Ah well. You know where to find me — or rather, I know where to find you." He vanishes in a puff of brimstone.', flags: ['refused_raphael'], next: 'a3_coronation' },
      },
      {
        text: 'Sign Raphael\'s contract',
        success: { text: 'Your name burns black on the page. Raphael beams. "Splendid! The hammer is yours — when you have earned it."', flags: ['signed_raphael'], next: 'a3_coronation' },
      },
    ],
    next: 'a3_coronation',
  },
  {
    id: 'a3_coronation', act: 'act3', chapter: 'Act III · Wyrm\'s Rock', title: 'Gortash\'s Coronation',
    location: "Wyrm's Rock", theme: 'town',
    dialogue: [
      L('Enver Gortash', 'Welcome! The famous heroes of Moonrise. You killed Ketheric — a mercy, really. He was always going to lose.'),
      L('Enver Gortash', 'I am not my predecessor. I built the Steel Watch. I built the Absolute\'s army. And I am offering you a place at my side.'),
      L('Karlach', 'He sold me to Zariel. I was his test subject. Say the word and I\'ll put my fist through his teeth.'),
    ],
    intro: [
      'The throne room of Wyrm\'s Rock is packed with nobles and Steel Watchers. Enver Gortash, Chosen of Bane, sits beneath the canopy in a lord\'s robe, smiling like a businessman closing a deal.',
      'A Netherstone hangs at his throat.',
    ],
    choices: [
      {
        text: 'Accept Gortash\'s alliance for now',
        skill: 'Deception', dc: 14,
        success: { text: 'You smile and nod, and Gortash believes he has found two useful assassins. He shares what he knows of Orin — and lets you walk out alive.', flags: ['gortash_allied'], xp: 140, next: 'a3_elfsong' },
        fail: { text: 'Gortash\'s smile thins. He knows a lie when he hears one — but he lets you leave, because he enjoys watching you run toward your own death.', flags: ['gortash_hostile'], next: 'a3_elfsong' },
      },
      {
        text: 'Refuse him openly',
        success: { text: '"I\'ll be seeing you," you tell him. Gortash\'s smile does not waver. "Yes. You will."', flags: ['gortash_hostile'], next: 'a3_elfsong' },
      },
    ],
    next: 'a3_elfsong',
  },
  {
    id: 'a3_elfsong', act: 'act3', chapter: 'Act III · The Lower City', title: 'The Elfsong Tavern',
    location: 'Elfsong Tavern', theme: 'tavern',
    intro: [
      'The Elfsong Tavern will serve as your base of operations in the Lower City. Above the common room, a ghost sings the same sad verse she has sung for centuries.',
      'From here, the threads of the city fan out: Sorcerous Sundries, the Guild, the sewers, the temples — and the homes of those who have hunted your companions.',
    ],
    next: 'a3_sorcerous',
  },
  {
    id: 'a3_sorcerous', act: 'act3', chapter: 'Act III · Sorcerous Sundries', title: 'Sorcerous Sundries',
    location: 'Sorcerous Sundries', theme: 'town',
    dialogue: [
      L('Lorroakan', 'The Nightsong! I have been waiting for her. Bring her to me, and I will make us both immortal.'),
      L('Dame Aylin', 'This man is a leech with a tower. I have known worse, but never anything as smug.'),
    ],
    intro: [
      'The great house of Sorcerous Sundries is a wonder of swirling portals and towering shelves. Its keeper, Lorroakan, awaits in a chamber of mirrors, flanked by arcane familiars.',
      'He wants Dame Aylin for his own immortality. Aylin wants him dead.',
    ],
    choices: [
      {
        text: 'Side with Dame Aylin',
        success: { text: 'You stand beside Aylin. Lorroakan\'s mirrors flare. "Then I will make an example of you all!"', next: 'a3_lorroakan_fight' },
      },
      {
        text: 'Hand Aylin over to Lorroakan',
        success: { text: 'Aylin looks at you in disbelief as the bindings close around her wings. Lorroakan practically purrs. "A wise investment."', flags: ['aylin_betrayed'], next: 'a3_gale_annals' },
      },
    ],
    next: 'a3_gale_annals',
  },
  {
    id: 'a3_lorroakan_fight', act: 'act3', chapter: 'Act III · Sorcerous Sundries', title: 'Lorroakan',
    location: 'Sorcerous Sundries', theme: 'town',
    intro: ['Lorroakan rises on a spiral of arcane light, mirrors multiplying around you.'],
    encounter: {
      enemies: ['lorroakan', 'shadow', 'shadow'], boss: true, floor: 10, theme: 'town',
      intro: 'A storm of magic missiles hisses from every mirror.',
      onWin: { text: 'Lorroakan falls from his spiral and crashes into his own mirrors. "Death is... for lesser wizards..." Aylin sighs with relief, and the tower\'s vaults open to you.', flags: ['lorroakan_slain'], gold: 180, xp: 360 },
    },
    next: 'a3_gale_annals',
  },
  {
    id: 'a3_gale_annals', act: 'act3', chapter: 'Act III · Sorcerous Sundries', title: 'The Annals of Karsus',
    location: 'The Vaults', theme: 'dungeon',
    dialogue: [
      L('Gale', 'The Annals of Karsus. Here is the ritual that let a mortal take a god\'s power — and the Crown of Karsus itself, still somewhere in the brain of the Netherbrain.'),
      L('Gale', 'With that Crown, I could repair the Weave\'s wound. I could become... more than I was. Or I could destroy it, and go back to being just Gale.'),
      L('Mystra', 'Little wizard. You have one chance to do this right.'),
    ],
    intro: [
      'Deep in the vaults below Sorcerous Sundries, the Annals of Karsus wait behind a seal of woven light.',
      'Gale holds the book in both hands. The orb in his chest glows faintly, hungry and awaiting his answer.',
    ],
    choices: [
      {
        text: 'Urge Gale to destroy the Crown',
        success: { text: '"You are enough, Gale. You always were." He closes the book, and something in his shoulders eases. "Then we break it, and I go home to Waterdeep."', flags: ['gale_crown_refused'], next: 'a3_jaheira' },
      },
      {
        text: 'Let Gale claim the Crown',
        success: { text: 'Gale\'s eyes shine as he reads. "I could fix everything. I could be worthy of her again." You hope he still remembers who he was before the Crown.', flags: ['gale_crown'], next: 'a3_jaheira' },
      },
      {
        text: 'Help Gale read the Annals of Karsus safely',
        skill: 'Arcana', dc: 15,
        success: { text: 'Together you untangle Karsus\'s ritual without letting it hook into Gale\'s orb. He understands the Crown now — both its power and its price — and will choose with clear eyes.', flags: ['gale_annals_read'], xp: 150, next: 'a3_jaheira' },
        fail: { text: 'The ritual\'s symbols burn into your mind. Gale slams the book shut, breathing hard. "Not yet. Perhaps not ever."', next: 'a3_jaheira' },
      },
    ],
    next: 'a3_jaheira',
  },
  {
    id: 'a3_jaheira', act: 'act3', chapter: 'Act III · The Lower City', title: 'Jaheira\'s House',
    location: "Jaheira's House", theme: 'town',
    dialogue: [
      L('Jaheira', 'The Stone Lord is moving the Guild\'s gold through the Counting House. He is not a normal man — the Absolute has its hooks in him.'),
      L('Jaheira', 'I have chased him for years. I will not lose him now. Not when we are this close.'),
    ],
    intro: [
      'Jaheira keeps a small, overgrown house in the Lower City, its walls crowded with old maps and older debts. She spreads a plan of the Counting House across the table.',
      'The Stone Lord — the man the Guild fears — is really Minsc of Rashemen, legendary ranger and Jaheira\'s oldest friend.',
    ],
    next: 'a3_minsc',
  },
  {
    id: 'a3_minsc', act: 'act3', chapter: 'Act III · The Counting House', title: 'The Stone Lord',
    location: 'The Counting House', theme: 'dungeon',
    dialogue: [
      L('Minsc', 'Stand aside, evildoers! Minsc and Boo will not be stopped by the likes of you!'),
      L('Jaheira', 'That is the Absolute talking, not Minsc. We must knock him out — non-lethally, if you can manage it.'),
    ],
    intro: [
      'In the vaulted depths of the Counting House, a bald Rashemi ranger with a miniature giant space hamster on his shoulder swings a greatsword through the Guild\'s defenses.',
      'The Absolute\'s brand burns on his cheek. He does not recognize Jaheira.',
    ],
    encounter: {
      enemies: ['minsc_boss', 'cultist', 'cultist'], boss: true, floor: 10, theme: 'dungeon',
      intro: 'Minsc charges, shouting a battle cry. "Go for the eyes, Boo!"',
      onWin: { text: 'Minsc goes down hard. Jaheira is at his side in an instant, calling on nature\'s magic to purge the Absolute\'s hold. He blinks up at her. "...Jaheira? Boo, I had the strangest dream."', flags: ['minsc_freed'], recruit: 'minsc', gold: 100, xp: 380 },
    },
    next: 'a3_cazador',
  },
  {
    id: 'a3_cazador', act: 'act3', chapter: 'Act III · Szarr Palace', title: 'Cazador\'s Palace',
    location: 'Szarr Palace', theme: 'dungeon',
    dialogue: [
      L('Cazador Szarr', 'Astarion. My favourite spawn. You have brought me seven thousand souls — and yourself, of course.'),
      L('Astarion', 'Two hundred years. You made me a monster and called it a gift.'),
      L('Cazador Szarr', 'Tonight I ascend. You should be honoured to be part of it.'),
    ],
    intro: [
      'Beneath Szarr Palace, the vampire lord\'s ritual chamber opens around a circle of seven thousand hanging spawn. Cazador waits at its centre, staff in hand, smiling.',
      'Astarion is one of them — and tonight he could take his master\'s place.',
    ],
    encounter: {
      enemies: ['cazador', 'shadow', 'shadow'], boss: true, floor: 11, theme: 'dungeon',
      intro: 'Cazador\'s staff flares and the shadows of his victims surge to defend him.',
      onWin: { text: 'Cazador collapses into mist and ash. The seven thousand spawn hang frozen around the circle, their chains rattling in the sudden quiet. Astarion lifts the ritual dagger.', flags: ['cazador_slain'], gold: 200, xp: 420 },
    },
    next: 'a3_astarion_choice',
  },
  {
    id: 'a3_astarion_choice', act: 'act3', chapter: 'Act III · Szarr Palace', title: 'Astarion\'s Choice',
    location: 'Szarr Palace', theme: 'dungeon',
    dialogue: [
      L('Astarion', 'If I finish this ritual, I will never fear the sun again. I will never be prey again. I will be free.'),
      L('Astarion', 'But I would be just like him. Wouldn\'t I.'),
    ],
    intro: [
      'Astarion stands over his master\'s remains with the ritual dagger raised, the seven thousand spawn waiting in the dark.',
      'One cut, and he becomes the Vampire Ascendant. One word, and he walks away.',
    ],
    choices: [
      {
        text: 'Talk Astarion out of ascending',
        skill: 'Persuasion', dc: 15,
        success: { text: '"You are not him," you tell him. Astarion\'s hand trembles. He looks at the dagger — then throws it into the dark. "I suppose I have to be better than him, then." He frees the spawn.', flags: ['astarion_refused'], xp: 200, next: 'a3_grief' },
        fail: { text: 'Your words fall short. Astarion completes the ritual, and the dark answers him. He rises, radiant and terrible. "Forgive me," he says. "I could not be weak again."', flags: ['astarion_ascended'], next: 'a3_grief' },
      },
      {
        text: 'Stand back and let him choose',
        success: { text: 'You say nothing. Astarion looks at you, then at the dagger, and plunges it into the ritual circle. The power rises through him like a black tide.', flags: ['astarion_ascended'], next: 'a3_grief' },
      },
      {
        text: 'Help him complete the ritual',
        success: { text: 'You stand at his side as the seven thousand souls are consumed. Astarion rises as a Vampire Ascendant, beautiful and untouchable.', flags: ['astarion_ascended'], next: 'a3_grief' },
      },
    ],
    next: 'a3_grief',
  },
  {
    id: 'a3_grief', act: 'act3', chapter: 'Act III · House of Grief', title: 'The House of Grief',
    location: 'House of Grief', theme: 'dungeon',
    dialogue: [
      L('Viconia DeVir', 'Shadowheart. The child who was promised to Lady Shar. You have strayed.'),
      L('Shadowheart', 'You kept my parents from me. You lied to me my whole life.'),
      L('Viconia DeVir', 'The Mother Superior does not lie. She merely chooses what her children need to hear.'),
    ],
    intro: [
      'Behind a humble storefront, the House of Grief opens into a vast cloister of Sharran initiates. At its heart stands Viconia DeVir, Mother Superior, draped in spider-silk and shadow.',
      'In a cell beyond her, two elves wait: Shadowheart\'s parents, alive after all these years.',
    ],
    encounter: {
      enemies: ['viconia', 'shadow', 'shadow'], boss: true, floor: 11, theme: 'dungeon',
      intro: 'Viconia raises her mace and the cloister fills with Shar\'s darkness.',
      onWin: { text: 'Viconia falls, and the darkness of the cloister recedes. Shadowheart\'s parents step out of their cell — her father leaning on her mother\'s arm, both of them looking at their daughter like she is the sun.', flags: ['viconia_defeated'], gold: 160, xp: 400 },
    },
    next: 'a3_shadowheart_parents',
  },
  {
    id: 'a3_shadowheart_parents', act: 'act3', chapter: 'Act III · House of Grief', title: 'Shadowheart\'s Parents',
    location: 'House of Grief', theme: 'dungeon',
    dialogue: [
      L('Shadowheart', 'The curse on me is tied to them. If they live, I will carry Shar\'s pain for the rest of my life. If I let them go... I will be free of her.'),
      L('Shadowheart\'s Father', 'It is all right, little one. We have waited a long time. Whatever you choose, we love you.'),
    ],
    intro: [
      'The cloister is quiet now. Shadowheart stands between her parents and the shadow of Shar that still clings to her soul.',
      'There is no path that leaves everyone whole.',
    ],
    choices: [
      {
        text: 'Free her parents',
        success: { text: 'Shadowheart turns her holy symbol to the light. "I choose them." Shar\'s curse flares through her — and fades into a burden she will carry with her family beside her.', flags: ['shadowheart_parents_freed'], next: 'a3_house_hope' },
      },
      {
        text: 'Let them pass peacefully',
        success: { text: 'Her parents smile, take each other\'s hands, and slip away into moonlight. Shadowheart weeps — and when she straightens, the last of Shar\'s chains are gone.', flags: ['shadowheart_parents_gone'], next: 'a3_house_hope' },
      },
      {
        text: 'Find a third way',
        skill: 'Persuasion', dc: 14,
        success: { text: 'You remind Shadowheart of the monk\'s words and the power of a chosen family. She reaches out to both her parents and the light at once — and something breaks free. They will all carry scars. None of them will carry them alone.', flags: ['shadowheart_parents_freed', 'shadowheart_at_peace'], xp: 180, next: 'a3_house_hope' },
        fail: { text: 'The answer stays just out of reach. Shadowheart closes her eyes and lets her parents go, choosing freedom with a heavy heart.', flags: ['shadowheart_parents_gone'], next: 'a3_house_hope' },
      },
    ],
    next: 'a3_house_hope',
  },
  {
    id: 'a3_house_hope', act: 'act3', chapter: 'Act III · The Devil\'s Fee', title: 'Helsik\'s Ritual',
    location: "Devil's Fee", theme: 'tavern',
    dialogue: [
      L('Helsik', 'Raphael\'s House of Hope. You want in? I can open that door — for a price. You have the means, I think.'),
      L('Gale', 'A portal into the Hells themselves. I recommend we pack a great deal of fire resistance.'),
    ],
    intro: [
      'Helsik\'s shop smells of sulfur and old coins. She arranges candles, infernal sigils and a bowl of blood-ink with the brisk efficiency of a travel agent.',
      'When the ritual is complete, a doorway opens onto a burning house in Avernus.',
    ],
    onEnter: { flags: ['helsik_portal_open'], xp: 130 },
    next: 'a3_raphael',
  },
  {
    id: 'a3_raphael', act: 'act3', chapter: 'Act III · House of Hope', title: 'The House of Hope',
    location: 'House of Hope', theme: 'dungeon',
    dialogue: [
      L('Hope', 'You came. I knew someone would come. Raphael keeps the hammer in his vault, and his soul pillars are the source of his power — break them first!'),
      L('Raphael', 'My house. My rules. My power. And now, my entertainment.'),
      L('Raphael', 'Let us see how you fare against the master of the house!'),
    ],
    intro: [
      'The House of Hope is a mansion built in the heart of Avernus, all gilt and fire. In its vault hang the Orphic Hammer and a dozen soul-bonds.',
      'Raphael unfolds from his human guise into a towering cambion, wings spread wide, and the walls themselves begin to sing.',
    ],
    encounter: {
      enemies: ['raphael', 'shadow', 'shadow'], boss: true, floor: 11, theme: 'dungeon',
      intro: 'Raphael\'s song fills the house, and hellfire pools at his feet.',
      onWin: { text: 'Raphael dies with his song unsung. The contracts burn to ash, Hope laughs in relief, and the Orphic Hammer hums as you lift it from its vault.', flags: ['orphic_hammer', 'raphael_slain', 'hope_freed'], gold: 250, xp: 500 },
    },
    next: 'a3_iron_throne',
  },
];
