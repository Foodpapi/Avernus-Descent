// How figures move. The rules engine only ever says "you are on this tile now"
// or "this many hit points"; the Director watches those facts change and acts
// them out: walking, winding up, striking, flinching, dodging, falling.
//
// Each figure runs a small state machine. Locomotion blends from idle to walk
// by speed; one action clip plays over it, faded in and out by weight. Springs
// add the follow-through. The result is a pose for the jointed paper-doll in
// rig.js. Pure bookkeeping: no canvas here, and time is passed in.

import { WINDUP } from '../game/feel.js';

const CLIPS = { attack: 470, cast: 520, hit: 340, dodge: 380, die: 620 };
const HOP_MIN = 0.3;            // height change that needs a jump, not a step

const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/** Blend two scalar animation channels (the 1D blend-space operation). */
export function blend(a, b, weight) { return mix(a, b, clamp01(weight)); }

/** Blend matching numeric pose channels while leaving metadata untouched. */
export function blendPoses(a, b, weight) {
  const t = clamp01(weight), out = { ...a };
  for (const key of Object.keys(b)) {
    if (typeof b[key] === 'number' && typeof a[key] === 'number') out[key] = blend(a[key], b[key], t);
  }
  return out;
}

// Shortest-path fade so that clips never pop in or out.
export function clipWeight(t, dur, fadeIn = 60, fadeOut = 120) {
  return smooth(t / fadeIn) * smooth((dur - t) / fadeOut);
}

// Attack travel over the clip: drawn back, thrown forward, eased home. 1 = contact.
export function strikeCurve(t) {
  if (t < WINDUP * 0.7) return -0.22 * smooth(t / (WINDUP * 0.7));
  if (t < WINDUP) { const p = (t - WINDUP * 0.7) / (WINDUP * 0.3); return mix(-0.22, 1, p * p); }
  return 1 - smooth((t - WINDUP - 50) / (CLIPS.attack - WINDUP - 50));
}

/**
 * A two-phase foot cycle in root-local units. During stance the foot travels
 * backwards relative to the moving root (so its world position stays planted);
 * during swing it lifts and reaches forward again. The two legs are half a
 * cycle apart. This is a 2D foot-planting approximation, not a physics sim.
 */
export function plantedLegCycle(progress, phase = 0, stride = 0.12) {
  const p = ((progress + phase) % 1 + 1) % 1, stance = 0.62;
  if (p < stance) return { fwd: stride * (0.5 - p / stance), lift: 0, planted: true };
  const q = (p - stance) / (1 - stance);
  return { fwd: -stride / 2 + stride * smooth(q), lift: Math.sin(q * Math.PI) * 0.065, planted: false };
}

function spring(s, dt, stiff, damp) {
  // small fixed steps keep it stable after a long frame
  for (let left = dt / 1000; left > 0; left -= 0.008) {
    const h = Math.min(0.008, left);
    s.v += (-stiff * s.p - damp * s.v) * h;
    s.p += s.v * h;
  }
}

export class Director {
  constructor({ footPlanting = true, rootMotion = true, motionWarping = true } = {}) {
    this.footPlanting = footPlanting;
    this.rootMotion = rootMotion;
    this.motionWarping = motionWarping;
    this.time = 0;       // runs slow or stops during a hit stop
    this.last = null;
    this.freeze = 0;
    this.trauma = 0;     // screen shake energy
    this.actors = new Map();
    this.queue = [];     // blows on their way: {at, ...}
    this.onImpact = null;
    this.onLand = null;
    this.seen = new WeakSet();
  }

  /** @returns {boolean} true while something is mid-action */
  tick(now) {
    let dt = this.last === null ? 0 : Math.min(60, Math.max(0, now - this.last));
    this.last = now;
    this.trauma = Math.max(0, this.trauma - dt / 420);
    if (this.freeze > 0) { this.freeze -= dt; dt = 0; }
    this.time += dt;
    for (const e of this.queue.filter(q => q.at <= this.time)) {
      this.queue.splice(this.queue.indexOf(e), 1);
      this._land(e);
    }
    let busy = this.freeze > 0 || this.trauma > 0 || this.queue.length > 0;
    for (const a of this.actors.values()) {
      if (a.move && this.time >= a.move.t0 + a.move.dur) {
        const m = a.move;
        a.move = null;
        a.stopAt = this.time;
        if (m.hop) { a.squash.v -= 2.6; if (this.onLand) this.onLand(a); }
      }
      if (a.clip && this.time >= a.clip.t0 + CLIPS[a.clip.name]) a.clip = null;
      if (dt) { spring(a.squash, dt, 320, 17); spring(a.sway, dt, 150, 9); }
      if (a.move || a.clip || Math.abs(a.squash.v) > 0.05 || Math.abs(a.sway.v) > 0.05) busy = true;
    }
    return busy;
  }

  /**
   * Tell the director where everyone is according to the rules.
   * @param {Array<{id:string,x:number,y:number,z:number,dead:boolean}>} list
   * @param {number} stepMs how long one tile of walking takes
   */
  observe(list, stepMs) {
    const here = new Set();
    for (const u of list) {
      here.add(u.id);
      let a = this.actors.get(u.id);
      if (!a) {
        a = { id: u.id, x: u.x, y: u.y, z: u.z, dead: u.dead, face: 1, move: null, clip: null, stopAt: -1e4, walked: 0,
          squash: { p: 0, v: 0 }, sway: { p: 0, v: 0 }, phase: (this.actors.size * 1.7) % 6.28 };
        this.actors.set(u.id, a);
        continue;
      }
      if (a.x !== u.x || a.y !== u.y) {
        const at = this.place(a);
        const far = Math.max(Math.abs(u.x - at.x), Math.abs(u.y - at.y));
        const dir = Math.sign((u.x - at.x) - (u.y - at.y));
        if (far < 2.6 && stepMs > 0) {
          const hop = Math.abs(u.z - at.z) > HOP_MIN;
          a.move = { x: at.x, y: at.y, z: at.z, t0: this.time, dur: stepMs * Math.max(1, Math.min(1.6, far)), hop, dir };
          a.sway.v -= dir * 1.1;
        } else a.move = null; // teleported
        if (dir) a.face = dir;
      } else if (a.z !== u.z && !a.move) {
        a.move = { x: a.x, y: a.y, z: a.z, t0: this.time, dur: 200, hop: true, dir: 0 };
      }
      a.x = u.x; a.y = u.y; a.z = u.z;
      if (u.dead && !a.dead) {
        if (this.queue.some(q => q.id === a.id)) continue; // stay up until the blow lands
        this.play(a.id, 'die');
      }
      a.dead = u.dead;
    }
    for (const id of this.actors.keys()) if (!here.has(id)) this.actors.delete(id);
  }

  play(id, name, extra) {
    const a = this.actors.get(id);
    if (!a) return;
    // dying outranks everything; a flinch never cuts off your own swing
    if (a.clip && a.clip.name === 'die') return;
    if (name === 'hit' && a.clip && a.clip.name === 'attack') { a.sway.v += 2; return; }
    a.clip = { name, t0: this.time, ...extra };
  }

  /** Aim an action at a tile. The motion is warped so contact is made there. */
  strike(id, x, y, melee) {
    const a = this.actors.get(id);
    if (!a) return;
    const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy) || 1;
    const turn = Math.sign(dx - dy);
    if (turn) a.face = turn;
    const reach = melee ? Math.max(0.25, d - 0.62) : -0.1;
    this.play(id, melee ? 'attack' : 'cast', { dx: dx / d * reach, dy: dy / d * reach });
  }

  get(id) { return this.actors.get(id); }

  /** A blow that lands `delay` ms from now. */
  impact(delay, e) { this.queue.push({ ...e, at: this.time + delay }); }

  _land(e) {
    if (e.run) { e.run(); return; }
    const a = this.actors.get(e.id);
    if (a) {
      const dx = a.x - (e.fromX ?? a.x), dy = a.y - (e.fromY ?? a.y), d = Math.hypot(dx, dy) || 1;
      if (e.kind === 'miss') this.play(e.id, 'dodge', { dx: -dy / d * 0.24, dy: dx / d * 0.24 });
      else if (e.kind === 'dmg') {
        const push = e.crit ? 0.26 : 0.14;
        this.play(e.id, 'hit', { dx: dx / d * push, dy: dy / d * push });
        a.squash.v -= e.crit ? 4 : 2.4;
        a.sway.v += Math.sign(dx - dy || 1) * (e.crit ? 5 : 3);
        this.freeze = e.crit ? 110 : 55;
        this.trauma = Math.min(1, this.trauma + (e.crit ? 0.65 : Math.min(0.45, 0.16 + (e.share || 0) * 0.6)));
      }
    }
    if (this.onImpact) this.onImpact(e);
  }

  /** Pixels to push the picture by, in design px. */
  shake() {
    const k = this.trauma * this.trauma * 7, t = (this.last || 0) / 1000;
    return { x: k * Math.sin(t * 71), y: k * Math.sin(t * 93 + 2) * 0.7 };
  }

  place(a) {
    const m = a.move;
    if (!m) return { x: a.x, y: a.y, z: a.z };
    const p = clamp01((this.time - m.t0) / m.dur);
    const q = m.hop ? smooth(p) : p;
    // a jump clears the higher of the two floors and comes down on its feet
    const arc = m.hop ? Math.sin(Math.PI * p) * (0.45 + Math.abs(a.z - m.z) * 0.25) : 0;
    return { x: mix(m.x, a.x, q), y: mix(m.y, a.y, q), z: mix(m.z, a.z, m.hop ? smooth(p * 1.25) : q) + arc };
  }

  /**
   * @returns {{state:string, x:number,y:number,z:number, tx:number,ty:number, lean:number, bend:number,
   *   sx:number, sy:number, rot:number, legs:?Array<{fwd:number,lift:number}>, face:number, fall:number}}
   *   x,y,z place the feet; tx,ty is the tile to draw it with; lengths are fractions of body height
   */
  pose(id) {
    const a = this.actors.get(id);
    if (!a) return null;
    const at = this.place(a), m = a.move, t = this.time;
    const pose = { state: 'idle', ...at, tx: a.x, ty: a.y, rootX: at.x, rootY: at.y, rootZ: at.z,
      lean: 0, bend: 0, sx: 1, sy: 1, rot: 0, legs: null, face: a.face, fall: 0,
      footPlanting: this.footPlanting, rootMotion: this.rootMotion };
    if (m && m.x + m.y > a.x + a.y) { pose.tx = Math.round(m.x); pose.ty = Math.round(m.y); } // nearer tile hides less

    // locomotion: speed 0..1 blends idle into walk; it lingers a moment between steps
    const speed = m ? 1 : 1 - smooth((t - a.stopAt) / 130);
    const breath = Math.sin(t / 620 + a.phase);
    pose.sy += breath * 0.013 * (1 - speed);
    pose.bend += Math.sin(t / 900 + a.phase) * 0.008 * (1 - speed);
    if (speed > 0) {
      pose.state = m && m.hop ? 'jump' : 'walk';
      const cycle = (at.x + at.y) * Math.PI;
      const swing = Math.sin(cycle) * speed;
      if (m && m.hop) pose.legs = [{ fwd: 0.03, lift: 0.07 }, { fwd: -0.04, lift: 0.04 }];
      else if (this.footPlanting && m) {
        const progress = clamp01((t - m.t0) / m.dur), turn = m.dir || a.face;
        pose.legs = [0, 1].map(i => {
          const foot = plantedLegCycle(progress, i * 0.5);
          return { fwd: foot.fwd * turn, lift: foot.lift, planted: foot.planted };
        });
        pose.z += Math.abs(Math.sin(cycle)) * 0.09 * speed;
      } else {
        pose.legs = [{ fwd: swing * 0.06, lift: Math.max(0, Math.cos(cycle)) * 0.055 * speed }, { fwd: -swing * 0.06, lift: Math.max(0, -Math.cos(cycle)) * 0.055 * speed }];
        pose.z += Math.abs(Math.sin(cycle)) * 0.09 * speed;
      }
      pose.lean += (m ? m.dir : a.face) * 0.05 * speed;
    }

    const c = a.clip;
    if (c) {
      const age = t - c.t0, w = clipWeight(age, CLIPS[c.name]);
      pose.state = c.name;
      if (c.name === 'attack') {
        const k = strikeCurve(age);
        if (this.rootMotion && this.motionWarping) { pose.x += c.dx * k; pose.y += c.dy * k; }
        pose.lean += a.face * k * 0.2; pose.bend += a.face * k * 0.1;
        pose.sy -= (k < 0 ? -k * 0.45 : k * 0.05) * w;
        pose.legs = [{ fwd: a.face * Math.max(0, k) * 0.09, lift: 0 }, { fwd: -a.face * Math.max(0, k) * 0.07, lift: Math.max(0, k) * 0.03 }];
      } else if (c.name === 'cast') {
        const k = strikeCurve(age);
        if (this.rootMotion && this.motionWarping) { pose.x += c.dx * Math.max(0, k); pose.y += c.dy * Math.max(0, k); }
        pose.lean += a.face * k * 0.1; pose.sy += (k < 0 ? k * 0.3 : k * 0.07) * w;
      } else if (c.name === 'hit' || c.name === 'dodge') {
        const k = Math.sin(Math.PI * clamp01(age / CLIPS[c.name]) ** 0.6) * w;
        pose.x += c.dx * k; pose.y += c.dy * k;
        pose.lean += Math.sign(c.dx - c.dy || 1) * k * (c.name === 'hit' ? 0.14 : 0.1);
      } else if (c.name === 'die') {
        pose.fall = clamp01(age / CLIPS.die) ** 2;
      }
    }
    if (a.dead && !c) { pose.state = 'dead'; pose.fall = 1; }
    if (pose.fall) { pose.rot = -a.face * 1.35 * pose.fall; pose.legs = null; pose.lean = pose.bend = 0; }

    // soft body: squash and stretch keep volume, the head trails behind
    const sq = Math.max(-0.22, Math.min(0.22, a.squash.p));
    pose.sy *= 1 + sq; pose.sx *= 1 - sq * 0.7;
    pose.bend += Math.max(-0.2, Math.min(0.2, a.sway.p));
    return pose;
  }
}
