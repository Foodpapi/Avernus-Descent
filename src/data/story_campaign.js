// Story Mode campaign: the full Baldur's Gate 3 walkthrough — Prologue,
// Act I (Wilderness, Underdark & Grymforge, Mountain Pass & Crèche Y'llek),
// Act II (Shadow-Cursed Lands), Act III (Baldur's Gate) and the Endgame.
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
  { id: 'prologue', numeral: 'Prologue', title: 'The Nautiloid', blurb: 'Escape the mind flayer ship before it crashes.' },
  { id: 'act1', numeral: 'Act I', title: 'The Wilderness', blurb: 'The Emerald Grove, the Absolute and the goblin camp.' },
  { id: 'act1_underdark', numeral: 'Act I', title: 'The Underdark & Grymforge', blurb: 'Descend beneath the world to the Adamantine Forge.' },
  { id: 'act1_creche', numeral: 'Act I', title: "Mountain Pass & Crèche Y'llek", blurb: 'The githyanki cure, the Inquisitor and the Blood of Lathander.' },
  { id: 'act2', numeral: 'Act II', title: 'The Shadow-Cursed Lands', blurb: 'Last Light Inn, Moonrise Towers and the Nightsong.' },
  { id: 'act3', numeral: 'Act III', title: "Baldur's Gate", blurb: "Rivington, Wyrm's Crossing, the Lower City and three Netherstones." },
  { id: 'endgame', numeral: 'Endgame', title: 'The Netherbrain', blurb: 'The Emperor or Orpheus. Destroy the brain — or claim it.' },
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
    lines.push(`The Netherbrain dies screaming, and the storm breaks over Baldur's Gate. ${who} stands atop the falling brain as the Absolute's army collapses into dust from the Gate to the Chionthar.`);
    if (f.orpheus_freed) lines.push('Prince Orpheus spreads his wings and pledges the githyanki to the fight against the Grand Design. Vlaakith\'s throne will not stand long.');
    else if (f.emperor_allied) lines.push('The Emperor withdraws into the Astral Prism with the husk of Orpheus, his bargain kept — and his secrets still his own.');
    if (f.player_illithid) lines.push(`${who} keeps a mind flayer\'s shape. The city fears and celebrates in equal measure; a hero\'s tale told from behind too many eyes.`);
    if (f.gale_crown) lines.push('Gale bears the Crown of Karsus into the Weave, and the gods take careful note of the wizard from Waterdeep.');
    else if (f.gale_crown_refused) lines.push('Gale returns to Waterdeep, a professor now, his orb quiet and his ambition at peace.');
  } else {
    lines.push(`${who} closes a hand around the Netherstones, and the Netherbrain stills beneath its new master. The Absolute has a sovereign — and Baldur's Gate kneels.`);
    if (f.orpheus_freed) lines.push('Orpheus howls in fury as the mind he helped free becomes a tyrant. The githyanki prince vanishes into the Astral, sworn to return with an army.');
    else if (f.emperor_allied) lines.push('The Emperor looks on with something almost like pride — and something almost like hunger.');
    if (f.player_illithid) lines.push(`${who} rules from the brain\'s crown, an illithid sovereign with the memories of a mortal still burning inside.`);
    lines.push('Those who stood beside the hero will carry the weight of this ending all their lives.');
  }

  // Shadowheart
  if (f.nightsong_spared) {
    if (f.shadowheart_parents_freed) companions.push({ name: 'Shadowheart', emoji: '🌙', text: 'Shadowheart leaves Shar behind for good. Her parents live out their years in a small cottage by the Chionthar, and Selûne\'s light finds her on her own terms.' });
    else if (f.shadowheart_parents_gone) companions.push({ name: 'Shadowheart', emoji: '🌙', text: 'Shadowheart walks free of Shar, carrying the memory of parents who chose to let her go. She visits the cliff where they passed each spring.' });
    else companions.push({ name: 'Shadowheart', emoji: '🌙', text: 'Shadowheart turns her back on Shar and finds a new path — one that no god gets to choose for her.' });
  } else {
    companions.push({ name: 'Shadowheart', emoji: '🌙', text: 'Shadowheart remains a Dark Justiciar of Shar. The House of Grief answers to her now, and she rarely speaks of the woman she could have been.' });
  }
  // Astarion
  if (f.cazador_slain) {
    if (f.astarion_ascended) companions.push({ name: 'Astarion', emoji: '🩸', text: 'Astarion ascends, a Vampire Ascendant freed from daylight\'s prison — and from most of the mercy he once pretended to have.' });
    else if (f.astarion_refused) companions.push({ name: 'Astarion', emoji: '🩸', text: 'Astarion frees the seven thousand spawn and walks into the shadow of the sun he can never touch again. He does it with his own voice, which is all he ever truly wanted.' });
    else companions.push({ name: 'Astarion', emoji: '🩸', text: 'Astarion leaves the Szarr palace behind, uncertain and free.' });
  }
  // Gale
  if (f.gale_crown) companions.push({ name: 'Gale', emoji: '✨', text: 'Gale seeks to claim the Crown of Karsus and remake the Weave. Ambition and Mystra\'s forgiveness make for a restless marriage.' });
  else companions.push({ name: 'Gale', emoji: '✨', text: 'Gale returns to Waterdeep to teach, the orb in his chest quiet, the Crown left to history.' });
  // Lae'zel
  if (f.orpheus_freed) companions.push({ name: "Lae'zel", emoji: '⚔️', text: "Lae'zel takes up Orpheus's banner and flies with the githyanki against Vlaakith. She finally has a cause worth more than survival." });
  else companions.push({ name: "Lae'zel", emoji: '⚔️', text: "Lae'zel walks away from the Emperor's bargain with her faith shaken — but her own mind, at last." });
  // Wyll
  if (f.ravengard_saved) companions.push({ name: 'Wyll', emoji: '🗡️', text: f.mizora_freed ? 'Wyll is named Grand Duke of Baldur\'s Gate, with his father at his side and Mizora\'s leash loosened.' : 'Wyll is named Grand Duke of Baldur\'s Gate, with his father at his side and Mizora\'s shadow over the family.' });
  else companions.push({ name: 'Wyll', emoji: '🗡️', text: 'Wyll buries his father and takes up the Blade of Frontiers again, hunting what remains of the Absolute.' });
  // Karlach
  if (f.karlach_engine_fixed && destroyed) companions.push({ name: 'Karlach', emoji: '🔥', text: 'With Gortash dead and her engine cooled, Karlach is finally free — and she intends to spend that freedom loudly, at Wyll\'s side in Avernus hunting the remaining devils.' });
  else if (f.karlach_engine_fixed) companions.push({ name: 'Karlach', emoji: '🔥', text: 'Karlach\'s engine is stable, but the Hells still call. She spends her days as a hero — and her nights looking for a way to make the engine eternal.' });
  else companions.push({ name: 'Karlach', emoji: '🔥', text: 'Karlach\'s engine burns hot and short. She spends what time she has raising a glass to freedom and a finger to Zariel.' });
  // Halsin
  if (f.thaniel_whole || f.shadow_curse_lifted) companions.push({ name: 'Halsin', emoji: '🐻', text: 'Halsin sees the Shadow Curse lifted and returns to rebuild Reithwin, the land\'s old spirit Thaniel at his side.' });
  else companions.push({ name: 'Halsin', emoji: '🐻', text: 'Halsin returns to the Emerald Grove, the shadow of Ketheric\'s curse never far from his thoughts.' });
  // Minthara
  if (f.minthara_recruited) companions.push({ name: 'Minthara', emoji: '🕷️', text: 'Minthara turns her blade on the Absolute — and, in the quiet after, begins to build something of her own in Menzoberranzan\'s politics.' });
  // Jaheira & Minsc
  companions.push({ name: 'Jaheira', emoji: '🌿', text: 'Jaheira rebuilds the Harpers from the ashes of the Absolute\'s war, complaining about her knees the entire time.' });
  if (f.minsc_freed) companions.push({ name: 'Minsc', emoji: '🐹', text: 'Minsc and Boo patrol the Lower City for evildoers. Boo is awarded a tiny medal; Minsc accepts one on his behalf.' });
  if (f.ansur_slain) companions.push({ name: 'The Emperor', emoji: '🐙', text: 'The Emperor\'s story is told at last: Balduran, the explorer who became a mind flayer and saved Baldur\'s Gate twice over. History will not know whether to cheer or shudder.' });

  return {
    title: destroyed ? 'THE NETHERBRAIN IS DESTROYED' : 'THE ABSOLUTE REIGNS',
    subtitle: destroyed ? 'Baldur\'s Gate is saved.' : 'Baldur\'s Gate kneels.',
    lines,
    companions,
  };
}
