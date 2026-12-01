// "Bit" — the little mining robot. Hand-drawn 16x16 pixel art, pre-rendered into frames.
import { canvas, drawTemplate, px } from './pixel.js';
import { spriteCanvas } from './sprites.js';

const BODY = [
  '.......kk.......',
  '......krrk......',
  '.......kk.......',
  '........k.......',
  '...kkkkkkkkkk...',
  '..kYYYYYYYYYYk..',
  '..kYkkkkkkkkyk..',
  '..kYkvvvvvvkyk..',
  '..kykvvvvvvkyk..',
  '..kykvvvvvvkok..',
  '..kykkkkkkkkok..',
  '..kyyyyyyyyyok..',
  '...kooooooook...',
  '..kttttttttttk..',
  '..ktTttTttTttk..',
  '...kkkkkkkkkk...'
];
const TREAD2 = '..kTttTttTttTk..';

const COLORS = {
  '.': null, k: '#1c1a2c', Y: '#ffe08a', y: '#f7b538', o: '#c06a2a', v: '#1b2440',
  t: '#3b3f54', T: '#8a90b4', a: '#9aa0b8'
};
const EYE = { normal: '#62f6ff', low: '#ff6a5a', happy: '#7dffb0' };

// eye pixel sets inside the visor (cols 5..10, rows 7..9), facing right
const EYES = {
  open: [[7, 7], [7, 8], [9, 7], [9, 8]],
  blink: [[7, 8], [9, 8], [6, 8], [10, 8]],
  happy: [[6, 8], [7, 7], [8, 8], [9, 8], [10, 7]],
  low: [[7, 8], [9, 8], [7, 9], [9, 9]]
};

const frames = {};
export function robotFrame(opts) {
  // opts: tread (0/1), eyes ('open','blink','happy','low'), tip (bool), flip (bool)
  const key = opts.tread + opts.eyes + (opts.tip ? 1 : 0) + (opts.flip ? 1 : 0);
  if (frames[key]) return frames[key];
  const c = canvas(16, 16), ctx = c.getContext('2d');
  const rows = BODY.slice();
  if (opts.tread) rows[14] = TREAD2;
  const map = Object.assign({}, COLORS, { r: opts.tip ? '#ff4f6d' : '#7a2a3a' });
  drawTemplate(ctx, rows, map, 0, 0, false);
  // visor shine
  px(ctx, 5, 7, '#2f3d66');
  const eyeCol = opts.eyes === 'low' ? EYE.low : opts.eyes === 'happy' ? EYE.happy : EYE.normal;
  (EYES[opts.eyes] || EYES.open).forEach(function (p) { px(ctx, p[0], p[1], eyeCol); });
  let out = c;
  if (opts.flip) {
    out = canvas(16, 16);
    const o = out.getContext('2d');
    o.translate(16, 0); o.scale(-1, 1); o.drawImage(c, 0, 0);
  }
  frames[key] = out;
  return out;
}

// Drill bit sprites by tier color, side (pointing right) and down. 2 spin frames.
const DRILL_SIDE = [
  ['kk....', 'kLDk..', 'kDLDLk', 'kLDLDk', 'kDLk..', 'kk....'],
  ['kk....', 'kDLk..', 'kLDLDk', 'kDLDLk', 'kLDk..', 'kk....']
];
const DRILL_DOWN = [
  ['kkkkkk', 'kLDLDk', '.kDLk.', '.kLDk.', '..kk..'],
  ['kkkkkk', 'kDLDLk', '.kLDk.', '.kDLk.', '..kk..']
];
export const DRILL_COLORS = {
  copper: ['#ffbf8a', '#a8521f'], bronze: ['#ffe0a0', '#8a5a1e'], steel: ['#e4ecf8', '#6a7a96'],
  wc: ['#b8bcc6', '#3e4048'], diamond: ['#ffffff', '#6cc8ee']
};
const drillCache = {};
export function drillFrame(tier, dir, f) {
  const key = tier + dir + f;
  if (drillCache[key]) return drillCache[key];
  const cols = DRILL_COLORS[tier] || DRILL_COLORS.copper;
  const tpl = dir === 'down' ? DRILL_DOWN[f] : DRILL_SIDE[f];
  const c = canvas(tpl[0].length, tpl.length);
  drawTemplate(c.getContext('2d'), tpl, { '.': null, k: '#1c1a2c', L: cols[0], D: cols[1] }, 0, 0, dir === 'left');
  drillCache[key] = c;
  return c;
}

export function drillTier(power) {
  if (power >= 10) return 'diamond';
  if (power >= 9) return 'wc';
  if (power >= 7) return 'steel';
  if (power >= 5.5) return 'bronze';
  return 'copper';
}

// Big robot portrait for menus/title: the 32×32 hand-drawn Bit from sprites.js, scaled so the
// result is still 16*scale px like before.
export function robotPortrait(scale) {
  const f = spriteCanvas('bit');
  const c = canvas(16 * scale, 16 * scale), ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(f, 0, 0, 16 * scale, 16 * scale);
  return c;
}
