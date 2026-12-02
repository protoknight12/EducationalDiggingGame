# Decisions & owner preferences

Back to [INDEX](INDEX.md). Read this before redesigning anything. Owner: Boyan (repo `protoknight12/EducationalDiggingGame`).

## Stated by the owner
- Mobile-first pixel-art mining game with **real** minerals and **real chemistry**; skill tree; factory GregTech-lite (fun > realism); space mining; encyclopedia (structure, uses, trivia); must run on **old devices** and be playable on **PC**; data sourced online (Wikipedia); don't include every material — enough that every system works.
- Dec 2026: **go 3D with three.js**, keep pixel art: **Doom / 2.5D "boomer shooter" style** = 2D pixel GUI + pixel-textured 3D geometry + camera-facing 2D sprites.
- Gameplay **like REx: Reincarnated** (Roblox) — mechanics only, no names/art copied.
- Pacing: keep Orebit's loop; make some resources rarer than others; ores in **veins of 1–3 materials that really occur together** (Wikipedia associations, e.g. realgar/orpiment/stibnite).
- **No energy**: mine as long as you want; limits = depth, drill strength, inventory size.
- Touch controls in first person are OK with the owner.
- **Replace** the 2D version (not alongside). Port **all** existing content.
- Drill held **like Minecraft** (bottom-right, angled). **All menus inside one Inventory screen like Minecraft** (E).
- Keep this `kb/` of linked notes so sessions don't re-read files.
- Dec 2026: **all 118 elements** coming in phases with real production routes, several item forms per element where needed, hybrid big machines (accelerator/reactor/fusion), radiation as a hazard → [elements-plan](elements-plan.md).
- Dec 2026: overworld **bigger** + a **Minecraft-style world border** instead of seeing out of holes at the map edge. Minecraft and GregTech are OK as *style inspiration* for textures (no copied assets). Liquids in icons must look like liquids.
- Dec 2026: recipes and build costs must be **realistic** — machines/rockets cost what they are really made of (e.g. no firebrick rockets). See [data-model](data-model.md) realism pass.
- Block **textures must stay connected** across neighbouring blocks (no visible tile grid) — see [rendering](rendering.md).

## Made during the rewrite (change if the owner disagrees)
- True voxel 3D under the hood (Doom's engine can't stack rooms; digging needs it). 1 block = 5 m of depth for display.
- three.js pinned to **r160** (last with WebGL1 fallback) for old phones.
- Hull kept only for hazards (falls, magma); Repair Pad heals for free.
- Battery skills became REx-like drill abilities (vein follower, hammer 3×3, fusion blast).
- Player is 0.9 blocks tall so 1×1 tunnels work; auto step-up for staircases.
- Buildings/trees are billboards; the base sits on an unbreakable concrete pad.
- Rocket launch requires standing at the Rocket Pad/Lander even though the Rocket tab is in the Inventory.
- Pixel-art / Blender MCP servers: still not registered in the desktop app as of 2026-12-01 (only `jetbrains`), and the session can't edit the Claude config folder. All art remains code-drawn, which is the project rule anyway.
