// World generation + tile storage + chunk-cached rendering.
import { T, HOSTS, ORES, O, WORLDS } from '../data/worlds.js';
import { rng, noise1, noise2, hash2 } from '../util.js';
import { hostTex, wallTex, oreTex, grassTex, rimTex, VARIANTS, TS } from '../gfx/tiles.js';
import { canvas } from '../gfx/pixel.js';
import { unpackBits, packBits } from './state.js';

export const CH = 16; // chunk size in tiles
const CHUNK_LIMIT = 36;

function strHash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

export class World {
  constructor(id, seed, dugB64) {
    const def = WORLDS[id];
    this.def = def; this.id = id; this.w = def.w; this.h = def.h;
    const n = this.w * this.h;
    this.fg = new Uint8Array(n); this.ore = new Uint8Array(n); this.wall = new Uint8Array(n); this.dug = new Uint8Array(n);
    this.seed = (seed ^ strHash(id)) >>> 0;
    this.protect = {};
    this.generate();
    const dug = unpackBits(dugB64, n);
    for (let i = 0; i < n; i++) if (dug[i]) { this.dug[i] = 1; this.fg[i] = 0; this.ore[i] = 0; }
    this.chunks = {}; this.order = [];
    def.buildings.forEach(b => { for (let x = b.x; x < b.x + b.w; x++) this.protect[x] = true; });
    def.trees.forEach(t => { this.protect[t.x] = true; });
  }

  idx(x, y) { return y * this.w + x; }
  inb(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  fgAt(x, y) {
    if (y < 0) return T.AIR;
    if (x < 0 || x >= this.w || y >= this.h) return T.CORE;
    return this.fg[y * this.w + x];
  }
  solidAt(x, y) { const f = this.fgAt(x, y); return f !== T.AIR && !HOSTS[f].liquid; }
  oreAt(x, y) { return this.inb(x, y) ? this.ore[y * this.w + x] : 0; }
  hardness(x, y) {
    const f = this.fgAt(x, y);
    if (f === T.AIR) return 0;
    if (y === 0 && this.protect[x]) return 99;
    const o = this.oreAt(x, y);
    return o ? ORES[o].digMohs : HOSTS[f].digMohs;
  }
  dig(x, y) {
    if (!this.inb(x, y)) return null;
    const i = this.idx(x, y);
    const res = { host: this.fg[i], ore: this.ore[i] };
    this.fg[i] = 0; this.ore[i] = 0; this.dug[i] = 1;
    this.invalidate(x, y);
    return res;
  }
  packDug() { return packBits(this.dug); }

  // ───────── generation ─────────
  blob(R, x, y, size, fn, lens) {
    for (let k = 0; k < size; k++) {
      if (this.inb(x, y)) fn(this.idx(x, y), x, y);
      if (lens) { x += R() < 0.5 ? -1 : 1; if (R() < 0.25) y += R() < 0.5 ? -1 : 1; }
      else { const d = (R() * 4) | 0; if (d === 0) x++; else if (d === 1) x--; else if (d === 2) y++; else y--; }
    }
  }
  placeOres(R, specs) {
    const self = this;
    specs.forEach(function (sp) {
      const oid = O[sp.o.toUpperCase()];
      const count = Math.max(1, Math.round(sp.d * (sp.y[1] - sp.y[0]) / 100 * self.w / 64));
      for (let c = 0; c < count; c++) {
        let x = 0, y = 0, ok = false;
        for (let t = 0; t < 14 && !ok; t++) {
          x = (R() * self.w) | 0; y = sp.y[0] + ((R() * (sp.y[1] - sp.y[0])) | 0);
          const i = self.idx(x, y);
          ok = self.inb(x, y) && sp.hosts.indexOf(self.fg[i]) >= 0 && !self.ore[i];
        }
        if (!ok) continue;
        const size = sp.s[0] + ((R() * (sp.s[1] - sp.s[0] + 1)) | 0);
        self.blob(R, x, y, size, function (i) { if (sp.hosts.indexOf(self.fg[i]) >= 0 && !self.ore[i]) self.ore[i] = oid; }, sp.lens);
      }
    });
  }
  generate() {
    const R = rng(this.seed), w = this.w, h = this.h, s = this.seed;
    const fg = this.fg, self = this;
    const setHost = function (hosts, val) { return function (i) { if (hosts.indexOf(fg[i]) >= 0) fg[i] = val; }; };
    if (this.id === 'earth') {
      const soilD = [], granTop = [], basTop = [], bedTop = [];
      for (let x = 0; x < w; x++) {
        soilD[x] = 5 + ((noise1(x * 0.13, s) * 4) | 0);
        granTop[x] = 70 + ((noise1(x * 0.07, s + 1) * 12) | 0);
        basTop[x] = 148 + ((noise1(x * 0.06, s + 2) * 12) | 0);
        bedTop[x] = h - 8 + ((noise1(x * 0.2, s + 3) * 3) | 0);
      }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let t;
        if (y < soilD[x]) t = T.SOIL;
        else if (y < granTop[x]) t = noise2(x * 0.06, y * 0.16, s + 4) > 0.58 ? T.SANDST : T.LIME;
        else if (y < basTop[x]) t = T.GRANITE;
        else if (y < bedTop[x]) t = T.BASALT;
        else t = T.PERID;
        fg[y * w + x] = t;
      }
      const sed = [T.SOIL, T.LIME, T.SANDST];
      // starter pockets near base so the first trip always works
      this.blob(R, 9, 3, 9, setHost(sed, T.CLAY));
      this.blob(R, 16, 4, 9, setHost(sed, T.CLAY));
      this.blob(R, 13, 6, 8, setHost(sed, T.SAND));
      for (let i = 0; i < 26; i++) this.blob(R, (R() * w) | 0, 1 + ((R() * 15) | 0), 4 + ((R() * 6) | 0), setHost(sed, T.CLAY));
      for (let i = 0; i < 26; i++) this.blob(R, (R() * w) | 0, 1 + ((R() * 33) | 0), 4 + ((R() * 7) | 0), setHost(sed, T.SAND));
      // kimberlite pipes
      for (let p = 0; p < 3; p++) {
        let px = 6 + ((R() * (w - 12)) | 0);
        const top = 192 + ((R() * 12) | 0);
        for (let y = top; y < h; y++) {
          const half = 1 + ((noise1(y * 0.2, s + p * 7) * 2.6) | 0);
          if (R() < 0.15) px += R() < 0.5 ? -1 : 1;
          for (let x = px - half; x <= px + half; x++) {
            if (x < 0 || x >= w) continue;
            const i = y * w + x;
            if (fg[i] === T.BASALT) fg[i] = T.KIMB;
          }
        }
      }
      // walls = original host (before caves are carved)
      for (let i = 0; i < fg.length; i++) this.wall[i] = fg[i];
      // caves
      for (let i = 0; i < 16; i++) this.blob(R, (R() * w) | 0, 18 + ((R() * 220) | 0), 8 + ((R() * 14) | 0), setHost([T.LIME, T.SANDST, T.GRANITE, T.BASALT], T.AIR), false);
      // magma, more common deeper
      for (let i = 0; i < 40; i++) {
        const y = 168 + (((h - 10 - 168) * Math.sqrt(R())) | 0);
        this.blob(R, (R() * w) | 0, y, 3 + ((R() * 6) | 0), setHost([T.BASALT, T.KIMB, T.GRANITE], T.MAGMA));
      }
      // ores
      this.placeOres(R, this.def.ores);
      for (let i = 0; i < fg.length; i++) if (fg[i] === T.KIMB && R() < 0.07) this.ore[i] = O.DIAMOND;
      // starter ore near base
      this.forceOre(R, 'malachite', 11, 3, T.SOIL); this.forceOre(R, 'coal', 18, 3, T.SOIL); this.forceOre(R, 'coal', 7, 4, T.SOIL);
    } else if (this.id === 'moon') {
      for (let x = 0; x < w; x++) {
        const reg = 16 + ((noise1(x * 0.15, s) * 6) | 0), bas = 66 + ((noise1(x * 0.08, s + 1) * 10) | 0);
        for (let y = 0; y < h; y++) {
          fg[y * w + x] = y < reg ? T.REGO : y < bas ? T.BASALT : y < h - 6 ? T.ANORTH : T.CORE;
        }
      }
      for (let i = 0; i < fg.length; i++) this.wall[i] = fg[i];
      for (let i = 0; i < 6; i++) this.blob(R, (R() * w) | 0, 24 + ((R() * 80) | 0), 8 + ((R() * 10) | 0), setHost([T.BASALT, T.ANORTH], T.AIR));
      this.placeOres(R, this.def.ores);
      this.forceOre(R, 'he3', 22, 2, T.REGO); this.forceOre(R, 'he3', 18, 4, T.REGO);
    } else {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) fg[y * w + x] = y < h - 5 ? T.CHOND : T.CORE;
      for (let i = 0; i < fg.length; i++) this.wall[i] = fg[i];
      for (let i = 0; i < 12; i++) this.blob(R, (R() * w) | 0, 8 + ((R() * 72) | 0), 8 + ((R() * 14) | 0), setHost([T.CHOND], T.AIR));
      this.placeOres(R, this.def.ores);
      this.forceOre(R, 'platinum', 19, 3, T.CHOND); this.forceOre(R, 'kamacite', 16, 2, T.CHOND);
    }
    void self;
  }
  forceOre(R, key, x, y, host) {
    const oid = O[key.toUpperCase()];
    const self = this;
    this.blob(R, x, y, 3, function (i) { if (self.fg[i] === host || self.fg[i] === T.CLAY || self.fg[i] === T.SAND) self.ore[i] = oid; });
  }

  // ───────── rendering ─────────
  invalidate(x, y) {
    const cx = Math.floor(x / CH), cy = Math.floor(y / CH);
    const tx = x - cx * CH, ty = y - cy * CH;
    this.dropChunk(cx, cy);
    if (tx === 0) this.dropChunk(cx - 1, cy);
    if (tx === CH - 1) this.dropChunk(cx + 1, cy);
    if (ty === 0) this.dropChunk(cx, cy - 1);
    if (ty === CH - 1) this.dropChunk(cx, cy + 1);
  }
  dropChunk(cx, cy) { const k = cx + ',' + cy; if (this.chunks[k]) this.chunks[k].dirty = true; }
  invalidateAll() { for (const k in this.chunks) this.chunks[k].dirty = true; }

  chunk(cx, cy) {
    const k = cx + ',' + cy;
    let c = this.chunks[k];
    if (c && !c.dirty) return c.cv;
    if (!c) {
      c = { cv: canvas(CH * TS, CH * TS), dirty: true };
      this.chunks[k] = c; this.order.push(k);
      if (this.order.length > CHUNK_LIMIT) {
        const old = this.order.shift();
        if (old !== k) delete this.chunks[old];
      }
    }
    this.renderChunk(c.cv, cx, cy);
    c.dirty = false;
    return c.cv;
  }

  renderChunk(cv, cx, cy) {
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    const earth = this.id === 'earth';
    for (let ty = 0; ty < CH; ty++) for (let tx = 0; tx < CH; tx++) {
      const x = cx * CH + tx, y = cy * CH + ty;
      if (!this.inb(x, y)) continue;
      const i = y * this.w + x, f = this.fg[i];
      const v = (hash2(x, y, 7) * VARIANTS) | 0;
      const px = tx * TS, py = ty * TS;
      if (f) {
        ctx.drawImage(hostTex[f][v], px, py);
        const o = this.ore[i];
        if (o) ctx.drawImage(oreTex[o][v & 1], px, py);
        if (HOSTS[f].liquid) continue;
        const up = this.solidAt(x, y - 1), dn = this.solidAt(x, y + 1), lf = this.solidAt(x - 1, y), rt = this.solidAt(x + 1, y);
        if (!up) {
          if (earth && y <= 1 && f === T.SOIL && this.fgAt(x, y - 1) === T.AIR && y === 0) ctx.drawImage(grassTex[v], px, py - 1);
          else if (y === 0) ctx.drawImage(rimTex[v], px, py);
          else { ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(px, py, TS, 1); }
        }
        ctx.fillStyle = 'rgba(8,6,20,0.45)';
        if (!dn) ctx.fillRect(px, py + TS - 2, TS, 2);
        if (!lf) ctx.fillRect(px, py, 1, TS);
        if (!rt) ctx.fillRect(px + TS - 1, py, 1, TS);
      } else if (this.wall[i]) {
        ctx.drawImage(wallTex[this.wall[i]][v], px, py);
        ctx.fillStyle = 'rgba(4,2,12,0.45)';
        if (this.solidAt(x, y - 1)) { ctx.fillRect(px, py, TS, 3); ctx.fillRect(px, py + 3, TS, 1); }
        if (this.solidAt(x - 1, y)) ctx.fillRect(px, py, 2, TS);
        if (this.solidAt(x + 1, y)) ctx.fillRect(px + TS - 2, py, 2, TS);
      }
    }
  }
}
