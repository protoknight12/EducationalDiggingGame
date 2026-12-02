// Machines (GregTech-lite) and their recipes. Equations are the real chemistry;
// quantities in-game are simplified for fun.
//
// Inputs: [id, count] or [id, count, altId] (alt = crushed ore accepted instead).
// '#fuel' = any fuel item (coal or charcoal).

import { P1_MACHINES, P1_RECIPES, P1_CRUSHABLE } from './phase1.js';
import { P2_MACHINES, P2_RECIPES, P2_CRUSHABLE } from './phase2.js';
import { P3_MACHINES, P3_RECIPES } from './phase3.js';

export const FUELS = ['coal', 'charcoal'];

export const MACHINES = [
  { id: 'furnace', name: 'Furnace', real: 'Bloomery / kiln', cost: [['limestone', 8], ['clay', 6]], coins: 0,
    desc: 'A simple fuel-fired furnace. Burns coal or charcoal to smelt ores, fire clay and bake limestone.',
    wiki: 'Bloomery' },
  { id: 'alloy', name: 'Alloy Smelter', real: 'Crucible furnace', cost: [['brick', 10], ['clay', 6]], coins: 20,
    desc: 'Melts metals together into alloys.', wiki: 'Bronze' },
  { id: 'crusher', name: 'Crusher', real: 'Jaw / cone crusher', cost: [['iron', 6], ['bronze', 4]], coins: 40,
    desc: 'Crushes ore to free more mineral from the waste rock. 1 ore → 2 crushed ore. (Ore doubling!)', wiki: 'Crusher' },
  { id: 'blast', name: 'Blast Furnace', real: 'Blast & arc furnace', cost: [['brick', 20], ['copper', 4], ['quicklime', 4]], coins: 80,
    desc: 'A tall furnace with a hot air blast. Reduces iron ore to iron and handles the hottest reductions.', wiki: 'Blast_furnace' },
  { id: 'assembler', name: 'Assembler', real: 'Workshop', cost: [['iron', 6], ['bronze', 4], ['copper', 4]], coins: 100,
    desc: 'Builds parts: wire, motors, circuits and batteries.', wiki: null },
  { id: 'pump', name: 'Water Pump', real: 'Well pump', cost: [['bronze', 4], ['copper', 4], ['brick', 4]], coins: 40,
    desc: 'Pumps groundwater for chemistry and electrolysis.', wiki: 'Water' },
  { id: 'electrolyzer', name: 'Electrolyzer', real: 'Electrolysis cells', cost: [['steel', 6], ['wire', 8], ['glass', 4]], coins: 300,
    desc: 'Drives non-spontaneous reactions with electric current: splits water, salt and alumina.', wiki: 'Electrolysis_of_water' },
  { id: 'chem', name: 'Chemical Reactor', real: 'Lead-lined reactor', cost: [['steel', 6], ['lead', 6], ['glass', 6]], coins: 300,
    desc: 'Lead-lined vessel for acids, bases and chlorination.', wiki: 'Contact_process' },
  { id: 'hpht', name: 'HPHT Press', real: 'Belt / cubic press', cost: [['steel', 10], ['wc', 4], ['motor', 2]], coins: 1000,
    desc: 'Squeezes graphite at ~5 GPa and ~1500 °C between tungsten carbide anvils until it becomes diamond.', wiki: 'Synthetic_diamond' },
  { id: 'launchpad', name: 'Launch Pad', real: 'Launch complex', cost: [['concrete', 24], ['steel', 16], ['brick', 8]], coins: 800,
    desc: 'A reinforced-concrete pad with a steel service tower and a firebrick-lined flame trench that carries the exhaust away. Rockets themselves are unlocked in the Lab.', wiki: null, noRecipes: true }
];

export const RECIPES = [
  // Furnace
  { id: 'brick', m: 'furnace', in: [['clay', 2], ['#fuel', 1]], out: [['brick', 2]], t: 3,
    eq: 'Al2Si2O5(OH)4 → Al2Si2O7 + 2H2O', note: 'Firing drives water out of clay and fuses it into ceramic.' },
  { id: 'charcoal', m: 'furnace', in: [['wood', 2]], out: [['charcoal', 1]], t: 3,
    eq: '(C6H10O5)n → C + H2O + gases', note: 'Pyrolysis: heating wood with little oxygen leaves nearly pure carbon.' },
  { id: 'smelt_cu', m: 'furnace', in: [['malachite', 1, 'crushed_malachite'], ['#fuel', 1]], out: [['copper', 2]], t: 4,
    eq: 'Cu2CO3(OH)2 → 2CuO + CO2 + H2O; 2CuO + C → 2Cu + CO2', note: 'Heat breaks malachite into copper oxide; carbon steals the oxygen.' },
  { id: 'smelt_sn', m: 'furnace', in: [['cassiterite', 1, 'crushed_cassiterite'], ['#fuel', 1]], out: [['tin', 1]], t: 4,
    eq: 'SnO2 + C → Sn + CO2', note: 'Carbon reduces tin oxide to metal.' },
  { id: 'smelt_pb', m: 'furnace', in: [['galena', 1, 'crushed_galena'], ['#fuel', 1]], out: [['lead', 1]], t: 4,
    eq: '2PbS + 3O2 → 2PbO + 2SO2; PbO + C → Pb + CO', note: 'Roast the sulfide in air, then reduce the oxide with carbon.' },
  { id: 'glass', m: 'furnace', in: [['sand', 2], ['limestone', 1], ['wood', 1]], out: [['glass', 2]], t: 4,
    eq: 'SiO2 + CaO + K2O (wood ash) → potash–lime glass', note: '"Forest glass": burnt wood gives potash, a flux that melts sand at a workable temperature, and lime makes it water-resistant. Pure silica would need ~1700 °C.' },
  { id: 'smelt_cu_az', m: 'furnace', in: [['azurite', 1, 'crushed_azurite'], ['#fuel', 1]], out: [['copper', 3]], t: 5,
    eq: 'Cu3(CO3)2(OH)2 → 3CuO + 2CO2 + H2O; CuO + C → Cu + CO', note: 'Three copper atoms per formula unit, so azurite gives 3 copper.' },
  { id: 'smelt_zn', m: 'furnace', in: [['sphalerite', 1, 'crushed_sphalerite'], ['#fuel', 2]], out: [['zinc', 1]], t: 5,
    eq: '2ZnS + 3O2 → 2ZnO + 2SO2; ZnO + C → Zn (vapour) + CO', note: 'Roast the sulfide, then reduce it. Zinc boils at 907 °C, so it is condensed from vapour.' },
  { id: 'smelt_sb', m: 'furnace', in: [['stibnite', 1, 'crushed_stibnite'], ['iron', 1]], out: [['antimony', 2]], t: 5,
    eq: 'Sb2S3 + 3Fe → 2Sb + 3FeS', note: 'Iron precipitation: iron steals the sulfur from stibnite, leaving antimony metal.' },
  { id: 'roast_hg', m: 'furnace', in: [['cinnabar', 1, 'crushed_cinnabar'], ['#fuel', 1]], out: [['mercury', 1]], t: 4,
    eq: 'HgS + O2 → Hg + SO2', note: 'Roasting drives mercury off as vapour, which condenses into liquid metal.' },
  { id: 'plaster', m: 'furnace', in: [['gypsum', 2], ['#fuel', 1]], out: [['plaster', 2]], t: 3,
    eq: 'CaSO4·2H2O → CaSO4·½H2O + 1½H2O', note: 'Gentle heating (~150 °C) drives off most of the water: plaster of Paris.' },
  { id: 'cement', m: 'furnace', in: [['limestone', 3], ['clay', 1], ['gypsum', 1], ['#fuel', 2]], out: [['cement', 3]], t: 6,
    eq: 'CaCO3 + clay (SiO2, Al2O3) → clinker (Ca3SiO5, Ca2SiO4…) at 1450 °C; + ~5% gypsum', note: 'Portland cement: kiln clinker ground with a little gypsum, which stops it setting too fast.' },
  { id: 'quicklime', m: 'furnace', in: [['limestone', 1], ['#fuel', 1]], out: [['quicklime', 1]], t: 3,
    eq: 'CaCO3 → CaO + CO2', note: 'Calcination at ~900 °C, like a lime kiln.' },

  // Alloy smelter
  { id: 'bronze', m: 'alloy', in: [['copper', 3], ['tin', 1]], out: [['bronze', 4]], t: 4,
    eq: '3Cu + Sn → bronze alloy', note: 'Tin atoms dissolve into the copper lattice and stiffen it.' },
  { id: 'brass', m: 'alloy', in: [['copper', 2], ['zinc', 1]], out: [['brass', 3]], t: 4,
    eq: '2Cu + Zn → brass alloy', note: 'Zinc dissolves in copper; real brass has 3–45% zinc.' },

  // Crusher (ore doubling)
  { id: 'crush_malachite', m: 'crusher', in: [['malachite', 1]], out: [['crushed_malachite', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_cassiterite', m: 'crusher', in: [['cassiterite', 1]], out: [['crushed_cassiterite', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_hematite', m: 'crusher', in: [['hematite', 1]], out: [['crushed_hematite', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_galena', m: 'crusher', in: [['galena', 1]], out: [['crushed_galena', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_bauxite', m: 'crusher', in: [['bauxite', 1]], out: [['crushed_bauxite', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_wolframite', m: 'crusher', in: [['wolframite', 1]], out: [['crushed_wolframite', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_spodumene', m: 'crusher', in: [['spodumene', 1]], out: [['crushed_spodumene', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_ilmenite', m: 'crusher', in: [['ilmenite', 1]], out: [['crushed_ilmenite', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_kamacite', m: 'crusher', in: [['kamacite', 1]], out: [['crushed_kamacite', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_azurite', m: 'crusher', in: [['azurite', 1]], out: [['crushed_azurite', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_magnetite', m: 'crusher', in: [['magnetite', 1]], out: [['crushed_magnetite', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_sphalerite', m: 'crusher', in: [['sphalerite', 1]], out: [['crushed_sphalerite', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_chalcopyrite', m: 'crusher', in: [['chalcopyrite', 1]], out: [['crushed_chalcopyrite', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_stibnite', m: 'crusher', in: [['stibnite', 1]], out: [['crushed_stibnite', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_cinnabar', m: 'crusher', in: [['cinnabar', 1]], out: [['crushed_cinnabar', 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' },
  { id: 'crush_quartz', m: 'crusher', in: [['quartz', 1]], out: [['sand', 3]], t: 2, eq: 'mechanical: no reaction', note: 'Pure quartz sand for glass.' },

  // Blast furnace
  { id: 'iron', m: 'blast', in: [['hematite', 1, 'crushed_hematite'], ['#fuel', 1], ['limestone', 1]], out: [['iron', 2]], t: 5,
    eq: 'Fe2O3 + 3CO → 2Fe + 3CO2', note: 'Coke burns to CO, which reduces the ore. Limestone flux carries impurities off as slag.' },
  { id: 'iron_mag', m: 'blast', in: [['magnetite', 1, 'crushed_magnetite'], ['#fuel', 2], ['limestone', 1]], out: [['iron', 3]], t: 6,
    eq: 'Fe3O4 + 4CO → 3Fe + 4CO2', note: 'Magnetite is 72% iron — three iron atoms per formula unit.' },
  { id: 'smelt_cpy', m: 'blast', in: [['chalcopyrite', 2, 'crushed_chalcopyrite'], ['sand', 1], ['#fuel', 1]], out: [['copper', 2], ['sulfur', 1]], t: 6,
    eq: '2CuFeS2 + 5O2 + 2SiO2 → 2Cu + 2FeSiO3 + 4SO2', note: 'Simplified flash smelting: silica flux carries iron off as slag; the SO2 is captured as sulfur.' },
  { id: 'steel_flux', m: 'blast', in: [['iron', 2], ['#fuel', 1], ['fluorite', 1]], out: [['steel', 3]], t: 6,
    eq: 'Fe + C → steel; CaF2 thins the slag', note: 'Fluorite flux makes the slag runny so impurities leave the steel more easily.' },
  { id: 'steel', m: 'blast', in: [['iron', 2], ['#fuel', 1]], out: [['steel', 2]], t: 6,
    eq: 'Fe + C → Fe–C (0.2–2% C)', note: 'Cementation: carbon slowly diffuses into hot iron, turning it into steel.' },
  { id: 'silicon', m: 'blast', in: [['quartz', 1], ['#fuel', 2]], out: [['silicon', 1]], t: 6,
    eq: 'SiO2 + 2C → Si + 2CO', note: 'Real plants use an electric arc furnace at ~2000 °C.' },
  { id: 'tungsten', m: 'blast', in: [['wo3', 1], ['hydrogen', 3]], out: [['tungsten', 1]], t: 6,
    eq: 'WO3 + 3H2 → W + 3H2O', note: 'Hydrogen strips oxygen from tungsten oxide, leaving metal powder.' },
  { id: 'wc', m: 'blast', in: [['tungsten', 1], ['graphite', 1]], out: [['wc', 1]], t: 6,
    eq: 'W + C → WC', note: 'Carburizing tungsten at 1400–2000 °C.' },
  { id: 'nickel', m: 'blast', in: [['kamacite', 1, 'crushed_kamacite'], ['#fuel', 1]], out: [['iron', 1], ['nickel', 1]], t: 6,
    eq: 'Fe–Ni metal → Fe + Ni', note: 'Simplified: real nickel refining uses carbonyl or electrolytic methods.' },

  // Assembler
  { id: 'concrete', m: 'assembler', in: [['cement', 1], ['sand', 2], ['water', 1], ['iron', 1]], out: [['concrete', 4]], t: 4,
    eq: 'Ca3SiO5 + H2O → C–S–H gel + Ca(OH)2 (hydration)', note: 'Cement, sand and water cast around iron rebar. It hardens by reacting with water, not by drying.' },
  { id: 'wire', m: 'assembler', in: [['copper', 1]], out: [['wire', 3]], t: 2, eq: 'Cu (drawn into wire)', note: 'Wire drawing through smaller and smaller dies.' },
  { id: 'motor', m: 'assembler', in: [['iron', 2], ['wire', 4]], out: [['motor', 1]], t: 5, eq: 'F = I·L × B', note: 'Current in a magnetic field feels a force — the Lorentz force spins the shaft.' },
  { id: 'circuit', m: 'assembler', in: [['silicon', 1], ['wire', 2], ['gold', 1], ['glass', 1]], out: [['circuit', 1]], t: 6,
    eq: 'Si chips + Cu traces + Au contacts', note: 'Glass fiber board, copper traces, gold contacts, silicon chips.' },
  { id: 'pbcell', m: 'assembler', in: [['lead', 2], ['antimony', 1], ['h2so4', 1]], out: [['pbcell', 1]], t: 5,
    eq: 'Pb + PbO2 + 2H2SO4 ⇌ 2PbSO4 + 2H2O', note: 'Antimony hardens the lead grids. Discharging turns both plates into lead sulfate; charging reverses it.' },
  { id: 'licell', m: 'assembler', in: [['li2co3', 1], ['graphite', 1], ['aluminium', 1], ['copper', 1], ['iron', 1], ['phosphorus', 1]], out: [['licell', 1]], t: 6,
    eq: 'LiC6 + FePO4 ⇌ C6 + LiFePO4', note: 'LFP chemistry: the cathode is lithium iron phosphate (that needs phosphorus); Li⁺ shuttles to the graphite anode. Al and Cu foils collect the current.' },
  { id: 'rubylaser', m: 'assembler', in: [['ruby', 1], ['glass', 1], ['circuit', 1], ['wire', 2]], out: [['rubylaser', 1]], t: 8,
    eq: 'Cr³⁺ in Al2O3 → 694 nm light', note: 'Chromium ions in the ruby are pumped by a flash lamp and emit red light.' },
  { id: 'fusioncell', m: 'assembler', in: [['he3', 2], ['titanium', 1], ['circuit', 1]], out: [['fusioncell', 1]], t: 10,
    eq: '^3He + ^2H → ^4He + p + 18.3 MeV', note: 'Mostly charged products, so little neutron radiation.' },
  { id: 'ptcat', m: 'assembler', in: [['platinum', 2], ['steel', 1]], out: [['ptcat', 1]], t: 6,
    eq: 'Pt surface lowers activation energy', note: 'A catalyst speeds a reaction without being consumed.' },

  // Water pump
  { id: 'pump_water', m: 'pump', in: [], out: [['water', 1]], t: 2, eq: 'H2O (groundwater)', note: 'Free water, just slow.' },

  // Electrolyzer
  { id: 'split_water', m: 'electrolyzer', in: [['water', 2]], out: [['hydrogen', 2], ['oxygen', 1]], t: 4,
    eq: '2H2O → 2H2 + O2', note: 'Hydrogen bubbles at the cathode, oxygen at the anode.' },
  { id: 'chloralkali', m: 'electrolyzer', in: [['halite', 2], ['water', 2]], out: [['naoh', 2], ['chlorine', 1], ['hydrogen', 1]], t: 5,
    eq: '2NaCl + 2H2O → 2NaOH + Cl2 + H2', note: 'Chloralkali process: electrolysis of brine.' },
  { id: 'downs', m: 'electrolyzer', in: [['halite', 2]], out: [['sodium', 2], ['chlorine', 1]], t: 5,
    eq: '2NaCl (molten) → 2Na + Cl2', note: 'Downs cell: molten salt, so sodium metal forms instead of NaOH.' },
  { id: 'hallheroult', m: 'electrolyzer', in: [['alumina', 1], ['graphite', 1]], out: [['aluminium', 2]], t: 6,
    eq: '2Al2O3 + 3C → 4Al + 3CO2', note: 'Hall–Héroult: alumina dissolved in molten cryolite, carbon anodes burn away.' },

  // Chemical reactor
  { id: 'h2so4', m: 'chem', in: [['sulfur', 1], ['oxygen', 1], ['water', 1]], out: [['h2so4', 1]], t: 5,
    eq: 'S + O2 → SO2; 2SO2 + O2 → 2SO3; SO3 + H2O → H2SO4', note: 'Contact process (catalyst: V2O5, originally platinum).' },
  { id: 'h2so4_py', m: 'chem', in: [['pyrite', 1], ['oxygen', 3], ['water', 2]], out: [['h2so4', 2], ['hematite', 1]], t: 6,
    eq: '4FeS2 + 11O2 → 2Fe2O3 + 8SO2; SO2 → SO3 → H2SO4', note: 'Roasting pyrite was the classic sulfuric acid route; the iron is left as hematite.' },
  { id: 'rubber', m: 'chem', in: [['latex', 2], ['sulfur', 1]], out: [['rubber', 2]], t: 5,
    eq: '(C5H8)n + S → cross-linked rubber', note: 'Vulcanization: sulfur bridges tie the polymer chains together.' },
  { id: 'bayer', m: 'chem', in: [['bauxite', 1, 'crushed_bauxite'], ['naoh', 1]], out: [['alumina', 1]], t: 5,
    eq: 'Al(OH)3 + NaOH → NaAl(OH)4; 2Al(OH)3 → Al2O3 + 3H2O', note: 'Bayer process: caustic soda dissolves the aluminium, leaving iron-rich "red mud".' },
  { id: 'li2co3', m: 'chem', in: [['spodumene', 1, 'crushed_spodumene'], ['h2so4', 1]], out: [['li2co3', 1]], t: 6,
    eq: 'LiAlSi2O6 + H2SO4 → Li2SO4 (+ Na2CO3) → Li2CO3', note: 'Acid roast leaches lithium sulfate; soda ash precipitates the carbonate.' },
  { id: 'wo3', m: 'chem', in: [['wolframite', 1, 'crushed_wolframite'], ['naoh', 2]], out: [['wo3', 1]], t: 6,
    eq: 'FeWO4 + 2NaOH → Na2WO4 + Fe(OH)2 → … → WO3', note: 'Digest the ore with caustic soda, then precipitate and roast tungsten oxide.' },
  { id: 'ticl4', m: 'chem', in: [['ilmenite', 1, 'crushed_ilmenite'], ['chlorine', 2], ['#fuel', 1]], out: [['ticl4', 1]], t: 6,
    eq: '2FeTiO3 + 7Cl2 + 6C → 2TiCl4 + 2FeCl3 + 6CO', note: 'Chloride process: chlorine and carbon turn titanium oxide into volatile TiCl₄.' },
  { id: 'titanium', m: 'chem', in: [['ticl4', 1], ['sodium', 4]], out: [['titanium', 1], ['halite', 3]], t: 8,
    eq: 'TiCl4 + 4Na → Ti + 4NaCl', note: 'Hunter process (1910) — and you get most of your salt back!' },

  // HPHT press
  { id: 'syndiamond', m: 'hpht', in: [['graphite', 4], ['iron', 1]], out: [['syndiamond', 1]], t: 12,
    eq: 'C (graphite) → C (diamond)', note: '~5 GPa and ~1500 °C. Molten iron (or nickel/cobalt) dissolves the carbon and lets it re-crystallize as diamond.' }
];

// periodic-table update, phase 1
P1_MACHINES.concat(P2_MACHINES, P3_MACHINES).forEach(function (m) {
  // keep the Launch Pad last in the build list
  const lp = MACHINES.findIndex(function (x) { return x.id === 'launchpad'; });
  MACHINES.splice(lp < 0 ? MACHINES.length : lp, 0, m);
});
P1_CRUSHABLE.concat(P2_CRUSHABLE).forEach(function (id) {
  RECIPES.push({ id: 'crush_' + id, m: 'crusher', in: [[id, 1]], out: [['crushed_' + id, 2]], t: 2, eq: 'mechanical: no reaction', note: 'Frees more mineral from waste rock.' });
});
P1_RECIPES.concat(P2_RECIPES, P3_RECIPES).forEach(function (r) { RECIPES.push(r); });

export const RECIPE_BY_ID = {};
RECIPES.forEach(function (r) { RECIPE_BY_ID[r.id] = r; });
export const MACHINE_BY_ID = {};
MACHINES.forEach(function (m) { MACHINE_BY_ID[m.id] = m; });
