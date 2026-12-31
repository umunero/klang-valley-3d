// The covers beside the front seats of the first Proton Saga, with the levers that move the driver's seat, and the two small levers at the sill that open the petrol flap and the boot.
// After two photos of a restored car from 1990 (paultan.org, only looked at), see docs/handover/saga.md. All places were measured there by lines of sight. Only sagaseats.js loads this.
// x: how far ahead of the place where the seat begins, y: above the ground, w: outwards from the middle of the seat, all in metres.

import { K } from './carshapes.js';
import { hardOf } from './cabinpaint.js';
import { UP, arcs, arrow, bar, flat, loft, panel, pebble, plane, rect, stroke, turned } from './shaping.js';

const BROWN = hardOf(0x43403e), LABEL = hardOf(0x0b0b0c), GROOVE = hardOf(0x1d1c1b), GRIP = hardOf(0x2c2b2d), WHITE = hardOf(0xd9d9d4), STEEL = { hex: 0x9b9c9a, kind: K.cast }, BRASS = { hex: 0xa88a3c, kind: K.cast };
const soft = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const within = (a, b, e, v) => soft(a - e, a + e, v) * (1 - soft(b - e, b + e, v));
const read = (table, x) => { const i = Math.max(1, Math.min(table.length - 1, table.findIndex(([at]) => at >= x) < 0 ? table.length - 1 : table.findIndex(([at]) => at >= x))), [a, b] = [table[i - 1], table[i]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); };

// The long cover: its upper edge, and where the raised field around the first lever ends
const TOP = [[0.04, 0.4365], [0.071, 0.44], [0.152, 0.4368], [0.198, 0.4352], [0.261, 0.4366], [0.3, 0.4375], [0.35, 0.4335], [0.383, 0.4225], [0.398, 0.407], [0.4095, 0.385]];
const STEP = [[0.33, 0.124], [0.336, 0.134], [0.342, 0.149], [0.355, 0.16], [0.379, 0.165], [0.394, 0.161], [0.408, 0.153], [0.423, 0.15], [0.433, 0.166], [0.44, 0.17]];
// How far out it stands at a place: the field, the raised one with a hollow for the lever in it, the ledge along its lower edge, and its round front end
const stands = (x, y) => { const step = read(STEP, y); return 0.2575 + 0.0115 * (1 - soft(step - 0.0045, step + 0.0045, x)) - 0.0145 * within(0.0685, 0.1485, 0.0035, x) * within(0.3515, 0.4055, 0.0035, y) + 0.0125 * (1 - soft(0.3315, 0.3405, y)) - 0.055 * soft(0.38, 0.4175, x) ** 1.5; };
const ROWS = [0.3245, 0.331, 0.3345, 0.338, 0.3425, 0.3475, 0.3515, 0.355, 0.367, 0.386, 0.402, 0.4055, 0.409, 0.415, 0.4215, 0.4275];
const COLUMNS = [0.042, 0.055, 0.065, 0.0685, 0.072, 0.085, 0.12, 0.1375, 0.145, 0.1485, 0.152, 0.156, 0.16, 0.1645, 0.17, 0.18, 0.215, 0.26, 0.305, 0.345, 0.372, 0.386, 0.396, 0.403, 0.4075, 0.4095];

// A flat lever that one pulls up: ribs across it, and a black label with a white sign near one end. on: its upper side. from, to: where the label is
function paddle(pen, on, half, deep, [from, to], sign, high = 0.0085) {
  pebble(pen, BROWN, on, panel(-half, half, -deep, deep, 0.003, { n: 2 }), [[0.0014, -high], [0, -high + 0.0015], [0, -0.0014], [0.0014, 0]], { back: true });
  for (let u = -half + 0.0036; u < half - 0.002; u += 0.0031) if (u < from - 0.001 || u > to + 0.001) flat(pen, GROOVE, on, 0.0002, rect(u - 0.0004, u + 0.0004, -deep + 0.0022, deep - 0.0022));
  flat(pen, LABEL, on, 0.0003, panel(from, to, -deep + 0.0016, deep - 0.0016, 0.001, { n: 1 }));
  const size = Math.min(to - from, deep * 2 - 0.0032) / 2, mid = (from + to) / 2, own = (list) => list.map(([u, v]) => [mid + u * size, v * size]);
  sign({ line: (pts, wide = 0.0011) => stroke(pen, WHITE, on, 0.0006, own(pts), wide), fill: (pts) => flat(pen, WHITE, on, 0.0006, own(pts)), tip: (u, v, way, long) => arrow(pen, WHITE, on, 0.0006, mid + u * size, v * size, way, long * size) });
}
const LEANS = ({ line, tip }) => { line([[-0.62, 0.72], [-0.3, -0.42], [0.5, -0.5]], 0.0019); line([[-0.1, 0.62], [0.2, 0.42], [0.36, 0.1]], 0.0007); tip(0.3, 0.02, 1, 0.34); };
const RISES = ({ line, tip }) => { line([[-0.55, 0.66], [-0.32, 0.04], [0.5, 0]], 0.0017); line([[-0.36, -0.62], [0.5, -0.62]], 0.0008); tip(0.36, -0.62, 1, 0.36); };
const PUMP = ({ fill, line }) => { fill([[-0.55, -0.72], [0.18, -0.72], [0.18, 0.72], [-0.55, 0.72]]); line([[0.22, -0.5], [0.55, -0.42], [0.55, 0.42], [0.3, 0.7]], 0.0008); };
const BOOT = ({ fill, line }) => { fill([[-0.86, -0.42], [0.86, -0.42], [0.86, -0.02], [0.4, 0.06], [0.1, 0.42], [-0.36, 0.42], [-0.6, 0.04], [-0.86, -0.02]]); line([[0.36, 0.14], [0.8, 0.62]], 0.0009); };

// The cover of a front seat. x0, z: where the seat is. s: 1 for the right one, -1 for the left one. all: with all the levers of the driver's seat, else only the one for its back
export function cover(pen, x0, z, s, all) {
  const at = (x, y, w) => [x0 + x, y, z + s * w], on = plane([x0, 0, z], [s, 0, 0], UP), out = on.out, own = (list, n = 4) => arcs(list, n).map(([x, y]) => [x * s, y]);
  const sloped = (x, y, w, a) => plane(at(x, y, w), [s, 0, 0], [0, Math.sin(a), -s * Math.cos(a)]);
  loft(pen, BROWN, COLUMNS.map((x) => {
    const top = read(TOP, x), k = (top - 0.0085 - 0.355) / 0.0725, place = (y) => { const h = y > 0.355 ? 0.355 + (y - 0.355) * k : y; return at(x, h, stands(x, y)); }, edge = stands(x, 0.4275);
    return [at(x, 0.3215, stands(x, 0.3245) - 0.012), ...ROWS.map(place), at(x, top - 0.0036, edge - 0.0018), at(x, top - 0.0008, edge - 0.0062), at(x, top, edge - 0.012), at(x, top, edge - 0.04)];
  }), { closed: false, out });
  // The round cover over the hinge of the back, with a cap in its middle, and what it stands on
  const ring = Array.from({ length: 17 }, (_, k) => { const a = ((-8 + (k * 213) / 16) * Math.PI) / 180; return [0.0095 + Math.cos(a) * 0.0665, 0.4005 + Math.sin(a) * 0.0665]; });
  pebble(pen, BROWN, on, own([...ring, [-0.0495, 0.349, 0.006], [0.066, 0.3525, 0.006]], 3), [[0, 0.224], [0, 0.262], [0.0012, 0.2725], [0.0042, 0.2812], [0.009, 0.2872], [0.0145, 0.2902], [0.026, 0.2918]]);
  turned(pen, GROOVE, at(0.009, 0.4006, 0.2917), out, [[0.0004, 0.0287], [0.0007, 0.0262]], 28, 0);
  turned(pen, BROWN, at(0.009, 0.4006, 0.2917), out, [[0, 0.0271], [0.0014, 0.0268], [0.0022, 0.0252], [0.0025, 0.012], [0.0025, 0]], 28, 0);
  pebble(pen, BROWN, on, own([[-0.047, 0.3245, 0.006], [0.08, 0.3245, 0.002], [0.08, 0.351, 0.002], [-0.047, 0.351, 0.006]], 3), [[0, 0.2], [0, 0.2775], [0.002, 0.2815], [0.006, 0.283]]);
  // Below it the cover of the rail
  pebble(pen, BROWN, on, own([[-0.019, 0.2975, 0.003], [0.262, 0.2975, 0.004], [0.285, 0.3115, 0.004], [0.404, 0.3125, 0.003], [0.404, 0.3235, 0.004], [-0.017, 0.3155, 0.003]], 2), [[0, 0.2], [0, 0.268], [0.0015, 0.2712], [0.004, 0.2722]]);
  paddle(pen, sloped(0.108, 0.3885, 0.2725, 0.6), 0.0378, 0.0108, s > 0 ? [0.0165, 0.0345] : [-0.0345, -0.0165], LEANS);
  if (!all) return;
  pebble(pen, BROWN, on, own([[0.353, 0.27, 0.004], [0.404, 0.27, 0.004], [0.404, 0.314, 0.004], [0.353, 0.314, 0.004]], 2), [[0, 0.2], [0, 0.266], [0.0015, 0.2692], [0.004, 0.27]]);
  // The lever that lifts the seat, in a slot, with the piece one pushes down below it
  flat(pen, LABEL, on, 0.2582, own([[0.176, 0.3835, 0.003], [0.264, 0.3835, 0.003], [0.264, 0.3925, 0.003], [0.176, 0.3925, 0.003]], 2));
  turned(pen, BROWN, at(0.186, 0.3955, 0.258), out, [[0, 0.0062], [0.003, 0.0062], [0.0045, 0.0048], [0.0048, 0]], 12, 0);
  pebble(pen, BROWN, on, own([[0.2055, 0.371, 0.003], [0.2475, 0.3725, 0.004], [0.244, 0.4, 0.002], [0.2, 0.399, 0.002]], 2), [[0, 0.255], [0, 0.2645], [0.0012, 0.2675], [0.004, 0.2685]]);
  paddle(pen, sloped(0.2185, 0.404, 0.27, 0.55), 0.0212, 0.0095, [-0.0085, 0.0085], RISES, 0.007);
  // The big knob: a flat drop with an arm to the front, and in that a pin with a black grip
  pebble(pen, BROWN, on, own([[0.254, 0.369, 0.02], [0.262, 0.398, 0.03], [0.279, 0.423, 0.02], [0.299, 0.4365, 0.012], [0.323, 0.433, 0.02], [0.363, 0.4105, 0.006], [0.3685, 0.399, 0.004], [0.361, 0.3775, 0.006], [0.344, 0.372, 0.014], [0.323, 0.351, 0.03], [0.293, 0.329, 0.026], [0.267, 0.339, 0.02]], 3), [[0, 0.244], [0, 0.264], [0.0008, 0.2715], [0.003, 0.2782], [0.0064, 0.2822], [0.0098, 0.2836]]);
  const pin = [0.97, -0.13, s * 0.2];
  turned(pen, STEEL, at(0.358, 0.3905, 0.2655), pin, [[0, 0.0058], [0.016, 0.0058]], 12, 0);
  turned(pen, GRIP, at(0.3737, 0.3884, 0.2687), pin, [[0, 0], [0, 0.0072], [0.001, 0.0084], [0.0245, 0.0118], [0.0268, 0.0108], [0.0272, 0]], 16, 0);
  turned(pen, GROOVE, at(0.344, 0.3495, 0.2575), out, [[0, 0.0048], [0.0008, 0.0046], [0.0008, 0]], 12, 0);
}

// At the driver's sill, fixed to the floor: the left one opens the petrol flap, the right one the boot
export function pulls(pen) {
  for (const [x, wide, sign] of [[0.281, 0.0148, PUMP], [0.3195, 0.0165, BOOT]]) {
    const on = plane([x, 0.3155, 0.6205], [1, 0, 0], [0, 0.55, -0.835]);
    paddle(pen, on, wide, 0.0098, sign === PUMP ? [-0.001, 0.0128] : [-0.0035, 0.0145], sign, 0.009);
    bar(pen, LABEL, [on(-0.004, 0.004, -0.008), [x - 0.006, 0.303, 0.604], [x - 0.012, 0.296, 0.6]], 0.0036, { n: 6 });
  }
  bar(pen, BRASS, [[0.262, 0.302, 0.614], [0.268, 0.3055, 0.612], [0.274, 0.306, 0.609]], 0.0032, { n: 6, ends: true });
}
