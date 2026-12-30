// The bay under the bonnet of the first Proton Saga: painted sheet with its seams and spots of welding, the box below the windscreen, the bar across the front with the lock, and the rod that holds the bonnet. It stays when the engine is out.
// Only sagaparts.js and sagaengine.js load this. The places come from a photo of a restored car from above, see docs/handover/saga.md.

import { add, clamp01, mix, mix3, soft, unit } from './carshapes.js';
import { AHEAD, LEFT, RIGHT, Twin, UP, bar, bolt, dots, flat, loft, panel, pebble, plane, rect, turned } from './shaping.js';
import { BLACK, BRIGHT, DARK, GOLD, HOSE, NIGHT, PALE, PLATED, RUBBER, SHEET, TAR, WHITE, brick, cast, dull, lacquer, nut, over, rise, screw, soot, hose } from './sagametal.js';

const TOWER = [1.264, 0.53], CAP = 0.757; // the top of a spring: x and z, and how high its cap of rubber lies
export const WALL = 1.078, LIP = 0.7415; // the wall to the cabin, and how high the lower edge of the box is that hangs over it

// The sheet over a front wheel: from the edge of the wing inwards and down to the frame. x along the car, z outwards. Over the spring it swells up to its top, and behind that it goes up to the box.
const rest = (x, z) => mix(0.708, 0.672, soft(0.95, 1.6, x)) - 0.012 * (1 - soft(0.42, 0.6, z)) + 0.05 * (1 - soft(1.03, 1.16, x));
export const ledge = (x, z) => { const r = Math.hypot(x - TOWER[0], z - TOWER[1]), low = rest(x, z); return Math.max(low, mix(CAP, low, soft(0.066, 0.17, r))) + 0.004 * Math.exp(-(((r - 0.082) / 0.012) ** 2)); };

// On the right the battery and the tank stand in front of that spring: there the sheet lies lower, close above the wheel
const apart = (x, z) => { const [c, s] = [Math.cos(0.53), Math.sin(0.53)], [a, b] = [x - 1.4865, z - 0.4715]; return Math.hypot(Math.max(0, Math.abs(b * c - a * s) - 0.0645), Math.max(0, Math.abs(a * c + b * s) - 0.118)); }; // how far from the battery
const shelf = (x, z) => { const high = ledge(x, z), low = Math.min(high, Math.max(0.5, 0.309 + Math.sqrt(Math.max(0, 0.1122 - (x - 1.29) ** 2)))); return mix(low, high, soft(0.004, 0.045, apart(x, z)) * (1 - soft(1.46, 1.53, x) * (1 - soft(0.585, 0.606, z)))); };

function sides({ out, body, ring, floor, clear }) {
  const right = out.part(body), left = new Twin({ dim: out.dim, part: (pen) => pen ?? { face() {} } }, null, right), twin = new Twin(out, body), edge = ring.slice(4, 14), at = (x) => { const i = Math.max(1, edge.findIndex((p) => p[0] >= x)), [a, b] = [edge[i - 1], edge[i]], t = clamp01((x - a[0]) / (b[0] - a[0] || 1)); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
  const PIT = 1.6, wide = 0.6; // ahead of the wheel the bay goes down beside the frame, as far as the lamps
  const row = (x, ledge) => {
    const [y, z] = at(x), foot = Math.max(rest(x, 0.62), y - 0.075), over = [0.622, 0.604, 0.586, 0.568, 0.548, 0.528, 0.508, 0.488, 0.468, 0.45, 0.436, 0.427];
    const slope = ledge(x, over.at(-1)); // from there it bends down to the frame, softly also where the spring is near
    return [[x, y, z], [x, Math.min(y - 0.002, Math.max(foot, ledge(x, z)) + 0.022), z - 0.002], [x, Math.min(y - 0.004, Math.max(foot, ledge(x, z - 0.006)) + 0.006), z - 0.006], [x, Math.min(y - 0.006, Math.max(foot, ledge(x, z - 0.02))), z - 0.02], ...over.map((q) => [x, Math.max(ledge(x, q), q > 0.6 ? mix(ledge(x, q), foot, (q - 0.6) / 0.03) : 0), q]), [x, slope - 0.009, 0.4185], [x, slope - 0.03, 0.4145], [x, Math.min(0.56, slope - 0.05), 0.4135], [x, floor, 0.412]];
  };
  const steps = [0.84, 0.95, 1.03, 1.055, ...Array.from({ length: 15 }, (_, i) => 1.08 + i * 0.026), 1.475, 1.54, PIT];
  const hidden = (line) => line.map(([x, y, z]) => [x < 0.9 && z < 0.61 ? 0.885 : x, y, z]); // it begins behind the carpet of the cabin
  loft(left, SHEET, steps.map((x) => hidden(row(x, ledge))), { closed: false, out: [0, 1, -0.6] });
  loft(right, SHEET, [...steps.filter((x) => x < 1.35), 1.37, 1.395, 1.42, 1.45, 1.48, 1.51, 1.54, 1.57, PIT].map((x) => hidden(row(x, shelf))), { closed: false, out: [0, 1, -0.6] });

  // Where two sheets were welded together a thin fold stands up; and beads pressed into it. places: [x, z]
  const fold = (places, w, h, pen = left, foot = 0.0006) => loft(pen, SHEET, places.map(([x, z], i) => {
    const [a, b] = [places[Math.max(0, i - 1)], places[Math.min(places.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), side = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], e = i === 0 || i === places.length - 1 ? 0.1 : 1;
    return [[-1.3, -0.002], [-0.9, 0], [-0.45, h * 0.85], [0, h], [0.45, h * 0.85], [0.9, 0], [1.3, -0.002]].map(([k, high]) => { const p = [x + side[0] * k * w, z + side[1] * k * w]; return [p[0], ledge(...p) + foot + high * (high > 0 ? e : 1), p[1]]; });
  }), { closed: false, out: UP });
  fold([[1.128, 0.646], [1.133, 0.63], [1.126, 0.608], [1.122, 0.585], [1.124, 0.56], [1.131, 0.535], [1.136, 0.512], [1.137, 0.49]], 0.0024, 0.0032, twin);
  fold([[1.176, 0.65], [1.17, 0.625], [1.164, 0.6], [1.166, 0.58]], 0.006, 0.0035, twin);
  for (const z of [0.612, 0.6]) fold([[1.41 + (0.612 - z), z], [1.45, z - 0.001], [1.49, z - 0.002], [1.53, z - 0.004]], 0.004, 0.0026);
  fold([[1.418, 0.572], [1.421, 0.55], [1.423, 0.525], [1.424, 0.5]], 0.007, 0.003);
  // The spots where they were welded: rows of small round marks
  const spots = [[1.1, 0.64], [1.096, 0.6], [1.094, 0.565], [1.1, 0.53], [1.147, 0.598], [1.146, 0.566], [1.151, 0.534], [1.34, 0.47], [1.35, 0.508], [1.352, 0.545], [1.352, 0.58], [1.36, 0.615], [1.392, 0.47], [1.394, 0.52], [1.396, 0.56], [1.462, 0.48], [1.465, 0.53], [1.466, 0.575], [1.522, 0.485], [1.524, 0.53], [1.525, 0.575]];
  for (const [x, z] of spots) turned(x < 1.3 ? twin : left, SHEET, [x, ledge(x, z) + 0.0002, z], UP, [[0, 0.0046], [0.0011, 0.0028]], 7);
  // Two holes in raised places, and a plug of rubber
  for (const [x, z] of [[1.166, 0.63], [1.273, 0.628]]) { const y = ledge(x, z); turned(twin, SHEET, [x, y - 0.0005, z], UP, [[0, 0.0145], [0.0016, 0.012], [0.0018, 0.0044, 1]], 14, 0); flat(twin, NIGHT, over(x, y, z), 0.0012, dots(0, 0, 0.0045, 9)); }
  turned(left, RUBBER, [1.562, ledge(1.562, 0.545) - 0.0004, 0.545], UP, [[0, 0.0095], [0.0014, 0.0088], [0.0018, 0.006], [0.0012, 0.0035]], 12);

  // The front end of that sheet, then the wall behind the lamps
  // Its foot leans forward, out of the way of the black sheet around the wheel: or one sees it from outside, beside the tyre
  const KNEE = 0.41, FOOT = 1.63;
  for (const [pen, high] of [[left, ledge], [right, shelf]]) {
    const end = [...row(PIT, high).slice(3, -1).filter(([, , z]) => z <= wide + 0.005), [PIT, KNEE, 0.4126]];
    for (let i = 1; i < end.length; i++) {
      const [a, b] = [end[i - 1], end[i]], [p, q] = [a, b].map(([, , z]) => [PIT, KNEE, z]);
      pen.look(SHEET, i === end.length - 1 ? [a, b, p] : [a, b, q, p], AHEAD);
      pen.look(SHEET, [p, q, [FOOT, floor, q[2]], [FOOT, floor, p[2]]], AHEAD);
    }
  }
  twin.look(SHEET, [[PIT, KNEE, 0.4126], [PIT, floor, 0.4126], [FOOT, floor, 0.4126]], [0, 0, -1]);
  const line = [PIT, 1.69, 1.755, 1.824, 1.862, ring[13][0]].map((x) => { const [y, z] = at(x); return [[x, y, z], [x, y - 0.03, z - 0.004], [x, y - 0.045, Math.min(z - 0.02, wide)], [x, KNEE, wide], [Math.max(x, FOOT), x > 1.8 ? 0.335 : floor, wide]]; }); // in front it ends higher, or it looks out through the corner of the lip
  loft(twin, SHEET, line, { closed: false, out: LEFT, of: (_, i) => (i > 2 ? BLACK : SHEET) }); // its foot is seen from the side, below the bumper
  // The end of the frame that carries the engine: a beam of sheet from the wheel to the lamps
  loft(twin, SHEET, [PIT - 0.01, 1.7, 1.8, 1.856].map((x) => [[x, 0.36, 0.412], [x, 0.482, 0.412], [x, 0.49, 0.416], [x, 0.494, 0.424], [x, 0.494, 0.468], [x, 0.49, 0.476], [x, 0.482, 0.48], [x, 0.36, 0.48]]), { closed: false, out: UP });
  for (const x of [1.63, 1.73]) screw(left, [x, 0.4938, 0.446], UP, 0.0065, GOLD);
  // On the right one a dark plate goes from below the battery forward, held by a yellow bolt
  loft(right, soot(0x34302b), [1.49, 1.515, 1.545, 1.575, 1.6].map((x) => { const y = shelf(x, 0.44) + 0.004; return [[x, y - 0.06, 0.408], [x, y - 0.003, 0.408], [x, y, 0.411], [x, y, 0.47], [x, y - 0.004, 0.4715]]; }), { closed: false, out: UP });
  pebble(right, soot(0x34302b), over(1.63, 0.4945, 0.43), [[0.034, -0.052], [0.002, -0.054], [-0.03, 0.026], [-0.041, 0.064], [0.008, 0.06], [0.03, 0.012]], [[0, -0.024], [0, 0.0016], [0.0012, 0.0028]], { back: true });
  nut(right, [1.642, 0.4972, 0.428], UP, 0.0066, 0.004);
  // Black behind the lamps, or light paint would shine through them. Between them the grille is open: one sees the road through its black slats
  const [c, d] = ring.slice(13), low = [c[0], c[1] - 0.045, wide], down = ([x, y, z]) => [clear(x, y, z), floor, Math.min(z, wide)], inner = dull(0x232325), slat = dull(0x141517);
  twin.look(inner, [d, c, [c[0], c[1] - 0.03, c[2] - 0.004], low], [-1, 0, 0]);
  twin.look(inner, [low, d, down(d), down(c)], [-1, 0, 0]);
  const back = [1.925, 0.415, d[2]];
  twin.look(inner, [d, ...[[1.955, d[1]], [1.966, 0.63], [2.01, 0.57], [2.03, 0.52]].map(([x, y]) => [x, y, d[2]]), back], [0, 0, -1]);
  twin.look(inner, [d, back, down(d)], [0, 0, -1]);
  for (const [x, y] of [[1.909, 0.63], [1.941, 0.57], [1.973, 0.51]]) {
    twin.look(slat, [[x, y, 0], [x + 0.007, y, 0], [x + 0.007, y, d[2]], [x, y, d[2]]], UP);
    twin.look(slat, [[x, y - 0.004, 0], [x, y, 0], [x, y, d[2]], [x, y - 0.004, d[2]]], [-1, 0, 0]);
  }
  twin.look(slat, [[1.9405, 0.45, 0.158], [1.9405, 0.68, 0.158], [1.9405, 0.68, 0.162], [1.9405, 0.45, 0.162]], [-1, 0, 0]);
  const dirt = dull(0x2a2724);
  twin.look(dirt, [[0.862, floor, 0], [0.862, floor, 0.413], [PIT, floor, 0.413], [PIT, floor, 0]], UP);
  // In front of the engine the real car is open below, one sees the road there. The belly of this one is shut, so a grey as of a road lies on it.
  twin.look(TAR, [[PIT, floor, 0], [PIT, floor, wide], ...ring.slice(13).map(down)], UP);
  // Ahead of the grille it lies in the sun
  twin.look({ ...TAR, hex: 0x77716a }, [[1.925, 0.415, 0], back, [2.03, 0.52, d[2]], [2.03, 0.52, 0]], UP);
  // Across the car below the engine a beam of sheet, on it lies the rack of the steering
  loft(twin, { ...SHEET, hex: 0x857f7a }, [0, 0.413].map((z) => [[1.283, floor], [1.287, 0.392], [1.293, 0.399], [1.301, 0.402], [1.382, 0.402], [1.39, 0.399], [1.396, 0.392], [1.4, floor]].map(([x, y]) => [x, y, z])), { closed: false, out: UP });

  // The caps of rubber on the tops of the springs: a lip around the edge with a gap in it, and a dome in the middle
  const cap = [TOWER[0], CAP - 0.0005, TOWER[1]], shine = lacquer(0x1b1d1f);
  turned(twin, RUBBER, cap, UP, [[0, 0.06], [0.004, 0.0618], [0.0088, 0.0598], [0.0102, 0.0555], [0.0092, 0.052, 1], [0.0062, 0.0505, 1], [0.0062, 0.047], [0.0098, 0.044], [0.0105, 0.031], [0.0095, 0.0285, 1]], 26, 0);
  turned(twin, shine, cap, UP, [[0.0095, 0.0285], [0.0125, 0.026], [0.0165, 0.016], [0.0185, 0.0085], [0.0205, 0.0065], [0.0208, 0.003]], 22);
  for (const t of [0.6, 2.5, 4.4]) { const q = plane(add(cap, [Math.cos(t) * 0.0545, 0.0098, Math.sin(t) * 0.0545]), [-Math.sin(t), 0, Math.cos(t)], [-Math.cos(t), 0, -Math.sin(t)]); brick(twin, RUBBER, q.out[1] > 0 ? q : plane(add(cap, [Math.cos(t) * 0.0545, 0.0098, Math.sin(t) * 0.0545]), [Math.sin(t), 0, -Math.cos(t)], [-Math.cos(t), 0, -Math.sin(t)]), 0, 0, 0.009, 0.0028, 0.0016); }

  // The screws of the wing, each between two small dents
  for (const x of [1.06, 1.255, 1.505, 1.7]) {
    const [y, z] = at(x), p = [x, y + 0.0035, z + 0.013];
    screw(twin, p, [0, 1, -0.12], 0.0056);
  }
}

// ---------- the box below the windscreen, and the wall under it ----------

// Along its front edge lies a strip of rubber on which the bonnet closes: straight across, a little lower at its ends
const EDGE = [[0, 0.8655], [0.3, 0.8645], [0.42, 0.8595], [0.5, 0.848], [0.56, 0.8425], [0.6, 0.837], [0.64, 0.812], [0.676, 0.782]];
const edgeAt = (z) => { const q = Math.abs(z), i = Math.max(1, EDGE.findIndex(([v]) => v >= q - 1e-9)), [a, b] = [EDGE[i - 1], EDGE[i]]; return [1.112 + 0.012 * (q / 0.6) ** 4, mix(a[1], b[1], (q - a[0]) / (b[0] - a[0]))]; };
// Fields pressed into its face: z from left to right, y, and how deep, less than 0: it stands out
const FIELDS = [[0.06, 0.243, 0.817, 0.846, -0.004], [-0.096, -0.003, 0.781, 0.846, 0.0045], [-0.262, -0.137, 0.758, 0.84, 0.005], [-0.425, -0.31, 0.754, 0.838, 0.005]];
const dent = (y, z) => FIELDS.reduce((sum, [z0, z1, y0, y1, deep]) => sum - deep * soft(z0, z0 + 0.007, z) * (1 - soft(z1 - 0.007, z1, z)) * soft(y0, y0 + 0.006, y) * (1 - soft(y1 - 0.006, y1, y)), 0);
export const face = Object.assign((u, y, c = 0) => [edgeAt(u)[0] + 0.0055 + dent(y, -u) + c, y, -u], { out: AHEAD }); // places on that face: to the left of the car, how high, how far in front of it

function bulkhead({ out, body, ring }) {
  const pen = out.part(body), twin = new Twin(out, body), rear = ring.slice(0, 4), at = (z) => { const i = Math.max(1, rear.findIndex((p) => p[2] >= Math.abs(z) - 1e-9)), [a, b] = [rear[i - 1], rear[i]], t = clamp01((Math.abs(z) - a[2]) / (b[2] - a[2])); return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; };
  // Its top, from the windscreen to the strip: black plastic with slots in the middle, paint at both ends
  const lid = (z) => { const [x, y] = at(Math.min(z, 0.653)), [ex, ey] = edgeAt(z), q = Math.max(z, 0); return [[x, y - 0.0005, q], [x + 0.004, Math.min(y - 0.012, ey + 0.004), q], [ex - 0.024, ey - 0.013, q], [ex - 0.013, ey - 0.0125, q], [ex - 0.004, ey - 0.0125, q]]; };
  loft(twin, soot(0x1b1c1e), [0, 0.1, 0.2, 0.3, 0.385].map(lid), { closed: false, out: UP });
  loft(twin, SHEET, [0.385, 0.44, 0.5, 0.56, 0.6, 0.64, 0.676].map(lid), { closed: false, out: UP });
  for (let i = 0; i < 9; i++) { const z = 0.02 + i * 0.039, [ex, ey] = edgeAt(z), [x] = at(z), a = Math.max(x + 0.014, ex - 0.07); twin.look(NIGHT, [[a, ey - 0.0095, z], [ex - 0.03, ey - 0.0118, z], [ex - 0.03, ey - 0.0118, z + 0.026], [a, ey - 0.0095, z + 0.026]], UP); }
  // The face: its upper edge is round, below it ends in a step and a rim that stands out
  const zs = [...new Set([-0.43, -0.28, 0.0285, 0.3, 0.365, 0.43, ...FIELDS.flatMap(([a, b]) => [a, a + 0.007, b - 0.007, b])])].sort((a, b) => a - b), ys = [0.846, 0.84, 0.834, 0.823, 0.817, 0.787, 0.781, 0.764, 0.758];
  loft(pen, SHEET, zs.map((z) => {
    const [ex, ey] = edgeAt(z), x = ex + 0.0055;
    return [[ex - 0.008, ey - 0.0125], [ex + 0.001, ey - 0.0128], [ex + 0.0045, ey - 0.0145], ...ys.map((y) => [x + dent(y, z), Math.min(y, ey - 0.0165)]), [x, 0.753], [x + 0.0035, 0.7478], [x + 0.008, 0.7462], [x + 0.0095, 0.7445], [x + 0.0095, 0.7395], [x + 0.012, 0.7372], [x + 0.0165, 0.7362], [x + 0.0175, 0.7345], [x + 0.016, 0.7325], [WALL + 0.012, 0.729], [WALL + 0.002, 0.722], [WALL, 0.712], [WALL + 0.018, 0.7], [WALL + 0.0225, 0.694], [WALL + 0.018, 0.687], [WALL + 0.002, 0.676], [WALL, 0.66], [WALL, 0.5], [WALL, 0.3]].map(([p, q]) => [p, q, z]);
  }), { closed: false, out: AHEAD });
  // At both ends the face goes on over the sheets of the wheels, and leans back there
  const ends = [0.43, 0.46, 0.49, 0.52, 0.56, 0.6, 0.64, 0.676].map((z) => {
    const [ex, ey] = edgeAt(z), q = Math.min(z, 0.64), low = (x) => ledge(x, q), t = soft(0.43, 0.52, z);
    return [[ex - 0.008, ey - 0.0125, z], [ex + 0.001, ey - 0.0128, z], [ex + 0.0045, ey - 0.0145, z], [mix(ex + 0.005, 1.1, t), mix(ey, low(1.08), 0.35), z], [mix(ex + 0.005, 1.082, t), low(1.08) + 0.014, z], [mix(ex + 0.006, 1.083, t), low(1.083) + 0.005, z], [mix(ex + 0.012, 1.09, t), low(1.09) + 0.0012, z], [mix(ex + 0.03, 1.108, t), low(1.108) - 0.003, z]];
  });
  for (const [from, to] of [[0, 3], [2, 8]]) loft(twin, SHEET, ends.map((places) => places.slice(from, to)), { closed: false, out: AHEAD });
  // The seam there, a thin fold
  loft(twin, SHEET, [0.44, 0.47, 0.5, 0.53, 0.57, 0.61, 0.645].map((z, i, all) => { const x = mix(1.128, 1.0955, soft(0.43, 0.52, z)), e = i === 0 || i === all.length - 1 ? 0.2 : 1; return [[-0.0042, -0.001], [-0.0026, 0.0024], [0, 0.0034], [0.0026, 0.0024], [0.0042, -0.001]].map(([d, h]) => [x + d, ledge(x + d, z) + 0.0012 + h * e, z]); }), { closed: false, out: UP });
  // The strip of rubber
  hose(pen, lacquer(0x1d1f22), 0.0082, [-0.6, -0.56, -0.5, -0.42, -0.3, 0, 0.3, 0.42, 0.5, 0.56, 0.6].map((z) => { const [x, y] = edgeAt(z); return [x - 0.003, y - 0.006, z]; }), { n: 9, caps: true });

  // Small plates, black and shiny in a thin frame of silver. Instead of words they have thin grey lines: how long each is, from the top
  const plate = cast(0x34373b), print = soot(0x7d8184);
  for (const [u, y, a, b, lean, rows] of [[-0.204, 0.8055, 0.034, 0.009, 0, [0.5, 0.8]], [-0.0935, 0.7935, 0.0345, 0.0185, 0, [0.35, 0.7, 0.6, 0.75, 0.5]], [-0.0275, 0.831, 0.0258, 0.0148, 0, [0.6, 0.8, 0.7, 0.75, 0.4]], [0.0505, 0.811, 0.0425, 0.0232, 0, [0.45, 0, 0.6, 0.75]], [0.1885, 0.8055, 0.0385, 0.022, 0.004, [0.4, 0, 0.5, 0.65]]]) {
    const d = dent(y, -u), on = Object.assign((p, q, c) => [edgeAt(u)[0] + 0.0055 + d + c, q, -p], { out: AHEAD }), form = (e) => [[u - a + e + lean, y - b + e], [u + a - e - lean, y - b + e], [u + a - e, y + b - e], [u - a + e, y + b - e]];
    flat(pen, BRIGHT, on, 0.0008, form(0));
    flat(pen, plate, on, 0.0013, form(0.0013));
    rows.forEach((long, i) => { const v = y + b - (2 * b * (i + 1)) / (rows.length + 1); if (long) flat(pen, print, on, 0.0018, rect(u - a * 0.8 + lean * 0.3, u + a * (long * 1.6 - 0.8), v - 0.0005, v + 0.0005)); });
  }
  screw(pen, face(-0.005, 0.8), AHEAD, 0.0026, WHITE);
  // Behind and below it: a stud, a screw, holes with plugs of rubber, and the thin pale pipes for the brakes
  turned(pen, BRIGHT, [WALL, 0.689, 0.156], AHEAD, [[0, 0.0052], [0.004, 0.0052, 1], [0.0045, 0.0034], [0.034, 0.0034, 1]], 9);
  nut(pen, [WALL + 0.02, 0.694, -0.206], AHEAD, 0.0045, 0.006, BRIGHT);
  for (const [y, z, r] of [[0.512, 0.249, 0.016], [0.56, -0.2, 0.012], [0.6, 0.02, 0.009]]) turned(pen, RUBBER, [WALL - 0.0005, y, z], AHEAD, [[0, r], [0.003, r * 0.96], [0.004, r * 0.7], [0.002, r * 0.62], [0.002, r * 0.3], [0.0045, r * 0.24]], 14);
  hose(pen, PALE, 0.0026, [[WALL + 0.034, 0.724, 0.03], [WALL + 0.036, 0.7255, -0.09], [WALL + 0.036, 0.7235, -0.19], [WALL + 0.038, 0.7115, -0.257], [WALL + 0.036, 0.69, -0.305], [WALL + 0.03, 0.62, -0.33]], { n: 5, between: 4 });
  hose(pen, PALE, 0.0026, [[WALL + 0.03, 0.62, 0.076], [WALL + 0.034, 0.682, 0.07], [WALL + 0.036, 0.6985, 0.054], [WALL + 0.036, 0.702, 0.02], [WALL + 0.036, 0.707, -0.08], [WALL + 0.034, 0.71, -0.16], [WALL + 0.03, 0.69, -0.24]], { n: 5, between: 4 });
  brick(pen, soot(0xd9a02e), plane([WALL + 0.036, 0.7225, -0.187], RIGHT, UP), 0, 0, 0.004, 0.009, 0.006);
  // The cover over the joint of the steering, and the bellows of its rack
  turned(pen, soot(0x33353a), [WALL + 0.02, 0.5, 0.2], [0.86, 0.5, 0], [[-0.03, 0.05], [0.02, 0.0495], [0.022, 0.0515], [0.026, 0.0495], [0.055, 0.044], [0.078, 0.032], [0.09, 0.014]], 20);
  for (const s of [1, -1]) {
    turned(pen, HOSE, [1.2475, 0.45, 0.41 * s], [0, 0, -s], [[0, 0.013], [0.055, 0.013], [0.06, 0.02], ...Array.from({ length: 17 }, (_, i) => [0.066 + i * 0.0115, i % 2 ? 0.033 : 0.0235]), [0.258, 0.026], [0.262, 0.0225], [0.4, 0.0225]], 10, 0);
    pen.box(DARK, 1.215, 1.29, 0.4, 0.474, s * 0.115 - 0.014, s * 0.115 + 0.014, 'xXYzZ');
  }

  wiperMotor(pen);
  // The flat box on the left, on two ears of bright sheet. It leans forward
  const box = plane([1.143, 0.8265, -0.322], LEFT, unit([-0.22, 1, 0]));
  rise(pen, BLACK, Object.assign((u, v, h) => box(u, v - 0.055, h), { out: box.out }), [0.0375, 0.055], [[0.002, 0.002, -0.0035, 0.006], [0, 0, 0, 0.008], [0, 0, 0.017, 0.008], [0.0012, 0.0012, 0.0205, 0.0075], [0.004, 0.004, 0.0228, 0.006], [0.008, 0.008, 0.0235, 0.004]], { n: 3 });
  for (const [u, y] of [[0.262, 0.795], [0.382, 0.801]]) {
    const s = u < 0.3 ? 1 : -1, on = Object.assign((a, b, c) => face(a, b, c), { out: AHEAD });
    pebble(pen, BRIGHT, on, [[u - 0.0115, y - 0.02], [u + 0.0115, y - 0.02], [u + 0.012, y + 0.006], [u + 0.006, y + 0.0125], [u - 0.006, y + 0.0125], [u - 0.012, y + 0.006]], [[0, 0], [0, 0.0062], [0.0006, 0.0068]]);
    pebble(pen, BRIGHT, on, s > 0 ? rect(u + 0.004, u + 0.032, y - 0.02, y + 0.004) : rect(u - 0.032, u - 0.004, y - 0.02, y + 0.004), [[0, 0.0045], [0, 0.031]]);
    turned(pen, BRIGHT, face(u, y, 0.006), AHEAD, [[0, 0.0098], [0.0014, 0.0094], [0.0016, 0.006]], 14);
    turned(pen, GOLD, face(u, y, 0.0075), AHEAD, [[0, 0.0062], [0.0052, 0.006], [0.0064, 0.0048, 1], [0.0044, 0.0034], [0.0044, 0]], 12);
  }
  nut(pen, face(0.268, 0.7585, 0.001), AHEAD, 0.0042, 0);
  // Hinges of the bonnet: a bracket of yellow metal in each corner behind, with an arm
  const [x, z] = [0.95, 0.668], y = 0.812;
  pebble(twin, GOLD, over(x, y, z), panel(-0.0135, 0.011, -0.05, 0.036, 0.009, { n: 3 }), [[0, -0.004], [0, 0.0022], [0.0008, 0.003]]);
  for (const d of [-0.036, 0.022]) screw(twin, [x + d, y + 0.003, z - 0.001], UP, 0.0062, GOLD);
  pebble(twin, PLATED, plane([x - 0.02, y + 0.002, z - 0.0145], AHEAD, UP), [[-0.03, 0], [0.024, 0], [0.02, 0.012], [-0.012, 0.03], [-0.05, 0.034], [-0.052, 0.022]], [[0, 0], [0, 0.0032], [0.0008, 0.0038]], { back: true });
}

// The motor of the wipers on its plate: a flat round housing with the gears in it, across that the long black can
function wiperMotor(pen) {
  const on = Object.assign((u, y, c) => face(u, y, c), { out: AHEAD }), olive = cast(0x8a7d50);
  pebble(pen, olive, on, [[-0.452, 0.846], [-0.31, 0.843], [-0.293, 0.83], [-0.29, 0.812], [-0.306, 0.79], [-0.34, 0.768], [-0.43, 0.768], [-0.434, 0.79], [-0.466, 0.805], [-0.467, 0.836]], [[0, 0.004], [0, 0.0062], [0.0008, 0.0068]], { back: true });
  pebble(pen, GOLD, on, panel(-0.437, -0.322, 0.826, 0.838, 0.004, { n: 2 }), [[0, 0.006], [0.002, 0.0105], [0.004, 0.0125]]);
  pebble(pen, olive, on, [[-0.47, 0.764], [-0.44, 0.764], [-0.438, 0.792], [-0.468, 0.792]], [[0, 0.001], [0, 0.014], [0.0008, 0.015]]);
  for (const [u, y] of [[-0.451, 0.8195], [-0.306, 0.8245]]) {
    turned(pen, RUBBER, face(u, y, 0.005), AHEAD, [[0, 0.0125], [0.006, 0.0125], [0.0068, 0.0112]], 16);
    turned(pen, BRIGHT, face(u, y, 0.0115), AHEAD, [[0, 0.0102], [0.0014, 0.0098], [0.0018, 0.0072], [0.0018, 0.006]], 16);
    bolt(pen, BRIGHT, face(u, y, 0.0132), AHEAD, 0.0052, 0.0048);
  }
  nut(pen, face(-0.454, 0.779, 0.015), AHEAD, 0.0045, 0);
  // The gears: a pan of light metal under a black cover with a round eye
  const c = [1.141, 0.786, 0.378], way = unit([0.9, 0.43, -0.06]), up = unit([-0.43, 0.9, 0]), front = plane(c, unit([0, 0.1, -1]), up), g = front.out[0] > 0 ? front : plane(c, RIGHT, up);
  turned(pen, BRIGHT, c, way, [[-0.012, 0.028], [0, 0.0345], [0.018, 0.0355], [0.0205, 0.0362, 1], [0.0205, 0.033]], 26, 0);
  turned(pen, BLACK, c, way, [[0.0198, 0.0345], [0.0222, 0.0338], [0.0235, 0.031], [0.0235, 0.0135], [0.0275, 0.0125], [0.0285, 0.0095], [0.0245, 0.008], [0.0245, 0]], 26);
  turned(pen, BRIGHT, add(add(c, way, 0.004), [0.004, 0.034, -0.012]), way, [[0, 0.0055], [0.026, 0.0055], [0.027, 0.004]], 9);
  for (const t of [0.5, 2.7, 4.3]) turned(pen, BRIGHT, add(add(c, way, 0.0195), g(Math.cos(t) * 0.0345, Math.sin(t) * 0.0345).map((v, k) => v - c[k])), way, [[0, 0.004], [0.003, 0.0037], [0.0034, 0.002]], 8);
  // The can, across the car, its far end in steps
  const a = [1.152, 0.777, 0.358], to = unit([0.045, 0.1, -1]), black = lacquer(0x1a1b1e);
  turned(pen, black, a, to, [[0, 0.029], [0.004, 0.0335], [0.012, 0.0342, 1], [0.0135, 0.0362], [0.0175, 0.0362, 1], [0.019, 0.0342], [0.068, 0.0338], [0.0705, 0.0355], [0.0745, 0.0355], [0.077, 0.0325], [0.0865, 0.03], [0.089, 0.0245], [0.089, 0.0195, 1], [0.1, 0.0185], [0.103, 0.0145], [0.103, 0.0115, 1], [0.1105, 0.0105], [0.113, 0.0065]], 28);
  // Its plug, with leads in three colours, and two thin grey ones that end at the screw of the plate
  const p = [1.172, 0.757, 0.352];
  brick(pen, BLACK, plane(p, unit([0.2, 0.5, -1]), unit([-0.5, 0.85, 0.3])), 0, 0, 0.0105, 0.0125, 0.021, { back: true });
  for (const [i, hex] of [0x4fa08c, 0xd9d6c4, 0x3f8f6a, 0xc9b24a, 0x54a39a].entries()) hose(pen, soot(hex), 0.0012, [[1.186, 0.752, 0.351 - i * 0.0035], [1.197, 0.744, 0.349 - i * 0.004], [1.2, 0.726, 0.354 - i * 0.003], [1.19, 0.704, 0.36], [1.172, 0.68, 0.352]], { n: 4, between: 3 });
  for (const d of [0, 0.004]) hose(pen, soot(0x8d9094), 0.0013, [[1.17, 0.803, 0.352], [1.185, 0.812 - d, 0.34 + d], [1.18, 0.818, 0.327], [1.165, 0.827 - d, 0.311], [1.15, 0.831, 0.297 - d], [1.139, 0.8265, 0.305]], { n: 4, between: 4 });
}

// ---------- the bar across the front, and what stands on it and in front of it ----------

const ROD = -0.385; // how far to the left the rod stands that holds the bonnet
const NOTCHES = [0.318, 0.294, 0.231, 0.145, -0.114, -0.139, -0.199, -0.228, -0.292, -0.318]; // dents in its rear edge

export function crossbar({ out, body, ring, X, high }) {
  const pen = out.part(body), twin = new Twin(out, body), BAR = { ...SHEET, hex: 0xc2c2c2 }, half = 0.5985, top = over((X[0] + X[1]) / 2, high + 0.0012, 0), [a, b] = X;
  const cuts = [-half, -0.36, ...NOTCHES.flatMap((z) => [z - 0.0055, z, z + 0.0055]), 0.02, 0.4, half].sort((p, q) => p - q);
  loft(pen, BAR, cuts.map((z) => {
    const deep = NOTCHES.includes(z) ? 0.0042 : 0, x = (d) => a + d;
    return [[x(0), high - 0.045], [x(0), high - 0.0075 - deep], [x(0.002), high - 0.002 - deep], [x(0.0055), high - deep], [x(0.024), high + 0.0011 - deep * 0.3], [x(0.03), high + 0.0012], [b - 0.0125, high + 0.0008], [b - 0.009, high - 0.0012], [b - 0.0078, high - 0.0052], [b - 0.006, high - 0.0064], [b + 0.001, high - 0.0066], [b + 0.0024, high - 0.0085], [b + 0.0024, high - 0.034]].map(([p, y]) => [p, y, z]);
  }), { closed: false, out: [0.1, 1, 0] });
  // A corner piece on each side joins it to the wing
  const wing = [[1.775, 0.7295, 0.6425], [1.8, 0.7245, 0.642], [1.83, 0.718, 0.6415], [1.856, 0.71, 0.641], [1.873, 0.699, 0.6415], [1.8835, 0.687, 0.6425]], bar0 = [[a, high - 0.002], [a + 0.006, high], [a + 0.022, high + 0.0011], [b - 0.018, high + 0.001], [b - 0.0085, high - 0.0012], [b + 0.0005, high - 0.0066]].map(([x, y]) => [x, y, 0.6012]);
  loft(twin, BAR, [0, 0.12, 0.35, 0.62, 0.84, 1].map((t) => bar0.map((p, i) => { const q = wing[i], s = t * t * (3 - 2 * t), curl = Math.sin(t * Math.PI) * (i < 2 ? 0.012 - i * 0.005 : 0); return [mix(p[0], q[0], s) + curl, mix(p[1], q[1], t ** 1.7), mix(p[2], q[2], t)]; })), { closed: false, out: UP });
  // The stops of rubber for the bonnet, and two screws that hold the radiator
  turned(twin, RUBBER, top(0.434, 0, -0.001), UP, [[0, 0.0192], [0.0105, 0.0186], [0.0125, 0.0174], [0.0132, 0.0155], [0.0125, 0.0135, 1], [0.0105, 0.0128, 1], [0.0105, 0.009, 1], [0.0122, 0.0082], [0.0122, 0.0045, 1], [0.007, 0.004]], 18);
  for (const u of [0.328, 0.198]) { turned(pen, BRIGHT, top(u, 0.004), UP, [[0, 0.0108], [0.0016, 0.0104], [0.0022, 0.0085]], 16); bolt(pen, BRIGHT, top(u, 0.004, 0.002), UP, 0.0064, 0.0055); }
  for (const [u, v, r] of [[0.068, 0.009, 0.0045], [-0.065, 0.009, 0.0045], [-0.193, 0.004, 0.0048], [-0.324, 0.003, 0.0045], [0.505, -0.006, 0.0022]]) { turned(pen, BAR, top(u, v, -0.0006), UP, [[0, r + 0.0022], [0.0008, r + 0.0008], [0.0008, r]], 12, 0); flat(pen, NIGHT, top, 0.0006, dots(u, v, r, 12)); }
  for (const u of [0.083, 0.055, 0.032, 0.012, 0.51, 0.545, -0.35, -0.49, -0.52]) turned(pen, BAR, top(u, u > 0.02 && u < 0.09 ? 0.013 : 0.002, -0.0003), UP, [[0, 0.005], [0.0012, 0.0031]], 7);

  // The bracket of the rod: a dark strap over the front edge of the bar, held by one yellow screw
  const y = high + 0.002, w = (x) => X[1] + x, strap = [[w(-0.0415), y, 0.004], [w(-0.0395), y, 0.0115], [w(-0.0345), y, 0.0168], [w(-0.0265), y, 0.0197], [w(-0.016), y, 0.0206], [w(-0.0085), y - 0.0004, 0.02], [w(0), y - 0.003, 0.0192], [w(0.0062), y - 0.0085, 0.0184], [w(0.0105), y - 0.0165, 0.0177], [w(0.0135), y - 0.0265, 0.017]];
  loft(pen, cast(0x4c4a46), strap.map(([x, h, wide], i) => { const [p, q] = [strap[Math.max(0, i - 1)], strap[Math.min(strap.length - 1, i + 1)]], v = unit([q[0] - p[0], q[1] - p[1], 0]), up = [-v[1], v[0], 0]; return [[-1, -0.002], [-1, 0.0018], [-0.9, 0.003], [-0.5, 0.003], [-0.38, 0.0044], [0.38, 0.0044], [0.5, 0.003], [0.9, 0.003], [1, 0.0018], [1, -0.002]].map(([u, far]) => add([x, h, ROD + u * wide], up, i ? far : Math.min(far, 0.0012))); }), { closed: false, out: UP });
  const s = [w(-0.021), y + 0.0042, ROD];
  turned(pen, GOLD, s, UP, [[0, 0.0104], [0.0012, 0.0101], [0.0014, 0.0066], [0.0034, 0.0061], [0.0042, 0.004]], 14);
  for (const t of [0.5, 2.07]) pen.look(NIGHT, [[-0.0034, -0.0006], [0.0034, -0.0006], [0.0034, 0.0006], [-0.0034, 0.0006]].map(([p, q]) => [s[0] + Math.cos(t) * p - Math.sin(t) * q, s[1] + 0.0044, ROD + Math.sin(t) * p + Math.cos(t) * q]), UP);

  // In front of the middle the plate with the lock, on a strut. Behind the bumper it is dark: one sees these ends through the opening below the plate
  const old = out.dim;
  const deep = (p, n) => mix(old(p, n), 0.85, 1 - soft(0.44, 0.58, p[1]));
  out.dim = deep;
  const lock = over(1.901, high - 0.019, 0.058), zinc = cast(0x8f928b);
  rise(pen, BAR, lock, [0.069, 0.0235], [[0, 0, -0.018, 0.009], [0, 0, 0, 0.009], [0.002, 0.002, 0.003, 0.008], [0.005, 0.005, 0.0038, 0.006]], { n: 2 });
  turned(pen, zinc, lock(-0.0145, 0.001, 0.0036), UP, [[0, 0.0205], [0.0026, 0.0212], [0.0046, 0.0195], [0.0036, 0.0135], [-0.0005, 0.0115]], 24, 0);
  flat(pen, NIGHT, lock, 0.0041, dots(-0.0145, 0.001, 0.0125, 18));
  for (let i = 0; i < 6; i++) { const t = i * 1.047 + 0.4; turned(pen, zinc, lock(-0.0145 + Math.cos(t) * 0.0165, 0.001 + Math.sin(t) * 0.0165, 0.0072), UP, [[0, 0.0026], [0.0016, 0.002]], 6); }
  const slot = [[0.013, 0.0105], [0.039, 0.0105], [0.039, -0.002], [0.034, -0.0135], [0.018, -0.0135], [0.013, -0.002]].map(([u, v]) => [u, -v]);
  pebble(pen, zinc, lock, [[0.0105, -0.0135], [0.0415, -0.0135], [0.0415, 0.0165], [0.0105, 0.0165]], [[0, 0.0034], [0.0004, 0.0046], [0.001, 0.0048]]);
  flat(pen, NIGHT, lock, 0.0052, slot);
  flat(pen, NIGHT, lock, 0.0042, dots(0.0555, -0.012, 0.0068, 14));
  for (const [u, v] of [[0.0435, -0.0165], [-0.05, 0.0135]]) { turned(pen, GOLD, lock(u, v, 0.0036), UP, [[0, 0.0064], [0.001, 0.0061], [0.0012, 0.0046], [0.0046, 0.0044], [0.0056, 0.0032, 1], [0.0036, 0.0024], [0.0036, 0]], 12); }
  pen.box(SHEET, 1.884, 1.906, 0.36, high - 0.036, 0.047, 0.072, 'xXzZ');
  // Two struts, on each a white cap and a stop of rubber
  rise(twin, BAR, over(1.8975, high - 0.026, 0.388), [0.0235, 0.0195], [[0, 0, -0.29, 0.004], [0, 0, -0.002, 0.004], [0.001, 0.001, 0, 0.0035]], { n: 1 });
  turned(twin, WHITE, [1.888, high - 0.0262, 0.399], UP, [[0, 0.009], [0.0018, 0.0084], [0.0024, 0.006], [0.005, 0.0052], [0.0052, 0]], 14);
  turned(twin, RUBBER, [1.9065, high - 0.0262, 0.39], UP, [[0, 0.0102], [0.013, 0.0098], [0.016, 0.0086], [0.0166, 0.0066], [0.0166, 0.002, 1], [0.0146, 0.0016]], 16);
  out.dim = old;
  // The housings of the lamps from behind: dark plastic with a rim, a rib and the ends of screws
  const shell = soot(0x474b54), box = over(1.893, high - 0.033, 0.5185);
  rise(twin, shell, box, [0.0905, 0.0205], [[0, 0, -0.2, 0.008], [0, 0, -0.002, 0.008], [0.0015, 0.0015, 0, 0.007], [0.0035, 0.0035, -0.0004, 0.006]], { n: 2 });
  pebble(twin, BLACK, box, panel(-0.094, -0.064, -0.021, 0.02, 0.004, { n: 1 }), [[0, -0.003], [0, 0.0035], [0.001, 0.0045]]);
  for (const u of [-0.03, 0.045]) turned(twin, BRIGHT, box(u, 0.006, -0.0004), UP, [[0, 0.0048], [0.0014, 0.0044], [0.0016, 0.002]], 8);

  // On the left in front of the bar the cooler of the air condition: a long beam of aluminium with grooves, and the pipe beside it
  out.dim = deep;
  const alu = cast(0xc3c6c8), beam = [[-0.018, -0.24], [-0.018, -0.001], [-0.0165, 0], [-0.0075, 0], [-0.0065, -0.0014], [-0.005, -0.0014], [-0.004, 0], [0.004, 0], [0.005, -0.0014], [0.0065, -0.0014], [0.0075, 0], [0.0165, 0], [0.018, -0.001], [0.018, -0.24]];
  loft(pen, alu, [-0.052, -0.286].map((z) => beam.map(([x, y]) => [1.9 + x, high - 0.056 + y, z])), { closed: false, out: UP });
  rise(pen, alu, over(1.9, high - 0.059, -0.044), [0.008, 0.017], [[0, 0, -0.24, 0.003], [0, 0, 0, 0.003], [0.001, 0.001, 0.001, 0.002]], { n: 1 });
  rise(pen, alu, over(1.9, high - 0.057, -0.297), [0.011, 0.016], [[0, 0, -0.24, 0.003], [0, 0, 0, 0.003], [0.001, 0.001, 0.001, 0.002]], { n: 1 });
  hose(pen, SHEET, 0.0085, [[1.876, high - 0.04, -0.318], [1.888, high - 0.042, -0.3185], [1.901, high - 0.0495, -0.319], [1.911, high - 0.063, -0.32], [1.9165, high - 0.082, -0.32], [1.917, high - 0.12, -0.32], [1.917, 0.45, -0.32]], { n: 9 });
  pen.box(BLACK, 1.876, 1.88, 0.45, high - 0.03, -0.036, -0.028, 'xXYzZ');
  out.dim = old;
}

// The rod that holds the bonnet. It stands upright in its bracket, and further up it is bent back to the bonnet. Down it lies along the bar, with its bend to the back and a little up.
const KNEE = [1.861, 1.29]; // where its bend is when it stands
export function prop(rod, X, high) { rod([X[1] + 0.0165, high - 0.012, ROD], null, { tip: 1.82, bent: bentRod }); }
function bentRod(pen, foot, length, turn) {
  const [a, b] = [KNEE[0] - foot[0], KNEE[1] - foot[1]], [c, s] = [Math.cos(turn), Math.sin(turn)], knee = [a * c + b * s, b * c - a * s, 0], tip = [length, 0, 0], [from, to] = [mix3([0, 0, 0], knee, 0.78), mix3(knee, tip, 0.22)];
  const round = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return mix3(mix3(from, knee, t), mix3(knee, to, t), t); });
  bar(pen, cast(0x7d6334), [[0, 0, 0], ...round, tip].map((p) => add(foot, p)), 0.0043, { ends: true });
  return { lie: Math.PI / 2, roll: -2 };
}

// What stays in the car when all that is taken out. ring: the inner edge of the opening, from the middle at the back round to the middle in front. clear(x, y, z): how far forward the wall may stand there.
export function walls({ out, body, ring, floor, clear }) {
  bulkhead({ out, body, ring });
  sides({ out, body, ring, floor, clear });
}
