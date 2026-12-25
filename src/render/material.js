// A small, physically inspired material response for 2D isometric surfaces.
// It is intentionally not a 3D GGX renderer: the terms are used to drive a
// subtle canvas glint while the existing baked light supplies the illumination.

const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));
const mix = (a, b, t) => a + (b - a) * t;
const vec = (v, fallback = [0.5, 0.5, 0.5]) => Array.isArray(v) ? v.slice(0, 3).map(x => clamp01(x)) : fallback.slice();

export function normalizeMaterial(input = {}) {
  input = input || {};
  return {
    albedo: vec(input.albedo),
    roughness: clamp01(input.roughness ?? 0.8),
    metallic: clamp01(input.metallic ?? 0),
    sheen: clamp01(input.sheen ?? 0),
    sheenColor: vec(input.sheenColor, [1, 0.85, 0.65]),
    clearcoat: clamp01(input.clearcoat ?? 0),
    anisotropy: clamp01(input.anisotropy ?? 0),
    subsurface: clamp01(input.subsurface ?? 0),
    emissive: vec(input.emissive, [0, 0, 0]),
  };
}

/** Optional tile.material metadata, with useful defaults for liquid/hazard art. */
export function materialForTile(tile) {
  if (!tile) return null;
  if (tile.material) return normalizeMaterial(tile.material);
  if (tile.hazard === 'water') return normalizeMaterial({
    albedo: [0.12, 0.3, 0.4], roughness: 0.12, clearcoat: 0.65, anisotropy: 0.7, sheen: 0.08,
  });
  if (tile.hazard === 'grease') return normalizeMaterial({
    albedo: [0.25, 0.22, 0.08], roughness: 0.25, clearcoat: 0.45, anisotropy: 0.25,
  });
  if (tile.hazard === 'lava' || tile.obstacle === 'rift') return normalizeMaterial({
    albedo: [0.35, 0.08, 0.025], roughness: 0.55, emissive: [0.8, 0.18, 0.03],
  });
  return null;
}

/**
 * Evaluate diffuse and a few cheap specular lobes for a 2D surface.
 * Diffuse is multiplied by (1-metallic) and (1-Fresnel), so the primary
 * diffuse/specular lobes do not both claim the same incoming energy.
 */
export function materialResponse(material, light = {}) {
  const m = normalizeMaterial(material);
  const sun = clamp01(light.sun ?? 1), sky = clamp01(light.sky ?? 1);
  const incoming = clamp01(sun * 0.75 + sky * 0.25);
  const facing = clamp01(0.2 + incoming * 0.8);
  const f0 = m.albedo.map(v => mix(0.04, v, m.metallic));
  const fresnel = f0.map(v => v + (1 - v) * (1 - facing) ** 5);
  const lobe = (1 - m.roughness) ** 2;
  const diffuse = m.albedo.map((v, i) => v * (1 - m.metallic) * (1 - fresnel[i]) * incoming);
  const specular = fresnel.map((v, i) => {
    // Anisotropy stretches the highlight across the tile without requiring a
    // tangent-space shader; the caller uses the resulting glint softly.
    const stretch = 1 + m.anisotropy * 0.35;
    return v * incoming * lobe / stretch;
  });
  const sheen = m.sheenColor.map((v, i) => v * m.sheen * (1 - facing) * (1 - fresnel[i]) * 0.25);
  const clearcoat = f0.map((v, i) => v * m.clearcoat * incoming * lobe * (1 - fresnel[i]) * 0.35);
  const subsurface = m.albedo.map((v, i) => v * m.subsurface * (1 - incoming) * (i === 0 ? 0.18 : 0.06));
  const glint = specular.map((v, i) => v + sheen[i] + clearcoat[i]);
  return { diffuse, specular, sheen, clearcoat, subsurface, emissive: m.emissive, glint, incoming };
}
