// Layered, height-aware mist for a 2D isometric scene. This is a visual
// approximation of participating media, not a raymarched volume: each layer is
// a soft sprite whose density falls with height and whose alpha stays bounded.

export function densityAt(height, base = 1, falloff = 0.65) {
  const h = Math.max(0, Number(height) || 0);
  return Math.max(0, Math.min(1, (Number(base) || 0) * Math.exp(-h * falloff)));
}

function rgba(rgb, alpha) {
  return `rgba(${rgb},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

/**
 * Draw three soft layers above a tile centre.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{x:number,y:number}} c projected tile centre
 * @param {{view:{s:number},color:string,alpha?:number,density?:number,time?:number,seed?:number,radius?:number}} options
 */
export function drawMist(ctx, c, { view, color = '200,210,220', alpha = 0.34, density = 1, time = 0, seed = 0, radius = 30 }) {
  ctx.save();
  for (let layer = 0; layer < 3; layer++) {
    const height = layer * 0.32;
    const a = alpha * densityAt(height, density) * (1 - layer * 0.12);
    if (a < 0.008) continue;
    const drift = Math.sin(time + seed + layer * 1.7) * 3 * view.s;
    const cx = c.x + drift, cy = c.y - (12 + layer * 8) * view.s;
    const r = radius * view.s * (1 + layer * 0.13);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    if (g && g.addColorStop) {
      g.addColorStop(0, rgba(color, a));
      g.addColorStop(0.55, rgba(color, a * 0.72));
      g.addColorStop(1, rgba(color, 0));
    }
    ctx.fillStyle = g || rgba(color, a);
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
