// First-person robot: movement + collision against voxels, thrusters, Mohs-gated drilling with
// REx-style drill abilities, item drops, base interactions and hazards. See kb/gameplay.md.
//
// Space: player position (P.x, P.y, P.z) is the centre of the feet in three.js units.
// Block (bx, by=depth, bz) fills X:[bx,bx+1], Y:[-by-1,-by], Z:[bz,bz+1].
import { clamp } from '../util.js';
import { HOSTS, ORES, T, NOTE_TRIGGERS } from '../data/worlds.js';
import { ITEMS } from '../data/items.js';
import { input, consume } from '../engine/input.js';
import { sfx, thrust } from '../engine/audio.js';
import { burst, particle, itemBillboard, removeBillboard, xrayPoint } from './render3d.js';
import { cargoCount, addStorage } from './state.js';

export const PW = 0.3, PH = 0.9, EYE = 0.72, REACH = 4.6;
export const P = {
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, grounded: false, hull: 100,
  target: null, drill: null, near: null, hurtT: 0, happyT: 0, bonkT: 0, scanT: 0, scanCd: 0, sparkT: 0, deadT: 0,
  bob: 0, thrusting: false, inMagma: false, drops: [], eyeLerp: 0, sens: 1
};

export function blockAt(G, X, Y, Z) { return G.world.solidAt(Math.floor(X), Math.floor(-Y), Math.floor(Z)); }

function collides(G, x, y, z) {
  const x0 = Math.floor(x - PW), x1 = Math.floor(x + PW - 1e-6);
  const z0 = Math.floor(z - PW), z1 = Math.floor(z + PW - 1e-6);
  // depth rows covered by Y in [y, y+PH]: depth = floor(-Y)
  const d0 = Math.floor(-(y + PH - 1e-6)), d1 = Math.floor(-y - 1e-6);
  for (let d = d0; d <= d1; d++) for (let bz = z0; bz <= z1; bz++) for (let bx = x0; bx <= x1; bx++) {
    if (G.world.solidAt(bx, d, bz)) return true;
  }
  return false;
}

export function spawnPlayer(G, keepHull) {
  const def = G.world.def;
  P.x = def.spawn[0] + 0.5; P.z = def.spawn[1] + 0.5; P.y = 0.001;
  P.vx = P.vy = P.vz = 0; P.drill = null;
  P.yaw = 0; P.pitch = -0.1;
  if (!keepHull) P.hull = G.st.stat.hullMax;
  clearDrops();
}
export function restorePlayer(G) {
  const sp = G.st.player;
  if (sp && sp.world === G.world.id && isFinite(sp.x)) {
    P.x = sp.x; P.y = sp.y; P.z = sp.z; P.yaw = sp.yaw || 0; P.pitch = sp.pitch || 0;
    P.hull = Math.min(sp.hull == null ? 100 : sp.hull, G.st.stat.hullMax);
    P.vx = P.vy = P.vz = 0; P.drill = null;
    if (collides(G, P.x, P.y, P.z)) spawnPlayer(G, true);
  } else spawnPlayer(G);
}
export function snapshotPlayer(G) {
  G.st.player = { world: G.world.id, x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), yaw: +P.yaw.toFixed(3), pitch: +P.pitch.toFixed(3), hull: Math.round(P.hull) };
}

export function eyePos() { return { x: P.x, y: P.y + EYE, z: P.z }; }
export function lookDir() {
  const cp = Math.cos(P.pitch);
  return { x: -Math.sin(P.yaw) * cp, y: Math.sin(P.pitch), z: -Math.cos(P.yaw) * cp };
}

// Voxel DDA raycast (Amanatides & Woo). Returns {x,y(depth),z, nx,ny,nz (face normal in three.js axes), dist}.
export function raycast(G, maxD) {
  const e = eyePos(), d = lookDir();
  let X = Math.floor(e.x), Yb = Math.floor(e.y), Z = Math.floor(e.z); // three.js integer cell, block depth = -Yb-1
  const sx = d.x > 0 ? 1 : -1, sy = d.y > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1;
  const tdx = Math.abs(1 / (d.x || 1e-9)), tdy = Math.abs(1 / (d.y || 1e-9)), tdz = Math.abs(1 / (d.z || 1e-9));
  let tx = (d.x > 0 ? X + 1 - e.x : e.x - X) * tdx, ty = (d.y > 0 ? Yb + 1 - e.y : e.y - Yb) * tdy, tz = (d.z > 0 ? Z + 1 - e.z : e.z - Z) * tdz;
  let nx = 0, ny = 0, nz = 0, t = 0;
  for (let i = 0; i < 40; i++) {
    const depth = -Yb - 1;
    if (G.world.hostAt(X, depth, Z) !== T.AIR && !(HOSTS[G.world.hostAt(X, depth, Z)].liquid)) {
      if (G.world.inb(X, depth, Z)) return { x: X, y: depth, z: Z, nx: nx, ny: ny, nz: nz, dist: t };
      return null;
    }
    if (tx < ty && tx < tz) { X += sx; t = tx; tx += tdx; nx = -sx; ny = 0; nz = 0; }
    else if (ty < tz) { Yb += sy; t = ty; ty += tdy; nx = 0; ny = -sy; nz = 0; }
    else { Z += sz; t = tz; tz += tdz; nx = 0; ny = 0; nz = -sz; }
    if (t > maxD) return null;
  }
  return null;
}

function drillTime(G, hard) {
  const s = G.st.stat;
  const over = clamp(1 - (s.drillPower - hard) * 0.06, 0.55, 1);
  return (0.18 + 0.12 * hard) * over / s.drillSpeed;
}

function blockCenter(b) { return { x: b.x + 0.5, y: -b.y - 0.5, z: b.z + 0.5 }; }
function palOfBlock(G, host, ore) {
  if (ore) return ITEMS[ORES[ore].item].pal;
  const h = HOSTS[host];
  return h.pal || (h.item && ITEMS[h.item] ? ITEMS[h.item].pal : ['#aaa', '#888', '#666', '#444']);
}

// break one block and hand out what it contained; returns true if broken
function breakBlock(G, x, y, z, quiet) {
  const w = G.world, st = G.st;
  if (!w.inb(x, y, z) || !w.solidAt(x, y, z)) return false;
  const hard = w.hardness(x, y, z);
  if (hard > st.stat.drillPower) return false;
  const res = w.dig(x, y, z);
  if (!res) return false;
  st.stats.dug++;
  const c = { x: x + 0.5, y: -y - 0.5, z: z + 0.5 };
  const pal = palOfBlock(G, res.host, res.ore);
  burst(c.x, c.y, c.z, [pal[1], pal[2], pal[3]], quiet ? 3 : 10, 2.5);
  const host = HOSTS[res.host];
  if (host.item) G.discover(host.item);
  if (res.host === T.KIMB) G.discover('n_kimberlite');
  if (host.drop) spawnDrop(G, host.drop, 1, c);
  if (res.ore) {
    const o = ORES[res.ore];
    if (o.item === 'diamond') st.stats.dug_diamond = (st.stats.dug_diamond || 0) + 1;
    spawnDrop(G, o.item, o.n, c);
    if (NOTE_TRIGGERS[o.item]) G.discover(NOTE_TRIGGERS[o.item]);
    G.foundOre(o.item);
  }
  return true;
}

function finishDrill(G) {
  const d = P.drill, w = G.world, s = G.st.stat;
  P.drill = null;
  const ore = w.oreAt(d.x, d.y, d.z);
  if (!breakBlock(G, d.x, d.y, d.z, false)) return;
  sfx.break(d.hard);
  // Vein Follower: flood-fill touching blocks of the same ore
  if (ore && s.veinMine > 0) {
    const q = [[d.x, d.y, d.z]], seen = {}; let n = 0;
    while (q.length && n < s.veinMine) {
      const p = q.shift();
      const N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
      for (let k = 0; k < 6 && n < s.veinMine; k++) {
        const x = p[0] + N[k][0], y = p[1] + N[k][1], z = p[2] + N[k][2], key = x + ',' + y + ',' + z;
        if (seen[key]) continue; seen[key] = 1;
        if (w.oreAt(x, y, z) === ore && breakBlock(G, x, y, z, true)) { n++; q.push([x, y, z]); }
      }
    }
  }
  // Hammer Drill: the whole 3×3 face around the block
  if (s.areaChance > 0 && Math.random() < s.areaChance) {
    const ax = d.nx !== 0, ay = d.ny !== 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue;
      const x = d.x + (ax ? 0 : a), y = d.y + (ay ? 0 : (ax ? a : b)), z = d.z + (ax ? b : (ay ? b : 0));
      breakBlock(G, x, y, z, true);
    }
    G.ui.feed('HAMMER DRILL!', '#ffd84a');
  }
  // Fusion blast: 3×3×3
  if (s.blastChance > 0 && Math.random() < s.blastChance) {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) breakBlock(G, d.x + a, d.y + b, d.z + c, true);
    const c = blockCenter(d); burst(c.x, c.y, c.z, ['#9ff5ea', '#ffffff', '#4fd9c9'], 30, 5); sfx.boom();
    G.ui.feed('FUSION BLAST!', '#9ff5ea');
  }
}

// ───────── drops (Doom-style item sprites that fly to you) ─────────
export function spawnDrop(G, id, n, c) {
  // merge with a nearby drop of the same item
  for (let i = 0; i < P.drops.length; i++) {
    const d = P.drops[i];
    if (d.id === id && Math.abs(d.x - c.x) + Math.abs(d.y - c.y) + Math.abs(d.z - c.z) < 1.2) { d.n += n; return; }
  }
  if (P.drops.length > 60) { const old = P.drops.shift(); removeBillboard(old.m); }
  const m = itemBillboard(id, c.x, c.y - 0.2, c.z);
  P.drops.push({ id: id, n: n, x: c.x, y: c.y - 0.2, z: c.z, vy: 1.5, age: 0, m: m, blocked: 0 });
}
export function clearDrops() { P.drops.forEach(function (d) { removeBillboard(d.m); }); P.drops = []; }

function updateDrops(G, dt) {
  const st = G.st;
  for (let i = P.drops.length - 1; i >= 0; i--) {
    const d = P.drops[i];
    d.age += dt;
    const dx = P.x - d.x, dy = (P.y + 0.4) - d.y, dz = P.z - d.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const free = st.stat.cargoMax - cargoCount(st);
    if (d.age > 0.2 && dist < 3.2 && free > 0) {
      const sp = 9 * dt / Math.max(0.3, dist);
      d.x += dx * sp; d.y += dy * sp; d.z += dz * sp;
      if (dist < 0.55) {
        const k = give(G, d.id, d.n);
        d.n -= k;
        if (d.n <= 0) { removeBillboard(d.m); P.drops.splice(i, 1); continue; }
      }
    } else {
      // fall to the floor and bob
      d.vy -= 12 * dt;
      const ny = d.y + d.vy * dt;
      if (!blockAt(G, d.x, ny, d.z)) d.y = ny; else d.vy = 0;
      if (free <= 0 && dist < 1.5 && d.blocked <= 0) { d.blocked = 3; G.ui.hint('Cargo full! Fly back to base (Space / ▲) to unload.'); }
      d.blocked -= dt;
    }
    d.m.position.set(d.x, d.y + Math.sin(d.age * 4) * 0.05, d.z);
  }
}

export function give(G, id, n) {
  const st = G.st, it = ITEMS[id];
  const free = st.stat.cargoMax - cargoCount(st);
  if (free <= 0) return 0;
  const k = Math.min(n, free);
  st.cargo[id] = (st.cargo[id] || 0) + k;
  G.ui.feed('+' + k + ' ' + it.name.replace(/ \(.*\)/, ''), it.pal[0] === '#ffffff' ? '#e8f4ff' : it.pal[0], id);
  if (it.value >= 40) { sfx.rare(); P.happyT = 1.5; } else sfx.pickup();
  G.discover(id);
  return k;
}

// ───────── base ─────────
function nearThing(G) {
  if (P.y < -0.6 || P.y > 3) return null;
  const def = G.world.def;
  let best = null, bd = 1e9;
  def.buildings.forEach(function (b) {
    if (b.requires && !(G.st.machines[b.requires] && G.st.machines[b.requires].built)) return;
    const dx = P.x - b.x, dz = P.z - b.z, d = Math.sqrt(dx * dx + dz * dz);
    const r = b.id === 'pad' ? 1.6 : 3.2;
    if (d < r && d < bd) { bd = d; best = { kind: 'building', b: b }; }
  });
  const trees = G.trees();
  def.trees.forEach(function (t, i) {
    const dx = P.x - (t.x + 0.5), dz = P.z - (t.z + 0.5), d = Math.sqrt(dx * dx + dz * dz);
    if (d < 2.2 && d < bd) { bd = d; best = { kind: 'tree', t: t, i: i, state: trees[i] }; }
  });
  return best;
}
export function inBase(G) {
  const b = G.world.def.base;
  return P.x >= b[0] - 2 && P.x <= b[2] + 3 && P.z >= b[1] - 2 && P.z <= b[3] + 3 && P.y > -0.3 && P.y < 1.5;
}

export function teleportHome(G) {
  const c = { x: P.x, y: P.y + 0.5, z: P.z };
  burst(c.x, c.y, c.z, ['#5ef2c8', '#ffffff', '#22a888'], 20, 3);
  spawnPlayer(G, true);
  burst(P.x, P.y + 0.5, P.z, ['#5ef2c8', '#ffffff', '#22a888'], 20, 3);
  sfx.teleport();
}

function explode(G) {
  const t = P.target;
  if (!t) { G.ui.hint('Aim at rock to place dynamite.'); return false; }
  let got = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
    const x = t.x + a, y = t.y + b, z = t.z + c;
    if (!G.world.solidAt(x, y, z) || G.world.hardness(x, y, z) > 7) continue;
    const pw = G.st.stat.drillPower; G.st.stat.drillPower = 7;
    if (breakBlock(G, x, y, z, true)) got++;
    G.st.stat.drillPower = pw;
  }
  const c = blockCenter(t);
  burst(c.x, c.y, c.z, ['#ffe066', '#ff9a2e', '#e0481f', '#6a6a76'], 40, 6);
  G.ui.shake(6); sfx.boom();
  return got > 0;
}

// ───────── update ─────────
export function updatePlayer(G, dt) {
  const st = G.st, s = st.stat, w = G.world;
  P.bonkT -= dt; P.hurtT -= dt; P.happyT -= dt; P.scanT -= dt; P.scanCd -= dt;
  updateDrops(G, dt);
  if (P.deadT > 0) { P.deadT -= dt; if (P.deadT <= 0) spawnPlayer(G); return; }

  // look
  const sens = 0.0026 * (P.sens || 1);
  P.yaw -= input.lookDX * sens; P.pitch -= input.lookDY * sens;
  input.lookDX = input.lookDY = 0;
  P.pitch = clamp(P.pitch, -1.55, 1.55);

  // one-shot actions
  if (consume('beacon')) {
    if ((st.storage.beacon || 0) > 0) { addStorage(st, 'beacon', -1); teleportHome(G); }
    else G.ui.hint('No Teleport Beacons. Buy them at the Market.');
  }
  if (consume('dynamite')) {
    if ((st.storage.dynamite || 0) > 0) { if (explode(G)) addStorage(st, 'dynamite', -1); }
    else G.ui.hint('No Dynamite. Buy it at the Market.');
  }
  if (consume('scan')) {
    if (!s.scanner) G.ui.hint('Unlock the Ruby Laser Scanner in the Lab to scan.');
    else if (P.scanCd <= 0) { P.scanT = 6; P.scanCd = 10; sfx.scan(); scanOres(G, 14, 6); }
  }

  // movement
  const cx = Math.floor(P.x), cz = Math.floor(P.z), cd = Math.floor(-(P.y + 0.45));
  P.inMagma = HOSTS[w.hostAt(cx, cd, cz)].liquid === true;
  const speed = 4.2 * s.moveSpeed * (P.inMagma ? 0.45 : 1) * (P.drill ? 0.35 : 1);
  const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
  let mx = -sy * input.fwd + cy * input.strafe, mz = -cy * input.fwd - sy * input.strafe;
  const ml = Math.sqrt(mx * mx + mz * mz); if (ml > 1) { mx /= ml; mz /= ml; }
  const acc = P.grounded ? 30 : 12;
  P.vx += (mx * speed - P.vx) * Math.min(1, acc * dt);
  P.vz += (mz * speed - P.vz) * Math.min(1, acc * dt);

  const grav = 22 * w.def.gravity;
  P.thrusting = input.up;
  if (P.thrusting) {
    const brake = P.vy < 0 ? 2.2 : 1;
    P.vy += 34 * s.thrust * brake * dt;
    if (Math.random() < 0.5) particle(P.x + (Math.random() - 0.5) * 0.4, P.y + 0.05, P.z + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5), -3 - Math.random() * 2, (Math.random() - 0.5), 0.3, Math.random() < 0.5 ? '#ffe066' : '#ff9a2e', 0);
  }
  thrust(P.thrusting);
  if (input.down && !P.grounded) P.vy -= 20 * dt;
  P.vy -= grav * dt * (P.inMagma ? 0.35 : 1) * (!P.thrusting && P.vy > 0 ? 1.6 : 1);
  P.vy = clamp(P.vy, -26, 7.5 * Math.max(1, s.thrust * 0.85));

  // axis-separated collision; auto step-up onto 1-block ledges when walking
  const preVy = P.vy;
  let nx = P.x + P.vx * dt;
  if (!collides(G, nx, P.y, P.z)) P.x = nx;
  else if (P.grounded && !collides(G, nx, P.y + 1.01, P.z) && !collides(G, P.x, P.y + 1.01, P.z)) { P.y += 1.01; P.x = nx; P.eyeLerp -= 1.01; }
  else P.vx = 0;
  let nz = P.z + P.vz * dt;
  if (!collides(G, P.x, P.y, nz)) P.z = nz;
  else if (P.grounded && !collides(G, P.x, P.y + 1.01, nz) && !collides(G, P.x, P.y + 1.01, P.z)) { P.y += 1.01; P.z = nz; P.eyeLerp -= 1.01; }
  else P.vz = 0;
  const ny = P.y + P.vy * dt;
  const wasGrounded = P.grounded;
  if (!collides(G, P.x, ny, P.z)) { P.y = ny; P.grounded = false; }
  else {
    if (P.vy < 0) { P.y = Math.ceil(ny - 1e-4) ; if (collides(G, P.x, P.y, P.z)) P.y = Math.floor(ny) + 1; P.grounded = true; }
    P.vy = 0;
  }
  if (P.grounded && !collides(G, P.x, P.y - 0.02, P.z)) P.grounded = false;
  if (P.grounded && !wasGrounded && preVy < -13) {
    hurt(G, (-preVy - 13) * 5 * s.fallDmg); G.ui.shake(3);
  } else if (P.grounded && !wasGrounded && preVy < -6) sfx.land();
  P.eyeLerp *= Math.pow(0.0005, dt);
  // world bounds above the surface
  const wd = w.def;
  // world border: you can't leave the map (the striped wall in render3d fades in as you get close)
  const BR = 1.3;
  if (P.x < BR) { P.x = BR; P.vx = Math.max(0, P.vx); } if (P.x > wd.w - BR) { P.x = wd.w - BR; P.vx = Math.min(0, P.vx); }
  if (P.z < BR) { P.z = BR; P.vz = Math.max(0, P.vz); } if (P.z > wd.d - BR) { P.z = wd.d - BR; P.vz = Math.min(0, P.vz); }
  if (P.y > 40) { P.y = 40; P.vy = Math.min(0, P.vy); }
  if (P.y < -w.h - 2) spawnPlayer(G, true);
  const hsp = Math.sqrt(P.vx * P.vx + P.vz * P.vz);
  if (P.grounded) P.bob += dt * hsp * 2.2;

  // drilling
  P.target = raycast(G, REACH);
  if (P.target) P.target.ok = w.hardness(P.target.x, P.target.y, P.target.z) <= s.drillPower;
  if (P.drill && (!P.target || P.target.x !== P.drill.x || P.target.y !== P.drill.y || P.target.z !== P.drill.z || !input.drill)) P.drill = null;
  if (input.drill && P.target && !P.drill) {
    const t = P.target, hard = w.hardness(t.x, t.y, t.z);
    if (hard > s.drillPower) {
      const hd = HOSTS[w.hostAt(t.x, t.y, t.z)];
      if (hd && hd.item && !w.oreAt(t.x, t.y, t.z)) G.discover(hd.item);
      if (P.bonkT <= 0) {
        P.bonkT = 0.9; sfx.bonk(); G.ui.shake(1.5);
        if (w.isBorder(t.x, t.z)) G.ui.feed('WORLD BORDER', '#7ab8ff');
        else G.ui.feed(hard >= 99 ? (hd.label ? hd.label.toUpperCase() + ': UNBREAKABLE' : 'UNBREAKABLE') : 'TOO HARD! MOHS ' + hard + ' > ' + s.drillPower, '#ff8a7a');
        if (hard < 99) G.ui.hint('Your drill cuts up to Mohs ' + s.drillPower + '. Upgrade it in the Research Lab.');
      }
    } else P.drill = { x: t.x, y: t.y, z: t.z, nx: t.nx, ny: t.ny, nz: t.nz, t: 0, dur: drillTime(G, hard), hard: hard, tick: 0 };
  }
  if (P.drill) {
    const d = P.drill;
    d.t += dt; d.tick -= dt;
    if (d.tick <= 0) {
      d.tick = 0.09; sfx.dig(d.hard);
      const c = blockCenter(d), pal = palOfBlock(G, w.hostAt(d.x, d.y, d.z), w.oreAt(d.x, d.y, d.z));
      const fx = c.x + d.nx * 0.52, fy = c.y + d.ny * 0.52, fz = c.z + d.nz * 0.52;
      for (let i = 0; i < 2; i++) particle(fx, fy, fz, d.nx * 2 + (Math.random() - 0.5) * 2, 1.5 + Math.random() * 1.5, d.nz * 2 + (Math.random() - 0.5) * 2, 0.4, pal[(Math.random() * 3) | 0]);
      G.ui.shake(0.5);
    }
    if (d.t >= d.dur) finishDrill(G);
  }

  // magma
  if (P.inMagma) {
    G.discover('magma');
    hurt(G, 22 * s.heatDmg * dt, true);
    if (Math.random() < 0.3) particle(P.x, P.y + 0.6, P.z, 0, 1, 0, 0.6, '#d8d8e0', -2);
  }

  // depth records + notes
  const row = Math.max(0, Math.floor(-P.y));
  if (w.id === 'earth' && row > st.stats.deepest) st.stats.deepest = row;
  if (w.id === 'earth' && row >= w.h - 14) G.discover('n_kola');

  // geologist sparkle: ores hidden in nearby rock twinkle through the walls
  if (s.geo) {
    P.sparkT -= dt;
    if (P.sparkT <= 0) {
      P.sparkT = 0.05;
      for (let k = 0; k < 3; k++) {
        const x = Math.floor(P.x) + ((Math.random() * 11) | 0) - 5, y = row + ((Math.random() * 11) | 0) - 5, z = Math.floor(P.z) + ((Math.random() * 11) | 0) - 5;
        const o = w.oreAt(x, y, z);
        if (o) { const pal = ITEMS[ORES[o].item].pal; xrayPoint(x + 0.2 + Math.random() * 0.6, -y - 0.8 + Math.random() * 0.6, z + 0.2 + Math.random() * 0.6, Math.random() < 0.4 ? '#ffffff' : pal[0], 0.8); }
      }
    }
  }

  // base
  P.near = nearThing(G);
  if (P.grounded && inBase(G) && cargoCount(st) > 0) G.unload();
  if (P.near && P.near.kind === 'building' && P.near.b.id === 'pad' && P.hull < s.hullMax) {
    P.hull = Math.min(s.hullMax, P.hull + 40 * dt);
    if (Math.random() < 0.3) particle(P.x + (Math.random() - 0.5) * 0.6, P.y, P.z + (Math.random() - 0.5) * 0.6, 0, 1.5, 0, 0.5, '#62f6ff', 0);
  }
  if (consume('action')) { if (P.near) G.interact(P.near); else G.ui.open('inv'); }
}

export function scanOres(G, rad, life) {
  const w = G.world, cx = Math.floor(P.x), cy = Math.max(0, Math.floor(-P.y)), cz = Math.floor(P.z);
  const found = [];
  for (let y = cy - rad; y <= cy + rad; y++) for (let z = cz - rad; z <= cz + rad; z++) for (let x = cx - rad; x <= cx + rad; x++) {
    const o = w.oreAt(x, y, z);
    if (!o) continue;
    const d = Math.abs(x - cx) + Math.abs(y - cy) + Math.abs(z - cz);
    found.push([d, x, y, z, o]);
  }
  found.sort(function (a, b) { return a[0] - b[0]; });
  for (let i = 0; i < found.length && i < 380; i++) {
    const f = found[i];
    xrayPoint(f[1] + 0.5, -f[2] - 0.5, f[3] + 0.5, ITEMS[ORES[f[4]].item].pal[1], life);
  }
}

export function hurt(G, dmg, quiet) {
  if (dmg <= 0 || P.deadT > 0) return;
  P.hull -= dmg;
  if (!quiet || P.hurtT <= 0) { sfx.hurt(); P.hurtT = 0.5; G.ui.flash('#ff3020'); }
  if (P.hull <= 0) {
    P.hull = 0;
    burst(P.x, P.y + 0.5, P.z, ['#ffe08a', '#f7b538', '#1c1a2c', '#62f6ff'], 40, 5);
    G.ui.shake(8); sfx.boom();
    G.st.cargo = {};
    P.deadT = 1.6;
    G.ui.hint('Your robot was wrecked! It rebooted at base — the cargo was lost.');
  }
}
