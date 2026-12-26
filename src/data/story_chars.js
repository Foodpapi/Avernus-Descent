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
    id: 'shadowheart', name: 'Shadowheart', title: 'Cleric of Shar', origin: 'Shadowheart',
    emoji: '🌙', color: '#a58be8', raceId: 'halfelf_high', raceName: 'Half-Elf',
    classId: 'cleric', subclassId: 'war',
    scoreAssign: { STR: 12, DEX: 14, CON: 14, INT: 10, WIS: 15, CHA: 10 },
    act: 'Prologue', location: 'Nautiloid Crash Site',
    bio: 'A half-elf cleric of Shar with a wound on her hand and a memory she cannot trust. The artefact she carries is the only thing shielding the party from the Absolute.',
    tags: ['Healer', 'Shar', 'Sharran artefact'],
  },
  astarion: {
    id: 'astarion', name: 'Astarion', title: 'Vampire Spawn Rogue', origin: 'Astarion',
    emoji: '🩸', color: '#d96c7a', raceId: 'elf', raceName: 'High Elf',
    classId: 'rogue', subclassId: 'assassin',
    scoreAssign: { STR: 10, DEX: 15, CON: 13, INT: 12, WIS: 12, CHA: 14 },
    act: 'Prologue', location: 'Nautiloid Crash Site',
    bio: 'A charming magistrate-turned-vampire-spawn who was tadpoled while hunting for prey. Two hundred years under Cazador left him with a taste for freedom — and for control.',
    tags: ['Stealth', 'Lockpicking', 'Cazador'],
  },
  gale: {
    id: 'gale', name: 'Gale', title: 'Wizard of Waterdeep', origin: 'Gale',
    emoji: '✨', color: '#7aa7ff', raceId: 'human', raceName: 'Human',
    classId: 'wizard', subclassId: 'evocation',
    scoreAssign: { STR: 8, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 10 },
    act: 'Prologue', location: 'Nautiloid Crash Site',
    bio: 'A prodigy of Waterdeep whose affair with the goddess Mystra ended with a Netherese orb in his chest. He needs ceremorphosis — or a very particular cure — before the orb devours him.',
    tags: ['Arcane', 'Netherese orb', 'Mystra'],
  },
  laezel: {
    id: 'laezel', name: "Lae'zel", title: 'Githyanki Warrior', origin: "Lae'zel", aliases: ['Laezel', "Lae'zel"],
    emoji: '⚔️', color: '#c8d46b', raceId: 'human', raceName: 'Githyanki', darkvision: true,
    classId: 'fighter', subclassId: 'battle_master',
    scoreAssign: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 },
    act: 'Prologue', location: 'Nautiloid',
    bio: 'A githyanki soldier of Crèche K\'liir. She believes Vlaakith can cure the tadpole, and she will drag the party to her people\'s creche if she must.',
    tags: ['Githyanki', 'Vlaakith', 'Crèche Y\'llek'],
  },
  wyll: {
    id: 'wyll', name: 'Wyll', title: 'Blade of Frontiers', origin: 'Wyll',
    emoji: '🗡️', color: '#e0b050', raceId: 'human', raceName: 'Human',
    classId: 'warlock', subclassId: 'fiend',
    scoreAssign: { STR: 10, DEX: 14, CON: 13, INT: 8, WIS: 12, CHA: 15 },
    act: 'Act I', location: 'Emerald Grove',
    bio: 'The Blade of Frontiers, a monster-hunter bound by a pact to the cambion Mizora. He hunts the devils of Avernus and the cult of the Absolute with equal zeal.',
    tags: ['Warlock', 'Mizora', 'Ravengard'],
  },
  karlach: {
    id: 'karlach', name: 'Karlach', title: 'Zariel\'s Infernal Champion', origin: 'Karlach',
    emoji: '🔥', color: '#ff7a3c', raceId: 'tiefling_zariel', raceName: 'Zariel Tiefling',
    classId: 'barbarian', subclassId: 'berserker',
    scoreAssign: { STR: 15, DEX: 13, CON: 14, INT: 8, WIS: 10, CHA: 12 },
    act: 'Act I', location: "Risen Road",
    bio: 'A Zariel tiefling who spent ten years as a champion in the Blood War. Her engine burns with infernal fire; revenge on Gortash and a cooler heart keep her moving.',
    tags: ['Infernal engine', 'Gortash', 'Blood War'],
  },
  halsin: {
    id: 'halsin', name: 'Halsin', title: 'Archdruid of Emerald Grove', origin: 'Halsin',
    emoji: '🐻', color: '#7bb661', raceId: 'wood_elf', raceName: 'Wood Elf',
    classId: 'druid', subclassId: 'moon',
    scoreAssign: { STR: 14, DEX: 12, CON: 13, INT: 10, WIS: 15, CHA: 10 },
    act: 'Act II', location: 'Emerald Grove',
    bio: 'The Archdruid of the Emerald Grove. He spent years studying the Shadow Curse as a bear; freeing him gives the party a guide through the shadow-cursed lands.',
    tags: ['Wild Shape', 'Shadow Curse', 'Thaniel'],
  },
  minthara: {
    id: 'minthara', name: 'Minthara', title: "Nightwarden of Menzoberranzan", origin: 'Minthara',
    emoji: '🕷️', color: '#c05cff', raceId: 'drow', raceName: 'Drow',
    classId: 'paladin', subclassId: 'vengeance',
    scoreAssign: { STR: 15, DEX: 12, CON: 13, INT: 10, WIS: 10, CHA: 14 },
    act: 'Act II', location: 'Moonrise Towers',
    bio: 'A drow Nightwarden of Lolth who served the Absolute as a True Soul. If knocked out rather than killed at the goblin camp, she can be freed from Moonrise and turned against the cult.',
    tags: ['Vengeance', 'True Soul', 'Moonrise'],
  },
  jaheira: {
    id: 'jaheira', name: 'Jaheira', title: 'High Harper', origin: 'Jaheira',
    emoji: '🌿', color: '#9ac48a', raceId: 'halfelf_wood', raceName: 'Half-Elf',
    classId: 'druid', subclassId: 'land',
    scoreAssign: { STR: 12, DEX: 14, CON: 14, INT: 10, WIS: 15, CHA: 10 },
    act: 'Act II', location: 'Last Light Inn',
    bio: 'A legendary Harper and one of the last free defenders of the Shadow-Cursed Lands. She holds Last Light Inn together while hunting the Absolute.',
    tags: ['Harper', 'Last Light', 'Minsc'],
  },
  minsc: {
    id: 'minsc', name: 'Minsc', title: 'Rashemi Ranger', origin: 'Minsc',
    emoji: '🐹', color: '#c46a3a', raceId: 'human', raceName: 'Human',
    classId: 'ranger', subclassId: 'hunter',
    scoreAssign: { STR: 15, DEX: 14, CON: 14, INT: 8, WIS: 12, CHA: 10 },
    act: 'Act III', location: 'The Lower City',
    bio: 'The berserk Rashemi ranger of Baldur\'s Gate, freed from stone by the Cult of the Absolute and never without his miniature giant space hamster, Boo.',
    tags: ['Boo', 'Ranger', 'Guildhall'],
  },
};

// Major NPCs drawn from both the parsed Act I corpus and the full walkthrough.
export const NPC_DEFS = {
  withers: { name: 'Withers', emoji: '💀', color: '#b7a97a', role: 'Crypt Custodian', act: 'Act I', location: 'Dank Crypt', bio: 'An ancient being who tends the dead in the Dank Crypt. He offers resurrection and answers for a price.', corpus: true },
  zevlor: { name: 'Zevlor', emoji: '🛡️', color: '#c96f4a', role: 'Tiefling Leader', act: 'Act I', location: 'Emerald Grove', bio: 'The one-eyed commander of the tiefling refugees seeking shelter inside the Emerald Grove.', corpus: true },
  kagha: { name: 'Kagha', emoji: '🐍', color: '#799a5a', role: 'Emerald Grove Druid', act: 'Act I', location: 'Emerald Grove', bio: 'A druid of the Emerald Grove who has turned to the Shadow Druids and the Rite of Thorns.', corpus: true },
  nettie: { name: 'Nettie', emoji: '🌿', color: '#7ba66b', role: 'Druid Healer', act: 'Act I', location: 'Emerald Grove', bio: 'Halsin\'s apprentice and healer. She offers a deadly "cure" for the tadpole to those who cannot be saved.', corpus: true },
  dammon: { name: 'Dammon', emoji: '🔨', color: '#d08a4a', role: 'Tiefling Smith', act: 'Act I', location: 'Emerald Grove', bio: 'A tiefling blacksmith who can temper Karlach\'s infernal engine and forge infernal alloys.', corpus: true },
  auntie_ethel: { name: 'Auntie Ethel', aliases: ['Ethel', 'Hag', 'HagTrader'], emoji: '🍬', color: '#8f6f9f', role: 'Hag of the Swamp', act: 'Act I', location: 'Riverside Teahouse', bio: 'A honey-tongued hag who trades in cures, curses and stolen children.', corpus: true },
  mayrina: { name: 'Mayrina', emoji: '👰', color: '#d8a0b8', role: 'Grieving Wife', act: 'Act I', location: 'Sunlit Wetlands', bio: 'A pregnant woman who bargained with Auntie Ethel to bring her husband back from the dead.', corpus: true },
  volo: { name: 'Volo', emoji: '🎭', color: '#c8a84a', role: 'Wandering Bard', act: 'Act I', location: 'Goblin Camp', bio: 'A famous, profoundly unlucky Volothamp Geddarm, eager to write of your heroic deeds.', corpus: true },
  priestess_gut: { name: 'Priestess Gut', aliases: ['True Soul Gut', 'Gut'], emoji: '👺', color: '#8e9a4a', role: 'Goblin Priestess', act: 'Act I', location: 'Goblin Camp', bio: 'A goblin cleric of the Absolute who brands new True Souls and experiments on prisoners.', corpus: true },
  dror_ragzlin: { name: 'Dror Ragzlin', aliases: ['Ragzlin'], emoji: '🪓', color: '#b85a3a', role: 'Hobgoblin Warlord', act: 'Act I', location: 'Goblin Camp', bio: 'A hobgoblin king who speaks to the corpse of a mind flayer and leads the Absolute\'s goblin horde.', corpus: true },
  sazza: { name: 'Sazza', emoji: '🏹', color: '#9aa55a', role: 'Goblin Scout', act: 'Act I', location: 'Emerald Grove', bio: 'A captured goblin raider who knows the way into the Absolute\'s camp.', corpus: true },
  arabella: { name: 'Arabella', emoji: '🌱', color: '#8fc48a', role: 'Druid Child', act: 'Act I', location: 'Emerald Grove', bio: 'A young tiefling caught stealing the Idol of Silvanus. Her fate rests on your words with Kagha.', corpus: true },
  rolanc: { name: 'Rolan', aliases: ['Rolan'], emoji: '🔮', color: '#8f9fdf', role: 'Tiefling Wizard', act: 'Act I', location: 'Emerald Grove', bio: 'An arrogant but talented tiefling wizard travelling with his siblings Cal and Lia.', corpus: true },
  alfira: { name: 'Alfira', emoji: '🎻', color: '#e0a0c0', role: 'Tiefling Bard', act: 'Act I', location: 'Emerald Grove', bio: 'A tiefling bard composing a song about the heroes who saved the grove.', corpus: true },
  voss: { name: "Kith'rak Voss", aliases: ["Kith'rak Voss", 'Voss'], emoji: '🐉', color: '#b7b05a', role: 'Githyanki Knight', act: 'Act I', location: 'Mountain Pass', bio: 'A legendary githyanki dragon-rider bound to Vlaakith — and secretly to the cause of Prince Orpheus.', corpus: true },
  vlaakith: { name: 'Vlaakith', emoji: '👑', color: '#cfc56a', role: 'Lich-Queen of the Githyanki', act: 'Act I', location: 'Crèche Y\'llek', bio: 'The immortal Lich-Queen who demands the Astral Prism be brought to her at any cost.', corpus: false },
  raphael: { name: 'Raphael', emoji: '😈', color: '#c05a4a', role: 'Cambion Mastermind', act: 'Act I', location: 'Camp', bio: 'A devil of refined taste and dangerous contracts, eager to trade cures and power for something dear.', corpus: true },
  mizora: { name: 'Mizora', emoji: '💋', color: '#d05a8a', role: 'Cambion Pact-Mistress', act: 'Act I', location: 'Camp', bio: 'Wyll\'s infernal patron, a scheming cambion who writes the terms of his pact in blood.', corpus: true },
  spaw: { name: 'Sovereign Spaw', aliases: ['Sovereign Spaw', 'Spaw'], emoji: '🍄', color: '#7ad0a0', role: 'Myconid Sovereign', act: 'Act I', location: 'Underdark', bio: 'The ruler of the Myconid Colony, who dreams of clearing the Underdark of duergar and ghaik.', corpus: true },
  glut: { name: 'Sovereign Glut', aliases: ['Sovereign Glut', 'Glut'], emoji: '🍄', color: '#b0a07a', role: 'Exiled Myconid', act: 'Act I', location: 'Underdark', bio: 'A Myconid with ambitions beyond his circle, eager to consume and grow.', corpus: true },
  omeluum: { name: 'Omeluum', emoji: '🐙', color: '#7a9ad0', role: 'Mind Flayer Arcane Scholar', act: 'Act I', location: 'Underdark', bio: 'A mind flayer of the Society of Brilliance who has freed himself from the Elder Brain\'s song.', corpus: true },
  nere: { name: 'Nere', emoji: '🗡️', color: '#c0a0e0', role: 'True Soul Drow', act: 'Act I', location: 'Grymforge', bio: 'A drow True Soul trapped behind a rockfall in the Grymforge, ruthless to the deep gnome slaves.', corpus: true },
  bernard: { name: 'Bernard', emoji: '🤖', color: '#a0b0c0', role: 'Arcane Tower Automaton', act: 'Act I', location: 'Arcane Tower', bio: 'A lonely steel guardian of the Arcane Tower who serves whoever speaks the right poem.', corpus: true },
  bulette: { name: 'Bulette', emoji: '🦈', color: '#8a7a5a', role: 'Underdark Landshark', act: 'Act I', location: 'Underdark', bio: 'A ravenous bulette that burrows through the Underdark rock to ambush prey.', corpus: false },
  boooal: { name: 'BOOOAL', emoji: '🐟', color: '#5a8a9a', role: 'Kuo-toa "God"', act: 'Act I', location: 'Underdark', bio: 'A giant red fish worshipped as a god by the Kuo-toa of the Festering Cove.', corpus: true },
  grym: { name: 'Grym', emoji: '🗿', color: '#8a8f9a', role: 'Adamantine Forge Guardian', act: 'Act I', location: 'Grymforge', bio: 'An adamantine construct that guards the forge. Only the forge hammer can truly crack its shell.', corpus: false },
  isobel: { name: 'Isobel', emoji: '🕯️', color: '#b8d0e8', role: 'Selûne Cleric', act: 'Act II', location: 'Last Light Inn', bio: 'A cleric of Selûne whose lunar blessing keeps the shadows at bay around Last Light Inn.', corpus: false },
  marcus: { name: 'Marcus', emoji: '🦇', color: '#7a6a8a', role: 'Winged Horror', act: 'Act II', location: 'Last Light Inn', bio: 'A Flaming Fist turned True Soul, sent by Ketheric to abduct Isobel.', corpus: false },
  art_cullagh: { name: 'Art Cullagh', emoji: '🛏️', color: '#a0a0b0', role: 'Flaming Fist Soldier', act: 'Act II', location: 'Last Light Inn', bio: 'A catatonic soldier whose dreams hold the key to lifting the Shadow Curse.', corpus: false },
  thaniel: { name: 'Thaniel', emoji: '🌳', color: '#8ac07a', role: 'Spirit of the Land', act: 'Act II', location: 'Shadow-Cursed Lands', bio: 'The spirit of the shadow-cursed land, split in two by Ketheric\'s curse.', corpus: false },
  oliver: { name: 'Oliver', emoji: '👦', color: '#8a9ac0', role: 'Shadow-Touched Child', act: 'Act II', location: 'House of Healing', bio: 'The shadow half of Thaniel, playing a deadly game of hide-and-seek in the darkness.', corpus: false },
  balthazar: { name: 'Balthazar', emoji: '☠️', color: '#9a8a6a', role: 'Necromancer of Myrkul', act: 'Act II', location: 'Gauntlet of Shar', bio: 'A foul necromancer serving Ketheric, sent to capture the Nightsong.', corpus: false },
  yurgir: { name: 'Yurgir', emoji: '🏹', color: '#b85a4a', role: 'Orthon Devil', act: 'Act II', location: 'Gauntlet of Shar', bio: 'An orthon bound by a contract to kill the Dark Justiciars lurking in the Gauntlet.', corpus: false },
  dame_aylin: { name: 'Dame Aylin', aliases: ['Aylin', 'Nightsong'], emoji: '🪽', color: '#d8d0a8', role: 'Nightsong, Daughter of Selûne', act: 'Act II', location: 'Shadowfell', bio: 'An aasimar paladin imprisoned for a century as the source of Ketheric Thorm\'s immortality.', corpus: false },
  ketheric: { name: 'Ketheric Thorm', aliases: ['Ketheric Thorm', 'Ketheric'], emoji: '⚰️', color: '#8a7a9a', role: 'Chosen of Myrkul', act: 'Act II', location: 'Moonrise Towers', bio: 'The immortal general of Moonrise Towers, first of the Chosen Three and servant of Myrkul.', corpus: false },
  gerringothe: { name: 'Gerringothe Thorm', emoji: '🪙', color: '#cfb050', role: 'Tollhouse Thorm', act: 'Act II', location: 'Reithwin Tollhouse', bio: 'Ketheric\'s gold-obsessed daughter, fused with the tollhouse\'s cursed treasure.', corpus: false },
  thisobald: { name: 'Thisobald Thorm', emoji: '🍺', color: '#c89a5a', role: 'Brewery Thorm', act: 'Act II', location: 'The Waning Moon', bio: 'Ketheric\'s grotesque brewer son, bloated with cursed ale.', corpus: false },
  malus: { name: 'Malus Thorm', emoji: '🩺', color: '#b85a5a', role: 'House of Healing Thorm', act: 'Act II', location: 'House of Healing', bio: 'Ketheric\'s twisted surgeon son, who teaches his students through butchery.', corpus: false },
  zrell: { name: "Z'rell", aliases: ["Z'rell"], emoji: '🔮', color: '#b08ad0', role: 'True Soul Disciple', act: 'Act II', location: 'Moonrise Towers', bio: 'A half-orc warlock of the Absolute who sees the party as rivals for Ketheric\'s favour.', corpus: false },
  jaheira: { name: 'Jaheira', emoji: '🌿', color: '#9ac48a', role: 'High Harper', act: 'Act II', location: 'Last Light Inn', bio: 'A legendary Harper defending the last light in the Shadow-Cursed Lands.', corpus: false },
  gortash: { name: 'Enver Gortash', aliases: ['Gortash', 'Enver Gortash'], emoji: '⚙️', color: '#c8a050', role: 'Chosen of Bane', act: 'Act III', location: 'Wyrm\'s Rock', bio: 'The architect of the Absolute\'s plot in Baldur\'s Gate and inventor of the Steel Watch.', corpus: false },
  orin: { name: 'Orin the Red', emoji: '🔪', color: '#d05a5a', role: 'Chosen of Bhaal', act: 'Act III', location: 'Bhaal Temple', bio: 'A shapeshifting Bhaalspawn who murders in the name of the Lord of Murder.', corpus: false },
  ninefingers: { name: 'Nine-Fingers Keene', emoji: '🗝️', color: '#a0a0c0', role: 'Guildmaster', act: 'Act III', location: 'The Guildhall', bio: 'The pragmatic master of the Guild, who trades favours for the safety of the Lower City.', corpus: false },
  cazador: { name: 'Cazador Szarr', aliases: ['Cazador', 'Cazador Szarr'], emoji: '🧛', color: '#b07a9a', role: 'Vampire Lord', act: 'Act III', location: 'Szarr Palace', bio: 'A vampire lord who tortured Astarion for two centuries and plans a ritual to ascend.', corpus: true },
  viconia: { name: 'Viconia DeVir', aliases: ['Viconia', 'Mother Superior'], emoji: '🌑', color: '#8a7ab0', role: 'Mother Superior of Shar', act: 'Act III', location: 'House of Grief', bio: 'The Mother Superior of the House of Grief and a legendary drow cleric of Shar.', corpus: false },
  lorroakan: { name: 'Lorroakan', emoji: '🔭', color: '#8aa0d0', role: 'Ramazith\'s Tower Wizard', act: 'Act III', location: 'Sorcerous Sundries', bio: 'A vain wizard who seeks to bind the Nightsong for his own immortality.', corpus: false },
  araj: { name: 'Araj Oblodra', emoji: '🧪', color: '#b07ab0', role: 'Drow Blood Merchant', act: 'Act III', location: 'Lower City', bio: 'A drow alchemist obsessed with the blood of vampires and the Absolute.', corpus: false },
  helsik: { name: 'Helsik', emoji: '🔮', color: '#c090d0', role: 'Diabolist', act: 'Act III', location: 'Lower City', bio: 'A diabolist who can open a portal into the House of Hope — for a price.', corpus: false },
  hope: { name: 'Hope', emoji: '🕊️', color: '#e8d8a0', role: 'Imprisoned Sister', act: 'Act III', location: 'House of Hope', bio: 'Raphael\'s imprisoned sister, whose spirit holds the key to his undoing.', corpus: false },
  raphael_house: { name: 'Raphael', emoji: '😈', color: '#c05a4a', role: 'Master of the House of Hope', act: 'Act III', location: 'House of Hope', bio: 'In his own home, the cambion is far more dangerous — and the Orphic Hammer hangs within reach.', corpus: false },
  ansur: { name: 'Ansur', emoji: '🐉', color: '#5a9ad8', role: 'The Waiting Storm', act: 'Act III', location: "Wyrmway",  bio: 'A legendary bronze dragon and the former ally of Emperor Balduran, sleeping beneath Wyrm\'s Rock.', corpus: false },
  florrick: { name: 'Counsellor Florrick', aliases: ['Florrick', 'Counsellor Florrick'], emoji: '📜', color: '#d0b080', role: 'Flaming Fist Counsellor', act: 'Act I', location: 'Waukeen\'s Rest', bio: 'A senior Flaming Fist counsellor rescued from the burning inferno at Waukeen\'s Rest.', corpus: false },
  ravengard: { name: 'Duke Ulder Ravengard', aliases: ['Ulder Ravengard', 'Duke Ravengard', 'Ravengard'], emoji: '🦅', color: '#c0a060', role: 'Grand Duke of Baldur\'s Gate', act: 'Act III', location: 'Iron Throne', bio: 'Wyll\'s father and the Grand Duke of Baldur\'s Gate, held prisoner by the Absolute.', corpus: false },
  wulbren: { name: 'Wulbren Bongle', aliases: ['Wulbren', 'Wulbren Bongle'], emoji: '🔧', color: '#c8a060', role: 'Deep Gnome Resistance Leader', act: 'Act II', location: 'Moonrise Towers', bio: 'The fiery leader of the deep gnome resistance against the Absolute.', corpus: false },
  barcus: { name: 'Barcus Wroot', aliases: ['Barcus', 'Barcus Wroot'], emoji: '⚙️', color: '#c8b070', role: 'Deep Gnome Tinkerer', act: 'Act I', location: 'Blighted Village', bio: 'A deep gnome inventor searching for his friend Wulbren.', corpus: false },
  minsc: { name: 'Minsc', emoji: '🐹', color: '#c46a3a', role: 'Rashemi Ranger', act: 'Act III', location: 'The Guildhall', bio: 'The legendary Rashemi ranger and his hamster Boo, freed from the Absolute\'s control.', corpus: false },
  emperor: { name: 'The Emperor', aliases: ['Emperor', 'Dream Visitor'], emoji: '🐙', color: '#9a7ad0', role: 'Mind Flayer Dream Visitor', act: 'All Acts', location: 'The Astral Prism', bio: 'A mind flayer who claims to be the party\'s protector, hiding in the Astral Prism with Prince Orpheus.', corpus: false },
  orpheus: { name: 'Prince Orpheus', aliases: ['Orpheus'], emoji: '🔓', color: '#d8c060', role: 'Githyanki Prince', act: 'Endgame', location: 'The Astral Prism', bio: 'The true heir of Gith, imprisoned by Vlaakith and the only mind able to challenge the Netherbrain.', corpus: false },
  netherbrain: { name: 'The Netherbrain', aliases: ['Netherbrain'], emoji: '🧠', color: '#c05ad0', role: 'The Absolute', act: 'Endgame', location: 'The Astral Prism', bio: 'The Elder Brain crowned with three Netherstones, the final threat to Baldur\'s Gate.', corpus: false },
  zariel: { name: 'Zariel', emoji: '🔥', color: '#d85a3a', role: 'Archdevil of Avernus', act: 'Tale', location: 'Avernus', bio: 'The archdevil who bound Karlach to the Blood War, and whose shadow hangs over the whole descent.', corpus: false },
  gandrel: { name: 'Gandrel', emoji: '🏹', color: '#b0a070', role: 'Gur Monster Hunter', act: 'Act I', location: 'Riverside Teahouse', bio: 'A Gur hunter tracking a vampire spawn — a trail that leads straight to Astarion.', corpus: true },
  barton: { name: 'Barton', emoji: '🗡️', color: '#9a8a7a', role: 'Crypt Bandit', act: 'Act I', location: 'Dank Crypt', bio: 'A mercenary looting the ancient crypt beneath the chapel. He got there first.', corpus: true },
  olak: { name: 'Sentinel Olak', emoji: '👺', color: '#8e9a4a', role: 'Goblin Sentry', act: 'Act I', location: 'Goblin Camp', bio: 'A goblin checkpoint guard who demands a very good reason before letting anyone into the camp.', corpus: true },
  flind: { name: 'Flind', emoji: '🐺', color: '#a07a4a', role: 'Gnoll Pack Leader', act: 'Act I', location: "Risen Road",  bio: 'A gnoll warlord wielding a flail of the Absolute that dominates her pack.', corpus: true },
  minthara_npc: { name: 'Nightwarden Minthara', aliases: ['Nightwarden Minthara', 'Minthara'], emoji: '🕷️', color: '#c05cff', role: 'True Soul Drow', act: 'Act I', location: 'Goblin Camp', bio: 'The drow commander ordered to lead the goblin horde against the Emerald Grove.', corpus: true },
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
  if (id === 'minthara_npc') continue; // Minthara already registered as a companion
  register(def, 'npc');
}

export const CHARACTER_CODEX = INFO_LIST;

// Names that appear in the corpus but differ from their sheet name.
const ALIASES = {
  'shadowheart origin': 'Shadowheart',
  'astarion origin': 'Astarion',
  'gale origin': 'Gale',
  'laezel origin': "Lae'zel",
  'lae\'zel': "Lae'zel",
  'laezel': "Lae'zel",
  'wyll origin': 'Wyll',
  'karlach origin': 'Karlach',
  'nightwarden minthara': 'Minthara',
  'true soul gut': 'Priestess Gut',
  'sovereign spaw': 'Sovereign Spaw',
  'sovereign glut': 'Sovereign Glut',
  'kith\'rak voss': "Kith'rak Voss",
  'dror ragzlin': 'Dror Ragzlin',
  'counsellor florrick': 'Counsellor Florrick',
  'mother superior': 'Viconia',
  'cazador szarr': 'Cazador',
  'enver gortash': 'Enver Gortash',
  'orin the red': 'Orin the Red',
  'dame aylin': 'Dame Aylin',
  'nightsong': 'Dame Aylin',
  'ketheric thorm': 'Ketheric Thorm',
  'wulbren bongle': 'Wulbren Bongle',
  'barcus wroot': 'Barcus Wroot',
  'duke ulder ravengard': 'Duke Ulder Ravengard',
  'duke ravengard': 'Duke Ulder Ravengard',
  'prince orpheus': 'Prince Orpheus',
  'the emperor': 'The Emperor',
  'the netherbrain': 'The Netherbrain',
  'dream visitor': 'The Emperor',
  'sovereign': 'Sovereign Spaw',
  'auntie ethel': 'Auntie Ethel',
  'ethel': 'Auntie Ethel',
  'hag': 'Auntie Ethel',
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
  { id: 'custom', name: 'Custom Hero (Tav)', emoji: '🛡️', color: '#f0d060', desc: 'Forge your own hero with the full 5e creation suite — any race, class, subclass and ability spread.' },
  ...ORIGIN_IDS.map(id => {
    const d = COMPANION_DEFS[id];
    return { id, name: d.name, emoji: d.emoji, color: d.color, desc: `${d.title}. ${d.bio}`, origin: true };
  }),
];
