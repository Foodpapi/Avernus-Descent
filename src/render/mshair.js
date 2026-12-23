// ============================================================================
// MAPLESTORY HAIR SHEET
//
// The user supplied a MapleStory hair sheet at src/data/mshair.png: a 10×21
// grid (206 sprites) of front-facing hair drawn around a baked-in face oval.
// We slice it at runtime in the browser: each cell is extracted to an
// offscreen canvas, the blue grid and the face/neck skin are keyed out, and
// the remaining hair is drawn over our own portrait head.
//
// Everything degrades gracefully where canvas pixel access or image loading
// is unavailable (jsdom tests): the hair simply isn't drawn.
// ============================================================================

export const MS_SHEET = {
  src: 'src/data/mshair.png',
  imgW: 835,
  imgH: 1726,
  cols: 10,
  rows: 21,
  count: 206, // last row holds 6 sprites
  cellW: 835 / 10,
  cellH: 1726 / 21,
};

// The baked-in face oval within one cell (used to align the hair to our head).
// Measured from the sheet: the oval is centred in the cell, ~40 px wide.
const FACE = { x: 22, y: 34, w: 40, h: 42 };

export const MS_STYLES = Array.from({ length: MS_SHEET.count }, (_, i) => ({
  id: `ms_${i + 1}`,
  index: i,
  name: `Maple Cut ${i + 1}`,
}));

let sheet = null;
let state = 'idle'; // idle | loading | ready | error
const readyCbs = [];
const cells = new Map();

export function msHairState() { return state; }

export function onMsHairReady(cb) {
  if (state === 'ready') { try { cb(); } catch (e) { /* noop */ } return () => {}; }
  readyCbs.push(cb);
  return () => {
    const i = readyCbs.indexOf(cb);
    if (i >= 0) readyCbs.splice(i, 1);
  };
}

export function preloadMsHair() {
  if (state !== 'idle') return;
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof window.Image === 'undefined') return;
  state = 'loading';
  sheet = new window.Image();
  sheet.onload = () => {
    state = 'ready';
    for (const cb of readyCbs.splice(0)) { try { cb(); } catch (e) { /* noop */ } }
  };
  sheet.onerror = () => { state = 'error'; };
  sheet.src = MS_SHEET.src;
}

function isBlue(r, g, b) { return b > 180 && b > r + 60 && g > 100; }
function isSkin(r, g, b) {
  return r > 225 && g > 150 && g < 250 && b > 130 && b < 230 && (r - b) > 20 && (g - b) > -15;
}

function processCell(index) {
  const col = index % MS_SHEET.cols;
  const row = Math.floor(index / MS_SHEET.cols);
  const cw = Math.round(MS_SHEET.cellW), ch = Math.round(MS_SHEET.cellH);
  const c = document.createElement('canvas');
  c.width = cw; c.height = ch;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx || typeof ctx.getImageData !== 'function') return null;
  ctx.drawImage(sheet, col * MS_SHEET.cellW, row * MS_SHEET.cellH, MS_SHEET.cellW, MS_SHEET.cellH, 0, 0, cw, ch);
  let img;
  try { img = ctx.getImageData(0, 0, cw, ch); } catch (e) { return null; }
  if (!img || !img.data) return null;
  const d = img.data;
  const face = new Uint8Array(cw * ch);
  for (let i = 0, px = 0; i < d.length; i += 4, px++) {
    if (!d[i + 3]) continue;
    if (isBlue(d[i], d[i + 1], d[i + 2])) { d[i + 3] = 0; continue; }
    if (isSkin(d[i], d[i + 1], d[i + 2])) { d[i + 3] = 0; face[px] = 1; }
  }
  // The face oval has a 1px dark outline that colour-keying misses; dilate the
  // face mask by two pixels so no ring is left over the portrait's face.
  for (let pass = 0; pass < 2; pass++) {
    const grow = [];
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const px = y * cw + x;
        if (face[px]) continue;
        const i = px * 4;
        if (!d[i + 3]) continue;
        if ((x > 0 && face[px - 1]) || (x < cw - 1 && face[px + 1]) ||
            (y > 0 && face[px - cw]) || (y < ch - 1 && face[px + cw])) grow.push(px);
      }
    }
    for (const px of grow) { face[px] = 1; d[px * 4 + 3] = 0; }
  }
  try { ctx.putImageData(img, 0, 0); } catch (e) { return null; }
  cells.set(index, c);
  return c;
}

// Scratch canvas used to recolour a cell without touching the cached original.
let tint = null;
function tintedCell(cell, color) {
  const cw = cell.width, ch = cell.height;
  if (!tint) { tint = document.createElement('canvas'); }
  if (tint.width !== cw || tint.height !== ch) { tint.width = cw; tint.height = ch; }
  const t = tint.getContext('2d');
  if (!t) return cell;
  t.globalCompositeOperation = 'source-over';
  t.clearRect(0, 0, cw, ch);
  t.drawImage(cell, 0, 0);
  if (color) {
    // "color" keeps the sheet's shading while adopting the chosen hue.
    t.globalCompositeOperation = 'color';
    t.fillStyle = color;
    t.fillRect(0, 0, cw, ch);
    // Mask the recolour back to the hair's alpha (blend modes fill the rect).
    t.globalCompositeOperation = 'destination-in';
    t.drawImage(cell, 0, 0);
    t.globalCompositeOperation = 'source-over';
  }
  return tint;
}

// Draw one sheet hairstyle aligned to a portrait head
// ({ cx, top, faceH, halfW }). Returns true when something was drawn.
export function drawMsHair(ctx, index, head, color) {
  if (state !== 'ready' || !sheet || !ctx) return false;
  const cell = cells.get(index) || processCell(index);
  if (!cell) return false;
  const sprite = color ? tintedCell(cell, color) : cell;
  const k = (head.halfW * 2) / FACE.w; // face oval width → our head width
  const dx = head.cx - (FACE.x + FACE.w / 2) * k;
  const dy = head.top - FACE.y * k + head.faceH * 0.015;
  try {
    ctx.drawImage(sprite, dx, dy, MS_SHEET.cellW * k, MS_SHEET.cellH * k);
  } catch (e) { return false; }
  return true;
}
