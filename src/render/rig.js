// A jointed paper doll: one flat picture, bent at hips, waist, neck and knees.
const HIP = 0.3, WAIST = 0.52, NECK = 0.74;

/**
 * Two-bone IK: where the knee goes when the foot is `lift` up and `fwd` across
 * from under the hip. Bones are equal and just longer than half the leg.
 * @returns {{x:number,y:number}} knee, measured from the ground under the hip
 */
export function solveKnee(fwd, lift, leg, side) {
  const bone = leg * 0.505;
  const dx = fwd, dy = leg - lift;
  const d = Math.min(Math.hypot(dx, dy), bone * 2);
  const out = Math.sqrt(Math.max(0, bone * bone - d * d / 4));
  const n = Math.hypot(dx, dy) || 1;
  return { x: dx / 2 + side * out * (dy / n), y: (leg + lift) / 2 + side * out * (dx / n) };
}

/**
 * Draw `img` with its feet at (x, y), `w` by `h`, bent by a pose from motion.js.
 * @param {boolean} legged false for things that float or crawl: no leg cycle
 */
export function drawRig(ctx, img, x, y, w, h, pose, legged = true) {
  ctx.save();
  ctx.translate(x, y);
  if (pose.rot) ctx.rotate(pose.rot);
  ctx.scale(pose.sx, pose.sy);
  const iw = img.width, ih = img.height;
  // Slab of the picture between heights a and b (from the feet), its bottom
  // centre at (x0,y0) and top centre at (x1,y1): shears and stretches to fit.
  const slab = (a, b, x0, y0, x1, y1, from = 0, to = 1) => {
    const sh = (b - a) * ih, dh = y1 - y0;
    if (dh < 0.2) return;
    ctx.save();
    ctx.transform(1, 0, -(x1 - x0) / dh, 1, x0, -y0);
    ctx.drawImage(img, from * iw, (1 - b) * ih, (to - from) * iw, sh, (from - 0.5) * w, -dh - 0.4, (to - from) * w, dh + 0.8);
    ctx.restore();
  };
  // offset of the spine at height t
  const at = (t) => (pose.lean * t + pose.bend * t * t) * h;
  const legs = legged && pose.legs;
  if (legs) {
    const leg = HIP * h;
    legs.forEach((l, i) => {
      const from = i ? 0.44 : 0, to = i ? 1 : 0.56;
      const foot = { x: l.fwd * h, y: l.lift * h };
      const knee = solveKnee(foot.x, foot.y, leg, pose.face);
      slab(0, HIP / 2, foot.x, foot.y, knee.x, knee.y, from, to);
      slab(HIP / 2, HIP, knee.x, knee.y, at(HIP), leg, from, to);
    });
  } else slab(0, HIP, 0, 0, at(HIP), HIP * h);
  slab(HIP, WAIST, at(HIP), HIP * h, at(WAIST), WAIST * h);
  slab(WAIST, NECK, at(WAIST), WAIST * h, at(NECK), NECK * h);
  slab(NECK, 1, at(NECK), NECK * h, at(1), h);
  ctx.restore();
}
