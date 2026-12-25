// View-frustum helpers for the isometric Canvas 2D renderer.
// The projection is deliberately kept in iso.js; these functions only answer
// whether an already-projected rectangle/point can contribute to the picture.

export function pointInView(view, p, margin = 0) {
  if (!view || !p) return false;
  return p.x >= -margin && p.y >= -margin && p.x <= view.cw + margin && p.y <= view.ch + margin;
}

export function rectInView(view, x, y, w, h, margin = 0) {
  if (!view) return false;
  return x + w >= -margin && y + h >= -margin && x <= view.cw + margin && y <= view.ch + margin;
}

/** Cull items without allocating a second array when everything is visible. */
export function cullItems(view, items, bounds, margin = 0) {
  const out = [];
  for (const item of items || []) {
    const b = bounds(item);
    if (b && rectInView(view, b.x, b.y, b.w, b.h, margin)) out.push(item);
  }
  return out;
}
