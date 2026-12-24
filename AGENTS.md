# AGENTS.md

## Project
Avernus Descent: a browser D&D 5e tactical roguelike. Pure ES modules, zero runtime
dependencies, no bundler. The UI is canvas plus hand-built DOM. `CONTEXT_LOG.md` is the
hand-off log and source of truth for what shipped — read it before starting work.

## Commands
- Install (only if `node_modules/` is missing): `npm install` (jsdom is the only devDependency).
- Serve: `npm run serve` → http://localhost:8080. There is no build step needed to play.
- Full battery: `npm test` (headless 40-battle engine sim + 31 regression suites).
- One suite: `node tools/<name>_test.mjs` (e.g. `node tools/appearance_test.mjs`).
- Deploy copy: `npm run build` → `dist/` (also runs the headless sim).
- Asset manifests: `npm run manifest`, `npm run manifest:sounds`, `npm run check:sounds`.

## Deploy ritual (every shipped workstream)
1. Fix the issue and make the full battery green.
2. Bump the cache stamp in `index.html` (`src/main.js?v=N` → `N+1`).
3. `node tools/build.js`, then serve and verify the page loads.
4. Append a dated section to `CONTEXT_LOG.md` with the root cause and what changed.
5. Tell the user to hard-refresh (Ctrl+Shift+R).

## Structure
- `src/main.js` entry; `src/ui.js` all screens, HUD and input (large file).
- `src/5e/` rules, combat, combat actions, turn loop, enemy AI.
- `src/game/` run/meta progression, hub walk, audio.
- `src/data/` static tables plus the user-supplied MapleStory sheets (`mshair.png`,
  `mseyes.png`, `msoutfits.png`, `Body.zip` extracted to `assets/body/`).
- `src/render/` asset loader, procedural sprites, appearance/avatar/mshair compositors.
- `assets/` art and sounds; `tools/` dev server, build script and test suites.

## Conventions
- Keep zero runtime dependencies; ask before adding one.
- Tests are plain Node scripts using jsdom. Guard browser-only APIs (canvas pixel access,
  `Image`, `Path2D`, `IntersectionObserver`) so jsdom still passes.
- Sprite sheets live in `src/data/`; runtime code slices grid cells and keys out the baked-in
  blue grid borders. Body parts are white and recoloured with a multiply blend.
- Version stamps are `?v=N` on the module script in `index.html` only.
- Keep changes consistent with the surrounding style; prefer editing over rewriting.

## Boundaries
- Do not delete or rewrite user-supplied art in `src/data/` or `assets/`.
- Do not blanket-`sed` `document.body.appendChild(overlay)` in `src/ui.js`; overlay layering is
  deliberate.
- Preserve existing data counts and sound/art slots; many tests assert them.
- `src/data/build.png` is the source sheet for the isometric tiles; never edit it. Recut with
  `python3 tools/art/cut_iso.py`, and place or click tiles only through `src/render/iso.js`.
- The rules resolve instantly; `src/render/stage.js` only delays what is *shown*. Never make rules wait for
  animation. Call `noteAct()` before an attack's rolls so its numbers and sounds land with the blow.
- Animation is off without `window.matchMedia` (jsdom), so tests stay synchronous; `feel_test` turns it on.
- Never commit secrets or `.env` files.

## Verification
- `npm test` must exit 0 before calling work done.
- Visual changes: verify in the running app at desktop and narrow widths.
- `node tools/headless.js` should terminate quickly (~2 s) with the same 10W/30L report.
