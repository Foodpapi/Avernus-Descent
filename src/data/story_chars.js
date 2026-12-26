// Story Mode cast: recruitable companions, origin heroes, major NPCs from
// the walkthrough, and helpers that resolve any of the 400+ speaking characters
// found in the parsed dialogue corpus to a portrait badge.
//
// Character sheets are built from these specs by src/game/story.js using the
// existing 5e createCharacter() pipeline (so every companion is a real,
// playable 5e character with gear, spells and resources).

export const COMPANION_IDS = [
  'shadowheart', 'astarion', 'gale', 'laezel', 'wyll', 'karlach',
  'halsin', 'minthara', 'jaheira', 'minsc',
];

export const ORIGIN_IDS = ['shadowheart', 'astarion', 'gale', 'laezel', 'wyll', 'karlach'];

// Standard-array spreads (15,14,13,12,10,8) — every companion has an explicit
// build so their class fantasy matches the tabletop originals.
export const COMPANION_DEFS = {
  shadowheart: {
    id: 'shadowheart', name: 'Nyxara', title: 'Cleric of Nyxa', origin: 'Nyxara',
    emoji: '🌙', color: '#a58be8', raceId: 'halfelf_high', raceName: 'Half-Elf',
    classId: 'cleric', subclassId: 'war',
    scoreAssign: { STR: 12, DEX: 14, CON: 14, INT: 10, WIS: 15, CHA: 10 },
    act: 'Prologue', location: 'Voidcrawler Crash Site',
    bio: 'A half-elf cleric of Nyxa with a wound on her hand and a memory she cannot trust. The artefact she carries is the only thing shielding the party from the Dominion.',
    tags: ['Healer', 'Nyxa', 'Nyxan artefact'],
  },
  astarion: {
    id: 'astarion', name: 'Vaelis', title: 'Vampire Spawn Rogue', origin: 'Vaelis',
    emoji: '🩸', color: '#d96c7a', raceId: 'elf', raceName: 'High Elf',
    classId: 'rogue', subclassId: 'assassin',
    scoreAssign: { STR: 10, DEX: 15, CON: 13, INT: 12, WIS: 12, CHA: 14 },
    act: 'Prologue', location: 'Voidcrawler Crash Site',
    bio: 'A charming magistrate-turned-vampire-spawn who was tadpoled while hunting for prey. Two hundred years under Malachar left him with a taste for freedom — and for control.',
    tags: ['Stealth', 'Lockpicking', 'Malachar'],
  },
  gale: {
    id: 'gale', name: 'Mordain', title: 'Wizard of Tidehold', origin: 'Mordain',
    emoji: '✨', color: '#7aa7ff', raceId: 'human', raceName: 'Human',
    classId: 'wizard', subclassId: 'evocation',
    scoreAssign: { STR: 8, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 10 },
    act: 'Prologue', location: 'Voidcrawler Crash Site',
    bio: 'A prodigy of Tidehold whose affair with the goddess Veyra ended with a Voidborn orb in his chest. He needs mindwarping — or a very particular cure — before the orb devours him.',
    tags: ['Arcane', 'Voidborn orb', 'Veyra'],
  },
  laezel: {
    id: 'laezel', name: "Kae'zra", title: 'Aetherian Warrior', origin: "Kae'zra", aliases: ['Kaezra', "Kae'zra"],
    emoji: '⚔️', color: '#c8d46b', raceId: 'human', raceName: 'Aetherian', darkvision: true,
    classId: 'fighter', subclassId: 'battle_master',
    scoreAssign: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 },
    act: 'Prologue', location: 'Voidcrawler',
    bio: 'A aetherian soldier of Aetherhall K\'liir. She believes Saevith can cure the tadpole, and she will drag the party to her people\'s aetherhall if she must.',
    tags: ['Aetherian', 'Saevith', 'Aetherhall Y\'llek'],
  },
  wyll: {
    id: 'wyll', name: 'Talen', title: 'Blade of Marches', origin: 'Talen',
    emoji: '🗡️', color: '#e0b050', raceId: 'human', raceName: 'Human',
    classId: 'warlock', subclassId: 'fiend',
    scoreAssign: { STR: 10, DEX: 14, CON: 13, INT: 8, WIS: 12, CHA: 15 },
    act: 'Act I', location: 'Verdant Enclave',
    bio: 'The Blade of Marches, a monster-hunter bound by a pact to the cambion Vexia. He hunts the devils of Avernus and the cult of the Dominion with equal zeal.',
    tags: ['Warlock', 'Vexia', 'Ashvale'],
  },
  karlach: {
    id: 'karlach', name: 'Korra', title: 'Zariel\'s Infernal Champion', origin: 'Korra',
    emoji: '🔥', color: '#ff7a3c', raceId: 'tiefling_zariel', raceName: 'Zariel Tiefling',
    classId: 'barbarian', subclassId: 'berserker',
    scoreAssign: { STR: 15, DEX: 13, CON: 14, INT: 8, WIS: 10, CHA: 12 },
    act: 'Act I', location: "Wanderer's Road",
    bio: 'A Zariel tiefling who spent ten years as a champion in the Blood War. Her engine burns with infernal fire; revenge on Varen and a cooler heart keep her moving.',
    tags: ['Infernal engine', 'Varen', 'Blood War'],
  },
  halsin: {
    id: 'halsin', name: 'Faelan', title: 'Archdruid of Verdant Enclave', origin: 'Faelan',
    emoji: '🐻', color: '#7bb661', raceId: 'wood_elf', raceName: 'Wood Elf',
    classId: 'druid', subclassId: 'moon',
    scoreAssign: { STR: 14, DEX: 12, CON: 13, INT: 10, WIS: 15, CHA: 10 },
    act: 'Act II', location: 'Verdant Enclave',
    bio: 'The Archdruid of the Verdant Enclave. He spent years studying the Gloam Curse as a bear; freeing him gives the party a guide through the shadow-cursed lands.',
    tags: ['Wild Shape', 'Gloam Curse', 'Thanel'],
  },
  minthara: {
    id: 'minthara', name: 'Vindra', title: "Nightwarden of Vharn'drys", origin: 'Vindra',
    emoji: '🕷️', color: '#c05cff', raceId: 'drow', raceName: 'Drow',
    classId: 'paladin', subclassId: 'vengeance',
    scoreAssign: { STR: 15, DEX: 12, CON: 13, INT: 10, WIS: 10, CHA: 14 },
    act: 'Act II', location: 'Duskrise Spire',
    bio: 'A drow Nightwarden of Vharra who served the Dominion as a Sworn Soul. If knocked out rather than killed at the goblin camp, she can be freed from Duskrise and turned against the cult.',
    tags: ['Vengeance', 'Sworn Soul', 'Duskrise'],
  },
  jaheira: {
    id: 'jaheira', name: 'Tessaly', title: 'High Greycloak', origin: 'Tessaly',
    emoji: '🌿', color: '#9ac48a', raceId: 'halfelf_wood', raceName: 'Half-Elf',
    classId: 'druid', subclassId: 'land',
    scoreAssign: { STR: 12, DEX: 14, CON: 14, INT: 10, WIS: 15, CHA: 10 },
    act: 'Act II', location: 'Last Ember Inn',
    bio: 'A legendary Greycloak and one of the last free defenders of the Gloam-Cursed Lands. She holds Last Ember Inn together while hunting the Dominion.',
    tags: ['Greycloak', 'Last Ember', 'Torgar'],
  },
  minsc: {
    id: 'minsc', name: 'Torgar', title: 'Kaldrian Ranger', origin: 'Torgar',
    emoji: '🐹', color: '#c46a3a', raceId: 'human', raceName: 'Human',
    classId: 'ranger', subclassId: 'hunter',
    scoreAssign: { STR: 15, DEX: 14, CON: 14, INT: 8, WIS: 12, CHA: 10 },
    act: 'Act III', location: 'The Lower City',
    bio: 'The berserk Kaldrian ranger of Ember\'s Gate, freed from stone by the Cult of the Dominion and never without his miniature giant space hamster, Nib.',
    tags: ['Nib', 'Ranger', 'Guildhall'],
  },
};

// Major NPCs drawn from both the parsed Act I corpus and the full walkthrough.
export const NPC_DEFS = {
  withers: { name: 'Cairn', emoji: '💀', color: '#b7a97a', role: 'Crypt Custodian', act: 'Act I', location: 'Mossy Crypt', bio: 'An ancient being who tends the dead in the Mossy Crypt. He offers resurrection and answers for a price.', corpus: true },
  zevlor: { name: 'Draveth', emoji: '🛡️', color: '#c96f4a', role: 'Tiefling Leader', act: 'Act I', location: 'Verdant Enclave', bio: 'The one-eyed commander of the tiefling refugees seeking shelter inside the Verdant Enclave.', corpus: true },
  kagha: { name: 'Kaelith', emoji: '🐍', color: '#799a5a', role: 'Verdant Enclave Druid', act: 'Act I', location: 'Verdant Enclave', bio: 'A druid of the Verdant Enclave who has turned to the Gloam Druids and the Rite of Briars.', corpus: true },
  nettie: { name: 'Nira', emoji: '🌿', color: '#7ba66b', role: 'Druid Healer', act: 'Act I', location: 'Verdant Enclave', bio: 'Faelan\'s apprentice and healer. She offers a deadly "cure" for the tadpole to those who cannot be saved.', corpus: true },
  dammon: { name: 'Doran', emoji: '🔨', color: '#d08a4a', role: 'Tiefling Smith', act: 'Act I', location: 'Verdant Enclave', bio: 'A tiefling blacksmith who can temper Korra\'s infernal engine and forge infernal alloys.', corpus: true },
  auntie_ethel: { name: 'Auntie Maren', aliases: ['Maren', 'Hag', 'HagTrader'], emoji: '🍬', color: '#8f6f9f', role: 'Hag of the Swamp', act: 'Act I', location: 'Riverside Teahouse', bio: 'A honey-tongued hag who trades in cures, curses and stolen children.', corpus: true },
  mayrina: { name: 'Mirelle', emoji: '👰', color: '#d8a0b8', role: 'Grieving Wife', act: 'Act I', location: 'Sunlit Wetlands', bio: 'A pregnant woman who bargained with Auntie Maren to bring her husband back from the dead.', corpus: true },
  volo: { name: 'Quill', emoji: '🎭', color: '#c8a84a', role: 'Wandering Bard', act: 'Act I', location: 'Goblin Camp', bio: 'A famous, profoundly unlucky Quillan Garrow, eager to write of your heroic deeds.', corpus: true },
  priestess_gut: { name: 'Priestess Grask', aliases: ['Sworn Soul Grask', 'Grask'], emoji: '👺', color: '#8e9a4a', role: 'Goblin Priestess', act: 'Act I', location: 'Goblin Camp', bio: 'A goblin cleric of the Dominion who brands new Sworn Souls and experiments on prisoners.', corpus: true },
  dror_ragzlin: { name: 'Drogath Razka', aliases: ['Razka'], emoji: '🪓', color: '#b85a3a', role: 'Hobgoblin Warlord', act: 'Act I', location: 'Goblin Camp', bio: 'A hobgoblin king who speaks to the corpse of a mind flayer and leads the Dominion\'s goblin horde.', corpus: true },
  sazza: { name: 'Snikka', emoji: '🏹', color: '#9aa55a', role: 'Goblin Scout', act: 'Act I', location: 'Verdant Enclave', bio: 'A captured goblin raider who knows the way into the Dominion\'s camp.', corpus: true },
  arabella: { name: 'Arden', emoji: '🌱', color: '#8fc48a', role: 'Druid Child', act: 'Act I', location: 'Verdant Enclave', bio: 'A young tiefling caught stealing the Idol of Sylvanor. Her fate rests on your words with Kaelith.', corpus: true },
  rolanc: { name: 'Rhen', aliases: ['Rhen'], emoji: '🔮', color: '#8f9fdf', role: 'Tiefling Wizard', act: 'Act I', location: 'Verdant Enclave', bio: 'An arrogant but talented tiefling wizard travelling with his siblings Dax and Liora.', corpus: true },
  alfira: { name: 'Lirael', emoji: '🎻', color: '#e0a0c0', role: 'Tiefling Bard', act: 'Act I', location: 'Verdant Enclave', bio: 'A tiefling bard composing a song about the heroes who saved the grove.', corpus: true },
  voss: { name: "Vael'kar Korvus", aliases: ["Vael'kar Korvus", 'Korvus'], emoji: '🐉', color: '#b7b05a', role: 'Aetherian Knight', act: 'Act I', location: 'Mountain Pass', bio: 'A legendary aetherian dragon-rider bound to Saevith — and secretly to the cause of Prince Aurel.', corpus: true },
  vlaakith: { name: 'Saevith', emoji: '👑', color: '#cfc56a', role: 'Lich-Queen of the Aetherian', act: 'Act I', location: 'Aetherhall Y\'llek', bio: 'The immortal Lich-Queen who demands the Astral Shard be brought to her at any cost.', corpus: false },
  raphael: { name: 'Vesperin', emoji: '😈', color: '#c05a4a', role: 'Cambion Mastermind', act: 'Act I', location: 'Camp', bio: 'A devil of refined taste and dangerous contracts, eager to trade cures and power for something dear.', corpus: true },
  mizora: { name: 'Vexia', emoji: '💋', color: '#d05a8a', role: 'Cambion Pact-Mistress', act: 'Act I', location: 'Camp', bio: 'Talen\'s infernal patron, a scheming cambion who writes the terms of his pact in blood.', corpus: true },
  spaw: { name: 'Sovereign Sporel', aliases: ['Sovereign Sporel', 'Sporel'], emoji: '🍄', color: '#7ad0a0', role: 'Myconid Sovereign', act: 'Act I', location: 'Underdark', bio: 'The ruler of the Myconid Colony, who dreams of clearing the Underdark of duergar and soulless.', corpus: true },
  glut: { name: 'Sovereign Gorm', aliases: ['Sovereign Gorm', 'Gorm'], emoji: '🍄', color: '#b0a07a', role: 'Exiled Myconid', act: 'Act I', location: 'Underdark', bio: 'A Myconid with ambitions beyond his circle, eager to consume and grow.', corpus: true },
  omeluum: { name: 'Omberyl', emoji: '🐙', color: '#7a9ad0', role: 'Mind Flayer Arcane Scholar', act: 'Act I', location: 'Underdark', bio: 'A mind flayer of the Society of Brilliance who has freed himself from the Elder Mind\'s song.', corpus: true },
  nere: { name: 'Kordhan', emoji: '🗡️', color: '#c0a0e0', role: 'Sworn Soul Drow', act: 'Act I', location: 'Anvilforge', bio: 'A drow Sworn Soul trapped behind a rockfall in the Anvilforge, ruthless to the deep gnome slaves.', corpus: true },
  bernard: { name: 'Belisar', emoji: '🤖', color: '#a0b0c0', role: 'Arcane Tower Automaton', act: 'Act I', location: 'Arcane Tower', bio: 'A lonely steel guardian of the Arcane Tower who serves whoever speaks the right poem.', corpus: true },
  bulette: { name: 'Bulette', emoji: '🦈', color: '#8a7a5a', role: 'Underdark Landshark', act: 'Act I', location: 'Underdark', bio: 'A ravenous bulette that burrows through the Underdark rock to ambush prey.', corpus: false },
  boooal: { name: 'GRUUBAL', emoji: '🐟', color: '#5a8a9a', role: 'Kuo-toa "God"', act: 'Act I', location: 'Underdark', bio: 'A giant red fish worshipped as a god by the Kuo-toa of the Festering Cove.', corpus: true },
  grym: { name: 'Volkar', emoji: '🗿', color: '#8a8f9a', role: 'Adamantine Forge Guardian', act: 'Act I', location: 'Anvilforge', bio: 'An adamantine construct that guards the forge. Only the forge hammer can truly crack its shell.', corpus: false },
  isobel: { name: 'Isolde', emoji: '🕯️', color: '#b8d0e8', role: 'Lunara Cleric', act: 'Act II', location: 'Last Ember Inn', bio: 'A cleric of Lunara whose lunar blessing keeps the shadows at bay around Last Ember Inn.', corpus: false },
  marcus: { name: 'Marvik', emoji: '🦇', color: '#7a6a8a', role: 'Winged Horror', act: 'Act II', location: 'Last Ember Inn', bio: 'A Cinder Guard turned Sworn Soul, sent by Maldrec to abduct Isolde.', corpus: false },
  art_cullagh: { name: 'Ardyn Caldor', emoji: '🛏️', color: '#a0a0b0', role: 'Cinder Guard Soldier', act: 'Act II', location: 'Last Ember Inn', bio: 'A catatonic soldier whose dreams hold the key to lifting the Gloam Curse.', corpus: false },
  thaniel: { name: 'Thanel', emoji: '🌳', color: '#8ac07a', role: 'Spirit of the Land', act: 'Act II', location: 'Gloam-Cursed Lands', bio: 'The spirit of the shadow-cursed land, split in two by Maldrec\'s curse.', corpus: false },
  oliver: { name: 'Olven', emoji: '👦', color: '#8a9ac0', role: 'Gloam-Touched Child', act: 'Act II', location: 'House of Mending', bio: 'The shadow half of Thanel, playing a deadly game of hide-and-seek in the darkness.', corpus: false },
  balthazar: { name: 'Zaroth', emoji: '☠️', color: '#9a8a6a', role: 'Necromancer of Vharos', act: 'Act II', location: 'Gauntlet of Nyxa', bio: 'A foul necromancer serving Maldrec, sent to capture the Moonchord.', corpus: false },
  yurgir: { name: 'Khargul', emoji: '🏹', color: '#b85a4a', role: 'Orthon Devil', act: 'Act II', location: 'Gauntlet of Nyxa', bio: 'An orthon bound by a contract to kill the Gloomblades lurking in the Gauntlet.', corpus: false },
  dame_aylin: { name: 'Dame Aelith', aliases: ['Aelith', 'Moonchord'], emoji: '🪽', color: '#d8d0a8', role: 'Moonchord, Daughter of Lunara', act: 'Act II', location: 'Gloamrealm', bio: 'An aasimar paladin imprisoned for a century as the source of Maldrec Draeven\'s immortality.', corpus: false },
  ketheric: { name: 'Maldrec Draeven', aliases: ['Maldrec Draeven', 'Maldrec'], emoji: '⚰️', color: '#8a7a9a', role: 'Chosen of Vharos', act: 'Act II', location: 'Duskrise Spire', bio: 'The immortal general of Duskrise Spire, first of the Chosen Triad and servant of Vharos.', corpus: false },
  gerringothe: { name: 'Orvella Draeven', emoji: '🪙', color: '#cfb050', role: 'Tollhouse Draeven', act: 'Act II', location: 'Morrowmere Tollhouse', bio: 'Maldrec\'s gold-obsessed daughter, fused with the tollhouse\'s cursed treasure.', corpus: false },
  thisobald: { name: 'Thadrick Draeven', emoji: '🍺', color: '#c89a5a', role: 'Brewery Draeven', act: 'Act II', location: 'The Dimming Moon', bio: 'Maldrec\'s grotesque brewer son, bloated with cursed ale.', corpus: false },
  malus: { name: 'Vareth Draeven', emoji: '🩺', color: '#b85a5a', role: 'House of Mending Draeven', act: 'Act II', location: 'House of Mending', bio: 'Maldrec\'s twisted surgeon son, who teaches his students through butchery.', corpus: false },
  zrell: { name: "Zarral", aliases: ["Zarral"], emoji: '🔮', color: '#b08ad0', role: 'Sworn Soul Disciple', act: 'Act II', location: 'Duskrise Spire', bio: 'A half-orc warlock of the Dominion who sees the party as rivals for Maldrec\'s favour.', corpus: false },
  jaheira: { name: 'Tessaly', emoji: '🌿', color: '#9ac48a', role: 'High Greycloak', act: 'Act II', location: 'Last Ember Inn', bio: 'A legendary Greycloak defending the last light in the Gloam-Cursed Lands.', corpus: false },
  gortash: { name: 'Cael Varen', aliases: ['Varen', 'Cael Varen'], emoji: '⚙️', color: '#c8a050', role: 'Chosen of Kaevos', act: 'Act III', location: 'Drake\'s Rock', bio: 'The architect of the Dominion\'s plot in Ember\'s Gate and inventor of the Iron Watch.', corpus: false },
  orin: { name: 'Vhessa the Red', emoji: '🔪', color: '#d05a5a', role: 'Chosen of Morvath', act: 'Act III', location: 'Morvath Temple', bio: 'A shapeshifting Morvathkin who murders in the name of the Lord of Murder.', corpus: false },
  ninefingers: { name: 'Nine-Knives Kestrel', emoji: '🗝️', color: '#a0a0c0', role: 'Guildmaster', act: 'Act III', location: 'The Guildhall', bio: 'The pragmatic master of the Guild, who trades favours for the safety of the Lower City.', corpus: false },
  cazador: { name: 'Malachar Vayne', aliases: ['Malachar', 'Malachar Vayne'], emoji: '🧛', color: '#b07a9a', role: 'Vampire Lord', act: 'Act III', location: 'Vayne Palace', bio: 'A vampire lord who tortured Vaelis for two centuries and plans a ritual to ascend.', corpus: true },
  viconia: { name: 'Vessia Duvane', aliases: ['Vessia', 'Mother Superior'], emoji: '🌑', color: '#8a7ab0', role: 'Mother Superior of Nyxa', act: 'Act III', location: 'House of Sorrow', bio: 'The Mother Superior of the House of Sorrow and a legendary drow cleric of Nyxa.', corpus: false },
  lorroakan: { name: 'Lorvus', emoji: '🔭', color: '#8aa0d0', role: 'Ramir\'s Tower Wizard', act: 'Act III', location: 'Mystic Emporium', bio: 'A vain wizard who seeks to bind the Moonchord for his own immortality.', corpus: false },
  araj: { name: 'Aravia Ondryss', emoji: '🧪', color: '#b07ab0', role: 'Drow Blood Merchant', act: 'Act III', location: 'Lower City', bio: 'A drow alchemist obsessed with the blood of vampires and the Dominion.', corpus: false },
  helsik: { name: 'Veska', emoji: '🔮', color: '#c090d0', role: 'Diabolist', act: 'Act III', location: 'Lower City', bio: 'A diabolist who can open a portal into the House of Refuge — for a price.', corpus: false },
  hope: { name: 'Solace', emoji: '🕊️', color: '#e8d8a0', role: 'Imprisoned Sister', act: 'Act III', location: 'House of Refuge', bio: 'Vesperin\'s imprisoned sister, whose spirit holds the key to his undoing.', corpus: false },
  raphael_house: { name: 'Vesperin', emoji: '😈', color: '#c05a4a', role: 'Master of the House of Refuge', act: 'Act III', location: 'House of Refuge', bio: 'In his own home, the cambion is far more dangerous — and the Aurelian Hammer hangs within reach.', corpus: false },
  ansur: { name: 'Aurex', emoji: '🐉', color: '#5a9ad8', role: 'The Waiting Storm', act: 'Act III', location: "Drake's Deep",  bio: 'A legendary bronze dragon and the former ally of Envoy Emberon, sleeping beneath Drake\'s Rock.', corpus: false },
  florrick: { name: 'Counsellor Farrow', aliases: ['Farrow', 'Counsellor Farrow'], emoji: '📜', color: '#d0b080', role: 'Cinder Guard Counsellor', act: 'Act I', location: 'Zeriya\'s Rest', bio: 'A senior Cinder Guard counsellor rescued from the burning inferno at Zeriya\'s Rest.', corpus: false },
  ravengard: { name: 'Duke Uldar Ashvale', aliases: ['Uldar Ashvale', 'Duke Ashvale', 'Ashvale'], emoji: '🦅', color: '#c0a060', role: 'Grand Duke of Ember\'s Gate', act: 'Act III', location: 'Iron Hold', bio: 'Talen\'s father and the Grand Duke of Ember\'s Gate, held prisoner by the Dominion.', corpus: false },
  wulbren: { name: 'Wurn Brindle', aliases: ['Wurn', 'Wurn Brindle'], emoji: '🔧', color: '#c8a060', role: 'Deep Gnome Resistance Leader', act: 'Act II', location: 'Duskrise Spire', bio: 'The fiery leader of the deep gnome resistance against the Dominion.', corpus: false },
  barcus: { name: 'Bramwick Wrynn', aliases: ['Bramwick', 'Bramwick Wrynn'], emoji: '⚙️', color: '#c8b070', role: 'Deep Gnome Tinkerer', act: 'Act I', location: 'Witherfall Hamlet', bio: 'A deep gnome inventor searching for his friend Wurn.', corpus: false },
  minsc: { name: 'Torgar', emoji: '🐹', color: '#c46a3a', role: 'Kaldrian Ranger', act: 'Act III', location: 'The Guildhall', bio: 'The legendary Kaldrian ranger and his hamster Nib, freed from the Dominion\'s control.', corpus: false },
  emperor: { name: 'The Envoy', aliases: ['Envoy', 'Dream Visitor'], emoji: '🐙', color: '#9a7ad0', role: 'Mind Flayer Dream Visitor', act: 'All Acts', location: 'The Astral Shard', bio: 'A mind flayer who claims to be the party\'s protector, hiding in the Astral Shard with Prince Aurel.', corpus: false },
  orpheus: { name: 'Prince Aurel', aliases: ['Aurel'], emoji: '🔓', color: '#d8c060', role: 'Aetherian Prince', act: 'Endgame', location: 'The Astral Shard', bio: 'The true heir of Aether, imprisoned by Saevith and the only mind able to challenge the Voidbrain.', corpus: false },
  netherbrain: { name: 'The Voidbrain', aliases: ['Voidbrain'], emoji: '🧠', color: '#c05ad0', role: 'The Dominion', act: 'Endgame', location: 'The Astral Shard', bio: 'The Elder Mind crowned with three Nullstones, the final threat to Ember\'s Gate.', corpus: false },
  zariel: { name: 'Zariel', emoji: '🔥', color: '#d85a3a', role: 'Archdevil of Avernus', act: 'Tale', location: 'Avernus', bio: 'The archdevil who bound Korra to the Blood War, and whose shadow hangs over the whole descent.', corpus: false },
  gandrel: { name: 'Gavric', emoji: '🏹', color: '#b0a070', role: 'Kaldari Monster Hunter', act: 'Act I', location: 'Riverside Teahouse', bio: 'A Kaldari hunter tracking a vampire spawn — a trail that leads straight to Vaelis.', corpus: true },
  barton: { name: 'Barek', emoji: '🗡️', color: '#9a8a7a', role: 'Crypt Bandit', act: 'Act I', location: 'Mossy Crypt', bio: 'A mercenary looting the ancient crypt beneath the chapel. He got there first.', corpus: true },
  olak: { name: 'Sentinel Urzak', emoji: '👺', color: '#8e9a4a', role: 'Goblin Sentry', act: 'Act I', location: 'Goblin Camp', bio: 'A goblin checkpoint guard who demands a very good reason before letting anyone into the camp.', corpus: true },
  flind: { name: 'Grazzak', emoji: '🐺', color: '#a07a4a', role: 'Gnoll Pack Leader', act: 'Act I', location: "Wanderer's Road",  bio: 'A gnoll warlord wielding a flail of the Dominion that dominates her pack.', corpus: true },
  minthara_npc: { name: 'Nightwarden Vindra', aliases: ['Nightwarden Vindra', 'Vindra'], emoji: '🕷️', color: '#c05cff', role: 'Sworn Soul Drow', act: 'Act I', location: 'Goblin Camp', bio: 'The drow commander ordered to lead the goblin horde against the Verdant Enclave.', corpus: true },
};

const CHAR_INFO = new Map();
const INFO_LIST = [];
function register(def, kind) {
  const info = { ...def, kind };
  INFO_LIST.push(info);
  const keys = [def.name, def.id, ...(def.aliases || [])];
  if (def.origin) keys.push(def.origin);
  for (const k of keys) CHAR_INFO.set(String(k).trim().toLowerCase(), info);
}
for (const id of COMPANION_IDS) register(COMPANION_DEFS[id], 'companion');
for (const id of Object.keys(NPC_DEFS)) {
  const def = NPC_DEFS[id];
  if (!def.id) def.id = id;
  if (id === 'minthara_npc') continue; // Vindra already registered as a companion
  register(def, 'npc');
}

export const CHARACTER_CODEX = INFO_LIST;

// Names that appear in the corpus but differ from their sheet name.
const ALIASES = {
  'shadowheart origin': 'Nyxara',
  'astarion origin': 'Vaelis',
  'gale origin': 'Mordain',
  'laezel origin': "Kae'zra",
  'lae\'zel': "Kae'zra",
  'laezel': "Kae'zra",
  'wyll origin': 'Talen',
  'karlach origin': 'Korra',
  'nightwarden minthara': 'Vindra',
  'true soul gut': 'Priestess Grask',
  'sovereign spaw': 'Sovereign Sporel',
  'sovereign glut': 'Sovereign Gorm',
  'kith\'rak voss': "Vael'kar Korvus",
  'dror ragzlin': 'Drogath Razka',
  'counsellor florrick': 'Counsellor Farrow',
  'mother superior': 'Vessia',
  'cazador szarr': 'Malachar',
  'enver gortash': 'Cael Varen',
  'orin the red': 'Vhessa the Red',
  'dame aylin': 'Dame Aelith',
  'nightsong': 'Dame Aelith',
  'ketheric thorm': 'Maldrec Draeven',
  'wulbren bongle': 'Wurn Brindle',
  'barcus wroot': 'Bramwick Wrynn',
  'duke ulder ravengard': 'Duke Uldar Ashvale',
  'duke ravengard': 'Duke Uldar Ashvale',
  'prince orpheus': 'Prince Aurel',
  'the emperor': 'The Envoy',
  'the netherbrain': 'The Voidbrain',
  'dream visitor': 'The Envoy',
  'sovereign': 'Sovereign Sporel',
  'auntie ethel': 'Auntie Maren',
  'ethel': 'Auntie Maren',
  'hag': 'Auntie Maren',
};

const FALLBACK_COLORS = ['#b8a88a', '#a0b8c8', '#c8a0b0', '#9ab89a', '#c0b070', '#a89ac8', '#c09a8a'];

export function normalizeSpeaker(raw) {
  if (!raw) return '';
  const trimmed = String(raw).trim();
  const low = trimmed.toLowerCase();
  if (low === 'player' || low === 'tav' || low === 'rook') return 'player';
  if (ALIASES[low]) return ALIASES[low];
  const info = CHAR_INFO.get(low);
  return info ? info.name : trimmed;
}

export function speakerInfo(raw) {
  if (!raw) return { name: 'Narrator', emoji: '📜', color: '#a89a7a', kind: 'narrator' };
  const name = normalizeSpeaker(raw);
  if (name === 'player') return { name: 'You', emoji: '🛡️', color: '#f0d060', kind: 'player' };
  const info = CHAR_INFO.get(name.toLowerCase()) || CHAR_INFO.get(String(raw).trim().toLowerCase());
  if (info) return { name: info.name, emoji: info.emoji || '🗣️', color: info.color || '#b8a88a', kind: info.kind, title: info.title || info.role || '' };
  // Deterministic fallback portrait for the hundreds of minor corpus speakers.
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return { name, emoji: '🗣️', color: FALLBACK_COLORS[h % FALLBACK_COLORS.length], kind: 'speaker' };
}

export const ORIGINS = [
  { id: 'custom', name: 'Custom Hero (Rook)', emoji: '🛡️', color: '#f0d060', desc: 'Forge your own hero with the full 5e creation suite — any race, class, subclass and ability spread.' },
  ...ORIGIN_IDS.map(id => {
    const d = COMPANION_DEFS[id];
    return { id, name: d.name, emoji: d.emoji, color: d.color, desc: `${d.title}. ${d.bio}`, origin: true };
  }),
];
