# ⛏️ Orebit

**Play: https://protoknight12.github.io/EducationalDiggingGame/**

A pixel-art mining game about a little robot called **Bit**. Dig up real minerals, smelt and refine them with real chemistry, research upgrades, build a GregTech-lite factory and fly to the Moon and an asteroid. Every material unlocks an encyclopedia entry with its formula, crystal structure, composition, uses and trivia.

Runs in any browser — phones (touch pad) and PC (keyboard) — and is built to stay smooth on old devices.

![Surface](media/surface.png)

| Factory with real reactions | Encyclopedia | Research Lab |
|---|---|---|
| ![](media/factory.png) | ![](media/encyclopedia.png) | ![](media/lab.png) |

![The Moon](media/moon.png)

## Controls
- **PC:** ← → / A D move · ↓ / S drill · push into walls to drill sideways · ↑ / W / Space fly · **E** use building · **B** encyclopedia · **I** bag · **J** goals · **Q** scan · **T** teleport beacon · **X** dynamite · Esc menu
- **Phone:** ◀ ▼ ▶ on the left, ▲ to fly, **E** to use buildings

## What's in it
- **Mohs-gated drilling**: your drill only cuts materials at or below its Mohs hardness (copper 4 → bronze 5.5 → steel 7 → tungsten carbide 9 → diamond 10.5)
- Realistic layered geology: placer cassiterite, banded iron formations, granite pegmatites, kimberlite pipes with diamonds, magma
- 10 machines, 50+ recipes with real equations (bloomery, blast furnace, Bayer, Hall–Héroult, chloralkali, Downs cell, contact process, Hunter process, HPHT diamond…)
- GregTech-style ore doubling with the crusher
- 35-node skill tree, 26 guided goals, Moon + asteroid mining with H₂/O₂ rocket fuel
- 80-entry encyclopedia with structure diagrams and composition computed from each formula

See [DESIGN.md](DESIGN.md) for the full design.

## Develop
```bash
npm install
npm run build        # bundles src/ → docs/ (served by GitHub Pages)
npm run dev          # rebuild on change
npm test             # data integrity + progression reachability
python3 tests/play.py      # headless gameplay test (needs Playwright + Chrome)
python3 tests/persist.py   # save/load, hazards, travel
python3 tests/browser.py   # screenshots of every screen
python3 tests/jetpack.py   # measures touch → jetpack response time
```

## Credits
- Mineral & chemical data checked against Wikipedia (Nov 2026); uses/trivia are summaries of the linked articles (CC BY-SA). In-game quantities are simplified for fun.
- All pixel art is drawn in code. Font: [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) (SIL OFL).
- Inspired by Motherload, Forager, Terraria, Stardew Valley and the GregTech mods.
