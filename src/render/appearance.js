// ============================================================================
// APPEARANCE MODEL
//
// Thin game-facing layer over the MapleStory avatar compositor:
//   • mshair.js  → hairstyle catalog + sheet renderer
//   • avatar.js  → body assembly, eyes, outfits, skin recolouring
//
// Races still provide flavour (skin palettes and default looks), while every
// visual layer now comes from the supplied MapleStory sprite sheets.
// ============================================================================

import { MS_STYLES, drawMsHair, preloadMsHair } from './mshair.js';
import {
  BODY_PRESETS, EYE_STYLES, OUTFIT_GROUPS,
  drawAvatar, preloadAvatar, drawEyeThumb, drawOutfitThumb,
} from './avatar.js';

export { BODY_PRESETS, EYE_STYLES, OUTFIT_GROUPS, drawEyeThumb, drawOutfitThumb };

export const RACE_STYLE = {
  human: { name: 'Human', hairLabel: 'Hair' },
  elf: { name: 'Elf', hairLabel: 'Hair' },
  dwarf: { name: 'Dwarf', hairLabel: 'Hair' },
  halfling: { name: 'Halfling', hairLabel: 'Hair' },
  gnome: { name: 'Gnome', hairLabel: 'Hair' },
  half_orc: { name: 'Half-Orc', hairLabel: 'Hair' },
  tiefling: { name: 'Tiefling', hairLabel: 'Hair' },
  dragonborn: { name: 'Dragonborn', hairLabel: 'Crest' },
  halfelf: { name: 'Half-Elf', hairLabel: 'Hair' },
};

export function raceStyle(raceId) { return RACE_STYLE[raceId] || RACE_STYLE.human; }

export const SKIN_TONES = {
  human: ['#f6d7b8', '#ecc39c', '#dba578', '#c1855a', '#9a633f', '#6f4227'],
  elf: ['#f7e8da', '#eed8c6', '#dfc3ad', '#c9a88f', '#ae8a70'],
  dwarf: ['#f3cfae', '#e2b48b', '#c98f66', '#a86c47', '#7f4d31'],
  halfling: ['#f8dcc0', '#eec49c', '#dca879', '#bd8656', '#94613b'],
  gnome: ['#f2d8c2', '#e4bd9f', '#cfa07e', '#b08060', '#8d6549'],
  half_orc: ['#b7c48a', '#98ab6f', '#7e915c', '#6b7a50', '#a58f78'],
  tiefling: ['#e98a7a', '#d56464', '#b34a6b', '#8f3a5c', '#6d2c4a', '#cf7a52', '#a85a8a'],
  dragonborn: ['#d4765a', '#b95844', '#4aa583', '#4677b5', '#a8a15a', '#8669a8', '#6a8a5a'],
  halfelf: ['#f4ddc8', '#e8c6a8', '#d3a87e', '#b08358', '#8a6240'],
};

export const HAIR_COLORS = [
  { name: 'Black', base: '#1e1a1a' },
  { name: 'Dark Brown', base: '#3a2718' },
  { name: 'Brown', base: '#5c3c22' },
  { name: 'Chestnut', base: '#71422a' },
  { name: 'Auburn', base: '#8a3a22' },
  { name: 'Ginger', base: '#b4562a' },
  { name: 'Honey', base: '#b8863c' },
  { name: 'Blonde', base: '#d8b45a' },
  { name: 'Platinum', base: '#e8dcc0' },
  { name: 'Silver', base: '#b8b8c4' },
  { name: 'White', base: '#e8e8ee' },
  { name: 'Midnight Blue', base: '#22284a' },
  { name: 'Violet', base: '#5a3a6a' },
  { name: 'Rose', base: '#b06a7a' },
];

const RACE_IDS = Object.keys(RACE_STYLE);

// Hair catalog: the whole MapleStory sheet, per race (ids are race-scoped so
// a saved appearance always resolves back to the same style).
const HAIR_BY_RACE = {};
for (const race of RACE_IDS) {
  HAIR_BY_RACE[race] = MS_STYLES.map(m => ({
    id: `${race}_${m.id}`,
    race,
    sheet: m.index,
    name: m.name,
  }));
}
export function hairStylesFor(raceId) { return HAIR_BY_RACE[raceId] || HAIR_BY_RACE.human; }
export function hairStyleById(id, raceId) {
  const list = hairStylesFor(raceId);
  return list.find(s => s.id === id) || list[0];
}
export const HAIR_STYLES = MS_STYLES;

// ---------------------------------------------------------------------------
// Appearance objects
// ---------------------------------------------------------------------------
export function defaultAppearance(raceId) {
  const race = RACE_STYLE[raceId] ? raceId : 'human';
  return {
    body: 'average',
    skin: SKIN_TONES[race][0],
    eyes: 0,
    hairStyle: hairStylesFor(race)[0].id,
    hairColor: HAIR_COLORS[0].base,
    outfitTop: OUTFIT_GROUPS.tops[0].index,
    outfitBottom: OUTFIT_GROUPS.bottoms[0].index,
    outfitShoes: OUTFIT_GROUPS.shoes[0].index,
  };
}

export function randomAppearance(raceId, rng) {
  const race = RACE_STYLE[raceId] ? raceId : 'human';
  return {
    body: rng.pick(BODY_PRESETS).id,
    skin: rng.pick(SKIN_TONES[race]),
    eyes: rng.int(0, EYE_STYLES.length - 1),
    hairStyle: rng.pick(hairStylesFor(race)).id,
    hairColor: rng.pick(HAIR_COLORS).base,
    outfitTop: rng.pick(OUTFIT_GROUPS.tops).index,
    outfitBottom: rng.pick(OUTFIT_GROUPS.bottoms).index,
    outfitShoes: rng.pick(OUTFIT_GROUPS.shoes).index,
  };
}

export function appearanceSummary(app, raceId) {
  const st = raceStyle(raceId);
  const style = hairStyleById(app.hairStyle, raceId);
  const body = BODY_PRESETS.find(b => b.id === app.body);
  return [st.name, style && style.name, body && body.name].filter(Boolean).join(' · ');
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
export function drawPortrait(ctx, w, h, app, raceId, opts = {}) {
  const race = RACE_STYLE[raceId] ? raceId : 'human';
  const a = { ...defaultAppearance(race), ...app };
  const style = hairStyleById(a.hairStyle, race);
  drawAvatar(ctx, w, h, { ...a, hairIndex: style ? style.sheet : 0 }, race, opts);
}

// Small head + hair thumbnail for the style gallery.
export function drawHairThumb(ctx, size, app, raceId) {
  if (!ctx) return;
  const race = RACE_STYLE[raceId] ? raceId : 'human';
  const style = hairStyleById(app.hairStyle, race);
  ctx.clearRect(0, 0, size, size);
  const head = { cx: size / 2, top: size * 0.16, faceH: size * 0.46, halfW: size * 0.21, chin: size * 0.62 };
  ctx.fillStyle = app.skin;
  ctx.beginPath();
  ctx.ellipse(head.cx, head.top + head.faceH * 0.5, head.halfW, head.faceH * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  drawMsHair(ctx, style ? style.sheet : 0, head, app.hairColor);
}

// Warm the sheets as soon as the UI module loads (no-op in headless tests).
preloadMsHair();
preloadAvatar();

export { RACE_IDS };
