#!/usr/bin/env node
// Builds src/data/story_dialogue.js from the parsed dialogue corpus.
// Keeps cleaned, deduplicated conversation blocks for story scenes plus an
// index of every speaking character in the corpus (the story mode codex).
// Display strings (titles, speaker labels, dialogue lines, samples) are mapped
// to original names via STORY_RENAME_MAP.json / tools/story_rename.mjs; dialog
// keys, banter ids and engine ids stay unchanged.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renameMap, renameText, renameSpeaker, renameTitle } from './story_rename.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const corpusRename = (renameMap.paths || []).find(p => !p.from.includes('/'));
const corpus = path.join(root, corpusRename ? corpusRename.to : 'Emberfall Dialogue Corpus');
const nestedDuplicate = (renameMap.paths || [])
  .map(p => p.to.split('/'))
  .find(parts => parts.length === 2 && parts[0] === parts[1]);
const duplicateDirName = nestedDuplicate ? nestedDuplicate[1] : path.basename(corpus);

const MECH = new Set(['Tav', 'Roll', 'Approval', 'SetFlags', 'Start', 'End']);
const CANON = {
  'Astarion Origin': 'Astarion', 'Gale Origin': 'Gale', 'Shadowheart Origin': 'Shadowheart',
  'Laezel Origin': "Lae'zel", 'Wyll Origin': 'Wyll', 'Karlach Origin': 'Karlach',
  'Nightwarden Minthara': 'Minthara', 'True Soul Gut': 'Priestess Gut',
  'Alfira ': 'Alfira', 'Rolan ': 'Rolan', 'Cal ': 'Cal', 'Johl ': 'Johl',
  'Unknown Character 1': 'Owlbear Cub',
};
function canon(name, rel = '') {
  const s = name.trim();
  if (s === 'Unknown Character 1') {
    if (/OwlbearCub/i.test(rel)) return 'Owlbear Cub';
    if (/Jergal|Withers/i.test(rel)) return 'Withers';
    return 'Stranger';
  }
  return CANON[s] || s;
}

function stripFlags(text) {
  let out = '';
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '[') { depth++; continue; }
    if (ch === ']') { if (depth > 0) depth--; continue; }
    if (depth === 0) out += ch;
  }
  return out.replace(/\s+/g, ' ').trim();
}
function cleanText(t) {
  return stripFlags(t)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<i>/gi, '').replace(/<\/i>/gi, '')
    .replace(/<b>/gi, '').replace(/<\/b>/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseFile(rel) {
  const full = path.join(corpus, rel);
  if (!fs.existsSync(full)) return null;
  const raw = fs.readFileSync(full, 'utf8').replace(/\r/g, '');
  // Blocks are separated by lines of dashes.
  const rawBlocks = raw.split(/^-{5,}\s*$/m);
  const blocks = [];
  const singles = [];
  const seenBlock = new Set();
  const seenSingle = new Set();
  for (const rb of rawBlocks) {
    const lines = [];
    for (const rawLine of rb.split('\n')) {
      const ln = rawLine.trim();
      if (!ln) continue;
      if (/^(Start|End)\b/.test(ln)) continue;
      if (/^(SetFlags|Approval):/.test(ln)) continue;
      // Roll + immediate Tav line
      let m = ln.match(/^Roll:\s*(.+?)\s*Tav:\s*(.+)$/);
      if (m) {
        const text = cleanText(m[2]);
        if (text) lines.push({ s: 'player', t: text, roll: stripFlags(m[1]) });
        continue;
      }
      if (/^Roll:/.test(ln)) continue;
      m = ln.match(/^([^:]{1,40}):\s*(.*)$/);
      if (m && !m[1].includes('*') && !m[1].includes('<')) {
        const speaker = canon(m[1], rel);
        if (MECH.has(speaker) && speaker !== 'Tav') continue;
        const text = cleanText(m[2]);
        if (!text) continue;
        if (speaker === 'Tav') lines.push({ s: 'player', t: text });
        else lines.push({ s: speaker, t: text });
        continue;
      }
      // Narration (*...*)
      const text = cleanText(ln);
      if (text && text.length > 1 && !/^\[/.test(text) && text !== '*') lines.push({ s: null, t: text.replace(/^\*|\*$/g, '').trim() });
    }
    // dedupe consecutive duplicates
    const uniq = [];
    for (const l of lines) {
      const prev = uniq[uniq.length - 1];
      if (prev && prev.s === l.s && prev.t === l.t) continue;
      uniq.push(l);
    }
    if (uniq.length === 1) {
      const k = uniq[0].s + '|' + uniq[0].t;
      if (!seenSingle.has(k)) { seenSingle.add(k); singles.push(uniq[0]); }
      continue;
    }
    if (uniq.length < 2) continue;
    if (uniq.length > 36) uniq.length = 36;
    const key = uniq.map(l => l.s + '|' + l.t).join('\n');
    if (seenBlock.has(key)) continue;
    seenBlock.add(key);
    blocks.push(uniq);
    if (blocks.length >= 4) break;
  }
  if (!blocks.length && singles.length) blocks.push(singles.slice(0, 12));
  return blocks;
}

// Curated scenes: alias -> file relative to the corpus folder.
const CURATED = {
  // Prologue / crash
  prologue_wake: 'Act1/Crash/CRA_Escape_PAD_WakeUp.txt',
  prologue_mindflayer: 'Act1/Crash/CRA_MindFlayerControl_Intro.txt',
  prologue_mindmeld: 'Act1/Crash/CRA_MindFlayerControl_MindMeld.txt',
  prologue_mindflayer2: 'Act1/Crash/CRA_Escape_Mindflayer.txt',
  laezel_wake: 'Act1/Crash/CRA_LaezelWakingUp.txt',
  shadowheart_pod: 'Act1/Crash/CRA_ShadowheartRecruitment_AD.txt',
  laezel_cage: 'Act1/Chapel/CHA_LaezelRecruitment_PickASide.txt',
  // Recruitment
  rec_shadowheart: 'Companions/ShadowHeart_Recruitment_Beach.txt',
  rec_astarion: 'Companions/Astarion_Recruitment.txt',
  rec_gale: 'Companions/Gale_Recruitment.txt',
  rec_laezel: 'Companions/Laezel_Recruitment.txt',
  rec_wyll: 'Companions/Wyll_Recruitment.txt',
  rec_karlach: 'Act1/Plains/PLA_KarlachRecruitment_Karlach.txt',
  rec_karlach_healed: 'Act1/Plains/PLA_KarlachRecruitment_AD_KarlachHealed.txt',
  // Camp / companions
  camp_intro: 'Camp/CAMP_Introduction.txt',
  camp_halsin_return: 'Camp/Campfire_Moments/CAMP_HalsinsReturn_CFM.txt',
  camp_astarion_mirror: 'Camp/Campfire_Moments/CAMP_Astarion_CRD_Mirror.txt',
  camp_astarion_scars: 'Camp/Campfire_Moments/CAMP_Astarion_CRD_ScarReading.txt',
  camp_astarion_hunger: 'Camp/Campfire_Moments/CAMP_AstarionHunger_SCO_Companion.txt',
  camp_gale_weave: 'Camp/Campfire_Moments/CAMP_Gale_CRD_SpellTeaching.txt',
  camp_gale_loss: 'Camp/Campfire_Moments/CAMP_Gale_CRD_Loss.txt',
  camp_halsin: 'Camp/CAMP_Halsin.txt',
  camp_volo: 'Camp/CAMP_VoloOperation.txt',
  camp_owlbear: 'Camp/CAMP_OwlbearCub.txt',
  camp_withers: 'Camp/CAMP_Jergal.txt',
  camp_night1_shadowheart: 'Camp/Camp_Relationship_Dialogs/CAMP_Night1_CRD_Shadowheart.txt',
  camp_night1_astarion: 'Camp/Camp_Relationship_Dialogs/CAMP_Night1_CRD_Astarion.txt',
  camp_night1_gale: 'Camp/Camp_Relationship_Dialogs/CAMP_Night1_CRD_Gale.txt',
  camp_night1_laezel: 'Camp/Camp_Relationship_Dialogs/CAMP_Night1_CRD_Laezel.txt',
  camp_night1_wyll: 'Camp/Camp_Relationship_Dialogs/CAMP_Monitor_CRD_Wyll.txt',
  camp_raphael: 'Camp/Campfire_Moments/CAMP_MonitorIntro_CFM.txt',
  camp_raphael_dinner: 'Camp/Camp_Relationship_Dialogs/CAMP_Monitor_CRD_Shadowheart.txt',
  camp_dream_astarion: 'Camp/Campfire_Moments/CAMP_AstarionHunger_SCO_Avatar_Dream.txt',
  camp_shadowheart_box: 'Camp/Campfire_Moments/CAMP_Shadowheart_IVB_CFM_Box.txt',
  camp_mizora_wyll: 'Camp/Camp_Relationship_Dialogs/CAMP_TalkingToMizora_CRD_Wyll.txt',
  // Chapel / crypt
  withers_sarcophagus: 'Act1/Chapel/CHA_Crypt_Jergal.txt',
  crypt_jergal_wander: 'Act1/Chapel/CHA_Crypt_JergalWandering.txt',
  crypt_sanctum: 'Act1/Chapel/CHA_Crypt_VB_Sanctum_1.txt',
  crypt_bandits: 'Act1/Chapel/CHA_Crypt_AD_BanditSanctumSpotting.txt',
  // Grove
  zevlor: 'Act1/DEN/DEN_TieflingLeader.txt',
  zevlor_intro: 'Act1/DEN/DEN_TieflingLeader_DenIntro.txt',
  kagha: 'Act1/DEN/DEN_ShadowDruid_Leader.txt',
  kagha_court: 'Act1/DEN/DEN_ShadowDruid_SnakesCourt.txt',
  kagha_saved: 'Act1/DEN/DEN_ShadowDruid_LeaderSaved.txt',
  nettie: 'Act1/DEN/DEN_Apprentice.txt',
  nettie_cyanide: 'Act1/DEN/DEN_Apprentice_Cyanide.txt',
  dammon: 'Act1/DEN/DEN_Weaponsmith.txt',
  ethel_grove: 'Act1/DEN/DEN_HagTrader.txt',
  ethel_greeting: 'Act1/DEN/DEN_HagTrader_AD_GreetingPlayer.txt',
  wyll_training: 'Act1/DEN/DEN_WyllRecruitment_AD_Training.txt',
  wyll_training_responses: 'Act1/DEN/DEN_WyllRecruitment_AD_Trainee1Responses.txt',
  sazza_cage: 'Act1/DEN/DEN_CapturedGoblin_Caged.txt',
  sazza: 'Act1/DEN/DEN_CapturedGoblin.txt',
  rol___alfira: 'Act1/DEN/DEN_AttackOnDen_Bard.txt',
  raphael_grove: 'Act1/DEN/DEN_General_PAD_ShadowheartBook.txt',
  // Forest / owlbear
  owlbear: 'Act1/Forest/FOR_OwlBear.txt',
  owlbear_cub: 'Act1/Forest/FOR_OwlBear_LastCub.txt',
  // Swamp / hag
  ethel_swamp: 'Act1/Swamp/HAG_HagAmbush_Confrontation.txt',
  ethel_lair: 'Act1/HagLair/HAG_Hag_Lair.txt',
  ethel_begs: 'Act1/HagLair/HAG_HagLair_HagBegsForMercy.txt',
  mayrina_cage: 'Act1/HagLair/HAG_HagLair_VB_MayrinaInCage.txt',
  // Goblin camp
  goblin_gate: 'Act1/Goblin/GOB_Checkpoint_Guard001.txt',
  volo_cage: 'Act1/Goblin/GOB_VoloBallad_Volo_InCage.txt',
  volo_cage2: 'Act1/Goblin/ADs/GOB_VoloBallad_AD_Cage.txt',
  halsin_pens: 'Act1/Goblin/GOB_WolfPens_HalsinsBear_AfterCombat.txt',
  halsin_pens_in: 'Act1/Goblin/GOB_WolfPens_HalsinsBear_AfterCombat_InCage.txt',
  gut: 'Act1/Goblin/GOB_GoblinPriest_Chapel.txt',
  gut_cellar: 'Act1/Goblin/GOB_GoblinPriest_Cellar.txt',
  ragzlin: 'Act1/Goblin/GOB_GoblinKing_Scrying.txt',
  minthara: 'Act1/Goblin/GOB_DrowCommander.txt',
  minthara_threeway: 'Act1/Goblin/GOB_DrowAndCaptured_ThreeWayDialog.txt',
  // Plains
  gith_patrol: 'Act1/Plains/PLA_GithChokepoint_Confrontation.txt',
  gith_voss: 'Act1/Plains/PLA_GithChokepoint_ConfrontationLaezel.txt',
  gnoll_flind: 'Act1/Plains/PLA_ConflictedFlind_Flind.txt',
  zhentarim: 'Act1/Plains/PLA_EscapingZhentarim.txt',
  // Underdark
  spaw: 'Act1/Underdark/UND_MyconidSovereign.txt',
  glut: 'Act1/Underdark/UND_MyconidCircle_BroodingSovereign.txt',
  omeluum: 'Act1/Underdark/UND_MyconidCircle_SocietyOfBrilliance_MindFlayer.txt',
  sussur_tree: 'Act1/Underdark/UND_SussurTree_IVB_Aura_Sorcerer.txt',
  nere: 'Act1/Underdark/UND_TheDrowNere_Mutiny.txt',
  nere_follow: 'Act1/Underdark/UND_TheDrowNere_FollowUp.txt',
  bernard: 'Act1/Underdark/UND_ArcaneTower_Automaton.txt',
  boooal: 'Act1/Underdark/UND_KuoToaGod_SpeakWithBOOOAL.txt',
  forge: 'Act1/Underdark/ADs/UND_AdamantineForge_PAD_AdamantineForge.txt',
  // Wyll / Mizora / companion extras
  mizora_wyll: 'Companions/Wyll_Cambion.txt',
  wyll_found_eyeball: 'Companions/Wyll_AD_FoundEyeball.txt',
  gur_hunter: 'Act1/Swamp/HAG_GurHunter.txt',
  astarion_zhent: 'Companions/Astarion_Warning1.txt',
  shadowheart_box: 'Companions/Shadowheart_Recruitment_Camp.txt',
  astarion_inparty: 'Companions/Astarion_InParty.txt',
  gale_inparty: 'Companions/Gale_InParty.txt',
  laezel_inparty: 'Companions/Laezel_InParty.txt',
  wyll_inparty: 'Companions/Wyll_InParty.txt',
  // Tutorial/intro flavour
  tutorial_wake: 'Tutorial/TUT_WakingUp.txt',
};

// Locate actual tutorial filenames if present
const tutorialDir = path.join(corpus, 'Tutorial');
if (fs.existsSync(tutorialDir)) {
  const tut = fs.readdirSync(tutorialDir).filter(f => /Wak|Transform|Pod|Morgue|Ceremorph/i.test(f));
  if (tut.length) CURATED.tutorial_wake = 'Tutorial/' + tut[0];
}

function mapLine(line) {
  const s = line.s === null || line.s === 'player' ? line.s : renameSpeaker(line.s);
  return { ...line, s, t: renameText(line.t) };
}
function mapBlocks(blocks) {
  return blocks.map(block => block.map(mapLine));
}

const DIALOGUES = {};
const missing = [];
for (const [alias, rel] of Object.entries(CURATED)) {
  const blocks = parseFile(rel);
  if (!blocks || !blocks.length) { missing.push(alias + ' -> ' + rel); continue; }
  DIALOGUES[alias] = { title: renameTitle(alias.replace(/_/g, ' ')), blocks: mapBlocks(blocks) };
}

// ---- party banter ----
const banterDir = path.join(corpus, 'Companions', 'Party_Banter');
const BANTER = [];
if (fs.existsSync(banterDir)) {
  for (const f of fs.readdirSync(banterDir).filter(f => f.endsWith('.txt')).sort()) {
    const blocks = parseFile('Companions/Party_Banter/' + f);
    if (blocks && blocks[0]) {
      const first = blocks[0].map(mapLine);
      const speakers = [...new Set(first.map(l => l.s).filter(Boolean))];
      BANTER.push({ id: f.replace(/\.txt$/, ''), speakers, lines: first });
    }
  }
}

// ---- speaker index across the entire corpus ----
const speakers = new Map();
const allFiles = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === duplicateDirName && dir === corpus) continue;
      walk(p);
    } else if (e.name.endsWith('.txt')) allFiles.push(p);
  }
})(corpus);

for (const full of allFiles) {
  const rel = path.relative(corpus, full).split(path.sep).join('/');
  const text = fs.readFileSync(full, 'utf8');
  const fileSpeakers = new Set();
  for (const raw of text.split(/\r?\n/)) {
    const m = raw.match(/^([^:<>\*]{1,40}):\s*(.*)$/);
    if (!m) continue;
    let sp = canon(m[1], rel);
    if (!sp || MECH.has(sp) || m[1].trim() === 'Tav') continue;
    const line = cleanText(m[2]);
    let rec = speakers.get(sp);
    if (!rec) { rec = { name: sp, lines: 0, files: 0, sample: '' }; speakers.set(sp, rec); }
    rec.lines++;
    if (!rec.sample && line.length >= 18 && line.length <= 110 && !line.includes('|')) rec.sample = line;
    if (!fileSpeakers.has(sp)) { fileSpeakers.add(sp); rec.files++; }
  }
}
const SPEAKERS = [...speakers.values()]
  .sort((a, b) => b.lines - a.lines)
  .map(rec => ({ ...rec, name: renameSpeaker(rec.name), sample: renameText(rec.sample) }));

const out = `// AUTO-GENERATED by tools/gen_story_dialogue.mjs — do not edit by hand.
// Cleaned dialogue blocks from the parsed dialogue corpus (Act 1, camp,
// companion and party-banter files) used by Story Mode, plus a codex of every
// speaking character found in the corpus, with names mapped to original ones.

export const STORY_DIALOGUES = ${JSON.stringify(DIALOGUES)};

export const STORY_BANTER = ${JSON.stringify(BANTER)};

export const STORY_SPEAKERS = ${JSON.stringify(SPEAKERS)};
`;
fs.writeFileSync(path.join(root, 'src', 'data', 'story_dialogue.js'), out);
console.log(`Wrote ${Object.keys(DIALOGUES).length} dialogue scenes, ${BANTER.length} banter snippets, ${SPEAKERS.length} speakers (${(out.length / 1024).toFixed(1)} KB).`);
if (missing.length) console.log('Missing files:\n  ' + missing.join('\n  '));
