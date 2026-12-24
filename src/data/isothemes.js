// How each place is dressed in the isometric view. Names refer to the faces
// and props in src/render/isoart.js.
//   tops   one per entry of the location's `ground` colours
//   side   block sides below a ledge; `rest` repeats under the first course
//   wall   {top, side} of the border and of any wall inside the map
//   high   tops used on raised ground (defaults to `tops`)
//   water  pool surface · sky  backdrop [centre, edge]
//   props  which prop stands in for an obstacle (added to COMMON_PROPS)
export const COMMON_PROPS = {
  tree: 'tree', bush: 'bush', barrel: 'barrel', house: 'house', table: 'table',
  pillar: 'pillar', brazier: 'brazier', hearth: 'firepit', stump: 'stump', log: 'logs',
};

// Light and air of each place.
//   shade  how dark shadows are, 0..1 (indoors little sun gets in)
//   air    what drifts about: [particle kind, colour, how many per second]
//   room   its echo, from src/game/acoustics.js
export const MOODS = {
  mountain_pass: { shade: 0.34, air: ['snow', '255,255,255', 14], room: 'canyon' },
  tavern: { shade: 0.3, air: ['mote', '255,210,140', 4], room: 'wood' },
  ship: { shade: 0.38, air: ['spray', '200,235,255', 0], room: 'open' },
  town: { shade: 0.38, air: ['ember', '255,140,60', 2], room: 'street' },
  forest: { shade: 0.4, air: ['leaf', '150,190,80', 3], room: 'forest' },
  dungeon: { shade: 0.36, air: ['mote', '170,180,220', 4], room: 'hall' },
  ruins: { shade: 0.4, air: ['mote', '255,235,180', 5], room: 'ruin' },
  fey: { shade: 0.36, air: ['mote', '190,150,255', 9], room: 'forest' },
  avernus: { shade: 0.36, air: ['ember', '255,120,40', 12], room: 'cavern' },
  'walk-hub': { shade: 0.36, air: ['mote', '200,190,255', 4], room: 'street' },
  'walk-camp': { shade: 0.4, air: ['ember', '255,150,60', 4], room: 'forest' },
  'walk-town': { shade: 0.38, air: ['mote', '255,235,190', 3], room: 'street' },
};

export const ISO_THEMES = {
  mountain_pass: { tops: ['snow1', 'snow2', 'snow3'], side: 'snow', rest: 'block', wall: { top: 'snow1', side: 'block' }, water: 'pool', sky: ['#5d7890', '#1b2733'] },
  tavern: { tops: ['plank1', 'plank2', 'plank1'], side: 'wood', wall: { top: 'plank2', side: 'inn', rest: 'innlow' }, water: 'deep', sky: ['#4a3426', '#130d0a'] },
  ship: { tops: ['plank1', 'plank2', 'plank2'], side: 'wood', wall: { top: 'plank1', side: 'wood' }, water: 'deep', sky: ['#1f5f78', '#08202c'] },
  town: { tops: ['pave1', 'pave2', 'pave1'], side: 'block', wall: { top: 'brickcap', side: 'brick' }, water: 'pool', sky: ['#6b4436', '#1a1012'] },
  forest: { tops: ['grass1', 'grass2', 'grass1'], side: 'dirt', wall: { top: 'hedgetop', side: 'hedge' }, water: 'deep', sky: ['#33563f', '#0c1712'] },
  dungeon: { tops: ['slate1', 'slate2', 'slate1'], side: 'stone', wall: { top: 'basalt', side: 'stone' }, water: 'deep', sky: ['#2c2c40', '#0a0a12'] },
  ruins: { tops: ['flag1', 'flag2', 'mosspath'], side: 'sand', rest: 'block', wall: { top: 'palace2', side: 'block' }, water: 'pool', sky: ['#6d6248', '#1c1810'] },
  fey: { tops: ['grass2', 'grass2', 'flowers'], side: 'grass', wall: { top: 'hedgetop', side: 'bluehedge' }, water: 'pool', sky: ['#4a3f78', '#120f26'], props: { tree: 'tree_blue', bush: 'tree_small' } },
  avernus: { tops: ['hell1', 'hell2', 'hell1'], side: 'hell', wall: { top: 'ash1', side: 'basalt' }, water: 'deep', sky: ['#6b1f12', '#170506'] },
  // walkable scenes
  'walk-hub': { tops: ['flag1', 'flag2', 'flag1'], side: 'sand', wall: { top: 'palace2', side: 'trim', rest: 'block' }, sky: ['#4b5578', '#12152a'], props: { house: 'house_purple' } },
  'walk-camp': { tops: ['grass2', 'grass1', 'grass2'], side: 'dirt', wall: { top: 'hedgetop', side: 'hedge' }, sky: ['#2a3a52', '#0a0f1a'], props: { tree: 'tree_orange' } },
  'walk-town': { tops: ['pave1', 'pave2', 'pave2'], side: 'block', wall: { top: 'brickcap', side: 'brick' }, sky: ['#50708c', '#141d2a'] },
};

for (const id in ISO_THEMES) ISO_THEMES[id].mood = MOODS[id];

export function isoTheme(id) {
  return ISO_THEMES[id] || ISO_THEMES.dungeon;
}
