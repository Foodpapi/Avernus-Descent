// Player-facing feel settings, plus the ways the game can shake a hand.
import { clamp } from '../rng.js';

export const WINDUP = 150; // ms of drawing back before a blow

// When the blow of an act that begins `start` ms from now is seen to land.
export function contactDelay(start, flight) { return start + WINDUP + flight; }

const KEY = 'avernus_feel';
const LEVELS = ['full', 'light', 'off'];

function canAnimate() {
  // jsdom has no matchMedia: tests see a still, synchronous game.
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

const calm = canAnimate() && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const feel = { effects: calm ? 'off' : 'full', shake: !calm, rumble: true, follow: true, stats: false };
try { Object.assign(feel, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* first run, or storage is blocked */ }
if (!LEVELS.includes(feel.effects)) feel.effects = 'full';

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
