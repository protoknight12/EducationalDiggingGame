// Objective chain that walks the player through every system.
// check(g) gets helpers: total(id), made(id), built(m), skill(id), visited(w), stat(k)

export const QUESTS = [
  { id: 'q_clay', title: 'Collect 6 Clay', hint: 'Aim at a block and hold the left mouse button (or DRILL). Clay is the pale, smooth rock just under the topsoil.', reward: 15, check: function (g) { return g.total('clay') >= 6; } },
  { id: 'q_lime', title: 'Collect 8 Limestone', hint: 'Cream, layered rock a little deeper. You can drill in any direction — dig a staircase so you can walk back out.', reward: 15, check: function (g) { return g.total('limestone') >= 8; } },
  { id: 'q_unload', title: 'Fly up and unload at base', hint: 'Hold Space (or ▲) to fire your thrusters. Cargo unloads automatically when you stand on the surface inside the base.', reward: 10, check: function (g) { return g.stat('unloads') >= 1; } },
  { id: 'q_furnace', title: 'Build a Furnace', hint: 'Walk up to the Factory and press E (or tap USE).', reward: 20, check: function (g) { return g.built('furnace'); } },
  { id: 'q_copper', title: 'Smelt 4 Copper', hint: 'Green Malachite + Coal in the Furnace. Each malachite holds 2 copper atoms → 2 copper!', reward: 25, check: function (g) { return g.made('copper') >= 4; } },
  { id: 'q_brick', title: 'Fire 10 Bricks', hint: 'Clay + fuel in the Furnace.', reward: 25, check: function (g) { return g.made('brick') >= 10; } },
  { id: 'q_tin', title: 'Smelt 2 Tin', hint: 'Brown Cassiterite hides in sandy pockets near the surface — placer deposits, often with black magnetite.', reward: 30, check: function (g) { return g.made('tin') >= 2; } },
  { id: 'q_bronze', title: 'Build the Alloy Smelter, make 8 Bronze', hint: '3 Copper + 1 Tin → 4 Bronze.', reward: 40, check: function (g) { return g.made('bronze') >= 8; } },
  { id: 'q_drill2', title: 'Research the Bronze Drill', hint: 'Open the Research Lab. Bronze cuts up to Mohs 5.5 — hello, hematite.', reward: 50, check: function (g) { return g.skill('d_bronze'); } },
  { id: 'q_blast', title: 'Build the Blast Furnace', hint: 'Needs Quicklime: bake Limestone in the Furnace.', reward: 60, check: function (g) { return g.built('blast'); } },
  { id: 'q_iron', title: 'Make 6 Pig Iron', hint: 'Red Hematite + fuel + Limestone flux. Look for wide, flat banded-iron lenses (red hematite + black magnetite).', reward: 60, check: function (g) { return g.made('iron') >= 6; } },
  { id: 'q_steel', title: 'Make 8 Steel', hint: 'Iron + carbon (coal or charcoal) in the Blast Furnace.', reward: 80, check: function (g) { return g.made('steel') >= 8; } },
  { id: 'q_motor', title: 'Build the Assembler, make 2 Motors', hint: 'Copper → wire, then wire + iron → motor.', reward: 80, check: function (g) { return g.made('motor') >= 2; } },
  { id: 'q_brass', title: 'Make 3 Brass', hint: 'Brown Sphalerite (zinc) shares limestone blobs with galena. Smelt zinc, then 2 Copper + 1 Zinc in the Alloy Smelter.', reward: 90, check: function (g) { return g.made('brass') >= 3; } },
  { id: 'q_drill3', title: 'Research the Steel Drill', hint: 'Mohs 7: granite, basalt and pyrite open up below ~360 m.', reward: 120, check: function (g) { return g.skill('d_steel'); } },
  { id: 'q_electro', title: 'Build Water Pump + Electrolyzer', hint: 'Split water into hydrogen and oxygen.', reward: 150, check: function (g) { return g.built('electrolyzer') && g.built('pump'); } },
  { id: 'q_chem', title: 'Build the Chemical Reactor', hint: 'Needs lead, glass and steel.', reward: 150, check: function (g) { return g.built('chem'); } },
  { id: 'q_al', title: 'Make 4 Aluminium', hint: 'Bauxite + NaOH → Alumina (reactor), Alumina + Graphite → Aluminium (electrolyzer).', reward: 200, check: function (g) { return g.made('aluminium') >= 4; } },
  { id: 'q_wc', title: 'Make Tungsten Carbide', hint: 'Wolframite + NaOH → WO₃ → + H₂ → W → + graphite → WC.', reward: 250, check: function (g) { return g.made('wc') >= 1; } },
  { id: 'q_drill4', title: 'Research the Tungsten Carbide Drill', hint: 'Mohs 9: emeralds and rubies!', reward: 300, check: function (g) { return g.skill('d_tc'); } },
  { id: 'q_rocket', title: 'Build the Launch Pad + Rocket Mk I', hint: 'Launch Pad in the Factory, rocket in the Lab.', reward: 400, check: function (g) { return g.skill('s_rocket1'); } },
  { id: 'q_moon', title: 'Fly to the Moon', hint: 'Use the Rocket Pad. Fuel: 4 H₂ + 2 O₂.', reward: 300, check: function (g) { return g.visited('moon'); } },
  { id: 'q_he3', title: 'Collect 4 Helium-3', hint: 'Glowing grains in the lunar regolith, right below the lander.', reward: 300, check: function (g) { return g.total('he3') >= 4; } },
  { id: 'q_ti', title: 'Make Titanium', hint: 'Ilmenite + Cl₂ + C → TiCl₄, then TiCl₄ + 4 Na → Ti.', reward: 500, check: function (g) { return g.made('titanium') >= 1; } },
  { id: 'q_asteroid', title: 'Land on the asteroid', hint: 'Rocket Mk II needs titanium.', reward: 600, check: function (g) { return g.visited('asteroid'); } },
  { id: 'q_diamond', title: 'Dig a natural Diamond', hint: 'HPHT-press graphite into diamond for a Diamond Drill, then explore the kimberlite pipes.', reward: 1000, check: function (g) { return g.stat('dug_diamond') >= 1; } },
  { id: 'q_ency', title: 'Complete the Encyclopedia', hint: 'Discover every entry.', reward: 2000, check: function (g) { return g.encyDone(); } }
];
