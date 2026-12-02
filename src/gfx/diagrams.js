// Structure diagrams for the encyclopedia: crystal unit cells, metal lattices, molecules, polymers…
import { ELEMENTS } from '../data/elements.js';
import { rng } from '../util.js';

const BG = '#14122a', LINE = '#7a84b8', TXT = '#e8ecff';
const FONT = '11px "Pixelify Sans", monospace';

function atom(ctx, x, y, r, col, label) {
  ctx.fillStyle = '#0a0818'; ctx.beginPath(); ctx.arc(x + 1, y + 1, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.35, 0, Math.PI * 2); ctx.fill();
  if (label) {
    ctx.fillStyle = isLight(col) ? '#141226' : '#ffffff';
    ctx.font = 'bold ' + Math.max(9, Math.round(r * 0.9)) + 'px "Pixelify Sans", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 1);
  }
}
function isLight(hex) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 150;
}
function line(ctx, a, b, col, w, dash) {
  ctx.strokeStyle = col || LINE; ctx.lineWidth = w || 2;
  if (dash && ctx.setLineDash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  if (dash && ctx.setLineDash) ctx.setLineDash([]);
}
function label(ctx, text, W, H) {
  ctx.fillStyle = TXT; ctx.font = FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, W / 2, H - 8);
}
function col(sym) { return (ELEMENTS[sym] || { color: '#cccccc' }).color; }

// Oblique projection of a 3D point
function P(cx, cy, S) {
  return function (x, y, z) { return [cx + (x + z * 0.5) * S, cy - (y + z * 0.32) * S]; };
}

function cellVectors(sys) {
  switch (sys) {
    case 'tetragonal': return [[1, 0, 0], [0, 0, 1], [0, 1.5, 0]];
    case 'orthorhombic': return [[1.3, 0, 0], [0, 0, 0.8], [0, 1.45, 0]];
    case 'monoclinic': return [[1.25, 0, 0], [0, 0, 0.9], [0.42, 1.35, 0]];
    case 'triclinic': return [[1.15, 0.08, 0.1], [0.22, 0.05, 0.95], [0.38, 1.3, 0.22]];
    case 'trigonal': return [[1.05, 0.15, 0.1], [0.45, 0.2, 0.95], [0.35, 1.15, 0.3]];
    default: return [[1, 0, 0], [0, 0, 1], [0, 1, 0]];
  }
}

function drawCell(ctx, W, H, sys, colors, extra) {
  const v = cellVectors(sys);
  const S = 62;
  const p = P(W / 2 - 52, H / 2 + 34, S);
  const corners = [];
  for (let i = 0; i < 8; i++) {
    const a = i & 1, b = (i >> 1) & 1, c = (i >> 2) & 1;
    corners.push([a * v[0][0] + b * v[1][0] + c * v[2][0], a * v[0][1] + b * v[1][1] + c * v[2][1], a * v[0][2] + b * v[1][2] + c * v[2][2]]);
  }
  const edges = [];
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) { const d = i ^ j; if (d === 1 || d === 2 || d === 4) edges.push([i, j]); }
  edges.forEach(function (e) {
    const back = (e[0] & 2) && (e[1] & 2);
    line(ctx, p.apply(null, corners[e[0]]), p.apply(null, corners[e[1]]), back ? '#4a5280' : LINE, 2, back ? [3, 3] : null);
  });
  const pts = corners.map(function (c) { return { c: c, k: 0 }; });
  function mid(list) { const s = [0, 0, 0]; list.forEach(function (i) { s[0] += corners[i][0]; s[1] += corners[i][1]; s[2] += corners[i][2]; }); return [s[0] / list.length, s[1] / list.length, s[2] / list.length]; }
  if (extra === 'fcc') [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 4, 5], [2, 3, 6, 7], [0, 2, 4, 6], [1, 3, 5, 7]].forEach(function (f) { pts.push({ c: mid(f), k: 1 }); });
  if (extra === 'bcc') pts.push({ c: mid([0, 1, 2, 3, 4, 5, 6, 7]), k: 1 });
  pts.sort(function (a, b) { return b.c[2] - a.c[2]; });
  pts.forEach(function (q) {
    const s = p(q.c[0], q.c[1], q.c[2]);
    atom(ctx, s[0], s[1], q.k ? 8 : 7, colors[q.k % colors.length]);
  });
}

function drawHex(ctx, W, H, colors, hcp) {
  const cx = W / 2, cy = H / 2 + 8, R = 46, h = 70, sq = 0.38;
  const top = [], bot = [];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const x = cx + Math.cos(a) * R, yo = Math.sin(a) * R * sq;
    top.push([x, cy - h / 2 + yo]); bot.push([x, cy + h / 2 + yo]);
  }
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6, back = i >= 3 && i <= 5 && j !== 0 ? false : false;
    line(ctx, top[i], top[j]); line(ctx, bot[i], bot[j], i >= 3 ? '#4a5280' : LINE, 2, i >= 3 ? [3, 3] : null);
    line(ctx, top[i], bot[i], (i === 4 || i === 5) ? '#4a5280' : LINE, 2, (i === 4 || i === 5) ? [3, 3] : null);
    void back;
  }
  const atoms = [];
  for (let i = 0; i < 6; i++) { atoms.push([top[i], 0]); atoms.push([bot[i], 0]); }
  atoms.push([[cx, cy - h / 2], 1]); atoms.push([[cx, cy + h / 2], 1]);
  if (hcp) { [0, 2, 4].forEach(function (k) { const a = k * Math.PI / 3 + Math.PI / 6; atoms.push([[cx + Math.cos(a) * R * 0.5, cy + Math.sin(a) * R * 0.5 * sq], 1]); }); }
  atoms.sort(function (a, b) { return a[0][1] - b[0][1]; });
  atoms.forEach(function (a) { atom(ctx, a[0][0], a[0][1], 7, colors[a[1] % colors.length]); });
}

function drawRockSalt(ctx, W, H, colors) {
  const p = P(W / 2 - 50, H / 2 + 34, 34);
  const pts = [];
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) pts.push([x, y, z, (x + y + z) % 2]);
  [[0, 0, 0, 2, 0, 0], [0, 0, 0, 0, 2, 0], [0, 0, 0, 0, 0, 2], [2, 0, 0, 2, 2, 0], [2, 0, 0, 2, 0, 2], [0, 2, 0, 2, 2, 0], [0, 2, 0, 0, 2, 2], [0, 0, 2, 2, 0, 2], [0, 0, 2, 0, 2, 2], [2, 2, 0, 2, 2, 2], [2, 0, 2, 2, 2, 2], [0, 2, 2, 2, 2, 2]]
    .forEach(function (e) { line(ctx, p(e[0], e[1], e[2]), p(e[3], e[4], e[5]), '#4a5280', 1); });
  pts.sort(function (a, b) { return b[2] - a[2]; });
  pts.forEach(function (q) { const s = p(q[0], q[1], q[2]); atom(ctx, s[0], s[1], q[3] ? 8 : 6, colors[q[3] ? 0 : 1] || colors[0]); });
}

function drawDiamond(ctx, W, H, c0) {
  const p = P(W / 2 - 48, H / 2 + 36, 62);
  const fcc = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5], [0.5, 1, 0.5], [0.5, 0.5, 1]];
  const inner = [[0.25, 0.25, 0.25], [0.75, 0.75, 0.25], [0.75, 0.25, 0.75], [0.25, 0.75, 0.75]];
  [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 4], [2, 6], [3, 5], [3, 6], [4, 7], [5, 7], [6, 7]].forEach(function (e) { line(ctx, p.apply(null, fcc[e[0]]), p.apply(null, fcc[e[1]]), '#3a4270', 1, [3, 3]); });
  inner.forEach(function (a) {
    fcc.forEach(function (b) {
      const d = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
      if (d < 0.8) line(ctx, p.apply(null, a), p.apply(null, b), LINE, 3);
    });
  });
  const all = fcc.map(function (q) { return [q, 0]; }).concat(inner.map(function (q) { return [q, 1]; }));
  all.sort(function (a, b) { return b[0][2] - a[0][2]; });
  all.forEach(function (a) { const s = p.apply(null, a[0]); atom(ctx, s[0], s[1], a[1] ? 8 : 6, a[1] ? c0 : shadeHex(c0, 0.5)); });
}
function shadeHex(hex, t) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 'rgb(' + Math.round(r * t + 20 * (1 - t)) + ',' + Math.round(g * t + 18 * (1 - t)) + ',' + Math.round(b * t + 42 * (1 - t)) + ')';
}

function drawLayers(ctx, W, H, colors) {
  for (let L = 0; L < 3; L++) {
    const oy = 40 + L * 42, ox = 30 + (L % 2) * 14;
    const pts = [];
    for (let r = 0; r < 3; r++) for (let q = 0; q < 6; q++) {
      const x = ox + q * 34 + (r % 2) * 17, y = oy + r * 9;
      pts.push([x, y]);
    }
    pts.forEach(function (a, i) { pts.forEach(function (b, j) { if (j > i) { const dx = a[0] - b[0], dy = (a[1] - b[1]) * 2; if (Math.sqrt(dx * dx + dy * dy) < 36) line(ctx, a, b, LINE, 2); } }); });
    pts.forEach(function (a) { atom(ctx, a[0], a[1], 4.5, colors[0]); });
    if (L < 2) line(ctx, [W - 26, oy + 12], [W - 26, oy + 38], '#5a6290', 1, [2, 3]);
  }
}

function drawAmorphous(ctx, W, H, colors) {
  const R = rng(7), pts = [];
  for (let i = 0; i < 26; i++) pts.push([24 + R() * (W - 48), 18 + R() * (H - 58), i % 3 === 0 ? 0 : 1]);
  pts.forEach(function (a, i) {
    const ds = pts.map(function (b, j) { return [j, (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1])]; }).sort(function (x, y) { return x[1] - y[1]; });
    for (let k = 1; k <= 2; k++) line(ctx, a, pts[ds[k][0]], LINE, 2);
  });
  pts.forEach(function (a) { atom(ctx, a[0], a[1], a[2] ? 5 : 7, colors[a[2] % colors.length]); });
}

function drawChain(ctx, W, H, y0, withS) {
  const pts = [];
  for (let i = 0; i < 9; i++) pts.push([20 + i * ((W - 40) / 8), y0 + (i % 2 ? -12 : 12)]);
  for (let i = 0; i < pts.length - 1; i++) line(ctx, pts[i], pts[i + 1], LINE, 3);
  if (withS) {
    pts.forEach(function (p, i) { if (i % 2 === 0) { line(ctx, p, [p[0] + 6, p[1] + 14], '#9a9ab8', 2); atom(ctx, p[0] + 6, p[1] + 14, 3.5, col('H')); } });
  }
  pts.forEach(function (p) { atom(ctx, p[0], p[1], 6, col('C')); });
  return pts;
}

function drawPolymer(ctx, W, H, vulcanized) {
  const a = drawChain(ctx, W, H, 50, !vulcanized);
  if (vulcanized) {
    const b = drawChain(ctx, W, H, 118, false);
    [1, 5].forEach(function (i) {
      const m1 = [a[i][0], a[i][1] + 10], m2 = [b[i][0], b[i][1] - 10];
      line(ctx, a[i], m1, '#d8c820', 3); line(ctx, m1, m2, '#d8c820', 3); line(ctx, m2, b[i], '#d8c820', 3);
      atom(ctx, m1[0], m1[1] + 6, 6, col('S'), 'S'); atom(ctx, m2[0], m2[1] - 6, 6, col('S'), 'S');
    });
  }
}

function drawCellulose(ctx, W, H) {
  const rings = 3, rw = 60;
  for (let r = 0; r < rings; r++) {
    const cx = 44 + r * (rw + 14), cy = 70 + (r % 2 ? 8 : -8);
    const pts = [];
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; pts.push([cx + Math.cos(a) * 22, cy + Math.sin(a) * 15]); }
    for (let i = 0; i < 6; i++) line(ctx, pts[i], pts[(i + 1) % 6], LINE, 3);
    pts.forEach(function (p, i) { atom(ctx, p[0], p[1], i === 4 ? 6 : 5, i === 4 ? col('O') : col('C')); });
    atom(ctx, cx, cy + 34, 4, col('O')); line(ctx, pts[1], [cx, cy + 30], '#9a9ab8', 2); atom(ctx, cx + 8, cy + 44, 3, col('H'));
    if (r < rings - 1) { const o = [cx + 37, cy + (r % 2 ? -2 : 6)]; line(ctx, pts[0], o, LINE, 3); atom(ctx, o[0], o[1], 5, col('O')); }
  }
}

function drawAlloy(ctx, W, H, main, other, interstitial) {
  const nx = 7, ny = 4, sx = (W - 40) / (nx - 1), sy = (H - 70) / (ny - 1);
  const subs = [[2, 1], [5, 2], [1, 3]];
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const isSub = !interstitial && subs.some(function (s) { return s[0] === x && s[1] === y; });
    atom(ctx, 20 + x * sx, 26 + y * sy, isSub ? 12 : 10, isSub ? other : main);
  }
  if (interstitial) [[1, 0], [4, 1], [2, 2], [5, 0]].forEach(function (s) { atom(ctx, 20 + (s[0] + 0.5) * sx, 26 + (s[1] + 0.5) * sy, 4, other); });
}

const MOLS = {
  water: { atoms: [['O', 0, 0], ['H', -34, 26], ['H', 34, 26]], bonds: [[0, 1], [0, 2]], note: '104.5° bent' },
  h2: { atoms: [['H', -18, 0], ['H', 18, 0]], bonds: [[0, 1]] },
  o2: { atoms: [['O', -20, 0], ['O', 20, 0]], bonds: [[0, 1, 2]] },
  cl2: { atoms: [['Cl', -22, 0], ['Cl', 22, 0]], bonds: [[0, 1]] },
  h2so4: { atoms: [['S', 0, 0], ['O', -32, -26], ['O', 32, -26], ['O', -32, 26], ['O', 32, 26], ['H', -58, 36], ['H', 58, 36]], bonds: [[0, 1, 2], [0, 2, 2], [0, 3], [0, 4], [3, 5], [4, 6]] },
  hcl: { atoms: [['Cl', -14, 0], ['H', 26, 0]], bonds: [[0, 1]], note: 'polar: Cl pulls the electrons' },
  nh3: { atoms: [['N', 0, -6], ['H', -36, 22], ['H', 36, 22], ['H', 0, 34]], bonds: [[0, 1], [0, 2], [0, 3]], note: 'trigonal pyramid, 107°' },
  ticl4: { atoms: [['Ti', 0, 4], ['Cl', 0, -44], ['Cl', -42, 26], ['Cl', 42, 26], ['Cl', 0, 40]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4]], note: 'tetrahedral' }
};
function drawMolecule(ctx, W, H, key) {
  const m = MOLS[key];
  if (!m) return;
  const cx = W / 2, cy = H / 2 - 8;
  m.bonds.forEach(function (b) {
    const a = m.atoms[b[0]], c = m.atoms[b[1]];
    if (b[2] === 2) {
      const dx = c[2] - a[2], dy = -(c[1] - a[1]), l = Math.sqrt(dx * dx + dy * dy) || 1, ox = dx / l * 3, oy = dy / l * 3;
      line(ctx, [cx + a[1] + ox, cy + a[2] + oy], [cx + c[1] + ox, cy + c[2] + oy], LINE, 3);
      line(ctx, [cx + a[1] - ox, cy + a[2] - oy], [cx + c[1] - ox, cy + c[2] - oy], LINE, 3);
    } else line(ctx, [cx + a[1], cy + a[2]], [cx + c[1], cy + c[2]], LINE, 4);
  });
  m.atoms.forEach(function (a) {
    const r = a[0] === 'H' ? 9 : a[0].length > 1 || a[0] === 'S' ? 15 : 13;
    atom(ctx, cx + a[1], cy + a[2], r, col(a[0]), a[0]);
  });
  if (m.note) { ctx.fillStyle = '#9aa4d8'; ctx.font = FONT; ctx.textAlign = 'center'; ctx.fillText(m.note, cx, cy + 58); }
}

function drawNucleus(ctx, W, H) {
  const cx = W / 2, cy = H / 2 - 6;
  ctx.strokeStyle = '#4a5280'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse ? ctx.ellipse(cx, cy, 70, 30, 0, 0, Math.PI * 2) : ctx.arc(cx, cy, 50, 0, Math.PI * 2); ctx.stroke();
  atom(ctx, cx - 8, cy - 4, 11, '#ff5a5a', 'p');
  atom(ctx, cx + 9, cy - 3, 11, '#ff5a5a', 'p');
  atom(ctx, cx, cy + 10, 11, '#9aa0b8', 'n');
  atom(ctx, cx - 70, cy, 5, '#62f6ff'); atom(ctx, cx + 68, cy - 6, 5, '#62f6ff');
  ctx.fillStyle = '#9aa4d8'; ctx.font = FONT; ctx.textAlign = 'center';
  ctx.fillText('2 protons + 1 neutron', cx, cy + 50);
}

const ROCK_PALS = {
  granite: ['#e8a8a0', '#f4f4f0', '#2a2328', '#c8b8b0'], basalt: ['#3a3c4b', '#5a5e70', '#262733', '#7a7e90'],
  soil: ['#7a4f31', '#9a6a43', '#c08a5a', '#3a5a2a'], sandstone: ['#cf8f5a', '#e7b07a', '#b07145', '#f4d8b0'],
  kimberlite: ['#5b7f6e', '#436153', '#a8e060', '#2c4338'], peridotite: ['#5a8a3c', '#45532d', '#7aaa4c', '#2a3a1a'],
  regolith: ['#a6a6ad', '#85858c', '#c9c9cf', '#5e5e66'], chondrite: ['#6b5f50', '#8a7d6b', '#d8dce6', '#352f28'],
  sand: ['#e8c97c', '#f6e3a6', '#d1ab5e', '#ffffff']
};
function drawRock(ctx, W, H, id, pal) {
  const p = ROCK_PALS[id] || pal;
  const R = rng(id.length * 77 + 3), n = 9, m = 5, cw = (W - 30) / n, ch = (H - 50) / m;
  const pts = [];
  for (let y = 0; y <= m; y++) { pts.push([]); for (let x = 0; x <= n; x++) pts[y].push([15 + x * cw + (x > 0 && x < n ? (R() - 0.5) * cw * 0.7 : 0), 10 + y * ch + (y > 0 && y < m ? (R() - 0.5) * ch * 0.7 : 0)]); }
  for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) {
    ctx.fillStyle = p[(R() * p.length) | 0];
    ctx.beginPath(); const a = pts[y][x], b = pts[y][x + 1], c = pts[y + 1][x + 1], d = pts[y + 1][x];
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(10,8,24,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
}

function drawMohs(ctx, W, H) {
  const names = ['Talc', 'Gypsum', 'Calcite', 'Fluorite', 'Apatite', 'Feldspar', 'Quartz', 'Topaz', 'Corundum', 'Diamond'];
  const x0 = 16, w = (W - 32) / 10;
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    ctx.fillStyle = 'hsl(' + (200 - t * 200) + ',70%,' + (45 + t * 10) + '%)';
    ctx.fillRect(x0 + i * w, 40, w - 2, 26);
    ctx.fillStyle = '#141226'; ctx.font = 'bold 12px "Pixelify Sans", monospace'; ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), x0 + i * w + w / 2 - 1, 58);
    ctx.save(); ctx.translate(x0 + i * w + w / 2, 74); ctx.rotate(0.9);
    ctx.fillStyle = TXT; ctx.font = '9px "Pixelify Sans", monospace'; ctx.textAlign = 'left'; ctx.fillText(names[i], 0, 0); ctx.restore();
  }
  const drills = [['Cu', 4], ['Bronze', 5.5], ['Steel', 7], ['WC', 9], ['Diamond', 10.5]];
  drills.forEach(function (d, k) {
    const x = x0 + (Math.min(d[1], 10) - 0.5) * w;
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 1, 22 - (k % 2) * 8, 2, 18 + (k % 2) * 8);
    ctx.font = '9px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillText(d[0], x, 18 - (k % 2) * 8);
  });
}

// Main entry
export function drawStructure(cnv, it, compColors) {
  const ctx = cnv.getContext('2d');
  const k = cnv._k || 1;
  const W = cnv.width / k, H = cnv.height / k;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  const colors = compColors && compColors.length ? compColors : [it.pal[1], it.pal[2]];
  const s = it.struct || 'none';
  let lab = it.crystal || '';
  if (/^(cubic|tetragonal|orthorhombic|monoclinic|triclinic|trigonal)$/.test(s)) {
    drawCell(ctx, W, H, s, colors); lab = s[0].toUpperCase() + s.slice(1) + ' crystal system';
  } else if (s === 'hexagonal') { drawHex(ctx, W, H, colors, false); lab = 'Hexagonal crystal system'; }
  else if (s === 'fcc') { drawCell(ctx, W, H, 'cubic', [colors[0], colors[0]], 'fcc'); lab = 'Face-centred cubic metal lattice'; }
  else if (s === 'bcc') { drawCell(ctx, W, H, 'cubic', [colors[0], colors[colors.length > 1 ? 1 : 0]], 'bcc'); lab = 'Body-centred cubic lattice'; }
  else if (s === 'hcp') { drawHex(ctx, W, H, [colors[0], colors[0]], true); lab = 'Hexagonal close-packed lattice'; }
  else if (s === 'rocksalt') { drawRockSalt(ctx, W, H, colors); lab = 'Rock-salt structure (alternating ions)'; }
  else if (s === 'diamond') { drawDiamond(ctx, W, H, colors[0]); lab = 'Diamond cubic: every atom bonds to 4 others'; }
  else if (s === 'graphite' || s === 'layers') { drawLayers(ctx, W, H, colors); lab = s === 'graphite' ? 'Stacked hexagonal graphene sheets' : 'Layered sheet structure'; }
  else if (s === 'amorphous') { drawAmorphous(ctx, W, H, colors.length > 1 ? colors : [colors[0], '#ff3b3b']); lab = 'Amorphous: no long-range order'; }
  else if (s === 'polymer') { drawPolymer(ctx, W, H, false); lab = 'Polyisoprene chain (C₅H₈)ₙ'; }
  else if (s === 'vulcanized') { drawPolymer(ctx, W, H, true); lab = 'Chains cross-linked by sulfur bridges'; }
  else if (s === 'cellulose') { drawCellulose(ctx, W, H); lab = 'Cellulose: chained glucose rings'; }
  else if (s === 'alloy') {
    if (it.id === 'steel') { drawAlloy(ctx, W, H, col('Fe'), col('C'), true); lab = 'Small C atoms in gaps between Fe atoms'; }
    else { drawAlloy(ctx, W, H, col('Cu'), col('Sn'), false); lab = 'Large Sn atoms replacing some Cu atoms'; }
  }
  else if (s.indexOf('mol:') === 0) { drawMolecule(ctx, W, H, s.slice(4)); lab = 'Molecule'; }
  else if (s === 'nucleus') { drawNucleus(ctx, W, H); lab = 'Helium-3 nucleus'; }
  else if (s === 'rock') { drawRock(ctx, W, H, it.id, it.pal); lab = 'Mixture of mineral grains'; }
  else if (s === 'mohs') { drawMohs(ctx, W, H); lab = 'Mohs scale + your drill tiers'; }
  else return false;
  label(ctx, lab, W, H);
  return true;
}
