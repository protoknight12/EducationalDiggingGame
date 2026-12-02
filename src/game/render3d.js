// Three.js renderer: chunk meshes, Doom-style billboards, particles, sky/fog, target box.
// The canvas is rendered at a low internal resolution and upscaled with crisp pixels (main.js resize()).
// See kb/rendering.md.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Fog, Color, BufferGeometry, BufferAttribute, Mesh, MeshBasicMaterial,
  CanvasTexture, NearestFilter, RepeatWrapping, PlaneGeometry, DoubleSide, Points, PointsMaterial, LineSegments,
  EdgesGeometry, BoxGeometry, LineBasicMaterial, ColorManagement, LinearSRGBColorSpace, NoColorSpace
} from 'three';
import { meshChunk, CS } from './mesher.js';
import { atlasCanvas, bindAtlasTexture, crackCanvases, groundCanvas } from '../gfx/atlas.js';
import { building, tree, cloud, planetSprite } from '../gfx/scenery.js';
import { iconCanvas } from '../gfx/icons.js';

ColorManagement.enabled = false;

const R = {
  renderer: null, scene: null, camera: null, world: null, chunks: {}, mat: null, glowMat: null,
  billboards: [], worldObjs: [], parts: null, xray: null, box: null, crack: null, crackTex: [], fogNear: 1, fogFar: 10,
  yaw: 0, pitch: 0, texCache: {}, iw: 320, ih: 200, viewDist: 3, lowfx: false
};
export const renderState = R;

export function tex(cnv, repeat, noFlip) {
  const t = new CanvasTexture(cnv);
  t.magFilter = NearestFilter; t.minFilter = NearestFilter; t.generateMipmaps = false;
  t.colorSpace = NoColorSpace; t.flipY = !noFlip;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}
function cachedTex(key, make) { return R.texCache[key] || (R.texCache[key] = tex(make())); }

export function initRender(canvas) {
  const r = new WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'low-power', alpha: false, stencil: false });
  r.setPixelRatio(1);
  r.outputColorSpace = LinearSRGBColorSpace;
  R.renderer = r;
  R.scene = new Scene();
  R.camera = new PerspectiveCamera(72, 1.6, 0.05, 400);
  R.camera.rotation.order = 'YXZ';
  R.scene.fog = new Fog(0x000000, 1, 10);
  const at = tex(atlasCanvas(), false, true);
  bindAtlasTexture(at);
  R.mat = new MeshBasicMaterial({ map: at, vertexColors: true });
  R.glowMat = new MeshBasicMaterial({ map: at, vertexColors: true, fog: false });
  // particles
  const N = 260, pg = new BufferGeometry();
  pg.setAttribute('position', new BufferAttribute(new Float32Array(N * 3), 3));
  pg.setAttribute('color', new BufferAttribute(new Float32Array(N * 3), 3));
  R.parts = new Points(pg, new PointsMaterial({ size: 0.09, vertexColors: true, sizeAttenuation: true }));
  R.parts.frustumCulled = false;
  R.parts.userData = { list: [], N: N };
  R.scene.add(R.parts);
  // x-ray points (geologist sparkle + laser scanner): drawn through rock
  const xg = new BufferGeometry(), XN = 400;
  xg.setAttribute('position', new BufferAttribute(new Float32Array(XN * 3), 3));
  xg.setAttribute('color', new BufferAttribute(new Float32Array(XN * 3), 3));
  R.xray = new Points(xg, new PointsMaterial({ size: 0.22, vertexColors: true, sizeAttenuation: true, depthTest: false, depthWrite: false, transparent: true, fog: false }));
  R.xray.frustumCulled = false; R.xray.renderOrder = 10;
  R.xray.userData = { list: [], N: XN };
  R.scene.add(R.xray);
  // target box + crack overlay
  R.box = new LineSegments(new EdgesGeometry(new BoxGeometry(1.01, 1.01, 1.01)), new LineBasicMaterial({ color: 0xffd84a, fog: false }));
  R.box.visible = false; R.scene.add(R.box);
  R.crackTex = crackCanvases().map(function (c) { return tex(c); });
  R.crack = new Mesh(new BoxGeometry(1.004, 1.004, 1.004), new MeshBasicMaterial({ map: R.crackTex[0], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, fog: false }));
  R.crack.visible = false; R.scene.add(R.crack);
}

export function resizeRender(w, h) {
  R.iw = w; R.ih = h;
  R.renderer.setSize(w, h, false);
  R.camera.aspect = w / h;
  R.camera.updateProjectionMatrix();
}

function disposeMesh(m) { if (!m) return; R.scene.remove(m); m.geometry.dispose(); }
function clearChunks() {
  for (const k in R.chunks) { disposeMesh(R.chunks[k].a); disposeMesh(R.chunks[k].b); }
  R.chunks = {};
}

// Rebuild everything that depends on the current world: chunks, ground, sky, billboards.
export function setWorld(G) {
  clearChunks();
  R.worldObjs.forEach(function (o) { R.scene.remove(o); if (o.geometry) o.geometry.dispose(); });
  R.worldObjs = []; R.billboards = [];
  R.world = G.world;
  const w = G.world, def = w.def;
  // land outside the playable square (four big planes around it)
  const gt = tex(groundCanvas(def.sky === 'earth' ? 'earth' : w.id === 'moon' ? 'moon' : 'asteroid'), true);
  const E = 160;
  [[-E, -E, w.w + E * 2, E], [-E, w.d, w.w + E * 2, E], [-E, 0, E, w.d], [w.w, 0, E, w.d]].forEach(function (q) {
    const t = gt.clone(); t.needsUpdate = true; t.repeat.set(q[2] / 4, q[3] / 4);
    const m = new Mesh(new PlaneGeometry(q[2], q[3]), new MeshBasicMaterial({ map: t }));
    m.rotation.x = -Math.PI / 2; m.position.set(q[0] + q[2] / 2, -0.001, q[1] + q[3] / 2);
    R.scene.add(m); R.worldObjs.push(m);
  });
  // world border wall (Minecraft-style): translucent drifting stripes on the inner face of the
  // unbreakable border ring, faded in by distance in render()
  R.border = [];
  const bc = document.createElement('canvas'); bc.width = bc.height = 16;
  const bg = bc.getContext('2d');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const k = (x + y) & 7;
    if (k < 2) { bg.fillStyle = k === 0 ? 'rgba(190,240,255,1)' : 'rgba(60,150,255,0.9)'; bg.fillRect(x, y, 1, 1); }
  }
  const btex = tex(bc, true); btex.wrapS = btex.wrapT = RepeatWrapping;
  const H = w.h + 40;
  [[1, w.d, 0], [w.w - 1, w.d, 0], [w.w, 1, 1], [w.w, w.d - 1, 1]].forEach(function (q, i) {
    const len = q[2] ? w.w - 2 : w.d - 2;
    const t = btex.clone(); t.needsUpdate = true; t.repeat.set(len, H);
    const mat = new MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide, fog: false });
    const m = new Mesh(new PlaneGeometry(len, H), mat);
    if (q[2]) m.position.set(w.w / 2, 40 - H / 2, q[1]); else { m.rotation.y = Math.PI / 2; m.position.set(q[0], 40 - H / 2, w.d / 2); }
    m.visible = false; m.userData.edge = i;
    R.scene.add(m); R.worldObjs.push(m); R.border.push(m);
  });
  // sky
  if (def.sky === 'earth') {
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2, d = 120 + (i % 3) * 30;
      addBillboard(cloud(i), w.w / 2 + Math.cos(a) * d, 38 + (i % 4) * 6, w.d / 2 + Math.sin(a) * d, 0.5, false);
    }
    addBillboard(planetSprite('sun'), w.w / 2 + 150, 70, w.d / 2 - 120, 0.4, false);
  } else {
    // stars on a far shell
    const n = 500, sg = new BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      p[i * 3] = w.w / 2 + Math.cos(t) * s * 300; p[i * 3 + 1] = Math.abs(u) * 300 - 20; p[i * 3 + 2] = w.d / 2 + Math.sin(t) * s * 300;
      const b = 0.5 + Math.random() * 0.5; c[i * 3] = b; c[i * 3 + 1] = b; c[i * 3 + 2] = Math.min(1, b + 0.15);
    }
    sg.setAttribute('position', new BufferAttribute(p, 3)); sg.setAttribute('color', new BufferAttribute(c, 3));
    const stars = new Points(sg, new PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false }));
    R.scene.add(stars); R.worldObjs.push(stars);
    addBillboard(planetSprite(w.id === 'moon' ? 'earth' : 'sun'), w.w / 2 - 120, 90, w.d / 2 - 160, 0.7, false);
  }
  // buildings and trees: Doom-style billboards standing on the surface
  def.buildings.forEach(function (b) {
    const cv = building(b.id);
    b._bb = addBillboard(cv, b.x, 0, b.z, b.s ? b.s / cv.width : 1 / 16, true);
  });
  const trees = G.trees();
  def.trees.forEach(function (t, i) { t._bb = addBillboard(tree(t.kind, trees[i] && trees[i].stock <= 0), t.x + 0.5, 0, t.z + 0.5, 1 / 12, true); });
}

// A camera-facing (yaw only) textured plane standing on its bottom edge. upp = world units per canvas pixel.
export function addBillboard(cv, x, y, z, upp, fog) {
  const key = 'bb' + (cv._id || (cv._id = Math.random().toString(36).slice(2)));
  const t = cachedTex(key, function () { return cv; });
  const geo = new PlaneGeometry(cv.width * upp, cv.height * upp);
  geo.translate(0, cv.height * upp / 2, 0);
  const m = new Mesh(geo, new MeshBasicMaterial({ map: t, alphaTest: 0.5, side: DoubleSide, fog: fog !== false }));
  m.position.set(x, y, z);
  R.scene.add(m); R.worldObjs.push(m); R.billboards.push(m);
  return m;
}
export function setBillboardCanvas(m, cv) {
  const key = 'bb' + (cv._id || (cv._id = Math.random().toString(36).slice(2)));
  m.material.map = cachedTex(key, function () { return cv; });
  m.material.needsUpdate = true;
}
export function removeBillboard(m) {
  R.scene.remove(m); m.geometry.dispose(); m.material.dispose();
  let i = R.billboards.indexOf(m); if (i >= 0) R.billboards.splice(i, 1);
  i = R.worldObjs.indexOf(m); if (i >= 0) R.worldObjs.splice(i, 1);
}
// small item sprite (drops)
export function itemBillboard(id, x, y, z) {
  const t = cachedTex('it' + id, function () { return iconCanvas(id); });
  const geo = new PlaneGeometry(0.42, 0.42); geo.translate(0, 0.21, 0);
  const m = new Mesh(geo, new MeshBasicMaterial({ map: t, alphaTest: 0.5, side: DoubleSide }));
  m.position.set(x, y, z);
  R.scene.add(m); R.billboards.push(m);
  return m;
}

// ───────── particles ─────────
export function particle(x, y, z, vx, vy, vz, life, color, grav) {
  const L = R.parts.userData.list, cap = R.lowfx ? 80 : R.parts.userData.N;
  if (L.length >= cap) L.shift();
  const c = typeof color === 'string' ? new Color(color) : color;
  L.push({ x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, life: life, max: life, r: c.r, g: c.g, b: c.b, grav: grav == null ? 9 : grav });
}
export function burst(x, y, z, colors, n, speed) {
  n = R.lowfx ? Math.ceil(n / 3) : n;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, e = Math.random() * 2 - 1, sp = (0.3 + Math.random()) * (speed || 2.5);
    particle(x, y, z, Math.cos(a) * sp, Math.abs(e) * sp + 1, Math.sin(a) * sp, 0.4 + Math.random() * 0.5, colors[(Math.random() * colors.length) | 0]);
  }
}
export function xrayPoint(x, y, z, color, life) {
  const L = R.xray.userData.list;
  if (L.length >= R.xray.userData.N) L.shift();
  const c = new Color(color);
  L.push({ x: x, y: y, z: z, life: life, max: life, r: c.r, g: c.g, b: c.b });
}
export function clearXray() { R.xray.userData.list.length = 0; }
function updatePoints(P, dt, physics) {
  const L = P.userData.list, pos = P.geometry.attributes.position.array, col = P.geometry.attributes.color.array;
  let n = 0;
  for (let i = L.length - 1; i >= 0; i--) {
    const p = L[i];
    p.life -= dt;
    if (p.life <= 0) { L.splice(i, 1); continue; }
    if (physics) { p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
  }
  for (let i = 0; i < L.length && n < P.userData.N; i++, n++) {
    const p = L[i], f = physics ? 1 : Math.min(1, p.life / p.max * 3);
    pos[n * 3] = p.x; pos[n * 3 + 1] = p.y; pos[n * 3 + 2] = p.z;
    col[n * 3] = p.r * f; col[n * 3 + 1] = p.g * f; col[n * 3 + 2] = p.b * f;
  }
  P.geometry.setDrawRange(0, n);
  P.geometry.attributes.position.needsUpdate = true;
  P.geometry.attributes.color.needsUpdate = true;
}

// ───────── chunks ─────────
function buildGeo(buf) {
  if (!buf.n) return null;
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(buf.pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(buf.uv), 2));
  g.setAttribute('color', new BufferAttribute(new Float32Array(buf.col), 3));
  g.setIndex(new BufferAttribute(buf.n > 65535 ? new Uint32Array(buf.idx) : new Uint16Array(buf.idx), 1));
  g.computeBoundingSphere();
  return g;
}
function buildChunk(key, cx, cy, cz) {
  const old = R.chunks[key];
  if (old) { disposeMesh(old.a); disposeMesh(old.b); }
  const m = meshChunk(R.world, cx, cy, cz);
  const ga = buildGeo(m.solid), gb = buildGeo(m.glow);
  const c = { a: null, b: null, cy: cy };
  if (ga) { c.a = new Mesh(ga, R.mat); R.scene.add(c.a); }
  if (gb) { c.b = new Mesh(gb, R.glowMat); R.scene.add(c.b); }
  R.chunks[key] = c;
}
function updateChunks(px, py, pz) {
  const w = R.world, dirty = w.dirty;
  const pcx = Math.floor(px / CS), pcz = Math.floor(pz / CS), depth = Math.max(0, Math.floor(-py)), pcy = Math.floor(depth / CS);
  const vd = R.viewDist, vy = 1;
  const nx = Math.ceil(w.w / CS), nz = Math.ceil(w.d / CS), ny = Math.ceil(w.h / CS);
  const want = [];
  for (let cy = Math.max(0, pcy - vy); cy <= Math.min(ny - 1, pcy + vy); cy++)
    for (let cz = Math.max(0, pcz - vd); cz <= Math.min(nz - 1, pcz + vd); cz++)
      for (let cx = Math.max(0, pcx - vd); cx <= Math.min(nx - 1, pcx + vd); cx++) {
        const key = cx + ',' + cy + ',' + cz;
        if (!R.chunks[key] || dirty[key]) want.push([Math.abs(cx - pcx) + Math.abs(cz - pcz) + Math.abs(cy - pcy) * 2 - (dirty[key] && R.chunks[key] ? 10 : 0), key, cx, cy, cz]);
      }
  // the surface layer always stays visible from the base
  if (pcy > vy) {
    for (let cz = 0; cz < nz; cz++) for (let cx = 0; cx < nx; cx++) { const key = cx + ',0,' + cz; if (dirty[key] && R.chunks[key]) want.push([20, key, cx, 0, cz]); }
  }
  want.sort(function (a, b) { return a[0] - b[0]; });
  const budget = R.lowfx ? 2 : 4;
  for (let i = 0; i < want.length && i < budget; i++) { buildChunk(want[i][1], want[i][2], want[i][3], want[i][4]); delete dirty[want[i][1]]; }
  // drop far chunks
  for (const k in R.chunks) {
    const p = k.split(',');
    const cy = +p[1], cx = +p[0], cz = +p[2];
    if (Math.abs(cy - pcy) > vy + 1 || Math.abs(cx - pcx) > vd + 1 || Math.abs(cz - pcz) > vd + 1) {
      if (cy === 0 && pcy <= 2) continue;
      disposeMesh(R.chunks[k].a); disposeMesh(R.chunks[k].b); delete R.chunks[k];
    }
  }
}
export function chunksPending() { return Object.keys(R.world.dirty).length; }

// ───────── per-frame ─────────
// view: {x,y,z (eye), yaw, pitch, light (fog distance underground), target:{x,y,z,ok}|null, crack:0..1, sky}
export function render(G, view, dt) {
  const cam = R.camera;
  cam.position.set(view.x, view.y, view.z);
  cam.rotation.y = view.yaw; cam.rotation.x = view.pitch;
  R.yaw = view.yaw;
  updateChunks(view.x, view.y, view.z);
  for (let i = 0; i < R.billboards.length; i++) R.billboards[i].rotation.y = view.yaw;
  // structures that only exist once built (phase 2: Nuclear Reactor)
  R.world.def.buildings.forEach(function (b) {
    if (b.requires && b._bb) b._bb.visible = !!(G.st.machines[b.requires] && G.st.machines[b.requires].built);
  });
  if (R.border) {
    const ww = R.world.w, wd = R.world.d;
    const dist = [view.x - 1, ww - 1 - view.x, view.z - 1, wd - 1 - view.z];
    R.borderT = (R.borderT || 0) + (dt || 0);
    for (let i = 0; i < 4; i++) {
      const m = R.border[i], a = Math.max(0, Math.min(1, 1 - (dist[i] - 0.4) / 8)) * 0.55;
      m.visible = a > 0.01; m.material.opacity = a;
      if (m.visible) { m.material.map.offset.x = R.borderT * 0.15; m.material.map.offset.y = R.borderT * 0.1; }
    }
  }
  // fog / sky: bright open sky at the surface, black "lamp light" underground
  const depth = Math.max(0, -view.y);
  const t = Math.min(1, Math.max(0, (depth - 0.6) / 3));
  const earth = R.world.def.sky === 'earth';
  const sky = earth ? new Color(0x8fd0ff) : new Color(0x06050f);
  const under = new Color(0x000000);
  const fc = sky.clone().lerp(under, t);
  R.scene.background = fc;
  R.scene.fog.color.copy(fc);
  const surfFar = R.lowfx ? 50 : 80;
  R.scene.fog.near = (1 - t) * 30 + t * 0.5;
  R.scene.fog.far = (1 - t) * surfFar + t * view.light;
  R.viewDist = Math.max(1, Math.min(4, Math.ceil(R.scene.fog.far / CS)));
  cam.far = R.scene.fog.far + 2 + (t < 1 ? 320 : 0);
  cam.updateProjectionMatrix();
  // target box + cracks
  if (view.target) {
    R.box.visible = true;
    R.box.position.set(view.target.x + 0.5, -view.target.y - 0.5, view.target.z + 0.5);
    R.box.material.color.set(view.target.ok ? 0xffd84a : 0xff5a4a);
  } else R.box.visible = false;
  if (view.target && view.crack > 0) {
    R.crack.visible = true; R.crack.position.copy(R.box.position);
    const k = Math.min(4, Math.floor(view.crack * 5));
    if (R.crack.material.map !== R.crackTex[k]) { R.crack.material.map = R.crackTex[k]; R.crack.material.needsUpdate = true; }
  } else R.crack.visible = false;
  updatePoints(R.parts, dt, true);
  updatePoints(R.xray, dt, false);
  R.renderer.render(R.scene, cam);
}
