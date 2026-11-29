// Frame rendering. Everything is drawn into a low-res canvas that CSS scales up with crisp pixels.
import { clamp } from '../util.js';
import { HOSTS, ORES } from '../data/worlds.js';
import { ITEMS } from '../data/items.js';
import { CH } from './world.js';
import { P, TS } from './player.js';
import { fx, drawFx, drawTexts, particle } from './fx.js';
import { robotFrame, drillFrame, drillTier } from '../gfx/robot.js';
import { building, tree, hillsLayer, cloud, starfield, planetSprite } from '../gfx/scenery.js';
import { canvas } from '../gfx/pixel.js';
import { textCanvas } from '../gfx/font.js';

const R = { cv: null, ctx: null, w: 0, h: 0, camX: 0, camY: 0, t: 0, layers: null, fade: 0, smokeT: 0, prompt: null, promptKey: '' };
export const renderState = R;

const LV = 12;
const DARK = [];
for (let i = 0; i <= LV; i++) DARK.push('rgba(6,4,16,' + (i / LV * 0.9).toFixed(3) + ')');

export function initRender(cv) {
  R.cv = cv; R.ctx = cv.getContext('2d');
  R.ctx.imageSmoothingEnabled = false;
  R.layers = {
    hillsFar: hillsLayer(1.3, '#8cc6a0', '#a8dcb8', 90, 3),
    hillsNear: hillsLayer(4.1, '#5aa86a', '#7ac88a', 70, 4),
    clouds: [cloud(1), cloud(2), cloud(3), cloud(4)],
    stars: starfield(3), stars2: starfield(9),
    earth: planetSprite('earth'), sun: planetSprite('sun')
  };
}

export function resizeRender(w, h) {
  R.w = w; R.h = h;
  R.cv.width = w; R.cv.height = h;
  R.ctx.imageSmoothingEnabled = false;
  R.skyGrad = null;
}

export function snapCamera(G) {
  R.camX = targetCamX(G); R.camY = targetCamY(G);
}
function targetCamX(G) {
  const ww = G.world.w * TS;
  if (ww <= R.w) return (ww - R.w) / 2;
  return clamp(P.x + P.W / 2 - R.w / 2, 0, ww - R.w);
}
function targetCamY(G) {
  const wh = G.world.h * TS;
  return clamp(P.y + P.H / 2 - R.h * 0.48, -30 * TS + 20, wh - R.h);
}

function drawSky(G, ctx) {
  const surfY = Math.round(-R.camY);
  if (surfY <= 0) return;
  const space = G.world.def.sky === 'space';
  if (space) {
    ctx.fillStyle = '#05040e'; ctx.fillRect(0, 0, R.w, surfY);
    const s = R.layers.stars, s2 = R.layers.stars2;
    tile(ctx, s, -R.camX * 0.1, -R.camY * 0.1, surfY);
    tile(ctx, s2, -R.camX * 0.2 + 77, -R.camY * 0.2 + 33, surfY);
    if (G.world.id === 'moon') ctx.drawImage(R.layers.earth, Math.round(R.w * 0.7 - R.camX * 0.05), Math.round(Math.max(6, surfY * 0.18)));
    else ctx.drawImage(R.layers.sun, Math.round(R.w * 0.25 - R.camX * 0.04), Math.round(Math.max(4, surfY * 0.15)));
    return;
  }
  if (!R.skyGrad) {
    const g = ctx.createLinearGradient(0, 0, 0, 260);
    g.addColorStop(0, '#4aa8f0'); g.addColorStop(0.7, '#9ad8ff'); g.addColorStop(1, '#d8f2ff');
    R.skyGrad = g;
  }
  ctx.save(); ctx.translate(0, surfY - 260); ctx.fillStyle = R.skyGrad; ctx.fillRect(0, Math.min(0, -(surfY - 260)), R.w, 260 + Math.max(0, surfY - 260)); ctx.restore();
  if (surfY > 260) { ctx.fillStyle = '#4aa8f0'; ctx.fillRect(0, 0, R.w, surfY - 260); }
  ctx.drawImage(R.layers.sun, Math.round(R.w * 0.62), Math.round(Math.max(2, surfY * 0.08)));
  const cl = R.layers.clouds;
  for (let i = 0; i < 6; i++) {
    const c = cl[i % cl.length];
    const x = ((i * 157 + R.t * (3 + i)) % (R.w + 120)) - 60 - R.camX * 0.05;
    ctx.drawImage(c, Math.round(((x % (R.w + 120)) + R.w + 120) % (R.w + 120) - 60), Math.round(Math.max(0, surfY - 130) * 0.5 + surfY * 0.1 + (i % 3) * 22));
  }
  const hf = R.layers.hillsFar, hn = R.layers.hillsNear;
  tileX(ctx, hf, -R.camX * 0.25, surfY - hf.height + 10);
  tileX(ctx, hn, -R.camX * 0.45 + 200, surfY - hn.height + 14);
}
function tile(ctx, img, ox, oy, maxY) {
  const w = img.width, h = img.height;
  let sx = ((ox % w) + w) % w - w, sy = ((oy % h) + h) % h - h;
  for (let y = sy; y < maxY; y += h) for (let x = sx; x < R.w; x += w) ctx.drawImage(img, Math.round(x), Math.round(y));
}
function tileX(ctx, img, ox, y) {
  const w = img.width;
  let sx = ((ox % w) + w) % w - w;
  for (let x = sx; x < R.w; x += w) ctx.drawImage(img, Math.round(x), Math.round(y));
}

function drawTerrain(G, ctx) {
  const cw = CH * TS;
  const c0 = Math.floor(R.camX / cw), c1 = Math.floor((R.camX + R.w) / cw);
  const r0 = Math.max(0, Math.floor(R.camY / cw)), r1 = Math.floor((R.camY + R.h) / cw);
  for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
    if (cx < 0 || cx * CH >= G.world.w || cy * CH >= G.world.h) continue;
    ctx.drawImage(G.world.chunk(cx, cy), Math.round(cx * cw - R.camX), Math.round(cy * cw - R.camY));
  }
  // world side walls (outside map)
  const left = -R.camX, right = G.world.w * TS - R.camX;
  ctx.fillStyle = '#0c0a1c';
  if (left > 0) ctx.fillRect(0, Math.max(0, -R.camY), Math.ceil(left), R.h);
  if (right < R.w) ctx.fillRect(Math.floor(right), Math.max(0, -R.camY), R.w - right + 1, R.h);
}

function drawSurface(G, ctx) {
  if (R.camY > 0) return;
  const def = G.world.def, st = G.st;
  const trees = G.trees();
  def.trees.forEach(function (t, i) {
    const ok = trees[i] && trees[i].stock > 0;
    const img = tree(t.kind, !ok);
    ctx.drawImage(img, Math.round(t.x * TS + 8 - img.width / 2 - R.camX), Math.round(-img.height - R.camY));
  });
  def.buildings.forEach(function (b) {
    let state = '';
    if (b.id === 'rocket') state = st.machines.launchpad && st.machines.launchpad.built ? (st.skills.s_rocket1 ? 'rocket' : 'tower') : 'empty';
    const img = building(b.id, state);
    const x = Math.round(b.x * TS + (b.w * TS - img.width) / 2 - R.camX), y = Math.round(-img.height - R.camY);
    ctx.drawImage(img, x, y);
    if (b.id === 'pad' && ((R.t * 2) | 0) % 2) { ctx.fillStyle = '#7dffb0'; ctx.fillRect(x + 2, y + 6, 2, 1); ctx.fillRect(x + 28, y + 6, 2, 1); }
    if (b.id === 'factory') {
      let busy = false;
      for (const k in st.machines) if (st.machines[k].job && st.machines[k].job.active) busy = true;
      R.smokeT -= 1 / 60;
      if (busy && R.smokeT <= 0) { R.smokeT = 0.25; particle(b.x * TS + 68 + Math.random() * 4, -64, (Math.random() - 0.3) * 8, -14 - Math.random() * 8, 2.5, Math.random() < 0.5 ? '#c8c8d4' : '#9a9aa8', 2, -2); }
      if (busy) { ctx.fillStyle = ((R.t * 3) | 0) % 2 ? '#ffe9a8' : '#ffcc66'; [8, 30, 52].forEach(function (wx) { ctx.fillRect(x + wx + 1, y + 34, 5, 4); }); }
    }
    if (b.id === 'lab' && ((R.t * 1.5) | 0) % 2) { ctx.fillStyle = '#ff4f6d'; ctx.fillRect(x + 50, y, 1, 1); }
  });
}

function drawRobot(G, ctx) {
  if (P.deadT > 0) return;
  const s = G.st.stat;
  const sx = Math.round(P.x - 2 - R.camX), sy = Math.round(P.y - 4 - R.camY);
  const eyes = P.happyT > 0 ? 'happy' : P.energy < s.energyMax * 0.2 ? 'low' : P.blinkT < 0 ? 'blink' : 'open';
  const f = robotFrame({ tread: ((P.treadT * 8) | 0) % 2, eyes: eyes, tip: ((R.t * 2) | 0) % 2 === 0, flip: P.facing < 0 });
  const tier = drillTier(s.drillPower);
  const spin = ((R.t * 20) | 0) % 2;
  if (P.thrusting) {
    const fl = ((R.t * 24) | 0) % 2;
    [4, 10].forEach(function (jx) {
      ctx.fillStyle = '#fff2a0'; ctx.fillRect(sx + jx, sy + 16, 2, 2);
      ctx.fillStyle = '#ff9a2e'; ctx.fillRect(sx + jx, sy + 18, 2, 1 + fl);
      ctx.fillStyle = '#e0481f'; if (fl) ctx.fillRect(sx + jx, sy + 20, 2, 1);
    });
  }
  if (P.hurtT > 0 && ((R.t * 20) | 0) % 2) ctx.globalAlpha = 0.5;
  ctx.drawImage(f, sx, sy);
  if (P.drill) {
    const d = P.drill;
    if (d.dir === 'down') ctx.drawImage(drillFrame(tier, 'down', spin), sx + 5, sy + 16);
    else if (d.dir === 'right') ctx.drawImage(drillFrame(tier, 'right', spin), sx + 13, sy + 8);
    else ctx.drawImage(drillFrame(tier, 'left', spin), sx - 3, sy + 8);
  } else {
    if (P.facing > 0) ctx.drawImage(drillFrame(tier, 'right', 0), sx + 13, sy + 8);
    else ctx.drawImage(drillFrame(tier, 'left', 0), sx - 3, sy + 8);
  }
  ctx.globalAlpha = 1;
}

function drawLighting(G, ctx) {
  const s = G.st.stat, w = G.world;
  const tx0 = Math.max(0, Math.floor(R.camX / TS)), tx1 = Math.min(w.w - 1, Math.floor((R.camX + R.w) / TS));
  const ty0 = Math.max(0, Math.floor(R.camY / TS)), ty1 = Math.min(w.h - 1, Math.floor((R.camY + R.h) / TS));
  if (ty1 < 0) return;
  const pcx = (P.x + P.W / 2) / TS, pcy = (P.y + P.H / 2) / TS;
  const r = s.light;
  // collect nearby light emitters (magma)
  const lights = [];
  for (let y = ty0 - 3; y <= ty1 + 3; y++) for (let x = tx0 - 3; x <= tx1 + 3; x++) {
    const f = w.fgAt(x, y);
    if (f && HOSTS[f].light) lights.push([x + 0.5, y + 0.5, HOSTS[f].light]);
    if (lights.length > 60) break;
  }
  const flick = 0.06 * Math.sin(R.t * 9);
  for (let y = ty0; y <= ty1; y++) {
    const amb = clamp((y - 1) / 8, 0, 1);
    if (amb <= 0) continue;
    for (let x = tx0; x <= tx1; x++) {
      const dx = x + 0.5 - pcx, dy = y + 0.5 - pcy;
      const d = Math.sqrt(dx * dx + dy * dy);
      let lit = P.deadT > 0 ? 0 : clamp(1 - (d - r * 0.3) / (r * 0.75), 0, 1);
      lit = lit * lit * (3 - 2 * lit);
      for (let i = 0; i < lights.length; i++) {
        const L = lights[i], ex = x + 0.5 - L[0], ey = y + 0.5 - L[1];
        const ld = Math.sqrt(ex * ex + ey * ey);
        if (ld < L[2]) lit = Math.max(lit, (1 - ld / L[2]) * (0.85 + flick));
      }
      const dark = amb * (1 - lit);
      const lvl = Math.round(dark * LV);
      if (lvl <= 0) continue;
      ctx.fillStyle = DARK[lvl];
      ctx.fillRect(Math.round(x * TS - R.camX), Math.round(y * TS - R.camY), TS, TS);
    }
  }
}

function drawScanner(G, ctx) {
  if (P.scanT <= 0) return;
  const w = G.world, pcx = Math.floor((P.x + 6) / TS), pcy = Math.floor((P.y + 6) / TS);
  const a = Math.min(1, P.scanT) * (0.6 + 0.4 * Math.sin(R.t * 8));
  const radius = Math.min(14, (6 - P.scanT) * 10 + 2);
  ctx.globalAlpha = a;
  for (let y = pcy - 14; y <= pcy + 14; y++) for (let x = pcx - 14; x <= pcx + 14; x++) {
    if ((x - pcx) * (x - pcx) + (y - pcy) * (y - pcy) > radius * radius) continue;
    const o = w.oreAt(x, y);
    if (!o) continue;
    const c = ITEMS[ORES[o].item].pal[1];
    const sx = Math.round(x * TS - R.camX), sy = Math.round(y * TS - R.camY);
    ctx.fillStyle = c; ctx.fillRect(sx + 1, sy + 1, 14, 1); ctx.fillRect(sx + 1, sy + 14, 14, 1); ctx.fillRect(sx + 1, sy + 1, 1, 14); ctx.fillRect(sx + 14, sy + 1, 1, 14);
    ctx.fillRect(sx + 6, sy + 6, 4, 4);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,80,110,' + (a * 0.6).toFixed(2) + ')';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(Math.round(P.x + 6 - R.camX), Math.round(P.y + 6 - R.camY), radius * TS, 0, Math.PI * 2); ctx.stroke();
}

function drawPrompt(G, ctx) {
  const n = P.near;
  if (!n || P.drill) { R.prompt = null; R.promptKey = ''; return; }
  let label;
  if (n.kind === 'building') {
    if (n.b.id === 'pad') label = P.energy < G.st.stat.energyMax - 0.5 ? 'CHARGING...' : 'FULLY CHARGED';
    else label = (G.touch ? '' : 'E: ') + n.b.name.toUpperCase();
  } else {
    const ok = n.state && n.state.stock > 0;
    label = ok ? (G.touch ? '' : 'E: ') + (n.t.kind === 'oak' ? 'CHOP WOOD' : 'TAP LATEX') : 'REGROWING...';
  }
  if (label !== R.promptKey) { R.promptKey = label; R.prompt = textCanvas(label, '#ffe08a'); }
  const bob = Math.round(Math.sin(R.t * 4));
  ctx.drawImage(R.prompt, Math.round(P.x + 6 - R.camX - R.prompt.width / 2), Math.round(P.y - 14 - R.camY + bob));
}

export function render(G, dt) {
  const ctx = R.ctx;
  R.t += dt;
  // camera follow
  const tx = targetCamX(G), ty = targetCamY(G);
  R.camX += (tx - R.camX) * Math.min(1, dt * 8);
  R.camY += (ty - R.camY) * Math.min(1, dt * 8);
  const shx = fx.shake > 0 ? (Math.random() - 0.5) * fx.shake : 0, shy = fx.shake > 0 ? (Math.random() - 0.5) * fx.shake : 0;
  const cx = R.camX, cy = R.camY;
  R.camX = Math.round(cx + shx); R.camY = Math.round(cy + shy);

  ctx.fillStyle = '#0c0a1c'; ctx.fillRect(0, 0, R.w, R.h);
  drawSky(G, ctx);
  drawTerrain(G, ctx);
  drawSurface(G, ctx);
  drawFx(ctx, R.camX, R.camY);
  drawRobot(G, ctx);
  drawLighting(G, ctx);
  drawScanner(G, ctx);
  drawTexts(ctx, R.camX, R.camY);
  drawPrompt(G, ctx);
  if (R.fade > 0) { ctx.fillStyle = 'rgba(5,4,14,' + Math.min(1, R.fade).toFixed(2) + ')'; ctx.fillRect(0, 0, R.w, R.h); }
  R.camX = cx; R.camY = cy;
}

export function makeCanvas(w, h) { return canvas(w, h); }
