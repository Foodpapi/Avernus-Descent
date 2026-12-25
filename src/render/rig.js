// A jointed paper doll: one flat picture, bent at hips, waist, neck and knees.
const HIP = 0.3, WAIST = 0.52, NECK = 0.74;

/**
 * General two-bone IK in a 2D plane. `bend` chooses the elbow/knee side.
 * The returned joint is measured in the same coordinate space as root/target.
 * This is also useful for arms, tails and other paper-doll control chains.
 */
export function solveTwoBone(root, target, lengthA, lengthB, bend = 1) {
  const dx = target.x - root.x, dy = target.y - root.y;
  const raw = Math.hypot(dx, dy) || 1;
  const d = Math.max(Math.abs(lengthA - lengthB) + 0.0001, Math.min(raw, lengthA + lengthB - 0.0001));
  const along = (lengthA * lengthA - lengthB * lengthB + d * d) / (2 * d);
  const across = Math.sqrt(Math.max(0, lengthA * lengthA - along * along));
  const ux = dx / raw, uy = dy / raw;
  return { x: root.x + ux * along - uy * across * bend, y: root.y + uy * along + ux * across * bend };
}

/** Catmull–Rom sample for spline IK / hair and other curve-driven controls. */
export function sampleSpline(points, t) {
  if (!points || points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1) return { ...points[0] };
  const p = Math.max(0, Math.min(1, t)) * (points.length - 1);
  const i = Math.min(points.length - 2, Math.floor(p)), u = p - i;
  const at = (k) => points[Math.max(0, Math.min(points.length - 1, k))];
  const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
  const curve = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
  return { x: curve(p0.x, p1.x, p2.x, p3.x), y: curve(p0.y, p1.y, p2.y, p3.y) };
}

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
