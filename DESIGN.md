# Orebit — Design Document

Working title: **Orebit** (ore + orbit + drill bit). Repo: `protoknight12/EducationalDiggingGame`.

## Vision (from the brief)
- Mobile-first pixel-art mining game where you dig up **real** minerals, gems, stones and materials.
- Progress through a **skill tree** paid for with materials you dig, find or buy.
- **Go to space** to mine things Earth doesn't have.
- Build a **factory** that also uses non-dug materials (wood, latex/rubber…) to make upgrades. Everything uses real materials and real chemical reactions.
- Hero: **a little robot** ("Bit").
- Art references: Forager, Stardew Valley, Minecraft, Terraria.
- Fun first. Use GregTech / GT:New Horizons as the reference for tech depth, but far less grindy and less realistic.
- An **encyclopedia** with chemical structure, uses, trivia etc.
- Must run on **older devices** and be playable on **PC**.
- Material, tool and machine info sourced from online references (Wikipedia, checked Nov 2026).
- **Scope rule:** don't include every material. Include enough that every system works and can be tested in-game.

## Core loop
1. Drill down (Motherload-style: down + sideways, no digging up), collect ores into limited cargo.
2. Watch energy (battery) and hull. Fly back up with thrusters.
3. Landing at base auto-unloads cargo into storage. The charging pad refills energy for free.
4. Process materials in machines → build better machines → research upgrades in the Lab.
5. Deeper layers need harder drills; space needs rockets and fuel.

## Key mechanic: the Mohs gate
Your drill has a **Mohs number**. It can only cut materials at or below it. That's both the progression gate and the lesson.

| Drill | Mohs | Opens up |
|---|---|---|
| Copper (start) | 4 | soil, clay, limestone, sandstone, coal, malachite, placer cassiterite |
| Bronze | 5.5 | hematite (iron) |
| Steel | 7 | granite & basalt layers, quartz, wolframite, spodumene |
| Tungsten carbide | 9 | emerald, ruby |
| Diamond | 10.5 | natural diamond (in kimberlite pipes) |

The diamond drill needs **synthetic diamond** from an HPHT press (graphite → diamond), like the real thing.

## World layers (Earth, 64×260 tiles, 5 m/tile)
Soil (0–45 m) → limestone/sandstone sediments (to ~360 m) → granite (~360–790 m) → basalt with magma (~740–1250 m) → kimberlite pipes (diamonds) → peridotite mantle floor (unbreakable).
Geology is real-ish: cassiterite in sandy **placer** pockets, hematite in long **banded iron formation** lenses, spodumene/emerald in granite **pegmatites**, diamonds only in **kimberlite pipes**, ammonite fossils in limestone.

Space:
- **Moon** (gravity 0.32): regolith with **helium-3**, mare basalt rich in **ilmenite** (titanium), anorthite highlands.
- **Asteroid** (gravity 0.13): chondrite with **kamacite** (iron-nickel) and **native platinum**.

## Machines (GregTech-lite) and real reactions
| Machine | Recipes (real chemistry, simplified amounts) |
|---|---|
| Furnace (bloomery/kiln) | bricks, charcoal (pyrolysis), copper from malachite, tin from cassiterite, lead from galena, glass, quicklime |
| Alloy Smelter | bronze (3 Cu : 1 Sn) |
| Crusher | **ore doubling** (1 ore → 2 crushed), quartz → sand |
| Blast Furnace | pig iron (Fe₂O₃ + 3CO), steel (cementation), silicon (SiO₂ + 2C), tungsten (WO₃ + 3H₂), tungsten carbide, nickel from kamacite |
| Assembler | wire, motors, circuit boards, lead–acid & Li-ion cells, ruby laser, He-3 fusion cell, Pt catalyst |
| Water Pump | water |
| Electrolyzer | water splitting, chloralkali (NaOH + Cl₂ + H₂), Downs cell (Na + Cl₂), Hall–Héroult aluminium |
| Chemical Reactor | sulfuric acid (contact process), vulcanized rubber, Bayer alumina, lithium carbonate, WO₃, TiCl₄ (chloride process), titanium (Hunter process) |
| HPHT Press | synthetic diamond |
| Launch Pad | enables rockets |

Rocket fuel is real: liquid H₂ + O₂ from the electrolyzer.

## Skill tree (35 nodes, 9 branches)
Drill tiers, drill speed, power (wiring → lead–acid → bank → Li-ion → He-3 fusion), hull (+ shock absorbers, heat shield), cargo, mobility (thrust, treads, H₂ thrusters, Ni superalloy nozzles), vision (geologist sparkle, lantern, tungsten lamp, ruby laser scanner), industry (overclock ×2, trade, Pt catalysis), space (Rocket Mk I/II).

## Encyclopedia
80 entries in 8 tabs, each unlocked on first discovery (+coins). Entries include:
- formula with subscripts, element **composition by mass** and molar mass (computed from the formula)
- a **structure diagram**: crystal-system unit cells, FCC/BCC/HCP metal lattices, rock-salt, diamond cubic, graphene layers, amorphous glass, polymer chains, sulfur-vulcanized rubber, cellulose, alloys (substitutional vs interstitial), molecules (H₂O, H₂SO₄, TiCl₄…), the He-3 nucleus, mineral-grain mosaics for rocks
- Mohs bar with your current drill marked, density, structure, value
- real-world uses, trivia, where to find it in-game, how it's made, what it's used for, Wikipedia source link
- Field Notes: Mohs scale, placer deposits, BIFs, pegmatites, kimberlite pipes, Kola Superdeep Borehole, He-3 & solar wind

## Goals
26 sequential goals walk the player through every system, from "Collect 6 clay" to "Dig a natural diamond" and "Complete the encyclopedia".

## Tech
- Vanilla JS modules bundled by esbuild into **one ES2015 file** (~180 KB) for old browsers; no frameworks, no image assets. All pixel art is drawn in code.
- Low-res canvas scaled with crisp pixels; terrain cached in 16×16-tile chunk canvases (few draw calls per frame).
- Auto "low effects + 30 FPS" mode on slow devices; manual toggles in Settings.
- Keyboard + multi-touch pad (slide between buttons) + mouse.
- WebAudio-synthesized SFX.
- localStorage autosave, export/import save codes, offline machine progress (up to 2 h).
- `tests/check.mjs` simulates progression from a fresh save and proves every item, machine and skill is reachable.

## Ideas for later
More planets (Mars: hematite "blueberries", perchlorates, water ice), uraninite and nuclear power, an oil/plastics chain, more alloys (brass, stainless), automation conveyors between machines, music, achievements, a museum display at base, Bulgarian translation.
