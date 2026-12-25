# 2D feature applicability audit — v=72

Avernus Descent is an isometric **Canvas 2D sprite game**, not a 3D engine. This
list collapses the repeated entries in the request into one row per concept.
“Applied” means there is real code in the game; “approximation” means the 2D
counterpart is used, not that a GPU feature is being imitated in name only.

| Requested technology / idea | Disposition in this game |
|---|---|
| Screen-space reflections; ray-traced / path-traced / hybrid reflections | **Approximation already present:** planar, animated water reflections in `render/iso.js`. True screen-space or ray tracing needs a 3D scene/GPU and is not applicable. |
| Voxel GI, lattice GI, sparse voxel octrees | **Not applicable:** no voxels/octrees. The height-field `LightMap` already bakes sun, sky, coloured sources and one bounce. |
| Screen-space GI, Lumen / LLM | **Approximation already present:** baked sky/opening, source occlusion and one ground bounce. A screen-space GI solver or Lumen/LLM is not applicable. |
| Physically based rendering, energy conservation | **Added as a 2D approximation:** `render/material.js` has energy-aware diffuse/specular lobes and optional `tile.material` metadata. It is not a full 3D BRDF pipeline. |
| Tone mapping | **Added:** optional ACES-style and Reinhard SDR curves, plus natural SDR, in `render/color.js` and the Effects panel. |
| Metallic-roughness, sheen, clearcoat, anisotropic materials | **Added as 2D material metadata/response:** water and grease defaults plus optional tile materials drive subtle canvas glints. True 3D microflake/GGX materials are not claimed. |
| IBL, reflection probes, ambient cubemaps, spherical harmonics | **Approximation already present:** sky ambient and coloured baked light; planar water mirrors. Cubemaps, probes and harmonics are not applicable. |
| Screen-space AO, HBAO, HDAO, OHO, HTAO | **Approximation already present:** `LightMap._skyAt` samples horizon openness and bakes contact shading. A screen-space AO pass is not applicable. |
| GPU particles / compute shaders / texture shells | **Approximation already present:** bounded CPU particles, weather, sparks and debris. GPU compute and texture-shell rendering are not applicable. |
| Skeletal animation and control rigs / control vertices | **2D equivalent present:** the jointed paper-doll `Director`, clips, pose controls and springs. True mesh skinning/control vertices are not applicable. |
| Full-body IK, twist bones, spline IK | **Partial / added:** two-bone leg IK, general 2D two-bone IK and Catmull–Rom spline helpers. There are no 3D twist bones or full skeletal mesh. |
| Blend spaces and state machines / behavior trees | **Present / added:** locomotion blending, clip state machine and enemy AI; scalar/pose blend helpers are now explicit. A separate behavior-tree editor is unnecessary for this game. |
| Motion warping, root motion, foot planting | **Present / added:** attack motion warping and root translation remain; root-motion controls, root-local foot planting and stance/swing cycles were added. |
| Strand hair / GPU particles / sprite sheets | **2D equivalent present:** Verlet strand hair in the appearance renderer and existing sprite sheets. GPU hair/particles are not applicable. |
| Soft particles, additive blending, alpha test / fade | **Present:** soft ground fade, additive glow particles and sprite alpha handling. |
| Fracture / destruction chunks / shatter | **Present:** triangular sprite fracture and debris in `render/fracture.js`. |
| Soft body / jelly / mass-spring dynamics | **Present as 2D approximation:** spring squash/stretch, sway and debris motion; no 3D soft-body solver. |
| Haptics, HD rumble, triggers / haptic feedback | **Present where supported:** phone vibration and gamepad dual-rumble. HD/trigger-specific hardware support depends on the device/browser. |
| Hit stop and screen shake | **Present:** impact freeze, trauma shake and reduced-motion settings. |
| Motion blur | **Added, opt-in:** temporal Canvas 2D frame blending during active motion; it is not GPU motion vectors. |
| Coyote time / input buffering / leniency | **Present / added:** interaction grace and early-click memory, now with a reusable expiring `InputBuffer` and coyote helper. This is input grace, not platformer jumping physics. |
| Spatial audio, directionality, binaural / HRTF / occlusion | **Present / added:** screen panning, distance, wall/LOS filtering and room reverb; optional Web Audio HRTF panner with stereo fallback. Recorded binaural audio is not required. |
| Occlusion, shadow culling, view frustum | **Present / added:** baked/LOS shadows and painter culling; explicit point/rectangle view culling and off-screen shadow culling were added. |
| Absorption / atmospheric / volumetric fog / density | **Present / added:** fog and magical effects, now with three soft layers and height-dependent density. This is layered 2D mist, not raymarched volume rendering. |
| Reverb zones, convolution reverb, early reflections | **Present / added:** generated convolution impulse responses and scene rooms; optional per-tile room routing and discrete stereo early reflections were added. |
| World partition, level streaming, paging | **Not applicable:** each battle/hub map is small and already fits in memory. Asynchronous asset loading/preloading remains. |
| Composition, frame budget, performance profile | **Present / extended:** frame governor, paint pacing, frame-time stats and decoded-art reporting; render scale is now shown. |
| GPU profiling, Nsight / Aftermath | **Not applicable:** Canvas 2D exposes no comparable GPU timer/profiling API. |
| Bindless rendering, descriptor heaps / tables | **Not applicable:** no GPU descriptor model in Canvas 2D. |
| Memory streaming, async compute, overlaps | **Partial:** images/audio load asynchronously and large art is downscaled. Async compute/GPU overlap is not applicable. |
| Variable-rate shading, tier 2 / pixel rate | **Not applicable:** no programmable GPU shading. |
| Sampler feedback, tier 1 / tier 2 | **Not applicable:** no GPU sampler-feedback API. Sprite filtering is a separate user setting. |
| Mesh shaders, amplification, task graphs / task shaders | **Not applicable:** no GPU mesh/task pipeline. |
| Ray-tracing cores / dedicated hardware / software ray tracing | **Not applicable:** no ray-tracing pipeline. |
| DLSS 4, XeSS 2, FSR 4 / upscaling | **Not applicable:** these are vendor/GPU upscalers. Adaptive canvas resolution is independent and is not labelled DLSS/FSR. |
| Frame generation / frame interpolation | **Not applicable:** no GPU frame generator; game rules and animation remain deterministic and turn-based. |
| Resolution scaling, dynamic resolution, adaptive quality / presets | **Present / added:** Full/Light/Off effects, frame governor, Auto/100%/75%/50% backing-store scaling, and quality recovery. |
| Frame pacing and latency metrics | **Present:** requestAnimationFrame pacing, paint sampling and frame stats. Hardware latency markers are not exposed by Canvas 2D. |
| Input latency reduction / latency markers | **Partial:** buffering reduces lost inputs; precise hardware latency markers are not applicable. |
| V-Sync, G-Sync / FreeSync / VRR / Hz ranges | **Browser-managed:** requestAnimationFrame follows the display. Manual G-Sync/FreeSync/VRR/Hz controls are not applicable. |
| HDR10+, Dolby Vision, HLG / PQ | **Not applicable as display formats:** the game does not output HDR10+/Dolby Vision. PQ/HLG transfer helpers are available for asset authors; tone mapping is SDR-only. |
| OLED local/global dimming | **Not applicable:** this is a browser canvas, not a display panel controller. |
| High dynamic range / wide color gamut / Rec.2020 / P3 / BT.709 | **Not applicable as true HDR/WCG output:** the canvas is SDR. Colour grading and tone curves are applicable and added. |
| Color grading, LUTs, ACES / OCIO | **Added:** Natural/Warm/Cool/Vivid RGB LUTs and ACES/Reinhard SDR options. OCIO configuration is not applicable. |
| Look development / PBR materials / shading | **Partial / added:** baked lighting, sprite washes, water shading and the new 2D material response; a full PBR look-dev pipeline is not applicable. |
| Subsurface scattering, skin / volume SSS | **Partial:** optional 2D subsurface tint in `materialResponse`; there is no volumetric skin/material model. |
| Sheen / clearcoat / microflakes / anisotropy | **Partial / added:** 2D sheen, clearcoat and anisotropy response terms; true microflake/lobe rendering is not applicable. |
| Metallic-roughness / Disney / GGX / physics | **Partial / added:** metallic-roughness metadata and energy-aware 2D response; Disney/GGX 3D physics are not applicable. |
| TemporalAA / TAAU / DLSS / FSR / MSAA / CSAA / EQAA / resolve | **Browser equivalent present:** canvas antialiasing and image smoothing, with Auto/Smooth/Pixel filtering. Explicit GPU temporal/MSAA modes and vendor upscalers are not applicable. |
| Texture compression BC / ASTC / ETC2 / PVRTC / S3TC / DXT / RGTC / UASTC | **Not applicable:** the browser decodes the supplied PNG artwork; the game does not implement GPU texture-format transcoding. |
| Wrapping modes mirror / clamp / repeat | **Not applicable to current art:** there is no custom repeating texture sampler; normal browser image drawing is used. |
| Filtering modes anisotropic / isotropic / mip | **Partial / added:** Auto/Smooth/Pixel sprite filtering. Hardware anisotropic filtering and mip selection remain browser-controlled. |
| Texture arrays, 3D textures, volume textures / 2D arrays | **Not applicable:** no GPU texture-array/volume sampler. |
| Signed distance fields / heightfields / metaballs | **Partial:** the battlefield is already a height field used by lighting/projection. SDF and metaball rendering are not applicable. |

## What changed in v=72

- Added `InputBuffer` and coyote-style grace helpers; wired walking and combat.
- Added root-motion controls, foot planting, blend helpers, general 2D IK and
  spline math.
- Added optional motion blur, RGB colour LUTs, ACES/Reinhard SDR tone mapping,
  Auto/75%/50% render scaling, and Auto/Smooth/Pixel sprite filtering.
- Added layered height-density fog, explicit view/shadow culling, HRTF audio
  with fallback, per-tile reverb-zone routing and early reflections.
- Added energy-aware 2D material response for hazard tiles and optional
  `tile.material` metadata (metallic/roughness, sheen, clearcoat, anisotropy
  and a subsurface tint term).
- Added `tools/presentation_test.mjs` to the full test battery.

No WebGL, GPU compute, ray tracing, vendor upscaling, HDR display output, or
3D material pipeline is claimed by these changes.
