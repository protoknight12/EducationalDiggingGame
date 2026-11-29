// Particles, floating text and screen shake. Object pools keep GC quiet on old phones.
import { textCanvas } from '../gfx/font.js';

const MAX = 120;
export const fx = { parts: [], texts: [], shake: 0, low: false };

export function setLowFx(v) { fx.low = v; }

export function particle(x, y, vx, vy, life, color, size, grav) {
  const cap = fx.low ? 30 : MAX;
  if (fx.parts.length >= cap) fx.parts.shift();
  fx.parts.push({ x: x, y: y, vx: vx, vy: vy, life: life, max: life, c: color, s: size || 1, g: grav == null ? 300 : grav });
}

export function burst(x, y, colors, n, speed, grav) {
  n = fx.low ? Math.ceil(n / 3) : n;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = (0.3 + Math.random()) * (speed || 60);
    particle(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 20, 0.4 + Math.random() * 0.5, colors[(Math.random() * colors.length) | 0], Math.random() < 0.3 ? 2 : 1, grav);
  }
}

export function floatText(x, y, str, color) {
  if (fx.texts.length > 14) fx.texts.shift();
  fx.texts.push({ x: x, y: y, cv: textCanvas(str, color), life: 1.4, max: 1.4 });
}

export function shake(a) { fx.shake = Math.max(fx.shake, a); }

export function updateFx(dt) {
  for (let i = fx.parts.length - 1; i >= 0; i--) {
    const p = fx.parts[i];
    p.life -= dt;
    if (p.life <= 0) { fx.parts.splice(i, 1); continue; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
  }
  for (let i = fx.texts.length - 1; i >= 0; i--) {
    const t = fx.texts[i];
    t.life -= dt; t.y -= 14 * dt;
    if (t.life <= 0) fx.texts.splice(i, 1);
  }
  fx.shake = Math.max(0, fx.shake - dt * 12);
}

export function drawFx(ctx, camX, camY) {
  for (let i = 0; i < fx.parts.length; i++) {
    const p = fx.parts[i];
    ctx.globalAlpha = Math.min(1, p.life / p.max * 1.5);
    ctx.fillStyle = p.c;
    ctx.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), p.s, p.s);
  }
  ctx.globalAlpha = 1;
}
export function drawTexts(ctx, camX, camY) {
  for (let i = 0; i < fx.texts.length; i++) {
    const t = fx.texts[i];
    ctx.globalAlpha = Math.min(1, t.life / t.max * 2);
    ctx.drawImage(t.cv, Math.round(t.x - camX - t.cv.width / 2), Math.round(t.y - camY));
  }
  ctx.globalAlpha = 1;
}
