// Game state, inventory helpers, derived stats and save/load.
import { ITEMS, ENCYCLOPEDIA_IDS } from '../data/items.js';
import { SKILLS, SKILL_BY_ID } from '../data/skills.js';
import { MACHINES } from '../data/recipes.js';
import { QUESTS } from '../data/quests.js';

export const SAVE_KEY = 'orebit_save_v2';
const OLD_KEY = 'orebit_save_v1';

export function newState() {
  return {
    v: 2,
    seed: (Math.random() * 1e9) | 0,
    coins: 40,
    world: 'earth',
    cargo: {},
    storage: {},
    skills: {},
    machines: {},
    discovered: { n_mohs: true },
    made: {},
    stats: { unloads: 0, dug: 0, dug_diamond: 0, deepest: 0, playTime: 0 },
    questIdx: 0,
    visited: { earth: true },
    dug: {},      // worldId -> run-length encoded dug bitmap (voxel.js packDug)
    trees: {},    // worldId -> [{stock, t}]
    player: null, // {world, x, y, z, yaw, pitch, hull}
    settings: { sound: true, lowfx: false, bigPixels: false, touch: 'auto', sens: 1, invertY: false },
    savedAt: Date.now(),
    stat: null
  };
}

export const S = { state: null };

export function cargoCount(st) {
  let n = 0;
  for (const k in st.cargo) n += st.cargo[k];
  return n;
}
export function have(st, id) { return st.storage[id] || 0; }
export function total(st, id) { return (st.storage[id] || 0) + (st.cargo[id] || 0); }
export function addStorage(st, id, n) { st.storage[id] = (st.storage[id] || 0) + n; if (st.storage[id] <= 0) delete st.storage[id]; }
export function addMade(st, id, n) { st.made[id] = (st.made[id] || 0) + n; }

export function canAfford(st, cost, coins) {
  if ((coins || 0) > st.coins) return false;
  for (let i = 0; i < cost.length; i++) if (have(st, cost[i][0]) < cost[i][1]) return false;
  return true;
}
export function pay(st, cost, coins) {
  if (!canAfford(st, cost, coins)) return false;
  st.coins -= coins || 0;
  cost.forEach(function (c) { addStorage(st, c[0], -c[1]); });
  return true;
}

export function recomputeStats(st) {
  const s = {
    drillPower: 4, drillSpeed: 1, hullMax: 100, cargoMax: 16, moveSpeed: 1, thrust: 1,
    light: 9, sellMult: 1, machineSpeed: 1, chemSpeed: 1, fallDmg: 1, heatDmg: 1,
    veinMine: 0, areaChance: 0, blastChance: 0,
    geo: false, scanner: false, moon: false, asteroid: false
  };
  SKILLS.forEach(function (sk) {
    if (!st.skills[sk.id]) return;
    const fx = sk.fx;
    if (fx.set) for (const k in fx.set) s[k] = Math.max(s[k], fx.set[k]);
    if (fx.mul) for (const k in fx.mul) s[k] *= fx.mul[k];
    if (fx.add) for (const k in fx.add) s[k] += fx.add[k];
    if (fx.flag) for (const k in fx.flag) s[k] = fx.flag[k];
  });
  st.stat = s;
  return s;
}

export function skillState(st, id) {
  const sk = SKILL_BY_ID[id];
  if (st.skills[id]) return 'owned';
  const reqOk = sk.req.every(function (r) { return st.skills[r]; }) && (!sk.reqMachine || (st.machines[sk.reqMachine] && st.machines[sk.reqMachine].built));
  if (!reqOk) return 'locked';
  return canAfford(st, sk.cost, sk.coins) ? 'buyable' : 'available';
}

export function questHelpers(st) {
  return {
    total: function (id) { return total(st, id); },
    made: function (id) { return st.made[id] || 0; },
    built: function (m) { return !!(st.machines[m] && st.machines[m].built); },
    skill: function (id) { return !!st.skills[id]; },
    visited: function (w) { return !!st.visited[w]; },
    stat: function (k) { return st.stats[k] || 0; },
    encyDone: function () { return encyProgress(st).done >= encyProgress(st).total; }
  };
}
export function currentQuest(st) { return QUESTS[st.questIdx] || null; }

export function encyProgress(st) {
  let done = 0;
  ENCYCLOPEDIA_IDS.forEach(function (id) { if (st.discovered[id]) done++; });
  return { done: done, total: ENCYCLOPEDIA_IDS.length };
}

export function serialize(st) {
  const copy = {};
  for (const k in st) if (k !== 'stat') copy[k] = st[k];
  copy.savedAt = Date.now();
  return JSON.stringify(copy);
}

export function deserialize(json) {
  const data = JSON.parse(json);
  if (!data || (data.v !== 1 && data.v !== 2)) throw new Error('bad save');
  const st = newState();
  for (const k in data) st[k] = data[k];
  if (data.v === 1) {
    // 2D save → 3D: keep progress (coins, storage, machines, skills, encyclopedia, goals), start the worlds fresh
    st.v = 2; st.dug = {}; st.player = null;
    for (const id in st.cargo) st.storage[id] = (st.storage[id] || 0) + st.cargo[id];
    st.cargo = {};
    st.migrated = true;
  }
  st.settings = Object.assign(newState().settings, data.settings || {});
  st.stats = Object.assign(newState().stats, data.stats || {});
  MACHINES.forEach(function (m) { if (st.machines[m.id] && !st.machines[m.id].job) st.machines[m.id].job = null; });
  // drop unknown items from old saves
  ['cargo', 'storage'].forEach(function (bag) { for (const id in st[bag]) if (!ITEMS[id]) delete st[bag][id]; });
  return st;
}

export function saveLocal(st) {
  try { localStorage.setItem(SAVE_KEY, serialize(st)); return true; } catch (e) { return false; }
}
export function loadLocal() {
  try {
    const j = localStorage.getItem(SAVE_KEY) || localStorage.getItem(OLD_KEY);
    return j ? deserialize(j) : null;
  } catch (e) { return null; }
}
export function clearLocal() { try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(OLD_KEY); } catch (e) { /* ignore */ } }

export function exportSave(st) {
  try { return btoa(unescape(encodeURIComponent(serialize(st)))); } catch (e) { return ''; }
}
export function importSave(str) {
  return deserialize(decodeURIComponent(escape(atob(str.trim()))));
}
