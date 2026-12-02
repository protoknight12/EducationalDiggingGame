// Voxel world: deterministic generation (layers, pockets, caves, magma, veins, scatter),
// block storage, digging and compact save data. See kb/worldgen.md.
import { T, HOSTS, ORES, O, WORLDS } from '../data/worlds.js';
import { rng, noise2, noise3, hash3 } from '../util.js';

function strHash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

// Re-encode a dug bitmap saved for an older, smaller map into a bigger one whose old area sits
// `off` blocks in from the new edges (used when Earth grew from 64×64 to 96×96).
export function remapDug(str, oldW, oldD, h, newW, newD, off) {
  if (!str || typeof str !== 'string') return str;
  const dug = new Uint8Array(newW * newD * h);
  const parts = str.split(',');
  let i = 0, cur = 0;
  for (let p = 0; p < parts.length; p++) {
    const run = parseInt(parts[p], 36) || 0;
    if (cur) for (let k = i; k < i + run && k < oldW * oldD * h; k++) {
      const x = k % oldW, z = ((k / oldW) | 0) % oldD, y = (k / (oldW * oldD)) | 0;
      dug[(y * newD + z + off) * newW + x + off] = 1;
    }
    i += run; cur = cur ? 0 : 1;
  }
  const out = []; let c = 0, r = 0;
  for (let k = 0; k < dug.length; k++) { if (dug[k] === c) r++; else { out.push(r.toString(36)); c = dug[k]; r = 1; } }
  out.push(r.toString(36));
  return out.join(',');
}

export class World {
  constructor(id, seed, dugStr) {
    const def = WORLDS[id];
    this.def = def; this.id = id;
    this.w = def.w; this.d = def.d; this.h = def.h;
    const n = this.w * this.d * this.h;
    this.host = new Uint8Array(n);
    this.ore = new Uint8Array(n);
    this.dug = new Uint8Array(n);
    this.seed = (seed ^ strHash(id)) >>> 0;
    this.veinOf = {}; // ore id -> vein names it was placed by (for the encyclopedia)
    this.generate();
    this.counts = this.countOres();
    this.applyDug(dugStr);
    this.dirty = {}; // chunk keys needing a re-mesh
    this.version = 0;
  }

  idx(x, y, z) { return (y * this.d + z) * this.w + x; }
  inb(x, y, z) { return x >= 0 && z >= 0 && y >= 0 && x < this.w && z < this.d && y < this.h; }
  hostAt(x, y, z) {
    if (y < 0) return T.AIR;
    if (!this.inb(x, y, z)) return T.CORE;
    return this.host[this.idx(x, y, z)];
  }
  oreAt(x, y, z) { return this.inb(x, y, z) ? this.ore[this.idx(x, y, z)] : 0; }
  solidAt(x, y, z) { const h = this.hostAt(x, y, z); return h !== T.AIR && !HOSTS[h].liquid; }
  opaqueAt(x, y, z) { return this.hostAt(x, y, z) !== T.AIR; }
  hardness(x, y, z) {
    const h = this.hostAt(x, y, z);
    if (h === T.AIR) return 0;
    if (this.isBorder(x, z)) return 99;
    const o = this.oreAt(x, y, z);
    return o ? Math.max(ORES[o].digMohs, HOSTS[h].digMohs >= 99 ? 99 : 0) : HOSTS[h].digMohs;
  }
  dig(x, y, z) {
    if (!this.inb(x, y, z) || this.isBorder(x, z)) return null;
    const i = this.idx(x, y, z);
    if (this.host[i] === T.AIR) return null;
    const res = { host: this.host[i], ore: this.ore[i] };
    this.host[i] = T.AIR; this.ore[i] = 0; this.dug[i] = 1;
    this.touch(x, y, z);
    return res;
  }
  touch(x, y, z) {
    const C = 16;
    const cx = x >> 4, cy = y >> 4, cz = z >> 4;
    const mark = (a, b, c) => { this.dirty[a + ',' + b + ',' + c] = true; };
    mark(cx, cy, cz);
    if ((x & 15) === 0) mark(cx - 1, cy, cz); if ((x & 15) === C - 1) mark(cx + 1, cy, cz);
    if ((y & 15) === 0) mark(cx, cy - 1, cz); if ((y & 15) === C - 1) mark(cx, cy + 1, cz);
    if ((z & 15) === 0) mark(cx, cy, cz - 1); if ((z & 15) === C - 1) mark(cx, cy, cz + 1);
    this.version++;
  }

  // ───────── save data: run-length encoded dug bitmap ─────────
  packDug() {
    const a = this.dug, out = [];
    let cur = 0, run = 0;
    for (let i = 0; i < a.length; i++) {
      if (a[i] === cur) run++;
      else { out.push(run.toString(36)); cur = a[i]; run = 1; }
    }
    out.push(run.toString(36));
    return out.join(',');
  }
  applyDug(str) {
    if (!str || typeof str !== 'string') return;
    const parts = str.split(',');
    let i = 0, cur = 0;
    for (let p = 0; p < parts.length; p++) {
      const run = parseInt(parts[p], 36) || 0;
      if (cur) for (let k = i; k < i + run && k < this.dug.length; k++) {
        const x = k % this.w, z = ((k / this.w) | 0) % this.d;
        if (this.isBorder(x, z)) continue;
        this.dug[k] = 1; this.host[k] = T.AIR; this.ore[k] = 0;
      }
      i += run; cur = cur ? 0 : 1;
    }
  }

  // ───────── generation helpers ─────────
  ellipsoid(cx, cy, cz, rx, ry, rz, fn) {
    const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(this.w - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(this.h - 1, Math.ceil(cy + ry));
    const z0 = Math.max(0, Math.floor(cz - rz)), z1 = Math.min(this.d - 1, Math.ceil(cz + rz));
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dz = (z + 0.5 - cz) / rz;
      const r = dx * dx + dy * dy + dz * dz;
      if (r <= 1) fn(this.idx(x, y, z), x, y, z, r);
    }
  }
  // thin tilted slab: hydrothermal vein filling a crack
  sheet(R, cx, cy, cz, size, fn) {
    // a steep plane: random strike, dip 55–90°
    const strike = R() * Math.PI, dip = (55 + R() * 35) * Math.PI / 180;
    const nx = Math.cos(strike) * Math.sin(dip), nz = Math.sin(strike) * Math.sin(dip), ny = Math.cos(dip);
    const ext = size * 1.6, thick = 0.55 + R() * 0.4, s = (R() * 1e6) | 0;
    const r = Math.ceil(ext + 1);
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(this.h - 1, cy + r); y++)
      for (let z = Math.max(0, Math.floor(cz - r)); z <= Math.min(this.d - 1, cz + r); z++)
        for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(this.w - 1, cx + r); x++) {
          const px = x + 0.5 - cx, py = y + 0.5 - cy, pz = z + 0.5 - cz;
          const dist = px * nx + py * ny + pz * nz;
          const wav = (noise3(x * 0.3, y * 0.3, z * 0.3, s) - 0.5) * 1.2;
          if (Math.abs(dist - wav) > thick) continue;
          const along = Math.sqrt(px * px + py * py + pz * pz - dist * dist);
          if (along > ext * (0.75 + noise3(x * 0.2, y * 0.2, z * 0.2, s + 9) * 0.5)) continue;
          fn(this.idx(x, y, z), x, y, z, along / ext);
        }
  }
  pickWeighted(list, r) {
    let tot = 0;
    for (let i = 0; i < list.length; i++) tot += list[i][1];
    let a = r * tot;
    for (let i = 0; i < list.length; i++) { a -= list[i][1]; if (a <= 0) return list[i][0]; }
    return list[list.length - 1][0];
  }

  placeVeins(R) {
    const self = this, area = this.w * this.d / (64 * 64);
    this.def.veins.forEach(function (v) {
      const count = Math.max(1, Math.round(v.count * area));
      const hostOk = {}; v.hosts.forEach(function (h) { hostOk[h] = true; });
      const ids = v.min.map(function (m) { return [O[m[0].toUpperCase()], m[1]]; });
      ids.forEach(function (m) { const o = m[0]; (self.veinOf[o] = self.veinOf[o] || {})[v.id] = true; });
      const fill = v.fill == null ? 0.88 : v.fill;
      for (let c = 0; c < count; c++) {
        let x = 0, y = 0, z = 0, ok = false;
        for (let t = 0; t < 16 && !ok; t++) {
          x = (R() * self.w) | 0; z = (R() * self.d) | 0; y = v.y[0] + ((R() * (v.y[1] - v.y[0])) | 0);
          ok = self.inb(x, y, z) && hostOk[self.host[self.idx(x, y, z)]];
        }
        if (!ok) continue;
        const size = v.size[0] + R() * (v.size[1] - v.size[0]);
        const salt = (R() * 1e6) | 0;
        const put = function (i, px, py, pz) {
          if (!hostOk[self.host[i]] || self.ore[i]) return;
          if (hash3(px, py, pz, salt) > fill) return;
          self.ore[i] = self.pickWeighted(ids, hash3(px, py, pz, salt + 1));
        };
        if (v.shape === 'sheet') self.sheet(R, x + 0.5, y + 0.5, z + 0.5, size, put);
        else if (v.shape === 'lens') self.ellipsoid(x + 0.5, y + 0.5, z + 0.5, size * 1.7, Math.max(0.8, size * 0.32), size * 1.4, put);
        else self.ellipsoid(x + 0.5, y + 0.5, z + 0.5, size * (0.8 + R() * 0.4), size * (0.7 + R() * 0.4), size * (0.8 + R() * 0.4), put);
      }
    });
    (this.def.scatter || []).forEach(function (s) {
      const oid = O[s.o.toUpperCase()];
      const hostOk = {}; s.hosts.forEach(function (h) { hostOk[h] = true; });
      const salt = strHash(s.o) ^ self.seed;
      (self.veinOf[oid] = self.veinOf[oid] || {})['scatter'] = true;
      for (let y = s.y[0]; y < Math.min(s.y[1], self.h); y++) for (let z = 0; z < self.d; z++) for (let x = 0; x < self.w; x++) {
        const i = self.idx(x, y, z);
        if (!hostOk[self.host[i]] || self.ore[i]) continue;
        if (hash3(x, y, z, salt) * s.n < 1) self.ore[i] = oid;
      }
    });
  }

  // random-walk worm tunnel (caves)
  worm(R, x, y, z, steps, rad, hosts) {
    const ok = {}; hosts.forEach(function (h) { ok[h] = true; });
    let yaw = R() * Math.PI * 2, pitch = (R() - 0.5) * 0.6;
    const self = this;
    for (let s = 0; s < steps; s++) {
      const r = rad * (0.7 + R() * 0.6);
      this.ellipsoid(x, y, z, r, r * 0.8, r, function (i) { if (ok[self.host[i]]) { self.host[i] = T.AIR; self.ore[i] = 0; } });
      yaw += (R() - 0.5) * 0.8; pitch = Math.max(-0.7, Math.min(0.7, pitch + (R() - 0.5) * 0.4));
      x += Math.cos(yaw) * Math.cos(pitch); z += Math.sin(yaw) * Math.cos(pitch); y += Math.sin(pitch) * 0.7;
      if (x < 2 || z < 2 || x > this.w - 3 || z > this.d - 3) yaw += Math.PI;
    }
  }

  generate() {
    const R = rng(this.seed), W = this.w, D = this.d, Hh = this.h, s = this.seed;
    const host = this.host, self = this;
    const setIf = function (hosts, val) { const ok = {}; hosts.forEach(function (h) { ok[h] = true; }); return function (i) { if (ok[host[i]]) host[i] = val; }; };
    const fillCols = function (fn) {
      for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
        const col = fn(x, z);
        for (let y = 0; y < Hh; y++) host[(y * D + z) * W + x] = col(y);
      }
    };
    if (this.id === 'earth') {
      fillCols(function (x, z) {
        const soilD = 4 + ((noise2(x * 0.11, z * 0.11, s) * 4) | 0);
        const granTop = 70 + ((noise2(x * 0.06, z * 0.06, s + 1) * 12) | 0) - 6;
        const basTop = 148 + ((noise2(x * 0.05, z * 0.05, s + 2) * 12) | 0) - 6;
        const bedTop = Hh - 8 + ((noise2(x * 0.2, z * 0.2, s + 3) * 3) | 0);
        return function (y) {
          if (y < soilD) return T.SOIL;
          if (y < granTop) return noise3(x * 0.06, y * 0.16, z * 0.06, s + 4) > 0.6 ? T.SANDST : T.LIME;
          if (y < basTop) return T.GRANITE;
          if (y < bedTop) return T.BASALT;
          return T.PERID;
        };
      });
      const sed = [T.SOIL, T.LIME, T.SANDST];
      // clay + sand pockets (more near the base so the first trip always works)
      const bx = this.def.spawn[0], bz = this.def.spawn[1];
      this.ellipsoid(bx + 3, 3, bz + 6, 3, 1.6, 3, setIf(sed, T.CLAY));
      this.ellipsoid(bx - 4, 4, bz + 8, 2.6, 1.6, 2.6, setIf(sed, T.SAND));
      for (let i = 0; i < 70; i++) this.ellipsoid(R() * W, 1 + R() * 14, R() * D, 1.5 + R() * 2.5, 1 + R() * 1.4, 1.5 + R() * 2.5, setIf(sed, T.CLAY));
      for (let i = 0; i < 70; i++) this.ellipsoid(R() * W, 1 + R() * 32, R() * D, 1.5 + R() * 2.5, 1 + R() * 1.4, 1.5 + R() * 2.5, setIf(sed, T.SAND));
      // kimberlite pipes: narrow vertical carrots
      for (let p = 0; p < 4; p++) {
        let px = 8 + R() * (W - 16), pz = 8 + R() * (D - 16);
        const top = 186 + ((R() * 14) | 0);
        for (let y = top; y < Hh; y++) {
          const rad = 1.3 + noise2(y * 0.15, p, s + 7) * 2.2 + (y - top) * 0.01;
          px += (R() - 0.5) * 0.5; pz += (R() - 0.5) * 0.5;
          for (let z = Math.floor(pz - rad); z <= pz + rad; z++) for (let x = Math.floor(px - rad); x <= px + rad; x++) {
            if (!this.inb(x, y, z)) continue;
            const dx = x + 0.5 - px, dz = z + 0.5 - pz;
            const i = this.idx(x, y, z);
            if (dx * dx + dz * dz <= rad * rad && host[i] === T.BASALT) host[i] = T.KIMB;
          }
        }
      }
      // ores before caves, so cave walls show ore
      this.placeVeins(R);
      // starter ore right next to the base
      this.force(R, 'malachite', bx + 5, 2, bz + 4, sed.concat([T.CLAY]));
      this.force(R, 'coal', bx + 1, 2, bz + 7, sed.concat([T.CLAY]));
      this.force(R, 'coal', bx + 9, 3, bz + 6, sed.concat([T.CLAY]));
      this.force(R, 'cassiterite', bx - 4, 4, bz + 8, [T.SAND]);
      // caves
      for (let i = 0; i < 16; i++) this.worm(R, 4 + R() * (W - 8), 20 + R() * (Hh - 40), 4 + R() * (D - 8), 25 + ((R() * 40) | 0), 1.4 + R() * 1.1, [T.LIME, T.SANDST, T.GRANITE, T.BASALT]);
      // magma pockets, more common deeper
      for (let i = 0; i < 60; i++) {
        const y = 168 + (((Hh - 12 - 168) * Math.sqrt(R())) | 0);
        this.ellipsoid(R() * W, y, R() * D, 1 + R() * 2, 0.8 + R() * 1.2, 1 + R() * 2, function (j) { if (host[j] === T.BASALT || host[j] === T.KIMB || host[j] === T.GRANITE) { host[j] = T.MAGMA; self.ore[j] = 0; } });
      }
    } else if (this.id === 'moon') {
      fillCols(function (x, z) {
        const reg = 16 + ((noise2(x * 0.12, z * 0.12, s) * 6) | 0), bas = 66 + ((noise2(x * 0.07, z * 0.07, s + 1) * 10) | 0);
        return function (y) { return y < reg ? T.REGO : y < bas ? T.BASALT : y < Hh - 6 ? T.ANORTH : T.CORE; };
      });
      this.placeVeins(R);
      const bx = this.def.spawn[0], bz = this.def.spawn[1];
      this.force(R, 'he3', bx + 3, 2, bz + 5, [T.REGO]); this.force(R, 'he3', bx - 3, 3, bz + 6, [T.REGO]);
      for (let i = 0; i < 6; i++) this.worm(R, 4 + R() * (W - 8), 24 + R() * 80, 4 + R() * (D - 8), 20 + ((R() * 20) | 0), 1.6, [T.BASALT, T.ANORTH]);
    } else {
      fillCols(function () { return function (y) { return y < Hh - 5 ? T.CHOND : T.CORE; }; });
      this.placeVeins(R);
      const bx = this.def.spawn[0], bz = this.def.spawn[1];
      this.force(R, 'platinum', bx + 3, 3, bz + 5, [T.CHOND]); this.force(R, 'kamacite', bx - 2, 2, bz + 5, [T.CHOND]);
      for (let i = 0; i < 12; i++) this.worm(R, 4 + R() * (W - 8), 8 + R() * 72, 4 + R() * (D - 8), 20 + ((R() * 25) | 0), 1.8, [T.CHOND]);
    }
    // base foundation: unbreakable pad under the buildings, so the base can't be undermined
    const b = this.def.base;
    for (let z = b[1]; z <= b[3]; z++) for (let x = b[0]; x <= b[2]; x++) {
      const i = this.idx(x, 0, z);
      host[i] = T.PAD; this.ore[i] = 0;
    }
    // world border (Minecraft-style): the outermost ring of columns can't be dug, so a hole at the edge
    // always shows a rock wall instead of looking out into nothing. Re-fill any cave that cut into it.
    for (let y = 1; y < Hh; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      if (!this.isBorder(x, z)) continue;
      const i = this.idx(x, y, z);
      if (host[i] !== T.AIR && !HOSTS[host[i]].liquid) continue;
      const ix = Math.min(W - 2, Math.max(1, x)), iz = Math.min(D - 2, Math.max(1, z));
      let fill = T.AIR;
      for (let k = 0; k < 6 && fill === T.AIR; k++) {
        const yy = Math.min(Hh - 1, y + k);
        const hh = host[this.idx(ix, yy, iz)];
        if (hh !== T.AIR && !HOSTS[hh].liquid) fill = hh;
      }
      host[i] = fill === T.AIR ? T.CORE : fill; this.ore[i] = 0;
    }
  }
  isBorder(x, z) { return x === 0 || z === 0 || x === this.w - 1 || z === this.d - 1; }
  force(R, key, x, y, z, hosts) {
    const oid = O[key.toUpperCase()], self = this;
    const ok = {}; hosts.forEach(function (h) { ok[h] = true; });
    this.ellipsoid(x + 0.5, y + 0.5, z + 0.5, 1.6, 1.2, 1.6, function (i) { if (ok[self.host[i]]) self.ore[i] = oid; });
  }

  countOres() {
    const c = {};
    let solid = 0;
    for (let i = 0; i < this.ore.length; i++) {
      const h = this.host[i];
      if (h === T.AIR || HOSTS[h].digMohs >= 99) continue;
      solid++;
      const o = this.ore[i];
      if (o) c[o] = (c[o] || 0) + 1;
    }
    c.solid = solid;
    return c;
  }
  // "1 in N" rarity of an ore item in this world (null if absent)
  rarity(item) {
    const o = O[item.toUpperCase()];
    if (!o || !this.counts[o]) return null;
    return Math.max(1, Math.round(this.counts.solid / this.counts[o]));
  }
}
