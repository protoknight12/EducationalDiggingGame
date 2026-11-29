// Keyboard + multi-touch input. Touch buttons are DOM elements with data-btn attributes.
export const input = {
  left: false, right: false, down: false, up: false,
  pressed: {},   // one-shot actions this frame: action, scan, beacon, dynamite, menu, book
  usingTouch: false,
  enabled: true
};

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down',
  ArrowUp: 'up', KeyW: 'up', Space: 'up'
};
const ACTIONS = { KeyE: 'action', Enter: 'action', KeyQ: 'scan', KeyT: 'beacon', KeyX: 'dynamite', Escape: 'menu', KeyB: 'book', KeyI: 'inventory', KeyJ: 'quests' };
// Older browsers lack e.code — fall back to e.key / keyCode
const KEYCODE = { 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 32: 'Space', 65: 'KeyA', 68: 'KeyD', 83: 'KeyS', 87: 'KeyW', 69: 'KeyE', 13: 'Enter', 81: 'KeyQ', 84: 'KeyT', 88: 'KeyX', 27: 'Escape', 66: 'KeyB', 73: 'KeyI', 74: 'KeyJ' };

function codeOf(e) { return e.code || KEYCODE[e.keyCode] || ''; }

export function initInput(onAnyInput) {
  window.addEventListener('keydown', function (e) {
    const c = codeOf(e);
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (KEYMAP[c]) { input[KEYMAP[c]] = true; e.preventDefault(); }
    if (ACTIONS[c] && !e.repeat) { input.pressed[ACTIONS[c]] = true; e.preventDefault(); }
    if (onAnyInput) onAnyInput();
  });
  window.addEventListener('keyup', function (e) {
    const c = codeOf(e);
    if (KEYMAP[c]) input[KEYMAP[c]] = false;
  });
  window.addEventListener('blur', releaseAll);
}

export function releaseAll() { input.left = input.right = input.down = input.up = false; }

export function consume(name) {
  if (input.pressed[name]) { input.pressed[name] = false; return true; }
  return false;
}
export function clearPressed() { input.pressed = {}; }

// Touch pad: tracks every active touch and maps it to whichever button rect contains it,
// so sliding a thumb between buttons works.
export function initTouch(root, onFirstTouch) {
  const btns = Array.prototype.slice.call(root.querySelectorAll('[data-btn]'));
  let rects = [];
  function measure() { rects = btns.map(function (b) { const r = b.getBoundingClientRect(); return { b: b, name: b.getAttribute('data-btn'), r: r }; }); }
  window.addEventListener('resize', function () { setTimeout(measure, 50); });
  setTimeout(measure, 100);
  const held = {};
  function hit(x, y) {
    for (let i = 0; i < rects.length; i++) {
      const q = rects[i].r, pad = rects[i].name === 'up' ? 16 : 8; // generous target for the jetpack
      if (x >= q.left - pad && x <= q.right + pad && y >= q.top - pad && y <= q.bottom + pad) return rects[i];
    }
    return null;
  }
  function update(e) {
    if (!rects.length || rects[0].r.width === 0) measure();
    const now = {};
    for (let i = 0; i < e.touches.length; i++) {
      const t = e.touches[i];
      const h = hit(t.clientX, t.clientY);
      if (h) now[h.name] = h.b;
    }
    ['left', 'right', 'down', 'up'].forEach(function (k) { input[k] = !!now[k]; });
    let fresh = false;
    for (const k in now) {
      if (held[k]) continue;
      fresh = true;
      if (['left', 'right', 'down', 'up'].indexOf(k) < 0) input.pressed[k] = true;
    }
    if (fresh && navigator.vibrate) { try { navigator.vibrate(8); } catch (err) { /* not allowed */ } }
    btns.forEach(function (b) { const n = b.getAttribute('data-btn'); if (now[n]) b.classList.add('on'); else b.classList.remove('on'); });
    for (const k in held) delete held[k];
    for (const k in now) held[k] = true;
  }
  function start(e) {
    if (!input.usingTouch) { input.usingTouch = true; if (onFirstTouch) onFirstTouch(); }
    update(e); e.preventDefault();
  }
  root.addEventListener('touchstart', start, { passive: false });
  root.addEventListener('touchmove', function (e) { update(e); e.preventDefault(); }, { passive: false });
  root.addEventListener('touchend', function (e) { update(e); e.preventDefault(); }, { passive: false });
  root.addEventListener('touchcancel', function (e) { update(e); }, { passive: false });
  // Mouse support for the on-screen pad (handy for testing on PC)
  let mouseBtn = null;
  root.addEventListener('mousedown', function (e) {
    const h = hit(e.clientX, e.clientY); if (!h) return;
    mouseBtn = h.name;
    if (['left', 'right', 'down', 'up'].indexOf(h.name) >= 0) input[h.name] = true; else input.pressed[h.name] = true;
    h.b.classList.add('on');
  });
  window.addEventListener('mouseup', function () {
    if (!mouseBtn) return;
    if (['left', 'right', 'down', 'up'].indexOf(mouseBtn) >= 0) input[mouseBtn] = false;
    btns.forEach(function (b) { b.classList.remove('on'); });
    mouseBtn = null;
  });
  return { measure: measure };
}
