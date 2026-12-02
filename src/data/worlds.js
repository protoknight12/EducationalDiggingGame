// Block + world definitions for the 3D voxel worlds.
// Coordinates: x (east), z (south) across the map, y = depth in blocks (0 = the surface layer).
// digMohs is the gameplay hardness your drill must meet (drill power >= digMohs).
// Where it differs from the mineral's real Mohs value there's a reason (e.g. placer cassiterite sits in loose sand).
// See kb/worldgen.md for how veins are generated.

import { P1_ORES, P1_VEINS, P1_SCATTER } from './phase1.js';
import { P2_ORES, P2_VEINS, P2_SCATTER } from './phase2.js';

export const T = { AIR: 0, SOIL: 1, CLAY: 2, SAND: 3, LIME: 4, SANDST: 5, GRANITE: 6, BASALT: 7, KIMB: 8, PERID: 9, MAGMA: 10, REGO: 11, ANORTH: 12, CHOND: 13, CORE: 14, PAD: 15 };

// host rocks
export const HOSTS = [];
function H(id, key, item, digMohs, style, drop, extra) {
  HOSTS[id] = Object.assign({ id: id, key: key, item: item, digMohs: digMohs, style: style, drop: drop }, extra || {});
}
H(T.AIR, 'air', null, 0, 'air', null, { empty: true });
H(T.SOIL, 'soil', 'soil', 1.5, 'soil', null);
H(T.CLAY, 'clay', 'clay', 2, 'clay', 'clay');
H(T.SAND, 'sand', 'sand', 1, 'sand', 'sand');
H(T.LIME, 'limestone', 'limestone', 3, 'layered', 'limestone');
H(T.SANDST, 'sandstone', 'sandstone', 4, 'layered', null);
H(T.GRANITE, 'granite', 'granite', 6, 'granite', null);
H(T.BASALT, 'basalt', 'basalt', 6, 'basalt', null);
H(T.KIMB, 'kimberlite', 'kimberlite', 6, 'kimberlite', null);
H(T.PERID, 'peridotite', 'peridotite', 99, 'bedrock', null);
H(T.MAGMA, 'magma', 'magma', 99, 'magma', null, { liquid: true, glow: true });
H(T.REGO, 'regolith', 'regolith', 1.5, 'regolith', null);
H(T.ANORTH, 'anorthite', 'anorthite', 6, 'anorthite', null);
H(T.CHOND, 'chondrite', 'chondrite', 5, 'chondrite', null);
H(T.CORE, 'core', null, 99, 'bedrock', null, { pal: ['#55606e', '#3e4652', '#2c323b', '#1c2026'] });
H(T.PAD, 'pad', null, 99, 'concrete', null, { pal: ['#d8dce6', '#b4b8c4', '#8e92a0', '#5c606c'], label: 'Base Foundation' });

// ore blocks (drawn as an overlay on their host rock)
export const O = { NONE: 0 };
export const ORES = [null];
function OR(key, digMohs, style, extra) {
  const id = ORES.length;
  O[key.toUpperCase()] = id;
  ORES.push(Object.assign({ id: id, key: key, item: key, digMohs: digMohs, style: style, n: 1 }, extra || {}));
}
OR('coal', 2, 'nodule');
OR('malachite', 3.5, 'blob');
OR('azurite', 3.5, 'crystal');
OR('cassiterite', 2, 'grains'); // placer: loose in sand
OR('hematite', 5.5, 'band');
OR('magnetite', 5.5, 'grains');
OR('galena', 2.5, 'cubes');
OR('sphalerite', 3.5, 'crystal');
OR('fluorite', 4, 'cubes');
OR('chalcopyrite', 3.5, 'blob');
OR('pyrite', 6, 'cubes');
OR('halite', 2, 'cubes');
OR('gypsum', 2, 'crystal');
OR('sulfur', 2, 'crystal');
OR('realgar', 1.5, 'crystal');
OR('orpiment', 1.5, 'flakes');
OR('stibnite', 2, 'crystal');
OR('cinnabar', 2, 'blob');
OR('quartz', 7, 'crystal');
OR('graphite', 1.5, 'flakes');
OR('bauxite', 2.5, 'blob');
OR('wolframite', 4, 'blob');
OR('spodumene', 6.5, 'crystal');
OR('emerald', 7.5, 'gem');
OR('ruby', 9, 'gem');
OR('pyrope', 7, 'gem');
OR('diamond', 10, 'gem');
OR('gold', 2.5, 'vein');
OR('platinum', 4, 'vein');
OR('ammonite', 3, 'fossil');
OR('ilmenite', 5, 'blob');
OR('he3', 1.5, 'gas');
OR('kamacite', 4, 'blob');

P1_ORES.concat(P2_ORES).forEach(function (o) { OR(o[0], o[1], o[2]); });
const SED = [T.LIME, T.SANDST];
const SHALLOW = [T.SOIL, T.CLAY, T.LIME, T.SANDST];

// Veins: real mineral associations (see each mineral's Wikipedia "occurrence" section).
// shape: blob (ellipsoid pocket) | lens (flat, wide bed) | sheet (thin tilted plane — hydrothermal vein)
// count is per 64×64 map area; size is the radius in blocks; min = [item, weight] (1–3 minerals per vein).
export const WORLDS = {
  earth: {
    // Dec 2026: grown from 64×64 to 96×96 by adding 16 blocks on every side (old saves are shifted by
    // `grew.by`, see state.js migrate v2→v3). Base/trees below are already in the new coordinates.
    id: 'earth', name: 'Earth', w: 96, d: 96, h: 260, gravity: 1, sky: 'earth', metersPerTile: 5,
    grew: { from: [64, 64], by: 16 },
    spawn: [25, 26], base: [19, 19, 48, 29],
    buildings: [
      { id: 'pad', name: 'Repair Pad', x: 22, z: 25, s: 2 },
      { id: 'market', name: 'Market', x: 26, z: 21 },
      { id: 'factory', name: 'Factory', x: 32.5, z: 21 },
      { id: 'lab', name: 'Research Lab', x: 39, z: 21 },
      { id: 'rocket', name: 'Rocket Pad', x: 45, z: 21 },
      // phase 2 structure: only shown (and usable) once the Nuclear Reactor is built in the Factory
      { id: 'reactor', name: 'Nuclear Reactor', x: 42, z: 27.5, requires: 'reactor' },
      // phase 3 structures
      { id: 'fusion', name: 'Fusion Reactor', x: 29, z: 28.5, requires: 'fusion' },
      { id: 'accelerator', name: 'Particle Accelerator', x: 35.5, z: 28.5, requires: 'accelerator' }
    ],
    trees: [
      { x: 18, z: 36, kind: 'oak' }, { x: 22, z: 40, kind: 'oak' }, { x: 28, z: 35, kind: 'oak' },
      { x: 56, z: 22, kind: 'rubber' }, { x: 60, z: 25, kind: 'rubber' }, { x: 63, z: 21, kind: 'rubber' },
      { x: 71, z: 46, kind: 'oak' }, { x: 46, z: 66, kind: 'oak' }, { x: 26, z: 61, kind: 'oak' },
      { x: 6, z: 70, kind: 'oak' }, { x: 80, z: 12, kind: 'oak' }, { x: 84, z: 60, kind: 'rubber' }, { x: 60, z: 84, kind: 'oak' }, { x: 9, z: 10, kind: 'oak' }
    ],
    veins: [
      { id: 'coal', name: 'Coal seam', shape: 'lens', y: [2, 90], hosts: SHALLOW, count: 70, size: [2.5, 5], min: [['coal', 94], ['pyrite', 6]] },
      { id: 'oxcu', name: 'Oxidized copper zone', note: 'n_supergene', shape: 'blob', y: [2, 45], hosts: SHALLOW, count: 80, size: [1.4, 2.6], min: [['malachite', 70], ['azurite', 30]] },
      { id: 'placer', name: 'Placer gravel', note: 'n_placer', shape: 'blob', y: [1, 34], hosts: [T.SAND], count: 90, size: [1.2, 2.2], min: [['cassiterite', 82], ['magnetite', 14], ['gold', 4]] },
      { id: 'laterite', name: 'Bauxite laterite', shape: 'lens', y: [4, 36], hosts: SHALLOW, count: 26, size: [2, 3.5], min: [['bauxite', 88], ['hematite', 12]] },
      { id: 'evap', name: 'Evaporite bed', note: 'n_evaporite', shape: 'lens', y: [18, 68], hosts: SED, count: 22, size: [3, 5.5], min: [['halite', 66], ['gypsum', 28], ['sulfur', 6]] },
      { id: 'bif', name: 'Banded iron formation', note: 'n_bif', shape: 'lens', y: [12, 72], hosts: SED, count: 26, size: [3, 6], min: [['hematite', 62], ['magnetite', 32], ['quartz', 6]] },
      { id: 'mvt', name: 'Lead–zinc ore (Mississippi Valley-type)', note: 'n_mvt', shape: 'blob', y: [15, 125], hosts: [T.LIME], count: 45, size: [1.5, 2.8], min: [['galena', 45], ['sphalerite', 40], ['fluorite', 15]] },
      { id: 'sulfur', name: 'Native sulfur (salt-dome cap rock)', shape: 'blob', y: [25, 95], hosts: SED, count: 16, size: [1.2, 2.2], min: [['sulfur', 85], ['gypsum', 15]] },
      { id: 'asvein', name: 'Realgar–orpiment vein', note: 'n_hydro', shape: 'sheet', y: [25, 110], hosts: SED, count: 8, size: [3, 6], min: [['realgar', 55], ['orpiment', 45]] },
      { id: 'sbvein', name: 'Stibnite vein', note: 'n_hydro', shape: 'sheet', y: [30, 130], hosts: [T.LIME, T.SANDST, T.GRANITE], count: 10, size: [3, 6], min: [['stibnite', 75], ['realgar', 25]] },
      { id: 'hgvein', name: 'Cinnabar vein', note: 'n_hydro', shape: 'sheet', y: [40, 140], hosts: [T.LIME, T.SANDST, T.GRANITE], count: 8, size: [3, 5], min: [['cinnabar', 78], ['stibnite', 22]] },
      { id: 'graphite', name: 'Graphite lens', shape: 'lens', y: [40, 145], hosts: [T.LIME, T.SANDST, T.GRANITE], count: 24, size: [2, 3.5], min: [['graphite', 100]] },
      { id: 'porphyry', name: 'Porphyry copper', note: 'n_porphyry', shape: 'blob', y: [74, 145], hosts: [T.GRANITE], count: 12, size: [3, 5], fill: 0.45, min: [['chalcopyrite', 72], ['pyrite', 24], ['gold', 4]] },
      { id: 'greisen', name: 'Tin–tungsten quartz vein', note: 'n_hydro', shape: 'sheet', y: [74, 150], hosts: [T.GRANITE], count: 18, size: [4, 7], min: [['quartz', 45], ['wolframite', 43], ['cassiterite', 12]] },
      { id: 'pegmatite', name: 'Pegmatite', note: 'n_pegmatite', shape: 'blob', y: [80, 150], hosts: [T.GRANITE], count: 18, size: [2, 3.5], min: [['quartz', 44], ['spodumene', 46], ['emerald', 10]] },
      { id: 'goldq', name: 'Gold–quartz vein', note: 'n_hydro', shape: 'sheet', y: [60, 225], hosts: [T.GRANITE, T.BASALT, T.SANDST], count: 24, size: [3, 6], min: [['quartz', 84], ['gold', 12], ['pyrite', 4]] },
      { id: 'ruby', name: 'Ruby pocket', shape: 'blob', y: [140, 222], hosts: [T.GRANITE, T.BASALT], count: 16, size: [1, 1.8], min: [['ruby', 100]] },
      { id: 'feti', name: 'Magmatic iron–titanium ore', shape: 'blob', y: [150, 235], hosts: [T.BASALT], count: 18, size: [2, 3.5], min: [['ilmenite', 55], ['magnetite', 45]] },
      { id: 'volcs', name: 'Volcanic sulfur', shape: 'blob', y: [165, 248], hosts: [T.BASALT, T.KIMB], count: 16, size: [1.2, 2.2], min: [['sulfur', 100]] }
    ],
    // single blocks sprinkled through a host: "1 in N" chances (REx-style rare finds)
    scatter: [
      { o: 'ammonite', y: [8, 70], hosts: [T.LIME], n: 450 },
      { o: 'quartz', y: [70, 150], hosts: [T.GRANITE], n: 140 },
      { o: 'pyrope', y: [180, 260], hosts: [T.KIMB], n: 18 },
      { o: 'diamond', y: [180, 260], hosts: [T.KIMB], n: 85 },
      { o: 'emerald', y: [80, 150], hosts: [T.GRANITE], n: 5000 },
      { o: 'gold', y: [100, 250], hosts: [T.BASALT], n: 2500 }
    ]
  },
  moon: {
    id: 'moon', name: 'The Moon', w: 48, d: 48, h: 120, gravity: 0.32, sky: 'space', metersPerTile: 5,
    spawn: [21, 23], base: [14, 14, 30, 24],
    buildings: [{ id: 'lander', name: 'Lander', x: 22, z: 17 }, { id: 'pad', name: 'Repair Pad', x: 26, z: 21, s: 2 }],
    trees: [],
    veins: [
      { id: 'ilm', name: 'Ilmenite-rich mare basalt', shape: 'blob', y: [10, 75], hosts: [T.BASALT, T.REGO], count: 60, size: [1.5, 3], min: [['ilmenite', 100]] },
      { id: 'met', name: 'Meteorite fragment', shape: 'blob', y: [1, 30], hosts: [T.REGO, T.BASALT], count: 14, size: [0.8, 1.4], min: [['kamacite', 100]] }
    ],
    scatter: [{ o: 'he3', y: [0, 22], hosts: [T.REGO], n: 9 }]
  },
  asteroid: {
    id: 'asteroid', name: 'Asteroid 16 Psyche-ish', w: 40, d: 40, h: 90, gravity: 0.13, sky: 'space', metersPerTile: 5,
    spawn: [18, 21], base: [12, 12, 26, 22],
    buildings: [{ id: 'lander', name: 'Lander', x: 19, z: 14 }, { id: 'pad', name: 'Repair Pad', x: 23, z: 19, s: 2 }],
    trees: [],
    veins: [
      { id: 'metal', name: 'Iron–nickel metal', shape: 'blob', y: [0, 86], hosts: [T.CHOND], count: 90, size: [1.5, 3.2], min: [['kamacite', 82], ['platinum', 18]] },
      { id: 'carb', name: 'Graphite nodules', shape: 'blob', y: [3, 86], hosts: [T.CHOND], count: 40, size: [1, 2], min: [['graphite', 100]] }
    ],
    scatter: [{ o: 'platinum', y: [8, 86], hosts: [T.CHOND], n: 600 }]
  }
};

// Periodic-table update, phase 1: new Earth veins (real associations, see src/data/phase1.js)
const HOSTSETS = {
  SED: SED, SHALLOW: SHALLOW, LIME: [T.LIME], SAND: [T.SAND], GRANITE: [T.GRANITE], BASALT: [T.BASALT],
  GRANITE_BASALT: [T.GRANITE, T.BASALT], LIME_GRANITE: [T.LIME, T.SANDST, T.GRANITE], BASALT_KIMB: [T.BASALT, T.KIMB]
};
P1_VEINS.concat(P2_VEINS).forEach(function (v) { WORLDS.earth.veins.push(Object.assign({}, v, { hosts: HOSTSETS[v.hosts] })); });
P1_SCATTER.concat(P2_SCATTER).forEach(function (sc) { WORLDS.earth.scatter.push(Object.assign({}, sc, { hosts: HOSTSETS[sc.hosts] })); });

export const TRAVEL = {
  earth: { fuel: [], need: null },
  moon: { fuel: [['hydrogen', 4], ['oxygen', 2]], need: 'moon' },
  asteroid: { fuel: [['hydrogen', 8], ['oxygen', 4]], need: 'asteroid' }
};

// Minerals that unlock a Field Note when first dug.
export const NOTE_TRIGGERS = {
  cassiterite: 'n_placer', hematite: 'n_bif', magnetite: 'n_bif', spodumene: 'n_pegmatite', emerald: 'n_pegmatite', he3: 'n_he3',
  realgar: 'n_hydro', orpiment: 'n_hydro', stibnite: 'n_hydro', cinnabar: 'n_hydro', wolframite: 'n_hydro',
  sphalerite: 'n_mvt', fluorite: 'n_mvt', halite: 'n_evaporite', gypsum: 'n_evaporite',
  azurite: 'n_supergene', malachite: 'n_supergene', chalcopyrite: 'n_porphyry', pyrope: 'n_kimberlite', diamond: 'n_kimberlite'
};
