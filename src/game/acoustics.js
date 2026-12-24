// How a place sounds, and how a sound changes on its way to the listener.
import { clamp } from '../rng.js';

// seconds: length of the echo · bright: 0 (soft furnishings) … 1 (bare stone)
// wet: how much of each sound echoes · pre: gap before the first echo, in s
export const ROOMS = {
  hall: { seconds: 2.4, bright: 0.55, wet: 0.5, pre: 0.02 },
  ruin: { seconds: 1.5, bright: 0.6, wet: 0.3, pre: 0.025 },
  canyon: { seconds: 2, bright: 0.45, wet: 0.32, pre: 0.09 },
  cavern: { seconds: 3, bright: 0.3, wet: 0.45, pre: 0.05 },
  wood: { seconds: 0.45, bright: 0.35, wet: 0.3, pre: 0.006 },
  street: { seconds: 0.8, bright: 0.5, wet: 0.2, pre: 0.03 },
  forest: { seconds: 0.7, bright: 0.12, wet: 0.12, pre: 0.03 },
  open: { seconds: 0.4, bright: 0.2, wet: 0.06, pre: 0.04 },
};

/**
 * Impulse response for a ConvolverNode: decaying noise whose treble dies first,
 * because walls and air soak up high notes sooner. Left and right differ.
 * @returns {?Float32Array[]} two channels
 */
export function impulse(name, rate, rand = Math.random) {
  const r = ROOMS[name];
  if (!r) return null;
  const n = Math.max(1, Math.floor(r.seconds * rate)), skip = Math.floor(r.pre * rate);
  return [0, 1].map(() => {
    const out = new Float32Array(n);
    let low = 0, power = 0;
    for (let i = skip; i < n; i++) {
      const t = (i - skip) / (n - skip);
      const k = clamp(r.bright * (1 - t) ** 2 + 0.03, 0.03, 1);
      low += k * ((rand() * 2 - 1) - low);
      out[i] = low * Math.exp(-6.9 * t); // -60 dB at the end
      power += out[i] * out[i];
    }
    const scale = 1 / Math.sqrt(power || 1);
    for (let i = 0; i < n; i++) out[i] *= scale;
    return out;
  });
}

/**
 * What reaches the listener.
 * @param {number} side  where the source is across the screen, -1 left … 1 right
 * @param {number} dist  tiles away
 * @param {boolean} blocked  something solid stands in between
 * @returns {{pan:number, gain:number, cutoff:number, wet:number}} cutoff in Hz
 */
export function hear(side, dist, blocked, roomName) {
  const room = ROOMS[roomName];
  return {
    pan: clamp(side, -1, 1) * 0.75,
    gain: (blocked ? 0.65 : 1) / (1 + Math.max(0, dist - 1) * 0.07),
    cutoff: Math.min(20000 * Math.exp(-dist * 0.06), blocked ? 1100 : 20000),
    // echoes fill the room evenly, so far sounds are mostly echo
    wet: room ? room.wet * (blocked ? 1.4 : 1) * (1 + dist * 0.05) : 0,
  };
}
