// Regression tests for the 2D presentation pass: input grace, rig math,
// colour/LUTs, culling, atmospheric density and spatial-audio metadata.
import assert from 'node:assert/strict';

const { InputBuffer, coyoteActive, INPUT_BUFFER_MS } = await import('../src/game/input.js');
const { Director, plantedLegCycle, blendPoses } = await import('../src/render/motion.js');
const { solveTwoBone, sampleSpline } = await import('../src/render/rig.js');
const { makeLut, applyLut, acesToneMap, pqEncode, hlgEncode } = await import('../src/render/color.js');
const { pointInView, rectInView } = await import('../src/render/culling.js');
const { densityAt, drawMist } = await import('../src/render/atmosphere.js');
const { materialForTile, materialResponse, normalizeMaterial } = await import('../src/render/material.js');
const { hear, impulse, EARLY_REFLECTIONS } = await import('../src/game/acoustics.js');
const { feel, setFeel, getRenderScale } = await import('../src/game/feel.js');

const step = (message) => console.log('✔', message);

// Input buffering is short-lived, consumable once, and never resolves a rule.
{
  const buffer = new InputBuffer(INPUT_BUFFER_MS);
  buffer.press('move', 100, { x: 2, y: 3 });
  assert.deepEqual(buffer.consume('move', 150), { x: 2, y: 3, at: 100 });
  assert.equal(buffer.consume('move', 150), null);
  buffer.press('move', 200, { x: 4 });
  assert.equal(buffer.consume('move', 200 + INPUT_BUFFER_MS + 1), null);
  assert.equal(buffer.size, 0);
  assert.equal(coyoteActive(100, 150, 100), true);
  assert.equal(coyoteActive(100, 201, 100), false);
  step('input buffering expires and is consumed once');
}

// Foot planting keeps a stance foot fixed in world space while the root moves.
{
  const stride = 0.12, stance = 0.62;
  const a = plantedLegCycle(0.1), b = plantedLegCycle(0.2);
  const rootA = stride * 0.1 / stance, rootB = stride * 0.2 / stance;
  assert.ok(Math.abs((rootA + a.fwd) - (rootB + b.fwd)) < 1e-9);
  assert.equal(a.planted, true);
  assert.ok(plantedLegCycle(0.8).lift > 0);
  const d = new Director({ footPlanting: false, rootMotion: false });
  d.observe([{ id: 'a', x: 0, y: 0, z: 0, dead: false }], 100);
  d.observe([{ id: 'a', x: 1, y: 0, z: 0, dead: false }], 100);
  d.tick(50);
  assert.equal(d.pose('a').rootMotion, false);
  assert.deepEqual(blendPoses({ x: 0, y: 4, label: 'a' }, { x: 10, y: 8, label: 'b' }, 0.5), { x: 5, y: 6, label: 'a' });
  step('foot planting, root-motion controls and blend spaces');
}

// General 2D IK and spline controls stay in their coordinate space.
{
  const joint = solveTwoBone({ x: 0, y: 0 }, { x: 6, y: 0 }, 5, 5, 1);
  assert.ok(Math.abs(Math.hypot(joint.x, joint.y) - 5) < 1e-9);
  assert.ok(Math.abs(Math.hypot(6 - joint.x, joint.y) - 5) < 1e-9);
  const curve = sampleSpline([{ x: 0, y: 0 }, { x: 5, y: 10 }, { x: 10, y: 0 }], 0.5);
  assert.ok(Math.abs(curve.x - 5) < 1e-9 && curve.y > 0);
  step('two-bone IK and spline controls');
}

// LUTs preserve alpha, identity is exact, and tone curves stay bounded.
{
  const identity = makeLut('natural', 'sdr');
  const pixels = new Uint8ClampedArray([0, 127, 255, 77, 255, 0, 127, 200]);
  applyLut(pixels, identity);
  assert.deepEqual([...pixels], [0, 127, 255, 77, 255, 0, 127, 200]);
  const warm = makeLut('warm');
  assert.ok(warm[255 * 3] >= warm[255 * 3 + 2]);
  assert.ok(acesToneMap(100) <= 1 && acesToneMap(0) === 0);
  assert.ok(pqEncode(1) > 0.99 && hlgEncode(1) > 0.99);
  step('colour grading LUTs and SDR tone curves');
}

// View culling includes overhang but rejects disjoint rectangles.
{
  const view = { cw: 100, ch: 80 };
  assert.equal(pointInView(view, { x: -5, y: 20 }, 10), true);
  assert.equal(pointInView(view, { x: -20, y: 20 }, 10), false);
  assert.equal(rectInView(view, 90, 70, 20, 20), true);
  assert.equal(rectInView(view, 200, 200, 20, 20), false);
  step('view-frustum and shadow culling');
}

// Atmospheric density falls with height and the canvas helper is safe.
{
  assert.ok(densityAt(2, 1) < densityAt(0, 1));
  assert.equal(densityAt(100, 1) >= 0, true);
  const gradient = { addColorStop() {} };
  const ctx = {
    save() {}, restore() {}, beginPath() {}, ellipse() {}, fill() {},
    createRadialGradient() { return gradient; },
  };
  drawMist(ctx, { x: 10, y: 20 }, { view: { s: 1 }, color: '200,210,220', time: 1 });
  step('height-aware layered fog');
}

// A small 2D material response preserves the primary lobe energy and exposes
// optional metallic/roughness/sheen/clearcoat/anisotropy metadata.
{
  const water = materialForTile({ hazard: 'water' });
  assert.ok(water && water.clearcoat > 0 && water.anisotropy > 0);
  const metal = materialResponse(normalizeMaterial({ metallic: 1, roughness: 0.2 }), { sun: 1, sky: 1 });
  assert.ok(metal.diffuse.every(v => v === 0));
  assert.ok(metal.specular.every(v => v >= 0 && v <= 1));
  const dielectric = materialResponse(normalizeMaterial({ metallic: 0, roughness: 0.4 }), { sun: 1, sky: 1 });
  assert.ok(dielectric.diffuse.every((v, i) => v + dielectric.specular[i] <= dielectric.incoming + 1e-9));
  assert.equal(materialForTile({}), null);
  step('2D material response and energy-aware lobes');
}

// Spatial metadata carries room/HRTF information and early reflections are
// present in the generated stereo impulse response.
{
  const heard = hear(-0.5, 4, true, 'hall');
  assert.equal(heard.room, 'hall');
  assert.equal(heard.hrtf, true);
  assert.ok(heard.x < 0 && heard.distance === 4);
  const [left, right] = impulse('hall', 8000, () => 0.5);
  assert.equal(left.length, right.length);
  assert.ok(EARLY_REFLECTIONS.length >= 3);
  assert.notDeepEqual([...left.slice(0, 300)], [...right.slice(0, 300)]);
  step('HRTF metadata, room zones and early reflections');
}

// Render-scale presets affect only the backing-store multiplier.
{
  setFeel('renderScale', 'auto');
  assert.equal(getRenderScale(0), 1);
  assert.equal(getRenderScale(2), 0.7);
  setFeel('renderScale', '0.75');
  assert.equal(getRenderScale(2), 0.75);
  setFeel('renderScale', 'auto');
  assert.equal(feel.renderScale, 'auto');
  step('adaptive and fixed render scales');
}

// Exercise the optional post pass with a tiny canvas implementation. The
// production path catches canvas/security failures; this verifies the normal
// path as well as repeated temporal blends.
{
  class FakeCanvas {
    constructor() { this.width = 2; this.height = 2; this.ctx = new FakeContext(this); }
    getContext() { return this.ctx; }
  }
  class FakeContext {
    constructor(canvas) { this.canvas = canvas; this.puts = 0; }
    setTransform() {} save() {} restore() {} clearRect() {} drawImage() {}
    getImageData(x, y, w, h) { return { data: new Uint8ClampedArray(w * h * 4).fill(127) }; }
    putImageData() { this.puts++; }
  }
  const oldDocument = globalThis.document;
  globalThis.document = { createElement: () => new FakeCanvas() };
  const { applyPost, resetPost } = await import('../src/render/post.js');
  const canvas = new FakeCanvas(), ctx = canvas.getContext();
  applyPost(canvas, ctx, { grade: 'warm', tone: 'aces', blur: 0.3 });
  applyPost(canvas, ctx, { grade: 'warm', tone: 'aces', blur: 0.3 });
  assert.ok(ctx.puts >= 2);
  resetPost(canvas);
  applyPost(canvas, ctx);
  globalThis.document = oldDocument;
  step('optional motion blur and LUT post pass');
}

// Browser-like AudioContext: verify the actual HRTF branch, including the
// negative-Z listener orientation and convolution-room setup.
{
  let audioCtx;
  class AudioNode {
    connect(node) { return node; }
    disconnect() {}
  }
  class AudioGain extends AudioNode {
    constructor() { super(); this.gain = { value: 1, setValueAtTime() {}, setTargetAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} }; }
  }
  class FakeAudioContext {
    constructor() {
      audioCtx = this; this.currentTime = 0; this.sampleRate = 8000; this.state = 'suspended'; this.destination = new AudioNode(); this.panners = [];
    }
    createGain() { return new AudioGain(); }
    createBufferSource() { return { buffer: null, loop: false, playbackRate: { value: 1 }, connect(node) { return node; }, start() {}, stop() {} }; }
    createConvolver() { return new AudioNode(); }
    createBuffer(channels, length) { return { getChannelData: () => new Float32Array(length) }; }
    createBiquadFilter() { const n = new AudioNode(); n.frequency = { value: 0 }; return n; }
    createPanner() {
      const p = new AudioNode(); p.positionX = { value: 0 }; p.positionY = { value: 0 }; p.positionZ = { value: 0 }; this.panners.push(p); return p;
    }
    createStereoPanner() { const p = new AudioNode(); p.pan = { value: 0 }; return p; }
    decodeAudioData() { return Promise.resolve({ decoded: true }); }
    resume() { this.state = 'running'; }
  }
  const oldWindow = globalThis.window, oldFetch = globalThis.fetch;
  globalThis.window = { AudioContext: FakeAudioContext, fetch: async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) }) };
  globalThis.fetch = globalThis.window.fetch;
  const Audio = await import('../src/game/audio.js');
  Audio.init();
  Audio.setSpace({ room: 'hall', locate: () => hear(-0.4, 2, false, 'hall') });
  Audio.unlock();
  Audio.from({ x: 1, y: 1 });
  Audio.play('combat/hit', { throttle: 0 });
  await new Promise(resolve => setTimeout(resolve, 40));
  assert.equal(audioCtx.panners.length, 1);
  assert.equal(audioCtx.panners[0].panningModel, 'HRTF');
  assert.ok(audioCtx.panners[0].positionZ.value < 0);
  globalThis.window = oldWindow;
  globalThis.fetch = oldFetch;
  step('HRTF AudioContext routing');
}

console.log('\nPRESENTATION TEST OK');
