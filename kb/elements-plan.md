# Periodic table update — plan

Back to [INDEX](INDEX.md). Owner's idea (Dec 2026): every one of the 118 elements becomes obtainable, each through its **real production route** (mined mineral → process → element; or air/sea separation; or reactor; or particle accelerator). Related: [data-model](data-model.md), [gameplay](gameplay.md), [decisions](decisions.md).

## Status
- **Phase 1 — done (Dec 2026).** 47 elements obtainable. Code: `src/data/phase1.js` (minerals, element items, forms, machines, recipes, ores, veins, scatter, `LATER_PHASE`), merged by items.js / recipes.js / worlds.js. Periodic table view: Encyclopedia → Periodic Table (`encyclopedia.js periodicTableHTML`). Quests q_press, q_mg, q_air, q_alumino, q_el30, q_el47.
- **Phase 2 — done (Dec 2026).** 94 elements obtainable. Code: `src/data/phase2.js` (8 minerals, fuel-cycle/refinery intermediates, 47 element items, Hydrometallurgy Plant / Gas Centrifuge Cascade / Nuclear Reactor, ~70 recipes, 8 veins + monazite/uraninite scatter, notes n_radio + n_carbonatite). Radiation: `src/game/radiation.js`. Reactor structure billboard at the base (`buildings[].requires`). Quests q_nd, q_yellow, q_shield, q_reactor, q_pu, q_el94.
- **Phase 3 — done (Dec 2026). All 118 elements obtainable.** Code: `src/data/phase3.js` — 24 synthetic elements (cat `synthetic`, icon `sample`, short `half` so superheavies decay in seconds; making one discovers it), fusion fuel (heavy water → deuterium, reactor-bred tritium, helium-4 alpha beams), Fusion Energy Cells (`plasma_charge`), Ca-48 beam material (centrifuge), NbTi superconducting magnets. Machines: **Fusion Reactor** (tokamak; D–T or D–He-3) and **Particle Accelerator** (each run burns energy cells), both base structures. Every element uses its historical discovery reaction (e.g. ²⁴⁹Cf + ⁴⁸Ca → Og; Es and Fm by high-flux reactor neutron capture). Note n_island. Quests q_fusion, q_accel, q_og, q_el118. `LATER_PHASE` is now empty.

## Owner's decisions (2026-12-02)
- **Phased rollout**: each phase ships playable.
- **Big machines = hybrid**: built from the Factory screen, then they **appear as big structures at the base** (accelerator ring, reactor dome, fusion torus) and need parts/upgrades to run.
- **Item forms**: an element gets **several forms where its uses need them** (e.g. iron ingot *and* iron dust), GregTech-style — not one fixed form for all.
- **Radiation = gameplay hazard**: radioactive items damage the hull while carried unless shielded (lead-lining research); short half-life items decay in storage.
- Textures: original art in a GregTech-like style (no copied GT assets — their texture licensing is unclear).

## Forms system (GregTech-like, only where needed)
`FORMS`: `ingot`, `nugget`, `dust`, `smalldust`, `plate`, `rod`, `gear`, `wire` (existing), `foil`, `gem`, `lump` (reactive metals stored under oil: Na, K…), `gascell` (gases), `fluidcell` (liquids: Br, Hg), `pellet` (fuel/radioactive), `sample` (synthetic, atoms-scale: "1 μg" display). Each element lists the forms it has; generic recipes convert forms (Crusher: ingot→dust; Furnace: dust→ingot; Press/Bender (new, cheap): ingot→plate, plate→gear/foil; Lathe: ingot→rod). Icons: one tinted template per form (drawn in the pixel-art MCP), coloured from the element's `pal`.

## New machines (by phase)
| Phase | Machine | Real thing | Makes |
|---|---|---|---|
| 1 | Bender/Press | metal forming | plates, gears, foil |
| 1 | Air Separator | cryogenic distillation of air | N₂, O₂, Ar, Ne, Kr, Xe |
| 1 | Evaporation Pond / Brine Works | seawater/brine processing | NaCl, KCl, MgCl₂, Br₂, I₂, LiCl |
| 1 | Electrolyzer (exists) | molten-salt electrolysis | Na, K, Li, Mg, Ca, Cl₂, F₂ |
| 2 | Leaching Tank + Solvent Extraction | hydrometallurgy | rare earths (La…Lu), Sc, Y, U |
| 2 | Centrifuge (gas) | isotope enrichment | enriched U |
| 2 | **Nuclear Reactor** (structure) | fission + neutron capture | Pu, Np, Am, Cm, Tc, Pm, (Po via Bi) |
| 3 | **Particle Accelerator** (structure: ring) | heavy-ion fusion of targets | Bk…Og (superheavy) |
| 3 | **Fusion Reactor** (structure: tokamak) | D-T / D-He3 fusion | He, energy; tritium breeding from Li |

## Element list with routes
Phase 1 = natural & common processes; 2 = rare/radioactive + reactor; 3 = synthetic (accelerator).

| Z | El | Ph | Source → route |
|---|---|---|---|
| 1 | H | 1 | water electrolysis (exists) |
| 2 | He | 1 | natural gas fraction / Moon He-3 (exists) |
| 3 | Li | 1 | spodumene (exists) / brine → LiCl electrolysis |
| 4 | Be | 1 | beryl (emerald exists) → BeF₂ + Mg reduction |
| 5 | B | 1 | borax (evaporite) → B₂O₃ + Mg |
| 6 | C | 1 | coal, graphite, diamond (exist) |
| 7 | N | 1 | air separation |
| 8 | O | 1 | air separation / electrolysis (exists) |
| 9 | F | 1 | fluorite → HF → electrolysis (KF·HF) |
| 10 | Ne | 1 | air separation |
| 11 | Na | 1 | halite → molten NaCl electrolysis (Downs cell) |
| 12 | Mg | 1 | seawater MgCl₂ electrolysis / dolomite (Pidgeon) |
| 13 | Al | 1 | bauxite → Bayer → Hall–Héroult (exists) |
| 14 | Si | 1 | quartz + carbon arc furnace (exists) |
| 15 | P | 1 | apatite (phosphorite) + C + SiO₂ furnace |
| 16 | S | 1 | native sulfur (exists) |
| 17 | Cl | 1 | brine electrolysis (exists) |
| 18 | Ar | 1 | air separation |
| 19 | K | 1 | sylvite (evaporite) → KCl + Na reduction |
| 20 | Ca | 1 | limestone → CaCl₂ electrolysis |
| 21 | Sc | 2 | by-product of U/REE/TiO₂ processing |
| 22 | Ti | 1 | ilmenite → Kroll (exists) |
| 23 | V | 1 | vanadinite / magnetite slag → V₂O₅ + Al |
| 24 | Cr | 1 | chromite → aluminothermic |
| 25 | Mn | 1 | pyrolusite → aluminothermic / electrolytic |
| 26 | Fe | 1 | hematite/magnetite blast furnace (exists) |
| 27 | Co | 1 | cobaltite / by-product of Cu-Ni ores |
| 28 | Ni | 1 | pentlandite / meteoritic kamacite (exists) |
| 29 | Cu | 1 | malachite, chalcopyrite (exist) |
| 30 | Zn | 1 | sphalerite (exists) |
| 31 | Ga | 2 | by-product of Bayer process liquor |
| 32 | Ge | 2 | by-product of sphalerite (zinc) refining |
| 33 | As | 1 | realgar/orpiment (exist) |
| 34 | Se | 2 | copper refinery anode slime |
| 35 | Br | 1 | brine + Cl₂ oxidation |
| 36 | Kr | 1 | air separation (trace) |
| 37 | Rb | 2 | lepidolite/pollucite (pegmatite) by-product |
| 38 | Sr | 1 | celestine → SrO + Al |
| 39 | Y | 2 | xenotime / REE ores |
| 40 | Zr | 1 | zircon → Kroll |
| 41 | Nb | 2 | pyrochlore → aluminothermic |
| 42 | Mo | 1 | molybdenite (porphyry by-product) → roast + H₂ |
| 43 | Tc | 2 | reactor: fission product (no stable isotope) |
| 44 | Ru | 2 | platinum-group metal refining |
| 45 | Rh | 2 | PGM refining |
| 46 | Pd | 2 | PGM refining (Ni-Cu ores) |
| 47 | Ag | 1 | galena by-product (Parkes) / native silver |
| 48 | Cd | 2 | sphalerite refining by-product |
| 49 | In | 2 | sphalerite refining by-product |
| 50 | Sn | 1 | cassiterite (exists) |
| 51 | Sb | 1 | stibnite (exists) |
| 52 | Te | 2 | copper anode slime |
| 53 | I | 1 | brine / caliche nitrate deposits |
| 54 | Xe | 1 | air separation (trace) |
| 55 | Cs | 2 | pollucite (pegmatite) |
| 56 | Ba | 1 | baryte → BaO + Al |
| 57–71 | La–Lu | 2 | bastnäsite/monazite → leaching + solvent extraction (Pm: reactor) |
| 72 | Hf | 2 | separated from zircon (Zr–Hf extraction) |
| 73 | Ta | 2 | tantalite/coltan (pegmatite) |
| 74 | W | 1 | wolframite (exists) |
| 75 | Re | 2 | molybdenite roasting flue dust |
| 76 | Os | 2 | PGM refining |
| 77 | Ir | 2 | PGM refining |
| 78 | Pt | 1 | asteroid / placer (exists) |
| 79 | Au | 1 | gold veins/placers (exists) |
| 80 | Hg | 1 | cinnabar (exists) |
| 81 | Tl | 2 | flue dust from sulfide roasting |
| 82 | Pb | 1 | galena (exists) |
| 83 | Bi | 1 | by-product of lead refining / bismuthinite |
| 84 | Po | 2 | reactor: Bi-209 neutron irradiation |
| 85 | At | 3 | accelerator: Bi + α particles |
| 86 | Rn | 2 | decay of radium (collected gas) |
| 87 | Fr | 3 | accelerator (Au + O) — seconds-long, "sample" only |
| 88 | Ra | 2 | uraninite residues (Curie's method) |
| 89 | Ac | 2 | reactor: Ra-226 neutron irradiation |
| 90 | Th | 2 | monazite |
| 91 | Pa | 2 | uraninite residues (trace) |
| 92 | U | 2 | uraninite (pitchblende) → yellowcake → UF₆ |
| 93 | Np | 2 | reactor: U-238 neutron capture |
| 94 | Pu | 2 | reactor: U-238 → Np → Pu |
| 95 | Am | 2 | reactor: Pu-241 decay |
| 96 | Cm | 2 | reactor: Pu/Am irradiation |
| 97 | Bk | 3 | high-flux reactor/accelerator: Am/Cm + α |
| 98 | Cf | 3 | high-flux irradiation of Cm/Bk |
| 99 | Es | 3 | high-flux irradiation (first found in H-bomb debris) |
| 100 | Fm | 3 | high-flux irradiation |
| 101 | Md | 3 | accelerator: Es + α |
| 102 | No | 3 | accelerator: Cm + C |
| 103 | Lr | 3 | accelerator: Cf + B |
| 104–118 | Rf–Og | 3 | accelerator: target + heavy-ion beam (e.g. Og: Cf-249 + Ca-48) |

## Gameplay notes
- New ores needed (phase 1): borax, sylvite, apatite, chromite, pyrolusite, vanadinite, cobaltite, pentlandite, celestine, zircon, molybdenite, baryte, bismuthinite, native silver (+ real vein associations from Wikipedia, 1–3 minerals per vein).
- Phase 2 ores: uraninite, monazite, bastnäsite, xenotime, pyrochlore, tantalite, pollucite, lepidolite; PGM concentrate from asteroid metal.
- Synthetic elements (phase 3) produce `sample` forms with real half-lives; superheavies decay within seconds/minutes → used immediately for research/achievements (the encyclopedia completes the table).
- Periodic table view in the Encyclopedia: 18-column grid, discovered elements coloured, click → element page (route, uses, trivia, Wikipedia link).
- All facts sourced from each element's Wikipedia article ("Production"/"Occurrence"/"Applications"), paraphrased.
