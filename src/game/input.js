// Small, deterministic input helpers for a turn-based / tile-movement game.
// A press is remembered for a short grace period instead of being lost while
// the previous tile or animation is finishing. This is the 2D-game equivalent
// of input buffering and coyote time; it never changes when a rule resolves.

const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());

export const INPUT_BUFFER_MS = 220;
export const COMBAT_BUFFER_MS = 350;

export class InputBuffer {
  constructor(ttl = INPUT_BUFFER_MS) {
    this.ttl = Math.max(0, ttl);
    this.entries = new Map();
  }

  /** Remember one action. Later presses of the same action replace older ones. */
  press(action, at = now(), data = {}) {
    this.entries.set(action, { at, data });
    return this.entries.get(action);
  }

  /** Return and remove a live press, or null when it is absent/expired. */
  consume(action, at = now()) {
    const entry = this.entries.get(action);
    if (!entry) return null;
    this.entries.delete(action);
    if (at - entry.at > this.ttl) return null;
    return { ...entry.data, at: entry.at };
  }

  /** Inspect without consuming; useful for input diagnostics. */
  peek(action, at = now()) {
    const entry = this.entries.get(action);
    if (!entry || at - entry.at > this.ttl) return null;
    return { ...entry.data, at: entry.at };
  }

  clear(action) {
    if (action === undefined) this.entries.clear();
    else this.entries.delete(action);
  }

  get size() { return this.entries.size; }
}

/**
 * A short grace window after the last valid interaction. Used for things such
 * as talking to an NPC just after walking past them. It is deliberately not a
 * platformer jump: combat and movement remain tile/turn based.
 */
export function coyoteActive(lastAt, at = now(), windowMs = 220) {
  return Number.isFinite(lastAt) && at - lastAt >= 0 && at - lastAt <= windowMs;
}
