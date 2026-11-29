// Pixel-art helpers: canvases, color math and template rendering.

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return c;
}

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex(r, g, b) {
  return '#' + ((1 << 24) | (clamp255(r) << 16) | (clamp255(g) << 8) | clamp255(b)).toString(16).slice(1);
}
function clamp255(v) { v = Math.round(v); return v < 0 ? 0 : v > 255 ? 255 : v; }

// Mix toward black (amt<0) or white (amt>0).
export function shade(hex, amt) {
  const c = hexToRgb(hex);
  if (amt < 0) return rgbToHex(c[0] * (1 + amt), c[1] * (1 + amt), c[2] * (1 + amt));
  return rgbToHex(c[0] + (255 - c[0]) * amt, c[1] + (255 - c[1]) * amt, c[2] + (255 - c[2]) * amt);
}
export function mix(a, b, t) {
  const x = hexToRgb(a), y = hexToRgb(b);
  return rgbToHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
}

// Draw a string template. map: char -> color (or null for transparent).
export function drawTemplate(ctx, rows, map, ox, oy, flip) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const col = map[row[x]];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + (flip ? row.length - 1 - x : x), oy + y, 1, 1);
    }
  }
}

export function templateCanvas(rows, map, flip) {
  const c = canvas(rows[0].length, rows.length);
  drawTemplate(c.getContext('2d'), rows, map, 0, 0, flip);
  return c;
}

// Palette roles used by item templates: h highlight, l light, m mid, d dark, o outline.
export function palMap(pal, extra) {
  const m = { '.': null, h: pal[0], l: pal[1], m: pal[2], d: pal[3], o: shade(pal[3], -0.55) };
  if (extra) for (const k in extra) m[k] = extra[k];
  return m;
}

export function px(ctx, x, y, col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
export function rect(ctx, x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
