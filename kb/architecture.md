# Architecture

Back to [INDEX](INDEX.md). Related: [rendering](rendering.md), [gameplay](gameplay.md), [ui](ui.md).

Vanilla ES modules bundled by esbuild into one ES2015 IIFE (`docs/game.js`). Only dependency: `three@0.160` (last line with WebGL1 fallback — keep it for old phones).

## Module map
```
src/main.js            G object, boot, frame loop, travel, save/load, quests, title screen
src/data/              pure data, no DOM (safe to import from node tests)
  items.js             every item + encyclopedia text           → data-model.md
  recipes.js           machines + recipes (real equations)      → data-model.md
  skills.js            skill tree (fx applied in state.recomputeStats)
  quests.js            goal chain
  worlds.js            block types, ore types, worlds, veins    → worldgen.md
  elements.js          atomic masses/colours (composition bars)
src/game/
  state.js             save state, inventory helpers, derived stats, save/load/migration
  voxel.js             World class: generation, dig, RLE save   → worldgen.md
  mesher.js            chunk → face arrays                      → rendering.md
  render3d.js          three.js scene, chunks, billboards, particles, fog
  player.js            physics, raycast, drilling, drops, base  → gameplay.md
  factory.js           machine job ticking (unchanged from 2D)
src/engine/input.js    keyboard/mouse/touch                     → controls.md
src/engine/audio.js    WebAudio synth SFX
src/gfx/               code-drawn pixel art: tiles (block textures), atlas, icons, scenery (buildings/trees/sky), robot, diagrams, font
src/ui/                hud.js (HUD + viewmodel overlay), menus.js (panels), encyclopedia.js
```

## The `G` object (main.js)
Shared game context passed everywhere: `G.st` (save state), `G.world` (current `World`), `G.ui` (`hint, toast, feed, shake, flash, open, close`), plus hooks other modules call: `G.discover(id)`, `G.foundOre(id)`, `G.unload()`, `G.interact(near)`, `G.trees()`, `G.travel(dest)`, `G.save()`, `G.loadState(st)`, `G.rarity(worldId, item)`, `G.afterChange()`. `window.__orebit = G` for debugging/tests. `G.P` is the player.

## Frame loop (main.js `frame`)
1. `update(dt)`: factory tick, tree regrow, travel fade, input→`updatePlayer` (sub-stepped at 60 Hz), quest check every 0.5 s, autosave every 12 s.
2. `draw(dt)`: builds a `view` {eye pos, yaw/pitch, light, target, crack} → `render3d.render` → `hud.drawOverlay` (crosshair + drill viewmodel on the low-res overlay canvas).
3. HUD DOM refresh every 0.1 s. Auto low-fx if average frame > 40 ms.

Low-fx mode: 30 FPS draw, 160 px internal height, fewer particles, fewer chunk builds per frame.
