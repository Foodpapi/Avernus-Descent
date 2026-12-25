// Player-facing feel settings, plus the ways the game can shake a hand.
import { clamp } from '../rng.js';

export const WINDUP = 150; // ms of drawing back before a blow

// When the blow of an act that begins `start` ms from now is seen to land.
export function contactDelay(start, flight) { return start + WINDUP + flight; }

const KEY = 'avernus_feel';
const LEVELS = ['full', 'light', 'off'];
const SCALES = ['auto', '1', '0.75', '0.5'];
const GRADES = ['natural', 'warm', 'cool', 'vivid'];
const TONES = ['sdr', 'aces', 'reinhard'];
const TEXTURE_FILTERS = ['auto', 'smooth', 'pixel'];

const DEFAULTS = {
  effects: 'full', shake: true, rumble: true, follow: true, stats: false,
  // Canvas resolution and optional post effects are deliberately separate
  // from the movement/effects preset so Low can stay responsive on old phones.
  renderScale: 'auto', grade: 'natural', tone: 'sdr', motionBlur: false, textureFilter: 'auto',
  hrtf: true, footPlanting: true, rootMotion: true, inputBuffer: true,
};

function canAnimate() {
  // jsdom has no matchMedia: tests see a still, synchronous game.
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

const calm = canAnimate() && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const feel = { ...DEFAULTS, effects: calm ? 'off' : 'full', shake: !calm };
try { Object.assign(feel, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* first run, or storage is blocked */ }
if (!LEVELS.includes(feel.effects)) feel.effects = 'full';
if (!SCALES.includes(String(feel.renderScale))) feel.renderScale = 'auto';
feel.renderScale = String(feel.renderScale);
if (!GRADES.includes(feel.grade)) feel.grade = 'natural';
if (!TONES.includes(feel.tone)) feel.tone = 'sdr';
if (!TEXTURE_FILTERS.includes(feel.textureFilter)) feel.textureFilter = 'auto';
for (const key of ['shake', 'rumble', 'follow', 'stats', 'motionBlur', 'hrtf', 'footPlanting', 'rootMotion', 'inputBuffer']) {
  if (typeof feel[key] !== 'boolean') feel[key] = DEFAULTS[key];
}

/** Effective backing-store multiplier for a governor quality level. */
export function getRenderScale(level = 0) {
  if (feel.renderScale !== 'auto') return Number(feel.renderScale) || 1;
  return [1, 0.85, 0.7][Math.max(0, Math.min(2, level))] || 1;
}

const watchers = new Set();
export function onFeelChanged(fn) { watchers.add(fn); }

export function setFeel(name, value) {
  feel[name] = value;
  try { localStorage.setItem(KEY, JSON.stringify(feel)); } catch (e) { /* storage is blocked */ }
  for (const fn of watchers) fn();
}

export function motionOn() { return canAnimate() && feel.effects !== 'off'; }
export function richOn() { return canAnimate() && feel.effects === 'full'; }

/** Buzz the phone and any connected gamepad. strength 0..1, ms = length. */
export function rumble(strength, ms) {
  if (!feel.rumble || !motionOn()) return;
  const power = clamp(strength, 0, 1);
  try {
    if (navigator.vibrate) navigator.vibrate(Math.round(ms * (0.4 + power * 0.6)));
    for (const pad of navigator.getGamepads ? navigator.getGamepads() : []) {
      const motor = pad && pad.vibrationActuator;
      if (motor && motor.playEffect) {
        motor.playEffect('dual-rumble', { duration: ms, strongMagnitude: power, weakMagnitude: power * 0.6 }).catch(() => {});
      }
    }
  } catch (e) { /* blocked until the first tap */ }
}
