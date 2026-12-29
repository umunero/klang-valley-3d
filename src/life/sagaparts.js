// What one only sees on the first Proton Saga when the bonnet or the boot is open: the engine, the boot, the inner sides of both lids. Its cabin is in sagacabin.js.
// Only carparts.js loads this, for the page that shows one car whose parts move. The city never does, so nothing here makes it heavier.
//
// Nobody measured any of it, see docs/handover/saga.md: it is how such a car was built then, made to fit into the room that the body leaves.

import { K, SHADED, SOOT, add, clamp01, cross, eased, mix, soft, sub, unit } from './carshapes.js';
import { hardOf } from './cabinpaint.js';
import { SAGA_CABIN } from './sagacabin.js';
import { bay, engine, walls } from './sagaengine.js';
import { light } from './sagalight.js';
import { AHEAD, LEFT, RIGHT, Twin, UP, block, bolt, dots, flat, hose, plane, rect, slab, turned } from './shaping.js';

const cast = (hex) => ({ hex, kind: K.cast }), soot = (hex) => ({ hex, kind: K.vinyl }), cloth = (hex) => ({ hex, kind: K.weave });
const IRON = cast(0x55585a), ALU = cast(0x8a8e8f), BRIGHT = cast(0xaeb1b1), COATED = cast(0x141516), RUST = cast(0x857a6c), BRASS = cast(0xa08a4a);
const RUBBER = soot(0x1b1c1d), BOTTLE = soot(0xc3c5b6), WHITE = soot(0xd6d6cf), YELLOW = soot(0xc79a1c), RED = soot(0x9c2018), BLUE = soot(0x27477d), AMBER = soot(0xb8691c), GREEN = soot(0x3d7a3c);
const RIBS = cloth(0x44464a), BOARD = soot(0x57483a);
const MARKS = { hex: 0xe8ecdf, kind: K.lit }, DISPLAY = { hex: 0xa9c070, kind: K.lit }; // they shine at night while the lamps are on

// ---------- how little light gets to a place ----------

const trunk = ([x, y], [, up]) => clamp01(0.06 + 0.38 * (1 - soft(0.42, 0.95, y)) + 0.36 * soft(-1.5, -1, x) - 0.3 * Math.min(0, up));
const under = () => 0.32; // the inner sides of bonnet and boot lid

// ---------- seen with a door open ----------

// The ends of the dashboard, seen with a door open: behind it the wall to the engine
function ends({ both, body, fire, ground, y1, z1, dz }) {
  both(body, hardOf(SOOT.hex), [[0.795, ground, dz], [fire, ground, z1], [fire, y1, z1], [0.795, y1, dz]], [0, 0, 1]);
}

// ---------- the inner sides of bonnet and boot lid ----------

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
function lids({ out, high, BONE }) {
  out.dim = under;
  const over = new Twin(out, BONE.bonnet), behind = new Twin(out, BONE.lid);
  frame(over, [
    [[1.862, 0], [1.858, 0.2], [1.848, 0.39], [1.812, 0.575]], [[1.835, 0.585], [1.7, 0.603], [1.5, 0.622], [1.3, 0.638], [1.1, 0.648], [0.945, 0.612]],
    [[0.93, 0.592], [1.0, 0.45], [1.062, 0.25], [1.08, 0]], [[1.838, 0.34], [1.6, 0.285], [1.35, 0.25], [1.085, 0.225]], [[1.42, 0], [1.42, 0.13], [1.42, 0.245]],
  ], high.bonnet, 0.036);
  frame(behind, [[[-1.55, 0], [-1.545, 0.3], [-1.527, 0.545]], [[-1.52, 0.558], [-1.7, 0.562], [-1.915, 0.562]], [[-1.905, 0.56], [-1.91, 0.3], [-1.912, 0]], [[-1.57, 0.06], [-1.73, 0.27], [-1.885, 0.475]]], high.lid, 0.03, 0.012);
}

// ---------- the boot ----------

// Painted sheet with the humps of the wheels, a ribbed mat, the board behind the back seat, the backs of the lamps. mouth: the inner edge of the opening, from its front middle round to its rear middle.
function boot({ out, both, mouth, BONE }) {
  out.dim = trunk;
  const pen = out.part(BONE.body), twin = new Twin(out, BONE.body), body = BONE.body, floor = 0.46, rear = -1.945, side = 0.645, shelf = 0.925, seat = (y) => mix(-0.957, -1.1, (y - floor) / 0.47), hump = 0.408;
  // From the opening to the walls: a gutter at both sides, a ledge at the back that takes the lock
  const sides = mouth.filter((p) => p[1] > 0.9 && p[2] > 0.6), last = mouth.filter((p) => p[1] < 0.9);
  for (let i = 1; i < sides.length; i++) both(body, SHADED, [sides[i - 1], sides[i], [Math.max(sides[i][0], rear), shelf + 0.012, side], [sides[i - 1][0], shelf + 0.012, side]], [0, -1, -0.4]);
  both(body, SHADED, [sides.at(-1), last[0], [rear, last[0][1], side], [rear, shelf + 0.012, side]], [0, 0, -1]);
  for (let i = 1; i < last.length; i++) both(body, SHADED, [last[i - 1], last[i], [rear, last[i][1], last[i][2]], [rear, last[i - 1][1], last[i - 1][2]]], UP);
  // The walls, seen from the boot. Beside the back seat one sees them with a rear door open too
  const top = shelf + 0.012;
  for (const [y0, y1] of [[floor, 0.7], [0.7, top]]) for (const [a, b] of [[null, -1.47], [-1.47, rear]]) both(body, SHADED, [[a ?? seat(y0), y0, side], [b, y0, side], [b, y1, side], [a ?? seat(y1), y1, side]], [0, 0, -1]);
  for (const [y0, y1] of [[floor, 0.65], [0.65, last[0][1]]]) both(body, SHADED, [[rear, y0, 0], [rear, y0, side], [rear, y1, side], [rear, y1, 0]], [1, 0, 0]);
  // Below the shelf, and the board behind the seat
  both(body, SOOT, [[seat(shelf), shelf, 0], [seat(shelf), shelf, side], [-1.47, shelf + 0.004, side], [-1.49, shelf + 0.004, 0]], [0, -1, 0]);
  for (const [y0, y1] of [[floor, 0.7], [0.7, shelf]]) pen.look(BOARD, [[seat(y0), y0, -side], [seat(y0), y0, side], [seat(y1), y1, side], [seat(y1), y1, -side]], [-1, 0, 0]);
  for (const z of [-0.3, 0.3]) for (const y of [0.62, 0.84]) flat(pen, soot(0x2e261f), plane([seat(y), y, z], [0, 0, 1], [-0.33, 0.94, 0]), 0.002, dots(0, 0, 0.012, 6));
  // The mat with its ribs, and the humps over the wheels
  pen.look(RIBS, [[seat(floor), floor, -side], [seat(floor), floor, side], [rear, floor, side], [rear, floor, -side]], UP);
  const arch = [[-0.95, floor], [-0.952, 0.545], [-0.972, 0.584], [-1.015, 0.608], [-1.1, 0.618], [-1.305, 0.62], [-1.35, 0.585], [-1.392, 0.52], [-1.42, floor]], inner = arch.map(([x, y]) => [x, y, hump]);
  twin.look(SHADED, inner, LEFT);
  for (let i = 1; i < arch.length; i++) { const [a, b] = [arch[i - 1], arch[i]]; twin.look(SHADED, [[...a, hump], [...b, hump], [...b, side], [...a, side]], [a[1] - b[1] ? (b[1] > a[1] ? 1 : -1) : 0, 1, 0]); }
  // At the back the eye for the lock
  hose(pen, BRIGHT, 0.0042, [[-1.985, last.at(-1)[1], -0.017], [-1.985, last.at(-1)[1] + 0.022, -0.016], [-1.985, last.at(-1)[1] + 0.022, 0.016], [-1.985, last.at(-1)[1], 0.017]], { n: 5, between: 1 });
  // The two rods whose spring lifts the lid, below the shelf
  for (const s of [-1, 1]) pen.tube(IRON, [-1.4 + s * 0.012, 0.905, -0.6 * s], [-1.415 - s * 0.012, 0.9, 0.6 * s], 0.005, 0.005, 5, false);
  // Seen from the cabin: behind the seat is a board in its colour, also at its sides
  out.dim = light;
  const { lining: fawn } = SAGA_CABIN;
  for (const [y0, y1] of [[0.3, 0.5], [0.5, 0.7], [0.7, shelf]]) for (const [z0, z1] of [[0, 0.5], [0.5, side]]) both(body, fawn, [[seat(y0) + 0.004, y0, z0], [seat(y0) + 0.004, y0, z1], [seat(y1) + 0.004, y1, z1], [seat(y1) + 0.004, y1, z0]], [1, 0, 0]);
  for (const [y0, y1] of [[0.6, 0.78], [0.78, top]]) both(body, fawn, [[seat(y0), y0, side + 0.002], [-1.2, y0, side + 0.002], [-1.2, y1, side + 0.002], [seat(y1), y1, side + 0.002]], [0, 0, 1]);

  // On the lid: its two arms like the neck of a goose, and the lock
  out.dim = trunk;
  const arms = new Twin(out, BONE.lid);
  hose(arms, SHADED, 0.011, [[-1.437, 0.95, 0.5], [-1.47, 0.9, 0.5], [-1.55, 0.893, 0.5], [-1.62, 0.925, 0.5], [-1.66, 0.958, 0.5]], { n: 6, between: 2 });
  block(out.part(BONE.lid), BRIGHT, [-2.0, -1.966], [0.862, 0.905], [-0.035, 0.035], 0.006, { base: true });
}

// The arches of the rear wheels go 0.42 m to the middle of the car. In front of the axle they end sooner, there is the back seat
const arch = (p) => (p[0] < -0.4 && p[0] > -0.965 && p[1] > 0.3 && Math.abs(Math.abs(p[2]) - 0.42) < 1e-4 ? [p[0], p[1], Math.sign(p[2]) * 0.575] : p);

export const SAGA_PARTS = { ...SAGA_CABIN, arch, dim: light, bay, metal: SHADED, ends, walls, engine, lids, boot, seal: (i) => (i > 4 ? SHADED : undefined) }; // around the bay only the bulkhead has a strip of rubber
