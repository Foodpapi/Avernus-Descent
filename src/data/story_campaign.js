// Story Mode campaign: the full Emberfall 3 walkthrough — Prologue,
// Act I (Wilderness, Underdark & Anvilforge, Mountain Pass & Aetherhold),
// Act II (Gloam-Cursed Lands), Act III (Emberfall) and the Endgame.
//
// Every scene is data the story engine walks:
//   id, act, chapter, title, location, theme, intro[], dialogue (alias into
//   STORY_DIALOGUES or inline [{ s, t }]), choices[], encounter{}, onEnter{},
//   branch[], next, ending.
// Effects: { text, flags[], recruit, gold, xp, next }.
// Themes map onto the existing LOCATION_MAP/ISO_THEMES combat biomes.

import { SCENES as PROLOGUE } from './story_prologue.js';
import { SCENES as ACT1_WILD } from './story_act1_wild.js';
import { SCENES as ACT1_GOBLINS } from './story_act1_goblins.js';
import { SCENES as ACT1_CRECHE } from './story_act1_creche.js';
import { SCENES as ACT2 } from './story_act2.js';
import { SCENES as ACT3A } from './story_act3a.js';
import { SCENES as ACT3B } from './story_act3b.js';
import { SCENES as ENDGAME } from './story_endgame.js';
import { STORY_DIALOGUES } from './story_dialogue.js';

export const STORY_START = 'prologue_1_wake';

export const STORY_ACTS = [
  { id: 'prologue', numeral: 'Prologue', title: 'The Voidcrawler', blurb: 'Escape the mind flayer ship before it crashes.' },
  { id: 'act1', numeral: 'Act I', title: 'The Wilderness', blurb: 'The Verdant Enclave, the Dominion and the goblin camp.' },
  { id: 'act1_underdark', numeral: 'Act I', title: 'The Underdark & Anvilforge', blurb: 'Descend beneath the world to the Adamantine Forge.' },
  { id: 'act1_creche', numeral: 'Act I', title: "Mountain Pass & Aetherhold", blurb: 'The aetherian cure, the Inquisitor and the Blood of Solareth.' },
  { id: 'act2', numeral: 'Act II', title: 'The Gloam-Cursed Lands', blurb: 'Last Ember Inn, Duskrise Spire and the Moonchord.' },
  { id: 'act3', numeral: 'Act III', title: "Emberfall", blurb: "Brackenford, Drake's Crossing, the Lower City and three Nullstones." },
  { id: 'endgame', numeral: 'Endgame', title: 'The Voidbrain', blurb: 'The Envoy or Aurel. Destroy the brain — or claim it.' },
];

export const STORY_SCENE_ORDER = [
  ...PROLOGUE, ...ACT1_WILD, ...ACT1_GOBLINS, ...ACT1_CRECHE,
  ...ACT2, ...ACT3A, ...ACT3B, ...ENDGAME,
].map(s => s.id);

export const STORY_SCENES = Object.fromEntries(
  [...PROLOGUE, ...ACT1_WILD, ...ACT1_GOBLINS, ...ACT1_CRECHE, ...ACT2, ...ACT3A, ...ACT3B, ...ENDGAME].map(s => [s.id, s])
);

export const STORY_ACT_MAP = Object.fromEntries(STORY_ACTS.map(a => [a.id, a]));
export const STORY_SCENE_COUNT = STORY_SCENE_ORDER.length;

export function getStoryScene(id) {
  return STORY_SCENES[id] || null;
}

export function getStoryAct(id) {
  return STORY_ACT_MAP[id] || STORY_ACTS[0];
}

// Resolve a scene's dialogue field (alias in STORY_DIALOGUES or inline lines)
// to an array of blocks: [[{ s, t }, ...], ...]. Content is always real lines.
export function getStoryDialogue(scene) {
  if (!scene || !scene.dialogue) return [];
  if (typeof scene.dialogue === 'string') {
    const d = STORY_DIALOGUES[scene.dialogue];
    if (d && d.blocks && d.blocks.length) return d.blocks;
    return [];
  }
  if (Array.isArray(scene.dialogue)) return [scene.dialogue.filter(l => l && l.t).map(l => ({ s: l.s || null, t: l.t }))];
  return [];
}

// Choice requirements: flag name, '!flag', or array of those (all required).
export function requirementMet(flags, req) {
  if (!req) return true;
  if (Array.isArray(req)) return req.every(r => requirementMet(flags, r));
  const s = String(req);
  if (s.startsWith('!')) return !flags || !flags[s.slice(1)];
  return !!(flags && flags[s]);
}

export function choicesForScene(scene, flags = {}) {
  if (!scene || !scene.choices) return [];
  return scene.choices.filter(ch => requirementMet(flags, ch.requires));
}

// ───────────────────────────── EPILOGUE ─────────────────────────────
// Built from the flags the campaign sets, so every major choice shows up in
// the ending and the companion fates.
export function getStoryEpilogue(flags = {}, heroName = 'The Hero', partyNames = []) {
  const f = flags;
  const destroyed = !!f.ending_destroy && !f.ending_control;
  const lines = [];
  const companions = [];
  const who = heroName || 'The Hero';

  if (destroyed) {
    lines.push(`The Voidbrain dies screaming, and the storm breaks over Emberfall. ${who} stands atop the falling brain as the Dominion's army collapses into dust from the Gate to the Cinderflow.`);
    if (f.orpheus_freed) lines.push('Prince Aurel spreads his wings and pledges the aetherian to the fight against the Grand Design. Saevith\'s throne will not stand long.');
    else if (f.emperor_allied) lines.push('The Envoy withdraws into the Astral Shard with the husk of Aurel, his bargain kept — and his secrets still his own.');
    if (f.player_illithid) lines.push(`${who} keeps a mind flayer\'s shape. The city fears and celebrates in equal measure; a hero\'s tale told from behind too many eyes.`);
    if (f.gale_crown) lines.push('Mordain bears the Crown of Kaelor into the Loom, and the gods take careful note of the wizard from Tidehold.');
    else if (f.gale_crown_refused) lines.push('Mordain returns to Tidehold, a professor now, his orb quiet and his ambition at peace.');
  } else {
    lines.push(`${who} closes a hand around the Nullstones, and the Voidbrain stills beneath its new master. The Dominion has a sovereign — and Emberfall kneels.`);
    if (f.orpheus_freed) lines.push('Aurel howls in fury as the mind he helped free becomes a tyrant. The aetherian prince vanishes into the Astral, sworn to return with an army.');
    else if (f.emperor_allied) lines.push('The Envoy looks on with something almost like pride — and something almost like hunger.');
    if (f.player_illithid) lines.push(`${who} rules from the brain\'s crown, an illithid sovereign with the memories of a mortal still burning inside.`);
    lines.push('Those who stood beside the hero will carry the weight of this ending all their lives.');
  }

  // Nyxara
  if (f.nightsong_spared) {
    if (f.shadowheart_parents_freed) companions.push({ name: 'Nyxara', emoji: '🌙', text: 'Nyxara leaves Nyxa behind for good. Her parents live out their years in a small cottage by the Cinderflow, and Lunara\'s light finds her on her own terms.' });
    else if (f.shadowheart_parents_gone) companions.push({ name: 'Nyxara', emoji: '🌙', text: 'Nyxara walks free of Nyxa, carrying the memory of parents who chose to let her go. She visits the cliff where they passed each spring.' });
    else companions.push({ name: 'Nyxara', emoji: '🌙', text: 'Nyxara turns her back on Nyxa and finds a new path — one that no god gets to choose for her.' });
  } else {
    companions.push({ name: 'Nyxara', emoji: '🌙', text: 'Nyxara remains a Gloomblade of Nyxa. The House of Sorrow answers to her now, and she rarely speaks of the woman she could have been.' });
  }
  // Vaelis
  if (f.cazador_slain) {
    if (f.astarion_ascended) companions.push({ name: 'Vaelis', emoji: '🩸', text: 'Vaelis ascends, a Vampire Ascendant freed from daylight\'s prison — and from most of the mercy he once pretended to have.' });
    else if (f.astarion_refused) companions.push({ name: 'Vaelis', emoji: '🩸', text: 'Vaelis frees the seven thousand spawn and walks into the shadow of the sun he can never touch again. He does it with his own voice, which is all he ever truly wanted.' });
    else companions.push({ name: 'Vaelis', emoji: '🩸', text: 'Vaelis leaves the Vayne palace behind, uncertain and free.' });
  }
  // Mordain
  if (f.gale_crown) companions.push({ name: 'Mordain', emoji: '✨', text: 'Mordain seeks to claim the Crown of Kaelor and remake the Loom. Ambition and Veyra\'s forgiveness make for a restless marriage.' });
  else companions.push({ name: 'Mordain', emoji: '✨', text: 'Mordain returns to Tidehold to teach, the orb in his chest quiet, the Crown left to history.' });
  // Kae'zra
  if (f.orpheus_freed) companions.push({ name: "Kae'zra", emoji: '⚔️', text: "Kae'zra takes up Aurel's banner and flies with the aetherian against Saevith. She finally has a cause worth more than survival." });
  else companions.push({ name: "Kae'zra", emoji: '⚔️', text: "Kae'zra walks away from the Envoy's bargain with her faith shaken — but her own mind, at last." });
  // Talen
  if (f.ravengard_saved) companions.push({ name: 'Talen', emoji: '🗡️', text: f.mizora_freed ? 'Talen is named Grand Duke of Ember\'s Gate, with his father at his side and Vexia\'s leash loosened.' : 'Talen is named Grand Duke of Ember\'s Gate, with his father at his side and Vexia\'s shadow over the family.' });
  else companions.push({ name: 'Talen', emoji: '🗡️', text: 'Talen buries his father and takes up the Blade of Marches again, hunting what remains of the Dominion.' });
  // Korra
  if (f.karlach_engine_fixed && destroyed) companions.push({ name: 'Korra', emoji: '🔥', text: 'With Varen dead and her engine cooled, Korra is finally free — and she intends to spend that freedom loudly, at Talen\'s side in Avernus hunting the remaining devils.' });
  else if (f.karlach_engine_fixed) companions.push({ name: 'Korra', emoji: '🔥', text: 'Korra\'s engine is stable, but the Hells still call. She spends her days as a hero — and her nights looking for a way to make the engine eternal.' });
  else companions.push({ name: 'Korra', emoji: '🔥', text: 'Korra\'s engine burns hot and short. She spends what time she has raising a glass to freedom and a finger to Zariel.' });
  // Faelan
  if (f.thaniel_whole || f.shadow_curse_lifted) companions.push({ name: 'Faelan', emoji: '🐻', text: 'Faelan sees the Gloam Curse lifted and returns to rebuild Morrowmere, the land\'s old spirit Thanel at his side.' });
  else companions.push({ name: 'Faelan', emoji: '🐻', text: 'Faelan returns to the Verdant Enclave, the shadow of Maldrec\'s curse never far from his thoughts.' });
  // Vindra
  if (f.minthara_recruited) companions.push({ name: 'Vindra', emoji: '🕷️', text: "Vindra turns her blade on the Dominion — and, in the quiet after, begins to build something of her own in Vharn'drys's politics." });
  // Tessaly & Torgar
  companions.push({ name: 'Tessaly', emoji: '🌿', text: 'Tessaly rebuilds the Greycloaks from the ashes of the Dominion\'s war, complaining about her knees the entire time.' });
  if (f.minsc_freed) companions.push({ name: 'Torgar', emoji: '🐹', text: 'Torgar and Nib patrol the Lower City for evildoers. Nib is awarded a tiny medal; Torgar accepts one on his behalf.' });
  if (f.ansur_slain) companions.push({ name: 'The Envoy', emoji: '🐙', text: 'The Envoy\'s story is told at last: Emberon, the explorer who became a mind flayer and saved Ember\'s Gate twice over. History will not know whether to cheer or shudder.' });

  return {
    title: destroyed ? 'THE VOIDBRAIN IS DESTROYED' : 'THE DOMINION REIGNS',
    subtitle: destroyed ? 'Ember\'s Gate is saved.' : 'Ember\'s Gate kneels.',
    lines,
    companions,
  };
}
