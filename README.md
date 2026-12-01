# ⛏️ Orebit

**Play: https://protoknight12.github.io/EducationalDiggingGame/**

A first-person, Doom-style (2.5D) pixel-art mining game about a little robot called **Bit**, built with three.js. Dig anywhere through a 3D underground, find real minerals in real mineral veins (galena + sphalerite + fluorite, realgar + orpiment, quartz + gold…), smelt and refine them with real chemistry, research upgrades, build a GregTech-lite factory and fly to the Moon and an asteroid. Every material unlocks an encyclopedia entry with its formula, crystal structure, composition, uses, trivia and how rare it is.

Runs in any browser with WebGL — phones (touch joystick + look) and PC (mouse + keyboard) — and is built to stay smooth on old devices.

![The base](media/surface.png)

| Real reactions in the Factory | Encyclopedia | Research |
|---|---|---|
| ![](media/factory.png) | ![](media/encyclopedia.png) | ![](media/lab.png) |

| Laser scanner: ore veins through rock | Magma deep down | The Moon |
|---|---|---|
| ![](media/scan.png) | ![](media/magma.png) | ![](media/moon.png) |

## Controls
- **PC:** click to grab the mouse · WASD move · mouse look · hold **left mouse** (or F) to drill · **Space** thrusters · **Shift** dive · **E** use / open the Inventory · **Q** scan · **T** teleport beacon · **X** dynamite · Esc menu
- **Phone:** left thumb = move, drag on the right = look, **DRILL**, **▲** thrusters, **▼** dive, **USE / BAG**

## What's in it
- **Mohs-gated drilling**: your drill only cuts materials at or below its Mohs hardness (copper 4 → bronze 5.5 → steel 7 → tungsten carbide 9 → diamond 10.5)
- No battery: trips are limited by depth, drill hardness and cargo space
- Real geology in 3D: soil → limestone/sandstone → granite → basalt with magma → diamond-bearing kimberlite pipes; ~20 vein types of 1–3 associated minerals, plus rare single finds with "1 in N" rarity
- REx-style drill abilities: vein follower, 3×3 hammer drill, fusion blast
- 10 machines, 70 recipes with real equations (bloomery, blast furnace, Bayer, Hall–Héroult, chloralkali, Downs cell, contact process, Hunter process, HPHT diamond…)
- Minecraft-style Inventory screen with Bag, Factory, Research, Market, Encyclopedia, Goals and Rocket
- 36-node skill tree, 27 guided goals, Moon + asteroid mining with H₂/O₂ rocket fuel
- ~100-entry encyclopedia with structure diagrams and composition computed from each formula

See [DESIGN.md](DESIGN.md) for the design and [kb/INDEX.md](kb/INDEX.md) for how the code works.

## Develop
```bash
npm install
npm run build              # bundles src/ → docs/ (served by GitHub Pages)
npm run dev                # rebuild on change
npm test                   # data integrity, progression reachability, world generation
python3 tests/play3d.py    # headless 3D gameplay test + screenshots (Playwright + Chrome)
npx serve docs             # play locally at http://localhost:3000
```

## Credits
- Mineral & chemical data checked against Wikipedia (Nov 2026); uses/trivia are summaries of the linked articles (CC BY-SA). In-game quantities are simplified for fun.
- 3D: [three.js](https://threejs.org) (MIT). All pixel art is drawn in code. Font: [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) (SIL OFL).
- Inspired by Motherload, REx: Reincarnated, Doom, Minecraft, Forager, Terraria and the GregTech mods.
