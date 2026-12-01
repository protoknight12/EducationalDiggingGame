// Procedural 16x16 pixel textures for host rocks, cave walls and ore overlays.
import { canvas, px, rect, shade, mix } from './pixel.js';
import { HOSTS, ORES } from '../data/worlds.js';
import { ITEMS } from '../data/items.js';
import { hash2 } from '../util.js';

export const TS = 16;
export const VARIANTS = 4;
export const hostTex = [];   // [hostId][variant]
export const wallTex = [];   // darkened background version
export const oreTex = [];    // [oreId][variant] transparent overlay
export const grassTex = [];
export const rimTex = [];    // moon / asteroid surface rim

function palOf(host) {
  if (host.pal) return host.pal;
  return ITEMS[host.item].pal;
}

function R(x, y, s) { return hash2(x, y, s); }

// ── texture helpers ──
// Value noise that wraps every 16 px so tiles repeat seamlessly. cell = 2, 4 or 8.
function tnoise(x, y, seed, cell) {
  const n = 16 / cell;
  const gx = x / cell, gy = y / cell;
  const ix = Math.floor(gx), iy = Math.floor(gy);
  const fx = gx - ix, fy = gy - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = R(ix % n, iy % n, seed), b = R((ix + 1) % n, iy % n, seed);
  const c = R(ix % n, (iy + 1) % n, seed), d = R((ix + 1) % n, (iy + 1) % n, seed);
  return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
}
// 2-octave fractal noise in 0..1
function fnoise(x, y, seed) { return tnoise(x, y, seed, 8) * 0.6 + tnoise(x, y, seed + 11, 4) * 0.3 + tnoise(x, y, seed + 23, 2) * 0.1; }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// map v (0..1) onto a light→dark colour ramp with 4×4 ordered dithering between steps
function ramp(v, cols, x, y, dith) {
  const t = Math.max(0, Math.min(0.999, v)) * cols.length;
  let i = Math.floor(t);
  const f = t - i, th = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  if (f > 0.5 + (th - 0.5) * (dith == null ? 0.6 : dith)) i++;
  return cols[Math.min(cols.length - 1, i)];
}
function fillNoise(ctx, cols, seed, bias, contrast) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = 0.5 + (fnoise(x, y, seed) - 0.5) * (contrast || 1.6) + (bias || 0);
    px(ctx, x, y, ramp(v, cols, x, y));
  }
}
// pebble with a lit top-left and a shadowed bottom-right
function pebble(ctx, x, y, w, h, c, hi, sh) {
  rect(ctx, x, y, w, h, c);
  rect(ctx, x, y, w, 1, hi); px(ctx, x, y + 1, hi);
  rect(ctx, x + 1, y + h, w, 1, sh); rect(ctx, x + w, y + 1, 1, h, sh);
}
// jagged dark crack with a light lip under it
function crack(ctx, x, y, len, dk, lip, seed) {
  for (let j = 0; j < len; j++) {
    if (x > 14 || y > 14 || y < 1) break;
    px(ctx, x, y, dk);
    if (lip) px(ctx, x, y + 1, lip);
    if (R(j, 1, seed) < 0.55) x++; else y++;
    if (R(j, 2, seed) < 0.2) y--;
  }
}

// ns = noise seed shared by every variant of a rock (so edges match and the texture flows
// across neighbouring blocks); seed = per-variant seed, only for small features kept off the edges.
function drawHost(ctx, style, pal, ns, seed) {
  const [hi, li, mi, dk] = pal;
  const M = function (r, span) { return 1 + ((r * (span || 13)) | 0); };   // feature position inside the 1px margin
  const deep = shade(dk, -0.35);
  let x, y, r, i;
  switch (style) {
    case 'soil':
      fillNoise(ctx, [li, mi, shade(mi, -0.12), dk], ns, 0.05);
      for (i = 0; i < 4; i++) {
        x = M(R(i, 99, seed), 12); y = M(R(99, i, seed), 12);
        if (i < 2) pebble(ctx, x, y, 2, 1, mix(li, '#a0a0a0', 0.35), hi, deep);
        else { px(ctx, x, y, deep); px(ctx, x + 1, y, dk); }   // root / burrow specks
      }
      break;
    case 'clay':
      for (y = 0; y < 16; y++) {
        const band = Math.sin((y + R(0, 0, ns) * 6) * 0.9) * 0.18;
        for (x = 0; x < 16; x++) {
          const v = 0.42 + band + (tnoise(x, y, ns, 4) - 0.5) * 0.7;
          px(ctx, x, y, ramp(v, [hi, li, mi, dk], x, y, 0.4));
        }
      }
      // smooth clay: a couple of shiny smears and drying cracks
      for (i = 0; i < 2; i++) { x = M(R(i, 5, seed), 11); y = M(R(5, i, seed)); rect(ctx, x, y, 3, 1, hi); }
      crack(ctx, M(R(7, 7, seed), 8), M(R(8, 8, seed), 8), 4, dk, null, seed);
      break;
    case 'sand':
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        // ripples + grain
        const rip = Math.sin((x * 0.5 + y * 1.3 + tnoise(x, y, ns, 8) * 4)) * 0.16;
        const v = 0.4 + rip + (R(x, y, ns) - 0.5) * 0.45;
        px(ctx, x, y, ramp(v, [hi, li, mi, dk], x, y, 0.3));
      }
      break;
    case 'layered': {
      // sedimentary strata: horizontal beds of varying thickness, wavy contacts
      const off = (R(1, 1, ns) * 16) | 0;
      const bedCol = [li, shade(li, -0.06), mi, li, shade(mi, 0.12)];
      for (x = 0; x < 16; x++) {
        const wob = Math.round((tnoise(x, 0, ns + 5, 8) - 0.5) * 2);
        for (y = 0; y < 16; y++) {
          const yy = (y + off + wob + 32) % 16;
          const bed = yy < 4 ? 0 : yy < 6 ? 1 : yy < 7 ? 2 : yy < 12 ? 3 : yy < 15 ? 4 : 2;
          const base = bedCol[bed];
          const n = tnoise(x, y, ns + 9, 2);
          let c = base;
          if (yy === 6 || yy === 15) c = dk;           // bedding planes
          else if (n > 0.86) c = hi; else if (n < 0.14) c = mi;
          px(ctx, x, y, c);
        }
      }
      // fossil shell fragment or pore
      x = M(R(3, 3, seed), 11); y = M(R(4, 4, seed), 12);
      px(ctx, x, y, hi); px(ctx, x + 1, y, hi); px(ctx, x + 2, y + 1, dk); px(ctx, x, y + 1, dk);
      break;
    }
    case 'granite':
      // coarse interlocking crystals: pink/grey feldspar mass + black biotite + white quartz
      fillNoise(ctx, [hi, li, mi, shade(mi, -0.1)], ns, 0, 1.2);
      for (i = 0; i < 9; i++) {
        x = M(R(i, 40, seed), 12); y = M(R(40, i, seed), 12);
        const q = R(i, 41, seed);
        if (q < 0.45) { px(ctx, x, y, '#231c22'); px(ctx, (x + 1) , y, '#3a3036'); if (q < 0.2) px(ctx, x, (y + 1) , '#231c22'); }
        else if (q < 0.8) { px(ctx, x, y, '#f6f2f0'); px(ctx, x, (y + 1) , '#d6d0d2'); }
        else { rect(ctx, x, y, 2, 2, shade(li, 0.15)); }
      }
      break;
    case 'basalt':
      fillNoise(ctx, [li, mi, dk, deep], ns, 0.05, 1.3);
      // vesicles (gas bubbles) with a lit lower rim
      for (i = 0; i < 4; i++) {
        x = M(R(i, 50, seed), 12); y = M(R(50, i, seed), 11);
        const w = i === 0 ? 2 : 1;
        rect(ctx, x, y, w, w, shade(deep, -0.4)); rect(ctx, x, y + w, w, 1, li);
      }
      break;
    case 'kimberlite':
      fillNoise(ctx, [li, mi, dk, deep], ns, 0, 1.4);
      // breccia: angular clasts of other rocks + olivine green specks
      for (i = 0; i < 4; i++) {
        x = M(R(i, 70, seed), 10); y = M(R(70, i, seed), 11);
        const c = ['#8f8a80', '#5d6a55', '#b0a088', li][i];
        rect(ctx, x, y, 3, 2, c); px(ctx, x + 3, y + 1, c); px(ctx, x, y, shade(c, 0.3));
        rect(ctx, x + 1, y + 2, 3, 1, deep);
      }
      for (i = 0; i < 4; i++) px(ctx, M(R(i, 73, seed), 14), M(R(73, i, seed), 14), '#9fd85a');
      break;
    case 'bedrock':
      fillNoise(ctx, [li, mi, dk, deep], ns, 0.1, 2.0);
      for (i = 0; i < 3; i++) crack(ctx, M(R(i, 9, seed), 7), M(R(9, i, seed), 7), 5, shade(deep, -0.5), null, seed + i);
      break;
    case 'magma':
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        const v = tnoise(x, y, ns, 8) * 0.55 + tnoise(x, y, ns + 4, 4) * 0.45;
        // bright channels where noise ≈ 0.5, cooled crust elsewhere
        const ch = 1 - Math.abs(v - 0.5) * 4;
        px(ctx, x, y, ch > 0.6 ? hi : ch > 0.25 ? li : ch > -0.2 ? mi : dk);
      }
      break;
    case 'regolith':
      fillNoise(ctx, [hi, li, mi, dk], ns, -0.05, 1.3);
      // micro-crater
      x = 3 + (R(5, 5, seed) * 9) | 0; y = 3 + (R(6, 6, seed) * 9) | 0;
      rect(ctx, x, y, 3, 2, mi); px(ctx, x, y, dk); px(ctx, x + 1, y, dk); px(ctx, x - 1, y + 1, dk);
      px(ctx, x + 3, y + 1, hi); px(ctx, x + 1, y + 2, hi); px(ctx, x + 2, y + 2, hi);
      break;
    case 'anorthite':
      rect(ctx, 0, 0, 16, 16, li);
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        r = R(x, y, ns);
        // lath-shaped plagioclase crystals at a slant
        const d = (x + y * 2 + ((tnoise(x, y, ns, 4) * 6) | 0)) % 7;
        if (d === 0) px(ctx, x, y, mi); else if (d === 1 && r > 0.5) px(ctx, x, y, hi); else if (r < 0.05) px(ctx, x, y, dk);
      }
      break;
    case 'chondrite':
      fillNoise(ctx, [li, mi, dk, deep], ns, 0, 1.3);
      for (i = 0; i < 4; i++) {
        x = M(R(i, 33, seed), 11); y = M(R(33, i, seed), 11);
        // round chondrules with a rim
        px(ctx, x + 1, y, dk); px(ctx, x, y + 1, dk); px(ctx, x + 2, y + 1, li); px(ctx, x + 1, y + 2, li); px(ctx, x + 1, y + 1, hi);
      }
      // metal flecks
      for (i = 0; i < 3; i++) px(ctx, M(R(i, 34, seed), 14), M(R(34, i, seed), 14), '#e4e8f0');
      break;
    case 'concrete':
      fillNoise(ctx, [hi, li, li, mi], ns, -0.1, 0.7);
      rect(ctx, 0, 0, 16, 1, hi); rect(ctx, 0, 0, 1, 16, hi);
      rect(ctx, 0, 15, 16, 1, dk); rect(ctx, 15, 0, 1, 16, dk);
      for (x = 1; x < 15; x += 4) { px(ctx, x, 1, '#ffd84a'); px(ctx, x + 1, 1, '#ffd84a'); px(ctx, x, 2, '#c8a020'); }
      break;
    default:
      rect(ctx, 0, 0, 16, 16, mi);
  }
}

function drawOre(ctx, style, pal, seed) {
  const [hi, li, mi, dk] = pal;
  const ol = shade(dk, -0.5);
  let i, x, y;
  function blob(x, y, w, h) {
    rect(ctx, x, y, w, h, mi);
    rect(ctx, x, y + h, w, 1, ol); rect(ctx, x + w, y, 1, h + 1, ol);
    rect(ctx, x, y, w, 1, li); px(ctx, x, y, hi);
    if (w > 2 && h > 1) px(ctx, x + w - 1, y + h - 1, dk);
  }
  switch (style) {
    case 'blob':
      for (i = 0; i < 4; i++) {
        x = 1 + (R(i, 1, seed) * 11) | 0; y = 1 + (R(1, i, seed) * 11) | 0;
        blob(x, y, 2 + ((R(i, 2, seed) * 2) | 0), 2 + ((R(2, i, seed) * 2) | 0));
      }
      break;
    case 'nodule':
      for (i = 0; i < 5; i++) {
        x = 1 + (R(i, 1, seed) * 12) | 0; y = 1 + (R(1, i, seed) * 12) | 0;
        rect(ctx, x, y, 3, 2, dk); px(ctx, x + 1, y - 1, dk); px(ctx, x, y, mi); px(ctx, x + 1, y, li);
        if (i % 2 === 0) px(ctx, x + 2, y, hi);
      }
      break;
    case 'grains':
      for (i = 0; i < 14; i++) {
        x = (R(i, 1, seed) * 15) | 0; y = (R(1, i, seed) * 15) | 0;
        px(ctx, x, y, i % 3 === 0 ? li : mi); px(ctx, x + 1, y, dk); px(ctx, x, y + 1, dk);
        if (i % 5 === 0) px(ctx, x, y, hi);
      }
      break;
    case 'band':
      for (let b = 0; b < 2; b++) {
        const by = 3 + b * 7 + ((R(b, 5, seed) * 2) | 0);
        for (x = 0; x < 16; x++) {
          const yy = by + (Math.sin((x + seed) * 0.7) > 0.3 ? 1 : 0);
          px(ctx, x, yy, mi); px(ctx, x, yy + 1, dk); if (x % 4 === 1) px(ctx, x, yy, li);
          if (x % 7 === 3) px(ctx, x, yy - 1, hi);
        }
      }
      break;
    case 'cubes':
      for (i = 0; i < 3; i++) {
        x = 1 + (R(i, 1, seed) * 10) | 0; y = 2 + (R(1, i, seed) * 9) | 0;
        rect(ctx, x, y, 3, 3, mi); rect(ctx, x, y, 3, 1, hi); px(ctx, x, y + 1, li);
        rect(ctx, x + 3, y + 1, 1, 3, dk); rect(ctx, x + 1, y + 3, 3, 1, dk); px(ctx, x + 3, y, ol); px(ctx, x, y + 3, ol);
      }
      break;
    case 'crystal':
      for (i = 0; i < 3; i++) {
        x = 2 + (R(i, 1, seed) * 10) | 0; y = 4 + (R(1, i, seed) * 6) | 0;
        const h = 4 + ((R(i, 3, seed) * 3) | 0);
        px(ctx, x, y - 1, hi);
        rect(ctx, x - 1, y, 1, h, li); rect(ctx, x, y, 1, h, hi); rect(ctx, x + 1, y, 1, h, mi);
        rect(ctx, x - 1, y + h, 3, 1, dk); px(ctx, x + 2, y + 1, ol); rect(ctx, x + 2, y + 1, 1, h, ol);
      }
      break;
    case 'flakes':
      for (i = 0; i < 6; i++) {
        x = (R(i, 1, seed) * 12) | 0; y = 1 + (R(1, i, seed) * 13) | 0;
        rect(ctx, x, y, 3, 1, mi); px(ctx, x + 1, y, hi); rect(ctx, x + 1, y + 1, 3, 1, dk);
      }
      break;
    case 'gem':
      for (i = 0; i < 2; i++) {
        x = 2 + (R(i, 1, seed) * 8) | 0; y = 2 + (R(1, i, seed) * 8) | 0;
        // little faceted gem 5x4
        rect(ctx, x + 1, y, 3, 1, li);
        rect(ctx, x, y + 1, 5, 1, mi); px(ctx, x + 1, y + 1, hi); px(ctx, x + 2, y + 1, li);
        rect(ctx, x + 1, y + 2, 3, 1, mi); px(ctx, x + 3, y + 2, dk);
        px(ctx, x + 2, y + 3, dk);
        px(ctx, x - 1, y + 1, ol); px(ctx, x + 5, y + 1, ol); px(ctx, x + 2, y + 4, ol);
        px(ctx, x + 1, y + 1, '#ffffff');
      }
      break;
    case 'vein': {
      let vy = 3 + ((R(0, 1, seed) * 10) | 0);
      for (x = 0; x < 16; x++) {
        if (R(x, 2, seed) < 0.35) vy += R(x, 3, seed) < 0.5 ? -1 : 1;
        vy = Math.max(1, Math.min(14, vy));
        px(ctx, x, vy, mi); px(ctx, x, vy + 1, dk);
      }
      for (i = 0; i < 2; i++) {
        x = 2 + (R(i, 4, seed) * 10) | 0; y = 2 + (R(4, i, seed) * 10) | 0;
        blob(x, y, 2, 2);
      }
      break;
    }
    case 'fossil': {
      // coiled ammonite, ~10px
      const cx = 7, cy = 7;
      for (let a = 0; a < 26; a++) {
        const t = a * 0.42, rr = 1 + a * 0.19;
        x = Math.round(cx + Math.cos(t) * rr); y = Math.round(cy + Math.sin(t) * rr);
        px(ctx, x, y, a % 4 === 0 ? dk : li);
        px(ctx, x + 1, y + 1, ol);
      }
      px(ctx, cx, cy, hi);
      break;
    }
    case 'gas':
      for (i = 0; i < 4; i++) {
        x = 2 + (R(i, 1, seed) * 11) | 0; y = 2 + (R(1, i, seed) * 11) | 0;
        ctx.globalAlpha = 0.55; rect(ctx, x - 1, y - 1, 3, 3, li); ctx.globalAlpha = 1;
        px(ctx, x, y - 1, hi); px(ctx, x - 1, y, mi); px(ctx, x + 1, y, mi); px(ctx, x, y + 1, mi); px(ctx, x - 1, y - 1, '#ffffff');
      }
      break;
  }
}

// Wrap ore pixels in a 1px dark outline (and a soft drop shadow down-right) so the mineral
// reads clearly against any host rock. Works on the transparent 16×16 overlay.
function outlineOre(c, ol) {
  const g = c.getContext('2d');
  const im = g.getImageData(0, 0, 16, 16), d = im.data;
  const solid = new Uint8Array(256);
  for (let i = 0; i < 256; i++) solid[i] = d[i * 4 + 3] > 160 ? 1 : 0;
  const o = parseInt(ol.slice(1), 16), orr = (o >> 16) & 255, og = (o >> 8) & 255, ob = o & 255;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const i = y * 16 + x;
    if (solid[i] || d[i * 4 + 3] > 40) continue;
    const n = (x > 0 && solid[i - 1]) || (x < 15 && solid[i + 1]) || (y > 0 && solid[i - 16]) || (y < 15 && solid[i + 16]);
    const sh = (x > 0 && y > 0 && solid[i - 17]);
    if (n || sh) { d[i * 4] = orr; d[i * 4 + 1] = og; d[i * 4 + 2] = ob; d[i * 4 + 3] = n ? 200 : 110; }
  }
  g.putImageData(im, 0, 0);
}

export function buildTiles() {
  HOSTS.forEach(function (h) {
    if (!h || h.empty) return;
    const pal = palOf(h);
    hostTex[h.id] = []; wallTex[h.id] = [];
    for (let v = 0; v < VARIANTS; v++) {
      const c = canvas(16, 16);
      drawHost(c.getContext('2d'), h.style, pal, h.id * 31 + 1, h.id * 31 + v * 7 + 101);
      hostTex[h.id][v] = c;
      const w = canvas(16, 16), wc = w.getContext('2d');
      wc.drawImage(c, 0, 0);
      wc.fillStyle = 'rgba(12,8,24,0.62)'; wc.fillRect(0, 0, 16, 16);
      wallTex[h.id][v] = w;
    }
  });
  ORES.forEach(function (o) {
    if (!o) return;
    const pal = ITEMS[o.item].pal;
    oreTex[o.id] = [];
    for (let v = 0; v < 2; v++) {
      const c = canvas(16, 16);
      drawOre(c.getContext('2d'), o.style, pal, o.id * 13 + v * 5 + 3);
      if (o.style !== 'gas') outlineOre(c, shade(pal[3], -0.6));
      oreTex[o.id][v] = c;
    }
  });
  for (let v = 0; v < VARIANTS; v++) {
    const g = canvas(16, 6), gc = g.getContext('2d');
    rect(gc, 0, 2, 16, 2, '#4fb83f');
    rect(gc, 0, 4, 16, 1, '#2f8a2f');
    for (let x = 0; x < 16; x++) {
      const r = R(x, 0, 77);
      if (r < 0.5) px(gc, x, 1, '#7ed957');
      if (r < 0.18) px(gc, x, 0, '#9ff07a');
      if (r > 0.7) px(gc, x, 4, '#4fb83f');
      if (r > 0.85) px(gc, x, 5, '#2f8a2f');
    }
    grassTex[v] = g;
    const m = canvas(16, 2), mc = m.getContext('2d');
    rect(mc, 0, 0, 16, 1, 'rgba(255,255,255,0.35)');
    rect(mc, 0, 1, 16, 1, 'rgba(255,255,255,0.12)');
    rimTex[v] = m;
  }
}

// Mix helper re-exported for scenery
export { mix };
