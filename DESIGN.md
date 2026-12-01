# Orebit — Design Document (3D edition)

Working title: **Orebit** (ore + orbit + drill bit). Repo: `protoknight12/EducationalDiggingGame`. Implementation notes: [kb/INDEX.md](kb/INDEX.md).

## Vision
- Mining game where you dig up **real** minerals, gems, stones and materials, with an in-game encyclopedia (formula, structure, uses, trivia, rarity).
- Progress through a **skill tree** paid for with materials you dig, find or buy.
- Build a **GregTech-lite factory** using real chemistry (and non-dug materials like wood and latex).
- **Go to space** for things Earth doesn't have (Moon He-3, asteroid platinum).
- Hero: **Bit**, a little robot. Runs in any browser, on old phones and on PC.

## Look: 2.5D "boomer shooter"
First person, Doom style: **3D blocks wrapped in 16×16 pixel textures**, **flat pixel sprites** (buildings, trees, item drops, clouds) that turn to face you, a low-res render scaled up with crisp pixels, fog-based darkness underground (your lamp), and a 2D pixel-art GUI. Bit's drill is held Minecraft-style in the bottom-right and swings while you mine. All art is drawn in code.

## Gameplay (inspired by REx: Reincarnated + Motherload)
1. Dig in **any direction** through a fully 3D underground (64×64 blocks across, 260 deep on Earth; 1 block = 5 m).
2. Ores fly into your **cargo**. No battery: you can mine as long as you like — only **depth, drill hardness and cargo space** limit a trip.
3. Fly back up with thrusters and land in the base: cargo unloads into storage. The Repair Pad fixes your hull (only falls and magma hurt).
4. Open the **Inventory** (E) — one Minecraft-style screen with Bag, Factory, Research, Market, Encyclopedia, Goals and Rocket tabs.
5. Every find shows its rarity ("1/5,000"); very rare finds get a **RARE FIND!** announcement.

### The Mohs gate
Your drill can only cut materials at or below its Mohs number: copper 4 → bronze 5.5 → steel 7 → tungsten carbide 9 → diamond 10.5 (the diamond drill needs HPHT-pressed synthetic diamond).

### Real mineral veins
Ores come in veins of **1–3 minerals that really occur together**:

| Vein | Minerals | Where |
|---|---|---|
| Coal seam | coal (+ pyrite nodules) | 10–450 m |
| Oxidized copper zone | malachite + azurite | 10–225 m |
| Placer gravel | cassiterite + magnetite + gold | sand pockets, 5–170 m |
| Bauxite laterite | bauxite + hematite | 20–180 m |
| Evaporite bed | halite + gypsum + sulfur | 90–340 m |
| Banded iron formation | hematite + magnetite + quartz | 60–360 m |
| Mississippi Valley-type | galena + sphalerite + fluorite | limestone, 75–625 m |
| Low-temperature hydrothermal veins | realgar + orpiment · stibnite + realgar · cinnabar + stibnite | 125–700 m |
| Porphyry copper | chalcopyrite + pyrite + gold | granite |
| Greisen vein | quartz + wolframite + cassiterite | granite |
| Pegmatite | quartz + spodumene + emerald | granite |
| Gold–quartz vein | quartz + gold + pyrite | 300–1125 m |
| Magmatic Fe–Ti | ilmenite + magnetite | basalt |
| Kimberlite pipes | diamond (~1 in 85 blocks of pipe), pyrope garnet | below ~930 m |
| Moon / asteroid | He-3 in regolith, ilmenite basalt, meteoritic kamacite / iron–nickel + platinum | |

### Drill abilities (Power Tools branch)
Vein Follower (breaks touching blocks of the same ore), Hammer Drill (chance to break a whole 3×3 face), He-3 Fusion Core (chance of a 3×3×3 blast).

## Machines & real reactions
Furnace (bricks, charcoal, Cu from malachite/azurite, Sn, Pb, Zn, Hg, Sb, glass, quicklime, plaster of Paris) · Alloy Smelter (bronze, brass) · Crusher (ore doubling) · Blast Furnace (pig iron from hematite/magnetite, chalcopyrite smelting, steel incl. fluorite flux, Si, W, WC, Ni) · Assembler (wire, motors, circuits, Pb–Sb lead–acid cells, Li-ion, ruby laser, He-3 fusion cell, Pt catalyst) · Water Pump · Electrolyzer (water splitting, chloralkali, Downs cell, Hall–Héroult) · Chemical Reactor (contact process, pyrite route to H₂SO₄, vulcanization, Bayer, Li₂CO₃, WO₃, TiCl₄, Hunter process) · HPHT Press · Launch Pad. Rocket fuel is liquid H₂ + O₂.

## Skill tree (36 nodes, 9 branches)
Drill tiers, drill speed, Power Tools, hull (+ shock absorbers, heat shield), cargo, mobility, vision (geologist sparkle through walls, lanterns: glass → tungsten → mercury-vapour, ruby laser scanner), industry (overclock, trade, Pt catalysis), space (Rocket Mk I/II).

## Encyclopedia
~100 entries in 8 tabs (rocks, ores, gems, metals, chemicals, materials, components, field notes), unlocked on discovery. Each has formula, composition by mass, a structure diagram, Mohs bar with your drill marked, uses, trivia, **where to find it with real vein partners and "1 in N" rarity**, how it's made and what it's for, plus a Wikipedia link. Field notes: Mohs scale, placers, BIFs, pegmatites, kimberlite pipes, hydrothermal veins, MVT deposits, evaporites, the oxidized zone, porphyry copper, Kola borehole, He-3.

## Goals
27 sequential goals walk you through every system, from "Collect 6 clay" to "Dig a natural diamond" and "Complete the encyclopedia".

## Tech
three.js r160 (WebGL1-capable), esbuild ES2015 bundle, low internal resolution, chunked voxel meshes with only exposed faces, fog lighting, auto low-effects mode, keyboard + mouse (pointer lock) + touch joystick/look layout, WebAudio SFX, localStorage saves (dug blocks run-length encoded; old 2D saves migrate), offline machine progress (2 h).

## Ideas for later
Mars, uraninite/nuclear power, oil & plastics, conveyors, music, achievements, museum at base, Bulgarian translation, sprites made with a pixel-art tool, REx-style timed events (one ore temporarily more common).
