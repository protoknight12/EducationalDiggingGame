// Chunk mesher: turns a 16³ block region into plain arrays (positions, uvs, colors, indices)
// with only the faces that touch air. Block (x, y=depth, z) fills three.js space
// X:[x,x+1], Y:[-y-1,-y], Z:[z,z+1], so the surface is the plane Y=0. See kb/rendering.md.
import { T, HOSTS } from '../data/worlds.js';
import { blockSlot, grassTopSlot, grassSideSlot, slotUV } from '../gfx/atlas.js';
import { hash3 } from '../util.js';
import { VARIANTS } from '../gfx/tiles.js';

export const CS = 16;

// face: neighbour offset (in block coords), 4 corners in three.js space relative to block origin, shade
// block origin (three.js) = (x, -y-1, z)
const FACES = [
  { n: [0, -1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], s: 1.0, top: true },   // +Y (towards surface)
  { n: [0, 1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], s: 0.5 },               // -Y
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], s: 0.8, side: true },    // +X
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], s: 0.8, side: true },   // -X
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], s: 0.66, side: true },   // +Z
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], s: 0.66, side: true }   // -Z
];

// Ambient occlusion: for each face corner, the two edge neighbours and the diagonal neighbour
// in the layer just outside the face (block coords). Precomputed per face/corner.
FACES.forEach(function (F) {
  F.ao = F.c.map(function (c) {
    const o = [c[0] * 2 - 1, 1 - c[1] * 2, c[2] * 2 - 1];   // three.js corner -> block-coord direction
    const axes = [0, 1, 2].filter(function (a) { return F.n[a] === 0; });
    const s1 = [0, 0, 0], s2 = [0, 0, 0];
    s1[axes[0]] = o[axes[0]]; s2[axes[1]] = o[axes[1]];
    const cr = [s1[0] + s2[0], s1[1] + s2[1], s1[2] + s2[2]];
    return [s1, s2, cr].map(function (d) { return [d[0] + F.n[0], d[1] + F.n[1], d[2] + F.n[2]]; });
  });
});
const AO_CURVE = [0.5, 0.66, 0.83, 1];

function makeBuf() { return { pos: [], uv: [], col: [], idx: [], n: 0 }; }

export function meshChunk(world, cx, cy, cz) {
  const solid = makeBuf(), glow = makeBuf();
  const x0 = cx * CS, y0 = cy * CS, z0 = cz * CS;
  const earth = world.id === 'earth';
  for (let y = y0; y < y0 + CS; y++) {
    if (y >= world.h) break;
    for (let z = z0; z < z0 + CS; z++) {
      if (z >= world.d) break;
      for (let x = x0; x < x0 + CS; x++) {
        if (x >= world.w) break;
        const i = world.idx(x, y, z);
        const h = world.host[i];
        if (h === T.AIR) continue;
        const ore = world.ore[i];
        const hd = HOSTS[h];
        const v = (hash3(x, y, z, 7) * VARIANTS) | 0;
        const buf = hd.glow ? glow : solid;
        for (let f = 0; f < 6; f++) {
          const F = FACES[f];
          const nx = x + F.n[0], ny = y + F.n[1], nz = z + F.n[2];
          // magma only shows against air; rock shows against air (and against magma it's hidden)
          const nh = world.hostAt(nx, ny, nz);
          if (nh !== T.AIR) continue;
          let slot;
          if (earth && y === 0 && h === T.SOIL && !ore) slot = F.top ? grassTopSlot(v & 1) : F.side ? grassSideSlot(h, v) : blockSlot(h, 0, v);
          else slot = blockSlot(h, ore, v);
          const uv = slotUV(slot);
          const sh = F.s;
          const bx = x, by = -y - 1, bz = z;
          const b = buf.n;
          const ao = [3, 3, 3, 3];
          if (!hd.glow) for (let k = 0; k < 4; k++) {
            const A = F.ao[k];
            const s1 = world.hostAt(x + A[0][0], y + A[0][1], z + A[0][2]) !== T.AIR ? 1 : 0;
            const s2 = world.hostAt(x + A[1][0], y + A[1][1], z + A[1][2]) !== T.AIR ? 1 : 0;
            const cr = world.hostAt(x + A[2][0], y + A[2][1], z + A[2][2]) !== T.AIR ? 1 : 0;
            ao[k] = s1 && s2 ? 0 : 3 - s1 - s2 - cr;
          }
          for (let k = 0; k < 4; k++) {
            const c = F.c[k];
            buf.pos.push(bx + c[0], by + c[1], bz + c[2]);
            const l = sh * AO_CURVE[ao[k]];
            buf.col.push(l, l, l);
          }
          // uv: corners 0,1 at the bottom of the texture, 2,3 at the top (flipY = false: v grows downward)
          buf.uv.push(uv[0], uv[3], uv[2], uv[3], uv[2], uv[1], uv[0], uv[1]);
          // flip the quad's diagonal so AO gradients don't show a seam (classic voxel AO fix)
          if (ao[0] + ao[2] < ao[1] + ao[3]) buf.idx.push(b + 1, b + 2, b + 3, b + 1, b + 3, b);
          else buf.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
          buf.n += 4;
        }
      }
    }
  }
  return { solid: solid, glow: glow };
}
