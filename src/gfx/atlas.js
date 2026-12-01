// Block texture atlas for the 3D renderer. 16×16 pixel tiles (from tiles.js) packed into
// one 512×512 canvas; host+ore combos are added lazily the first time a chunk needs them.
// See kb/rendering.md.
import { canvas, rect, px, shade } from './pixel.js';
import { hostTex, oreTex, grassTex, VARIANTS } from './tiles.js';
import { hash2 } from '../util.js';

export const ATLAS = 512, TILE = 16, PER = ATLAS / TILE;
const cv = canvas(ATLAS, ATLAS);
const ctx = cv.getContext('2d');
const slots = {};
let next = 0;
let tex = null;      // THREE texture, set by the renderer
export function atlasCanvas() { return cv; }
export function bindAtlasTexture(t) { tex = t; }

function alloc(key, draw) {
  if (slots[key] != null) return slots[key];
  if (next >= PER * PER) return 0; // full: reuse the first slot
  const s = next++;
  const x = (s % PER) * TILE, y = Math.floor(s / PER) * TILE;
  ctx.clearRect(x, y, TILE, TILE);
  ctx.save(); ctx.translate(x, y); draw(ctx); ctx.restore();
  slots[key] = s;
  if (tex) tex.needsUpdate = true;
  return s;
}

// host rock with an optional ore overlay
export function blockSlot(host, ore, v) {
  return alloc(host + ':' + ore + ':' + v, function (c) {
    c.drawImage(hostTex[host][v % VARIANTS], 0, 0);
    if (ore && oreTex[ore]) c.drawImage(oreTex[ore][v & 1], 0, 0);
  });
}

// surface soil gets grass: a green top and a soil side with a grassy fringe
export function grassTopSlot(v) {
  return alloc('gt' + v, function (c) {
    rect(c, 0, 0, 16, 16, '#4fb83f');
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const r = hash2(x + v * 31, y, 91);
      if (r < 0.18) px(c, x, y, '#3e9a3a'); else if (r > 0.86) px(c, x, y, '#7ed957'); else if (r > 0.97) px(c, x, y, '#9ff07a');
    }
    if (v === 1) { px(c, 4, 6, '#ffe066'); px(c, 11, 12, '#ff8ab0'); }
  });
}
export function grassSideSlot(host, v) {
  return alloc('gs' + host + ':' + v, function (c) {
    c.drawImage(hostTex[host][v % VARIANTS], 0, 0);
    c.drawImage(grassTex[v % VARIANTS], 0, 0);
  });
}

// uv rect for a slot, inset half a texel to avoid bleeding with nearest filtering
export function slotUV(s) {
  const x = (s % PER) * TILE, y = Math.floor(s / PER) * TILE;
  const e = 0.5;
  return [(x + e) / ATLAS, (y + e) / ATLAS, (x + TILE - e) / ATLAS, (y + TILE - e) / ATLAS];
}

// crack overlay stages (transparent), drawn over the block being drilled
export function crackCanvases() {
  const out = [];
  for (let k = 0; k < 5; k++) {
    const c = canvas(16, 16), g = c.getContext('2d');
    const n = 2 + k * 3;
    for (let i = 0; i < n; i++) {
      let x = (hash2(i, 1, 5) * 16) | 0, y = (hash2(1, i, 5) * 16) | 0;
      const len = 3 + k * 2;
      for (let j = 0; j < len; j++) {
        px(g, x & 15, y & 15, 'rgba(10,8,20,0.85)');
        if (j % 2) px(g, (x + 1) & 15, y & 15, 'rgba(255,255,255,0.25)');
        x += hash2(i, j, 7) < 0.5 ? 1 : -1; y += hash2(j, i, 8) < 0.6 ? 1 : 0;
      }
    }
    out.push(c);
  }
  return out;
}

// big repeating ground texture for the land outside the playable square
export function groundCanvas(kind) {
  const c = canvas(64, 64), g = c.getContext('2d');
  const base = kind === 'earth' ? '#4fb83f' : kind === 'moon' ? '#a6a6ad' : '#6b5f50';
  const dk = shade(base, -0.18), lt = shade(base, 0.2);
  rect(g, 0, 0, 64, 64, base);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const r = hash2(x, y, kind.length * 13);
    if (r < 0.16) px(g, x, y, dk); else if (r > 0.9) px(g, x, y, lt);
  }
  if (kind !== 'earth') for (let i = 0; i < 5; i++) {
    const x = (hash2(i, 3, 2) * 56) | 0, y = (hash2(3, i, 2) * 56) | 0, r = 2 + ((hash2(i, i, 4) * 4) | 0);
    g.fillStyle = dk; g.beginPath(); g.arc(x + 4, y + 4, r, 0, 6.3); g.fill();
    g.fillStyle = lt; g.fillRect(x + 4 - r, y + 4 + r - 1, r * 2, 1);
  }
  return c;
}
