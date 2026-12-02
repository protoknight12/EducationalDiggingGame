# Orebit knowledge base — start here

Short, linked notes about how the game is built. Read the note for the part you're changing instead of re-reading the whole codebase. Each note lists the files it covers. **Keep notes in sync when you change code** (update the note in the same commit).

| Note | What it covers |
|---|---|
| [architecture.md](architecture.md) | Module map, the `G` game object, frame loop, how pieces talk |
| [data-model.md](data-model.md) | Items, recipes/machines, skills, quests, save format |
| [worldgen.md](worldgen.md) | Voxel world, coordinates, layers, **veins**, scatter, caves, rarity |
| [rendering.md](rendering.md) | Three.js setup, 2.5D/Doom look, atlas, chunk meshing, billboards, fog |
| [gameplay.md](gameplay.md) | Player physics, drilling + Mohs gate, drill abilities, drops, base, hazards |
| [controls.md](controls.md) | Keyboard/mouse/pointer-lock and the touch layout |
| [ui.md](ui.md) | HUD, viewmodel, feed/toasts, panels (Market, Factory, Lab, Book…) |
| [build-test.md](build-test.md) | Build, deploy (GitHub Pages `docs/`), tests |
| [elements-plan.md](elements-plan.md) | **Periodic table update** plan: phases, forms, new machines, all 118 elements with real production routes |
| [decisions.md](decisions.md) | Design decisions + the owner's stated preferences (read before redesigning anything) |

Also: [../DESIGN.md](../DESIGN.md) (player-facing design doc), [../README.md](../README.md).

## 30-second summary
Orebit is a first-person, Doom-style (2.5D look: pixel-textured blocks + camera-facing pixel sprites) voxel mining game in **three.js**, with **REx-style** mechanics (dig anywhere, rarity "1 in N", rare-find announcements, drill abilities) layered on the original Motherload-like loop: dig → cargo fills → fly back to base → unload → smelt with real chemistry → research upgrades. No energy/battery: trips are limited only by **depth, drill Mohs hardness and cargo size**. Ores come in **real mineral-association veins** of 1–3 minerals.
