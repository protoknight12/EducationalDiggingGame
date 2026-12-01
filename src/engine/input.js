// Input for the first-person game: keyboard + mouse (pointer lock or drag-look) and a touch layout
// (left thumb = move joystick, right thumb = look, buttons for drill / thrust / use / scan).
// See kb/controls.md.
export const input = {
  fwd: 0, strafe: 0,        // -1..1 movement axes (keyboard or joystick)
  up: false, down: false,   // thrust / descend
  drill: false,
  lookDX: 0, lookDY: 0,     // accumulated look deltas in pixels, consumed each frame
  pressed: {},              // one-shot: action, scan, beacon, dynamite, menu, book, inventory, quests
  usingTouch: false, locked: false, enabled: true, lockFailed: false
};

const keys = {};
const MOVE = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
const ACTIONS = { KeyE: 'action', Enter: 'action', KeyQ: 'scan', KeyT: 'beacon', KeyX: 'dynamite', Escape: 'menu', KeyB: 'book', KeyI: 'inventory', KeyJ: 'quests', KeyM: 'menu' };
const KEYCODE = { 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 32: 'Space', 16: 'ShiftLeft', 65: 'KeyA', 68: 'KeyD', 83: 'KeyS', 87: 'KeyW', 69: 'KeyE', 13: 'Enter', 81: 'KeyQ', 84: 'KeyT', 88: 'KeyX', 27: 'Escape', 66: 'KeyB', 73: 'KeyI', 74: 'KeyJ', 70: 'KeyF', 67: 'KeyC', 77: 'KeyM' };
function codeOf(e) { return e.code || KEYCODE[e.keyCode] || ''; }

let joy = { x: 0, y: 0 };
function recompute() {
  let f = 0, s = 0;
  if (keys.f) f += 1; if (keys.b) f -= 1; if (keys.r) s += 1; if (keys.l) s -= 1;
  f += joy.y; s += joy.x;
  input.fwd = Math.max(-1, Math.min(1, f)); input.strafe = Math.max(-1, Math.min(1, s));
}

export function initInput(canvas, onAnyInput, onUnlock) {
  window.addEventListener('keydown', function (e) {
    const c = codeOf(e);
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (MOVE[c]) { keys[MOVE[c]] = true; recompute(); e.preventDefault(); }
    if (c === 'Space') { input.up = true; e.preventDefault(); }
    if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyC') input.down = true;
    if (c === 'KeyF') input.drill = true;
    if (ACTIONS[c] && !e.repeat) { input.pressed[ACTIONS[c]] = true; e.preventDefault(); }
    if (onAnyInput) onAnyInput();
  });
  window.addEventListener('keyup', function (e) {
    const c = codeOf(e);
    if (MOVE[c]) { keys[MOVE[c]] = false; recompute(); }
    if (c === 'Space') input.up = false;
    if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyC') input.down = false;
    if (c === 'KeyF') input.drill = false;
  });
  window.addEventListener('blur', releaseAll);

  // mouse. With pointer lock available, a click on the game only grabs the mouse (it doesn't also
  // drill / use), so re-entering the game never fires an accidental action. Without lock
  // (tests, input.noLock, browsers without the API) drag-to-look + hold-left-to-drill.
  lockCanvas = canvas;
  const canLock = function () { return !!canvas.requestPointerLock && !input.noLock; };
  let dragging = false, lx = 0, ly = 0;
  canvas.addEventListener('mousedown', function (e) {
    if (input.usingTouch || !input.enabled) return;
    if (onAnyInput) onAnyInput();
    if (!input.locked && canLock()) { e.preventDefault(); lockPointer(canvas); return; }
    if (e.button === 0) input.drill = true;
    if (e.button === 2) input.pressed.action = true;
    if (!input.locked) { dragging = true; lx = e.clientX; ly = e.clientY; }
  });
  window.addEventListener('mouseup', function (e) { if (e.button === 0) input.drill = false; dragging = false; });
  // releasing the button outside the window never sends mouseup: stop dragging when the mouse leaves
  document.addEventListener('mouseleave', function () { dragging = false; if (!input.locked) input.drill = false; });
  window.addEventListener('mousemove', function (e) {
    if (input.locked) {
      if (skipMoves > 0) { skipMoves--; return; }          // first event after locking can carry a jump
      const dx = e.movementX || 0, dy = e.movementY || 0;
      // Chrome on Windows occasionally reports huge bogus deltas (cursor warping across the screen);
      // drop those instead of spinning the camera
      if (Math.abs(dx) > 250 || Math.abs(dy) > 250) return;
      input.lookDX += dx; input.lookDY += dy;
    } else if (dragging) { input.lookDX += e.clientX - lx; input.lookDY += e.clientY - ly; lx = e.clientX; ly = e.clientY; }
  });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('pointerlockchange', function () {
    const was = input.locked;
    input.locked = document.pointerLockElement === canvas;
    if (input.locked) { skipMoves = 1; input.lockFailed = false; releaseAll(); }
    if (was && !input.locked) { releaseAll(); if (onUnlock) onUnlock(); }
  });
  document.addEventListener('pointerlockerror', function () { input.lockFailed = true; });
}

let lockCanvas = null, skipMoves = 0;
// Request pointer lock. Prefers raw (unaccelerated) mouse movement where supported, falls back to
// a plain request, and never throws. Browsers refuse a new lock for ~1 s after the user pressed
// Esc to leave one; then input.lockFailed is set and the "click to play" prompt stays up.
export function lockPointer(canvas) {
  canvas = canvas || lockCanvas;
  if (!canvas || input.usingTouch || input.noLock || !canvas.requestPointerLock || input.locked) return;
  const fail = function () { input.lockFailed = true; };
  const plain = function () {
    try { const q = canvas.requestPointerLock(); if (q && q.catch) q.catch(fail); } catch (e) { fail(); }
  };
  try {
    const p = canvas.requestPointerLock({ unadjustedMovement: true });
    if (p && p.catch) p.catch(function (err) {
      // NotSupportedError → no raw input on this OS; retry plainly. Anything else (cooldown) → prompt.
      if (err && err.name === 'NotSupportedError') plain(); else fail();
    });
  } catch (e) { plain(); }
}
export function unlockPointer() { if (document.exitPointerLock && input.locked) document.exitPointerLock(); }
// true when the desktop player should be told to click to grab the mouse
export function needsClickToPlay() {
  return !input.usingTouch && !input.noLock && !!(lockCanvas && lockCanvas.requestPointerLock) && !input.locked;
}

export function releaseAll() {
  for (const k in keys) keys[k] = false;
  joy.x = joy.y = 0;
  input.up = input.down = input.drill = false; input.lookDX = input.lookDY = 0;
  recompute();
}
export function consume(name) {
  if (input.pressed[name]) { input.pressed[name] = false; return true; }
  return false;
}
export function clearPressed() { input.pressed = {}; }

// Touch: one finger on the left half drives a floating joystick, one on the right half looks around.
// Buttons (data-btn) are hit-tested by rectangle so thumbs can slide between them.
export function initTouch(root, onFirstTouch) {
  const btns = Array.prototype.slice.call(root.querySelectorAll('[data-btn]'));
  const stick = root.querySelector('.stick'), knob = root.querySelector('.knob');
  let rects = [];
  function measure() { rects = btns.map(function (b) { return { b: b, name: b.getAttribute('data-btn'), r: b.getBoundingClientRect() }; }); }
  window.addEventListener('resize', function () { setTimeout(measure, 60); });
  setTimeout(measure, 100);
  const roles = {}; // touch id -> {kind:'joy'|'look'|'btn', ...}
  const HOLD = { drill: 'drill', up: 'up', down: 'down' };
  function hit(x, y) {
    for (let i = 0; i < rects.length; i++) {
      const q = rects[i].r;
      if (q.width && x >= q.left - 6 && x <= q.right + 6 && y >= q.top - 6 && y <= q.bottom + 6) return rects[i];
    }
    return null;
  }
  function refreshButtons() {
    const on = {};
    for (const id in roles) if (roles[id].kind === 'btn') on[roles[id].name] = true;
    input.drill = !!on.drill; input.up = !!on.up; input.down = !!on.down;
    btns.forEach(function (b) { b.classList.toggle('on', !!on[b.getAttribute('data-btn')]); });
  }
  function start(e) {
    if (!input.usingTouch) { input.usingTouch = true; if (onFirstTouch) onFirstTouch(); }
    if (!rects.length || !rects[0].r.width) measure();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      const h = hit(t.clientX, t.clientY);
      if (h) {
        roles[t.identifier] = { kind: 'btn', name: h.name };
        if (!HOLD[h.name]) input.pressed[h.name] = true;
        if (navigator.vibrate) { try { navigator.vibrate(8); } catch (err) { /* not allowed */ } }
      } else if (t.clientX < window.innerWidth * 0.42) {
        roles[t.identifier] = { kind: 'joy', ox: t.clientX, oy: t.clientY };
        if (stick) { stick.style.left = (t.clientX - 50) + 'px'; stick.style.top = (t.clientY - 50) + 'px'; stick.classList.add('on'); }
      } else {
        roles[t.identifier] = { kind: 'look', lx: t.clientX, ly: t.clientY, t0: Date.now(), moved: 0 };
      }
    }
    refreshButtons();
    e.preventDefault();
  }
  function move(e) {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i], r = roles[t.identifier];
      if (!r) continue;
      if (r.kind === 'joy') {
        let dx = (t.clientX - r.ox) / 45, dy = (t.clientY - r.oy) / 45;
        const m = Math.sqrt(dx * dx + dy * dy);
        if (m > 1) { dx /= m; dy /= m; }
        joy.x = Math.abs(dx) < 0.15 ? 0 : dx; joy.y = Math.abs(dy) < 0.15 ? 0 : -dy;
        if (knob) knob.style.transform = 'translate(' + (dx * 30) + 'px,' + (dy * 30) + 'px)';
        recompute();
      } else if (r.kind === 'look') {
        const dx = t.clientX - r.lx, dy = t.clientY - r.ly;
        input.lookDX += dx * 1.6; input.lookDY += dy * 1.6; r.moved += Math.abs(dx) + Math.abs(dy);
        r.lx = t.clientX; r.ly = t.clientY;
      } else if (r.kind === 'btn') {
        const h = hit(t.clientX, t.clientY);
        if (h && h.name !== r.name && HOLD[h.name]) r.name = h.name; // slide between hold buttons
      }
    }
    refreshButtons();
    e.preventDefault();
  }
  function end(e) {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i], r = roles[t.identifier];
      if (!r) continue;
      if (r.kind === 'joy') { joy.x = joy.y = 0; recompute(); if (stick) stick.classList.remove('on'); if (knob) knob.style.transform = ''; }
      delete roles[t.identifier];
    }
    refreshButtons();
    e.preventDefault();
  }
  root.addEventListener('touchstart', start, { passive: false });
  root.addEventListener('touchmove', move, { passive: false });
  root.addEventListener('touchend', end, { passive: false });
  root.addEventListener('touchcancel', end, { passive: false });
  return { measure: measure };
}
