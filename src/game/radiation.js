// Radiation (periodic-table update, phase 2). See kb/gameplay.md.
// • Radioactive cargo (`rad` per unit on the item) slowly damages the hull, reduced by st.stat.radShield
//   (Lab → Hull: Lead-Lined Cargo Bay 70%, Borated Shielding 95%). Storage at base is shielded.
// • Short-lived isotopes (`half` = half-life in game seconds) decay in storage and cargo into `decayTo`.
import { ITEMS } from '../data/items.js';
import { hurt } from './player.js';
import { sfx } from '../engine/audio.js';

const DMG = 0.5;          // hull HP per second per unit of rad
let tick = 0, clickT = 0, warnT = 0, reportT = 15;
const decayed = {};   // id -> units decayed since the last report (one feed line per item every 15 s)

export function cargoRad(st) {
  let r = 0;
  for (const id in st.cargo) { const it = ITEMS[id]; if (it && it.rad) r += it.rad * st.cargo[id]; }
  return r;
}
export function doseRate(st) { return cargoRad(st) * (1 - (st.stat.radShield || 0)); }

export function tickRadiation(G, dt) {
  const st = G.st;
  const dose = doseRate(st);
  if (dose > 0) {
    hurt(G, dose * DMG * dt, true);
    // Geiger counter: random clicks, faster with a higher dose
    clickT -= dt;
    if (clickT <= 0) { clickT = Math.random() * 0.6 / Math.min(8, 0.4 + dose); sfx.geiger(); }
    warnT -= dt;
    if (warnT <= 0) {
      warnT = 25;
      G.ui.hint(st.stat.radShield ? 'Radiation! Your shielding helps, but unload radioactive cargo at base.' :
        'Radiation! Radioactive cargo is damaging your hull. Unload it at base, or research Lead-Lined Cargo Bay (Lab → Hull).');
    }
  } else warnT = 0;
  // decay of short-lived isotopes, once a second
  tick += dt;
  if (tick < 1) return;
  const secs = tick; tick = 0;
  ['storage', 'cargo'].forEach(function (bag) {
    const b = st[bag];
    for (const id in b) {
      const it = ITEMS[id];
      if (!it || !it.half || !b[id]) continue;
      const p = 1 - Math.pow(0.5, secs / it.half);          // chance each atom-unit decays this tick
      let n = 0;
      if (b[id] <= 40) { for (let k = 0; k < b[id]; k++) if (Math.random() < p) n++; }
      else { const e = b[id] * p; n = Math.floor(e) + (Math.random() < e - Math.floor(e) ? 1 : 0); }
      if (!n) continue;
      b[id] -= n; if (b[id] <= 0) delete b[id];
      if (it.decayTo) b[it.decayTo] = (b[it.decayTo] || 0) + n;
      decayed[id] = (decayed[id] || 0) + n;
    }
  });
  reportT -= secs;
  if (reportT <= 0) {
    reportT = 15;
    for (const id in decayed) {
      const it = ITEMS[id];
      G.ui.feed(decayed[id] + ' ' + it.name + ' decayed' + (it.decayTo ? ' → ' + ITEMS[it.decayTo].name : ''), '#9affc0');
      delete decayed[id];
    }
  }
}
