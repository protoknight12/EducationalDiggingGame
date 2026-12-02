// Skill tree. col/row place nodes on the Lab grid. fx are applied in state.recomputeStats().
// set: overrides a stat if larger; mul: multiplies; flag: boolean feature.

export const BRANCHES = ['Drill', 'Drill Speed', 'Power Tools', 'Hull', 'Cargo', 'Mobility', 'Vision', 'Industry', 'Space'];

export const SKILLS = [
  // Drill (Mohs tiers)
  { id: 'd_bronze', name: 'Bronze Drill', col: 0, row: 0, req: [], cost: [['bronze', 6]], coins: 100,
    fx: { set: { drillPower: 5.5 } }, desc: 'Cuts up to Mohs 5.5 — enough for hematite.' },
  { id: 'd_steel', name: 'Steel Drill', col: 0, row: 1, req: ['d_bronze'], cost: [['steel', 8], ['motor', 2]], coins: 450,
    fx: { set: { drillPower: 7 } }, desc: 'Cuts up to Mohs 7: granite, basalt and quartz.' },
  { id: 'd_tc', name: 'Tungsten Carbide Drill', col: 0, row: 2, req: ['d_steel'], cost: [['wc', 5], ['steel', 4]], coins: 1500,
    fx: { set: { drillPower: 9 } }, desc: 'Cuts up to Mohs 9: emerald and ruby.' },
  { id: 'd_diamond', name: 'Diamond Drill', col: 0, row: 3, req: ['d_tc'], cost: [['syndiamond', 3], ['wc', 3]], coins: 5000,
    fx: { set: { drillPower: 10.5 } }, desc: 'Cuts anything — even natural diamond (Mohs 10).' },
  // Drill speed
  { id: 'd_sharp', name: 'Sharpened Bit', col: 1, row: 0, req: [], cost: [['sand', 6]], coins: 40,
    fx: { mul: { drillSpeed: 1.25 } }, desc: '+25% drilling speed. Quartz sand is the abrasive that grinds the bit sharp.' },
  { id: 'd_hydraulic', name: 'Hydraulic Drive', col: 1, row: 1, req: ['d_sharp'], cost: [['motor', 2], ['rubber', 4], ['brass', 4], ['plaster', 2]], coins: 300,
    fx: { mul: { drillSpeed: 1.35 } }, desc: '+35% drilling speed. Brass fittings cast in plaster moulds, rubber seals and hoses.' },
  { id: 'd_platinum', name: 'Platinum Bit Coating', col: 1, row: 2, req: ['d_hydraulic'], cost: [['platinum', 3]], coins: 2500,
    fx: { mul: { drillSpeed: 1.5 } }, desc: '+50% drilling speed.' },
  // Power tools (REx-style drill abilities; the battery is gone — mine as long as you like)
  { id: 'p_wiring', name: 'Better Wiring', col: 2, row: 0, req: [], cost: [['copper', 6], ['tin', 2]], coins: 60,
    fx: { mul: { drillSpeed: 1.15 } }, desc: '+15% drilling speed.' },
  { id: 'p_lead', name: 'Vein Follower', col: 2, row: 1, req: ['p_wiring'], cost: [['pbcell', 3]], coins: 200,
    fx: { set: { veinMine: 6 } }, desc: 'Drilling an ore also breaks up to 6 touching blocks of the same ore.' },
  { id: 'p_bank', name: 'Hammer Drill', col: 2, row: 2, req: ['p_lead'], cost: [['pbcell', 6], ['wire', 6]], coins: 500,
    fx: { set: { areaChance: 0.08 } }, desc: '8% chance each block breaks a whole 3×3 face with it.' },
  { id: 'p_li', name: 'Li-ion Power Pack', col: 2, row: 3, req: ['p_bank'], cost: [['licell', 4], ['circuit', 2]], coins: 1500,
    fx: { set: { veinMine: 16, areaChance: 0.15 } }, desc: 'Vein Follower up to 16 blocks, Hammer Drill chance 15%.' },
  { id: 'p_fusion', name: 'He-3 Fusion Core', col: 2, row: 4, req: ['p_li'], cost: [['fusioncell', 2]], coins: 5000,
    fx: { set: { blastChance: 0.1 }, mul: { drillSpeed: 1.3 } }, desc: '+30% drill speed and a 10% chance to blast a 3×3×3 cube.' },
  // Hull
  { id: 'h_bronze', name: 'Bronze Plating', col: 3, row: 0, req: [], cost: [['bronze', 8]], coins: 100,
    fx: { set: { hullMax: 150 } }, desc: 'Hull 150.' },
  { id: 'h_shock', name: 'Rubber Shock Absorbers', col: 3, row: 1, req: ['h_bronze'], cost: [['rubber', 6]], coins: 250,
    fx: { mul: { fallDmg: 0.4 } }, desc: '-60% fall damage.' },
  { id: 'h_steel', name: 'Steel Chassis', col: 3, row: 2, req: ['h_bronze'], cost: [['steel', 10]], coins: 400,
    fx: { set: { hullMax: 250 } }, desc: 'Hull 250.' },
  { id: 'h_heat', name: 'Ceramic Heat Shield', col: 3, row: 3, req: ['h_steel'], cost: [['alumina', 6], ['quartz', 4]], coins: 600,
    fx: { mul: { heatDmg: 0.3 } }, desc: '-70% magma damage. Silica-fibre and alumina tiles, like the Space Shuttle\'s heat shield.' },
  { id: 'h_ti', name: 'Titanium Frame', col: 3, row: 4, req: ['h_steel'], cost: [['titanium', 8]], coins: 3000,
    fx: { set: { hullMax: 450 } }, desc: 'Hull 450.' },
  { id: 'h_lead', name: 'Lead-Lined Cargo Bay', col: 3, row: 5, req: ['h_steel'], cost: [['lead', 24], ['plate_steel', 4]], coins: 800,
    fx: { set: { radShield: 0.7 } }, desc: 'Lead absorbs gamma rays: radioactive cargo does 70% less hull damage.' },
  { id: 'h_boron', name: 'Borated Shielding', col: 3, row: 6, req: ['h_lead'], cost: [['boron', 6], ['tungsten', 4], ['rubber', 6]], coins: 3000,
    fx: { set: { radShield: 0.95 } }, desc: 'Boron soaks up neutrons, tungsten stops gammas, rubber (hydrogen-rich) slows neutrons: 95% less radiation damage.' },
  // Cargo
  { id: 'c_crates', name: 'Wooden Crates', col: 4, row: 0, req: [], cost: [['wood', 12]], coins: 30,
    fx: { add: { cargoMax: 6 } }, desc: '+6 cargo slots.' },
  { id: 'c_steel', name: 'Steel Bins', col: 4, row: 1, req: ['c_crates'], cost: [['steel', 8]], coins: 350,
    fx: { add: { cargoMax: 10 } }, desc: '+10 cargo slots.' },
  { id: 'c_al', name: 'Aluminium Hold', col: 4, row: 2, req: ['c_steel'], cost: [['aluminium', 8]], coins: 1200,
    fx: { add: { cargoMax: 16 } }, desc: '+16 cargo slots.' },
  { id: 'c_ti', name: 'Titanium Compactor', col: 4, row: 3, req: ['c_al'], cost: [['titanium', 4], ['motor', 2]], coins: 3000,
    fx: { add: { cargoMax: 24 } }, desc: '+24 cargo slots.' },
  // Mobility
  { id: 'm_thrust', name: 'Bronze Nozzle', col: 5, row: 0, req: [], cost: [['bronze', 4]], coins: 80,
    fx: { mul: { thrust: 1.25 } }, desc: '+25% thrust.' },
  { id: 'm_treads', name: 'Rubber Treads', col: 5, row: 1, req: ['m_thrust'], cost: [['rubber', 4]], coins: 200,
    fx: { mul: { moveSpeed: 1.25 } }, desc: '+25% driving speed.' },
  { id: 'm_h2', name: 'Hydrogen Thrusters', col: 5, row: 2, req: ['m_thrust'], cost: [['steel', 4], ['hydrogen', 6], ['oxygen', 3]], coins: 600,
    fx: { mul: { thrust: 1.25, moveSpeed: 1.1 } }, desc: '+25% thrust and +10% speed. Hydrogen burns with oxygen; the only exhaust is water vapour.' },
  { id: 'm_nickel', name: 'Nickel Superalloy Nozzles', col: 5, row: 3, req: ['m_h2'], cost: [['nickel', 4], ['titanium', 2]], coins: 2500,
    fx: { mul: { thrust: 1.3 } }, desc: '+30% thrust.' },
  // Vision
  { id: 'v_geo', name: 'Geologist\'s Eye', col: 6, row: 0, req: [], cost: [], coins: 60,
    fx: { flag: { geo: true } }, desc: 'Ores hidden in the rock near you sparkle through the walls.' },
  { id: 'v_lantern', name: 'Glass Lantern', col: 6, row: 1, req: [], cost: [['glass', 3], ['copper', 2]], coins: 50,
    fx: { set: { light: 13 } }, desc: 'See further underground.' },
  { id: 'v_tungsten', name: 'Tungsten Filament Lamp', col: 6, row: 2, req: ['v_lantern'], cost: [['tungsten', 2], ['glass', 2]], coins: 500,
    fx: { set: { light: 17 } }, desc: 'Even brighter light.' },
  { id: 'v_hg', name: 'Mercury-Vapour Lamp', col: 6, row: 3, req: ['v_tungsten'], cost: [['mercury', 2], ['glass', 2], ['wire', 2]], coins: 900,
    fx: { set: { light: 22 } }, desc: 'Blue-white arc light: the brightest lamp.' },
  { id: 'v_laser', name: 'Ruby Laser Scanner', col: 6, row: 4, req: ['v_geo'], cost: [['rubylaser', 1]], coins: 1200,
    fx: { flag: { scanner: true } }, desc: 'Press Q / SCAN to see ores through rock within 14 blocks for a few seconds.' },
  // Industry
  { id: 'i_oc1', name: 'Overclock I', col: 7, row: 0, req: [], cost: [['wire', 6], ['bronze', 2]], coins: 250,
    fx: { mul: { machineSpeed: 1.5 } }, desc: 'All machines 50% faster.' },
  { id: 'i_market', name: 'Trade Contacts', col: 7, row: 1, req: [], cost: [['gold', 4]], coins: 300,
    fx: { mul: { sellMult: 1.2 } }, desc: '+20% sell prices.' },
  { id: 'i_oc2', name: 'Overclock II', col: 7, row: 2, req: ['i_oc1'], cost: [['motor', 2], ['circuit', 2]], coins: 1200,
    fx: { mul: { machineSpeed: 1.5 } }, desc: 'All machines another 50% faster.' },
  { id: 'i_cat', name: 'Platinum Catalysis', col: 7, row: 3, req: ['i_oc2'], cost: [['ptcat', 1]], coins: 2000,
    fx: { mul: { chemSpeed: 2 } }, desc: 'Chemical reactor 2× faster.' },
  // Space
  { id: 's_rocket1', name: 'Rocket Mk I', col: 8, row: 0, req: [], reqMachine: 'launchpad',
    cost: [['aluminium', 12], ['copper', 6], ['steel', 6], ['circuit', 4], ['rubber', 2]], coins: 2000,
    fx: { flag: { moon: true } }, desc: 'Unlocks flights to the Moon. Needs the Launch Pad. Fuel: hydrogen + oxygen. Aluminium propellant tanks, a copper-lined regeneratively cooled engine, steel turbopump, avionics and rubber O-ring seals.' },
  { id: 's_rocket2', name: 'Rocket Mk II', col: 8, row: 1, req: ['s_rocket1'], cost: [['titanium', 8], ['nickel', 4], ['aluminium', 6], ['circuit', 4]], coins: 4000,
    fx: { flag: { asteroid: true } }, desc: 'Unlocks flights to a metal-rich asteroid. Titanium structure, nickel-superalloy turbine blades and bigger aluminium tanks.' }
];

export const SKILL_BY_ID = {};
SKILLS.forEach(function (s) { SKILL_BY_ID[s.id] = s; });
