# Gameplay systems

Back to [INDEX](INDEX.md). Files: `src/game/player.js`, `src/game/state.js` (stats), `src/game/factory.js`, `src/data/skills.js`. Related: [worldgen](worldgen.md), [controls](controls.md), [data-model](data-model.md).

## Core loop
Dig (any direction) → drops fly into **cargo** → cargo full → thrust back up → stand on the surface inside the base (`inBase`) → auto-unload to **base storage** → smelt/refine in the Factory → research in the Lab → better drill / bigger cargo → deeper. **No energy/battery** (owner's choice): limits are depth, drill Mohs and cargo size. Hull exists only for hazards (falls, magma).

## Player (`P` in player.js)
- Feet-centre position in three.js units, AABB half-width 0.3, height 0.9 (Bit is small → fits 1×1 tunnels), eye 0.72.
- Axis-separated collision vs `world.solidAt`; **auto step-up** onto 1-block ledges (staircases work without thrusters); `eyeLerp` smooths the camera after a step.
- Gravity 22 × world gravity; thrusters (Space/▲) +34 × `stat.thrust`, air-brake when falling; Shift/▼ dives. Fall damage when landing faster than 13 blocks/s (× `fallDmg`). Magma: damage × `heatDmg`, slowed, red tint.
- Death: cargo lost, respawn at base after 1.6 s.

## Drilling
- `raycast` (voxel DDA) up to `REACH` 4.6 → `P.target` with face normal; `ok` = hardness ≤ `stat.drillPower`.
- **Mohs gate**: drill tiers 4 (copper) → 5.5 bronze → 7 steel → 9 WC → 10.5 diamond (skills `d_*`). Too hard → bonk + feed message + discovers the host rock's entry.
- Time per block: `(0.18 + 0.12·hard) × over / drillSpeed`, `over` = 0.55–1 (easier when your drill outclasses the block).
- `breakBlock` handles drops, discoveries, `NOTE_TRIGGERS`, `G.foundOre` (rare-find toast), diamond stat.
- **REx-style abilities** from the Power Tools branch: `veinMine` (flood-fill same ore, 6 → 16), `areaChance` (3×3 face, 8% → 15%), `blastChance` (3×3×3, 10% with the He-3 core).

## Drops
`spawnDrop` creates an item billboard that falls, bobs, merges with nearby same-item drops, and flies to you within 3.2 blocks when cargo has room (`give` adds to cargo, feed line with rarity). Not saved.

## Base & interactions
`nearThing`: buildings within 3.2 (pad 1.6), trees within 2.2, only near the surface. E/USE → `G.interact`: trees give wood/latex drops (3 stock, regrow 25 s, stump sprite), buildings open the matching Inventory section, otherwise E opens the Inventory. Repair Pad heals 40 hull/s. Rocket/Lander: travel needs standing there.

## Other
Teleport Beacon (T) → base. Dynamite (X) → 3×3×3 at the target, up to Mohs 7. Scanner (Q, Ruby Laser skill) → x-ray points for nearest 380 ores within 14 blocks. Geologist's Eye → random sparkles of ores within 5 blocks through walls. Machines tick while you play and up to 2 h offline.


## Radiation (phase 2, `src/game/radiation.js`)
- Items with `rad` (per unit) hurt the hull while in **cargo**: dose = Σ rad × count × (1 − `stat.radShield`); damage = dose × 0.5 HP/s (quiet hurt, Geiger clicks `sfx.geiger`, hint every 25 s). Base storage is shielded.
- Shielding research (Lab → Hull): `h_lead` Lead-Lined Cargo Bay (radShield 0.7), `h_boron` Borated Shielding (0.95).
- Short-lived isotopes have `half` (game seconds) and `decayTo`: polonium 600 s → lead, radon 90 s → gone. Decay is per unit, once a second, in storage and cargo (feed message).
- Typical rad values: uraninite/yellowcake 0.06, fuel rod 0.3, spent fuel 2, radium/radon 1, polonium 1.5, curium 1.2.
