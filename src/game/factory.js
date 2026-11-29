// Machine job processing. Each built machine runs one job: a recipe × count.
// Inputs are taken when each craft starts; outputs land in storage when it finishes.
import { RECIPE_BY_ID, MACHINE_BY_ID, FUELS } from '../data/recipes.js';
import { have, addStorage, addMade } from './state.js';

export function inputSatisfied(st, inp) {
  const id = inp[0], n = inp[1];
  if (id === '#fuel') return FUELS.reduce(function (s, f) { return s + have(st, f); }, 0) >= n;
  if (have(st, id) >= n) return true;
  if (inp[2] && have(st, inp[2]) >= n) return true;
  return false;
}

export function canCraft(st, r) {
  for (let i = 0; i < r.in.length; i++) if (!inputSatisfied(st, r.in[i])) return false;
  return true;
}

function takeInputs(st, r) {
  r.in.forEach(function (inp) {
    let n = inp[1];
    if (inp[0] === '#fuel') {
      FUELS.forEach(function (f) { const k = Math.min(n, have(st, f)); if (k > 0) { addStorage(st, f, -k); n -= k; } });
    } else {
      // prefer the crushed alternative when available (it's the doubled one)
      if (inp[2] && have(st, inp[2]) >= n) addStorage(st, inp[2], -n);
      else addStorage(st, inp[0], -n);
    }
  });
}

export function maxCrafts(st, r) {
  if (!r.in.length) return 99;
  let m = 999;
  r.in.forEach(function (inp) {
    let avail;
    if (inp[0] === '#fuel') avail = FUELS.reduce(function (s, f) { return s + have(st, f); }, 0);
    else avail = have(st, inp[0]) + (inp[2] ? have(st, inp[2]) : 0);
    m = Math.min(m, Math.floor(avail / inp[1]));
  });
  return m;
}

export function machineSpeed(st, mid) {
  let sp = st.stat.machineSpeed;
  if (mid === 'chem') sp *= st.stat.chemSpeed;
  return sp;
}

export function setJob(st, mid, rid, count) {
  const m = st.machines[mid];
  if (!m) return;
  if (m.job && m.job.active && m.job.r === rid) { m.job.left = m.job.left + count; return; }
  // switching recipe: an in-progress craft keeps its inputs consumed only if same recipe; otherwise refund it
  if (m.job && m.job.active) {
    const old = RECIPE_BY_ID[m.job.r];
    old.in.forEach(function (inp) { if (inp[0] === '#fuel') addStorage(st, 'coal', inp[1]); else addStorage(st, inp[0], inp[1]); });
  }
  m.job = { r: rid, left: count, t: 0, active: false };
}

export function stopJob(st, mid) {
  const m = st.machines[mid];
  if (!m || !m.job) return;
  if (m.job.active) {
    const r = RECIPE_BY_ID[m.job.r];
    r.in.forEach(function (inp) { if (inp[0] === '#fuel') addStorage(st, 'coal', inp[1]); else addStorage(st, inp[0], inp[1]); });
  }
  m.job = null;
}

// Advance all machines by dt seconds. Returns list of finished outputs for notifications.
export function tickFactory(st, dt, onOutput) {
  for (const mid in st.machines) {
    const m = st.machines[mid];
    if (!m.built || !m.job) continue;
    const r = RECIPE_BY_ID[m.job.r];
    if (!r) { m.job = null; continue; }
    let time = dt * machineSpeed(st, mid);
    let guard = 0;
    while (time > 0 && m.job && guard++ < 500) {
      if (!m.job.active) {
        if (m.job.left <= 0) { m.job = null; break; }
        if (!canCraft(st, r)) { m.job.stalled = true; break; }
        m.job.stalled = false;
        takeInputs(st, r);
        m.job.active = true; m.job.t = 0;
      }
      const need = r.t - m.job.t;
      if (time >= need) {
        time -= need;
        r.out.forEach(function (o) { addStorage(st, o[0], o[1]); addMade(st, o[0], o[1]); if (onOutput) onOutput(o[0], o[1], mid); });
        m.job.active = false; m.job.t = 0; m.job.left--;
        if (m.job.left <= 0) { m.job = null; break; }
      } else { m.job.t += time; time = 0; }
    }
  }
}

export function machineDef(id) { return MACHINE_BY_ID[id]; }
