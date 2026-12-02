// Code-drawn pixel scenery: buildings, trees, skies, rocket and machine icons.
import { canvas, rect, px, shade } from './pixel.js';
import { hash2 } from '../util.js';
import { textCanvas } from './font.js';
import { spriteCanvas, hasMachineSprite } from './sprites.js';

function disc(ctx, cx, cy, r, col) {
  ctx.fillStyle = col;
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.8));
    ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1);
  }
}
function outlineBox(ctx, x, y, w, h, fill, ol) {
  rect(ctx, x, y, w, h, ol);
  rect(ctx, x + 1, y + 1, w - 2, h - 2, fill);
}
const OL = '#1c1a2c';

// Shared finishing pass for sprites (buildings, trees, machine icons): fills any gap in the
// dark outline, lights edges facing the top-left and shades edges facing the bottom-right
// (one consistent light direction), and darkens the bottom rows a touch so things sit on the
// ground. Pure pixel maths on the canvas, run once per sprite (results are cached).
function polish(c, opts) {
  opts = opts || {};
  const w = c.width, h = c.height, g = c.getContext('2d');
  const im = g.getImageData(0, 0, w, h), d = im.data;
  const A = function (x, y) { return x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]; };
  const dark = function (i) { return d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < 48; };
  const out = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (d[i + 3] < 128) {
      // outline: transparent pixel touching an opaque, non-outline pixel
      if (opts.outline !== false) {
        const nb = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];
        for (let k = 0; k < 4; k++) {
          const nx = nb[k][0], ny = nb[k][1];
          if (A(nx, ny) >= 128 && !dark((ny * w + nx) * 4)) { out[i] = 28; out[i + 1] = 26; out[i + 2] = 44; out[i + 3] = 255; break; }
        }
      }
      continue;
    }
    if (dark(i)) continue;
    // rim light / shade from neighbours that are outline or empty
    const edge = function (nx, ny) { if (A(nx, ny) < 128) return true; const j = (ny * w + nx) * 4; return dark(j); };
    let f = 0;
    if (edge(x - 1, y)) f += 0.14;
    if (edge(x, y - 1)) f += 0.10;
    if (edge(x + 1, y)) f -= 0.18;
    if (edge(x, y + 1)) f -= 0.12;
    if (opts.ground !== false) { const gy = (y - (h - 6)) / 6; if (gy > 0) f -= gy * 0.12; }
    if (f > 0) { out[i] += (255 - d[i]) * f; out[i + 1] += (255 - d[i + 1]) * f; out[i + 2] += (255 - d[i + 2]) * f; }
    else if (f < 0) { out[i] = d[i] * (1 + f); out[i + 1] = d[i + 1] * (1 + f); out[i + 2] = d[i + 2] * (1 + f); }
  }
  im.data.set(out);
  g.putImageData(im, 0, 0);
  return c;
}

function brickWall(ctx, x, y, w, h, base) {
  rect(ctx, x, y, w, h, base);
  const mortar = shade(base, 0.35), dark = shade(base, -0.25);
  for (let yy = 0; yy < h; yy += 4) {
    rect(ctx, x, y + yy, w, 1, mortar);
    const off = (yy / 4) % 2 ? 4 : 0;
    for (let xx = off; xx < w; xx += 8) rect(ctx, x + xx, y + yy + 1, 1, 3, mortar);
    for (let xx = 0; xx < w; xx += 3) if (hash2(xx, yy, 5) < 0.2) px(ctx, x + xx, y + yy + 2, dark);
  }
}

function planks(ctx, x, y, w, h, base) {
  rect(ctx, x, y, w, h, base);
  for (let yy = 0; yy < h; yy += 4) rect(ctx, x, y + yy + 3, w, 1, shade(base, -0.3));
  for (let i = 0; i < w * h / 30; i++) px(ctx, x + ((hash2(i, 1, 9) * w) | 0), y + ((hash2(1, i, 9) * h) | 0), shade(base, 0.2));
}

const B = {};
export function building(id, state) {
  const key = id + (state || '');
  if (B[key]) return B[key];
  let c, ctx;
  switch (id) {
    case 'pad': {
      c = canvas(32, 16); ctx = c.getContext('2d');
      outlineBox(ctx, 0, 10, 32, 6, '#6a7090', OL);
      for (let x = 1; x < 31; x += 4) { rect(ctx, x, 11, 2, 1, '#ffd84a'); rect(ctx, x + 2, 11, 2, 1, '#2a2a3a'); }
      rect(ctx, 1, 12, 30, 3, '#8a90b4');
      // lightning bolt
      const bolt = [[15, 12], [16, 12], [14, 13], [15, 13], [16, 13], [17, 13], [16, 14], [17, 14]];
      bolt.forEach(function (p) { px(ctx, p[0], p[1], '#62f6ff'); });
      rect(ctx, 2, 6, 2, 4, OL); rect(ctx, 28, 6, 2, 4, OL);
      px(ctx, 2, 6, '#7dffb0'); px(ctx, 29, 6, '#7dffb0');
      break;
    }
    case 'market': {
      c = canvas(64, 48); ctx = c.getContext('2d');
      // posts
      rect(ctx, 5, 14, 4, 34, OL); rect(ctx, 6, 14, 2, 34, '#9a6a3a');
      rect(ctx, 55, 14, 4, 34, OL); rect(ctx, 56, 14, 2, 34, '#9a6a3a');
      // back wall
      planks(ctx, 9, 18, 46, 18, '#b07a44');
      // counter
      rect(ctx, 2, 32, 60, 16, OL); planks(ctx, 3, 33, 58, 14, '#c88a4a'); rect(ctx, 3, 33, 58, 2, '#e8b070');
      // goods on counter
      const goods = ['#3fce68', '#ff3b5c', '#ffd84a', '#7ab8ff', '#f0965a'];
      goods.forEach(function (g, i) { const gx = 9 + i * 10; rect(ctx, gx, 28, 5, 4, OL); rect(ctx, gx + 1, 28, 3, 3, g); px(ctx, gx + 1, 28, '#ffffff'); });
      // awning
      rect(ctx, 0, 8, 64, 9, OL);
      for (let x = 1; x < 63; x++) rect(ctx, x, 9, 1, 7, ((x / 6) | 0) % 2 ? '#ffffff' : '#e8473a');
      for (let x = 1; x < 63; x += 6) { rect(ctx, x, 16, 6, 1, OL); px(ctx, x + 1, 17, OL); px(ctx, x + 4, 17, OL); rect(ctx, x + 2, 18, 2, 1, OL); rect(ctx, x + 1, 16, 4, 1, ((x / 6) | 0) % 2 ? '#ffffff' : '#e8473a'); rect(ctx, x + 2, 17, 2, 1, ((x / 6) | 0) % 2 ? '#ffffff' : '#e8473a'); }
      // coin sign
      disc(ctx, 32, 4, 4, OL); disc(ctx, 32, 4, 3, '#ffd84a'); px(ctx, 31, 3, '#fff6b0'); rect(ctx, 32, 2, 1, 5, '#c08a1a');
      break;
    }
    case 'factory': {
      c = canvas(80, 64); ctx = c.getContext('2d');
      // chimney
      rect(ctx, 63, 0, 10, 30, OL); brickWall(ctx, 64, 1, 8, 29, '#a84a2c'); rect(ctx, 62, 0, 12, 3, OL); rect(ctx, 63, 1, 10, 1, '#6a6a7a');
      // body
      rect(ctx, 2, 22, 76, 42, OL); brickWall(ctx, 3, 23, 74, 41, '#b85a36');
      // sawtooth roof
      for (let i = 0; i < 4; i++) {
        const rx = 2 + i * 15;
        for (let y = 0; y < 12; y++) rect(ctx, rx + y, 10 + y, 15 - y, 1, y === 0 ? OL : (y < 3 ? '#9aa0b8' : '#6a7090'));
        rect(ctx, rx, 10, 1, 12, OL); rect(ctx, rx + 1, 11, 2, 11, '#a8e4ff');
      }
      rect(ctx, 2, 21, 62, 2, OL);
      // windows
      for (let i = 0; i < 3; i++) { outlineBox(ctx, 8 + i * 22, 30, 12, 9, '#ffcc66', OL); rect(ctx, 9 + i * 22, 31, 10, 3, '#ffe9a8'); rect(ctx, 14 + i * 22, 31, 1, 7, OL); }
      // door
      outlineBox(ctx, 30, 44, 20, 20, '#6a7090', OL);
      for (let y = 46; y < 63; y += 3) rect(ctx, 31, y, 18, 1, '#4a4e6a');
      // gear sign
      disc(ctx, 66, 47, 6, OL); disc(ctx, 66, 47, 5, '#ffd84a'); disc(ctx, 66, 47, 2, OL);
      [[66, 40], [66, 54], [59, 47], [73, 47]].forEach(function (p) { rect(ctx, p[0] - 1, p[1] - 1, 3, 3, OL); px(ctx, p[0], p[1], '#ffd84a'); });
      break;
    }
    case 'fusion': case 'accelerator': {
      // phase 3 structures (sprites.js); hand-drawn, no polish pass
      const src = spriteCanvas(id === 'fusion' ? 'fusion_bld' : 'accel_bld');
      c = canvas(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0);
      B[key] = c;
      return c;
    }
    case 'reactor': {
      // phase 2 structure (sprites.js); hand-drawn, no polish pass
      c = canvas(64, 56); c.getContext('2d').drawImage(spriteCanvas('reactor_bld'), 0, 0);
      B[key] = c;
      return c;
    }
    case 'lab': {
      // hand-drawn in the pixel-art editor (see sprites.js); already shaded, so skip polish
      c = canvas(64, 48); c.getContext('2d').drawImage(spriteCanvas('lab'), 0, 0);
      B[key] = c;
      return c;
    }
    case 'rocket': {
      c = canvas(64, 96); ctx = c.getContext('2d');
      // concrete base
      rect(ctx, 0, 88, 64, 8, OL); rect(ctx, 1, 89, 62, 7, '#a8a8b4');
      for (let x = 1; x < 63; x += 8) rect(ctx, x, 89, 1, 7, '#8a8a96');
      if (state === 'empty') {
        // sign post
        rect(ctx, 30, 66, 2, 22, OL);
        outlineBox(ctx, 14, 56, 36, 14, '#ffd84a', OL);
        for (let x = 15; x < 49; x += 4) { rect(ctx, x, 57, 2, 2, '#2a2a3a'); rect(ctx, x + 2, 67, 2, 2, '#2a2a3a'); }
        const t = textCanvas('LAUNCH', '#2a2a3a', '#ffd84a');
        ctx.drawImage(t, 32 - (t.width >> 1), 59);
        // cones
        [8, 54].forEach(function (x) { rect(ctx, x, 82, 5, 6, OL); rect(ctx, x + 1, 83, 3, 5, '#ff8a3a'); rect(ctx, x + 1, 85, 3, 1, '#ffffff'); });
        break;
      }
      // lattice tower
      rect(ctx, 4, 8, 10, 80, OL);
      rect(ctx, 5, 9, 8, 79, '#c84a3a');
      for (let y = 9; y < 88; y += 8) {
        for (let k = 0; k < 8; k++) { px(ctx, 5 + k, y + k, OL); px(ctx, 12 - k, y + k, OL); }
      }
      rect(ctx, 14, 30, 10, 2, OL); rect(ctx, 14, 60, 10, 2, OL);
      px(ctx, 9, 8, '#ff4f6d');
      if (state === 'rocket') {
        // rocket body
        const rx = 30;
        rect(ctx, rx - 1, 22, 16, 66, OL);
        rect(ctx, rx, 23, 14, 64, '#f4f6fa');
        rect(ctx, rx + 10, 23, 4, 64, '#c8ccd8'); rect(ctx, rx, 23, 2, 64, '#ffffff');
        // nose cone
        for (let y = 0; y < 14; y++) { const w = Math.round(1 + y * 0.55); rect(ctx, rx + 7 - w - 1, 8 + y, w * 2 + 2, 1, OL); rect(ctx, rx + 7 - w, 8 + y, w * 2, 1, y < 4 ? '#ff4f6d' : '#e8473a'); }
        // band + window
        rect(ctx, rx, 40, 14, 3, '#e8473a');
        disc(ctx, rx + 7, 50, 3, OL); disc(ctx, rx + 7, 50, 2, '#62a8ff'); px(ctx, rx + 6, 49, '#e8f4ff');
        // fins
        for (let y = 0; y < 14; y++) { const w = Math.round(y * 0.5); rect(ctx, rx - 1 - w, 72 + y, w + 1, 1, OL); rect(ctx, rx + 14, 72 + y, w + 1, 1, OL); if (w > 0) { rect(ctx, rx - w, 72 + y, w, 1, '#e8473a'); rect(ctx, rx + 14, 72 + y, w, 1, '#e8473a'); } }
        const t = textCanvas('OREBIT', '#3a4466', '#f4f6fa');
        ctx.save(); ctx.translate(rx + 4, 56); ctx.rotate(Math.PI / 2); ctx.drawImage(t, 0, -2); ctx.restore();
      }
      break;
    }
    case 'lander': {
      c = canvas(64, 64); ctx = c.getContext('2d');
      // legs
      [[8, 44], [52, 44]].forEach(function (p, i) {
        for (let k = 0; k < 16; k++) px(ctx, p[0] + (i ? k * 0.5 : -k * 0.5) | 0, p[1] + k, OL);
        rect(ctx, (i ? p[0] + 6 : p[0] - 10), 60, 6, 2, OL);
      });
      // descent stage (gold foil)
      rect(ctx, 10, 34, 44, 16, OL); rect(ctx, 11, 35, 42, 14, '#e0a51e');
      for (let i = 0; i < 40; i++) px(ctx, 11 + ((hash2(i, 2, 3) * 42) | 0), 35 + ((hash2(2, i, 3) * 14) | 0), i % 2 ? '#fff0a0' : '#a8701a');
      // ascent stage
      rect(ctx, 16, 12, 32, 23, OL); rect(ctx, 17, 13, 30, 22, '#c8ccd8'); rect(ctx, 17, 13, 30, 3, '#eef0f6');
      // window
      rect(ctx, 26, 18, 12, 7, OL); rect(ctx, 27, 19, 10, 5, '#2f3d66'); rect(ctx, 28, 19, 3, 2, '#62f6ff');
      // dish
      rect(ctx, 46, 6, 1, 8, OL); disc(ctx, 50, 5, 4, OL); disc(ctx, 50, 5, 3, '#eef0f6');
      // ladder
      rect(ctx, 30, 50, 1, 12, OL); rect(ctx, 34, 50, 1, 12, OL);
      for (let y = 52; y < 62; y += 3) rect(ctx, 30, y, 5, 1, OL);
      break;
    }
  }
  B[key] = polish(c);
  return c;
}

const TREES = {};
export function tree(kind, stump) {
  const key = kind + (stump ? 's' : '');
  if (TREES[key]) return TREES[key];
  let c, ctx;
  if (kind === 'oak') {
    c = canvas(48, 64); ctx = c.getContext('2d');
    if (stump) {
      rect(ctx, 19, 54, 10, 10, OL); rect(ctx, 20, 55, 8, 9, '#8e5e2c'); rect(ctx, 20, 55, 8, 2, '#e8b878'); px(ctx, 23, 55, '#c08848');
      rect(ctx, 30, 58, 1, 6, '#2f8a2f'); px(ctx, 31, 58, '#7ed957'); px(ctx, 29, 59, '#7ed957');
    } else {
      rect(ctx, 19, 36, 10, 28, OL); rect(ctx, 20, 36, 8, 28, '#8e5e2c'); rect(ctx, 21, 36, 2, 28, '#c08848');
      for (let y = 40; y < 64; y += 5) px(ctx, 25, y, '#5e3a18');
      const blobs = [[24, 20, 16], [12, 28, 10], [36, 28, 10], [24, 10, 10]];
      blobs.forEach(function (b) { disc(ctx, b[0], b[1], b[2] + 1, OL); });
      blobs.forEach(function (b) { disc(ctx, b[0], b[1], b[2], '#3e9a3a'); });
      blobs.forEach(function (b) { disc(ctx, b[0] - 2, b[1] - 2, b[2] - 4, '#5cc44a'); });
      for (let i = 0; i < 60; i++) {
        const x = 4 + ((hash2(i, 3, 1) * 40) | 0), y = 2 + ((hash2(3, i, 1) * 36) | 0);
        const d = ctx.getImageData(x, y, 1, 1).data;
        if (d[3] > 0 && d[1] > 100) px(ctx, x, y, i % 3 ? '#8ee86a' : '#2a7a2a');
      }
      px(ctx, 14, 26, '#ff4f6d'); px(ctx, 33, 18, '#ff4f6d'); px(ctx, 30, 30, '#ff4f6d');
    }
  } else {
    c = canvas(40, 72); ctx = c.getContext('2d');
    if (stump) {
      rect(ctx, 15, 60, 10, 12, OL); rect(ctx, 16, 61, 8, 11, '#7a6a5a'); rect(ctx, 16, 61, 8, 2, '#d8c8a8');
      rect(ctx, 26, 64, 1, 8, '#2a6a3a'); px(ctx, 27, 64, '#4fb85a');
    } else {
      rect(ctx, 15, 30, 10, 42, OL); rect(ctx, 16, 30, 8, 42, '#8a7a68'); rect(ctx, 17, 30, 2, 42, '#b8a890');
      // tapping cut + cup
      for (let k = 0; k < 6; k++) px(ctx, 16 + k, 46 + (k >> 1), '#f8f4ea');
      rect(ctx, 23, 50, 5, 4, OL); rect(ctx, 24, 50, 3, 3, '#f8f4ea');
      const blobs = [[20, 18, 14], [9, 24, 8], [31, 24, 8], [20, 6, 7]];
      blobs.forEach(function (b) { disc(ctx, b[0], b[1], b[2] + 1, OL); });
      blobs.forEach(function (b) { disc(ctx, b[0], b[1], b[2], '#24753a'); });
      blobs.forEach(function (b) { disc(ctx, b[0] - 2, b[1] - 2, b[2] - 4, '#36a050'); });
      for (let i = 0; i < 50; i++) {
        const x = 2 + ((hash2(i, 5, 2) * 36) | 0), y = 1 + ((hash2(5, i, 2) * 30) | 0);
        const d = ctx.getImageData(x, y, 1, 1).data;
        if (d[3] > 0 && d[1] > 90) px(ctx, x, y, i % 3 ? '#5cd070' : '#185a2a');
      }
    }
  }
  TREES[key] = polish(c);
  return c;
}

// Sky / background layers
export function hillsLayer(seed, col, col2, h, freq) {
  const c = canvas(512, h), ctx = c.getContext('2d');
  for (let x = 0; x < 512; x++) {
    const t = x / 512 * Math.PI * 2;
    const y = h * 0.45 + Math.sin(t * freq + seed) * h * 0.18 + Math.sin(t * freq * 2.7 + seed * 3) * h * 0.08;
    rect(ctx, x, y | 0, 1, h, col);
    if (hash2(x, seed, 4) < 0.08) rect(ctx, x, (y | 0) + 2, 1, 2, col2);
    px(ctx, x, y | 0, col2);
  }
  return c;
}

export function cloud(seed) {
  const c = canvas(48, 20), ctx = c.getContext('2d');
  const n = 4 + ((hash2(seed, 1, 1) * 3) | 0);
  for (let i = 0; i < n; i++) {
    const x = 8 + ((hash2(i, seed, 2) * 30) | 0), y = 10 + ((hash2(seed, i, 3) * 4) | 0) - 2, r = 4 + ((hash2(i, i, seed) * 4) | 0);
    disc(ctx, x, y, r, '#ffffff');
  }
  ctx.globalCompositeOperation = 'source-atop';
  rect(ctx, 0, 14, 48, 6, '#d8ecff');
  return c;
}

export function starfield(seed) {
  const c = canvas(256, 256), ctx = c.getContext('2d');
  for (let i = 0; i < 140; i++) {
    const x = (hash2(i, 1, seed) * 256) | 0, y = (hash2(1, i, seed) * 256) | 0, r = hash2(i, i, seed);
    px(ctx, x, y, r > 0.9 ? '#ffffff' : r > 0.6 ? '#b8c4ff' : '#6a72a0');
    if (r > 0.97) { px(ctx, x + 1, y, '#8a92c0'); px(ctx, x - 1, y, '#8a92c0'); px(ctx, x, y + 1, '#8a92c0'); px(ctx, x, y - 1, '#8a92c0'); }
  }
  return c;
}

export function planetSprite(kind) {
  const c = canvas(40, 40), ctx = c.getContext('2d');
  if (kind === 'earth') {
    disc(ctx, 20, 20, 17, '#1c1a2c'); disc(ctx, 20, 20, 16, '#2e6ae0');
    const land = [[14, 14, 6], [26, 22, 7], [18, 28, 4], [28, 11, 3]];
    land.forEach(function (l) { disc(ctx, l[0], l[1], l[2], '#4fb83f'); });
    disc(ctx, 22, 9, 3, '#ffffff'); disc(ctx, 11, 24, 2, '#ffffff'); disc(ctx, 30, 28, 2, '#ffffff');
    ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(0,0,30,0.45)'; ctx.fillRect(24, 0, 20, 40);
  } else if (kind === 'sun') {
    disc(ctx, 20, 20, 12, '#fff2a0'); disc(ctx, 20, 20, 9, '#ffffff');
  } else {
    disc(ctx, 20, 20, 14, '#8a8a96'); disc(ctx, 16, 15, 3, '#6a6a76'); disc(ctx, 25, 24, 4, '#6a6a76');
  }
  return c;
}

// 24x24 machine icons for the factory UI
const MI = {};
export function machineIcon(id) {
  if (MI[id]) return MI[id];
  const c = canvas(24, 24), ctx = c.getContext('2d');
  // hand-drawn versions (sprites.js) win; the procedural drawings below are the fallback
  if (hasMachineSprite(id)) { ctx.drawImage(spriteCanvas('machine_' + id), 0, 0); MI[id] = c; return c; }
  switch (id) {
    case 'furnace':
      outlineBox(ctx, 2, 4, 20, 19, '#8a8a96', OL);
      for (let y = 5; y < 22; y += 4) rect(ctx, 3, y, 18, 1, '#6a6a76');
      outlineBox(ctx, 7, 12, 10, 9, '#2a1a1a', OL); rect(ctx, 8, 16, 8, 4, '#ff8a2e'); rect(ctx, 10, 15, 4, 2, '#ffe066');
      rect(ctx, 16, 0, 4, 5, OL); rect(ctx, 17, 0, 2, 5, '#6a6a76');
      break;
    case 'alloy':
      outlineBox(ctx, 3, 8, 18, 15, '#a84a2c', OL);
      rect(ctx, 6, 4, 12, 7, OL); rect(ctx, 7, 5, 10, 5, '#5a5a66'); rect(ctx, 8, 5, 8, 2, '#ffb040'); rect(ctx, 9, 5, 3, 1, '#fff2a0');
      rect(ctx, 6, 14, 12, 6, '#2a1a1a'); rect(ctx, 7, 17, 10, 2, '#ff8a2e');
      break;
    case 'crusher':
      outlineBox(ctx, 2, 10, 20, 13, '#d8a048', OL);
      for (let i = 0; i < 5; i++) { rect(ctx, 3 + i * 4, 6, 3, 5, OL); rect(ctx, 4 + i * 4, 7, 1, 3, '#b8c6dc'); }
      rect(ctx, 5, 14, 14, 2, '#6a4618'); rect(ctx, 5, 18, 14, 2, '#6a4618');
      rect(ctx, 0, 2, 24, 4, OL); rect(ctx, 1, 3, 22, 2, '#6a7090');
      break;
    case 'blast':
      rect(ctx, 6, 0, 12, 24, OL); rect(ctx, 7, 1, 10, 23, '#7a5a4a');
      for (let y = 2; y < 24; y += 4) rect(ctx, 7, y, 10, 1, '#5a3a2a');
      rect(ctx, 2, 12, 5, 3, OL); rect(ctx, 17, 12, 5, 3, OL);
      rect(ctx, 9, 18, 6, 5, '#2a1a1a'); rect(ctx, 10, 20, 4, 3, '#ffb040'); rect(ctx, 11, 21, 2, 2, '#fff2a0');
      break;
    case 'assembler':
      outlineBox(ctx, 1, 16, 22, 7, '#6a7090', OL); rect(ctx, 2, 17, 20, 1, '#8a90b4');
      rect(ctx, 10, 6, 3, 11, OL); rect(ctx, 11, 7, 1, 9, '#ffd84a');
      rect(ctx, 6, 3, 12, 4, OL); rect(ctx, 7, 4, 10, 2, '#f7b538');
      rect(ctx, 4, 7, 3, 4, OL); rect(ctx, 17, 7, 3, 4, OL);
      break;
    case 'pump':
      rect(ctx, 4, 12, 16, 11, OL); brickWall(ctx, 5, 13, 14, 10, '#8a8a96');
      rect(ctx, 6, 13, 12, 3, '#2e8ae0');
      rect(ctx, 11, 2, 2, 11, OL); rect(ctx, 6, 2, 12, 2, OL); rect(ctx, 17, 2, 2, 6, OL); px(ctx, 18, 8, '#6ec8ff'); px(ctx, 18, 10, '#6ec8ff');
      break;
    case 'electrolyzer':
      outlineBox(ctx, 2, 8, 20, 15, '#c8eef8', OL); rect(ctx, 3, 12, 18, 10, '#6ec8ff');
      rect(ctx, 6, 3, 2, 17, OL); rect(ctx, 16, 3, 2, 17, OL);
      px(ctx, 6, 3, '#ff4f6d'); px(ctx, 16, 3, '#62a8ff');
      [[9, 16], [10, 13], [13, 18], [14, 14], [11, 19]].forEach(function (p) { px(ctx, p[0], p[1], '#ffffff'); });
      rect(ctx, 6, 1, 12, 2, '#ffd84a');
      break;
    case 'chem':
      disc(ctx, 12, 14, 9, OL); disc(ctx, 12, 14, 8, '#8c92a8'); rect(ctx, 5, 14, 14, 6, '#c4f050'); disc(ctx, 9, 11, 2, '#c8ccdc');
      rect(ctx, 10, 0, 4, 6, OL); rect(ctx, 11, 0, 2, 6, '#b8c6dc');
      rect(ctx, 19, 8, 5, 2, OL);
      break;
    case 'hpht':
      rect(ctx, 2, 0, 20, 5, OL); rect(ctx, 3, 1, 18, 3, '#525e78');
      rect(ctx, 2, 19, 20, 5, OL); rect(ctx, 3, 20, 18, 3, '#525e78');
      rect(ctx, 3, 5, 3, 14, OL); rect(ctx, 18, 5, 3, 14, OL);
      rect(ctx, 9, 5, 6, 5, '#545862'); rect(ctx, 9, 14, 6, 5, '#545862');
      rect(ctx, 10, 10, 4, 4, '#e6fbff'); px(ctx, 10, 10, '#ffffff');
      break;
    case 'launchpad':
      rect(ctx, 0, 20, 24, 4, OL); rect(ctx, 1, 21, 22, 3, '#a8a8b4');
      rect(ctx, 3, 2, 4, 18, OL); rect(ctx, 4, 3, 2, 17, '#c84a3a');
      rect(ctx, 12, 4, 6, 16, OL); rect(ctx, 13, 5, 4, 15, '#f4f6fa'); rect(ctx, 13, 3, 4, 2, '#e8473a'); px(ctx, 14, 2, '#e8473a');
      break;
  }
  MI[id] = polish(c, { ground: false });
  return c;
}

const MIU = {};
export function machineIconURL(id) {
  if (MIU[id]) return MIU[id];
  const src = machineIcon(id);
  const c = canvas(72, 72), ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false; ctx.drawImage(src, 0, 0, 72, 72);
  let u = ''; try { u = c.toDataURL(); } catch (e) { u = ''; }
  MIU[id] = u; return u;
}
