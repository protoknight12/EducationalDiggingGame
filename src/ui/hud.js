// HUD: DOM stat boxes (updated only when values change), pickup feed, toasts, hints, and the
// low-res overlay canvas with the crosshair + Doom-style drill viewmodel. See kb/ui.md.
import { P } from '../game/player.js';
import { cargoCount, currentQuest } from '../game/state.js';
import { HOSTS, ORES } from '../data/worlds.js';
import { ITEMS } from '../data/items.js';
import { iconURL } from '../gfx/icons.js';
import { DRILL_COLORS, drillTier } from '../gfx/robot.js';
import { mix } from '../gfx/pixel.js';
import { canvas } from '../gfx/pixel.js';
import { fmtNum, esc } from '../util.js';

const E = {};
const last = {};
let hintTimer = null, lastHint = '', lastHintT = 0;
const fxs = { shake: 0, flash: 0, flashCol: '#ff3020', fade: 0 };
export const hudFx = fxs;

function $(id) { return document.getElementById(id); }
function set(key, el, prop, val) {
  if (last[key] === val) return;
  last[key] = val;
  if (prop === 'w') el.style.width = val;
  else if (prop === 'html') el.innerHTML = val;
  else el.textContent = val;
}

export function initHud(G) {
  ['hHu', 'hHuT', 'hCargo', 'hCoins', 'hDepth', 'hQuest', 'bBeacon', 'bDyn', 'tScan', 'hTarget', 'hPrompt', 'feed', 'ov', 'tUse'].forEach(function (k) { E[k] = $(k); });
  document.querySelector('.topbtns').addEventListener('click', function (e) {
    let t = e.target;
    while (t && t.getAttribute && !t.getAttribute('data-ui')) t = t.parentNode;
    if (!t || !t.getAttribute) return;
    G.uiButton(t.getAttribute('data-ui'));
  });
  E.hQuest.addEventListener('click', function () { G.ui.open('quests'); });
}

function blockName(G, t) {
  const w = G.world, o = w.oreAt(t.x, t.y, t.z), h = HOSTS[w.hostAt(t.x, t.y, t.z)];
  if (o) { const it = ITEMS[ORES[o].item]; return G.st.discovered[it.id] ? it.name.replace(/ \(.*\)/, '') : 'Unknown mineral'; }
  if (h.label) return h.label;
  if (h.item) return ITEMS[h.item].name.replace(/ \(.*\)/, '');
  return h.key;
}

export function updateHud(G) {
  const st = G.st, s = st.stat;
  const hu = Math.max(0, P.hull);
  set('huw', E.hHu, 'w', Math.round(hu / s.hullMax * 100) + '%');
  set('hut', E.hHuT, 'text', 'HULL ' + Math.ceil(hu) + '/' + s.hullMax);
  const cc = cargoCount(st);
  set('cargo', E.hCargo, 'html', '<img class="ico s" src="' + iconURL('wood', 1) + '" style="width:16px;height:16px;margin-right:4px">CARGO ' + cc + '/' + s.cargoMax);
  if (last.full !== (cc >= s.cargoMax)) { last.full = cc >= s.cargoMax; E.hCargo.className = 'cargoline' + (last.full ? ' full' : ''); }
  set('coins', E.hCoins, 'text', fmtNum(st.coins) + ' ¢');
  const row = Math.floor(-P.y);
  const depth = row <= 0 ? (G.world.id === 'earth' ? 'Surface' : G.world.def.name) : (row * G.world.def.metersPerTile) + ' m deep';
  set('depth', E.hDepth, 'text', depth);
  const q = currentQuest(st);
  set('quest', E.hQuest, 'html', q ? '<b>GOAL:</b> ' + q.title : '<b>All goals done!</b> Keep exploring.');
  const b = st.storage.beacon || 0, d = st.storage.dynamite || 0;
  set('beacon', E.bBeacon, 'html', '<img class="ico" src="' + iconURL('beacon', 2) + '">' + b + (G.touch ? '' : ' [T]'));
  set('dyn', E.bDyn, 'html', '<img class="ico" src="' + iconURL('dynamite', 2) + '">' + d + (G.touch ? '' : ' [X]'));
  if (last.bv !== (b > 0)) { last.bv = b > 0; E.bBeacon.classList.toggle('hidden', !(b > 0)); }
  if (last.dv !== (d > 0)) { last.dv = d > 0; E.bDyn.classList.toggle('hidden', !(d > 0)); }
  if (last.scan !== s.scanner) { last.scan = s.scanner; E.tScan.classList.toggle('hidden', !s.scanner); }
  // what you're aiming at
  let tt = '';
  if (P.target) {
    const hard = G.world.hardness(P.target.x, P.target.y, P.target.z);
    tt = '<span class="' + (P.target.ok ? 'ok' : 'bad') + '">' + esc(blockName(G, P.target)) + ' · ' + (hard >= 99 ? 'unbreakable' : 'Mohs ' + hard) + '</span>';
  }
  set('target', E.hTarget, 'html', tt);
  let pr = '';
  if (P.near) {
    const label = P.near.kind === 'tree' ? (P.near.t.kind === 'oak' ? 'Chop oak tree' : 'Tap rubber tree') : P.near.b.name;
    pr = P.near.kind === 'building' && P.near.b.id === 'pad' ? 'Repair Pad — repairing hull' : (G.touch ? 'Tap USE: ' : '[E] ') + label;
  }
  set('prompt', E.hPrompt, 'text', pr);
  if (E.tUse && last.use !== !!P.near) { last.use = !!P.near; E.tUse.textContent = P.near ? 'USE' : 'BAG'; }
}

export function resetHudCache() { for (const k in last) delete last[k]; }

export function toast(html, opts) {
  opts = opts || {};
  const box = $('toasts');
  const t = document.createElement('div');
  t.className = 'toast' + (opts.cls ? ' ' + opts.cls : '');
  t.innerHTML = (opts.icon ? '<img class="ico" src="' + iconURL(opts.icon, 2) + '">' : '') + '<div>' + html + '</div>';
  if (opts.onClick) t.addEventListener('click', function () { opts.onClick(); if (t.parentNode) t.parentNode.removeChild(t); });
  box.appendChild(t);
  while (box.children.length > 4) box.removeChild(box.firstChild);
  setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, opts.dur || 3800);
}

export function hint(msg) {
  const now = Date.now();
  if (msg === lastHint && now - lastHintT < 6000) return;
  lastHint = msg; lastHintT = now;
  const h = $('hint');
  h.textContent = msg; h.style.opacity = '1';
  clearTimeout(hintTimer);
  hintTimer = setTimeout(function () { h.style.opacity = '0'; }, 4200);
}

// pickup / event feed on the right (REx-style)
export function feed(text, color, icon, extra) {
  const f = E.feed || $('feed');
  const d = document.createElement('div');
  d.className = 'fi';
  d.innerHTML = (icon ? '<img src="' + iconURL(icon, 1) + '">' : '') + '<span style="color:' + (color || '#fff') + '">' + esc(text) + '</span>' + (extra ? ' <i>' + extra + '</i>' : '');
  f.appendChild(d);
  while (f.children.length > 6) f.removeChild(f.firstChild);
  setTimeout(function () { d.classList.add('out'); }, 2200);
  setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2800);
}
export function shake(a) { fxs.shake = Math.max(fxs.shake, a); }
export function flash(col) { fxs.flash = 0.35; fxs.flashCol = col || '#ff3020'; }

// ───────── viewmodel ─────────
const vmCache = {};
function vmSprite(tier, frame) {
  const key = tier + frame;
  if (vmCache[key]) return vmCache[key];
  const c = canvas(48, 64), g = c.getContext('2d');
  const cols = DRILL_COLORS[tier] || DRILL_COLORS.copper;
  const K = '#1c1a2c';
  function r(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
  // drill bit: a shaded metal cone (lit from the left) with helical flutes that scroll while spinning
  const lt = cols[0], dk = cols[1];
  const tone = [mix(lt, '#ffffff', 0.55), lt, mix(lt, dk, 0.35), mix(lt, dk, 0.7), dk, mix(dk, K, 0.45)];
  for (let y = 3; y <= 34; y++) {
    const half = Math.max(1, Math.round((y - 2) * 7 / 32));
    r(24 - half - 1, y, half * 2 + 2, 1, K);
    for (let x = 24 - half; x < 24 + half; x++) {
      const u = (x + 0.5 - 24) / half;                    // -1 (left) .. 1 (right)
      let t = u < -0.55 ? 0 : u < -0.1 ? 1 : u < 0.45 ? 2 : 3;   // cylinder shading, lit from the left
      // two helical flutes: the twist angle comes from where we are around the cone
      const ang = Math.asin(Math.max(-1, Math.min(1, u))) / Math.PI;   // -0.5..0.5
      const phase = ((y * 0.5 + ang * 6 - frame * 2) % 6 + 6) % 6;
      if (phase < 1.6) t = Math.min(5, t + 2);           // groove
      else if (phase < 2.4) t = Math.max(0, t - 1);      // bright cutting edge
      r(x, y, 1, 1, tone[Math.max(0, Math.min(5, t))]);
    }
  }
  r(23, 1, 2, 2, K); r(23, 2, 1, 1, tone[0]);
  // chuck
  r(14, 34, 20, 7, K); r(15, 35, 18, 5, '#8a90b4'); r(15, 35, 18, 1, '#c8cce0'); r(15, 39, 18, 1, '#5a5e78');
  for (let x = 17; x < 32; x += 4) r(x, 36, 1, 3, '#3b3f54');
  // robot arm housing (Bit's yellow body colours)
  r(8, 41, 32, 23, K); r(9, 42, 30, 22, '#f7b538'); r(9, 42, 30, 2, '#ffe08a'); r(9, 42, 2, 22, '#ffe08a');
  r(35, 44, 4, 20, '#c06a2a');
  r(13, 47, 22, 7, K); r(14, 48, 20, 5, '#1b2440'); r(15, 49, 3, 2, '#62f6ff'); r(30, 49, 3, 2, '#62f6ff');
  r(12, 58, 2, 2, K); r(34, 58, 2, 2, K);
  vmCache[key] = c;
  return c;
}

export function drawOverlay(G, dt, w, h) {
  const cv = E.ov; if (!cv) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, w, h);
  fxs.shake = Math.max(0, fxs.shake - dt * 12);
  const sx = fxs.shake ? Math.round((Math.random() - 0.5) * fxs.shake) : 0, sy = fxs.shake ? Math.round((Math.random() - 0.5) * fxs.shake) : 0;
  // crosshair
  const cx = w >> 1, cy = h >> 1;
  const col = P.target ? (P.target.ok ? '#ffd84a' : '#ff6a5a') : 'rgba(255,255,255,0.7)';
  g.fillStyle = '#000'; g.fillRect(cx - 3, cy, 7, 1); g.fillRect(cx, cy - 3, 1, 7);
  g.fillStyle = col; g.fillRect(cx - 2, cy, 2, 1); g.fillRect(cx + 1, cy, 2, 1); g.fillRect(cx, cy - 2, 1, 2); g.fillRect(cx, cy + 1, 1, 2);
  // drill progress ring (pixel arc)
  if (P.drill) {
    const p = Math.min(1, P.drill.t / P.drill.dur);
    g.fillStyle = '#ffd84a';
    for (let a = 0; a < p * 24; a++) { const t = a / 24 * Math.PI * 2 - Math.PI / 2; g.fillRect(Math.round(cx + Math.cos(t) * 6), Math.round(cy + Math.sin(t) * 6), 1, 1); }
  }
  // viewmodel: Minecraft-style held drill in the bottom-right, tilted toward the crosshair,
  // swinging toward the centre while you mine
  if (P.deadT <= 0) {
    const k = Math.max(1, Math.round(h / 125));
    const drilling = !!P.drill;
    const now = performance.now() / 1000;
    const frame = drilling ? (Math.floor(now * 22) & 3) : 0;
    const spr = vmSprite(drillTier(G.st.stat.drillPower), frame);
    const bobX = Math.sin(P.bob) * 3 * k, bobY = Math.abs(Math.cos(P.bob)) * 3 * k;
    const sw = drilling ? Math.max(0, Math.sin(now * 14)) : 0;
    const px = Math.round(w - 46 * k + bobX - sw * 14 * k) + sx, py = Math.round(h + 6 * k + bobY - sw * 8 * k) + sy;
    g.save();
    g.translate(px, py);
    g.rotate(-0.5 - sw * 0.22);
    g.drawImage(spr, -24 * k, -64 * k, 48 * k, 64 * k);
    if (drilling && Math.random() < 0.7) {
      g.fillStyle = Math.random() < 0.5 ? '#ffe066' : '#ffffff';
      g.fillRect(Math.round((Math.random() - 0.5) * 8 * k), -64 * k - Math.round(Math.random() * 6 * k), k, k);
    }
    g.restore();
  }
  // screen tints
  if (P.inMagma) { g.fillStyle = 'rgba(255,80,20,0.35)'; g.fillRect(0, 0, w, h); }
  if (fxs.flash > 0) { fxs.flash -= dt; g.globalAlpha = Math.max(0, fxs.flash); g.fillStyle = fxs.flashCol; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
  if (fxs.fade > 0) { g.globalAlpha = Math.min(1, fxs.fade); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
}
