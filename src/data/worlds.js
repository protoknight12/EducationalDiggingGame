// Tile + world definitions.
// digMohs is the gameplay hardness your drill must meet (drill power >= digMohs).
// Where it differs from the mineral's real Mohs value there's a reason (e.g. placer cassiterite sits in loose sand).

export const T = { AIR: 0, SOIL: 1, CLAY: 2, SAND: 3, LIME: 4, SANDST: 5, GRANITE: 6, BASALT: 7, KIMB: 8, PERID: 9, MAGMA: 10, REGO: 11, ANORTH: 12, CHOND: 13, CORE: 14 };

// fg tiles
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
H(T.MAGMA, 'magma', 'magma', 99, 'magma', null, { liquid: true, light: 2.6 });
H(T.REGO, 'regolith', 'regolith', 1.5, 'regolith', null);
H(T.ANORTH, 'anorthite', 'anorthite', 6, 'anorthite', null);
H(T.CHOND, 'chondrite', 'chondrite', 5, 'chondrite', null);
H(T.CORE, 'core', null, 99, 'bedrock', null, { pal: ['#55606e', '#3e4652', '#2c323b', '#1c2026'] });

// ore overlay tiles
export const O = { NONE: 0 };
export const ORES = [null];
function OR(key, digMohs, style, extra) {
  const id = ORES.length;
  O[key.toUpperCase()] = id;
  ORES.push(Object.assign({ id: id, key: key, item: key, digMohs: digMohs, style: style, n: 1 }, extra || {}));
}
OR('coal', 2, 'nodule', { n: 1 });
OR('malachite', 3.5, 'blob');
OR('cassiterite', 2, 'grains'); // placer: in loose sand
OR('hematite', 5.5, 'band');
OR('galena', 2.5, 'cubes');
OR('halite', 2, 'cubes');
OR('sulfur', 2, 'crystal');
OR('quartz', 7, 'crystal');
OR('graphite', 1.5, 'flakes');
OR('bauxite', 2.5, 'blob');
OR('wolframite', 4, 'blob');
OR('spodumene', 6.5, 'crystal');
OR('emerald', 7.5, 'gem');
OR('ruby', 9, 'gem');
OR('diamond', 10, 'gem');
OR('gold', 2.5, 'vein');
OR('platinum', 4, 'vein');
OR('ammonite', 3, 'fossil');
OR('ilmenite', 5, 'blob');
OR('he3', 1.5, 'gas');
OR('kamacite', 4, 'blob');

const SED = [T.LIME, T.SANDST];
export const WORLDS = {
  earth: {
    id: 'earth', name: 'Earth', w: 64, h: 260, gravity: 1, sky: 'earth', metersPerTile: 5,
    spawnX: 8, baseRange: [7, 39],
    buildings: [
      { id: 'pad', name: 'Charging Pad', x: 10, w: 2, h: 1 },
      { id: 'market', name: 'Market', x: 14, w: 4, h: 3 },
      { id: 'factory', name: 'Factory', x: 20, w: 5, h: 4 },
      { id: 'lab', name: 'Research Lab', x: 27, w: 4, h: 3 },
      { id: 'rocket', name: 'Rocket Pad', x: 33, w: 4, h: 6 }
    ],
    trees: [
      { x: 2, kind: 'oak' }, { x: 5, kind: 'oak' }, { x: 41, kind: 'rubber' }, { x: 44, kind: 'rubber' },
      { x: 47, kind: 'rubber' }, { x: 52, kind: 'oak' }, { x: 56, kind: 'oak' }, { x: 60, kind: 'oak' }
    ],
    ores: [
      { o: 'coal', y: [2, 90], d: 16, s: [3, 6], hosts: [T.SOIL, T.CLAY, T.LIME, T.SANDST] },
      { o: 'malachite', y: [3, 50], d: 12, s: [2, 5], hosts: [T.SOIL, T.LIME, T.SANDST] },
      { o: 'cassiterite', y: [1, 34], d: 22, s: [2, 4], hosts: [T.SAND] },
      { o: 'bauxite', y: [5, 36], d: 7, s: [3, 5], hosts: [T.SOIL, T.CLAY, T.LIME, T.SANDST] },
      { o: 'halite', y: [18, 68], d: 6, s: [5, 9], hosts: SED, lens: true },
      { o: 'hematite', y: [12, 72], d: 9, s: [5, 8], hosts: SED, lens: true },
      { o: 'galena', y: [15, 125], d: 7, s: [2, 4], hosts: [T.LIME, T.SANDST, T.GRANITE] },
      { o: 'sulfur', y: [25, 95], d: 5, s: [2, 4], hosts: SED },
      { o: 'sulfur', y: [165, 248], d: 6, s: [2, 4], hosts: [T.BASALT, T.KIMB] },
      { o: 'ammonite', y: [10, 70], d: 4, s: [1, 1], hosts: [T.LIME] },
      { o: 'graphite', y: [40, 145], d: 7, s: [2, 4], hosts: [T.LIME, T.SANDST, T.GRANITE] },
      { o: 'quartz', y: [72, 215], d: 9, s: [2, 4], hosts: [T.GRANITE, T.BASALT] },
      { o: 'wolframite', y: [75, 150], d: 7, s: [2, 3], hosts: [T.GRANITE] },
      { o: 'spodumene', y: [80, 150], d: 7, s: [2, 4], hosts: [T.GRANITE] },
      { o: 'gold', y: [60, 225], d: 7, s: [1, 3], hosts: [T.GRANITE, T.BASALT, T.SANDST] },
      { o: 'emerald', y: [90, 155], d: 4, s: [1, 2], hosts: [T.GRANITE] },
      { o: 'ruby', y: [140, 220], d: 4, s: [1, 2], hosts: [T.GRANITE, T.BASALT] },
      { o: 'ilmenite', y: [150, 235], d: 4, s: [2, 3], hosts: [T.BASALT] }
    ]
  },
  moon: {
    id: 'moon', name: 'The Moon', w: 48, h: 120, gravity: 0.32, sky: 'space', metersPerTile: 5,
    spawnX: 18, baseRange: [16, 28],
    buildings: [{ id: 'lander', name: 'Lander', x: 20, w: 4, h: 4 }, { id: 'pad', name: 'Solar Charger', x: 25, w: 2, h: 1 }],
    trees: [],
    ores: [
      { o: 'he3', y: [0, 20], d: 60, s: [2, 4], hosts: [T.REGO] },
      { o: 'ilmenite', y: [12, 72], d: 40, s: [2, 5], hosts: [T.BASALT, T.REGO] },
      { o: 'kamacite', y: [1, 30], d: 6, s: [1, 2], hosts: [T.REGO, T.BASALT] }
    ]
  },
  asteroid: {
    id: 'asteroid', name: 'Asteroid 16 Psyche-ish', w: 40, h: 90, gravity: 0.13, sky: 'space', metersPerTile: 5,
    spawnX: 15, baseRange: [13, 25],
    buildings: [{ id: 'lander', name: 'Lander', x: 17, w: 4, h: 4 }, { id: 'pad', name: 'Solar Charger', x: 22, w: 2, h: 1 }],
    trees: [],
    ores: [
      { o: 'kamacite', y: [0, 86], d: 40, s: [3, 6], hosts: [T.CHOND] },
      { o: 'platinum', y: [8, 86], d: 18, s: [1, 3], hosts: [T.CHOND] },
      { o: 'graphite', y: [4, 86], d: 10, s: [2, 3], hosts: [T.CHOND] }
    ]
  }
};

export const TRAVEL = {
  earth: { fuel: [], need: null },
  moon: { fuel: [['hydrogen', 4], ['oxygen', 2]], need: 'moon' },
  asteroid: { fuel: [['hydrogen', 8], ['oxygen', 4]], need: 'asteroid' }
};
