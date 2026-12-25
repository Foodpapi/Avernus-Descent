// SDR colour grading and tone-mapping helpers for the Canvas 2D presentation
// pass. These are intentionally ordinary lookup tables, not a claim of HDR
// display support: the browser canvas remains an SDR surface.

export const clamp01 = (v) => Math.max(0, Math.min(1, v));

export function srgbToLinear(v) {
  v = clamp01(v);
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

export function linearToSrgb(v) {
  v = clamp01(v);
  return v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
}

// ACES-style filmic curve, expressed for a linear-light channel.
export function acesToneMap(v) {
  const x = Math.max(0, v);
  return clamp01((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
}

export function reinhardToneMap(v) {
  const x = Math.max(0, v);
  return x / (1 + x);
}

// ST.2084 PQ and HLG transfer functions are useful to asset authors making an
// HDR-grade source. They are not enabled as display output by this game.
export function pqEncode(v) {
  const x = clamp01(v), m1 = 2610 / 16384, m2 = 2523 / 4096 * 128;
  const c1 = 3424 / 4096, c2 = 2413 / 4096 * 32, c3 = 2392 / 4096 * 32;
  const p = x ** m1;
  return ((c1 + c2 * p) / (1 + c3 * p)) ** m2;
}

export function hlgEncode(v) {
  const x = clamp01(v), a = 0.17883277, b = 0.28466892, c = 0.55991073;
  return x <= 1 / 12 ? Math.sqrt(3 * x) : a * Math.log(12 * x - b) + c;
}

/**
 * Build a 256-entry RGB channel LUT. `preset` is natural/warm/cool/vivid and
 * `tone` is sdr/aces/reinhard. The returned array is RGB triplets, ready for
 * applyLut(). Keeping this pure makes the grade testable without a canvas.
 */
export function makeLut(preset = 'natural', tone = 'sdr') {
  const out = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const encoded = i / 255;
    let rgb = [encoded, encoded, encoded];
    if (tone === 'aces' || tone === 'reinhard') {
      rgb = rgb.map(v => {
        const linear = srgbToLinear(v);
        const mapped = tone === 'aces' ? acesToneMap(linear) : reinhardToneMap(linear);
        return linearToSrgb(mapped);
      });
    }
    if (preset === 'warm') rgb = [rgb[0] * 1.08, rgb[1] * 1.015, rgb[2] * 0.9];
    else if (preset === 'cool') rgb = [rgb[0] * 0.9, rgb[1] * 1.01, rgb[2] * 1.1];
    else if (preset === 'vivid') {
      const luma = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
      rgb = rgb.map(v => clamp01(luma + (v - luma) * 1.22));
    }
    for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(clamp01(rgb[c]) * 255);
  }
  return out;
}

/** Apply an RGB channel LUT to an ImageData-like object or Uint8ClampedArray. */
export function applyLut(pixels, lut) {
  const data = pixels && pixels.data ? pixels.data : pixels;
  if (!data || !lut || data.length % 4) return data;
  for (let i = 0; i < data.length; i += 4) {
    for (let c = 0; c < 3; c++) data[i + c] = lut[data[i + c] * 3 + c];
  }
  return pixels;
}
