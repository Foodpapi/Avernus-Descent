// Story Mode — Act III, part 1: Brackenford, Drake's Crossing, the Lower City
// companion quests and the House of Refuge.

const L = (s, t) => ({ s, t });

export const SCENES = [
  {
    id: 'a3_rivington', act: 'act3', chapter: 'Act III · Brackenford', title: 'Brackenford',
    location: 'Brackenford', theme: 'town',
    dialogue: [
      L('Nyxara', 'Ember\'s Gate. I never thought I would see these walls again.'),
      L('Talen', 'The Dominion\'s army is camped outside the Gate. If we do not stop this, there will be nothing left of my city to save.'),
      L('Mordain', 'Three Chosen. Three Nullstones. We have one — the other two are somewhere in this city.'),
    ],
    intro: [
      'Ember\'s Gate sprawls beneath the walls of the Upper City: refugee camps, smoke, and the constant clang of Iron Watchers on patrol.',
      'Three Nullstones will decide everything. One is already yours.',
    ],
    onEnter: { flags: ['reached_baldurs_gate'], xp: 100 },
    next: 'a3_circus',
  },
  {
    id: 'a3_circus', act: 'act3', chapter: 'Act III · Brackenford', title: 'The Circus of Fading Days',
    location: 'Circus of Fading Days', theme: 'town',
    dialogue: [
      L('Circus Barker', 'Step right up, step right up! See the incredible Fizzwick, master of mirth! No refunds.'),
      L('Vaelis', 'That clown is not breathing. Look at the neck.'),
    ],
    intro: [
      'Tents and bunting stand incongruously against the smoke-black sky. A crowd laughs at a painted clown on a tiny stage.',
      'Something about the clown is very wrong.',
    ],
    choices: [
      {
        text: 'See through the clown\'s disguise',
        skill: 'Investigation', dc: 13,
        success: { text: 'Fizzwick is a doppelganger — and not the only one in the circus. You expose it before it can strike, and the crowd surges back as it flees into the shadows.', flags: ['clown_unmasked'], xp: 130, next: 'a3_wyrms_crossing' },
        fail: { text: 'You stare at the clown a moment too long. It winks at you, and you lose it in the crowd. Something dark is moving in Ember\'s Gate.', next: 'a3_wyrms_crossing' },
      },
      {
        text: 'Enjoy the show and move on',
        success: { text: 'The crowd roars. For a moment, the city almost looks normal.', next: 'a3_wyrms_crossing' },
      },
    ],
    next: 'a3_wyrms_crossing',
  },
  {
    id: 'a3_wyrms_crossing', act: 'act3', chapter: 'Act III · Drake\'s Crossing', title: 'Drake\'s Crossing',
    location: "Drake's Crossing", theme: 'town',
    dialogue: [
      L('Nine-Knives Kestrel', 'You\'re the ones kicking the Dominion\'s anthill. Good. The Guild won\'t fight your war, but we won\'t get in your way either.'),
      L('Nine-Knives Kestrel', 'Watch the Iron Watchers. They answer to Varen, and Varen answers to nobody.'),
    ],
    intro: [
      'The twin bridges of Drake\'s Crossing are clogged with merchants, pilgrims and Iron Watchers. The Guild\'s mark appears chalked on a dozen walls.',
      'At the end of the bridge, Sharess\' Caress glows pink and gold.',
    ],
    next: 'a3_raphael_contract',
  },
  {
    id: 'a3_raphael_contract', act: 'act3', chapter: 'Act III · Drake\'s Crossing', title: 'Vesperin\'s Contract',
    location: "Siren's Rest", theme: 'tavern',
    dialogue: [
      L('Vesperin', 'My favourite mortals! You have done so well — one Nullstone already. The other two are within reach.'),
      L('Vesperin', 'I can give you the Aurelian Hammer. It will break the chains of a certain aetherian prince — and make a mind flayer very nervous. All I ask is a signature.'),
      L('Vaelis', 'Never sign a devil\'s contract without reading it twice.'),
    ],
    intro: [
      'In a private room above the festhall, Vesperin lounges in a leather chair beside a crackling fire. The Aurelian Hammer lies on a velvet cushion, glowing faintly with astral light.',
      'A contract waits on the table, ink already wet.',
    ],
    choices: [
      {
        text: 'Read the fine print of Vesperin\'s contract',
        skill: 'Insight', dc: 15,
        success: { text: 'You spot the clause that would hand Vesperin a claim on the Voidbrain itself. You smile, set the contract down, and tell him you will think about it — on your terms.', flags: ['contract_read'], xp: 140, next: 'a3_coronation' },
        fail: { text: 'The script swims before your eyes; every clause seems fair until you look at it again. You decline to sign for now.', next: 'a3_coronation' },
      },
      {
        text: 'Refuse to sign',
        success: { text: 'Vesperin sighs, wounded. "Ah well. You know where to find me — or rather, I know where to find you." He vanishes in a puff of brimstone.', flags: ['refused_raphael'], next: 'a3_coronation' },
      },
      {
        text: 'Sign Vesperin\'s contract',
        success: { text: 'Your name burns black on the page. Vesperin beams. "Splendid! The hammer is yours — when you have earned it."', flags: ['signed_raphael'], next: 'a3_coronation' },
      },
    ],
    next: 'a3_coronation',
  },
  {
    id: 'a3_coronation', act: 'act3', chapter: 'Act III · Drake\'s Rock', title: 'Varen\'s Coronation',
    location: "Drake's Rock", theme: 'town',
    dialogue: [
      L('Cael Varen', 'Welcome! The famous heroes of Duskrise. You killed Maldrec — a mercy, really. He was always going to lose.'),
      L('Cael Varen', 'I am not my predecessor. I built the Iron Watch. I built the Dominion\'s army. And I am offering you a place at my side.'),
      L('Korra', 'He sold me to Zariel. I was his test subject. Say the word and I\'ll put my fist through his teeth.'),
    ],
    intro: [
      'The throne room of Drake\'s Rock is packed with nobles and Iron Watchers. Cael Varen, Chosen of Kaevos, sits beneath the canopy in a lord\'s robe, smiling like a businessman closing a deal.',
      'A Nullstone hangs at his throat.',
    ],
    choices: [
      {
        text: 'Accept Varen\'s alliance for now',
        skill: 'Deception', dc: 14,
        success: { text: 'You smile and nod, and Varen believes he has found two useful assassins. He shares what he knows of Vhessa — and lets you walk out alive.', flags: ['gortash_allied'], xp: 140, next: 'a3_elfsong' },
        fail: { text: 'Varen\'s smile thins. He knows a lie when he hears one — but he lets you leave, because he enjoys watching you run toward your own death.', flags: ['gortash_hostile'], next: 'a3_elfsong' },
      },
      {
        text: 'Refuse him openly',
        success: { text: '"I\'ll be seeing you," you tell him. Varen\'s smile does not waver. "Yes. You will."', flags: ['gortash_hostile'], next: 'a3_elfsong' },
      },
    ],
    next: 'a3_elfsong',
  },
  {
    id: 'a3_elfsong', act: 'act3', chapter: 'Act III · The Lower City', title: 'The Evensong Tavern',
    location: 'Evensong Tavern', theme: 'tavern',
    intro: [
      'The Evensong Tavern will serve as your base of operations in the Lower City. Above the common room, a ghost sings the same sad verse she has sung for centuries.',
      'From here, the threads of the city fan out: Mystic Emporium, the Guild, the sewers, the temples — and the homes of those who have hunted your companions.',
    ],
    next: 'a3_sorcerous',
  },
  {
    id: 'a3_sorcerous', act: 'act3', chapter: 'Act III · Mystic Emporium', title: 'Mystic Emporium',
    location: 'Mystic Emporium', theme: 'town',
    dialogue: [
      L('Lorvus', 'The Moonchord! I have been waiting for her. Bring her to me, and I will make us both immortal.'),
      L('Dame Aelith', 'This man is a leech with a tower. I have known worse, but never anything as smug.'),
    ],
    intro: [
      'The great house of Mystic Emporium is a wonder of swirling portals and towering shelves. Its keeper, Lorvus, awaits in a chamber of mirrors, flanked by arcane familiars.',
      'He wants Dame Aelith for his own immortality. Aelith wants him dead.',
    ],
    choices: [
      {
        text: 'Side with Dame Aelith',
        success: { text: 'You stand beside Aelith. Lorvus\'s mirrors flare. "Then I will make an example of you all!"', next: 'a3_lorroakan_fight' },
      },
      {
        text: 'Hand Aelith over to Lorvus',
        success: { text: 'Aelith looks at you in disbelief as the bindings close around her wings. Lorvus practically purrs. "A wise investment."', flags: ['aylin_betrayed'], next: 'a3_gale_annals' },
      },
    ],
    next: 'a3_gale_annals',
  },
  {
    id: 'a3_lorroakan_fight', act: 'act3', chapter: 'Act III · Mystic Emporium', title: 'Lorvus',
    location: 'Mystic Emporium', theme: 'town',
    intro: ['Lorvus rises on a spiral of arcane light, mirrors multiplying around you.'],
    encounter: {
      enemies: ['lorroakan', 'shadow', 'shadow'], boss: true, floor: 10, theme: 'town',
      intro: 'A storm of magic missiles hisses from every mirror.',
      onWin: { text: 'Lorvus falls from his spiral and crashes into his own mirrors. "Death is... for lesser wizards..." Aelith sighs with relief, and the tower\'s vaults open to you.', flags: ['lorroakan_slain'], gold: 180, xp: 360 },
    },
    next: 'a3_gale_annals',
  },
  {
    id: 'a3_gale_annals', act: 'act3', chapter: 'Act III · Mystic Emporium', title: 'The Annals of Kaelor',
    location: 'The Vaults', theme: 'dungeon',
    dialogue: [
      L('Mordain', 'The Annals of Kaelor. Here is the ritual that let a mortal take a god\'s power — and the Crown of Kaelor itself, still somewhere in the brain of the Voidbrain.'),
      L('Mordain', 'With that Crown, I could repair the Loom\'s wound. I could become... more than I was. Or I could destroy it, and go back to being just Mordain.'),
      L('Veyra', 'Little wizard. You have one chance to do this right.'),
    ],
    intro: [
      'Deep in the vaults below Mystic Emporium, the Annals of Kaelor wait behind a seal of woven light.',
      'Mordain holds the book in both hands. The orb in his chest glows faintly, hungry and awaiting his answer.',
    ],
    choices: [
      {
        text: 'Urge Mordain to destroy the Crown',
        success: { text: '"You are enough, Mordain. You always were." He closes the book, and something in his shoulders eases. "Then we break it, and I go home to Tidehold."', flags: ['gale_crown_refused'], next: 'a3_jaheira' },
      },
      {
        text: 'Let Mordain claim the Crown',
        success: { text: 'Mordain\'s eyes shine as he reads. "I could fix everything. I could be worthy of her again." You hope he still remembers who he was before the Crown.', flags: ['gale_crown'], next: 'a3_jaheira' },
      },
      {
        text: 'Help Mordain read the Annals of Kaelor safely',
        skill: 'Arcana', dc: 15,
        success: { text: 'Together you untangle Kaelor\'s ritual without letting it hook into Mordain\'s orb. He understands the Crown now — both its power and its price — and will choose with clear eyes.', flags: ['gale_annals_read'], xp: 150, next: 'a3_jaheira' },
        fail: { text: 'The ritual\'s symbols burn into your mind. Mordain slams the book shut, breathing hard. "Not yet. Perhaps not ever."', next: 'a3_jaheira' },
      },
    ],
    next: 'a3_jaheira',
  },
  {
    id: 'a3_jaheira', act: 'act3', chapter: 'Act III · The Lower City', title: 'Tessaly\'s House',
    location: "Tessaly's House", theme: 'town',
    dialogue: [
      L('Tessaly', 'The Stone Warden is moving the Guild\'s gold through the Vaultspire. He is not a normal man — the Dominion has its hooks in him.'),
      L('Tessaly', 'I have chased him for years. I will not lose him now. Not when we are this close.'),
    ],
    intro: [
      'Tessaly keeps a small, overgrown house in the Lower City, its walls crowded with old maps and older debts. She spreads a plan of the Vaultspire across the table.',
      'The Stone Warden — the man the Guild fears — is really Torgar of Kaldria, legendary ranger and Tessaly\'s oldest friend.',
    ],
    next: 'a3_minsc',
  },
  {
    id: 'a3_minsc', act: 'act3', chapter: 'Act III · The Vaultspire', title: 'The Stone Warden',
    location: 'The Vaultspire', theme: 'dungeon',
    dialogue: [
      L('Torgar', 'Stand aside, evildoers! Torgar and Nib will not be stopped by the likes of you!'),
      L('Tessaly', 'That is the Dominion talking, not Torgar. We must knock him out — non-lethally, if you can manage it.'),
    ],
    intro: [
      'In the vaulted depths of the Vaultspire, a bald Kaldrian ranger with a miniature giant space hamster on his shoulder swings a greatsword through the Guild\'s defenses.',
      'The Dominion\'s brand burns on his cheek. He does not recognize Tessaly.',
    ],
    encounter: {
      enemies: ['minsc_boss', 'cultist', 'cultist'], boss: true, floor: 10, theme: 'dungeon',
      intro: 'Torgar charges, shouting a battle cry. "Go for the eyes, Nib!"',
      onWin: { text: 'Torgar goes down hard. Tessaly is at his side in an instant, calling on nature\'s magic to purge the Dominion\'s hold. He blinks up at her. "...Tessaly? Nib, I had the strangest dream."', flags: ['minsc_freed'], recruit: 'minsc', gold: 100, xp: 380 },
    },
    next: 'a3_cazador',
  },
  {
    id: 'a3_cazador', act: 'act3', chapter: 'Act III · Vayne Palace', title: 'Malachar\'s Palace',
    location: 'Vayne Palace', theme: 'dungeon',
    dialogue: [
      L('Malachar Vayne', 'Vaelis. My favourite spawn. You have brought me seven thousand souls — and yourself, of course.'),
      L('Vaelis', 'Two hundred years. You made me a monster and called it a gift.'),
      L('Malachar Vayne', 'Tonight I ascend. You should be honoured to be part of it.'),
    ],
    intro: [
      'Beneath Vayne Palace, the vampire lord\'s ritual chamber opens around a circle of seven thousand hanging spawn. Malachar waits at its centre, staff in hand, smiling.',
      'Vaelis is one of them — and tonight he could take his master\'s place.',
    ],
    encounter: {
      enemies: ['cazador', 'shadow', 'shadow'], boss: true, floor: 11, theme: 'dungeon',
      intro: 'Malachar\'s staff flares and the shadows of his victims surge to defend him.',
      onWin: { text: 'Malachar collapses into mist and ash. The seven thousand spawn hang frozen around the circle, their chains rattling in the sudden quiet. Vaelis lifts the ritual dagger.', flags: ['cazador_slain'], gold: 200, xp: 420 },
    },
    next: 'a3_astarion_choice',
  },
  {
    id: 'a3_astarion_choice', act: 'act3', chapter: 'Act III · Vayne Palace', title: 'Vaelis\'s Choice',
    location: 'Vayne Palace', theme: 'dungeon',
    dialogue: [
      L('Vaelis', 'If I finish this ritual, I will never fear the sun again. I will never be prey again. I will be free.'),
      L('Vaelis', 'But I would be just like him. Wouldn\'t I.'),
    ],
    intro: [
      'Vaelis stands over his master\'s remains with the ritual dagger raised, the seven thousand spawn waiting in the dark.',
      'One cut, and he becomes the Vampire Ascendant. One word, and he walks away.',
    ],
    choices: [
      {
        text: 'Talk Vaelis out of ascending',
        skill: 'Persuasion', dc: 15,
        success: { text: '"You are not him," you tell him. Vaelis\'s hand trembles. He looks at the dagger — then throws it into the dark. "I suppose I have to be better than him, then." He frees the spawn.', flags: ['astarion_refused'], xp: 200, next: 'a3_grief' },
        fail: { text: 'Your words fall short. Vaelis completes the ritual, and the dark answers him. He rises, radiant and terrible. "Forgive me," he says. "I could not be weak again."', flags: ['astarion_ascended'], next: 'a3_grief' },
      },
      {
        text: 'Stand back and let him choose',
        success: { text: 'You say nothing. Vaelis looks at you, then at the dagger, and plunges it into the ritual circle. The power rises through him like a black tide.', flags: ['astarion_ascended'], next: 'a3_grief' },
      },
      {
        text: 'Help him complete the ritual',
        success: { text: 'You stand at his side as the seven thousand souls are consumed. Vaelis rises as a Vampire Ascendant, beautiful and untouchable.', flags: ['astarion_ascended'], next: 'a3_grief' },
      },
    ],
    next: 'a3_grief',
  },
  {
    id: 'a3_grief', act: 'act3', chapter: 'Act III · House of Sorrow', title: 'The House of Sorrow',
    location: 'House of Sorrow', theme: 'dungeon',
    dialogue: [
      L('Vessia Duvane', 'Nyxara. The child who was promised to Lady Nyxa. You have strayed.'),
      L('Nyxara', 'You kept my parents from me. You lied to me my whole life.'),
      L('Vessia Duvane', 'The Mother Superior does not lie. She merely chooses what her children need to hear.'),
    ],
    intro: [
      'Behind a humble storefront, the House of Sorrow opens into a vast cloister of Nyxan initiates. At its heart stands Vessia Duvane, Mother Superior, draped in spider-silk and shadow.',
      'In a cell beyond her, two elves wait: Nyxara\'s parents, alive after all these years.',
    ],
    encounter: {
      enemies: ['viconia', 'shadow', 'shadow'], boss: true, floor: 11, theme: 'dungeon',
      intro: 'Vessia raises her mace and the cloister fills with Nyxa\'s darkness.',
      onWin: { text: 'Vessia falls, and the darkness of the cloister recedes. Nyxara\'s parents step out of their cell — her father leaning on her mother\'s arm, both of them looking at their daughter like she is the sun.', flags: ['viconia_defeated'], gold: 160, xp: 400 },
    },
    next: 'a3_shadowheart_parents',
  },
  {
    id: 'a3_shadowheart_parents', act: 'act3', chapter: 'Act III · House of Sorrow', title: 'Nyxara\'s Parents',
    location: 'House of Sorrow', theme: 'dungeon',
    dialogue: [
      L('Nyxara', 'The curse on me is tied to them. If they live, I will carry Nyxa\'s pain for the rest of my life. If I let them go... I will be free of her.'),
      L('Nyxara\'s Father', 'It is all right, little one. We have waited a long time. Whatever you choose, we love you.'),
    ],
    intro: [
      'The cloister is quiet now. Nyxara stands between her parents and the shadow of Nyxa that still clings to her soul.',
      'There is no path that leaves everyone whole.',
    ],
    choices: [
      {
        text: 'Free her parents',
        success: { text: 'Nyxara turns her holy symbol to the light. "I choose them." Nyxa\'s curse flares through her — and fades into a burden she will carry with her family beside her.', flags: ['shadowheart_parents_freed'], next: 'a3_house_hope' },
      },
      {
        text: 'Let them pass peacefully',
        success: { text: 'Her parents smile, take each other\'s hands, and slip away into moonlight. Nyxara weeps — and when she straightens, the last of Nyxa\'s chains are gone.', flags: ['shadowheart_parents_gone'], next: 'a3_house_hope' },
      },
      {
        text: 'Find a third way',
        skill: 'Persuasion', dc: 14,
        success: { text: 'You remind Nyxara of the monk\'s words and the power of a chosen family. She reaches out to both her parents and the light at once — and something breaks free. They will all carry scars. None of them will carry them alone.', flags: ['shadowheart_parents_freed', 'shadowheart_at_peace'], xp: 180, next: 'a3_house_hope' },
        fail: { text: 'The answer stays just out of reach. Nyxara closes her eyes and lets her parents go, choosing freedom with a heavy heart.', flags: ['shadowheart_parents_gone'], next: 'a3_house_hope' },
      },
    ],
    next: 'a3_house_hope',
  },
  {
    id: 'a3_house_hope', act: 'act3', chapter: 'Act III · The Devil\'s Fee', title: 'Veska\'s Ritual',
    location: "Fiend's Toll", theme: 'tavern',
    dialogue: [
      L('Veska', 'Vesperin\'s House of Refuge. You want in? I can open that door — for a price. You have the means, I think.'),
      L('Mordain', 'A portal into the Hells themselves. I recommend we pack a great deal of fire resistance.'),
    ],
    intro: [
      'Veska\'s shop smells of sulfur and old coins. She arranges candles, infernal sigils and a bowl of blood-ink with the brisk efficiency of a travel agent.',
      'When the ritual is complete, a doorway opens onto a burning house in Avernus.',
    ],
    onEnter: { flags: ['helsik_portal_open'], xp: 130 },
    next: 'a3_raphael',
  },
  {
    id: 'a3_raphael', act: 'act3', chapter: 'Act III · House of Refuge', title: 'The House of Refuge',
    location: 'House of Refuge', theme: 'dungeon',
    dialogue: [
      L('Solace', 'You came. I knew someone would come. Vesperin keeps the hammer in his vault, and his soul pillars are the source of his power — break them first!'),
      L('Vesperin', 'My house. My rules. My power. And now, my entertainment.'),
      L('Vesperin', 'Let us see how you fare against the master of the house!'),
    ],
    intro: [
      'The House of Refuge is a mansion built in the heart of Avernus, all gilt and fire. In its vault hang the Aurelian Hammer and a dozen soul-bonds.',
      'Vesperin unfolds from his human guise into a towering cambion, wings spread wide, and the walls themselves begin to sing.',
    ],
    encounter: {
      enemies: ['raphael', 'shadow', 'shadow'], boss: true, floor: 11, theme: 'dungeon',
      intro: 'Vesperin\'s song fills the house, and hellfire pools at his feet.',
      onWin: { text: 'Vesperin dies with his song unsung. The contracts burn to ash, Solace laughs in relief, and the Aurelian Hammer hums as you lift it from its vault.', flags: ['orphic_hammer', 'raphael_slain', 'hope_freed'], gold: 250, xp: 500 },
    },
    next: 'a3_iron_throne',
  },
];
