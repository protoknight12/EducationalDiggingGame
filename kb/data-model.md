# Data model

Back to [INDEX](INDEX.md). Files: `src/data/*.js`, `src/game/state.js`. Related: [worldgen](worldgen.md), [gameplay](gameplay.md), [ui](ui.md).

## Items (`items.js`)
`LIST` entries: `id, name, cat` (rock/ore/gem/metal/chem/material/component/note), `formula` (+`calc` when the display formula doesn't parse, e.g. `CaSO4·2H2O` → `CaSO4(H2O)2`), `mix`, `mohs`, `density`, `crystal`, `struct` (diagram key), `icon` (template in `icons.js`), `pal` [highlight, light, mid, dark] (drives icons, ore overlays, particles), `value`, `about`, `uses[]`, `trivia[]`, `wiki`. `CRUSHABLE` auto-generates `crushed_*` items (GregTech ore doubling). Facts were checked against Wikipedia (Nov–Dec 2026); text is paraphrased.

3D update added: azurite, chalcopyrite, pyrite, magnetite, sphalerite, fluorite, gypsum, realgar, orpiment, stibnite, cinnabar, pyrope; zinc, brass, antimony, mercury; plaster of Paris; field notes n_hydro, n_mvt, n_evaporite, n_supergene, n_porphyry. New elements in `elements.js`: F, Zn, As, Sb, Hg.

### Periodic-table update (phase 1, `phase1.js`)
- Items with `el: 'Fe'` are pure elements; `ITEM_OF_ELEMENT[sym]` → item id (existing items tagged via `ELEMENT_OF`). `elements.js` has **all 118** elements with `p/g` (period/group; p 9/10 = f-block strip), `st` (s/l/g at 20 °C), `syn` (no stable isotope).
- Forms (`cat: 'form'`, hidden from the encyclopedia, like crushed ores): `dust_aluminium`, `dust_magnesium`, `plate_iron`, `plate_steel`, `plate_copper`, `gear_steel` — generated from `P1_FORMS`, coloured like the base metal. Add forms **only when a recipe needs them** (owner).
- New machines: Press (plates/gears), Evaporation Pond (bittern), Air Separator (N₂/O₂/Ar/Ne/Kr/Xe). New minerals + `bittern`; 26 element items; 14 Earth veins + zircon scatter.

### Phase 2 (`phase2.js`)
- New item fields: `rad` (radiation per unit), `half` (half-life, game s), `decayTo`. Form `dust_iron` (Haber catalyst).
- Machines: `leach` (Hydrometallurgy Plant — all leaching/solvent extraction, PGM refining, reprocessing), `centrifuge` (UF₆ enrichment), `reactor` (irradiation; each run uses a fuel rod; `structure: true`).
- Chains: uraninite → yellowcake (+ residue → radium/protactinium/radon) → UF₆ → enriched UF₆ → UO₂ pellets → fuel rods; reactor breeds Pu, Po, Ac, Cm; PUREX of spent fuel → U/Pu/Np, Tc/Pm; aged Pu → Am. Rare earths: crack bastnäsite/monazite (light) or xenotime (heavy) → solvent extraction + calcium reduction per element. PGMs from pentlandite or platinum + aqua regia. By-products: Ga (Bayer), Cd/In/Ge (zinc), Se/Te (copper anode slime), Re (molybdenite), Tl (pyrite), Sc (ilmenite), Hf (zircon), Rb (lepidolite), Cs (pollucite).

### Phase 3 (`phase3.js`)
- Category `synthetic` (Encyclopedia tab "Synthetic Elements"). Superheavy samples have `half` 15–900 game s and `decayTo: null`.
- Machines `fusion` (tokamak: deuterium + tritium/he3 → plasma_charge + helium4) and `accelerator` (target + beam + plasma_charge → element), both `structure: true` base billboards.

## Recipes (`recipes.js`)
`MACHINES` (cost, coins) and `RECIPES` `{id, m, in:[[id,n,altCrushed?]], out, t, eq, note}`; `'#fuel'` = coal or charcoal. New recipes: azurite→3Cu, sphalerite→Zn, stibnite+Fe→Sb, cinnabar→Hg, gypsum→plaster, brass, magnetite→3Fe, chalcopyrite+sand→Cu+S, fluorite-fluxed steel, pyrite→H₂SO₄+hematite. Lead–acid cells now need antimony; Hydraulic Drive needs brass (+ plaster moulds).

### Realism pass (Dec 2026, owner: "no rocket made of firebricks")
Build costs use what the real thing is made of. Launch Pad = concrete + steel + firebrick flame trench; Nuclear Reactor = concrete containment; Rocket Mk I = aluminium tanks, copper engine, steel, circuits, rubber O-rings; Mk II = titanium, nickel superalloy, aluminium; heat shield = alumina + quartz tiles; Alloy Smelter = firebrick + clay crucibles; Blast Furnace = firebrick, copper tuyeres, lime mortar; Crusher = iron + bronze. New items **cement** (Furnace: limestone + clay + gypsum) and **concrete** (Assembler: cement + sand + water + iron rebar). Glass = sand + limestone + wood ash ("forest glass"); LFP cells need phosphorus; synthetic diamond needs an iron solvent-catalyst. When adding recipes, keep to real materials.

## Skills (`skills.js`)
`fx: {set, mul, add, flag}` applied by `state.recomputeStats` onto `st.stat`. Stats: drillPower, drillSpeed, hullMax, cargoMax (16 base), moveSpeed, thrust, light (fog distance, 9 base), sellMult, machineSpeed, chemSpeed, fallDmg, heatDmg, veinMine, areaChance, blastChance, geo, scanner, moon, asteroid. The old Power (battery) branch became **Power Tools** (same ids `p_*` so saves keep them).

## Quests (`quests.js`)
Linear chain; `check(g)` with helpers `total, made, built, skill, visited, stat, encyDone`. 27 goals (added "Make 3 Brass").

## Save (`state.js`)
`localStorage['orebit_save_v2']`, `v: 3` (v2→v3 shifts Earth tunnels/player for the 96×96 map, see [worldgen](worldgen.md)). Fields: seed, coins, world, cargo, storage, skills, machines, discovered, made, stats, questIdx, visited, `dug{worldId: RLE}`, trees, `player{world,x,y,z,yaw,pitch,hull}`, settings `{sound, lowfx, bigPixels, touch, sens, invertY}`. **v1 (2D) saves migrate**: progress kept, cargo moved to storage, worlds and position reset, `st.migrated` shows a one-time toast. Export/import = base64 JSON.
