// ============================================================================
// WORN OUTFITS
//
// src/data/msoutfits.png holds inventory icons: loose, tilted item pictures.
// What a character wears is a different sprite, cut to the body. This module
// tailors that worn sprite from each icon:
//   • tops     front panel hugging the torso + one sleeve wrapped on each arm
//   • bottoms  hips + two trouser legs, or a skirt, on the body's own legs
//   • shoes    flat side-profile footwear in the icon's colours and details
// Panels are warped from the icon's art; the pattern tables below say where on
// the icon each panel is. Every design has a male and/or a female cut.
//
// Coordinates: icon side = pixels in the 78x78 cell; body side = native
// MapleStory pixels relative to the head sprite (same space as avatar.js).
// ============================================================================

const RES = 8; // worn-sprite pixels per native pixel
const AREA = { x: -3, y: 30, w: 46, h: 37 };
const INK = '#0b0909';
const LINE = 0.85; // outline width, matching the body's

// ---------------------------------------------------------------------------
// Catalog: icon cells grouped into designs. `m` / `f` are the male and female
// icons of one design; `u` is a single unisex icon that gets both cuts; `f`
// alone is a women's design with only a female cut.
// ---------------------------------------------------------------------------
const pairs = (from, to) => {
  const out = [];
  for (let i = from; i <= to; i += 2) out.push({ m: i, f: i + 1 });
  return out;
};
const singles = (...list) => list.map(i => ({ m: i, f: i }));
const women = i => ({ f: i });

const DESIGNS = {
  tops: [...singles(0, 1, 2, 3), women(4), ...pairs(5, 8), ...singles(9), women(10), ...pairs(11, 38), ...pairs(124, 131)],
  bottoms: [...singles(39, 40, 41, 42), women(43), ...pairs(44, 47), ...singles(48), women(49), ...pairs(50, 53),
    ...singles(54), women(55), ...pairs(56, 57), ...singles(58), women(59), ...pairs(60, 77)],
  shoes: [...singles(78, 79, 80, 81, 82, 83, 84, 85, 86), women(87), ...pairs(88, 123)],
};
const NAMES = { tops: 'Top', bottoms: 'Bottom', shoes: 'Shoes' };
export const isRobe = index => index >= 124 && index <= 131;

export const OUTFIT_GROUPS = Object.fromEntries(Object.entries(DESIGNS).map(([group, list]) => [group, list.map((d, i) => {
  const index = d.m === undefined ? d.f : d.m;
  return {
    id: `${NAMES[group].toLowerCase()}_${index}`,
    index, // saved on the hero; stable per design
    male: d.m,
    female: d.f,
    name: isRobe(index) ? `Robe ${(index - 122) / 2}` : `${NAMES[group]} ${i + 1}`,
  };
})]));

export const FITS = [{ id: 'male', name: 'Male' }, { id: 'female', name: 'Female' }];

// Resolve a saved cell (either icon of a pair) to the icon and cut to wear.
export function outfitFor(group, index, fit) {
  const design = OUTFIT_GROUPS[group].find(d => d.male === index || d.female === index);
  if (!design) return null;
  // Heroes saved before fits existed keep the icon they picked.
  if (!fit) fit = design.male === index ? 'male' : 'female';
  const cut = design[fit] === undefined ? (design.male === undefined ? 'female' : 'male') : fit;
  return { design, icon: design[cut], cut };
}

// ---------------------------------------------------------------------------
// Tops. rows: [iconY, iconLeft, iconRight] of the front panel, top to bottom.
// near / far: sleeve corners [outer shoulder, armpit, inner cuff, outer cuff].
// len: how much of the arm the sleeve covers. over: loose pieces (fur, bows)
// cut from the icon by polygon and laid on top at [x, y, w, h].
// ---------------------------------------------------------------------------
const SHORT = 0.46, MID = 0.7, LONG = 0.92;
const TOPS = {
  0: { rows: [[17, 26, 48], [62, 18, 58]], near: [50, 16, 44, 25, 54, 39, 66, 34], far: [26, 14, 29, 22, 19, 38, 12, 31], len: SHORT },
  1: { rows: [[17, 25, 52], [62, 16, 58]], near: [56, 21, 50, 28, 52, 40, 65, 34], far: [22, 18, 25, 26, 19, 36, 12, 30], len: SHORT },
  2: { rows: [[17, 26, 48], [54, 22, 50]], near: [54, 16, 50, 24, 53, 49, 65, 47], far: [24, 16, 24, 26, 20, 45, 14, 41], len: LONG },
  3: { rows: [[17, 28, 47], [61, 21, 54]], near: [52, 18, 47, 28, 52, 41, 64, 33], far: [24, 20, 26, 28, 20, 38, 13, 32], len: MID },
  4: { rows: [[20, 31, 48], [48, 22, 50]], sleeveless: true, hem: -1.5 },
  5: { rows: [[17, 28, 48], [62, 20, 51]], near: [56, 20, 50, 28, 56, 56, 69, 51], far: [24, 16, 24, 28, 19, 52, 11, 48], len: LONG },
  7: { rows: [[19, 25, 49], [63, 20, 51]], near: [58, 25, 51, 33, 55, 60, 67, 55], far: [21, 21, 21, 32, 17, 50, 11, 46], len: LONG },
  8: { rows: [[17, 24, 46], [63, 20, 54]], near: [53, 24, 49, 32, 52, 43, 64, 41], far: [19, 20, 21, 28, 20, 38, 14, 35], len: SHORT },
  9: { rows: [[20, 25, 49], [66, 19, 55]], near: [54, 25, 50, 31, 53, 50, 67, 42], far: [19, 23, 22, 34, 18, 45, 11, 40], len: MID },
  10: { rows: [[28, 23, 53], [63, 17, 60]], sleeveless: true, neck: 2.6, hem: 2, flare: 1.6, straps: '#d9656f' },
  11: {
    rows: [[28, 25, 48], [64, 23, 53]], near: [58, 38, 51, 44, 55, 64, 68, 57], far: [16, 38, 22, 44, 18, 58, 10, 53], len: LONG, hem: 0.8,
    over: [{ poly: [14, 22, 20, 13, 30, 9, 45, 9, 58, 14, 63, 24, 61, 35, 50, 38, 38, 41, 30, 44, 18, 38], at: [10.8, 32.6, 17.6, 8] }],
  },
  13: {
    rows: [[34, 27, 50], [67, 21, 55]], near: [58, 34, 51, 42, 56, 60, 68, 54], far: [17, 34, 23, 42, 19, 57, 11, 52], len: LONG, hem: 1.2,
    over: [{ poly: [12, 22, 20, 11, 30, 6, 48, 6, 60, 14, 64, 24, 62, 33, 50, 36, 34, 36, 28, 33, 16, 34], at: [10.8, 32.2, 17.8, 7.4] }],
  },
  15: { rows: [[18, 26, 48], [62, 21, 50]], near: [56, 23, 48, 31, 53, 61, 68, 54], far: [19, 24, 20, 34, 18, 54, 9, 49], len: LONG, puff: 0.35 },
  17: { rows: [[16, 28, 47], [65, 20, 55]], near: [54, 19, 49, 28, 55, 55, 65, 50], far: [23, 18, 22, 28, 18, 50, 11, 46], len: LONG, hem: 1.2 },
  19: { rows: [[18, 28, 47], [62, 20, 56]], near: [52, 20, 47, 28, 52, 41, 63, 35], far: [22, 20, 24, 28, 18, 39, 13, 34], len: SHORT },
  21: { rows: [[18, 27, 48], [62, 20, 51]], near: [56, 20, 51, 30, 55, 62, 67, 55], far: [21, 18, 21, 30, 18, 55, 11, 50], len: LONG, hem: 0.6 },
  23: { rows: [[19, 25, 46], [62, 21, 48]], near: [54, 25, 47, 31, 52, 63, 68, 56], far: [19, 25, 20, 34, 19, 57, 10, 53], len: LONG },
  25: { rows: [[18, 24, 46], [58, 20, 45]], near: [56, 24, 48, 33, 55, 65, 69, 60], far: [18, 24, 20, 34, 20, 60, 9, 57], len: LONG },
  27: {
    rows: [[18, 25, 46], [64, 20, 51]], near: [64, 30, 52, 36, 54, 47, 66, 42], far: [15, 26, 21, 32, 16, 43, 9, 36], len: MID,
    over: [{ poly: [27, 31, 36, 21, 46, 15, 60, 14, 69, 24, 72, 38, 64, 38, 52, 40, 40, 43, 34, 36], at: [18.6, 33.6, 12.4, 7.4] }],
  },
  28: {
    rows: [[20, 25, 46], [61, 20, 50]], near: [68, 45, 53, 47, 51, 54, 68, 50], far: [15, 28, 21, 33, 17, 47, 9, 40], len: MID,
    over: [{ poly: [29, 36, 38, 28, 48, 20, 60, 20, 68, 28, 71, 42, 58, 43, 46, 45, 38, 40, 30, 38], at: [18.6, 33.6, 12.4, 7.4] }],
  },
  29: {
    rows: [[20, 26, 47], [64, 20, 53]], near: [56, 36, 50, 40, 52, 53, 67, 44], far: [18, 24, 21, 34, 17, 46, 10, 39], len: MID,
    over: [{ poly: [45, 34, 48, 23, 56, 21, 63, 19, 65, 32, 58, 36, 48, 41], at: [24.8, 36, 6.4, 5.6] }],
  },
  31: { rows: [[14, 24, 48], [65, 20, 58]], near: [56, 20, 49, 30, 53, 43, 67, 36], far: [18, 18, 20, 30, 17, 40, 10, 35], len: SHORT },
  33: { rows: [[15, 25, 46], [51, 22, 50]], near: [53, 14, 49, 22, 53, 48, 65, 45], far: [23, 14, 24, 24, 20, 43, 13, 40], len: LONG },
  35: { rows: [[17, 25, 48], [42, 24, 47]], near: [56, 21, 50, 30, 53, 63, 69, 55], far: [21, 17, 22, 30, 22, 57, 10, 50], len: LONG, hem: -0.6, puff: 0.3 },
  37: { rows: [[17, 26, 46], [43, 26, 45]], near: [54, 18, 47, 28, 49, 62, 68, 55], far: [22, 16, 24, 28, 24, 55, 10, 49], len: LONG, hem: -0.8, puff: 0.6 },
  124: { rows: [[11, 29, 46], [33, 27, 49], [66, 20, 65]], near: [50, 12, 47, 20, 56, 39, 67, 33], far: [27, 12, 27, 22, 20, 35, 14, 31], len: MID, robe: 59.5, flare: 3.2 },
  126: { rows: [[13, 29, 47], [42, 25, 51], [66, 18, 64]], near: [52, 14, 48, 22, 55, 38, 65, 31], far: [28, 12, 27, 24, 23, 36, 15, 29], len: MID, robe: 59, flare: 2.6 },
  128: { rows: [[10, 30, 45], [42, 23, 51], [57, 19, 60]], near: [52, 14, 47, 20, 53, 30, 61, 25], far: [27, 13, 28, 20, 25, 26, 20, 22], len: SHORT, robe: 53, flare: 1.8 },
  130: { rows: [[15, 29, 47], [44, 25, 51], [66, 16, 61]], near: [52, 16, 48, 24, 52, 45, 62, 38], far: [27, 18, 27, 26, 24, 39, 18, 35], len: LONG, robe: 57.5, flare: 2.2, open: true },
};

// ---------------------------------------------------------------------------
// Bottoms. hip / skirt: icon rows [y, left, right]; legs: per side, two rows.
// hem: how far down the leg (native y).
// ---------------------------------------------------------------------------
const BOTTOMS = {
  39: { hip: [[27, 20, 58], [44, 14, 64]], l: [[42, 13, 34], [54, 17, 33]], r: [[44, 37, 65], [60, 40, 60]], hem: 52.5, loose: 0.9 },
  40: { hip: [[25, 20, 56], [38, 17, 61]], l: [[38, 17, 36], [56, 18, 36]], r: [[38, 40, 61], [62, 41, 61]], hem: 54 },
  41: { hip: [[22, 22, 56], [36, 20, 59]], l: [[36, 19, 36], [60, 18, 36]], r: [[38, 41, 59], [67, 41, 59]], hem: 59.4 },
  42: { hip: [[27, 20, 59], [42, 15, 62]], l: [[40, 14, 35], [49, 16, 36]], r: [[42, 38, 62], [54, 39, 63]], hem: 51.4 },
  43: { hip: [[38, 18, 56], [48, 15, 60]], l: [[44, 14, 33], [52, 17, 33]], r: [[46, 38, 58], [57, 40, 57]], hem: 50.8 },
  44: { hip: [[18, 21, 57], [32, 18, 59]], l: [[32, 17, 34], [60, 15, 34]], r: [[32, 39, 59], [68, 41, 61]], hem: 59.8 },
  45: { skirt: [[30, 24, 52], [58, 14, 64]], hem: 50.6, flare: 2.6, wave: 3 },
  46: { hip: [[28, 22, 58], [42, 15, 62]], l: [[40, 14, 34], [52, 14, 34]], r: [[42, 37, 61], [57, 39, 63]], hem: 51.4 },
  47: { skirt: [[29, 24, 53], [57, 14, 65]], hem: 50.6, flare: 2.8, wave: 5 },
  48: { hip: [[20, 21, 58], [32, 18, 60]], l: [[32, 18, 36], [61, 16, 36]], r: [[34, 41, 60], [68, 42, 63]], hem: 59.6, loose: 0.3 },
  49: { skirt: [[22, 23, 57], [48, 16, 65]], hem: 50, flare: 1.8, wave: 4, l: [[53, 23, 37], [58, 23, 36]], r: [[56, 44, 59], [62, 44, 58]], legHem: 53 },
  50: { hip: [[25, 21, 59], [40, 15, 63]], l: [[38, 14, 33], [50, 14, 33]], r: [[40, 36, 63], [56, 38, 64]], hem: 51.4 },
  52: { hip: [[18, 19, 57], [32, 18, 59]], l: [[32, 17, 34], [61, 15, 34]], r: [[34, 40, 59], [68, 42, 61]], hem: 59.4 },
  54: { hip: [[25, 20, 57], [40, 17, 60]], l: [[40, 16, 34], [55, 15, 34]], r: [[40, 38, 61], [60, 38, 63]], hem: 52.4, loose: 0.2 },
  55: { skirt: [[24, 24, 56], [45, 18, 61]], hem: 49.4, flare: 1.8, wave: 5, l: [[50, 22, 36], [61, 22, 36]], r: [[50, 44, 59], [67, 44, 59]], legHem: 59.8 },
  56: { hip: [[20, 21, 54], [34, 18, 57]], l: [[34, 18, 35], [63, 18, 36]], r: [[34, 41, 58], [66, 41, 58]], hem: 59.4 },
  57: { skirt: [[30, 23, 54], [58, 14, 65]], hem: 50.6, flare: 2.8, wave: 6 },
  58: { hip: [[24, 21, 56], [36, 16, 61]], l: [[36, 15, 33], [62, 20, 34]], r: [[38, 39, 61], [66, 41, 58]], hem: 55.5, loose: 0.8 },
  59: { skirt: [[27, 21, 59], [58, 16, 62]], hem: 50.6, flare: 1.6 },
  60: { hip: [[18, 22, 56], [34, 19, 58]], l: [[34, 18, 35], [63, 17, 36]], r: [[34, 40, 58], [68, 41, 61]], hem: 59.8, loose: 0.3 },
  61: { skirt: [[27, 26, 53], [60, 15, 62]], hem: 51, flare: 0.8 },
  62: { hip: [[34, 16, 60], [46, 13, 63]], l: [[44, 12, 33], [54, 14, 33]], r: [[46, 38, 63], [59, 40, 62]], hem: 51 },
  63: { brief: true, skirt: [[34, 17, 57], [44, 17, 60], [54, 30, 42]], hem: 50.4 },
  64: { skirt: [[20, 20, 57], [33, 15, 59], [60, 14, 62]], hem: 53.4, flare: 2.2, l: [[62, 22, 34], [65, 22, 34]], r: [[65, 44, 61], [69, 44, 61]], legHem: 59.8 },
  66: { skirt: [[18, 19, 59], [54, 15, 65]], hem: 51.6, flare: 1.4, l: [[57, 18, 35], [66, 18, 35]], r: [[59, 42, 60], [69, 42, 60]], legHem: 59.6 },
  67: { skirt: [[25, 19, 59], [61, 18, 63]], hem: 51.6, flare: 1.2 },
  68: { hip: [[20, 19, 61], [36, 19, 62]], l: [[36, 20, 37], [60, 21, 37]], r: [[36, 43, 62], [69, 43, 62]], hem: 59.8 },
  69: { skirt: [[24, 19, 61], [46, 16, 63]], hem: 49.6, flare: 1.4, l: [[50, 20, 36], [60, 20, 36]], r: [[54, 42, 61], [62, 42, 61]], legHem: 54.4 },
  70: { hip: [[22, 25, 55], [40, 17, 63]], l: [[40, 15, 34], [59, 15, 33]], r: [[42, 39, 64], [67, 39, 62]], hem: 56, loose: 0.9 },
  72: { hip: [[20, 20, 56], [34, 18, 58]], l: [[34, 17, 35], [62, 16, 35]], r: [[36, 41, 59], [70, 42, 60]], hem: 59.8 },
  73: { hip: [[22, 21, 57], [36, 19, 60]], l: [[36, 20, 36], [64, 20, 36]], r: [[38, 42, 60], [68, 42, 60]], hem: 59.6 },
  74: { hip: [[25, 16, 61], [40, 14, 63]], l: [[40, 14, 33], [56, 16, 33]], r: [[40, 38, 62], [53, 42, 59]], hem: 52.8 },
  76: { hip: [[27, 17, 61], [42, 15, 64]], l: [[46, 16, 35], [61, 16, 35]], r: [[46, 41, 63], [59, 42, 63]], hem: 53.2 },
};

// ---------------------------------------------------------------------------
// Shoes. top: how high the shaft reaches (native y; 59.4 = low cut).
// ---------------------------------------------------------------------------
const LOW = 59.3, ANKLE = 56.6, BOOT = 54.8;
const SHOES = {
  78: { top: LOW, upper: '#6d5b7c', sole: '#cfc6b8', tongue: '#54465f' },
  79: { top: LOW, upper: '#c93c4c', toe: '#efebe2', sole: '#d2cbbd', tongue: '#96293a' },
  80: { top: ANKLE, upper: '#2f6fd0', cuff: '#4793ee', trim: '#ecebf0', toe: '#74502c', sole: '#40363a' },
  81: { top: ANKLE, upper: '#1f74c6', toe: '#ece6e0', sole: '#eeb038', cuff: '#e0a23c', cuffH: 0.9, lace: '#ffb52c' },
  82: { top: ANKLE, upper: '#4470d0', toe: '#2f529f', sole: '#5e8ce8', cuff: '#e4e4d4' },
  83: { top: LOW, upper: '#35302f', strap: '#8a4d2a', sole: '#7a4a2e' },
  84: { top: 58.6, upper: '#41362f', sole: '#2b2321', sock: '#dcc9a0', bands: '#a27a58', sockTop: 54.4 },
  85: { top: ANKLE, upper: '#454a4c', cuff: '#63686a', lace: '#1d1f21', sole: '#2e3032' },
  86: { top: LOW, upper: '#43376e', toe: '#69331a', sole: '#dcb67e', lace: '#a4602a', tongue: '#8a4a20' },
  87: { sandal: true, sole: '#f29fcc', strap: '#f3d0a8', gem: '#ee72b8', heart: true },
  88: { top: ANKLE, upper: '#454a4c', cuff: '#63686a', lace: '#1d1f21', sole: '#2e3032', sock: '#46362c', sockTop: 55 },
  90: { top: 57.2, upper: '#dedbdc', toe: '#ece2c8', sole: '#bfae8c', lace: '#b9a684', sock: '#383c70', bands: '#d03434', sockTop: 55 },
  92: { cat: true, upper: '#d08a30', toe: '#fdf6ea', sole: '#7a4c26', ear: '#f0a088', top: 60 },
  94: { top: 58.8, upper: '#74412c', sole: '#40231a', sock: '#e8ddd5', bands: '#96543f', sockTop: 56.8 },
  95: { top: 58.8, upper: '#74412c', sole: '#40231a', sock: '#e8ddd5', bands: '#96543f', sockTop: 54.6 },
  96: { top: 58.8, upper: '#74412c', sole: '#40231a', sock: '#2f2f2f', bands: '#dcdcdc', sockTop: 56.4 },
  97: { top: 58.8, upper: '#74412c', sole: '#40231a', sock: '#2f2f2f', bands: '#dcdcdc', sockTop: 54.2 },
  98: { top: LOW, upper: '#234a78', sole: '#c4bcb4', tongue: '#16304f' },
  99: { top: 60.4, upper: '#1d5cc0', sole: '#33333f', strap: '#1d5cc0', maryjane: true },
  100: { top: LOW, upper: '#e4e0d0', toe: '#d03c4c', sole: '#d03c4c', lace: '#ffffff', tongue: '#d03c4c' },
  102: { top: ANKLE, upper: '#8d70d2', sole: '#2f2d38', cuff: '#ece4e0', cuffH: 1.9, lace: '#97501f' },
  104: { top: ANKLE, upper: '#87440f', toe: '#62c4ee', sole: '#a96a2e', cuff: '#d67a1c', cuffH: 1, buckle: '#c0b190' },
  106: { top: ANKLE, upper: '#41362c', toe: '#2f52e6', trim: '#e2ac30', cuff: '#d2cec6', cuffH: 1.8, sole: '#2c241c', sock: '#54321c', sockTop: 54.4 },
  108: { top: ANKLE, upper: '#aa351b', toe: '#bcb8a4', sole: '#7e7a70', cuff: '#a07342' },
  110: { top: BOOT, upper: '#a2b21c', toe: '#33302e', sole: '#1f1d1b', cuff: '#64331a', cuffH: 1.9, lace: '#f0ddcb', buckle: '#efe8e0' },
  112: { top: BOOT, upper: '#e2b126', toe: '#964c24', sole: '#40302a', cuff: '#c98a40', cuffH: 1.9, lace: '#e2e2e2' },
  114: { top: ANKLE, upper: '#2a2a2c', sole: '#573a80', cuff: '#bcb0ac', cuffH: 1.7, strap: '#ae743e' },
  116: { top: ANKLE, upper: '#7c37a2', sole: '#454a43', cuff: '#4a4f48', cuffH: 2.4 },
  118: { top: ANKLE, upper: '#54309c', cuff: '#6a40be', trim: '#ecebf0', toe: '#74502c', sole: '#40363a' },
  120: { sandal: true, sole: '#454547', strap: '#333335', anklet: '#333335', band: '#ea8220', gem: '#f7d02a' },
  122: { sandal: true, sole: '#d0c5a6', strap: '#c0b492', anklet: '#33313f', band: '#d0c5a0', gem: '#38b4cc', sockTop: 54.6 },
};

// ---------------------------------------------------------------------------
// Drawing toolkit
// ---------------------------------------------------------------------------
function layer() {
  const c = document.createElement('canvas');
  c.width = AREA.w * RES; c.height = AREA.h * RES;
  const x = c.getContext('2d', { willReadFrequently: true });
  if (!x || typeof x.getImageData !== 'function') return null;
  x.setTransform(RES, 0, 0, RES, -AREA.x * RES, -AREA.y * RES);
  x.lineJoin = 'round'; x.lineCap = 'round';
  return x;
}

const mix = (a, b, t) => a + (b - a) * t;
// Piecewise-linear lookup in rows of [y, ...values].
function along(rows, y, k) {
  let i = 1;
  while (i < rows.length - 1 && y > rows[i][0]) i++;
  const p = rows[i - 1], q = rows[i];
  return mix(p[k], q[k], Math.max(0, Math.min(1, (y - p[0]) / (q[0] - p[0]))));
}

// Smooth closed outline through [x, y, sharp] points.
function smooth(pts) {
  const p = new window.Path2D();
  const n = pts.length;
  const mid = i => { const a = pts[i % n], b = pts[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  p.moveTo(...mid(n - 1));
  for (let i = 0; i < n; i++) {
    if (pts[i][2]) p.lineTo(pts[i][0], pts[i][1]);
    else p.quadraticCurveTo(pts[i][0], pts[i][1], ...mid(i));
    if (pts[i][2]) p.lineTo(...mid(i));
  }
  p.closePath();
  return p;
}

// Read the icon at a fractional pixel. Off the garment (or on its outline) the
// lookup slides towards the panel's middle, so panels never pick up background.
function sampler(cell, cx, cy, open) {
  const { data, size } = cell;
  const at = (x, y) => (Math.max(0, Math.min(size - 1, y)) * size + Math.max(0, Math.min(size - 1, x))) * 4;
  return (x, y, out) => {
    for (let step = 0; step < 14; step++) {
      const a = data[at(Math.round(x), Math.round(y)) + 3];
      if (a > 230 || (open && step === 0 && a < 60)) break;
      const d = Math.hypot(cx - x, cy - y) || 1;
      x += (cx - x) / d; y += (cy - y) / d;
    }
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    let r = 0, g = 0, b = 0, w = 0;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const o = at(x0 + i, y0 + j);
      const k = (i ? fx : 1 - fx) * (j ? fy : 1 - fy) * data[o + 3] / 255;
      r += data[o] * k; g += data[o + 1] * k; b += data[o + 2] * k; w += k;
    }
    if (w) { out[0] = r / w; out[1] = g / w; out[2] = b / w; }
    out[3] = w * 255;
  };
}

// Fill `path` with icon art: map(x, y) turns a body point into an icon point.
function panel(ctx, path, cell, map, { center, open } = {}) {
  const t = layer();
  if (!t) return;
  const W = t.canvas.width, H = t.canvas.height;
  const img = t.createImageData(W, H);
  const read = sampler(cell, center[0], center[1], open);
  const px = [0, 0, 0, 0];
  t.fillStyle = t.strokeStyle = '#000';
  t.fill(path);
  const mask = t.getImageData(0, 0, W, H).data;
  for (let j = 0, o = 0; j < H; j++) {
    for (let i = 0; i < W; i++, o += 4) {
      if (!mask[o + 3]) continue;
      const src = map((i + 0.5) / RES + AREA.x, (j + 0.5) / RES + AREA.y);
      read(src[0], src[1], px);
      img.data[o] = px[0]; img.data[o + 1] = px[1]; img.data[o + 2] = px[2];
      img.data[o + 3] = open ? Math.min(mask[o + 3], px[3]) : mask[o + 3];
    }
  }
  t.putImageData(img, 0, 0);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(t.canvas, 0, 0);
  ctx.restore();
}

function ink(ctx, path, width = LINE) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.stroke(path);
}

// Soft shadow down the far side of a shape, so flat art follows the body.
function shadeRight(ctx, path, x0, x1, strength = 0.28) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, 'rgba(255,255,255,0.10)');
  g.addColorStop(0.35, 'rgba(0,0,0,0)');
  g.addColorStop(0.7, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(10,0,20,${strength})`);
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = g;
  ctx.fill(path);
  ctx.restore();
}

// Pattern points are measured on one icon; its pair is the same drawing at a
// slightly different size, so carry them over by bounding box.
function fitTo(cell, base) {
  if (!base || base === cell) return (x, y) => [x, y];
  const a = base.box, b = cell.box;
  return (x, y) => [b.x + (x - a.x) / a.w * b.w, b.y + (y - a.y) / a.h * b.h];
}

function pattern(table, icon) {
  if (table[icon]) return [table[icon], icon];
  return [table[icon - 1], icon - 1];
}

// ---------------------------------------------------------------------------
// Tops
// ---------------------------------------------------------------------------
// Arm centre lines with half widths, read off the body sprites.
const ARMS = {
  near: [[24.4, 35.6, 1.9], [26.4, 37.6, 2.4], [28, 40, 2.45], [29.2, 42.6, 2.45], [30.3, 45.2, 2.6], [30.9, 47, 2.8]],
  far: [[16.2, 35.6, 1.5], [14.2, 37.4, 1.8], [12.8, 39.6, 1.8], [11.7, 42, 1.8], [10.8, 44.4, 1.9], [10.2, 46, 2.1]],
};

function sleeve(cell, at, corners, side, len, puff) {
  const ctx = layer();
  if (!ctx) return null;
  // Cut the arm's centre line at the sleeve's length.
  const line = ARMS[side];
  const dist = [0];
  for (let i = 1; i < line.length; i++) dist.push(dist[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const end = dist[dist.length - 1] * len;
  const pts = [];
  for (let k = 0; k <= 6; k++) {
    const d = end * k / 6;
    let i = 1;
    while (i < line.length - 1 && d > dist[i]) i++;
    const t = (d - dist[i - 1]) / (dist[i] - dist[i - 1]);
    pts.push([mix(line[i - 1][0], line[i][0], t), mix(line[i - 1][1], line[i][1], t),
      mix(line[i - 1][2], line[i][2], t) + 0.1 + (0.3 + puff) * k / 6]);
  }
  const outer = side === 'near' ? 1 : -1; // which side of the line faces out
  const normal = i => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[1] - a[1]) / l * outer, -(b[0] - a[0]) / l * outer];
  };
  const edge = (i, s) => { const n = normal(i); return [pts[i][0] + n[0] * pts[i][2] * s, pts[i][1] + n[1] * pts[i][2] * s]; };
  const out = pts.map((_, i) => edge(i, 1)), inn = pts.map((_, i) => edge(i, -1)).reverse();
  out[out.length - 1].push(true); inn[0].push(true);
  const path = smooth([...out, ...inn]);
  const [So, Si, Ci, Co] = [0, 2, 4, 6].map(k => at(corners[k], corners[k + 1]));
  const map = (x, y) => {
    let best = Infinity, t = 0, s = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
      const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2));
      const qx = a[0] + dx * k, qy = a[1] + dy * k, d = Math.hypot(x - qx, y - qy);
      if (d < best) {
        best = d;
        t = (i - 1 + k) / (pts.length - 1);
        const l = Math.sqrt(l2);
        s = ((x - qx) * dy / l - (y - qy) * dx / l) * outer / mix(a[2], b[2], k);
      }
    }
    const q = Math.max(0, Math.min(1, (1 - s) / 2)); // 0 = outer edge, 1 = inner
    return [mix(mix(So[0], Si[0], q), mix(Co[0], Ci[0], q), t), mix(mix(So[1], Si[1], q), mix(Co[1], Ci[1], q), t)];
  };
  panel(ctx, path, cell, map, { center: [(So[0] + Ci[0] + Si[0] + Co[0]) / 4, (So[1] + Ci[1] + Si[1] + Co[1]) / 4] });
  if (side === 'near') shadeRight(ctx, path, 24, 33, 0.25);
  ink(ctx, path);
  return ctx.canvas;
}

function makeTop(cells, icon, cut) {
  const [p, base] = pattern(TOPS, icon);
  const cell = cells(icon);
  if (!cell) return null;
  const at = fitTo(cell, cells(base));
  const female = cut === 'female';
  const ctx = layer();
  if (!ctx) return null;
  const y0 = 34.4 + (p.neck || 0);
  const hem = p.robe || (female ? 44.2 : 45.8) + (p.hem || 0);
  const flare = p.flare || 0;
  // Torso edges [y, left, right]; the women's cut is taken in at the waist.
  const waist = female ? 0.75 : 0;
  const sides = [[34.4, 16.4, 23.6], [36.5, 15.2, 24.9], [39, 14.2, 25.3], [42, 13.3 + waist, 25.5 - waist],
    [44.5, 12.9 + waist * 0.4, 25.7 - waist * 0.4], [hem > 46 ? hem : 46, 12.8 - flare, 25.8 + flare]];
  if (flare && !p.robe) sides[4][1] -= flare * 0.6, sides[4][2] += flare * 0.6;
  const L = y => along(sides, y, 1), R = y => along(sides, y, 2);
  const left = [], right = [];
  for (let k = 0; k <= 7; k++) {
    const y = mix(y0, hem, k / 7);
    left.push([L(y), y]); right.push([R(y), y]);
  }
  left[7][2] = right[7][2] = true;
  const dip = p.robe ? 0.9 : 0.5;
  const path = smooth([...right, [mix(L(hem), R(hem), 0.5), hem + dip], ...left.reverse()]);
  // Icon rows, spread over the panel: robes keep their belt at the waist.
  const src = p.rows.map(([y, l, r]) => { const a = at(l, y), b = at(r, y); return [a[1], a[0], b[0]]; });
  const stops = src.length === 3 ? [y0, 43.4, hem] : [y0, hem];
  const rows = src.map((s, i) => [stops[i], ...s]);
  const mid = src[src.length - 1];
  const map = (x, y) => {
    const u = (x - L(y)) / (R(y) - L(y));
    return [mix(along(rows, y, 2), along(rows, y, 3), u), along(rows, y, 1)];
  };
  const center = [(src[0][1] + src[0][2] + mid[1] + mid[2]) / 4, (src[0][0] + mid[0]) / 2];
  if (p.straps) {
    for (const [xa, xb] of [[17.2, 17.6], [23, 23.4]]) {
      ctx.beginPath(); ctx.moveTo(xa, y0 + 0.4); ctx.lineTo(xb, 34); 
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.strokeStyle = p.straps; ctx.lineWidth = 1.2; ctx.stroke();
    }
  }
  panel(ctx, path, cell, map, { center, open: p.open });
  shadeRight(ctx, path, 12.5, 26.5);
  if (p.open) outlineAlpha(ctx); else ink(ctx, path);
  const out = { body: ctx.canvas, sleeveless: !!p.sleeveless, robe: !!p.robe };
  if (!p.sleeveless) {
    out.near = sleeve(cell, at, p.near, 'near', p.len, p.puff || 0);
    out.far = sleeve(cell, at, p.far, 'far', p.len, p.puff || 0);
  }
  if (p.over) out.over = overlay(cell, at, p.over);
  return out;
}

// Outline whatever is opaque (open coats have no single path to stroke).
function outlineAlpha(ctx) {
  const t = layer();
  const r = LINE / 2 * RES;
  t.setTransform(1, 0, 0, 1, 0, 0);
  for (let a = 0; a < 16; a++) t.drawImage(ctx.canvas, Math.cos(a / 8 * Math.PI) * r, Math.sin(a / 8 * Math.PI) * r);
  t.globalCompositeOperation = 'source-in';
  t.fillStyle = INK;
  t.fillRect(0, 0, t.canvas.width, t.canvas.height);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'destination-over';
  ctx.drawImage(t.canvas, 0, 0);
  ctx.restore();
}

function overlay(cell, at, pieces) {
  const ctx = layer();
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  for (const { poly, at: [x, y, w, h] } of pieces) {
    const pts = [];
    for (let i = 0; i < poly.length; i += 2) pts.push(at(poly[i], poly[i + 1]));
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    const bx = Math.min(...xs), by = Math.min(...ys), bw = Math.max(...xs) - bx, bh = Math.max(...ys) - by;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w / bw, h / bh);
    ctx.translate(-bx, -by);
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q)));
    ctx.clip();
    ctx.drawImage(cell.canvas, 0, 0);
    ctx.restore();
  }
  return ctx.canvas;
}

// ---------------------------------------------------------------------------
// Bottoms
// ---------------------------------------------------------------------------
const WAIST = 42.6, CROTCH = 49.6;
// Leg edges [y, left, right], read off the body sprite.
const LEGS = {
  l: [[46, 12.6, 18.9], [49.6, 13.2, 19], [54, 14, 18.7], [60.5, 13.7, 18.9]],
  r: [[46, 18.9, 25.7], [49.6, 19.4, 25.6], [54, 19.9, 25.5], [60.5, 20.1, 26.4]],
};

function trouserLegs(ctx, cell, at, p, from, hem, ease, join) {
  for (const side of ['l', 'r']) {
    if (!p[side]) continue;
    const rows = LEGS[side];
    const out = side === 'l' ? -1 : 1;
    // Ease loosens the outside of each leg more than the inside.
    const L = y => along(rows, y, 1) - (out < 0 ? ease : ease * 0.25);
    const R = y => along(rows, y, 2) + (out > 0 ? ease : ease * 0.25);
    const right = [], left = [];
    for (let k = 0; k <= 5; k++) {
      const y = mix(from, hem, k / 5);
      right.push([R(y), y]); left.push([L(y), y]);
    }
    left[5][2] = right[5][2] = true;
    left[0][2] = right[0][2] = true;
    const path = smooth([...right, [mix(L(hem), R(hem), 0.5), hem + 0.35], ...left.reverse()]);
    const src = p[side].map(([y, l, r]) => { const a = at(l, y), b = at(r, y); return [a[1], a[0], b[0]]; });
    const map = (x, y) => {
      const v = Math.max(0, Math.min(1, (y - from) / (hem - from)));
      const u = (x - L(y)) / (R(y) - L(y));
      return [mix(mix(src[0][1], src[1][1], v), mix(src[0][2], src[1][2], v), u), mix(src[0][0], src[1][0], v)];
    };
    if (join) { // open at the top: outline only sides and hem, the hips cover the rest
      const trace = new window.Path2D();
      trace.moveTo(L(from), from);
      for (let k = 1; k <= 5; k++) { const y = mix(from, hem, k / 5); trace.lineTo(L(y), y); }
      trace.quadraticCurveTo(mix(L(hem), R(hem), 0.5), hem + 0.5, R(hem), hem);
      for (let k = 4; k >= 0; k--) { const y = mix(from, hem, k / 5); trace.lineTo(R(y), y); }
      ink(ctx, trace, LINE);
    }
    panel(ctx, path, cell, map, { center: [(src[0][1] + src[0][2] + src[1][1] + src[1][2]) / 4, (src[0][0] + src[1][0]) / 2] });
    if (join) {
      const trace = new window.Path2D();
      const s = 0.12;
      trace.moveTo(L(from) + s, from);
      for (let k = 1; k <= 5; k++) { const y = mix(from, hem, k / 5); trace.lineTo(L(y) + s, y); }
      trace.quadraticCurveTo(mix(L(hem), R(hem), 0.5), hem + 0.5, R(hem) - s, hem);
      for (let k = 4; k >= 0; k--) { const y = mix(from, hem, k / 5); trace.lineTo(R(y) - s, y); }
      ink(ctx, trace, LINE);
    } else ink(ctx, path);
    shadeRight(ctx, path, L(hem), R(hem) + 0.6, 0.3);
  }
}

function makeBottom(cells, icon, cut) {
  const [p, base] = pattern(BOTTOMS, icon);
  const cell = cells(icon);
  if (!cell) return null;
  const at = fitTo(cell, cells(base));
  const ctx = layer();
  if (!ctx) return null;
  const female = cut === 'female';
  const ease = (p.loose || 0) + (female ? -0.1 : 0.35);
  const rowsOf = list => list.map(([y, l, r]) => { const a = at(l, y), b = at(r, y); return [a[1], a[0], b[0]]; });
  const body = (path, L, R, y0, y1, list) => {
    const src = rowsOf(list);
    const rows = src.map((s, i) => [mix(y0, y1, i / (src.length - 1)), ...s]);
    const last = src[src.length - 1];
    panel(ctx, path, cell, (x, y) => [
      mix(along(rows, y, 2), along(rows, y, 3), (x - L(y)) / (R(y) - L(y))), along(rows, y, 1),
    ], { center: [(src[0][1] + src[0][2] + last[1] + last[2]) / 4, (src[0][0] + last[0]) / 2] });
    shadeRight(ctx, path, 12, 26.5);
  };

  if (p.skirt) {
    if (p.l) trouserLegs(ctx, cell, at, p, 47, p.legHem, female ? -0.1 : 0.2, false);
    const f = p.flare || 0;
    const sides = p.brief
      ? [[WAIST, 13.2, 25.2], [46.2, 12.5, 25.7], [p.hem, 17.6, 20.8]]
      : [[WAIST, 13.3, 25.2], [45.5, 12.6 - f * 0.35, 25.7 + f * 0.35], [p.hem, 12.4 - f, 25.9 + f]];
    const L = y => along(sides, y, 1), R = y => along(sides, y, 2);
    const right = [], left = [];
    for (let k = 0; k <= 5; k++) {
      const y = mix(WAIST, p.hem, k / 5);
      right.push([R(y), y]); left.push([L(y), y]);
    }
    if (!p.brief) left[5][2] = right[5][2] = true;
    const hem = [];
    const n = (p.wave || 0) * 2;
    for (let k = 1; k < n; k++) hem.push([mix(R(p.hem), L(p.hem), k / n), p.hem + (k % 2 ? 1 : 0.1)]);
    if (!n) hem.push([mix(L(p.hem), R(p.hem), 0.5), p.hem + 0.8]);
    const path = smooth([...right, ...hem, ...left.reverse()]);
    body(path, L, R, WAIST, p.hem + 0.6, p.skirt);
    ink(ctx, path);
  } else {
    trouserLegs(ctx, cell, at, p, CROTCH - 1.6, p.hem, ease, true);
    const sides = [[WAIST, 13.2, 25.3], [46, 12.6 - ease, 25.8 + ease], [CROTCH, 13.2 - ease, 25.6 + ease]];
    const L = y => along(sides, y, 1), R = y => along(sides, y, 2);
    const right = [], left = [];
    for (let k = 0; k <= 4; k++) {
      const y = mix(WAIST, CROTCH - 0.6, k / 4);
      right.push([R(y), y]); left.push([L(y), y]);
    }
    left[4][2] = right[4][2] = true;
    const path = smooth([...right, [19.1, CROTCH - 0.2], ...left.slice().reverse()]);
    body(path, L, R, WAIST, CROTCH - 0.6, p.hip);
    // Outline the outside and waist, then the seam between the legs.
    const line = new window.Path2D();
    line.moveTo(...left[4]);
    for (let k = 3; k >= 0; k--) line.lineTo(...left[k]);
    line.lineTo(...right[0]);
    for (let k = 1; k <= 4; k++) line.lineTo(...right[k]);
    ink(ctx, line);
    const seam = new window.Path2D();
    seam.moveTo(19.1, CROTCH - 1.6); seam.lineTo(19.2, CROTCH + 0.8);
    ink(ctx, seam, LINE * 0.8);
  }
  return { body: ctx.canvas };
}

// ---------------------------------------------------------------------------
// Shoes: a side profile facing left, one per foot
// ---------------------------------------------------------------------------
const FEET = [ // far foot, then near foot
  { toe: 7.7, heel: 18.3, l: 13.7, r: 18.7 },
  { toe: 17.6, heel: 27.4, l: 20.2, r: 26 },
];
const GROUND = 64.3;

function tone(hex, k) { // k < 0 darkens, k > 0 lightens
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${c.map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)).join()})`;
}

function band(ctx, l, r, y0, y1, color) {
  const p = new window.Path2D();
  p.moveTo(l, y0); p.quadraticCurveTo((l + r) / 2, y0 + 0.5, r, y0);
  p.lineTo(r, y1); p.quadraticCurveTo((l + r) / 2, y1 + 0.5, l, y1); p.closePath();
  const g = ctx.createLinearGradient(l, 0, r, 0);
  g.addColorStop(0, tone(color, 0.12)); g.addColorStop(0.45, color); g.addColorStop(1, tone(color, -0.35));
  ctx.fillStyle = g;
  ctx.fill(p);
  ink(ctx, p, LINE * 0.9);
}

function drawShoe(ctx, s, foot, female) {
  const slim = female ? 0.35 : 0;
  const toe = foot.toe + slim * 1.4, heel = foot.heel - slim * 0.4;
  const l = foot.l + slim * 0.5, r = foot.r - slim * 0.5;
  const soleY = GROUND - (female && !s.sandal ? 1.25 : 1.1);

  if (s.sandal) {
    const p = new window.Path2D();
    p.moveTo(toe + 0.6, 62.4); p.lineTo(heel - 0.4, 62.2);
    p.quadraticCurveTo(heel + 0.4, 63.2, heel - 0.3, GROUND); p.lineTo(toe + 0.7, GROUND);
    p.quadraticCurveTo(toe - 0.4, 63.4, toe + 0.6, 62.4); p.closePath();
    const g = ctx.createLinearGradient(0, 62, 0, GROUND);
    g.addColorStop(0, tone(s.sole, 0.2)); g.addColorStop(1, tone(s.sole, -0.25));
    ctx.fillStyle = g; ctx.fill(p); ink(ctx, p);
    const strap = (x0, y0, x1, y1) => {
      for (const [c, w] of [[INK, 1.7], [s.strap, 0.95]]) {
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
        ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke();
      }
    };
    const kx = toe + 3.4;
    strap(toe + 1.8, 62.2, kx, 60.7); strap(kx, 60.7, l + 1.6, 61.9);
    if (s.anklet) {
      strap(kx, 60.7, l + 0.6, 58.8);
      const topY = s.sockTop || 56.8;
      band(ctx, l - 0.3, r + 0.3, topY, 58.6, s.anklet);
      for (let y = topY + 0.9; y < 58.4; y += 1.5) {
        ctx.beginPath(); ctx.moveTo(l, y); ctx.quadraticCurveTo((l + r) / 2, y + 0.5, r, y);
        ctx.strokeStyle = s.band; ctx.lineWidth = 0.75; ctx.stroke();
      }
    }
    ctx.beginPath();
    if (s.heart) {
      ctx.moveTo(kx, 61.9); ctx.bezierCurveTo(kx - 2.3, 60.2, kx - 1.3, 58.7, kx, 59.8);
      ctx.bezierCurveTo(kx + 1.3, 58.7, kx + 2.3, 60.2, kx, 61.9);
    } else ctx.arc(kx, 60.7, 0.95, 0, Math.PI * 2);
    ctx.fillStyle = s.gem; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.5; ctx.stroke();
    return;
  }

  if (s.sock) {
    band(ctx, l - 0.1, r + 0.1, s.sockTop - (female ? 0.5 : 0), 60, s.sock);
    if (s.bands) {
      const many = s.sockTop < 54.5 && s.top > 58.5 && s.sock === '#dcc9a0';
      for (let y = s.sockTop + 0.9, k = 0; k < (many ? 5 : 1); k++, y += 0.95) {
        ctx.beginPath(); ctx.moveTo(l + 0.3, y); ctx.quadraticCurveTo((l + r) / 2, y + 0.5, r - 0.3, y);
        ctx.strokeStyle = s.bands; ctx.lineWidth = many ? 0.4 : 0.65; ctx.stroke();
      }
    }
  }
  const top = s.top - (female && s.top < 58 ? 0.6 : 0);
  const hi = s.top < 58.5;
  const upper = new window.Path2D();
  upper.moveTo(toe + 0.2, soleY + 0.4);
  upper.bezierCurveTo(toe - 0.3, 61.2, toe + 0.9, 60.1, toe + 2.8, 60);
  if (hi) {
    upper.bezierCurveTo(l - 1, 59.8, l - 0.4, 59, l - 0.4, 57.6);
    upper.lineTo(l - 0.4, top); upper.lineTo(r + 0.4, top);
    upper.bezierCurveTo(r + 0.4, 59.6, heel + 0.1, 60, heel, soleY + 0.4);
  } else {
    upper.bezierCurveTo(l - 1.2, 59.8, l - 0.9, top + 0.3, l - 0.4, top);
    if (s.maryjane) upper.bezierCurveTo(l + 0.8, 62.2, r - 1.4, 62, r + 0.2, top - 0.8);
    else upper.quadraticCurveTo((l + r) / 2, top + 0.9, r + 0.4, top - 0.2);
    upper.bezierCurveTo(heel + 0.2, 60.4, heel + 0.2, 61.6, heel, soleY + 0.4);
  }
  upper.closePath();
  const g = ctx.createLinearGradient(0, top, 0, soleY);
  g.addColorStop(0, s.upper); g.addColorStop(0.55, tone(s.upper, 0.14)); g.addColorStop(1, tone(s.upper, -0.2));
  ctx.fillStyle = g;
  ctx.fill(upper);
  ctx.save();
  ctx.clip(upper);
  const side = ctx.createLinearGradient(l, 0, heel, 0);
  side.addColorStop(0, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(10,0,20,0.4)');
  ctx.fillStyle = side; ctx.fillRect(l, 50, 14, 16);
  if (s.toe) {
    const c = ctx.createRadialGradient(toe + 2, 60.9, 0.2, toe + 2, 61.4, 3.6);
    c.addColorStop(0, tone(s.toe, 0.45)); c.addColorStop(0.5, s.toe); c.addColorStop(1, tone(s.toe, -0.25));
    ctx.beginPath(); ctx.ellipse(toe + 1.2, 63, 3.5, 3.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = c; ctx.fill();
    ctx.strokeStyle = s.trim || 'rgba(0,0,0,0.55)'; ctx.lineWidth = s.trim ? 0.8 : 0.4; ctx.stroke();
  } else {
    ctx.beginPath(); ctx.ellipse(toe + 2.6, 61, 1.5, 0.55, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
  }
  if (s.lace) {
    ctx.strokeStyle = s.lace; ctx.lineWidth = 0.6;
    const rows = hi ? [[l - 0.9, 59.6], [l - 0.3, 58.4], [l - 0.2, 57.2]] : [[l - 1.7, 60.7], [l - 0.7, 60.2]];
    for (const [x, y] of rows) { if (y < top + 0.6) continue; ctx.beginPath(); ctx.moveTo(x - 0.4, y); ctx.lineTo(x + 2, y + 0.8); ctx.stroke(); }
  }
  if (s.strap && !s.maryjane) {
    ctx.strokeStyle = s.strap; ctx.lineWidth = 0.95;
    ctx.beginPath(); ctx.moveTo(l - 2, 59.6); ctx.quadraticCurveTo(l + 0.4, 60.6, l + 0.6, 63.4); ctx.stroke();
  }
  if (s.cat) {
    ctx.fillStyle = tone(s.upper, -0.35);
    for (const x of [toe + 4.6, toe + 5.9, toe + 7.2]) ctx.fillRect(x, 59.6, 0.5, 1.7);
  }
  ctx.restore();
  ink(ctx, upper);
  if (s.tongue) {
    ctx.beginPath(); ctx.ellipse((l + r) / 2, top + 0.45, (r - l) / 2 - 0.1, 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = s.tongue; ctx.fill();
  }
  if (s.maryjane) band(ctx, l - 0.4, r + 0.3, 58.4, 59.3, s.strap);
  if (s.cuff) {
    const h = s.cuffH || 1.5;
    band(ctx, l - 0.8, r + 0.8, top - 0.1, top + h, s.cuff);
    if (s.trim && s.trim !== '#e2ac30') {
      ctx.strokeStyle = s.trim; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(l - 0.5, top + h - 0.2); ctx.quadraticCurveTo((l + r) / 2, top + h + 0.3, r + 0.5, top + h - 0.2);
      ctx.moveTo(l + 1.2, top + 0.4); ctx.lineTo(l + 1.4, top + h + 0.1); ctx.stroke();
    }
  }
  if (s.buckle) {
    const y = s.cuff && s.top < 56 ? top + 1 : 59.4;
    ctx.strokeStyle = s.buckle; ctx.lineWidth = 0.6;
    ctx.strokeRect(l + 0.1, y - 0.7, 1.9, 1.5);
  }
  // Sole
  const sole = new window.Path2D();
  sole.moveTo(toe - 0.1, soleY); sole.lineTo(heel + 0.1, soleY); sole.lineTo(heel, GROUND); sole.lineTo(toe + 0.4, GROUND); sole.closePath();
  const sg = ctx.createLinearGradient(toe, 0, heel, 0);
  sg.addColorStop(0, tone(s.sole, 0.15)); sg.addColorStop(1, tone(s.sole, -0.3));
  ctx.fillStyle = sg; ctx.fill(sole); ink(ctx, sole, LINE * 0.9);
  if (s.cat) { // the slipper's face looks out of the toe
    for (const x of [toe + 0.9, toe + 3.1]) {
      ctx.beginPath(); ctx.moveTo(x - 0.8, 60.6); ctx.lineTo(x + 0.1, 58.7); ctx.lineTo(x + 0.95, 60.4); ctx.closePath();
      ctx.fillStyle = s.upper; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.45; ctx.stroke();
      ctx.fillStyle = s.ear; ctx.fillRect(x - 0.15, 59.6, 0.5, 0.6);
    }
    ctx.fillStyle = INK;
    ctx.fillRect(toe + 0.9, 61.4, 0.8, 0.35); ctx.fillRect(toe + 3, 61.4, 0.8, 0.35);
    ctx.fillStyle = '#e8705c'; ctx.fillRect(toe + 1.9, 61.9, 0.7, 0.45);
  }
}

function makeShoes(icon, cut) {
  const [s] = pattern(SHOES, icon);
  const ctx = layer();
  if (!ctx) return null;
  for (const foot of FEET) drawShoe(ctx, s, foot, cut === 'female');
  return { body: ctx.canvas, sandal: !!s.sandal };
}

// ---------------------------------------------------------------------------
const worn = new Map();

// cells(i) returns { canvas, data, size, box } for a sheet cell, or null while
// the sheet is loading. Result: { body, near?, far?, over? } canvases.
export function wornPiece(group, index, fit, cells) {
  const pick = outfitFor(group, index, fit);
  if (!pick || typeof window === 'undefined' || !window.Path2D) return null;
  const key = `${group}:${pick.icon}:${pick.cut}`;
  if (worn.has(key)) return worn.get(key);
  const piece = group === 'tops' ? makeTop(cells, pick.icon, pick.cut)
    : group === 'bottoms' ? makeBottom(cells, pick.icon, pick.cut)
      : makeShoes(pick.icon, pick.cut);
  if (piece) worn.set(key, piece);
  return piece;
}

export function drawWorn(ctx, canvas) {
  if (!canvas) return;
  try { ctx.drawImage(canvas, AREA.x, AREA.y, AREA.w, AREA.h); } catch (e) { /* noop */ }
}
