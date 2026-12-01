# Orebit — notes for Claude

Read **[kb/INDEX.md](kb/INDEX.md)** first. It links short notes for each subsystem (architecture, data model, world gen + veins, rendering, gameplay, controls, UI, build/test, decisions). Open the note for the area you're touching before opening source files, and **update that note in the same commit** when behaviour changes.

Quick rules:
- Vanilla JS ES modules → esbuild ES2015 bundle in `docs/` (GitHub Pages). Run `npm run build && npm test` before committing; commit `docs/` too.
- three.js is pinned to r160 on purpose (WebGL1 for old phones).
- All pixel art is drawn in code; keep the Doom-style look (pixel-textured blocks + yaw-only billboard sprites + 2D pixel GUI).
- Mineral facts come from Wikipedia; veins must be real associations with 1–3 minerals (`tests/check.mjs` enforces the count).
- The owner's preferences live in [kb/decisions.md](kb/decisions.md).
