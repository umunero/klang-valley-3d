// What one only sees on the first Proton Saga when the bonnet or the boot is open. The engine is in sagaengine.js, the boot and its lid in sagaboot.js, the cabin in sagacabin.js, and what it has new outside in sagaskin.js.
// Only carparts.js loads this, for the page that shows one car whose parts move. The city never does, so nothing here makes it heavier.
//
// They follow photos of a restored one from 1990, see docs/handover/saga.md. All of it is made to fit into the room that the body leaves.

import { SHADED, SOOT, mix, soft, sub, unit } from './carshapes.js';
import { hardOf } from './cabinpaint.js';
import { bonnetOf } from './sagabonnet.js';
import { HINGE, SHEET, boot, lid } from './sagaboot.js';
import { SAGA_CABIN } from './sagacabin.js';
import { bay, engine, walls } from './sagaengine.js';
import { COVER, rim } from './sagaedge.js';
import { AXES, HOOKS } from './sagahinges.js';
import { frames } from './sagaframe.js';
import { light } from './sagalight.js';
import { HOLE, SHAPE, STANCE, dress } from './sagaskin.js';
import { TRACK } from './sagawheels.js';
import { Twin } from './shaping.js';

const under = ([x]) => mix(0.4, 0.72, soft(0.9, 1.7, x)); // how much light gets to the inner side of the bonnet: open it looks to the front and at the road, and less gets to its rear end

// ---------- seen with a door open ----------

// The ends of the dashboard, seen with a door open: behind it the wall to the engine
function ends({ both, body, fire, ground, y1, z1, dz }) {
  both(body, hardOf(SOOT.hex), [[0.795, ground, dz], [fire, ground, z1], [fire, y1, z1], [0.795, y1, dz]], [0, 0, 1]);
}

// ---------- the inner side of the bonnet ----------

// Bare painted metal with a frame of pressed sheet on it. places: lines [x, z] on the right side. high(x, z): the outer skin there.
function frame(pen, places, high, wide, deep = 0.014) {
  const skin = 0.0165;
  for (const line of places) {
    const way = line.map((_, i) => unit(sub([...line[Math.min(i + 1, line.length - 1)], 0], [...line[Math.max(i - 1, 0)], 0])));
    const at = (i, side, down) => { const [x, z] = [line[i][0] - way[i][1] * side, line[i][1] + way[i][0] * side]; return [x, high(x, z) - skin - down, z]; };
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [i - 1, i], q = (side, down) => [at(a, side, down), at(b, side, down)];
      const [l0, l1] = q(-wide, -0.001), [m0, m1] = q(-wide * 0.62, deep), [n0, n1] = q(wide * 0.62, deep), [r0, r1] = q(wide, -0.001);
      pen.look(SHADED, [m0, m1, n1, n0], [0, -1, 0], [0.08, 0.08, 0.08, 0.08].map((v) => [v, 0.8]));
      for (const [p, o, s] of [[[m0, m1], [l0, l1], -1], [[n0, n1], [r0, r1], 1]]) pen.look(SHADED, [p[0], p[1], o[1], o[0]], [-way[i][1] * s, -0.6, way[i][0] * s], [0.3, 0.3, 0.5, 0.5].map((v) => [v, 0.8]));
    }
  }
}
function lids({ out, high, cells, BONE }) {
  out.dim = under;
  frame(new Twin(out, BONE.bonnet), [
    [[1.862, 0], [1.858, 0.2], [1.848, 0.39], [1.812, 0.575]], [[1.835, 0.585], [1.7, 0.603], [1.5, 0.622], [1.3, 0.638], [1.1, 0.648], [0.945, 0.612]],
    [[0.93, 0.592], [1.0, 0.45], [1.062, 0.25], [1.08, 0]], [[1.838, 0.34], [1.6, 0.285], [1.35, 0.25], [1.085, 0.225]], [[1.42, 0], [1.42, 0.13], [1.42, 0.245]],
  ], high.bonnet, 0.036);
  lid({ out, high: high.lid, cells, BONE });
}

// The arches of the rear wheels go 0.42 m to the middle of the car. In front of the axle they end sooner, there is the back seat. Behind HOUSED there are none: they would stand in the boot
const HOUSED = -0.965, arch = (p) => (p[0] < -0.4 && p[0] >= HOUSED && p[1] > 0.3 && Math.abs(Math.abs(p[2]) - 0.42) < 1e-4 ? [p[0], p[1], Math.sign(p[2]) * 0.575] : p);

// Those of the front wheels lie behind the black sheet around each wheel, see housings() in sagaskin.js
const well = (p) => { const [x, y] = [p[0] - 1.29, p[1] - 0.289], far = Math.max(1, Math.hypot(x, y) / 0.335); return [1.29 + x / far, 0.289 + y / far, Math.sign(p[2]) * Math.min(Math.abs(p[2]), 0.735)]; };

export const SAGA_PARTS = { ...SAGA_CABIN, arch, housed: HOUSED, well, dim: light, bay, metal: SHADED, ends, walls, engine, lids, hinge: HINGE, sheet: SHEET, boot: (all) => boot({ ...all, fawn: SAGA_CABIN.lining }), shape: SHAPE, stance: STANCE, track: TRACK, bonnet: bonnetOf, wide: 1, dress, hole: HOLE, axes: AXES, cover: COVER, hooks: HOOKS.map(({ o }) => o), rim, frames, seal: (i) => (i > 4 ? SHADED : undefined) }; // around the bay only the bulkhead has a strip of rubber
