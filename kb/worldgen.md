# World generation & veins

Back to [INDEX](INDEX.md). Files: `src/data/worlds.js` (definitions), `src/game/voxel.js` (`World`). Related: [rendering](rendering.md) (meshing), [gameplay](gameplay.md) (digging), [data-model](data-model.md).

## Coordinates
- Block `(x, y, z)`: x east, z south, **y = depth in blocks** (0 = surface layer). 1 block = **5 m** of depth for display (`metersPerTile`), so layer depths match the encyclopedia.
- three.js space: block fills X `[x,x+1]`, Y `[-y-1,-y]`, Z `[z,z+1]` → the surface is the plane `Y = 0`.
- Storage: `Uint8Array host`, `ore`, `dug`; index `(y*d + z)*w + x`. Out-of-bounds below/around = `T.CORE` (solid, never meshed); above surface = air.
- Sizes: **Earth 96×96×260** (grew from 64×64 in Dec 2026, base moved 16 blocks in: `def.grew`), Moon 48×48×120, Asteroid 40×40×90. Full Earth generation ≈ 240 ms in node.
- **World border (Minecraft-style):** the outermost ring of columns (`World.isBorder`) is undiggable (`dig` refuses, `hardness` = 99, feed says WORLD BORDER) and caves cut into it are refilled after generation, so a hole at the edge always has a rock wall. The player is clamped 1.3 blocks inside the map; render3d draws a striped wall that fades in near the edge. Outside the map is only the decorative ground plane.

## Block types (`worlds.js`)
- `HOSTS[T.*]`: host rock with `digMohs`, texture `style`, optional `drop` item. `T.MAGMA` is `liquid` + `glow`. `T.PAD` = unbreakable base foundation (covers `def.base` rect on layer 0).
- `ORES[O.*]`: ore overlay on a host; `digMohs` (gameplay hardness), texture `style`, item id. Ore hardness wins over host unless the host is unbreakable.

## Generation order (`World.generate`)
1. Columns: Earth soil → limestone/sandstone (3D noise bands) → granite (~350 m) → basalt (~740 m) → peridotite floor. Moon: regolith → mare basalt → anorthite. Asteroid: chondrite.
2. Earth only: clay/sand pockets (extra ones right by the base), 4 kimberlite pipes (vertical carrots in basalt).
3. **Veins** (`placeVeins`), then **scatter**, then forced starter ore near the base.
4. Caves = random-walk worms (carved *after* ores so walls show ore). Earth magma pockets below ~840 m.
5. Base pad.

## Veins (the user asked for these)
Each vein def: `{ id, name, note?, shape, y:[min,max] rows, hosts:[T...], count (per 64×64 area), size:[rMin,rMax], fill?, min:[[item, weight] ×1–3] }`.
- `blob` = ellipsoid pocket, `lens` = flat wide bed (evaporites, BIF, coal seams), `sheet` = thin tilted plane (hydrothermal vein filling a crack, steep dip).
- Each cell picks a mineral by weight → veins are mixes of 1–3 **real associations** (sourced from each mineral's Wikipedia "occurrence"): galena+sphalerite+fluorite (MVT), realgar+orpiment, stibnite+realgar, cinnabar+stibnite, halite+gypsum+sulfur (evaporite), hematite+magnetite+quartz (BIF), malachite+azurite (oxidized zone), chalcopyrite+pyrite+gold (porphyry), quartz+wolframite+cassiterite (greisen), quartz+spodumene+emerald (pegmatite), quartz+gold+pyrite, ilmenite+magnetite, cassiterite+magnetite+gold (placer)…
- `scatter`: single blocks at "1 in n" per host block (ammonite, diamond 1/85 & pyrope 1/18 in kimberlite, rare emerald, He-3 on the Moon).
- `NOTE_TRIGGERS` (worlds.js): first dig of a mineral unlocks a Field Note (n_hydro, n_mvt, n_evaporite, n_supergene, n_porphyry…).
- `check.mjs` enforces 1–3 minerals per vein and that every vein mineral actually generates.

## Periodic-table veins
Phase 1 + 2 veins live in `phase1.js` / `phase2.js` (`P*_VEINS`, `P*_SCATTER`, host sets resolved in worlds.js `HOSTSETS`) and are appended to Earth. Phase 2 adds pitchblende (uraninite + fluorite), unconformity uranium, monazite placer, carbonatites (bastnäsite + baryte + fluorite; pyrochlore + apatite), xenotime–zircon, LCT (lepidolite + pollucite + spodumene) and Ta–Sn pegmatites, plus monazite/uraninite scatter in granite.

## Rarity ("1 in N", REx-style)
`World.countOres()` after generation; `world.rarity(item)` = solid breakable blocks / count. Shown in the pickup feed ("1/5,000"), a "RARE FIND!" toast at ≥1/1500 (`G.foundOre`), and the encyclopedia "Where to find it" (for visited worlds; other worlds are generated once and cached by `G.rarity`). Typical Earth values: coal ~1/120, quartz ~1/100, malachite ~1/700, ruby ~1/5700, diamond ~1/18000.

## Saving
Only the `dug` bitmap is saved, run-length encoded (`packDug` / `applyDug`, comma-separated base-36 runs) per world in `st.dug[worldId]`. Generation is deterministic from `st.seed`, so worlds rebuild exactly. Editing generation **changes existing worlds** (dug holes stay but ores move) — acceptable, but note it in the changelog.
- Save version **3**: when a world grows, `deserialize` remaps `st.dug[id]` with `remapDug` and shifts `st.player` by `grew.by` (v2→v3 = Earth 64→96). Trees are saved by index, so only append new trees.
