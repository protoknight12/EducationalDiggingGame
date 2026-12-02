// Periodic-table update, PHASE 1 (Dec 2026): natural elements from minerals, air and brine.
// Plan + element routes: kb/elements-plan.md. Facts follow each Wikipedia article (Occurrence /
// Production / Applications); text is paraphrased. Routes are the real industrial ones,
// quantities simplified for fun. Merged into ITEMS / RECIPES / MACHINES / ORES / veins by
// items.js, recipes.js and worlds.js.

const PAL_NOTE = ['#fff2c0', '#e8c870', '#b08a3a', '#6e5420'];

// ───────────────────────── new minerals (ores) ─────────────────────────
export const P1_MINERALS = [
  { id: 'beryl', name: 'Beryl', cat: 'ore', formula: 'Be3Al2Si6O18', mohs: [7.5, 8], density: [2.63, 2.92], crystal: 'Hexagonal', struct: 'hexagonal', icon: 'crystal', value: 12,
    pal: ['#e8fff4', '#a8e8c8', '#6cb894', '#3c7a5c'],
    about: 'Beryllium aluminium silicate in long six-sided prisms. Ordinary beryl is pale green; coloured varieties are gems.',
    uses: ['The main ore of beryllium', 'Gem varieties: emerald (green), aquamarine (blue), morganite (pink)'],
    trivia: ['Single beryl crystals in pegmatites can be several metres long.', 'Emerald is just beryl coloured by a little chromium or vanadium.'],
    wiki: 'Beryl' },
  { id: 'borax', name: 'Borax', cat: 'ore', formula: 'Na2B4O7·10H2O', calc: 'Na2B4O7(H2O)10', mohs: [2, 2.5], density: 1.71, crystal: 'Monoclinic', struct: 'monoclinic', icon: 'crystal', value: 6,
    pal: ['#ffffff', '#e8eef0', '#c0cad0', '#8a969e'],
    about: 'A soft white sodium borate that crystallizes when salty desert lakes dry up.',
    uses: ['Source of boron and boric acid', 'Flux for welding and soldering', 'Heat-resistant borosilicate glass'],
    trivia: ['Death Valley\'s "20-mule teams" hauled borax out of the desert in the 1880s.', 'Left in dry air it slowly loses water and turns into chalky tincalconite.'],
    wiki: 'Borax' },
  { id: 'sylvite', name: 'Sylvite', cat: 'ore', formula: 'KCl', mohs: 2, density: 1.99, crystal: 'Cubic', struct: 'rocksalt', icon: 'cubes', value: 6,
    pal: ['#ffe8e0', '#f4b8a8', '#d08070', '#8a4a40'],
    about: 'Potassium chloride — looks like halite but tastes more bitter. It is the last salt to crystallize as a sea dries up.',
    uses: ['Potash fertilizer (most of the world\'s potassium goes to farms)', 'Source of potassium metal and compounds'],
    trivia: ['Iron oxide flecks often stain it reddish.', 'It has the same rock-salt crystal structure as halite.'],
    wiki: 'Sylvite' },
  { id: 'apatite', name: 'Apatite', cat: 'ore', formula: 'Ca5(PO4)3(F,Cl,OH)', calc: 'Ca5(PO4)3F', mohs: 5, density: [3.16, 3.22], crystal: 'Hexagonal', struct: 'hexagonal', icon: 'crystal', value: 7,
    pal: ['#e8fff0', '#80d8b0', '#40a080', '#1e6048'],
    about: 'Calcium phosphate — the same mineral family as your teeth and bones. It defines hardness 5 on the Mohs scale.',
    uses: ['Phosphate rock for fertilizer', 'Elemental phosphorus (electric furnace)', 'Phosphoric acid for food and detergents'],
    trivia: ['Its name comes from Greek "apatein", to deceive — it is easily mistaken for other minerals.', 'Tooth enamel is mostly hydroxyapatite; fluoride toothpaste turns some of it into tougher fluorapatite.'],
    wiki: 'Apatite' },
  { id: 'chromite', name: 'Chromite', cat: 'ore', formula: 'FeCr2O4', mohs: 5.5, density: [4.5, 4.8], crystal: 'Cubic (spinel)', struct: 'cubic', icon: 'chunk', value: 8,
    pal: ['#9aa0b0', '#5c6070', '#3a3c48', '#1c1c24'],
    about: 'Black, metallic iron-chromium oxide that crystallizes early from very hot, magnesium-rich magma and sinks into layers.',
    uses: ['The only commercial ore of chromium', 'Stainless steel (via ferrochrome)', 'Heat-resistant refractory bricks'],
    trivia: ['South Africa\'s Bushveld Complex holds most of the world\'s chromite in layers metres thick.', 'Chromite grains hold up so well that they survive weathering into beach sands.'],
    wiki: 'Chromite' },
  { id: 'pyrolusite', name: 'Pyrolusite', cat: 'ore', formula: 'MnO2', mohs: [6, 6.5], density: [4.4, 5.06], crystal: 'Tetragonal', struct: 'tetragonal', icon: 'chunk', value: 7,
    pal: ['#8a8a96', '#4c4c58', '#2c2c36', '#16161c'],
    about: 'Manganese dioxide: sooty black and often fern-like (dendrites) on rock surfaces.',
    uses: ['Main ore of manganese for steel', 'Cathode of alkaline and zinc-carbon batteries', 'Glassmakers used it to remove green tints'],
    trivia: ['Its name means "fire-washing" in Greek — it cleared colour from glass in the furnace.', 'Cave painters used manganese oxides for black pigment.'],
    wiki: 'Pyrolusite' },
  { id: 'vanadinite', name: 'Vanadinite', cat: 'ore', formula: 'Pb5(VO4)3Cl', mohs: [3, 4], density: 6.94, crystal: 'Hexagonal', struct: 'hexagonal', icon: 'crystal', value: 10,
    pal: ['#ffb090', '#ff6030', '#c03010', '#701808'],
    about: 'Bright red-orange hexagonal crystals of lead vanadate that grow where lead ore weathers near the surface.',
    uses: ['Ore of vanadium (for tough steel)', 'Minor source of lead', 'Collector\'s mineral'],
    trivia: ['Morocco\'s Mibladen mines are famous for vivid vanadinite crystals.', 'It belongs to the apatite group, despite its lead and vanadium.'],
    wiki: 'Vanadinite' },
  { id: 'cobaltite', name: 'Cobaltite', cat: 'ore', formula: 'CoAsS', mohs: 5.5, density: 6.33, crystal: 'Orthorhombic', struct: 'orthorhombic', icon: 'cubes', value: 11,
    pal: ['#fff0f4', '#d8c0cc', '#a08890', '#5c4a52'],
    about: 'Silver-white, slightly pink cobalt arsenic sulfide that forms cube-like crystals in hydrothermal veins.',
    uses: ['Ore of cobalt (batteries, superalloys, magnets)', 'Roasting it also yields arsenic'],
    trivia: ['"Cobalt" comes from German "Kobold", a goblin — miners blamed goblins for ore that gave poisonous arsenic fumes instead of silver.', 'The town of Cobalt, Ontario grew up on silver–cobalt veins.'],
    wiki: 'Cobaltite' },
  { id: 'pentlandite', name: 'Pentlandite', cat: 'ore', formula: '(Fe,Ni)9S8', calc: 'Fe5Ni4S8', mohs: [3.5, 4], density: [4.6, 5], crystal: 'Cubic', struct: 'cubic', icon: 'chunk', value: 10,
    pal: ['#fff4c8', '#d8c070', '#a08838', '#5c4c18'],
    about: 'Bronze-yellow iron-nickel sulfide that separates out of sulfide-rich magma along with chalcopyrite.',
    uses: ['The most important nickel ore', 'By-product cobalt and platinum-group metals'],
    trivia: ['Canada\'s Sudbury Basin, a 1.85-billion-year-old meteorite impact structure, is one of the biggest sources.', 'It is not magnetic, unlike the pyrrhotite it usually grows with.'],
    wiki: 'Pentlandite' },
  { id: 'celestine', name: 'Celestine', cat: 'ore', formula: 'SrSO4', mohs: [3, 3.5], density: [3.95, 3.97], crystal: 'Orthorhombic', struct: 'orthorhombic', icon: 'crystal', value: 8,
    pal: ['#f0f8ff', '#b8d8f8', '#80a8d8', '#486c98'],
    about: 'Strontium sulfate, often in a pale sky-blue colour, found in sedimentary rocks with gypsum and sulfur.',
    uses: ['Main ore of strontium', 'Red colour in fireworks and flares (strontium salts)'],
    trivia: ['Its name comes from Latin "caelestis", heavenly, for the sky-blue colour.', 'A Madagascan geode of celestine crystals can be big enough to sit in.'],
    wiki: 'Celestine_(mineral)' },
  { id: 'zircon', name: 'Zircon', cat: 'ore', formula: 'ZrSiO4', mohs: 7.5, density: [4.6, 4.7], crystal: 'Tetragonal', struct: 'tetragonal', icon: 'crystal', value: 10,
    pal: ['#fff0e0', '#e8b890', '#b87850', '#6e4428'],
    about: 'Tough zirconium silicate that survives erosion almost forever, so it collects in heavy-mineral beach sands.',
    uses: ['Source of zirconium and hafnium', 'Ceramics, refractories and foundry sand', 'Gemstone'],
    trivia: ['Zircon grains from Jack Hills, Australia are about 4.4 billion years old — the oldest pieces of Earth found so far.', 'Uranium trapped inside makes zircon a natural clock for dating rocks.'],
    wiki: 'Zircon' },
  { id: 'molybdenite', name: 'Molybdenite', cat: 'ore', formula: 'MoS2', mohs: [1, 1.5], density: 5.5, crystal: 'Hexagonal (layered)', struct: 'layers', icon: 'chunk', value: 11,
    pal: ['#e0e8f4', '#a8b4c8', '#707c94', '#3c4458'],
    about: 'Soft, greasy, lead-grey flakes of molybdenum disulfide — it looks and feels like graphite.',
    uses: ['Main ore of molybdenum (strong, heat-proof steels)', 'Dry lubricant for engines and bearings'],
    trivia: ['For centuries it was confused with graphite and galena — "molybdos" means lead in Greek.', 'Much of it comes as a by-product of porphyry copper mines.'],
    wiki: 'Molybdenite' },
  { id: 'baryte', name: 'Baryte', cat: 'ore', formula: 'BaSO4', mohs: [3, 3.5], density: 4.48, crystal: 'Orthorhombic', struct: 'orthorhombic', icon: 'crystal', value: 7,
    pal: ['#fffaf0', '#e8dcc8', '#c0ac90', '#80705a'],
    about: 'Barium sulfate — a white or pale mineral that feels surprisingly heavy in the hand.',
    uses: ['Weighting agent in oil-well drilling mud (most of its use)', 'Barium for X-ray contrast and paint white', 'Radiation shielding concrete'],
    trivia: ['Its name comes from Greek "barys", heavy.', '"Desert roses" can be made of baryte crystals mixed with sand.'],
    wiki: 'Baryte' },
  { id: 'bismuthinite', name: 'Bismuthinite', cat: 'ore', formula: 'Bi2S3', mohs: 2, density: 6.8, crystal: 'Orthorhombic', struct: 'orthorhombic', icon: 'crystal', value: 10,
    pal: ['#f0f0f8', '#b8b8cc', '#808098', '#46465a'],
    about: 'Lead-grey bismuth sulfide in needle-like crystals, found in high-temperature veins with tin and tungsten ores.',
    uses: ['Ore of bismuth', 'Low-melting alloys and lead-free solder'],
    trivia: ['It shares its crystal structure with stibnite (Sb₂S₃).', 'Bismuth is also found as native metal in silver–cobalt veins.'],
    wiki: 'Bismuthinite' },
  { id: 'bittern', name: 'Bittern (Mother Liquor)', cat: 'chem', formula: 'MgCl2', mix: 'Mg²⁺, K⁺, Br⁻, I⁻ salts in water', mohs: null, density: 1.3, crystal: 'Liquid', struct: 'none', icon: 'flask', value: 4,
    pal: ['#f0fff8', '#b8e0d0', '#78a898', '#3c6458'],
    about: 'The bitter brine left over after salt crystallizes out of seawater or dissolved rock salt. It concentrates magnesium, bromide and iodide.',
    uses: ['Magnesium chloride for magnesium metal', 'Bromine and iodine extraction', 'Tofu coagulant (nigari) in Japan'],
    trivia: ['"Bittern" is literally named for its bitter taste.', 'Seawater has about 65 parts per million bromide — bittern concentrates it many times.'],
    wiki: 'Bittern_(salt)' }
];

// ───────────────────────── new element items ─────────────────────────
// el = element symbol (the periodic table view links it). Metals = ingots, gases = cylinders.
function EL(id, el, name, cat, icon, pal, density, extra, about, uses, trivia) {
  return Object.assign({ id: id, el: el, name: name, cat: cat, formula: el, icon: icon, pal: pal, density: density, struct: 'none', crystal: null, value: 15,
    about: about, uses: uses, trivia: trivia, wiki: extra && extra.wiki || name }, extra || {});
}
const GAS = function (h, l, m, d) { return [h, l, m, d]; };
export const P1_ELEMENTS = [
  EL('lithium', 'Li', 'Lithium', 'metal', 'lump', ['#fafaff', '#d8d8e8', '#a8a8bc', '#6c6c80'], 0.534, { struct: 'bcc', crystal: 'Cubic (BCC)', value: 24 },
    'The lightest metal: soft enough to cut with a knife and light enough to float on oil. It reacts with water, so it is stored under oil or argon.',
    ['Rechargeable lithium-ion batteries', 'Lightweight aluminium–lithium alloys for aircraft', 'Lithium grease'],
    ['It is the least dense solid element at room temperature.', 'Lithium salts burn with a crimson-red flame.']),
  EL('beryllium', 'Be', 'Beryllium', 'metal', 'ingot', ['#f4fff0', '#c8d8c4', '#94a490', '#5a6858'], 1.85, { struct: 'hcp', crystal: 'Hexagonal (HCP)', value: 40 },
    'A light, very stiff grey metal. X-rays pass through it easily, but its dust is toxic, so it is handled with great care.',
    ['X-ray windows', 'Mirrors of the James Webb Space Telescope (gold-coated beryllium)', 'Non-sparking copper–beryllium tools'],
    ['Its 18 hexagonal mirror segments let JWST stay light yet hold their shape in deep cold.', 'Made industrially by reducing beryllium fluoride with magnesium.']),
  EL('boron', 'B', 'Boron', 'chem', 'chunk', ['#c8a8a0', '#8a6c64', '#5c4440', '#30201e'], 2.34, { mohs: 9.3, value: 30 },
    'A black, extremely hard metalloid — never found free in nature, only in borates like borax.',
    ['Borosilicate (Pyrex) glass', 'Neodymium–iron–boron magnets', 'Boron carbide armour and control rods in reactors'],
    ['Pure crystalline boron is almost as hard as diamond.', 'Henri Moissan made fairly pure boron in 1892 by reducing boron oxide with magnesium.']),
  EL('nitrogen', 'N', 'Nitrogen', 'chem', 'gas', GAS('#d8e0ff', '#6070f0', '#3040c0', '#182070'), 0.00125, { value: 6, wiki: 'Nitrogen' },
    'A colourless, unreactive gas that makes up 78% of the air. Its triple bond is one of the strongest in chemistry.',
    ['Ammonia fertilizer (Haber–Bosch)', 'Liquid nitrogen for freezing and cooling', 'Inert gas for food packaging'],
    ['Liquid nitrogen boils at −196 °C.', 'Industry gets almost all of it by distilling liquefied air.']),
  EL('fluorine', 'F', 'Fluorine', 'chem', 'gas', GAS('#f8ffd0', '#c8e870', '#90b040', '#506820'), 0.0017, { value: 30 },
    'The most reactive element of all: a pale yellow gas that attacks almost everything, even glass.',
    ['Uranium hexafluoride for enriching nuclear fuel', 'Teflon (PTFE) and refrigerants', 'Fluoride in toothpaste (as compounds)'],
    ['Henri Moissan finally isolated it in 1886 by electrolysis — and won a Nobel Prize for it.', 'It is made from fluorite: first hydrogen fluoride, then electrolysis of molten KF·HF.']),
  EL('neon', 'Ne', 'Neon', 'chem', 'gas', GAS('#ffe0d8', '#ff8a6a', '#e04a30', '#902818'), 0.0009, { value: 35 },
    'A noble gas that glows bright red-orange when electricity passes through it. Only 18 ppm of air is neon.',
    ['Neon signs', 'Helium–neon lasers', 'Cryogenic refrigerant'],
    ['It is recovered from air-separation plants alongside oxygen and nitrogen.', 'Most "neon" signs in other colours actually use other gases or coatings.']),
  EL('magnesium', 'Mg', 'Magnesium', 'metal', 'ingot', ['#ffffff', '#dcdce8', '#acacbc', '#74748a'], 1.738, { struct: 'hcp', crystal: 'Hexagonal (HCP)', value: 18 },
    'A light, shiny metal that burns with a blinding white flame. It is the lightest structural metal.',
    ['Lightweight alloys for cars, laptops and aircraft', 'Reducing agent that makes titanium, zirconium and beryllium', 'Flares and fireworks'],
    ['Seawater contains about 1.3 g of magnesium per litre.', 'The Dow process makes it by electrolysing molten magnesium chloride from brine.']),
  EL('phosphorus', 'P', 'Phosphorus', 'chem', 'lump', ['#fff0d8', '#ffb060', '#e07020', '#803a10'], 2.2, { value: 22 },
    'A reactive nonmetal that comes in several forms: waxy white phosphorus glows in the dark and catches fire in air; red phosphorus is stable.',
    ['Fertilizers (as phosphates)', 'Safety matches (red phosphorus on the striking strip)', 'DNA, bones and ATP in living things'],
    ['Hennig Brand discovered it in 1669 by boiling down huge amounts of urine.', 'Industry makes it in electric furnaces from phosphate rock, sand and coke at ~1500 °C.']),
  EL('argon', 'Ar', 'Argon', 'chem', 'gas', GAS('#e8f8ff', '#90d8f0', '#50a8c8', '#286880'), 0.00178, { value: 12 },
    'The third most common gas in air (0.93%) — a noble gas that refuses to react, which is exactly why it is useful.',
    ['Shielding gas for welding', 'Filling incandescent light bulbs', 'Inert atmosphere for making titanium and silicon crystals'],
    ['Its name means "lazy" in Greek.', 'Lord Rayleigh and William Ramsay found it in 1894 because "air nitrogen" was slightly too heavy.']),
  EL('potassium', 'K', 'Potassium', 'metal', 'lump', ['#f8f4ff', '#d8d0e8', '#a89cc0', '#6c5c88'], 0.862, { struct: 'bcc', crystal: 'Cubic (BCC)', value: 20 },
    'A soft, silvery metal so reactive that it bursts into lilac flames on water. Stored under oil.',
    ['Potassium compounds in fertilizer', 'Sodium–potassium alloy (NaK) heat-transfer fluid', 'Essential for nerves and muscles'],
    ['Humphry Davy isolated it in 1807 — the first metal discovered by electrolysis.', 'Today it is made by reducing molten KCl with sodium vapour at about 850 °C.']),
  EL('calcium', 'Ca', 'Calcium', 'metal', 'lump', ['#ffffff', '#e8e8e0', '#bcbcb0', '#808074'], 1.55, { struct: 'fcc', crystal: 'Cubic (FCC)', value: 14 },
    'A reactive silvery metal — but most calcium is locked up in limestone, gypsum and bones.',
    ['Reducing agent for thorium, uranium and zirconium', 'Removing oxygen and sulfur from steel', 'Calcium compounds: cement, plaster, chalk'],
    ['It is the fifth most abundant element in Earth\'s crust.', 'Made by aluminothermic reduction of lime in a vacuum.']),
  EL('vanadium', 'V', 'Vanadium', 'metal', 'ingot', ['#f0f0f8', '#c0c0cc', '#8a8a98', '#54545e'], 6.0, { struct: 'bcc', crystal: 'Cubic (BCC)', value: 30 },
    'A hard, grey-silver metal. Small amounts make steel much tougher.',
    ['High-strength and tool steels', 'Vanadium redox-flow batteries', 'V₂O₅ catalyst for sulfuric acid'],
    ['Named after Vanadís, the Norse goddess of beauty, for its colourful compounds.', 'Henry Ford used vanadium steel in the Model T.']),
  EL('chromium', 'Cr', 'Chromium', 'metal', 'ingot', ['#f4f8ff', '#c8d0e4', '#8c98b8', '#545e7c'], 7.19, { struct: 'bcc', crystal: 'Cubic (BCC)', value: 26, mohs: 8.5 },
    'A hard, shiny, blue-white metal that never tarnishes in air — the "chrome" in chrome plating.',
    ['Stainless steel (at least 10.5% chromium)', 'Chrome plating', 'Pigments: chrome yellow and chrome green'],
    ['It is the hardest pure metal at room temperature.', 'Its name comes from Greek "chroma", colour — its compounds are brightly coloured.']),
  EL('manganese', 'Mn', 'Manganese', 'metal', 'ingot', ['#f4f0f8', '#c8c0d4', '#948aa8', '#5a5270'], 7.21, { value: 18 },
    'A hard, brittle grey metal that is mostly used to make steel stronger and to remove sulfur and oxygen from it.',
    ['Steelmaking (about 90% of all manganese)', 'Aluminium cans (manganese alloy)', 'Alkaline battery cathodes (MnO₂)'],
    ['Manganese steel gets harder the more it is hammered — perfect for rock crushers and rail crossings.', 'Huge manganese nodules lie on the deep ocean floor.']),
  EL('cobalt', 'Co', 'Cobalt', 'metal', 'ingot', ['#f0f4ff', '#c0c8e0', '#8890b0', '#4c5478'], 8.9, { struct: 'hcp', crystal: 'Hexagonal (HCP)', value: 34 },
    'A hard, magnetic, bluish-silver metal. Cobalt compounds give the deep "cobalt blue" to glass and pottery.',
    ['Lithium-ion battery cathodes', 'Heat-resistant superalloys for jet engines', 'Strong permanent magnets (Alnico, SmCo)'],
    ['It is one of only three elements magnetic at room temperature (with iron and nickel).', 'Roasting cobaltite drives off arsenic, which was historically collected as a by-product.']),
  EL('arsenic', 'As', 'Arsenic', 'chem', 'chunk', ['#e8e8f0', '#a8a8b8', '#6c6c80', '#3a3a48'], 5.73, { value: 14 },
    'A grey, brittle metalloid infamous as a poison — but tiny amounts are vital in electronics.',
    ['Gallium arsenide chips and LEDs', 'Hardening lead in car batteries', 'Wood preservative (now restricted)'],
    ['Gray arsenic skips the liquid state at normal pressure: it sublimes straight to gas at 615 °C.', 'Made by roasting arsenic sulfides to As₂O₃ and reducing it with carbon.']),
  EL('bromine', 'Br', 'Bromine', 'chem', 'flask', ['#ffc0a8', '#c84830', '#902818', '#501008'], 3.10, { value: 20 },
    'One of only two elements that are liquid at room temperature: a heavy, red-brown, choking liquid.',
    ['Flame retardants', 'Drilling fluids (calcium bromide brines)', 'Water treatment and medicines'],
    ['Its name comes from Greek "bromos", stench.', 'Chlorine gas bubbled through brine pushes bromide out as bromine.']),
  EL('krypton', 'Kr', 'Krypton', 'chem', 'gas', GAS('#f0f8ff', '#a0d0e8', '#6098b8', '#305870'), 0.00375, { value: 45 },
    'A rare noble gas — about 1 part per million of air — that glows whitish when excited.',
    ['High-performance light bulbs and photography flashes', 'Insulating gas between double-glazed windows', 'Krypton fluoride lasers'],
    ['Its name means "the hidden one".', 'From 1960 to 1983 the metre was defined by a wavelength of krypton-86 light.']),
  EL('strontium', 'Sr', 'Strontium', 'metal', 'lump', ['#fffaf0', '#e8e0c8', '#c0b490', '#807450'], 2.64, { struct: 'fcc', crystal: 'Cubic (FCC)', value: 22 },
    'A soft, silvery-yellow alkaline-earth metal that reacts with water. Its salts colour flames crimson.',
    ['Red fireworks and road flares', 'Ferrite magnets', 'Strontium aluminate glow-in-the-dark paint'],
    ['Named after Strontian, a village in Scotland where it was found in 1790.', 'Industrially reduced from strontium oxide with aluminium in a vacuum.']),
  EL('zirconium', 'Zr', 'Zirconium', 'metal', 'ingot', ['#f4fcfc', '#c4d8d8', '#8ca4a4', '#506868'], 6.52, { struct: 'hcp', crystal: 'Hexagonal (HCP)', value: 30 },
    'A strong, corrosion-proof grey metal that barely absorbs neutrons.',
    ['Nuclear fuel cladding (Zircaloy)', 'Corrosion-resistant chemical plant', 'Cubic zirconia gems (ZrO₂)'],
    ['Made by the Kroll process, like titanium: ZrCl₄ reduced with magnesium.', 'Hafnium is so similar that separating the two is one of chemistry\'s hardest jobs.']),
  EL('molybdenum', 'Mo', 'Molybdenum', 'metal', 'ingot', ['#f0f4f8', '#c0c8d4', '#8890a4', '#505870'], 10.28, { struct: 'bcc', crystal: 'Cubic (BCC)', value: 32 },
    'A silvery metal with one of the highest melting points (2623 °C). It keeps steel strong when hot.',
    ['High-strength and stainless steels', 'Catalysts that remove sulfur from oil', 'Furnace parts and electronics'],
    ['Molybdenum-containing enzymes are essential to almost all living things.', 'Made by roasting molybdenite to MoO₃, then reducing it with hydrogen.']),
  EL('silver', 'Ag', 'Silver', 'metal', 'ingot', ['#ffffff', '#e4e8f0', '#b0b8c8', '#6c7488'], 10.49, { struct: 'fcc', crystal: 'Cubic (FCC)', value: 60 },
    'The best conductor of electricity and heat of any metal, and the most reflective.',
    ['Electronics, solar panels and contacts', 'Jewellery, coins and silverware', 'Mirrors and (historically) photographic film'],
    ['Much of the world\'s silver is a by-product of lead, zinc and copper mining.', 'The Parkes process (1850) pulls silver out of molten lead with zinc.']),
  EL('iodine', 'I', 'Iodine', 'chem', 'crystal', ['#e8c0f0', '#8a3aa0', '#5a1c70', '#300c40'], 4.93, { value: 30 },
    'Shiny violet-black crystals that turn straight into a purple vapour when warmed.',
    ['Antiseptic (iodine tincture)', 'Iodized salt prevents thyroid disease', 'X-ray contrast agents'],
    ['Bernard Courtois discovered it in 1811 in seaweed ash while making gunpowder.', 'Most iodine comes from Chilean caliche and from iodide-rich brines.']),
  EL('xenon', 'Xe', 'Xenon', 'chem', 'gas', GAS('#e8f4ff', '#90c0e8', '#5088c0', '#284c78'), 0.0059, { value: 70 },
    'The rarest stable gas in air (under 0.1 ppm) — a heavy noble gas that glows blue.',
    ['Ion thrusters for spacecraft', 'Car headlights and cinema projector lamps', 'General anaesthetic'],
    ['Its name means "the stranger".', 'In 1962 it became the first noble gas shown to form compounds.']),
  EL('barium', 'Ba', 'Barium', 'metal', 'lump', ['#fafff0', '#e0e8cc', '#b0bc94', '#6c785a'], 3.51, { struct: 'bcc', crystal: 'Cubic (BCC)', value: 20 },
    'A soft, silvery alkaline-earth metal. Its compounds burn green.',
    ['Barium sulfate drinks for X-ray imaging', 'Green fireworks', 'Getter that soaks up gas in vacuum tubes'],
    ['Barium sulfate is safe to swallow because it does not dissolve; soluble barium salts are poisonous.', 'Made by reducing barium oxide with aluminium.']),
  EL('bismuth', 'Bi', 'Bismuth', 'metal', 'crystal', ['#ffe8ff', '#d8a0e8', '#9060c0', '#4c3070'], 9.78, { value: 24 },
    'A heavy, brittle, pinkish metal. It grows rainbow-coloured "staircase" crystals as it cools.',
    ['Lead-free solder and low-melting alloys (fire sprinkler plugs)', 'Pepto-Bismol (bismuth subsalicylate)', 'Cosmetics pigment'],
    ['Its rainbow colours are a thin oxide film, like a soap bubble.', 'Bismuth-209 was found in 2003 to be very slightly radioactive — with a half-life a billion times the age of the universe.'])
];

// ───────────────────────── forms (GregTech-style, only where recipes need them) ─────────────────────────
// [base item, form, display name]. Generated items: id = form + '_' + base, colours from the base.
export const P1_FORMS = [
  ['aluminium', 'dust', 'Aluminium Powder'],
  ['magnesium', 'dust', 'Magnesium Powder'],
  ['iron', 'plate', 'Iron Plate'],
  ['steel', 'plate', 'Steel Plate'],
  ['copper', 'plate', 'Copper Plate'],
  ['steel', 'gear', 'Steel Gear']
];
export const FORM_ICON = { dust: 'dust', plate: 'plate', gear: 'gear', rod: 'rod', foil: 'foil' };
export const FORM_ABOUT = {
  dust: 'Fine metal powder — far more surface area, so it reacts fast. Aluminium and magnesium powders are the classic reducing agents.',
  plate: 'Rolled or pressed sheet metal, the basic building material for machines.',
  gear: 'A toothed wheel cut from plate. Gears pass motion and force between shafts.'
};

// Existing items that are (or stand in for) a pure element — the periodic table links them.
export const ELEMENT_OF = {
  hydrogen: 'H', he3: 'He', graphite: 'C', oxygen: 'O', sodium: 'Na', aluminium: 'Al', silicon: 'Si', sulfur: 'S',
  chlorine: 'Cl', titanium: 'Ti', iron: 'Fe', nickel: 'Ni', copper: 'Cu', zinc: 'Zn', tin: 'Sn', antimony: 'Sb',
  tungsten: 'W', platinum: 'Pt', gold: 'Au', mercury: 'Hg', lead: 'Pb'
};

// ───────────────────────── machines ─────────────────────────
export const P1_MACHINES = [
  { id: 'press', name: 'Press', real: 'Hydraulic press & rolling mill', cost: [['iron', 8], ['bronze', 4], ['brass', 2]], coins: 60,
    desc: 'Rolls ingots into plates and cuts plates into gears — the parts every bigger machine is built from.', wiki: 'Machine_press' },
  { id: 'brine', name: 'Evaporation Pond', real: 'Solution mining + solar evaporation', cost: [['brick', 12], ['plate_iron', 4]], coins: 80,
    desc: 'Dissolves rock salt and lets the sun evaporate the water. Salt crystallizes out; the bittern left behind is rich in magnesium, bromine and iodine.', wiki: 'Salt_evaporation_pond' },
  { id: 'airsep', name: 'Air Separator', real: 'Cryogenic air separation unit', cost: [['plate_steel', 6], ['gear_steel', 2], ['plate_copper', 4], ['motor', 2]], coins: 400,
    desc: 'Compresses and cools air until it liquefies, then distils it: nitrogen boils off at −196 °C, argon at −186 °C, oxygen at −183 °C. Neon, krypton and xenon come in tiny fractions.', wiki: 'Air_separation' }
];

// ───────────────────────── recipes ─────────────────────────
export const P1_RECIPES = [
  // Press (forms)
  { id: 'plate_iron', m: 'press', in: [['iron', 1]], out: [['plate_iron', 1]], t: 2, eq: 'Fe (ingot → sheet)', note: 'Rolling squeezes the ingot thinner and thinner between steel rollers.' },
  { id: 'plate_steel', m: 'press', in: [['steel', 1]], out: [['plate_steel', 1]], t: 3, eq: 'Fe–C (ingot → sheet)', note: 'Steel is stiffer, so it takes more passes through the rolls.' },
  { id: 'plate_copper', m: 'press', in: [['copper', 1]], out: [['plate_copper', 1]], t: 2, eq: 'Cu (ingot → sheet)', note: 'Copper is soft and rolls easily — great for heat exchangers.' },
  { id: 'gear_steel', m: 'press', in: [['plate_steel', 2]], out: [['gear_steel', 1]], t: 4, eq: 'Fe–C (plate → gear)', note: 'Teeth are cut or punched from thick plate.' },
  // Crusher (powders)
  { id: 'dust_aluminium', m: 'crusher', in: [['aluminium', 1]], out: [['dust_aluminium', 1]], t: 2, eq: 'Al (bulk → powder)', note: 'Real aluminium powder is made by spraying molten metal into a fine mist (atomizing).' },
  { id: 'dust_magnesium', m: 'crusher', in: [['magnesium', 1]], out: [['dust_magnesium', 1]], t: 2, eq: 'Mg (bulk → powder)', note: 'Magnesium powder is a strong reducing agent — and a fire hazard.' },
  // Evaporation pond
  { id: 'bittern', m: 'brine', in: [['halite', 3], ['water', 3]], out: [['bittern', 1], ['halite', 2]], t: 6,
    eq: 'dissolve → evaporate: NaCl crystallizes first; Mg²⁺, Br⁻, I⁻ stay in the bittern', note: 'Solution mining: water is pumped into a salt bed, the brine is evaporated, and most of the salt comes back.' },
  // Air separator
  { id: 'air_n2', m: 'airsep', in: [['#fuel', 1]], out: [['nitrogen', 3], ['oxygen', 1]], t: 4, eq: 'air (78% N₂, 21% O₂) → liquefy → distil', note: 'Nitrogen boils first (−196 °C), so it leaves the top of the column.' },
  { id: 'air_ar', m: 'airsep', in: [['#fuel', 2]], out: [['argon', 1], ['oxygen', 1]], t: 8, eq: 'air → Ar (0.93%) side-draw', note: 'Argon boils between nitrogen and oxygen, so it is drawn from the middle of the column.' },
  { id: 'air_ne', m: 'airsep', in: [['#fuel', 3]], out: [['neon', 1]], t: 14, eq: 'air → Ne (18 ppm)', note: 'Neon does not liquefy with the rest; it collects in the gas at the top of the column.' },
  { id: 'air_kr', m: 'airsep', in: [['#fuel', 4]], out: [['krypton', 1]], t: 20, eq: 'air → Kr (1.1 ppm)', note: 'Krypton and xenon are heavier than oxygen and gather at the bottom of the column.' },
  { id: 'air_xe', m: 'airsep', in: [['#fuel', 6]], out: [['xenon', 1]], t: 30, eq: 'air → Xe (0.09 ppm)', note: 'Xenon is so rare that a big plant makes only kilograms a day.' },
  // Electrolysis
  { id: 'lithium', m: 'electrolyzer', in: [['li2co3', 1], ['chlorine', 1]], out: [['lithium', 2]], t: 6,
    eq: 'Li2CO3 + 2HCl → 2LiCl + CO2 + H2O; 2LiCl (molten) → 2Li + Cl2', note: 'Molten lithium chloride (mixed with KCl to melt lower) is electrolysed.' },
  { id: 'fluorine', m: 'electrolyzer', in: [['fluorite', 1], ['h2so4', 1]], out: [['fluorine', 1]], t: 6,
    eq: 'CaF2 + H2SO4 → 2HF + CaSO4; 2HF (in molten KF) → H2 + F2', note: 'Moissan\'s method: water would react with fluorine, so molten KF·HF is used.' },
  { id: 'magnesium', m: 'electrolyzer', in: [['bittern', 2]], out: [['magnesium', 1], ['chlorine', 1]], t: 6,
    eq: 'MgCl2 (molten) → Mg + Cl2', note: 'Dow process: magnesium chloride from brine is dried and electrolysed.' },
  // Chemical reactor
  { id: 'beryllium', m: 'chem', in: [['beryl', 1], ['fluorite', 2], ['dust_magnesium', 1]], out: [['beryllium', 1]], t: 8,
    eq: 'Be3Al2Si6O18 → BeF2 (fluoride route); BeF2 + Mg → Be + MgF2', note: 'Beryl is broken down with fluorides, then magnesium reduces beryllium fluoride.' },
  { id: 'boron', m: 'chem', in: [['borax', 1], ['h2so4', 1], ['dust_magnesium', 3]], out: [['boron', 2]], t: 8,
    eq: 'Na2B4O7 + H2SO4 + 5H2O → 4H3BO3 + Na2SO4; 2H3BO3 → B2O3; B2O3 + 3Mg → 2B + 3MgO', note: 'Moissan\'s magnesium reduction gives amorphous boron.' },
  { id: 'potassium', m: 'chem', in: [['sylvite', 1], ['sodium', 1]], out: [['potassium', 1], ['halite', 1]], t: 6,
    eq: 'KCl + Na → NaCl + K (850 °C)', note: 'Potassium boils at a lower temperature, so it distils out and drives the reaction on.' },
  { id: 'bromine', m: 'chem', in: [['bittern', 2], ['chlorine', 1]], out: [['bromine', 1]], t: 6,
    eq: 'Cl2 + 2Br⁻ → 2Cl⁻ + Br2', note: 'Chlorine is more reactive, so it pushes bromide out as bromine, which is blown out with steam.' },
  { id: 'iodine', m: 'chem', in: [['bittern', 3], ['chlorine', 1], ['h2so4', 1]], out: [['iodine', 1]], t: 8,
    eq: 'Cl2 + 2I⁻ → 2Cl⁻ + I2', note: 'Acidified iodide brine is oxidized; iodine precipitates or is blown out and collected.' },
  { id: 'zirconium', m: 'chem', in: [['zircon', 1, 'crushed_zircon'], ['chlorine', 2], ['#fuel', 1], ['dust_magnesium', 2]], out: [['zirconium', 1]], t: 10,
    eq: 'ZrSiO4 + 4C + 4Cl2 → ZrCl4 + SiCl4 + 4CO; ZrCl4 + 2Mg → Zr + 2MgCl2', note: 'Kroll process — the same idea used for titanium.' },
  { id: 'molybdenum', m: 'chem', in: [['molybdenite', 1, 'crushed_molybdenite'], ['oxygen', 2], ['hydrogen', 3]], out: [['molybdenum', 1], ['sulfur', 1]], t: 8,
    eq: '2MoS2 + 7O2 → 2MoO3 + 4SO2; MoO3 + 3H2 → Mo + 3H2O', note: 'Roast to the oxide, then hydrogen strips the oxygen. The SO₂ is caught as sulfur.' },
  // Furnace
  { id: 'arsenic', m: 'furnace', in: [['realgar', 1], ['#fuel', 1]], out: [['arsenic', 1]], t: 5,
    eq: '2As2S2 + 7O2 → 2As2O3 + 4SO2; 2As2O3 + 3C → 4As + 3CO2', note: 'Roast to white arsenic oxide, then carbon reduces it; arsenic sublimes and is condensed.' },
  { id: 'arsenic_orp', m: 'furnace', in: [['orpiment', 1], ['#fuel', 1]], out: [['arsenic', 1]], t: 5,
    eq: '2As2S3 + 9O2 → 2As2O3 + 6SO2; 2As2O3 + 3C → 4As + 3CO2', note: 'Same route from the yellow arsenic sulfide.' },
  { id: 'bismuth', m: 'furnace', in: [['bismuthinite', 1, 'crushed_bismuthinite'], ['iron', 1]], out: [['bismuth', 2]], t: 5,
    eq: 'Bi2S3 + 3Fe → 2Bi + 3FeS', note: 'Iron precipitation, exactly like antimony from stibnite.' },
  // Alloy smelter
  { id: 'parkes', m: 'alloy', in: [['lead', 4], ['zinc', 1]], out: [['silver', 1], ['lead', 3]], t: 6,
    eq: 'Ag dissolves in molten Zn ≫ Pb; skim Zn–Ag crust; distil off Zn', note: 'Parkes process: zinc does not mix with lead but grabs its silver.' },
  // Blast furnace (aluminothermic & carbothermic)
  { id: 'phosphorus', m: 'blast', in: [['apatite', 2, 'crushed_apatite'], ['sand', 1], ['#fuel', 2]], out: [['phosphorus', 1]], t: 8,
    eq: '2Ca3(PO4)2 + 6SiO2 + 10C → 6CaSiO3 + 10CO + P4', note: 'Electric furnace at ~1500 °C; phosphorus vapour is condensed under water.' },
  { id: 'calcium', m: 'blast', in: [['quicklime', 2], ['dust_aluminium', 1]], out: [['calcium', 1]], t: 8,
    eq: '6CaO + 2Al → 3Ca + Ca3Al2O6', note: 'Aluminothermic reduction under vacuum; calcium vapour is condensed.' },
  { id: 'vanadium', m: 'blast', in: [['vanadinite', 1, 'crushed_vanadinite'], ['dust_aluminium', 1]], out: [['vanadium', 1], ['lead', 2]], t: 8,
    eq: '→ V2O5; 3V2O5 + 10Al → 6V + 5Al2O3', note: 'Aluminothermic: aluminium has a stronger grip on oxygen than vanadium does.' },
  { id: 'chromium', m: 'blast', in: [['chromite', 1, 'crushed_chromite'], ['dust_aluminium', 1]], out: [['chromium', 1]], t: 8,
    eq: 'FeCr2O4 → Cr2O3; Cr2O3 + 2Al → 2Cr + Al2O3', note: 'The iron is removed first; then a thermite reaction makes pure chromium.' },
  { id: 'manganese', m: 'blast', in: [['pyrolusite', 1, 'crushed_pyrolusite'], ['dust_aluminium', 1]], out: [['manganese', 1]], t: 8,
    eq: '3MnO2 + 4Al → 3Mn + 2Al2O3', note: 'So violent that the oxide is usually pre-reduced to Mn₃O₄ first.' },
  { id: 'cobalt', m: 'blast', in: [['cobaltite', 1, 'crushed_cobaltite'], ['#fuel', 1]], out: [['cobalt', 1], ['arsenic', 1]], t: 8,
    eq: '4CoAsS + 9O2 → 4CoO + 2As2O3↑ + 4SO2; CoO + C → Co + CO', note: 'Roasting drives off arsenic oxide fumes (collected); carbon reduces the cobalt oxide.' },
  { id: 'nickel_pn', m: 'blast', in: [['pentlandite', 1, 'crushed_pentlandite'], ['#fuel', 1], ['sand', 1]], out: [['nickel', 2], ['iron', 1]], t: 8,
    eq: '(Fe,Ni)9S8 → matte → NiO → Ni', note: 'Simplified: smelt to a nickel matte, roast, reduce. Silica carries iron away as slag.' },
  { id: 'strontium', m: 'blast', in: [['celestine', 1, 'crushed_celestine'], ['#fuel', 1], ['dust_aluminium', 1]], out: [['strontium', 1]], t: 8,
    eq: 'SrSO4 + 4C → SrS + 4CO; → SrO; 3SrO + 2Al → 3Sr + Al2O3', note: 'Carbon reduces the sulfate; aluminium reduces the oxide in a vacuum.' },
  { id: 'barium', m: 'blast', in: [['baryte', 1, 'crushed_baryte'], ['#fuel', 1], ['dust_aluminium', 1]], out: [['barium', 1]], t: 8,
    eq: 'BaSO4 + 4C → BaS + 4CO; → BaO; 3BaO + 2Al → 3Ba + Al2O3', note: 'Same route as strontium — they sit in the same group.' }
];

// Crushable new ores (crushed_* items + crusher recipes are generated like the existing ones)
export const P1_CRUSHABLE = ['beryl', 'apatite', 'chromite', 'pyrolusite', 'vanadinite', 'cobaltite', 'pentlandite', 'celestine', 'zircon', 'molybdenite', 'baryte', 'bismuthinite'];

// ───────────────────────── ores + veins (Earth) ─────────────────────────
// [key, digMohs, overlay style]; silver drops as the native metal.
export const P1_ORES = [
  ['beryl', 7.5, 'crystal'], ['borax', 2, 'crystal'], ['sylvite', 2, 'cubes'], ['apatite', 5, 'crystal'],
  ['chromite', 5.5, 'grains'], ['pyrolusite', 6, 'band'], ['vanadinite', 3.5, 'crystal'], ['cobaltite', 5.5, 'cubes'],
  ['pentlandite', 4, 'blob'], ['celestine', 3.5, 'crystal'], ['zircon', 7.5, 'grains'], ['molybdenite', 1.5, 'flakes'],
  ['baryte', 3.5, 'crystal'], ['bismuthinite', 2, 'crystal'], ['silver', 2.5, 'vein']
];
// Real associations (1–3 minerals per vein), host keys resolved in worlds.js.
// single-block scatter ("1 in N" per host block)
export const P1_SCATTER = [
  { o: 'zircon', y: [70, 150], hosts: 'GRANITE', n: 700 }   // accessory mineral in granite
];
export const P1_VEINS = [
  { id: 'potash', name: 'Potash evaporite', note: 'n_evaporite', shape: 'lens', y: [24, 70], hosts: 'SED', count: 14, size: [3, 5], min: [['sylvite', 60], ['halite', 40]] },
  { id: 'borate', name: 'Borate playa bed', note: 'n_evaporite', shape: 'lens', y: [3, 30], hosts: 'SHALLOW', count: 10, size: [2.5, 4.5], min: [['borax', 80], ['halite', 20]] },
  { id: 'celest', name: 'Celestine in gypsum beds', shape: 'lens', y: [15, 70], hosts: 'SED', count: 12, size: [2, 3.5], min: [['celestine', 70], ['gypsum', 30]] },
  { id: 'phosphor', name: 'Phosphorite bed', shape: 'lens', y: [10, 60], hosts: 'LIME', count: 14, size: [2.5, 4.5], min: [['apatite', 100]] },
  { id: 'kiruna', name: 'Iron-oxide–apatite ore (Kiruna-type)', shape: 'blob', y: [90, 200], hosts: 'GRANITE_BASALT', count: 10, size: [2.5, 4], min: [['magnetite', 60], ['apatite', 40]] },
  { id: 'mnbed', name: 'Sedimentary manganese bed', shape: 'lens', y: [8, 60], hosts: 'SED', count: 12, size: [2, 4], min: [['pyrolusite', 100]] },
  { id: 'vanad', name: 'Oxidized lead ore (vanadinite)', note: 'n_supergene', shape: 'blob', y: [5, 50], hosts: 'LIME', count: 34, size: [1.6, 2.8], min: [['vanadinite', 65], ['galena', 35]] },
  { id: 'heavysand', name: 'Heavy-mineral sand', note: 'n_placer', shape: 'blob', y: [1, 30], hosts: 'SAND', count: 50, size: [1.2, 2.2], min: [['ilmenite', 50], ['zircon', 35], ['magnetite', 15]] },
  { id: 'climax', name: 'Porphyry molybdenum (Climax-type)', note: 'n_porphyry', shape: 'blob', y: [80, 150], hosts: 'GRANITE', count: 8, size: [2.5, 4], fill: 0.45, min: [['molybdenite', 55], ['quartz', 45]] },
  { id: 'barytev', name: 'Baryte–fluorite vein', note: 'n_hydro', shape: 'sheet', y: [20, 120], hosts: 'LIME_GRANITE', count: 12, size: [3, 6], min: [['baryte', 70], ['fluorite', 30]] },
  { id: 'fiveel', name: 'Five-element vein (Ag–Co–Ni–Bi–As)', note: 'n_hydro', shape: 'sheet', y: [70, 170], hosts: 'GRANITE_BASALT', count: 8, size: [3, 5], min: [['cobaltite', 50], ['silver', 30], ['bismuthinite', 20]] },
  { id: 'nicu', name: 'Magmatic nickel–copper sulfide', shape: 'blob', y: [150, 245], hosts: 'BASALT', count: 12, size: [2, 3.5], min: [['pentlandite', 60], ['chalcopyrite', 40]] },
  { id: 'chromitite', name: 'Chromitite layer', shape: 'lens', y: [190, 252], hosts: 'BASALT_KIMB', count: 12, size: [3, 5], min: [['chromite', 100]] },
  { id: 'berylpeg', name: 'Beryl pegmatite', note: 'n_pegmatite', shape: 'blob', y: [80, 150], hosts: 'GRANITE', count: 10, size: [1.8, 3], min: [['beryl', 55], ['quartz', 45]] }
];

// Elements still to come (kb/elements-plan.md) — shown in the periodic table as "coming in phase N".
export const LATER_PHASE = {};
('Sc Ga Ge Se Rb Y Nb Tc Ru Rh Pd Cd In Te Cs La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta Re Os Ir Tl Po Rn Ra Ac Th Pa U Np Pu Am Cm').split(' ').forEach(function (s) { LATER_PHASE[s] = 2; });
('At Fr Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og').split(' ').forEach(function (s) { LATER_PHASE[s] = 3; });
export const PHASE_NAME = { 2: 'Phase 2: rare & radioactive elements (leaching, centrifuge, nuclear reactor)', 3: 'Phase 3: synthetic elements (particle accelerator & fusion reactor)' };

export { PAL_NOTE };
