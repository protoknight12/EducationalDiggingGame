// Data integrity + progression reachability. Run: node tests/check.mjs
import { ITEMS, ENCYCLOPEDIA_IDS } from '../src/data/items.js';
import { MACHINES, RECIPES, FUELS } from '../src/data/recipes.js';
import { SKILLS } from '../src/data/skills.js';
import { QUESTS } from '../src/data/quests.js';
import { WORLDS, HOSTS, ORES, T, TRAVEL } from '../src/data/worlds.js';
import { ELEMENTS } from '../src/data/elements.js';
import { parseFormula } from '../src/util.js';
import fs from 'fs';

let fails = 0;
function check(cond, msg) { if (!cond) { fails++; console.log('FAIL:', msg); } }

// ── references exist
RECIPES.forEach(r => {
  check(MACHINES.some(m => m.id === r.m), 'recipe ' + r.id + ' machine ' + r.m);
  r.in.forEach(i => { check(i[0] === '#fuel' || ITEMS[i[0]], 'recipe ' + r.id + ' input ' + i[0]); if (i[2]) check(ITEMS[i[2]], 'alt ' + i[2]); });
  r.out.forEach(o => check(ITEMS[o[0]], 'recipe ' + r.id + ' output ' + o[0]));
});
MACHINES.forEach(m => m.cost.forEach(c => check(ITEMS[c[0]], 'machine ' + m.id + ' cost ' + c[0])));
SKILLS.forEach(s => { s.cost.forEach(c => check(ITEMS[c[0]], 'skill ' + s.id + ' cost ' + c[0])); s.req.forEach(r => check(SKILLS.some(x => x.id === r), 'skill req ' + r)); });
ORES.forEach(o => { if (o) check(ITEMS[o.item], 'ore item ' + o.item); });
HOSTS.forEach(h => { if (h && h.item) check(ITEMS[h.item], 'host item ' + h.item); if (h && h.drop) check(ITEMS[h.drop], 'host drop ' + h.drop); });
for (const w in WORLDS) {
  WORLDS[w].veins.forEach(v => { check(v.min.length >= 1 && v.min.length <= 3, 'vein ' + v.id + ' has 1-3 minerals'); v.min.forEach(m => check(ORES.some(o => o && o.key === m[0]), 'vein ore ' + m[0])); if (v.note) check(ITEMS[v.note], 'vein note ' + v.note); });
  (WORLDS[w].scatter || []).forEach(s => check(ORES.some(o => o && o.key === s.o), 'scatter ore ' + s.o));
}

// ── encyclopedia fields + formulas parse to known elements
ENCYCLOPEDIA_IDS.forEach(id => {
  const it = ITEMS[id];
  ['name', 'cat', 'about', 'pal', 'icon'].forEach(k => check(it[k], id + ' missing ' + k));
  check(it.pal.length === 4, id + ' palette must have 4 colors');
  if (it.cat !== 'note' && it.cat !== 'component') { check(it.uses && it.uses.length, id + ' needs uses'); check(it.trivia && it.trivia.length, id + ' needs trivia'); }
  const f = it.calc || it.formula;
  if (f) { const c = parseFormula(f); for (const e in c) check(ELEMENTS[e], id + ' formula element ' + e); }
});

// ── icon templates are 16x16
const iconSrc = fs.readFileSync(new URL('../src/gfx/icons.js', import.meta.url), 'utf8');
const tplBlock = iconSrc.slice(iconSrc.indexOf('export const TPL'), iconSrc.indexOf('const FIXED'));
const tplRe = /(\w+): \[([\s\S]*?)\]/g; let m;
while ((m = tplRe.exec(tplBlock))) {
  const rows = m[2].match(/'([^']*)'/g).map(s => s.slice(1, -1));
  check(rows.length === 16, 'icon ' + m[1] + ' has ' + rows.length + ' rows');
  rows.forEach((r, i) => check(r.length === 16, 'icon ' + m[1] + ' row ' + i + ' length ' + r.length));
}
const robotSrc = fs.readFileSync(new URL('../src/gfx/robot.js', import.meta.url), 'utf8');
const body = robotSrc.slice(robotSrc.indexOf('const BODY'), robotSrc.indexOf('const TREAD2')).match(/'([^']*)'/g).map(s => s.slice(1, -1));
check(body.length === 16 && body.every(r => r.length === 16), 'robot body template 16x16');

// ── progression simulation
const EARTH_LAYERS = [ // [top row (approx max), host hardness] in descending order of depth
  { until: 6, hosts: [T.SOIL, T.CLAY, T.SAND] }, { until: 70, hosts: [T.LIME, T.SANDST] },
  { until: 150, hosts: [T.GRANITE] }, { until: 250, hosts: [T.BASALT, T.KIMB] }
];
function reachableDepth(world, power) {
  if (world !== 'earth') {
    const order = world === 'moon' ? [[18, T.REGO], [70, T.BASALT], [114, T.ANORTH]] : [[85, T.CHOND]];
    let d = 0;
    for (const [until, h] of order) { if (HOSTS[h].digMohs > power) break; d = until; }
    return d;
  }
  let d = 0;
  for (const L of EARTH_LAYERS) {
    const hardest = Math.max.apply(null, L.hosts.filter(h => h !== T.CLAY && h !== T.SAND).map(h => HOSTS[h].digMohs));
    if (hardest > power) break;
    d = L.until;
  }
  return d;
}
const have = new Set(['wood', 'latex']);
const built = new Set(); const skills = new Set();
let power = 4, flags = {};
['beacon', 'dynamite', 'coal', 'clay', 'limestone', 'sand', 'sulfur', 'latex', 'wood'].forEach(x => have.add(x)); // shop
const log = [];
let changed = true, round = 0;
while (changed && round++ < 60) {
  changed = false;
  const add = (id, why) => { if (!have.has(id)) { have.add(id); changed = true; log.push(round + ': ' + id + ' ← ' + why); } };
  for (const w of ['earth', 'moon', 'asteroid']) {
    if (w === 'moon' && !flags.moon) continue;
    if (w === 'asteroid' && !flags.asteroid) continue;
    const depth = reachableDepth(w, power);
    const specs = [];
    WORLDS[w].veins.forEach(v => v.min.forEach(m => specs.push({ o: m[0], y: v.y, hosts: v.hosts })));
    (WORLDS[w].scatter || []).forEach(s => specs.push(s));
    specs.forEach(s => {
      const o = ORES.find(x => x && x.key === s.o);
      if (s.y[0] <= depth && o.digMohs <= power && s.hosts.some(h => HOSTS[h].digMohs <= power || h === T.SAND || h === T.CLAY)) add(o.item, 'dig ' + w + ' (power ' + power + ')');
    });
    HOSTS.forEach(h => { if (h && h.drop && h.digMohs <= power) add(h.drop, 'host'); });
    if (w === 'earth' && power >= 10 && depth >= 200) add('diamond', 'kimberlite');
  }
  const ok = (id, n) => id === '#fuel' ? FUELS.some(f => have.has(f)) : have.has(id);
  MACHINES.forEach(mm => { if (!built.has(mm.id) && mm.cost.every(c => ok(c[0]))) { built.add(mm.id); changed = true; log.push(round + ': BUILD ' + mm.id); } });
  RECIPES.forEach(r => { if (built.has(r.m) && r.in.every(i => ok(i[0]) || (i[2] && ok(i[2])))) r.out.forEach(o => add(o[0], r.id)); });
  SKILLS.forEach(s => {
    if (skills.has(s.id)) return;
    if (!s.req.every(r => skills.has(r))) return;
    if (s.reqMachine && !built.has(s.reqMachine)) return;
    if (!s.cost.every(c => ok(c[0]))) return;
    skills.add(s.id); changed = true; log.push(round + ': SKILL ' + s.id);
    if (s.fx.set && s.fx.set.drillPower) power = Math.max(power, s.fx.set.drillPower);
    if (s.fx.flag) Object.assign(flags, s.fx.flag);
  });
  for (const w in TRAVEL) if (TRAVEL[w].fuel.length && !TRAVEL[w].fuel.every(f => ok(f[0]))) { /* fuel gate */ }
}
// host rocks with no drop are discovered by digging/touching them, not collected
const allItems = Object.keys(ITEMS).filter(id => ITEMS[id].cat !== 'note' && ITEMS[id].drop !== false);
HOSTS.forEach(h => { if (h && h.item && ITEMS[h.item].drop === false) check(h.digMohs <= power || h.digMohs >= 99, 'host ' + h.item + ' discoverable'); });
allItems.forEach(id => check(have.has(id), 'item never obtainable: ' + id));
MACHINES.forEach(mm => check(built.has(mm.id), 'machine never buildable: ' + mm.id));
SKILLS.forEach(s => check(skills.has(s.id), 'skill never researchable: ' + s.id));
check(flags.moon && flags.asteroid, 'space travel unlockable');

console.log('progression rounds:', round, '| items', have.size + '/' + Object.keys(ITEMS).length, '| machines', built.size + '/' + MACHINES.length, '| skills', skills.size + '/' + SKILLS.length, '| quests', QUESTS.length, '| encyclopedia entries', ENCYCLOPEDIA_IDS.length);
if (process.argv.includes('-v')) console.log(log.join('\n'));
console.log(fails ? fails + ' FAILURES' : 'ALL CHECKS PASSED');

// ── world generation: every vein mineral actually spawns, base pad is solid, saves round-trip
const { World } = await import('../src/game/voxel.js');
for (const id of ['earth', 'moon', 'asteroid']) {
  const w = new World(id, 4242, null);
  WORLDS[id].veins.forEach(v => v.min.forEach(m => check(w.rarity(m[0]), id + ': ' + m[0] + ' never generated')));
  (WORLDS[id].scatter || []).forEach(s => check(w.rarity(s.o), id + ': scatter ' + s.o + ' never generated'));
  const b = WORLDS[id].base;
  check(w.hostAt(b[0], 0, b[1]) === T.PAD, id + ': base pad present');
  w.dig(5, 3, 30); w.dig(6, 3, 30); w.dig(40, 50 % w.h, 20);
  const w2 = new World(id, 4242, w.packDug());
  check(w2.hostAt(5, 3, 30) === T.AIR && w2.hostAt(6, 3, 30) === T.AIR && w2.hostAt(7, 3, 30) === w.hostAt(7, 3, 30), id + ': dug round-trip');
}
// world border: the outer ring can't be dug and is never air below the surface (no see-through edges)
{
  const w = new World('earth', 4242, null);
  check(w.dig(0, 5, 40) === null && w.dig(w.w - 1, 5, 40) === null, 'border ring undiggable');
  let holes = 0;
  for (let y = 1; y < w.h; y++) for (let i = 0; i < w.w; i++) {
    [[i, 0], [i, w.d - 1], [0, i], [w.w - 1, i]].forEach(p => { if (p[0] < w.w && p[1] < w.d && w.hostAt(p[0], y, p[1]) === T.AIR) holes++; });
  }
  check(holes === 0, 'border ring has ' + holes + ' air cells');
  // v2 → v3 save migration: Earth grew 64→96, old tunnels shift by 16 blocks
  const { deserialize, newState } = await import('../src/game/state.js');
  const { remapDug } = await import('../src/game/voxel.js');
  const old = new Uint8Array(64 * 64 * 260); old[(3 * 64 + 30) * 64 + 5] = 1;
  const enc = []; let c = 0, r = 0; for (let k = 0; k < old.length; k++) { if (old[k] === c) r++; else { enc.push(r.toString(36)); c = old[k]; r = 1; } } enc.push(r.toString(36));
  const st0 = newState(); st0.v = 2; st0.dug = { earth: enc.join(',') }; st0.player = { world: 'earth', x: 10, y: 0, z: 11 };
  const st1 = deserialize(JSON.stringify(st0));
  const w3 = new World('earth', 4242, st1.dug.earth);
  check(st1.v === 3 && w3.hostAt(21, 3, 46) === T.AIR && st1.player.x === 26 && st1.player.z === 27, 'v2 save migrates to the bigger Earth');
  check(typeof remapDug === 'function', 'remapDug exported');
}
console.log(fails ? fails + ' FAILURES (after worldgen)' : 'WORLDGEN OK');
process.exit(fails ? 1 : 0);
