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

function drawHost(ctx, style, pal, seed) {
  const [hi, li, mi, dk] = pal;
  let x, y, r;
  switch (style) {
    case 'soil':
      rect(ctx, 0, 0, 16, 16, mi);
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        r = R(x, y, seed);
        if (r < 0.16) px(ctx, x, y, dk); else if (r > 0.9) px(ctx, x, y, li);
      }
      for (let i = 0; i < 3; i++) {
        x = (R(i, 99, seed) * 13) | 0; y = (R(99, i, seed) * 13) | 0;
        rect(ctx, x, y, 2, 2, li); px(ctx, x, y, hi); px(ctx, x + 1, y + 1, dk);
      }
      break;
    case 'clay':
      rect(ctx, 0, 0, 16, 16, li);
      for (y = 0; y < 16; y++) {
        const streak = R(0, y, seed) < 0.3;
        for (x = 0; x < 16; x++) {
          r = R(x, y, seed + 7);
          if (streak && r < 0.7) px(ctx, x, y, mi);
          else if (r < 0.05) px(ctx, x, y, dk);
          else if (r > 0.94) px(ctx, x, y, hi);
        }
      }
      break;
    case 'sand':
      rect(ctx, 0, 0, 16, 16, li);
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        r = R(x, y, seed);
        if (r < 0.28) px(ctx, x, y, mi); else if (r < 0.33) px(ctx, x, y, dk); else if (r > 0.92) px(ctx, x, y, hi);
      }
      break;
    case 'layered': {
      const off = (R(1, 1, seed) * 5) | 0;
      for (y = 0; y < 16; y++) {
        const band = ((y + off) % 6);
        const base = band === 0 ? mi : band === 5 ? shade(mi, 0.25) : li;
        for (x = 0; x < 16; x++) {
          r = R(x, y, seed);
          let c = base;
          if (r < 0.08) c = mi; else if (r < 0.11) c = dk; else if (r > 0.95) c = hi;
          px(ctx, x, y, c);
        }
      }
      // a crack
      x = (R(3, 3, seed) * 12) | 0; y = (R(4, 4, seed) * 12) | 0;
      px(ctx, x, y, dk); px(ctx, x + 1, y + 1, dk); px(ctx, x + 1, y + 2, dk);
      break;
    }
    case 'granite':
      rect(ctx, 0, 0, 16, 16, li);
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        r = R(x, y, seed);
        if (r < 0.12) px(ctx, x, y, '#2a2328');
        else if (r < 0.2) px(ctx, x, y, '#f4eeee');
        else if (r < 0.42) px(ctx, x, y, mi);
        else if (r > 0.93) px(ctx, x, y, hi);
      }
      break;
    case 'basalt':
      rect(ctx, 0, 0, 16, 16, mi);
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        r = R(x, y, seed);
        if (r < 0.2) px(ctx, x, y, dk); else if (r > 0.93) px(ctx, x, y, li);
      }
      for (let i = 0; i < 2; i++) {
        x = 1 + (R(i, 50, seed) * 12) | 0; y = 1 + (R(50, i, seed) * 12) | 0;
        rect(ctx, x, y, 2, 2, shade(dk, -0.4)); px(ctx, x, y + 2, li); px(ctx, x + 1, y + 2, li);
      }
      break;
    case 'kimberlite':
      rect(ctx, 0, 0, 16, 16, mi);
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        r = R(x, y, seed);
        if (r < 0.15) px(ctx, x, y, dk); else if (r > 0.9) px(ctx, x, y, li); else if (r > 0.87) px(ctx, x, y, '#a8e060');
      }
      for (let i = 0; i < 3; i++) {
        x = (R(i, 70, seed) * 13) | 0; y = (R(70, i, seed) * 13) | 0;
        const c = R(i, 71, seed) < 0.5 ? li : dk;
        rect(ctx, x, y, 3, 2, c); px(ctx, x, y, R(i, 72, seed) < 0.5 ? hi : c);
      }
      break;
    case 'bedrock':
      rect(ctx, 0, 0, 16, 16, mi);
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        r = R(x, y, seed);
        if (r < 0.3) px(ctx, x, y, dk); else if (r > 0.85) px(ctx, x, y, li); else if (r > 0.82) px(ctx, x, y, hi);
      }
      for (let i = 0; i < 4; i++) {
        x = (R(i, 9, seed) * 14) | 0; y = (R(9, i, seed) * 14) | 0;
        px(ctx, x, y, shade(dk, -0.5)); px(ctx, x + 1, y, shade(dk, -0.5)); px(ctx, x + 1, y + 1, shade(dk, -0.5));
      }
      break;
    case 'magma':
      rect(ctx, 0, 0, 16, 16, mi);
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        r = R(x >> 1, y >> 1, seed);
        const n = R(x, y, seed + 3);
        if (r < 0.25) px(ctx, x, y, dk); else if (r > 0.78) px(ctx, x, y, li);
        if (n > 0.95) px(ctx, x, y, hi);
      }
      break;
    case 'regolith':
      rect(ctx, 0, 0, 16, 16, li);
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        r = R(x, y, seed);
        if (r < 0.25) px(ctx, x, y, mi); else if (r < 0.3) px(ctx, x, y, dk); else if (r > 0.95) px(ctx, x, y, hi);
      }
      x = 3 + (R(5, 5, seed) * 9) | 0; y = 3 + (R(6, 6, seed) * 9) | 0;
      px(ctx, x, y, dk); px(ctx, x + 1, y, dk); px(ctx, x - 1, y + 1, dk); px(ctx, x + 2, y + 1, hi); px(ctx, x, y + 2, hi); px(ctx, x + 1, y + 2, hi);
      break;
    case 'anorthite':
      rect(ctx, 0, 0, 16, 16, li);
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        r = R(x, y, seed);
        const d = (x + y + ((R(x >> 2, y >> 2, seed) * 4) | 0)) % 7;
        if (d === 0) px(ctx, x, y, mi); else if (r > 0.9) px(ctx, x, y, hi); else if (r < 0.06) px(ctx, x, y, dk);
      }
      break;
    case 'chondrite':
      rect(ctx, 0, 0, 16, 16, mi);
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        r = R(x, y, seed);
        if (r < 0.2) px(ctx, x, y, dk); else if (r > 0.94) px(ctx, x, y, '#d8dce6');
      }
      for (let i = 0; i < 3; i++) {
        x = 1 + (R(i, 33, seed) * 12) | 0; y = 1 + (R(33, i, seed) * 12) | 0;
        px(ctx, x + 1, y, li); px(ctx, x, y + 1, li); px(ctx, x + 2, y + 1, li); px(ctx, x + 1, y + 2, li); px(ctx, x + 1, y + 1, hi);
      }
      break;
    case 'concrete':
      rect(ctx, 0, 0, 16, 16, li);
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        r = R(x, y, seed);
        if (r < 0.1) px(ctx, x, y, mi); else if (r > 0.96) px(ctx, x, y, hi);
      }
      rect(ctx, 0, 0, 16, 1, mi); rect(ctx, 0, 0, 1, 16, mi);
      rect(ctx, 0, 15, 16, 1, dk); rect(ctx, 15, 0, 1, 16, dk);
      for (x = 1; x < 15; x += 4) { px(ctx, x, 1, '#ffd84a'); px(ctx, x + 1, 1, '#ffd84a'); }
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

export function buildTiles() {
  HOSTS.forEach(function (h) {
    if (!h || h.empty) return;
    const pal = palOf(h);
    hostTex[h.id] = []; wallTex[h.id] = [];
    for (let v = 0; v < VARIANTS; v++) {
      const c = canvas(16, 16);
      drawHost(c.getContext('2d'), h.style, pal, h.id * 31 + v * 7 + 1);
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
      oreTex[o.id][v] = c;
    }
  });
  for (let v = 0; v < VARIANTS; v++) {
    const g = canvas(16, 6), gc = g.getContext('2d');
    rect(gc, 0, 2, 16, 2, '#4fb83f');
    rect(gc, 0, 4, 16, 1, '#2f8a2f');
    for (let x = 0; x < 16; x++) {
      const r = R(x, v, 77);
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
