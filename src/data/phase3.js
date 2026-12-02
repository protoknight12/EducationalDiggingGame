// Periodic-table update, PHASE 3 (Dec 2026): the synthetic elements (At, Fr, Bk → Og), the fusion
// reactor and the particle accelerator. Each element is made by the reaction its discoverers used
// (Wikipedia "History"/"Synthesis" sections), with simplified quantities. Superheavy elements are
// "samples" of a few atoms that decay within seconds (game time) — making one already discovers it.
// See kb/elements-plan.md.

// ───────────────────────── fusion & beam materials ─────────────────────────
export const P3_INTER = [
  { id: 'heavy_water', name: 'Heavy Water', cat: 'chem', formula: 'D2O', calc: 'H2O', mohs: null, density: 1.107, crystal: 'Liquid', struct: 'mol:water', icon: 'flask', value: 60,
    pal: ['#e8f4ff', '#a8cce8', '#6898c0', '#346084'],
    about: 'Water whose hydrogen is deuterium (one proton + one neutron). Only about 1 in 6,400 hydrogen atoms in ordinary water is deuterium.',
    uses: ['Source of deuterium for fusion', 'Neutron moderator in CANDU reactors'],
    trivia: ['It is about 11% denser than normal water — heavy-water ice sinks in ordinary water.', 'Norsk Hydro concentrated it by electrolysis: ordinary hydrogen escapes the cells slightly faster.'], wiki: 'Heavy_water' },
  { id: 'deuterium', name: 'Deuterium', cat: 'chem', formula: 'H2', mix: '²H₂ (heavy hydrogen)', mohs: null, density: 0.00018, crystal: 'Gas', struct: 'mol:h2', icon: 'gas', value: 40,
    pal: ['#ffffff', '#d8e8ff', '#a0b8e0', '#6070a8'],
    about: 'Hydrogen-2: a stable isotope with a neutron in its nucleus. Fusion fuel.',
    uses: ['D–T and D–He-3 fusion fuel', 'Isotope labelling in chemistry and medicine'],
    trivia: ['Harold Urey discovered it in 1931 and won the Nobel Prize for it.'], wiki: 'Deuterium' },
  { id: 'tritium', name: 'Tritium', cat: 'chem', formula: 'H2', mix: '³H₂ (radioactive hydrogen)', mohs: null, density: 0.00027, crystal: 'Gas', struct: 'mol:h2', icon: 'gas', value: 200, rad: 0.1,
    pal: ['#f0fff0', '#b8f0c0', '#70c080', '#307040'],
    about: 'Hydrogen-3, radioactive with a 12.3-year half-life. It barely exists in nature, so fusion plants breed it from lithium.',
    uses: ['D–T fusion fuel', 'Self-glowing exit signs and watch dials'],
    trivia: ['Bred when lithium-6 captures a neutron: ⁶Li + n → ³H + ⁴He.', 'Its beta radiation is so weak it cannot get through skin — but it is dangerous if swallowed.'], wiki: 'Tritium' },
  { id: 'helium4', name: 'Helium-4 (Alpha Particles)', cat: 'chem', formula: 'He', mohs: null, density: 0.000179, crystal: 'Gas', struct: 'nucleus', icon: 'gas', value: 20,
    pal: ['#fffff0', '#f8f0b8', '#d8c878', '#988a40'],
    about: 'Ordinary helium: two protons and two neutrons. Strip its electrons and you have an alpha particle — the classic beam for making new elements.',
    uses: ['Alpha beams in cyclotrons (astatine, berkelium, californium, mendelevium)', 'Balloons, MRI cooling, leak detection'],
    trivia: ['Fusion "ash" is helium-4.', 'Almost all helium on Earth came from alpha decay of uranium and thorium underground.'], wiki: 'Helium-4' },
  { id: 'plasma_charge', name: 'Fusion Energy Cell', cat: 'component', icon: 'fcell', value: 150, struct: 'none',
    pal: ['#ffe8ff', '#ff90e8', '#c040c0', '#601870'],
    about: 'A superconducting energy store charged by the fusion reactor. Particle accelerators need enormous amounts of electricity — one of these runs a beam for a while.',
    uses: ['Powers the Particle Accelerator'], trivia: ['Real heavy-ion experiments run their beams for weeks or months to make a handful of atoms.'], wiki: 'Superconducting_magnetic_energy_storage' },
  { id: 'ca48', name: 'Calcium-48 Beam Material', cat: 'chem', formula: 'Ca', mix: 'isotopically enriched ⁴⁸Ca', mohs: null, density: 1.55, crystal: 'Metal', struct: 'none', icon: 'lump', value: 500,
    pal: ['#fff8f0', '#ffd8b0', '#e0a070', '#905c30'],
    about: 'Calcium enriched in the rare isotope calcium-48 (0.19% of natural calcium). It is "doubly magic" — unusually stable — which made it the key beam for elements 114–118.',
    uses: ['Hot-fusion beams at Dubna for flerovium through oganesson'],
    trivia: ['A gram of it can cost hundreds of thousands of dollars.', 'Ca-48 has 20 protons and 28 neutrons — both "magic numbers".'], wiki: 'Calcium-48' },
  { id: 'sc_magnet', name: 'Superconducting Magnet (NbTi)', cat: 'component', icon: 'gear', value: 400, struct: 'none',
    pal: ['#e8f0ff', '#a8b8e0', '#6878b0', '#344078'],
    about: 'Coils of niobium–titanium wire in copper, cooled to −269 °C so they carry huge currents with zero resistance.',
    uses: ['Steering particle beams', 'Confining fusion plasma', 'MRI scanners'], trivia: ['The Large Hadron Collider uses 1,232 NbTi dipole magnets.'], wiki: 'Niobium–titanium' }
];

// ───────────────────────── synthetic elements ─────────────────────────
// half = game seconds (real half-lives of the isotopes made range from hours down to below a millisecond)
function SY(id, el, name, half, rad, pal, about, uses, trivia, extra) {
  return Object.assign({ id: id, el: el, name: name, cat: 'synthetic', formula: el, icon: 'sample', pal: pal, density: null, struct: 'none', crystal: null,
    value: 800, rad: rad, half: half, decayTo: null, about: about, uses: uses, trivia: trivia, wiki: name }, extra || {});
}
const P = function (h, l, m, d) { return [h, l, m, d]; };
export const P3_ELEMENTS = [
  SY('astatine', 'At', 'Astatine', 600, 1.5, P('#f0e8e0', '#b89888', '#806050', '#483028'),
    'The rarest naturally occurring element — less than a gram exists in Earth\'s crust at any moment. Made by firing alpha particles at bismuth.',
    ['Astatine-211 for targeted alpha therapy of cancer'],
    ['Corson, MacKenzie and Segrè made it at Berkeley in 1940. Its name means "unstable". (Real half-life of At-210: 8.1 hours.)']),
  SY('francium', 'Fr', 'Francium', 300, 2.0, P('#f8e8ff', '#c890e8', '#9050c0', '#502878'),
    'The most unstable of the naturally occurring elements: its longest-lived isotope lasts 22 minutes.',
    ['Research only — atomic-physics tests of fundamental symmetries'],
    ['Marguerite Perey discovered it in 1939 — the last element first found in nature.', 'Physicists make it by firing oxygen-18 at gold and trap a few thousand atoms with lasers.']),
  SY('berkelium', 'Bk', 'Berkelium', null, 1.0, P('#f8fff0', '#c8e8b0', '#90b878', '#506840'),
    'A radioactive actinide first made in 1949 by hitting americium-241 with alpha particles.',
    ['Target material for making tennessine'],
    ['Named after Berkeley, California, where it was made.', 'Oak Ridge produced 22 mg of berkelium-249 for the 2010 tennessine experiment.']),
  SY('californium', 'Cf', 'Californium', null, 1.5, P('#fff8f0', '#f0c8a0', '#c09060', '#705030'),
    'A strongly neutron-emitting actinide, made in 1950 by firing alpha particles at curium-242.',
    ['Californium-252 neutron sources: starting reactors, finding oil and gold, cancer treatment', 'Target for oganesson'],
    ['Named after California and the University of California.', 'One microgram of Cf-252 gives off over two million neutrons per second.']),
  SY('einsteinium', 'Es', 'Einsteinium', 900, 2.0, P('#e8f8ff', '#a0d0f0', '#5898d0', '#285c90'),
    'First found in the debris of "Ivy Mike", the first hydrogen-bomb test (1952). Today it is made in high-flux reactors by many neutron captures in a row.',
    ['Target for making mendelevium'],
    ['Named after Albert Einstein; the discovery was kept secret until 1955.', 'It glows blue in the dark from its own radioactivity. (Es-253 real half-life: 20 days.)']),
  SY('fermium', 'Fm', 'Fermium', 900, 2.0, P('#f0f0ff', '#b8b8f0', '#7878c8', '#404090'),
    'The heaviest element that can be built up by neutron capture alone — beyond it, isotopes decay too fast to catch another neutron (the "fermium gap").',
    ['Research only'],
    ['Also found in Ivy Mike debris; named after Enrico Fermi.']),
  SY('mendelevium', 'Md', 'Mendelevium', 600, 2.0, P('#fff0f0', '#f0b8b8', '#c87878', '#904040'),
    'The first element made and identified one atom at a time.',
    ['Research only'],
    ['In 1955 Ghiorso\'s team bombarded einsteinium-253 with alpha particles and detected just 17 atoms.', 'Named after Dmitri Mendeleev, creator of the periodic table.']),
  SY('nobelium', 'No', 'Nobelium', 300, 2.0, P('#f0fff8', '#b0f0d8', '#70c0a0', '#387058'),
    'An actinide made by fusing carbon nuclei with curium.',
    ['Research only'],
    ['Named after Alfred Nobel. A 1957 Stockholm claim was wrong; Dubna\'s work (1960s) was later credited.']),
  SY('lawrencium', 'Lr', 'Lawrencium', 300, 2.0, P('#fff8e8', '#f0d8a0', '#c0a060', '#786030'),
    'The last actinide, first made in 1961 by firing boron at californium.',
    ['Research only'],
    ['Named after Ernest Lawrence, inventor of the cyclotron.']),
  SY('rutherfordium', 'Rf', 'Rutherfordium', 240, 2.0, P('#f8f0ff', '#d0b8f0', '#9878c8', '#584090'),
    'The first transactinide element: chemically like hafnium.',
    ['Research only'],
    ['Claimed by both Dubna (1964) and Berkeley (Cf-249 + C-12, 1969) during the "Transfermium Wars".', 'Named after Ernest Rutherford.']),
  SY('dubnium', 'Db', 'Dubnium', 300, 2.0, P('#f0f8ff', '#b8d0f0', '#7898c8', '#405c90'),
    'A transactinide made by fusing nitrogen-15 with californium (Berkeley) or neon with americium (Dubna).',
    ['Research only'],
    ['Named after Dubna, Russia — home of the Joint Institute for Nuclear Research.']),
  SY('seaborgium', 'Sg', 'Seaborgium', 180, 2.0, P('#f8fff8', '#c8f0c8', '#88c088', '#487048'),
    'Made in 1974 by firing oxygen-18 at californium-249.',
    ['Research only'],
    ['Named after Glenn Seaborg — the first element named after a living person.']),
  SY('bohrium', 'Bh', 'Bohrium', 120, 2.0, P('#fff0f8', '#f0b8d8', '#c878a8', '#904068'),
    'Made at GSI Darmstadt in 1981 by "cold fusion" of chromium-54 with bismuth-209.',
    ['Research only'],
    ['Named after Niels Bohr.']),
  SY('hassium', 'Hs', 'Hassium', 60, 2.5, P('#f0f8f8', '#b0d8d8', '#70a8a8', '#386868'),
    'Made at GSI in 1984 by fusing iron-58 with lead-208. Its tetroxide behaves like osmium\'s.',
    ['Research only'],
    ['Named after the German state of Hesse (Latin: Hassia).']),
  SY('meitnerium', 'Mt', 'Meitnerium', 45, 2.5, P('#fff8f0', '#f0d0b0', '#c89870', '#905c38'),
    'First seen at GSI in 1982 — as a single atom — from iron-58 and bismuth-209.',
    ['Research only'],
    ['Named after Lise Meitner, co-discoverer of nuclear fission.']),
  SY('darmstadtium', 'Ds', 'Darmstadtium', 60, 2.5, P('#f8f8ff', '#c8c8f0', '#9090c8', '#585890'),
    'Made at GSI in 1994 by fusing nickel-62 with lead-208.',
    ['Research only'],
    ['Named after Darmstadt, the city where GSI is.']),
  SY('roentgenium', 'Rg', 'Roentgenium', 90, 2.5, P('#fffff0', '#f0f0b0', '#c8c870', '#909040'),
    'Made at GSI in 1994 by fusing nickel-64 with bismuth-209. Predicted to be a noble metal like gold.',
    ['Research only'],
    ['Named after Wilhelm Röntgen, discoverer of X-rays.']),
  SY('copernicium', 'Cn', 'Copernicium', 60, 2.5, P('#f0fff0', '#b8f0b8', '#78c078', '#407040'),
    'Made at GSI in 1996 from zinc-70 and lead-208. Experiments suggest it is a volatile metal, maybe even liquid or gaseous at room temperature.',
    ['Research only'],
    ['Named after Nicolaus Copernicus.']),
  SY('nihonium', 'Nh', 'Nihonium', 45, 2.5, P('#fff0f0', '#f0b0b0', '#c87070', '#903838'),
    'Made at RIKEN in Japan by fusing zinc-70 with bismuth-209 — they saw just three atoms in nine years.',
    ['Research only'],
    ['The first element discovered in Asia; named after "Nihon", Japan.']),
  SY('flerovium', 'Fl', 'Flerovium', 30, 3.0, P('#f8f0ff', '#d8b0f8', '#a070d0', '#603898'),
    'Made at Dubna (1998–99) by fusing calcium-48 with plutonium-244. It sits near the predicted "island of stability".',
    ['Research only'],
    ['Named after the Flerov Laboratory of Nuclear Reactions, itself named after Georgy Flerov.']),
  SY('moscovium', 'Mc', 'Moscovium', 25, 3.0, P('#f0f8f0', '#b8d8b8', '#80a880', '#486848'),
    'Made at Dubna in 2003 by fusing calcium-48 with americium-243.',
    ['Research only'],
    ['Named after the Moscow region, where Dubna is.']),
  SY('livermorium', 'Lv', 'Livermorium', 20, 3.0, P('#fff8f8', '#f0c8c8', '#c89090', '#905858'),
    'Made at Dubna in 2000 by fusing calcium-48 with curium-248, in collaboration with Livermore.',
    ['Research only'],
    ['Named after Lawrence Livermore National Laboratory in California.']),
  SY('tennessine', 'Ts', 'Tennessine', 20, 3.0, P('#f8fff0', '#d0f0b0', '#a0c070', '#607038'),
    'Made in 2010 by firing calcium-48 at a berkelium-249 target produced at Oak Ridge.',
    ['Research only'],
    ['Named after the US state of Tennessee (Oak Ridge, Vanderbilt and the University of Tennessee).', 'Its berkelium target had to be flown to Russia quickly — Bk-249 decays with a 330-day half-life.']),
  SY('oganesson', 'Og', 'Oganesson', 15, 3.0, P('#fff0ff', '#f0a8f0', '#c060c8', '#702878'),
    'The heaviest element ever made (Z = 118), first produced at Dubna in 2002 from calcium-48 and californium-249. Only a handful of atoms have ever existed.',
    ['Research only'],
    ['Named after Yuri Oganessian — the second element named after a living person.', 'Although it sits under the noble gases, theory predicts it is probably a solid and fairly reactive. (Real half-life: under a millisecond.)'])
];

// ───────────────────────── machines (both are base structures) ─────────────────────────
export const P3_MACHINES = [
  { id: 'fusion', name: 'Fusion Reactor', real: 'Tokamak (D–T / D–He-3)', cost: [['plate_steel', 30], ['sc_magnet', 12], ['tungsten', 8], ['beryllium', 4], ['lithium', 6], ['circuit', 6]], coins: 20000,
    desc: 'A doughnut-shaped tokamak: superconducting magnets hold a 150-million-degree plasma away from the walls. Fusing deuterium with tritium (or helium-3) charges Fusion Energy Cells and leaves helium-4. It appears at your base when built.', wiki: 'Tokamak', structure: true },
  { id: 'accelerator', name: 'Particle Accelerator', real: 'Heavy-ion cyclotron & separator', cost: [['plate_steel', 40], ['sc_magnet', 8], ['circuit', 8], ['motor', 4], ['copper', 20]], coins: 15000,
    desc: 'Accelerates ion beams to about a tenth of the speed of light and smashes them into heavy targets. Once in a billion billion collisions, two nuclei fuse into a new element. Every run burns Fusion Energy Cells. It appears at your base when built.', wiki: 'Particle_accelerator', structure: true }
];

// ───────────────────────── recipes ─────────────────────────
const AC = function (id, el, inputs, charges, t, eq, note) {
  return { id: 'acc_' + id, m: 'accelerator', in: inputs.concat([['plasma_charge', charges]]), out: [[id, 1]], t: t, eq: eq, note: note };
};
export const P3_RECIPES = [
  // fuel & beams
  { id: 'heavy_water', m: 'electrolyzer', in: [['water', 20]], out: [['heavy_water', 1], ['hydrogen', 6]], t: 20, eq: 'H2O → H2 (faster) ; D2O concentrates in the cell', note: 'Electrolytic enrichment, as at Norsk Hydro (Vemork) in the 1930s.' },
  { id: 'deuterium', m: 'electrolyzer', in: [['heavy_water', 1]], out: [['deuterium', 2], ['oxygen', 1]], t: 6, eq: '2D2O → 2D2 + O2', note: 'Electrolysing heavy water gives heavy hydrogen.' },
  { id: 'tritium', m: 'reactor', in: [['lithium', 2], ['fuel_rod', 1]], out: [['tritium', 2], ['spent_fuel', 1]], t: 30, eq: '⁶Li + n → ³H + ⁴He', note: 'Tritium breeding — future fusion plants will do this inside their own walls.' },
  { id: 'ca48', m: 'centrifuge', in: [['calcium', 8]], out: [['ca48', 1]], t: 40, eq: '⁴⁸Ca enrichment (0.19% → >90%)', note: 'Painfully slow: calcium-48 is very rare in natural calcium.' },
  { id: 'sc_magnet', m: 'assembler', in: [['niobium', 2], ['titanium', 1], ['copper', 2]], out: [['sc_magnet', 1]], t: 10, eq: 'Nb–Ti alloy filaments in a copper matrix', note: 'Superconducts below about 9 K when cooled by liquid helium.' },
  // fusion
  { id: 'fuse_dt', m: 'fusion', in: [['deuterium', 1], ['tritium', 1]], out: [['plasma_charge', 3], ['helium4', 1]], t: 20, eq: '²H + ³H → ⁴He + n + 17.6 MeV', note: 'The easiest fusion reaction to ignite — the plan for ITER.' },
  { id: 'fuse_dhe3', m: 'fusion', in: [['deuterium', 1], ['he3', 1]], out: [['plasma_charge', 4], ['helium4', 1]], t: 24, eq: '²H + ³He → ⁴He + p + 18.3 MeV', note: 'Aneutronic: makes a proton instead of a neutron — the reason people dream of Moon helium-3.' },
  // accelerator: historical discovery reactions
  AC('astatine', 'At', [['bismuth', 1], ['helium4', 1]], 1, 20, '²⁰⁹Bi + ⁴He → ²¹¹At + 2n', 'Berkeley 1940, in a 60-inch cyclotron.'),
  AC('francium', 'Fr', [['gold', 1], ['oxygen', 1]], 1, 20, '¹⁹⁷Au + ¹⁸O → ²¹⁰Fr + 5n', 'How francium is made for laser-trapping experiments.'),
  AC('berkelium', 'Bk', [['americium', 1], ['helium4', 1]], 2, 24, '²⁴¹Am + ⁴He → ²⁴³Bk + 2n', 'Thompson, Ghiorso and Seaborg, Berkeley 1949.'),
  AC('californium', 'Cf', [['curium', 1], ['helium4', 1]], 2, 24, '²⁴²Cm + ⁴He → ²⁴⁵Cf + n', 'Berkeley 1950 — only about 5,000 atoms were made.'),
  { id: 'r_es', m: 'reactor', in: [['californium', 1], ['fuel_rod', 2]], out: [['einsteinium', 1], ['spent_fuel', 2]], t: 40, eq: '²⁵²Cf + n → ²⁵³Cf → ²⁵³Es + β⁻', note: 'High-flux reactors (like Oak Ridge\'s HFIR) pile neutron after neutron onto curium and californium.' },
  { id: 'r_fm', m: 'reactor', in: [['einsteinium', 1], ['fuel_rod', 2]], out: [['fermium', 1], ['spent_fuel', 2]], t: 40, eq: '²⁵⁴Es + n → ²⁵⁵Es → ²⁵⁵Fm + β⁻', note: 'The last step neutron capture can reach — the "fermium gap" stops it here.' },
  AC('mendelevium', 'Md', [['einsteinium', 1], ['helium4', 1]], 2, 24, '²⁵³Es + ⁴He → ²⁵⁶Md + n', 'Berkeley 1955: 17 atoms, detected one at a time.'),
  AC('nobelium', 'No', [['curium', 1], ['graphite', 1]], 2, 24, '²⁴⁴Cm + ¹²C → ²⁵²No + 4n', 'Carbon beams on curium (Berkeley 1958; credited to Dubna).'),
  AC('lawrencium', 'Lr', [['californium', 1], ['boron', 1]], 2, 24, '²⁵²Cf + ¹¹B → ²⁵⁸Lr + 5n', 'Berkeley 1961, boron beam on a mixed californium target.'),
  AC('rutherfordium', 'Rf', [['californium', 1], ['graphite', 1]], 3, 28, '²⁴⁹Cf + ¹²C → ²⁵⁷Rf + 4n', 'Berkeley 1969.'),
  AC('dubnium', 'Db', [['californium', 1], ['nitrogen', 1]], 3, 28, '²⁴⁹Cf + ¹⁵N → ²⁶⁰Db + 4n', 'Berkeley 1970 (Dubna used neon on americium).'),
  AC('seaborgium', 'Sg', [['californium', 1], ['oxygen', 1]], 3, 28, '²⁴⁹Cf + ¹⁸O → ²⁶³Sg + 4n', 'Berkeley–Livermore 1974.'),
  AC('bohrium', 'Bh', [['bismuth', 1], ['chromium', 1]], 4, 30, '²⁰⁹Bi + ⁵⁴Cr → ²⁶²Bh + n', '"Cold fusion" at GSI Darmstadt, 1981.'),
  AC('hassium', 'Hs', [['lead', 1], ['iron', 1]], 4, 30, '²⁰⁸Pb + ⁵⁸Fe → ²⁶⁵Hs + n', 'GSI 1984.'),
  AC('meitnerium', 'Mt', [['bismuth', 1], ['iron', 1]], 4, 30, '²⁰⁹Bi + ⁵⁸Fe → ²⁶⁶Mt + n', 'GSI 1982: one atom.'),
  AC('darmstadtium', 'Ds', [['lead', 1], ['nickel', 1]], 5, 32, '²⁰⁸Pb + ⁶²Ni → ²⁶⁹Ds + n', 'GSI 1994.'),
  AC('roentgenium', 'Rg', [['bismuth', 1], ['nickel', 1]], 5, 32, '²⁰⁹Bi + ⁶⁴Ni → ²⁷²Rg + n', 'GSI 1994.'),
  AC('copernicium', 'Cn', [['lead', 1], ['zinc', 1]], 5, 32, '²⁰⁸Pb + ⁷⁰Zn → ²⁷⁷Cn + n', 'GSI 1996.'),
  AC('nihonium', 'Nh', [['bismuth', 1], ['zinc', 1]], 6, 36, '²⁰⁹Bi + ⁷⁰Zn → ²⁷⁸Nh + n', 'RIKEN 2004–2012: three atoms in nine years of beam time.'),
  AC('flerovium', 'Fl', [['plutonium', 1], ['ca48', 1]], 6, 36, '²⁴⁴Pu + ⁴⁸Ca → ²⁸⁹Fl + 3n', '"Hot fusion" with calcium-48, Dubna 1998–99.'),
  AC('moscovium', 'Mc', [['americium', 1], ['ca48', 1]], 6, 36, '²⁴³Am + ⁴⁸Ca → ²⁸⁸Mc + 3n', 'Dubna 2003.'),
  AC('livermorium', 'Lv', [['curium', 1], ['ca48', 1]], 6, 36, '²⁴⁸Cm + ⁴⁸Ca → ²⁹³Lv + 3n', 'Dubna–Livermore 2000.'),
  AC('tennessine', 'Ts', [['berkelium', 1], ['ca48', 1]], 8, 40, '²⁴⁹Bk + ⁴⁸Ca → ²⁹⁴Ts + 3n', 'Dubna–Oak Ridge 2010.'),
  AC('oganesson', 'Og', [['californium', 1], ['ca48', 1]], 8, 40, '²⁴⁹Cf + ⁴⁸Ca → ²⁹⁴Og + 3n', 'Dubna 2002 — the heaviest element ever made.')
];

export const P3_NOTES = [
  { id: 'n_island', name: 'The Island of Stability', cat: 'note', icon: 'note', struct: 'none', pal: ['#fff2c0', '#e8c870', '#b08a3a', '#6e5420'],
    about: 'Nuclei with "magic numbers" of protons and neutrons are extra stable. Physicists predict an island of longer-lived superheavy nuclei around 114–126 protons and 184 neutrons.',
    uses: ['Superheavy elements here decay within seconds — but making one discovers it, so add it to your periodic table straight away.', 'Calcium-48 (a doubly magic nucleus) made elements 114–118 possible.'],
    trivia: ['Yuri Oganessian\'s team at Dubna made five new elements with calcium-48 beams.'], wiki: 'Island_of_stability' }
];
