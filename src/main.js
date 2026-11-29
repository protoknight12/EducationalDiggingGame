// Orebit — entry point. Wires state, world, player, factory, rendering and UI together.
import { ITEMS } from './data/items.js';
import { MACHINE_BY_ID } from './data/recipes.js';
import { TRAVEL, WORLDS } from './data/worlds.js';
import { QUESTS } from './data/quests.js';
import { newState, recomputeStats, saveLocal, loadLocal, clearLocal, addStorage, questHelpers, currentQuest, canAfford, pay } from './game/state.js';
import { World } from './game/world.js';
import { P, updatePlayer, spawnPlayer, restorePlayer, snapshotPlayer, give } from './game/player.js';
import { tickFactory } from './game/factory.js';
import { fx, updateFx, setLowFx, burst } from './game/fx.js';
import { initRender, resizeRender, render, snapCamera, renderState } from './game/render.js';
import { buildTiles } from './gfx/tiles.js';
import { robotPortrait } from './gfx/robot.js';
import { input, initInput, initTouch, releaseAll, consume, clearPressed } from './engine/input.js';
import { initAudio, resumeAudio, setSound, sfx, thrust } from './engine/audio.js';
import { initHud, updateHud, toast, hint, resetHudCache } from './ui/hud.js';
import { initMenus, openPanel, closePanel, isOpen, renderPanel, helpHTML, currentPanel } from './ui/menus.js';
import { bookTabs, afterBook, bookAct } from './ui/encyclopedia.js';

const G = {
  st: null, world: null, touch: false, paused: true, started: false, factoryDirty: false,
  ui: { hint: hint, toast: toast, open: function (n, a) { openPanel(n, a); }, close: function () { closePanel(); } }
};
window.__orebit = G; // handy for debugging in the console
G.P = P;

let cv, lastT = 0, acc = 0, hudT = 0, saveT = 0, questT = 0, perf = { sum: 0, n: 0, t: 0 }, prevJobs = {};
let travelAnim = null;

// ───────── game API used by other modules ─────────
G.discover = function (id) {
  const it = ITEMS[id];
  if (!it || it.noDiscover || it.cat === 'crushed' || G.st.discovered[id]) return;
  G.st.discovered[id] = true;
  const bonus = it.cat === 'note' ? 10 : Math.min(60, 3 + Math.floor(it.value / 4));
  G.st.coins += bonus;
  P.happyT = 2;
  sfx.discover();
  toast('<b>New discovery!</b> ' + it.name + ' <span class="gold">+' + bonus + ' ¢</span><br><span class="muted">Tap to read the encyclopedia entry</span>',
    { icon: id, cls: 'disc', dur: 5000, onClick: function () { openPanel('book', { entry: id, cat: it.cat }); } });
};

G.unload = function () {
  const st = G.st;
  let n = 0;
  for (const k in st.cargo) { addStorage(st, k, st.cargo[k]); n += st.cargo[k]; }
  st.cargo = {};
  if (n > 0) {
    st.stats.unloads++;
    sfx.coin();
    toast('Unloaded <b>' + n + '</b> items into base storage.', { icon: 'wood', dur: 2200 });
    G.factoryDirty = true;
    checkQuests();
  }
};

G.trees = function () {
  const id = G.world.id, def = G.world.def;
  if (!G.st.trees[id] || G.st.trees[id].length !== def.trees.length) G.st.trees[id] = def.trees.map(function () { return { stock: 3, t: 0 }; });
  return G.st.trees[id];
};

G.interact = function (near) {
  if (near.kind === 'tree') {
    const s = near.state;
    if (!s || s.stock <= 0) { hint('This tree is regrowing. Come back in a bit.'); return; }
    s.stock--;
    const x = near.t.x * 16 + 8, y = -20;
    if (near.t.kind === 'oak') { give(G, 'wood', 2, x, y); burst(x, y, ['#8e5e2c', '#5cc44a', '#c08848'], 10, 60); }
    else { give(G, 'latex', 1, x, y); burst(x, y, ['#f8f4ea', '#ffffff', '#36a050'], 8, 40); }
    return;
  }
  const b = near.b;
  switch (b.id) {
    case 'market': openPanel('market'); break;
    case 'factory': openPanel('factory'); break;
    case 'lab': openPanel('lab'); break;
    case 'rocket':
      if (G.st.machines.launchpad && G.st.machines.launchpad.built) openPanel('travel');
      else hint('Build the Launch Pad in the Factory first, then research a rocket in the Lab.');
      break;
    case 'lander': openPanel('travel'); break;
    case 'pad': hint('Stand here to recharge your battery.'); break;
  }
};

G.uiButton = function (name) {
  resumeAudio();
  if (name === 'beacon' || name === 'dynamite') { input.pressed[name] = true; return; }
  if (isOpen() && currentPanel() === name) { closePanel(); return; }
  openPanel(name);
};

G.onPanel = function (open) {
  G.paused = open;
  releaseAll(); clearPressed(); thrust(false);
  if (!open) { resetHudCache(); checkQuests(); }
};
G.afterChange = function () { recomputeStats(G.st); resetHudCache(); checkQuests(); G.factoryDirty = false; };
G.onJobStarted = function () { };
G.bookTabs = function (PS) { return bookTabs(G, PS); };
G.afterBook = function (PS) { afterBook(G, PS); };
G.bookAct = function (a, x, y, PS) { return bookAct(G, a, x, y, PS); };

G.travel = function (dest) {
  const st = G.st, t = TRAVEL[dest];
  if (dest === G.world.id || travelAnim) return;
  if (dest !== 'earth') {
    if (!st.stat[t.need]) { toast('That destination is locked.'); return; }
    if (!pay(st, t.fuel, 0)) { toast('Not enough rocket fuel (hydrogen + oxygen).'); return; }
  }
  closePanel();
  sfx.launch();
  travelAnim = { t: 0, dest: dest, switched: false };
};

function switchWorld(dest) {
  const st = G.st;
  st.dug[G.world.id] = G.world.packDug();
  st.world = dest;
  st.visited[dest] = true;
  G.world = new World(dest, st.seed, st.dug[dest]);
  spawnPlayer(G, true);
  P.energy = st.stat.energyMax;
  snapCamera(G);
  resetHudCache();
  if (dest !== 'earth') G.discover(dest === 'moon' ? 'regolith' : 'chondrite');
  checkQuests();
  G.save();
}

G.save = function () {
  if (!G.st || !G.started) return;
  snapshotPlayer(G);
  G.st.dug[G.world.id] = G.world.packDug();
  saveLocal(G.st);
};

G.loadState = function (st) {
  G.st = st;
  recomputeStats(st);
  if (!WORLDS[st.world]) st.world = 'earth';
  G.world = new World(st.world, st.seed, st.dug[st.world]);
  restorePlayer(G);
  snapCamera(G);
  applySettings();
  resetHudCache();
  prevJobs = {};
};

G.newGame = function () {
  clearLocal();
  G.loadState(newState());
  G.started = true;
  G.save();
  hint('Hold ▼ (or S) to drill down. Collect clay and limestone!');
};

function applySettings() {
  const s = G.st.settings;
  setSound(s.sound);
  setLowFx(s.lowfx);
  const autoTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || input.usingTouch;
  G.touch = s.touch === 'on' || (s.touch === 'auto' && autoTouch);
  document.body.classList.toggle('pc', !G.touch);
  document.getElementById('touch').classList.toggle('hidden', !G.touch || !G.started);
  resize();
  resetHudCache();
}
G.applySettings = applySettings;

function checkQuests() {
  const st = G.st;
  const h = questHelpers(st);
  let guard = 0;
  while (guard++ < 30) {
    const q = currentQuest(st);
    if (!q || !q.check(h)) break;
    st.coins += q.reward;
    st.questIdx++;
    sfx.upgrade();
    toast('<b>Goal complete:</b> ' + q.title + ' <span class="gold">+' + q.reward + ' ¢</span>' + (QUESTS[st.questIdx] ? '<br><span class="muted">Next: ' + QUESTS[st.questIdx].title + '</span>' : ''), { icon: 'n_mohs', dur: 5000 });
  }
}

function onFactoryOutput(id) {
  G.factoryDirty = true;
  if (!ITEMS[id].noDiscover) G.discover(id);
}

function factoryNotifications() {
  const st = G.st;
  for (const mid in st.machines) {
    const j = st.machines[mid].job;
    const had = prevJobs[mid];
    if (had && !j) toast('<b>' + MACHINE_BY_ID[mid].name + '</b> finished its job.', { dur: 2500 });
    prevJobs[mid] = j ? j.r : null;
  }
}

function offlineProgress() {
  const st = G.st;
  const away = Math.min(7200, Math.max(0, (Date.now() - (st.savedAt || Date.now())) / 1000));
  if (away < 5) return;
  const before = JSON.stringify(st.storage);
  tickFactory(st, away, function () { });
  (st.trees.earth || []).forEach(function (t) { t.stock = 3; t.t = 0; });
  if (JSON.stringify(st.storage) !== before) toast('Your machines kept working while you were away (' + Math.round(away / 60) + ' min).', { dur: 4500 });
}

// ───────── loop ─────────
function update(dt) {
  const st = G.st;
  if (G.started) st.stats.playTime += dt;
  tickFactory(st, dt, onFactoryOutput);
  // trees regrow
  const trees = G.trees();
  trees.forEach(function (t) { if (t.stock < 3) { t.t += dt; if (t.t >= 25) { t.t = 0; t.stock++; } } });

  if (travelAnim) {
    travelAnim.t += dt;
    if (travelAnim.t < 1) renderState.fade = travelAnim.t;
    else if (!travelAnim.switched) { travelAnim.switched = true; switchWorld(travelAnim.dest); toast('Welcome to <b>' + G.world.def.name + '</b>!', { dur: 3000 }); }
    else if (travelAnim.t < 2.2) renderState.fade = 2.2 - travelAnim.t - 0.2;
    else { renderState.fade = 0; travelAnim = null; }
    updateFx(dt);
    return;
  }

  if (G.started && !G.paused) {
    if (consume('menu')) openPanel('menu');
    else if (consume('book')) openPanel('book');
    else if (consume('inventory')) openPanel('inv');
    else if (consume('quests')) openPanel('quests');
    const steps = Math.max(1, Math.ceil(dt / (1 / 60)));
    for (let i = 0; i < steps; i++) updatePlayer(G, dt / steps);
  } else if (G.started && G.paused) {
    if (consume('menu')) closePanel();
  }
  updateFx(dt);

  questT -= dt;
  if (questT <= 0) { questT = 0.5; if (G.started) checkQuests(); factoryNotifications(); }
  saveT -= dt;
  if (saveT <= 0) { saveT = 12; G.save(); }
}

function frame(t) {
  requestAnimationFrame(frame);
  const now = t / 1000;
  let dt = lastT ? now - lastT : 1 / 60;
  lastT = now;
  if (dt > 0.1) dt = 0.1;
  // input + physics always run every frame (keeps controls snappy);
  // low-effects mode only halves how often we draw
  update(dt);
  if (G.st.settings.lowfx) {
    acc += dt;
    if (acc < 1 / 31) return;
    render(G, Math.min(0.1, acc)); acc = 0;
  } else render(G, dt);
  hudT -= dt;
  if (hudT <= 0 && G.started) { hudT = 0.1; updateHud(G); }
  // auto low-effects on slow devices
  if (G.started && !G.st.settings.lowfx) {
    perf.sum += dt; perf.n++; perf.t += dt;
    if (perf.t > 4) {
      if (perf.sum / perf.n > 0.034) {
        G.st.settings.lowfx = true; applySettings();
        toast('Switched to <b>low effects</b> mode for smoother play. (Menu → Settings)', { dur: 5000 });
      }
      perf.sum = perf.n = perf.t = 0;
    }
  }
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  let scale = Math.max(2, Math.round(Math.min(w, h) / 210));
  if (G.st && G.st.settings.bigPixels) scale += 1;
  scale = Math.min(scale, 7);
  const iw = Math.ceil(w / scale), ih = Math.ceil(h / scale);
  resizeRender(iw, ih);
  cv.style.width = (iw * scale) + 'px';
  cv.style.height = (ih * scale) + 'px';
}

// ───────── title screen ─────────
function showTitle(hasSave) {
  const t = document.getElementById('title');
  const img = robotPortrait(6, 'happy').toDataURL();
  t.innerHTML = '<div class="tcard"><img src="' + img + '" width="96" height="96" alt="Bit the robot"><h1>OREBIT</h1>' +
    '<div class="sub">Dig real minerals · Smelt with real chemistry · Mine the Moon</div>' +
    (hasSave ? '<button class="btn gold" id="tContinue">Continue</button>' : '') +
    '<button class="btn ' + (hasSave ? '' : 'gold') + '" id="tNew">' + (hasSave ? 'New game' : 'Start digging!') + '</button>' +
    '<button class="btn blue" id="tHelp">How to play</button>' +
    '<div class="keys">PC: arrows / WASD to move &amp; drill, ↑ or Space to fly, E to use buildings, B encyclopedia.<br>Phone: on-screen pad. Your progress saves in this browser.</div></div>';
  t.classList.remove('hidden');
  let confirmNew = false;
  function start(fresh) {
    initAudio(); resumeAudio();
    if (fresh) G.newGame(); else { G.started = true; offlineProgress(); }
    G.paused = false;
    t.classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    applySettings();
    checkQuests();
    if (!fresh) hint('Welcome back! Current goal: ' + (currentQuest(G.st) ? currentQuest(G.st).title : 'explore!'));
  }
  if (hasSave) document.getElementById('tContinue').onclick = function () { start(false); };
  document.getElementById('tNew').onclick = function () {
    if (hasSave && !confirmNew) { confirmNew = true; this.textContent = 'Tap again: erase save'; this.className = 'btn red'; return; }
    start(true);
  };
  document.getElementById('tHelp').onclick = function () {
    const box = document.createElement('div');
    box.className = 'card'; box.style.maxWidth = '560px'; box.style.maxHeight = '45vh'; box.style.overflowY = 'auto'; box.style.textAlign = 'left'; box.style.touchAction = 'pan-y';
    box.innerHTML = helpHTML();
    this.parentNode.replaceChild(box, this);
  };
}

// ───────── boot ─────────
function boot() {
  cv = document.getElementById('cv');
  buildTiles();
  initRender(cv);
  const saved = loadLocal();
  G.loadState(saved || newState());
  initInput(function () { resumeAudio(); });
  initTouch(document.getElementById('touch'), function () { applySettings(); });
  initHud(G);
  initMenus(G);
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', function () { setTimeout(resize, 200); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { G.save(); thrust(false); releaseAll(); } });
  window.addEventListener('pagehide', function () { G.save(); });
  document.addEventListener('touchstart', function () { resumeAudio(); }, { passive: true });
  document.getElementById('loading').classList.add('hidden');
  resize();
  showTitle(!!saved);
  requestAnimationFrame(frame);
}

function waitFonts() {
  let done = false;
  function go() { if (done) return; done = true; boot(); }
  try { if (document.fonts && document.fonts.load) document.fonts.load('16px "Pixelify Sans"').then(go, go); else go(); } catch (e) { go(); }
  setTimeout(go, 1500);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', waitFonts); else waitFonts();

void canAfford; void renderPanel; void fx;
