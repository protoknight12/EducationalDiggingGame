// Small shared helpers. Kept ES2015-friendly for older browsers.

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }

// Deterministic PRNG (mulberry32)
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + (seed | 0) * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// 1D smooth value noise
export function noise1(x, seed) {
  const i = Math.floor(x), f = x - i;
  const a = hash2(i, 0, seed), b = hash2(i + 1, 0, seed);
  const u = f * f * (3 - 2 * f);
  return a + (b - a) * u;
}

export function noise2(x, y, seed) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

export function hash3(x, y, z, seed) {
  let h = (x * 374761393 + y * 668265263 + z * 1442695041 + (seed | 0) * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// 3D smooth value noise (0..1)
export function noise3(x, y, z, seed) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), uz = fz * fz * (3 - 2 * fz);
  const a = lerp(hash3(ix, iy, iz, seed), hash3(ix + 1, iy, iz, seed), ux);
  const b = lerp(hash3(ix, iy + 1, iz, seed), hash3(ix + 1, iy + 1, iz, seed), ux);
  const c = lerp(hash3(ix, iy, iz + 1, seed), hash3(ix + 1, iy, iz + 1, seed), ux);
  const d = lerp(hash3(ix, iy + 1, iz + 1, seed), hash3(ix + 1, iy + 1, iz + 1, seed), ux);
  return lerp(lerp(a, b, uy), lerp(c, d, uy), uz);
}

export function fmtNum(n) {
  n = Math.floor(n);
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.0', '') + 'M';
  if (n >= 10000) return (n / 1000).toFixed(1).replace('.0', '') + 'k';
  return String(n);
}

export function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  if (s < 60) return s + 's';
  const m = Math.floor(s / 60), r = s % 60;
  return m + 'm' + (r < 10 ? '0' : '') + r + 's';
}

// Turn "Cu2CO3(OH)2" into HTML with subscripts. Digits right after a letter or ')' become subscripts.
// Leading coefficients ("2Fe") stay normal. "^" marks a superscript run (e.g. "^3He").
export function formulaHTML(f) {
  if (!f) return '';
  let out = '', i = 0;
  while (i < f.length) {
    const ch = f[i];
    if (ch === '^') {
      let j = i + 1, s = '';
      while (j < f.length && /[0-9+\-]/.test(f[j])) { s += f[j]; j++; }
      out += '<sup>' + s + '</sup>'; i = j; continue;
    }
    if (/[0-9.]/.test(ch) && i > 0 && /[A-Za-z)\]]/.test(f[i - 1])) {
      let j = i, s = '';
      while (j < f.length && /[0-9.]/.test(f[j])) { s += f[j]; j++; }
      out += '<sub>' + s + '</sub>'; i = j; continue;
    }
    if (ch === '<') { out += '&lt;'; i++; continue; }
    if (ch === '>') { out += '&gt;'; i++; continue; }
    if (ch === '&') { out += '&amp;'; i++; continue; }
    out += ch; i++;
  }
  return out;
}

// Parse a chemical formula into element counts. Supports nesting and decimals: "Fe0.92Ni0.08".
export function parseFormula(f) {
  let i = 0;
  function num() {
    let s = '';
    while (i < f.length && /[0-9.]/.test(f[i])) s += f[i++];
    return s ? parseFloat(s) : 1;
  }
  function group() {
    const counts = {};
    while (i < f.length) {
      const ch = f[i];
      if (ch === '(' || ch === '[') {
        i++;
        const inner = group();
        i++; // closing
        const n = num();
        for (const k in inner) counts[k] = (counts[k] || 0) + inner[k] * n;
      } else if (ch === ')' || ch === ']') {
        return counts;
      } else if (/[A-Z]/.test(ch)) {
        let sym = ch; i++;
        while (i < f.length && /[a-z]/.test(f[i])) sym += f[i++];
        const n = num();
        counts[sym] = (counts[sym] || 0) + n;
      } else {
        i++;
      }
    }
    return counts;
  }
  return group();
}

export function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

export function esc(s) {
  return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
}
