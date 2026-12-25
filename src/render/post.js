// Optional, Canvas-2D-only post processing. Nothing here requires WebGL or a
// GPU extension: motion blur is a temporal canvas blend and colour grading is
// a small LUT pass. Both are opt-in because a full-canvas readback is costly.
import { applyLut, makeLut } from './color.js';

const states = new WeakMap();
const lutCache = new Map();
const clamp = (v) => Math.max(0, Math.min(1, v));
const lutFor = (grade, tone) => {
  const key = `${grade}|${tone}`;
  if (!lutCache.has(key)) lutCache.set(key, makeLut(grade, tone));
  return lutCache.get(key);
};

function canvasLike(width, height) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = Math.max(1, width);
  c.height = Math.max(1, height);
  return c;
}

function resize(c, width, height) {
  if (c.width !== width) c.width = width;
  if (c.height !== height) c.height = height;
}

function copy(source, target) {
  if (!source || !target) return false;
  resize(target, source.width, source.height);
  const ctx = target.getContext && target.getContext('2d');
  if (!ctx) return false;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, target.width, target.height);
  ctx.drawImage(source, 0, 0);
  return true;
}

function stateFor(canvas) {
  let state = states.get(canvas);
  if (!state || state.width !== canvas.width || state.height !== canvas.height) {
    state = {
      width: canvas.width, height: canvas.height,
      raw: canvasLike(canvas.width, canvas.height),
      previous: canvasLike(canvas.width, canvas.height),
      final: canvasLike(canvas.width, canvas.height),
      hasPrevious: false,
    };
    states.set(canvas, state);
  }
  return state;
}

/**
 * Apply the requested post effects to a rendered scene canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {CanvasRenderingContext2D} ctx
 * @param {{grade?:string,tone?:string,blur?:number}} options
 */
export function applyPost(canvas, ctx, { grade = 'natural', tone = 'sdr', blur = 0 } = {}) {
  if (!canvas || !ctx || !canvas.width || !canvas.height) return;
  const amount = clamp(blur || 0);
  const graded = grade !== 'natural' || tone !== 'sdr';
  if (!graded && amount <= 0) {
    // Do not retain old frames after the player turns an effect off.
    states.delete(canvas);
    return;
  }
  try {
    const state = stateFor(canvas);
    if (!state.raw || !state.previous || !state.final) return;
    if (!copy(canvas, state.raw)) return;

    if (amount > 0 && state.hasPrevious && state.previous.width === canvas.width && state.previous.height === canvas.height) {
      // The previous complete frame is the trail; the current frame remains
      // dominant so text and gameplay stay readable.
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(state.previous, 0, 0);
      ctx.globalAlpha = 1 - amount * 0.42;
      ctx.drawImage(state.raw, 0, 0);
      ctx.restore();
    }

    if (graded) {
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
      applyLut(image, lutFor(grade, tone));
      ctx.putImageData(image, 0, 0);
    }
    // Keep the final (not the ungraded/raw) frame for the next temporal blend.
    if (!copy(canvas, state.final)) return;
    const old = state.previous;
    state.previous = state.final;
    state.final = old;
    state.hasPrevious = true;
  } catch (e) {
    // Tainted canvases, jsdom and partially implemented canvas contexts simply
    // skip the optional effect; the game itself remains playable.
    states.delete(canvas);
  }
}

export function resetPost(canvas) {
  if (canvas) states.delete(canvas);
}
