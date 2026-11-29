// HUD (DOM, updated only when values change), toasts and contextual hints.
import { P, TS } from '../game/player.js';
import { cargoCount, currentQuest } from '../game/state.js';
import { iconURL } from '../gfx/icons.js';
import { fmtNum } from '../util.js';

const E = {};
const last = {};
let hintTimer = null, lastHint = '', lastHintT = 0;

function $(id) { return document.getElementById(id); }
function set(key, el, prop, val) {
  if (last[key] === val) return;
  last[key] = val;
  if (prop === 'w') el.style.width = val;
  else if (prop === 'html') el.innerHTML = val;
  else el.textContent = val;
}

export function initHud(G) {
  ['hEn', 'hEnT', 'hHu', 'hHuT', 'hCargo', 'hCoins', 'hDepth', 'hQuest', 'bBeacon', 'bDyn', 'tScan'].forEach(function (k) { E[k] = $(k); });
  E.enBar = E.hEn.parentNode;
  document.querySelector('.topbtns').addEventListener('click', function (e) {
    let t = e.target;
    while (t && !t.getAttribute('data-ui')) t = t.parentNode;
    if (!t || !t.getAttribute) return;
    G.uiButton(t.getAttribute('data-ui'));
  });
  E.hQuest.addEventListener('click', function () { G.ui.open('quests'); });
}

export function updateHud(G) {
  const st = G.st, s = st.stat;
  const en = Math.max(0, P.energy), hu = Math.max(0, P.hull);
  set('enw', E.hEn, 'w', Math.round(en / s.energyMax * 100) + '%');
  set('ent', E.hEnT, 'text', 'ENERGY ' + Math.ceil(en) + '/' + s.energyMax);
  const low = en < s.energyMax * 0.2;
  if (last.low !== low) { last.low = low; E.enBar.className = 'bar energy' + (low ? ' low' : ''); }
  set('huw', E.hHu, 'w', Math.round(hu / s.hullMax * 100) + '%');
  set('hut', E.hHuT, 'text', 'HULL ' + Math.ceil(hu) + '/' + s.hullMax);
  const cc = cargoCount(st);
  set('cargo', E.hCargo, 'html', '<img class="ico s" src="' + iconURL('wood', 1) + '" style="width:16px;height:16px;margin-right:4px">CARGO ' + cc + '/' + s.cargoMax);
  if (last.full !== (cc >= s.cargoMax)) { last.full = cc >= s.cargoMax; E.hCargo.className = 'cargoline' + (last.full ? ' full' : ''); }
  set('coins', E.hCoins, 'text', fmtNum(st.coins) + ' ¢');
  const row = Math.floor((P.y + P.H) / TS);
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
