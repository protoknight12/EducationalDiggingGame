# Data model

Back to [INDEX](INDEX.md). Files: `src/data/*.js`, `src/game/state.js`. Related: [worldgen](worldgen.md), [gameplay](gameplay.md), [ui](ui.md).

## Items (`items.js`)
`LIST` entries: `id, name, cat` (rock/ore/gem/metal/chem/material/component/note), `formula` (+`calc` when the display formula doesn't parse, e.g. `CaSO4·2H2O` → `CaSO4(H2O)2`), `mix`, `mohs`, `density`, `crystal`, `struct` (diagram key), `icon` (template in `icons.js`), `pal` [highlight, light, mid, dark] (drives icons, ore overlays, particles), `value`, `about`, `uses[]`, `trivia[]`, `wiki`. `CRUSHABLE` auto-generates `crushed_*` items (GregTech ore doubling). Facts were checked against Wikipedia (Nov–Dec 2026); text is paraphrased.

3D update added: azurite, chalcopyrite, pyrite, magnetite, sphalerite, fluorite, gypsum, realgar, orpiment, stibnite, cinnabar, pyrope; zinc, brass, antimony, mercury; plaster of Paris; field notes n_hydro, n_mvt, n_evaporite, n_supergene, n_porphyry. New elements in `elements.js`: F, Zn, As, Sb, Hg.

## Recipes (`recipes.js`)
`MACHINES` (cost, coins) and `RECIPES` `{id, m, in:[[id,n,altCrushed?]], out, t, eq, note}`; `'#fuel'` = coal or charcoal. New recipes: azurite→3Cu, sphalerite→Zn, stibnite+Fe→Sb, cinnabar→Hg, gypsum→plaster, brass, magnetite→3Fe, chalcopyrite+sand→Cu+S, fluorite-fluxed steel, pyrite→H₂SO₄+hematite. Lead–acid cells now need antimony; Launch Pad needs plaster; Hydraulic Drive needs brass.

## Skills (`skills.js`)
`fx: {set, mul, add, flag}` applied by `state.recomputeStats` onto `st.stat`. Stats: drillPower, drillSpeed, hullMax, cargoMax (16 base), moveSpeed, thrust, light (fog distance, 9 base), sellMult, machineSpeed, chemSpeed, fallDmg, heatDmg, veinMine, areaChance, blastChance, geo, scanner, moon, asteroid. The old Power (battery) branch became **Power Tools** (same ids `p_*` so saves keep them).

## Quests (`quests.js`)
Linear chain; `check(g)` with helpers `total, made, built, skill, visited, stat, encyDone`. 27 goals (added "Make 3 Brass").

## Save (`state.js`)
`localStorage['orebit_save_v2']`, `v: 2`. Fields: seed, coins, world, cargo, storage, skills, machines, discovered, made, stats, questIdx, visited, `dug{worldId: RLE}`, trees, `player{world,x,y,z,yaw,pitch,hull}`, settings `{sound, lowfx, bigPixels, touch, sens, invertY}`. **v1 (2D) saves migrate**: progress kept, cargo moved to storage, worlds and position reset, `st.migrated` shows a one-time toast. Export/import = base64 JSON.
