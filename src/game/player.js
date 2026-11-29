// Robot physics, Mohs-gated drilling, collection, hazards and base interactions.
import { clamp, lerp } from '../util.js';
import { HOSTS, ORES, T } from '../data/worlds.js';
import { ITEMS } from '../data/items.js';
import { input, consume } from '../engine/input.js';
import { sfx, thrust } from '../engine/audio.js';
import { burst, floatText, shake, particle } from './fx.js';
import { cargoCount, addStorage } from './state.js';

export const TS = 16;
export const P = {
  x: 0, y: 0, vx: 0, vy: 0, W: 12, H: 12, grounded: false, facing: 1, drill: null,
  energy: 100, hull: 100, tread: 0, treadT: 0, blinkT: 3, happyT: 0, thrusting: false, hurtT: 0,
  scanT: 0, scanCd: 0, sparkT: 0, bonkT: 0, near: null, lastDepth: 0, deadT: 0, lowWarned: false
};

const NOTE_TRIGGERS = { cassiterite: 'n_placer', hematite: 'n_bif', spodumene: 'n_pegmatite', emerald: 'n_pegmatite', he3: 'n_he3' };

export function spawnPlayer(G, keepStats) {
  const def = G.world.def;
  let sx = def.spawnX;
  if (!G.world.solidAt(sx, 0)) {
    // spawn spot was dug out: land on the charging pad instead (its foundation can't be dug)
    const pad = def.buildings.filter(function (b) { return b.id === 'pad'; })[0];
    if (pad) sx = pad.x;
  }
  P.x = sx * TS + 2; P.y = -P.H - 0.01; P.vx = 0; P.vy = 0; P.drill = null;
  if (!keepStats) { P.energy = G.st.stat.energyMax; P.hull = G.st.stat.hullMax; }
}

export function restorePlayer(G) {
  const sp = G.st.player;
  if (sp && sp.world === G.world.id) {
    P.x = sp.x; P.y = sp.y; P.energy = Math.min(sp.energy, G.st.stat.energyMax); P.hull = Math.min(sp.hull, G.st.stat.hullMax);
    P.vx = P.vy = 0; P.drill = null;
    // never restore inside rock
    if (G.world.solidAt(Math.floor((P.x + 6) / TS), Math.floor((P.y + 6) / TS))) spawnPlayer(G, true);
  } else spawnPlayer(G);
}
export function snapshotPlayer(G) {
  // mid-drill the robot overlaps rock, so save the free spot it started from
  const x = P.drill ? P.drill.fx : P.x, y = P.drill ? P.drill.fy : P.y;
  G.st.player = { world: G.world.id, x: x, y: y, energy: P.energy, hull: P.hull };
}

function solid(G, tx, ty) { return G.world.solidAt(tx, ty); }

function moveX(G, dx) {
  P.x += dx;
  const top = Math.floor(P.y / TS), bot = Math.floor((P.y + P.H - 0.01) / TS);
  let hit = 0;
  if (dx > 0) {
    const col = Math.floor((P.x + P.W - 0.01) / TS);
    for (let r = top; r <= bot; r++) if (solid(G, col, r)) { P.x = col * TS - P.W; hit = 1; break; }
  } else if (dx < 0) {
    const col = Math.floor(P.x / TS);
    for (let r = top; r <= bot; r++) if (solid(G, col, r)) { P.x = (col + 1) * TS; hit = -1; break; }
  }
  if (hit) P.vx = 0;
  return hit;
}

function moveY(G, dy) {
  P.y += dy;
  const l = Math.floor(P.x / TS), r = Math.floor((P.x + P.W - 0.01) / TS);
  if (dy > 0) {
    const row = Math.floor((P.y + P.H - 0.01) / TS);
    for (let c = l; c <= r; c++) if (solid(G, c, row)) { P.y = row * TS - P.H; return 1; }
  } else if (dy < 0) {
    const row = Math.floor(P.y / TS);
    for (let c = l; c <= r; c++) if (solid(G, c, row)) { P.y = (row + 1) * TS; return -1; }
  }
  return 0;
}

function onGround(G) {
  const row = Math.floor((P.y + P.H + 0.5) / TS);
  const l = Math.floor(P.x / TS), r = Math.floor((P.x + P.W - 0.01) / TS);
  for (let c = l; c <= r; c++) if (solid(G, c, row)) return true;
  return false;
}

function drillTime(G, hard) {
  const s = G.st.stat;
  const over = clamp(1 - (s.drillPower - hard) * 0.05, 0.6, 1);
  return (0.22 + 0.15 * hard) * over / s.drillSpeed;
}

function tryDrill(G, tx, ty, dir) {
  const w = G.world;
  if (!w.solidAt(tx, ty)) return false;
  const hard = w.hardness(tx, ty);
  const s = G.st.stat;
  if (P.energy <= 0) return false;
  if (hard > s.drillPower) {
    const hostDef = HOSTS[w.fgAt(tx, ty)];
    if (hostDef && hostDef.item && !w.oreAt(tx, ty)) G.discover(hostDef.item); // learn what's blocking you
    if (P.bonkT <= 0) {
      P.bonkT = 0.8; sfx.bonk(); shake(1.5);
      const msg = (ty === 0 && w.protect[tx]) ? 'BUILDING FOUNDATION' : hard >= 99 ? 'UNBREAKABLE' : 'TOO HARD! MOHS ' + hard;
      floatText(tx * TS + 8, ty * TS - 4, msg, '#ff8a7a');
      if (hard < 99 && G.ui) G.ui.hint('Your drill cuts up to Mohs ' + s.drillPower + '. Upgrade it in the Research Lab.');
    }
    return false;
  }
  const tox = tx * TS + (TS - P.W) / 2, toy = ty * TS + TS - P.H;
  P.drill = { tx: tx, ty: ty, fx: P.x, fy: P.y, tox: tox, toy: toy, t: 0, dur: drillTime(G, hard), dir: dir, hard: hard, tick: 0 };
  P.vx = 0; P.vy = 0;
  return true;
}

function finishDrill(G) {
  const d = P.drill, w = G.world, st = G.st;
  const res = w.dig(d.tx, d.ty);
  P.x = d.tox; P.y = d.toy; P.drill = null;
  P.energy = Math.max(0, P.energy - (0.45 + d.hard * 0.18) * st.stat.drain);
  st.stats.dug++;
  if (!res) return;
  const host = HOSTS[res.host];
  const cx = d.tx * TS + 8, cy = d.ty * TS + 8;
  const pal = host.pal || (host.item && ITEMS[host.item] ? ITEMS[host.item].pal : ['#aaa', '#888', '#666', '#444']);
  burst(cx, cy, [pal[1], pal[2], pal[3]], 10, 70);
  sfx.break(d.hard);
  if (host.item) G.discover(host.item);
  if (res.host === T.KIMB) G.discover('n_kimberlite');
  if (host.drop) give(G, host.drop, 1, cx, cy);
  if (res.ore) {
    const o = ORES[res.ore];
    if (o.item === 'diamond') st.stats.dug_diamond = (st.stats.dug_diamond || 0) + 1;
    const it = ITEMS[o.item];
    burst(cx, cy, [it.pal[0], it.pal[1], it.pal[2]], 8, 60);
    give(G, o.item, o.n, cx, cy);
    if (NOTE_TRIGGERS[o.item]) G.discover(NOTE_TRIGGERS[o.item]);
  }
}

export function give(G, id, n, x, y) {
  const st = G.st, it = ITEMS[id];
  const free = st.stat.cargoMax - cargoCount(st);
  if (free <= 0) {
    floatText(x, y - 8, 'CARGO FULL', '#ff8a7a');
    if (G.ui) G.ui.hint('Cargo full! Fly back to base (▲) to unload.');
    return 0;
  }
  const k = Math.min(n, free);
  st.cargo[id] = (st.cargo[id] || 0) + k;
  floatText(x, y - 8, '+' + k + ' ' + it.name.replace(/ \(.*\)/, ''), it.pal[0] === '#ffffff' ? '#e8f4ff' : it.pal[0]);
  if (it.value >= 40) { sfx.rare(); P.happyT = 1.5; } else sfx.pickup();
  G.discover(id);
  return k;
}

function buildingAt(G) {
  const tx = Math.floor((P.x + P.W / 2) / TS);
  if (P.y + P.H > 1 || P.y < -8 * TS) return null;
  const def = G.world.def;
  for (let i = 0; i < def.buildings.length; i++) {
    const b = def.buildings[i];
    if (tx >= b.x && tx < b.x + b.w) return { kind: 'building', b: b };
  }
  const trees = G.trees();
  for (let i = 0; i < def.trees.length; i++) {
    const t = def.trees[i];
    if (Math.abs(tx - t.x) <= 1) return { kind: 'tree', t: t, i: i, state: trees[i] };
  }
  return null;
}

export function teleportHome(G, lose) {
  if (lose) {
    for (const k in G.st.cargo) { G.st.cargo[k] = Math.floor(G.st.cargo[k] / 2); if (!G.st.cargo[k]) delete G.st.cargo[k]; }
  }
  burst(P.x + 6, P.y + 6, ['#5ef2c8', '#ffffff', '#22a888'], 20, 90, 0);
  spawnPlayer(G, true);
  P.energy = Math.max(P.energy, 10);
  burst(P.x + 6, P.y + 6, ['#5ef2c8', '#ffffff', '#22a888'], 20, 90, 0);
  sfx.teleport();
}

function explode(G) {
  const cx = Math.floor((P.x + P.W / 2) / TS), cy = Math.floor((P.y + P.H / 2) / TS);
  let got = 0;
  for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
    if (!G.world.solidAt(x, y)) continue;
    const h = G.world.hardness(x, y);
    if (h > 7) continue;
    const res = G.world.dig(x, y);
    if (!res) continue;
    got++;
    const host = HOSTS[res.host];
    if (host.item) G.discover(host.item);
    if (host.drop) give(G, host.drop, 1, x * TS + 8, y * TS + 8);
    if (res.ore) give(G, ORES[res.ore].item, ORES[res.ore].n, x * TS + 8, y * TS + 8);
  }
  burst(P.x + 6, P.y + 6, ['#ffe066', '#ff9a2e', '#e0481f', '#6a6a76'], 40, 140);
  shake(6); sfx.boom();
  return got;
}

export function updatePlayer(G, dt) {
  const st = G.st, s = st.stat, w = G.world;
  const grav = 560 * w.def.gravity;
  P.bonkT -= dt; P.hurtT -= dt; P.happyT -= dt; P.scanT -= dt; P.scanCd -= dt;
  P.blinkT -= dt; if (P.blinkT < -0.12) P.blinkT = 2 + Math.random() * 3;

  if (P.deadT > 0) {
    P.deadT -= dt;
    if (P.deadT <= 0) { spawnPlayer(G); }
    return;
  }

  // one-shot actions
  if (consume('beacon')) {
    if ((st.storage.beacon || 0) > 0) { addStorage(st, 'beacon', -1); teleportHome(G, false); }
    else if (G.ui) G.ui.hint('No Teleport Beacons. Buy them at the Market.');
  }
  if (consume('dynamite')) {
    if ((st.storage.dynamite || 0) > 0) { addStorage(st, 'dynamite', -1); explode(G); }
    else if (G.ui) G.ui.hint('No Dynamite. Buy it at the Market.');
  }
  if (consume('scan')) {
    if (!s.scanner) { if (G.ui) G.ui.hint('Unlock the Ruby Laser Scanner in the Lab to scan.'); }
    else if (P.scanCd <= 0) { P.scanT = 6; P.scanCd = 10; sfx.scan(); }
  }

  // drilling animation
  if (P.drill) {
    const d = P.drill;
    d.t += dt; d.tick -= dt;
    const p = clamp(d.t / d.dur, 0, 1);
    P.x = lerp(d.fx, d.tox, p); P.y = lerp(d.fy, d.toy, p);
    if (d.tick <= 0) {
      d.tick = 0.09; sfx.dig(d.hard);
      const host = HOSTS[w.fgAt(d.tx, d.ty)];
      const pal = host && (host.pal || (host.item && ITEMS[host.item] && ITEMS[host.item].pal));
      if (pal) for (let i = 0; i < 2; i++) particle(d.tx * TS + 4 + Math.random() * 8, d.ty * TS + (d.dir === 'down' ? 2 : 4 + Math.random() * 8), (Math.random() - 0.5) * 80, -40 - Math.random() * 60, 0.4, pal[(Math.random() * 3) | 0], 1, 400);
      shake(0.6);
    }
    P.treadT += dt;
    if (p >= 1) finishDrill(G);
    thrust(false);
    P.thrusting = false;
    return;
  }

  const empty = P.energy <= 0;
  const inLiquid = HOSTS[w.fgAt(Math.floor((P.x + P.W / 2) / TS), Math.floor((P.y + P.H / 2) / TS))].liquid;

  // horizontal
  const maxV = 72 * s.moveSpeed * (empty ? 0.35 : 1) * (inLiquid ? 0.5 : 1);
  const acc = P.grounded ? 1200 : 1000;
  let ax = 0;
  if (input.left) { ax -= acc; P.facing = -1; }
  if (input.right) { ax += acc; P.facing = 1; }
  if (ax) P.vx = clamp(P.vx + ax * dt, -maxV, maxV);
  else if (P.grounded) { const f = 900 * dt; P.vx = Math.abs(P.vx) <= f ? 0 : P.vx - Math.sign(P.vx) * f; }
  else P.vx *= Math.pow(0.6, dt);

  // vertical — tuned to feel instant: strong thrust, an "air brake" when falling,
  // a small kick on lift-off, and extra gravity on release so climbs stop crisply
  const wasThrusting = P.thrusting;
  P.thrusting = input.up && !empty;
  if (P.thrusting) {
    const brake = P.vy > 0 ? 2.6 : 1;
    P.vy -= 1650 * s.thrust * brake * dt;
    if (!wasThrusting && P.grounded) P.vy = Math.min(P.vy, -75);
    P.energy = Math.max(0, P.energy - 1.5 * s.thrustCost * s.drain * dt);
    if (Math.random() < 0.6) particle(P.x + 3 + Math.random() * 6, P.y + P.H + 1, (Math.random() - 0.5) * 30, 60 + Math.random() * 60, 0.25, Math.random() < 0.5 ? '#ffe066' : '#ff9a2e', 1, 0);
  }
  thrust(P.thrusting);
  const release = !P.thrusting && P.vy < 0 ? 1.7 : 1;
  P.vy += grav * dt * (inLiquid ? 0.4 : 1) * release;
  P.vy = clamp(P.vy, -175 * Math.max(1, s.thrust * 0.8), inLiquid ? 80 : 460);

  // passive drain
  if (Math.abs(P.vx) > 5) { P.energy = Math.max(0, P.energy - 0.12 * s.drain * dt); P.treadT += dt * Math.abs(P.vx) / 40; }
  P.energy = Math.max(0, P.energy - 0.04 * s.drain * dt);

  const hitX = moveX(G, P.vx * dt);
  const preVy = P.vy;
  const hitY = moveY(G, P.vy * dt);
  if (hitY !== 0) P.vy = 0;
  const wasGrounded = P.grounded;
  P.grounded = onGround(G);
  if (hitY === 1 && !wasGrounded) {
    if (preVy > 300) {
      const dmg = (preVy - 300) * 0.15 * s.fallDmg;
      hurt(G, dmg);
      shake(3);
    } else if (preVy > 120) sfx.land();
  }

  // bounds
  const maxX = w.w * TS - P.W;
  if (P.x < 0) { P.x = 0; P.vx = 0; }
  if (P.x > maxX) { P.x = maxX; P.vx = 0; }
  if (P.y < -30 * TS) { P.y = -30 * TS; P.vy = Math.max(0, P.vy); }

  // drilling starts
  if (P.grounded && !empty) {
    if (input.down) {
      const tx = Math.floor((P.x + P.W / 2) / TS), ty = Math.floor((P.y + P.H + 0.5) / TS);
      tryDrill(G, tx, ty, 'down');
    } else if ((input.right && hitX === 1) || (input.left && hitX === -1)) {
      const row = Math.floor((P.y + P.H - 1) / TS);
      const tx = input.right ? Math.floor((P.x + P.W + 0.5) / TS) : Math.floor((P.x - 0.5) / TS);
      tryDrill(G, tx, row, input.right ? 'right' : 'left');
    }
  } else if (empty && input.down && P.grounded && P.bonkT <= 0) {
    P.bonkT = 1; if (G.ui) G.ui.hint('Battery empty! Use a Teleport Beacon (T) or press E for emergency recall (lose half your cargo).');
  }

  // magma
  if (inLiquid) {
    G.discover('magma');
    hurt(G, 22 * s.heatDmg * dt, true);
    if (Math.random() < 0.3) particle(P.x + Math.random() * 12, P.y, 0, -40, 0.6, '#d8d8e0', 1, -20);
  }

  // depth
  const row = Math.floor((P.y + P.H) / TS);
  if (row > st.stats.deepest && w.id === 'earth') st.stats.deepest = row;
  if (w.id === 'earth' && row >= w.h - 14) G.discover('n_kola');

  // low energy warning
  if (P.energy < s.energyMax * 0.2 && P.y > 0) {
    if (!P.lowWarned) { P.lowWarned = true; if (G.ui) G.ui.hint('Battery low! Head back up to the charging pad.'); sfx.error(); }
  } else if (P.energy > s.energyMax * 0.3) P.lowWarned = false;

  // geologist sparkle
  if (s.geo) {
    P.sparkT -= dt;
    if (P.sparkT <= 0) {
      P.sparkT = 0.12;
      const cx = Math.floor((P.x + 6) / TS), cy = Math.floor((P.y + 6) / TS);
      const x = cx + ((Math.random() * 13) | 0) - 6, y = cy + ((Math.random() * 13) | 0) - 6;
      const o = w.oreAt(x, y);
      if (o) { const pal = ITEMS[ORES[o].item].pal; particle(x * TS + 2 + Math.random() * 12, y * TS + 2 + Math.random() * 12, 0, -6, 0.7, Math.random() < 0.5 ? '#ffffff' : pal[0], 1, 0); }
    }
  }

  // surface: base stuff
  P.near = buildingAt(G);
  const onSurface = P.grounded && Math.abs(P.y + P.H) < 1;
  if (onSurface) {
    const tx = Math.floor((P.x + P.W / 2) / TS);
    const br = w.def.baseRange;
    if (tx >= br[0] && tx <= br[1] && cargoCount(st) > 0) G.unload();
    if (P.near && P.near.kind === 'building' && P.near.b.id === 'pad') {
      if (P.energy < s.energyMax) { P.energy = Math.min(s.energyMax, P.energy + 70 * dt); if (Math.random() < 0.3) particle(P.x + Math.random() * 12, P.y + P.H, 0, -30, 0.5, '#62f6ff', 1, 0); }
    }
  }
  if (consume('action')) {
    if (empty && P.y > 0) { teleportHome(G, true); if (G.ui) G.ui.hint('Emergency recall: half your cargo was dropped.'); }
    else if (P.near) G.interact(P.near);
  }
}

export function hurt(G, dmg, quiet) {
  if (dmg <= 0) return;
  P.hull -= dmg;
  if (!quiet || P.hurtT <= 0) { sfx.hurt(); P.hurtT = 0.5; burst(P.x + 6, P.y + 6, ['#ff6a5a', '#ffd25a'], 6, 60); }
  if (P.hull <= 0) {
    P.hull = 0;
    burst(P.x + 6, P.y + 6, ['#ffe08a', '#f7b538', '#1c1a2c', '#62f6ff'], 40, 150);
    shake(8); sfx.boom();
    G.st.cargo = {};
    P.deadT = 1.6;
    if (G.ui) G.ui.hint('Your robot was wrecked! It rebooted at base — the cargo was lost.');
  }
}
