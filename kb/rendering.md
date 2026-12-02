# Rendering (2.5D "boomer shooter" look)

Back to [INDEX](INDEX.md). Files: `src/game/render3d.js`, `src/game/mesher.js`, `src/gfx/atlas.js`, `src/gfx/tiles.js`, `src/gfx/scenery.js`, `src/ui/hud.js` (overlay). Related: [worldgen](worldgen.md), [ui](ui.md), [decisions](decisions.md).

## The look (owner's requirement)
Doom-style: **pixel-textured 3D blocks + flat 2D pixel sprites that turn to face the camera (yaw only)** + a 2D pixel GUI. Under the hood it's true 3D voxels (you can dig in any direction), not a BSP/raycaster. All art is drawn in code (no image files).

## Pipeline
- `WebGLRenderer` (three r160, WebGL1-capable), `antialias:false`, pixel ratio 1. The canvas is rendered at **~200 px tall** (150 with "Chunky pixels", ≤160 in low-fx) and CSS-stretched with `image-rendering: pixelated` (`main.js resize()`).
- Colour management is **off** (`ColorManagement.enabled = false`, linear output, `NoColorSpace` textures) so pixel colours come out exactly as drawn.
- Textures: `NearestFilter`, no mipmaps. `tex(canvas, repeat, noFlip)`: sprites use `flipY = true` (default); **the block atlas uses `noFlip`** because the mesher's UVs assume v grows downward. (Getting this wrong made the trees render upside-down once.)

## Blocks
- `tiles.js` draws 16×16 host textures (4 variants) and ore overlays (2 variants) per style. Host rocks use **tileable value noise** (`tnoise`/`fnoise`, wraps every 16 px) mapped onto the 4-colour palette with **4×4 Bayer dithering** (`ramp`).
- **Textures must connect across blocks** (owner, Dec 2026): every variant of a rock shares the same noise seed (`ns`) and strata offset, so edge pixels match and beds line up from block to block. Only small features (pebbles, specks, cracks) differ per variant, and they're kept inside a 1 px margin (`M()`) so nothing gets cut at a tile edge. Don't add features that cross tile edges (e.g. the old basalt joint).
- Ore overlays get an automatic 1 px dark outline + soft down-right shadow (`outlineOre`), except `gas`.
- `atlas.js` packs host+ore(+variant) combos into one 512×512 canvas lazily (`blockSlot`), plus grass top/side for Earth surface soil, crack stages, and the repeating ground texture outside the map.
- `mesher.js` `meshChunk(world, cx, cy, cz)` (16³) emits only faces whose neighbour is air. Face shade baked into vertex colours (top 1.0, ±X 0.8, ±Z 0.66, bottom 0.5), multiplied by **per-vertex ambient occlusion** (two edge neighbours + diagonal outside the face → `AO_CURVE` 0.5/0.66/0.83/1; quad diagonal flipped to avoid seams). Free at runtime — it's in the vertex colours. Magma goes to a separate "glow" buffer drawn with `fog:false` so it shines in the dark.
- `render3d.js updateChunks`: builds/rebuilds chunks around the camera (budget 4/frame, 2 in low-fx), nearest and dirty first; `World.touch()` marks dirty chunks (incl. neighbours on edges) when a block is dug. Far chunks are disposed; the surface chunk row stays while you're near the top.

## Lighting = fog
No real lights. At the surface: sky-coloured fog far away. Underground (depth > ~0.6 blocks, blends over 3): black fog with `far = stat.light` (lantern 9 → 13 → 17 → 22 with Vision skills) — this is the "headlamp" darkness. View distance in chunks follows fog distance.

## Billboards & sprites
- `addBillboard(canvas, x, y, z, unitsPerPixel, fog)`: plane standing on its bottom edge, `rotation.y = camera yaw` every frame. Used for buildings (1/16 unit per px), trees (1/12), clouds, sun/planet.
- `itemBillboard(id)`: drop sprites from item icons. `setBillboardCanvas` swaps textures (tree ↔ stump).
- Particles: one `Points` cloud (square pixels, gravity). X-ray points (`depthTest:false`) for the geologist sparkle and the laser scanner.
- Target: yellow/red `LineSegments` box + crack-stage box overlay.

## Sprites & finishing pass
- `src/gfx/sprites.js`: hand-drawn sprites authored in the **pixel-art MCP editor** (palette `orebit`), stored as text rows + colour map and drawn with `drawTemplate` — still no image files. Currently **Bit** (32×32 portrait, `robotPortrait`) and the **Research Lab** building. To edit: `draw_grid` the rows into the MCP, change, `read_grid` back.
- Item icon templates redrawn the same way: `chunk` (faceted rock), `ingot`, `dust`, `flask`, `sheet`, `cell`, `motor`, `gauze`, `gas`. Liquids follow their vessel (meniscus line, no flat rectangles).
- **GregTech-style material form templates** (`icons.js`, for the periodic-table update): `smalldust, plate, rod, gear, foil, lump, fcell` (fluid/gas cell), `pellet, sample` (+ existing ingot, nugget, dust, wire, gem, chunk). `templateIcon(tpl, pal)` draws any template in any element's colours. Original art, GT-like look (thick outline, bevel highlight, 3-tone shading).
- **Factory machine icons** (24×24, all 10) are hand-drawn sprites in `sprites.js` (`MACHINE_MAP` + `MACHINES`); `scenery.js machineIcon` uses them and keeps the old procedural drawings as fallback. Owner allows Minecraft/GregTech as *inspiration* (readable machine silhouettes, casings) — art stays original.
- Phase 2 sprites: machine icons `leach`, `centrifuge`, `reactor`; the **reactor building** (`S.reactor_bld`, 64×56) is a base billboard with `requires: 'reactor'` — hidden (render3d) and not usable (player.js `nearThing`) until built.
- Phase 3 sprites: machine icons `fusion` (tokamak with pink plasma; colour keys `%`/`&` in MACHINE_MAP) and `accelerator`; base structures `S.fusion_bld` (64×52) and `S.accel_bld` (72×48) with `requires`.
- World border wall: `R.border` planes on the inner faces of the border ring, 16 px diagonal stripe texture (1 tile per block), opacity fades in within 8 blocks.
- `scenery.js polish()`: shared finishing pass on procedural buildings, trees and machine icons — fills gaps in the dark outline, lights top/left edges and shades bottom/right ones (light from the top-left), darkens the bottom rows a little. Hand-drawn sprites skip it.

## Overlay canvas (`#ov`, hud.js `drawOverlay`)
Same low resolution as the 3D canvas: crosshair, drill progress ring, **Minecraft-style held drill viewmodel** (bottom-right, tilted toward the crosshair, swings while mining; bit = cylinder-shaded cone lit from the left with two helical flutes that scroll while spinning, tier colours from `robot.js DRILL_COLORS`), magma tint, hurt flash, travel fade.
