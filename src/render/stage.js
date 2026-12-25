// Everything between "the rules say so" and "the player sees it" for one scene:
// movement, blows in flight, particles, debris and the health bars that wait
// for them. The rules are never delayed; only what is shown is.
import { Director } from './motion.js';
import { Particles } from './particles.js';
import { Debris } from './fracture.js';
import { groundZ, scenerySprite } from './iso.js';
import { feel, richOn, rumble, WINDUP } from '../game/feel.js';

const BURSTS = {
  fire: ['ember', '255,150,50'], cold: ['spark', '170,225,255'], lightning: ['spark', '255,245,150'], radiant: ['spark', '255,245,180'],
  acid: ['chip', '130,230,90'], poison: ['smoke', '150,200,90'], necrotic: ['smoke', '110,70,160'], force: ['spark', '110,230,240'],
  psychic: ['spark', '245,130,220'], thunder: ['spark', '250,200,120'],
};

export class Stage {
  constructor() {
    this.director = new Director({
      footPlanting: feel.footPlanting !== false,
      rootMotion: feel.rootMotion !== false,
      motionWarping: feel.rootMotion !== false,
    });
    this.parts = new Particles();
    this.debris = new Debris();
    this.last = null;
    this.acted = 0;
    this.hp = new Map();       // unit id → hit points on show
    this.scenery = null;       // what stood where last frame
    this.busy = false;
    this.quality = 1;          // lowered by the frame governor
    this.director.onImpact = e => this._impact(e);
    this.director.onLand = a => { if (richOn()) this.parts.burst('dust', 5, a.x + 0.5, a.y + 0.6, a.z + 0.05, '200,190,170', 0.8); };
  }

  /**
   * One frame.
   * @param {number} now
   * @param {object} map  as iso.js wants it
   * @param {Array<object>} units  {id, x, y, down, hp}
   * @param {number} stepMs  time per tile walked
   * @param {?object} combat  its acts, popups and fx are picked up here
   */
  frame(now, map, units, stepMs, combat) {
    const dt = this.last === null ? 0 : Math.min(100, now - this.last);
    this.last = now;
    const { director } = this;
    let busy = director.tick(now);
    this._scenery(map, combat);
    if (combat) this._absorb(combat, units);
    director.observe(units.map(u => ({ id: u.id, x: u.x, y: u.y, z: groundZ(map, u.x, u.y), dead: u.down })), stepMs);
    for (const u of units) {
      const shown = this.hp.has(u.id) ? this.hp.get(u.id) : u.hp;
      const waits = director.queue.some(q => q.id === u.id);
      const next = waits ? shown : shown + (u.hp - shown) * Math.min(1, dt / 90);
      this.hp.set(u.id, Math.abs(next - u.hp) < 0.3 ? u.hp : next);
      if (next !== u.hp && Math.abs(next - u.hp) >= 0.3) busy = true;
    }
    if (this.debris.step(dt)) busy = true;
    if (richOn()) this._weather(dt, map);
    this.parts.step(dt, (x, y) => (x < 0 || y < 0 || x >= map.w || y >= map.h ? null : groundZ(map, x, y)));
    this.busy = busy || director.queue.length > 0;
  }

  // New acts swing now; what they did shows when the blow lands.
  _absorb(combat, units) {
    const { director } = this;
    const fresh = new Map();
    for (const a of combat.acts || []) {
      if (a.seq <= this.acted) continue;
      fresh.set(a.seq, a);
      director.impact(a.start, { run: () => director.strike(a.id, a.x, a.y, a.melee) });
    }
    if (fresh.size) this.acted = Math.max(...fresh.keys());
    for (const p of combat.popups || []) {
      if (director.seen.has(p)) continue;
      director.seen.add(p);
      const act = fresh.get(p.act);
      p.delay = (p.delay || 0) + (act ? act.contact : 0);
      const u = units.find(q => q.x === p.x && q.y === p.y);
      const by = act && units.find(q => q.id === act.id);
      director.impact(p.delay, { id: u && u.id, mine: !!(u && u.mine), kind: p.kind, crit: p.crit, type: p.type, x: p.x, y: p.y,
        share: u ? (p.amount || 0) / Math.max(1, u.maxHp) : 0.2, fromX: by && by.x, fromY: by && by.y });
    }
    const flying = new Set((combat.fx || []).filter(f => f.type === 'proj').map(f => f.act));
    for (const f of combat.fx || []) {
      if (director.seen.has(f)) continue;
      director.seen.add(f);
      const act = fresh.get(f.act);
      if (act) f.born += f.type !== 'proj' && flying.has(f.act) ? act.contact : act.start + WINDUP;
    }
  }

  _impact(e) {
    if (e.kind !== 'dmg') return;
    rumble(e.crit ? 1 : e.mine ? 0.7 : 0.3, e.crit ? 180 : e.mine ? 110 : 45);
    if (!richOn()) return;
    const [kind, color] = BURSTS[e.type] || ['chip', e.id ? '190,30,30' : '170,150,120'];
    const dx = e.x - (e.fromX ?? e.x), dy = e.y - (e.fromY ?? e.y), d = Math.hypot(dx, dy) || 1;
    const z = (this.director.get(e.id) || { z: 0 }).z + 0.9;
    this.parts.burst(kind, Math.round((e.crit ? 22 : 11) * this.quality), e.x + 0.5, e.y + 0.5, z, color, 1.3, { x: dx / d * 0.6, y: dy / d * 0.6 });
  }

  // Scenery that was here last frame and is not now has been destroyed.
  _scenery(map, combat) {
    const now = map.grid.map(row => row.map(t => t.obstacle));
    const { scenery } = this;
    this.scenery = now;
    if (!scenery || !combat) return;
    const act = (combat.acts || []).filter(a => a.seq > this.acted).pop();
    scenery.forEach((row, y) => row.forEach((id, x) => {
      if (!id || now[y][x] || map.sight(x, y) !== 'clear') return;
      const sp = scenerySprite(map, id);
      if (sp) this.debris.add(sp.img, x, y, groundZ(map, x, y), sp.w, sp.h, sp.foot, act ? act.contact : 0);
      if (sp && richOn()) this.director.impact(act ? act.contact : 0, { run: () => this.parts.burst('dust', 10, x + 0.5, y + 0.5, groundZ(map, x, y) + 0.3, '190,175,150', 1) });
    }));
  }

  _weather(dt, map) {
    const { parts } = this;
    const any = () => ({ x: Math.random() * map.w, y: Math.random() * map.h });
    const open = (p) => map.sight(Math.floor(p.x), Math.floor(p.y)) === 'clear';
    const [kind, color, rate] = map.theme.mood.air;
    parts.drift(dt, rate * this.quality, () => {
      const p = any();
      if (!open(p)) return;
      const z = groundZ(map, Math.floor(p.x), Math.floor(p.y));
      parts.add(kind, p.x, p.y, z + (['snow', 'leaf', 'ash'].includes(kind) ? 5 : 0.1 + Math.random() * 1.5), color);
    });
    // fires and lava throw sparks and smoke
    map.grid.forEach((row, y) => row.forEach((t, x) => {
      const hot = t.hazard === 'fire' || t.obstacle === 'brazier' || t.obstacle === 'hearth' ? 1.6 : t.hazard === 'lava' || t.obstacle === 'rift' ? 0.35 : 0;
      if (!hot || Math.random() > hot * this.quality * dt / 1000 || map.sight(x, y) !== 'clear') return;
      const z = groundZ(map, x, y) + (t.obstacle && t.obstacle !== 'rift' ? 1.6 : 0.2);
      const at = [x + 0.3 + Math.random() * 0.4, y + 0.3 + Math.random() * 0.4];
      parts.add('ember', ...at, z, '255,150,50');
      if (hot > 1 && Math.random() < 0.5) parts.add('smoke', ...at, z + 0.5, '70,65,75');
    }));
  }
}

/**
 * Keeps drawing inside its time budget. Feed it the cost of each frame; it
 * thins out particles, then slows idle animation, and recovers when it can.
 */
export class Governor {
  constructor(budget = 9) { this.budget = budget; this.avg = 0; this.gap = 16; this.level = 0; this.n = 0; this.pace = 0; }

  /** @returns {number} level 0 (everything) … 2 (least) */
  add(ms, gap) {
    this.avg += (Math.min(ms, this.budget * 5) - this.avg) * 0.08; // one stall is not a trend
    if (gap < 250) this.gap += (gap - this.gap) * 0.08;
    if (++this.n < 60) return this.level;
    this.n = 0;
    if (this.avg > this.budget * 1.25 && this.level < 2) this.level++;
    else if (this.avg < this.budget * 0.6 && this.level > 0) this.level--;
    return this.level;
  }

  get quality() { return [1, 0.5, 0.2][this.level]; }

  /**
   * Painting happens after the script is done, out of its sight, and frames
   * that cannot be painted in time pile up until the page freezes. So now and
   * then one is timed to the end, and the rest are spread out to suit.
   */
  painted(ms) { this.pace = ms > 10 ? Math.min(400, ms * 1.4) : 0; }

  /** ms between frames when nothing much is happening */
  get idleGap() { return feel.effects === 'light' ? 66 : [33, 50, 100][this.level]; }
}
