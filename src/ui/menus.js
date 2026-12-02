// Panel framework + Market, Factory, Lab, Bag, Goals, Travel, Settings, Help.
import { ITEMS } from '../data/items.js';
import { MACHINES, RECIPES, MACHINE_BY_ID, RECIPE_BY_ID } from '../data/recipes.js';
import { SKILLS, SKILL_BY_ID, BRANCHES } from '../data/skills.js';
import { QUESTS } from '../data/quests.js';
import { WORLDS, TRAVEL } from '../data/worlds.js';
import { have, canAfford, pay, addStorage, skillState, recomputeStats, cargoCount, exportSave, importSave, encyProgress } from '../game/state.js';
import { canCraft, maxCrafts, setJob, stopJob, machineSpeed, inputSatisfied } from '../game/factory.js';
import { iconURL, iconImg } from '../gfx/icons.js';
import { machineIconURL } from '../gfx/scenery.js';
import { robotPortrait } from '../gfx/robot.js';
import { formulaHTML, fmtNum, fmtTime, esc } from '../util.js';
import { sfx } from '../engine/audio.js';
import { P } from '../game/player.js';
import { renderEncyclopedia } from './encyclopedia.js';

export const SHOP = [
  { id: 'beacon', n: 1, price: 50 }, { id: 'dynamite', n: 1, price: 30 },
  { id: 'coal', n: 5, price: 12 }, { id: 'clay', n: 5, price: 10 }, { id: 'limestone', n: 5, price: 10 },
  { id: 'sand', n: 5, price: 10 }, { id: 'sulfur', n: 3, price: 30 }, { id: 'latex', n: 2, price: 12 }, { id: 'wood', n: 5, price: 10 }
];

const PS = { open: false, name: null, tab: null, arg: null, sel: null, timer: null, confirm: null };
let G = null;
function $(id) { return document.getElementById(id); }
function closestAttr(el, attr) { while (el && el !== document) { if (el.getAttribute && el.getAttribute(attr) != null) return el; el = el.parentNode; } return null; }

export function initMenus(game) {
  G = game;
  $('pClose').addEventListener('click', closePanel);
  $('panelBack').addEventListener('click', closePanel);
  $('pSecs').addEventListener('click', function (e) {
    const t = closestAttr(e.target, 'data-sec'); if (!t) return;
    sfx.click(); openPanel(t.getAttribute('data-sec'));
  });
  $('pTabs').addEventListener('click', function (e) {
    const t = closestAttr(e.target, 'data-tab'); if (!t) return;
    PS.tab = t.getAttribute('data-tab'); PS.sel = null; sfx.click(); renderPanel();
  });
  $('pBody').addEventListener('click', function (e) {
    const t = closestAttr(e.target, 'data-act'); if (!t) return;
    e.preventDefault();
    act(t.getAttribute('data-act'), t.getAttribute('data-a'), t.getAttribute('data-b'), t);
  });
}

export function isOpen() { return PS.open; }
export function currentPanel() { return PS.open ? PS.name : null; }

// Minecraft-style: one Inventory screen (E) whose top row holds every section.
export const SECTIONS = ['inv', 'factory', 'lab', 'market', 'book', 'quests', 'travel'];
const PANELS = {
  inv: { title: 'Bag', icon: 'wood', tabs: [['storage', 'Base Storage'], ['cargo', 'Robot Cargo']] },
  factory: { title: 'Factory', icon: 'brick', tabs: [['machines', 'Machines'], ['build', 'Build']] },
  lab: { title: 'Research', icon: 'circuit', tabs: [['tree', 'Skill Tree']] },
  market: { title: 'Market', icon: 'gold', tabs: [['sell', 'Sell'], ['buy', 'Buy & Repair']] },
  quests: { title: 'Goals', icon: 'n_mohs', tabs: [['list', 'Goals']] },
  travel: { title: 'Rocket', icon: 'hydrogen', tabs: [['go', 'Destinations']] },
  menu: { title: 'Menu', icon: 'beacon', tabs: [['main', 'Game'], ['help', 'How to play'], ['save', 'Save data'], ['about', 'About']] },
  book: { title: 'Encyclopedia', icon: 'n_mohs', tabs: null }
};
export function inInventory() { return PS.open && SECTIONS.indexOf(PS.name) >= 0; }
function rocketAvailable() { return G.world.id !== 'earth' || (G.st.machines.launchpad && G.st.machines.launchpad.built); }

export function openPanel(name, arg) {
  const def = PANELS[name]; if (!def) return;
  PS.open = true; PS.name = name; PS.arg = arg || null; PS.sel = null; PS.confirm = null;
  PS.tab = def.tabs ? def.tabs[0][0] : 'rock';
  if (name === 'factory' && arg) PS.tab = arg;
  if (name === 'book') {
    const entry = (arg && arg.entry && ITEMS[arg.entry]) ? arg.entry : null;
    PS.book = { entry: entry };
    PS.tab = (entry && ITEMS[entry].cat) || (arg && arg.cat) || 'ptable';
    PS.lastTab = PS.tab;
  }
  $('panel').classList.remove('hidden'); $('panelBack').classList.remove('hidden');
  const inv = SECTIONS.indexOf(name) >= 0;
  $('pIcon').innerHTML = iconImg(inv ? 'wood' : def.icon);
  $('pTitle').textContent = inv ? 'Inventory' : def.title;
  $('pBody').scrollTop = 0;
  renderPanel();
  clearInterval(PS.timer);
  PS.timer = setInterval(liveUpdate, 300);
  sfx.click();
  if (!PS.wasOpen) G.onPanel(true);
  PS.wasOpen = true;
}
export function closePanel() {
  if (!PS.open) return;
  PS.open = false; PS.wasOpen = false; clearInterval(PS.timer);
  $('panel').classList.add('hidden'); $('panelBack').classList.add('hidden');
  G.onPanel(false);
}

function renderTabs(def) {
  const secs = $('pSecs');
  if (SECTIONS.indexOf(PS.name) >= 0) {
    secs.classList.remove('hidden');
    secs.innerHTML = SECTIONS.filter(function (k) { return k !== 'travel' || rocketAvailable(); }).map(function (k) {
      const d = PANELS[k];
      return '<button class="sec' + (k === PS.name ? ' on' : '') + '" data-sec="' + k + '"><img src="' + iconURL(d.icon, 2) + '">' + d.title + '</button>';
    }).join('');
  } else { secs.innerHTML = ''; secs.classList.add('hidden'); }
  const tabs = $('pTabs');
  if (PS.name === 'book') { tabs.innerHTML = G.bookTabs(PS); tabs.classList.remove('hidden'); return; }
  if (!def.tabs || def.tabs.length < 2) { tabs.innerHTML = ''; tabs.classList.add('hidden'); return; }
  tabs.classList.remove('hidden');
  tabs.innerHTML = def.tabs.map(function (t) { return '<button class="tab' + (t[0] === PS.tab ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('');
}

export function renderPanel() {
  if (!PS.open) return;
  const def = PANELS[PS.name];
  const body = $('pBody');
  body.className = 'pbody';
  const scroll = body.scrollTop;
  renderTabs(def);
  let html = '';
  switch (PS.name) {
    case 'market': html = PS.tab === 'sell' ? marketSell() : marketBuy(); break;
    case 'factory': html = PS.tab === 'machines' ? factoryMachines() : factoryBuild(); break;
    case 'lab': html = labTree(); body.className = 'pbody pan'; break;
    case 'inv': html = invView(); break;
    case 'quests': html = questsView(); break;
    case 'travel': html = travelView(); break;
    case 'menu': html = menuView(); break;
    case 'book': html = renderEncyclopedia(G, PS); break;
  }
  body.innerHTML = html;
  if (PS.name === 'book' && G.afterBook) G.afterBook(PS);
  body.scrollTop = scroll;
}

// ───────── helpers ─────────
function chip(id, n, need) {
  const it = ITEMS[id];
  let label = it ? it.name.replace(/ \(.*\)/, '') : id;
  let cls = 'chip';
  if (need != null) cls += need ? ' have' : ' need';
  return '<span class="' + cls + '"><img class="ico" src="' + iconURL(id, 2) + '">' + (n != null ? n + '× ' : '') + esc(label) + '</span>';
}
function inChip(inp) {
  if (inp[0] === '#fuel') {
    const n = (have(G.st, 'coal') + have(G.st, 'charcoal'));
    return '<span class="chip ' + (n >= inp[1] ? 'have' : 'need') + '"><img class="ico" src="' + iconURL('coal', 2) + '">' + inp[1] + '× Fuel <span class="muted">&nbsp;(' + n + ')</span></span>';
  }
  const h = have(G.st, inp[0]) + (inp[2] ? have(G.st, inp[2]) : 0);
  const it = ITEMS[inp[0]];
  return '<span class="chip ' + (h >= inp[1] ? 'have' : 'need') + '"><img class="ico" src="' + iconURL(inp[0], 2) + '">' + inp[1] + '× ' + esc(it.name.replace(/ \(.*\)/, '')) + (inp[2] ? '*' : '') + ' <span class="muted">&nbsp;(' + h + ')</span></span>';
}
function costChips(cost, coins) {
  let h = cost.map(function (c) { return '<span class="chip ' + (have(G.st, c[0]) >= c[1] ? 'have' : 'need') + '"><img class="ico" src="' + iconURL(c[0], 2) + '">' + c[1] + '× ' + esc(ITEMS[c[0]].name.replace(/ \(.*\)/, '')) + ' <span class="muted">&nbsp;(' + have(G.st, c[0]) + ')</span></span>'; }).join('');
  if (coins) h += '<span class="chip ' + (G.st.coins >= coins ? 'have' : 'need') + '">&nbsp;' + fmtNum(coins) + ' ¢</span>';
  return h;
}
function sellPrice(id) { const v = ITEMS[id].value; return v > 0 ? Math.max(1, Math.round(v * G.st.stat.sellMult)) : 0; }
function bookLink(id, text) { return G.st.discovered[id] ? '<a href="#" data-act="book" data-a="' + id + '">' + text + '</a>' : text; }

// ───────── Market ─────────
function marketSell() {
  const st = G.st;
  const ids = Object.keys(st.storage).filter(function (id) { return sellPrice(id) > 0 && st.storage[id] > 0; });
  if (!ids.length) return '<p class="muted">Nothing to sell yet. Dig ores, fly back to base and your cargo is unloaded into storage automatically.</p>';
  const order = ['gem', 'ore', 'metal', 'chem', 'material', 'component', 'rock', 'crushed'];
  ids.sort(function (a, b) { return order.indexOf(ITEMS[a].cat) - order.indexOf(ITEMS[b].cat) || ITEMS[b].value - ITEMS[a].value; });
  const gemTotal = ids.filter(function (id) { return ITEMS[id].cat === 'gem'; }).reduce(function (s, id) { return s + sellPrice(id) * st.storage[id]; }, 0);
  let h = '<div class="card flex"><div class="grow">Prices ×' + st.stat.sellMult.toFixed(2) + '. Careful: you need many materials for machines and upgrades!</div>' +
    (gemTotal ? '<button class="btn gold" data-act="sellgems">Sell all treasure (' + fmtNum(gemTotal) + ' ¢)</button>' : '') + '</div>';
  ids.forEach(function (id) {
    const it = ITEMS[id], n = st.storage[id], p = sellPrice(id);
    h += '<div class="listrow"><img class="ico" src="' + iconURL(id) + '"><div class="name">' + bookLink(id, esc(it.name)) + '<div class="muted">' + p + ' ¢ each</div></div><div class="cnt">×' + n + '</div>' +
      '<button class="btn small" data-act="sell" data-a="' + id + '" data-b="1">Sell 1</button>' +
      '<button class="btn small gold" data-act="sell" data-a="' + id + '" data-b="all">All (' + fmtNum(p * n) + ')</button></div>';
  });
  return h;
}
function marketBuy() {
  const st = G.st, s = st.stat;
  const missing = Math.ceil(s.hullMax - P.hull), rc = Math.ceil(missing / 2);
  let h = '<div class="card flex"><img class="ico l mr" src="' + iconURL('steel') + '"><div class="grow"><h3>Repair hull</h3><div class="muted">' + Math.ceil(P.hull) + '/' + s.hullMax + ' HP — 1 ¢ per 2 HP</div></div>' +
    (missing > 0 ? '<button class="btn gold" data-act="repair" ' + (st.coins >= 1 ? '' : 'disabled') + '>Repair (' + Math.min(rc, st.coins) + ' ¢)</button>' : '<span class="ok">Fully repaired</span>') + '</div>';
  h += '<div class="muted" style="margin:6px 0">Tip: standing on the Repair Pad at base fixes your hull for free.</div>';
  SHOP.forEach(function (o, i) {
    const it = ITEMS[o.id];
    h += '<div class="listrow"><img class="ico" src="' + iconURL(o.id) + '"><div class="name">' + o.n + '× ' + esc(it.name) + '<div class="muted">' + esc(it.about).slice(0, 90) + (it.about.length > 90 ? '…' : '') + '</div></div>' +
      '<div class="cnt">own ' + have(st, o.id) + '</div><button class="btn small gold" data-act="buy" data-a="' + i + '" ' + (st.coins >= o.price ? '' : 'disabled') + '>' + o.price + ' ¢</button></div>';
  });
  return h;
}

// ───────── Factory ─────────
function builtMachines() { return MACHINES.filter(function (m) { return G.st.machines[m.id] && G.st.machines[m.id].built && !m.noRecipes; }); }
function jobStatus(mid) {
  const m = G.st.machines[mid];
  if (!m || !m.job) return { text: 'Idle', pct: 0, cls: 'muted' };
  const r = RECIPE_BY_ID[m.job.r];
  const name = r.out.map(function (o) { return ITEMS[o[0]].name.replace(/ \(.*\)/, ''); }).join(' + ');
  if (m.job.stalled && !m.job.active) {
    const miss = r.in.filter(function (i) { return !inputSatisfied(G.st, i); }).map(function (i) { return i[0] === '#fuel' ? 'Fuel' : ITEMS[i[0]].name.replace(/ \(.*\)/, ''); });
    return { text: 'Waiting for ' + miss.join(', ') + ' (' + m.job.left + ' queued)', pct: 0, cls: 'bad' };
  }
  return { text: name + ' — ' + m.job.left + ' left', pct: m.job.active ? Math.min(100, m.job.t / r.t * 100) : 0, cls: 'ok' };
}
function factoryMachines() {
  const list = builtMachines();
  if (!list.length) return '<div class="card"><h3>No machines yet</h3><p>Open the <b>Build</b> tab and build a <b>Furnace</b> from 8 Limestone + 6 Clay.</p><button class="btn" data-act="tab" data-a="build">Go to Build</button></div>';
  if (!PS.sel || !list.some(function (m) { return m.id === PS.sel; })) PS.sel = list[0].id;
  let h = '<div class="mstrip">';
  list.forEach(function (m) {
    const j = G.st.machines[m.id].job;
    h += '<button class="mbtn' + (m.id === PS.sel ? ' on' : '') + '" data-act="msel" data-a="' + m.id + '"><img src="' + machineIconURL(m.id) + '">' + m.name +
      (j ? '<span class="dot' + (j.stalled && !j.active ? ' stall' : '') + '"></span>' : '') + '</button>';
  });
  h += '</div>';
  const m = MACHINE_BY_ID[PS.sel], js = jobStatus(m.id), sp = machineSpeed(G.st, m.id);
  h += '<div class="card flex"><img class="ico l mr" src="' + machineIconURL(m.id) + '"><div class="grow"><h3>' + m.name + ' <span class="muted">(' + m.real + ')</span></h3><div class="muted">' + esc(m.desc) + '</div>' +
    '<div class="' + js.cls + '" data-status="' + m.id + '">' + esc(js.text) + '</div><div class="prog"><i data-prog="' + m.id + '" style="width:' + js.pct + '%"></i></div></div>' +
    (G.st.machines[m.id].job ? '<button class="btn red small" data-act="stop" data-a="' + m.id + '">Stop</button>' : '') + '</div>';
  if (sp > 1) h += '<div class="muted">Speed ×' + sp.toFixed(2) + '</div>';
  RECIPES.filter(function (r) { return r.m === m.id; }).forEach(function (r) {
    const can = canCraft(G.st, r), mx = maxCrafts(G.st, r);
    const cur = G.st.machines[m.id].job && G.st.machines[m.id].job.r === r.id;
    h += '<div class="recipe' + (cur ? ' cur' : '') + '"><div class="flex wrap">' + (r.in.length ? r.in.map(inChip).join('') : '<span class="muted">no inputs</span>') +
      '<span class="arrow">➜</span>' + r.out.map(function (o) { return chip(o[0], o[1]); }).join('') + '<span class="muted">&nbsp;' + fmtTime(r.t / sp) + '</span></div>' +
      '<div class="eq">' + formulaHTML(r.eq) + '</div><div class="muted" style="margin:3px 0">' + esc(r.note) + '</div>' +
      '<button class="btn small" data-act="craft" data-a="' + r.id + '" data-b="1" ' + (can ? '' : 'disabled') + '>×1</button>' +
      '<button class="btn small" data-act="craft" data-a="' + r.id + '" data-b="5" ' + (can ? '' : 'disabled') + '>×5</button>' +
      '<button class="btn small gold" data-act="craft" data-a="' + r.id + '" data-b="max" ' + (can ? '' : 'disabled') + '>Max (' + Math.min(mx, 99) + ')</button></div>';
  });
  h += '<div class="muted">* accepts crushed ore too (crushed ore is preferred — it\'s the doubled one).</div>';
  return h;
}
function factoryBuild() {
  let h = '<p class="muted">Machines are built from materials in base storage. Every recipe is a real chemical process (simplified quantities).</p>';
  MACHINES.forEach(function (m) {
    const built = G.st.machines[m.id] && G.st.machines[m.id].built;
    const ok = canAfford(G.st, m.cost, m.coins);
    h += '<div class="card flex"><img class="ico l mr" src="' + machineIconURL(m.id) + '"><div class="grow"><h3>' + m.name + ' <span class="muted">(' + m.real + ')</span></h3><div class="muted">' + esc(m.desc) + '</div>' +
      (built ? '<div class="ok">✓ Built</div>' : '<div class="flex wrap" style="margin-top:4px">' + costChips(m.cost, m.coins) + '</div>') + '</div>' +
      (built ? '' : '<button class="btn ' + (ok ? 'gold' : '') + '" data-act="build" data-a="' + m.id + '" ' + (ok ? '' : 'disabled') + '>Build</button>') + '</div>';
  });
  return h;
}

// ───────── Lab ─────────
const NX = 92, NY = 84, OX = 8, OY = 22;
function labTree() {
  const st = G.st;
  const rows = SKILLS.reduce(function (m, s) { return Math.max(m, s.row + 1); }, 5);
  const W = OX * 2 + BRANCHES.length * NX, H = OY + rows * NY + 10;
  let lines = '';
  SKILLS.forEach(function (s) {
    s.req.forEach(function (rid) {
      const r = SKILL_BY_ID[rid];
      const x1 = OX + r.col * NX + 40, y1 = OY + r.row * NY + 70, x2 = OX + s.col * NX + 40, y2 = OY + s.row * NY;
      lines += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (st.skills[rid] ? '#3fce68' : '#4a4280') + '" stroke-width="3"/>';
    });
  });
  let h = '<div class="tree" style="width:' + W + 'px;height:' + (H + (PS.sel ? 170 : 0)) + 'px"><svg width="' + W + '" height="' + H + '">' + lines + '</svg>';
  BRANCHES.forEach(function (b, i) { h += '<div class="bhead" style="left:' + (OX + i * NX) + 'px">' + b + '</div>'; });
  SKILLS.forEach(function (s) {
    const state = skillState(st, s.id);
    const ic = s.cost.length ? s.cost[0][0] : 'n_mohs';
    h += '<button class="snode ' + state + (PS.sel === s.id ? ' sel' : '') + '" style="left:' + (OX + s.col * NX) + 'px;top:' + (OY + s.row * NY) + 'px" data-act="ssel" data-a="' + s.id + '"><img src="' + iconURL(ic, 2) + '">' + esc(s.name) + '</button>';
  });
  h += '</div>';
  if (PS.sel) {
    const s = SKILL_BY_ID[PS.sel], state = skillState(st, s.id);
    let reqTxt = '';
    if (state === 'locked') {
      const miss = s.req.filter(function (r) { return !st.skills[r]; }).map(function (r) { return SKILL_BY_ID[r].name; });
      if (s.reqMachine && !(st.machines[s.reqMachine] && st.machines[s.reqMachine].built)) miss.push(MACHINE_BY_ID[s.reqMachine].name + ' (Factory)');
      reqTxt = '<div class="bad">Requires: ' + miss.join(', ') + '</div>';
    }
    h += '<div class="sdetail"><div class="flex"><div class="grow"><h3 style="margin:0;color:#ffd84a">' + esc(s.name) + '</h3><div>' + esc(s.desc) + '</div>' + reqTxt +
      (state === 'owned' ? '<div class="ok">✓ Researched</div>' : '<div class="flex wrap">' + costChips(s.cost, s.coins) + '</div>') + '</div>' +
      (state === 'owned' ? '' : '<button class="btn gold" data-act="research" data-a="' + s.id + '" ' + (state === 'buyable' ? '' : 'disabled') + '>Research</button>') +
      '<button class="btn grey small" data-act="ssel" data-a="">✕</button></div></div>';
  }
  return h;
}

// ───────── Inventory ─────────
function invView() {
  const st = G.st;
  const bag = PS.tab === 'cargo' ? st.cargo : st.storage;
  const ids = Object.keys(bag).filter(function (id) { return bag[id] > 0; });
  let h = PS.tab === 'cargo' ? '<p class="muted">Robot cargo: ' + cargoCount(st) + '/' + st.stat.cargoMax + '. It unloads automatically when you land at base.</p>' : '<p class="muted">Everything here can be used by machines, the Lab and the Market.</p>';
  if (!ids.length) return h + '<p>Empty.</p>';
  ids.sort(function (a, b) { return ITEMS[a].name < ITEMS[b].name ? -1 : 1; });
  h += '<div class="flex wrap">';
  ids.forEach(function (id) { h += '<a href="#" class="chip" style="padding:3px 7px 3px 2px;font-size:13px" data-act="book" data-a="' + (ITEMS[id].parent || id) + '"><img class="ico" src="' + iconURL(id, 2) + '">' + bag[id] + '× ' + esc(ITEMS[id].name) + '</a>'; });
  h += '</div>';
  return h;
}

// ───────── Quests ─────────
function questsView() {
  const st = G.st;
  let h = '<p class="muted">Goals walk you through every system in the game. Rewards are paid automatically.</p>';
  QUESTS.forEach(function (q, i) {
    if (i < st.questIdx) h += '<div class="listrow"><span class="ok mr">✓</span><div class="name">' + esc(q.title) + '</div><span class="muted">+' + q.reward + ' ¢</span></div>';
    else if (i === st.questIdx) h += '<div class="card"><h3>▶ ' + esc(q.title) + '</h3><div>' + esc(q.hint) + '</div><div class="gold">Reward: ' + q.reward + ' ¢</div></div>';
    else if (i <= st.questIdx + 2) h += '<div class="listrow muted"><span class="mr">•</span><div class="name">' + esc(q.title) + '</div></div>';
  });
  const p = encyProgress(st);
  h += '<p class="muted">Encyclopedia: ' + p.done + '/' + p.total + ' discovered.</p>';
  return h;
}

// ───────── Travel ─────────
function travelView() {
  const st = G.st, here = G.world.id;
  const atPad = P.near && P.near.kind === 'building' && (P.near.b.id === 'rocket' || P.near.b.id === 'lander');
  let h = '<p class="muted">Rockets burn liquid hydrogen with liquid oxygen: 2H₂ + O₂ → 2H₂O. The trip home is always free.</p>';
  if (!atPad) h += '<div class="card bad">Walk up to the ' + (here === 'earth' ? 'Rocket Pad' : 'Lander') + ' to launch.</div>';
  ['earth', 'moon', 'asteroid'].forEach(function (w) {
    const t = TRAVEL[w], def = WORLDS[w];
    const unlocked = !t.need || st.stat[t.need];
    const fuel = w === 'earth' ? [] : t.fuel;
    const ok = atPad && unlocked && canAfford(st, fuel, 0);
    h += '<div class="card flex"><div class="grow"><h3>' + def.name + (w === here ? ' <span class="muted">(you are here)</span>' : '') + '</h3>';
    if (!unlocked) h += '<div class="bad">Locked — research ' + (w === 'moon' ? 'Rocket Mk I' : 'Rocket Mk II') + ' in the Lab.</div>';
    else if (fuel.length) h += '<div class="flex wrap">' + costChips(fuel, 0) + '</div>';
    else h += '<div class="ok">Free</div>';
    h += '<div class="muted">' + (w === 'earth' ? 'Home base, factory and market.' : w === 'moon' ? 'Low gravity. Helium-3 in the regolith, ilmenite in the mare basalt.' : 'Very low gravity. Iron-nickel metal and native platinum.') + '</div></div>';
    if (w !== here) h += '<button class="btn ' + (ok ? 'gold' : '') + '" data-act="travel" data-a="' + w + '" ' + (ok ? '' : 'disabled') + '>Launch</button>';
    h += '</div>';
  });
  return h;
}

// ───────── Menu ─────────
function menuView() {
  const st = G.st, s = st.settings;
  if (PS.tab === 'help') return helpHTML();
  if (PS.tab === 'about') return aboutHTML();
  if (PS.tab === 'save') {
    return '<div class="card"><h3>Save</h3><p class="muted">The game saves automatically every few seconds in this browser.</p><button class="btn" data-act="savenow">Save now</button></div>' +
      '<div class="card"><h3>Export</h3><p class="muted">Copy this code to move your save to another device.</p><button class="btn blue" data-act="export">Show save code</button><textarea id="saveOut" readonly class="' + (PS.exported ? '' : 'hidden') + '">' + (PS.exported || '') + '</textarea></div>' +
      '<div class="card"><h3>Import</h3><textarea id="saveIn" placeholder="Paste a save code here"></textarea><button class="btn blue" data-act="import">Load save code</button></div>' +
      '<div class="card"><h3>New game</h3><p class="muted">Deletes this save.</p><button class="btn red" data-act="reset">' + (PS.confirm === 'reset' ? 'Tap again to confirm' : 'Start over') + '</button></div>';
  }
  return '<div class="card flex"><img src="' + robotPortrait(4, 'happy').toDataURL() + '" style="width:64px;height:64px;image-rendering:pixelated" class="mr"><div class="grow"><h3>Orebit</h3><div class="muted">Play time: ' + fmtTime(st.stats.playTime) + ' · Tiles dug: ' + st.stats.dug + ' · Deepest: ' + (st.stats.deepest * 5) + ' m</div></div><button class="btn gold" data-act="close">Resume</button></div>' +
    '<div class="card"><h3>Settings</h3>' +
    toggle('sound', 'Sound effects', s.sound) + toggle('lowfx', 'Low effects + 30 FPS (old phones)', s.lowfx) + toggle('bigPixels', 'Chunky pixels (faster rendering)', s.bigPixels) +
    '<div class="listrow"><div class="name">Look sensitivity: ' + (s.sens || 1).toFixed(1) + '×</div><button class="btn small" data-act="sens" data-a="-1">−</button><button class="btn small" data-act="sens" data-a="1">+</button></div>' +
    '<div class="listrow"><div class="name">Controls</div><button class="btn small blue" data-act="touchmode">' + (s.touch === 'on' ? 'Touch pad: ON' : s.touch === 'off' ? 'Touch pad: OFF' : 'Touch pad: AUTO') + '</button></div></div>';
}
function toggle(key, label, on) { return '<div class="listrow"><div class="name">' + label + '</div><button class="btn small ' + (on ? '' : 'grey') + '" data-act="toggle" data-a="' + key + '">' + (on ? 'ON' : 'OFF') + '</button></div>'; }
export function helpHTML() {
  return '<div class="card"><h3>Goal</h3><p>You are <b>Bit</b>, a little mining robot. Dig up real minerals, smelt and refine them with real chemistry, research upgrades, and eventually fly to the Moon and an asteroid. Follow the <b>Goals</b> to learn every system.</p></div>' +
    '<div class="card"><h3>Controls</h3><p><b>PC:</b> click the game to grab the mouse (Esc frees it and opens the menu) · <b>WASD</b> / arrows move · mouse looks · hold <b>left mouse</b> (or F) to drill · <b>Space</b> thrusters · <b>Shift</b> dive · <b>E</b> or right-click use · <b>B</b> encyclopedia · <b>I</b> bag · <b>J</b> goals · <b>Q</b> scan · <b>T</b> teleport beacon · <b>X</b> dynamite.</p>' +
    '<p><b>Phone:</b> left thumb anywhere on the left = move joystick · drag on the right = look · <b>DRILL</b> (hold) · <b>▲</b> thrusters · <b>▼</b> dive · <b>USE</b> near buildings and trees.</p></div>' +
    '<div class="card"><h3>Tips</h3><ul><li>Your drill works like the <b>Mohs hardness scale</b>: it only cuts materials with a Mohs number ≤ its own. Aim at a block to see its hardness.</li>' +
    '<li>No battery to worry about — what limits a trip is your <b>cargo space</b>, your <b>drill</b> and how deep you dare to go. Fly back up and land in the base to unload.</li>' +
    '<li>Ores come in <b>veins</b> of 1–3 minerals that really occur together (galena + sphalerite + fluorite, realgar + orpiment…). The pickup feed shows how rare each find is ("1/5,000").</li>' +
    '<li>You can walk up one-block steps, so dig staircases. Falling a long way hurts, magma hurts more.</li>' +
    '<li>Machines keep working while you dig (and a bit while you are away). The <b>Crusher</b> doubles ore — GregTech style.</li>' +
    '<li>Every new material unlocks an <b>encyclopedia</b> entry with its formula, structure, uses, trivia and rarity.</li></ul></div>';
}
function aboutHTML() {
  return '<div class="card"><h3>About</h3><p>Orebit is an educational mining game. Mineral and chemical data (formulas, Mohs hardness, density, crystal systems) were checked against Wikipedia, and uses/trivia are summaries of the linked articles (text: CC BY-SA). Game quantities are simplified for fun.</p>' +
    '<p>Pixel art is drawn in code. Font: Pixelify Sans (SIL Open Font License).</p>' +
    '<p>3D rendering: three.js (MIT). Inspired by Motherload, REx: Reincarnated, Doom, Forager, Terraria and the GregTech mod family.</p></div>';
}

// ───────── actions ─────────
function act(a, x, y, el) {
  const st = G.st;
  switch (a) {
    case 'close': closePanel(); return;
    case 'tab': PS.tab = x; break;
    case 'book': openPanel('book', { entry: x, cat: ITEMS[x].cat }); return;
    case 'sell': {
      const n = y === 'all' ? have(st, x) : Math.min(1, have(st, x));
      if (n > 0) { st.coins += sellPrice(x) * n; addStorage(st, x, -n); sfx.coin(); }
      break;
    }
    case 'sellgems': {
      Object.keys(st.storage).forEach(function (id) { if (ITEMS[id].cat === 'gem') { st.coins += sellPrice(id) * st.storage[id]; addStorage(st, id, -st.storage[id]); } });
      sfx.coin(); break;
    }
    case 'buy': {
      const o = SHOP[+x];
      if (st.coins >= o.price) { st.coins -= o.price; addStorage(st, o.id, o.n); G.discover(o.id); sfx.coin(); }
      break;
    }
    case 'repair': {
      const missing = Math.ceil(st.stat.hullMax - P.hull), cost = Math.min(Math.ceil(missing / 2), st.coins);
      st.coins -= cost; P.hull = Math.min(st.stat.hullMax, P.hull + cost * 2); sfx.build(); break;
    }
    case 'msel': PS.sel = x; break;
    case 'craft': {
      const r = RECIPE_BY_ID[x];
      const n = y === 'max' ? Math.max(1, Math.min(99, maxCrafts(st, r))) : +y;
      setJob(st, r.m, x, n); sfx.click(); G.onJobStarted(r); break;
    }
    case 'stop': stopJob(st, x); break;
    case 'build': {
      const m = MACHINE_BY_ID[x];
      if (pay(st, m.cost, m.coins)) {
        st.machines[x] = { built: true, job: null }; sfx.build();
        G.ui.toast('<b>Built:</b> ' + m.name, { icon: m.cost[0][0] });
        if (!m.noRecipes) { PS.tab = 'machines'; PS.sel = x; }
        G.afterChange();
      }
      break;
    }
    case 'ssel': PS.sel = x || null; break;
    case 'research': {
      const s = SKILL_BY_ID[x];
      if (skillState(st, x) === 'buyable' && pay(st, s.cost, s.coins)) {
        st.skills[x] = true; recomputeStats(st); sfx.upgrade();
        G.ui.toast('<b>Researched:</b> ' + s.name, { icon: s.cost.length ? s.cost[0][0] : 'n_mohs' });
        G.afterChange();
      }
      break;
    }
    case 'travel': G.travel(x); return;
    case 'toggle': st.settings[x] = !st.settings[x]; G.applySettings(); break;
    case 'sens': st.settings.sens = Math.max(0.3, Math.min(3, Math.round(((st.settings.sens || 1) + (+x) * 0.1) * 10) / 10)); G.applySettings(); break;
    case 'touchmode': st.settings.touch = st.settings.touch === 'auto' ? 'on' : st.settings.touch === 'on' ? 'off' : 'auto'; G.applySettings(); break;
    case 'savenow': G.save(); G.ui.toast('Saved!'); break;
    case 'export': PS.exported = exportSave(st); break;
    case 'import': {
      const v = ($('saveIn') || {}).value || '';
      try { const ns = importSave(v); G.loadState(ns); closePanel(); G.ui.toast('Save loaded!'); return; } catch (e) { G.ui.toast('<b>That save code didn\'t work.</b>'); }
      break;
    }
    case 'reset':
      if (PS.confirm === 'reset') { G.newGame(); closePanel(); return; }
      PS.confirm = 'reset'; break;
    default:
      if (G.bookAct && G.bookAct(a, x, y, PS)) break;
  }
  renderPanel();
  void el;
}

function liveUpdate() {
  if (!PS.open) return;
  if (PS.open && PS.name === 'factory' && PS.tab === 'machines') {
    for (const mid in G.st.machines) {
      const bar = document.querySelector('[data-prog="' + mid + '"]');
      const stx = document.querySelector('[data-status="' + mid + '"]');
      if (!bar) continue;
      const js = jobStatus(mid);
      bar.style.width = js.pct + '%';
      if (stx && stx.textContent !== js.text) { stx.textContent = js.text; stx.className = js.cls; }
    }
    if (G.factoryDirty) { G.factoryDirty = false; renderPanel(); }
  }
}
