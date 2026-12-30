// What the engine room of the first Proton Saga is made of, and the small things that are everywhere in it: nuts and screws, clamps and clips, ribbed sleeves, ties and plugs. For sagabay.js, sagaengine.js and sagaleads.js.

import { K, add, clamp01, cross, dot, mix3, soft, sub, unit } from './carshapes.js';
import { LACQUER, RAW } from './cabinpaint.js';
import { AHEAD, RIGHT, TURN, UP, bar, bolt, flat, hose, loft, panel, pebble, plane, rect, spline, turned } from './shaping.js';

export const cast = (hex) => ({ hex, kind: K.cast }), soot = (hex) => ({ hex, kind: K.vinyl }), raw = (hex) => ({ hex, kind: RAW }), lacquer = (hex) => ({ hex, kind: LACQUER, shady: true });
export const SHEET = { ...lacquer(0xffffff), tint: 1 }; // the bay is painted like the car
export const GLOSS = lacquer(0x15171a), GLASS = lacquer(0x2b3036), BLUE = lacquer(0x1b86c4); // black paint, dark clear plastic, the cap of the distributor
export const IRON = raw(0x74777a), ALU = raw(0xc6c9ca), ROUGH = raw(0xa19f9e), BRIGHT = cast(0xe4e6e7), STEEL = cast(0xb4b7ba), DARK = cast(0x2e3033);
export const PLATED = cast(0xc8a865), GOLD = cast(0xdcb765), COPPER = cast(0xc27a55); // yellow zinc in the shade and in the light
export const BLACK = soot(0x2a2c2f), RUBBER = soot(0x1f2123), HOSE = soot(0x2f3134), GREY = soot(0x5c5f62), BROWN = soot(0x6b625c), WHITE = soot(0xeef1ee), AMBER = soot(0xb59b4d), YELLOW = soot(0xe2bd1c), RED = soot(0xc22a24), PALE = soot(0xa9b094), NIGHT = soot(0x050505), PAPER = soot(0xc9b27c);
export const FINS = { hex: 0x7a7e82, kind: K.weave };

// How little light gets to a place: none down between the parts
export const bay = ([, y], [, up]) => clamp01(0.02 + 0.78 * (1 - soft(0.32, 0.7, y)) - 0.35 * Math.min(0, up));

export const over = (x, y, z) => plane([x, y, z], RIGHT, AHEAD); // places on something that is seen from above: to the right of the car, to its front, up

// Something with a flat top and slanting sides. size: half as wide (to the right), half as long (to the front). rows: [how far in at the sides, how far in at the front and the back, how high, how round its corners]
export function rise(pen, mat, on, [u, v], rows, { n = 3, lid = mat } = {}) {
  const ring = ([du, dv, high, r]) => panel(du - u, u - du, dv - v, v - dv, r, { n }).map(([a, b]) => on(a, b, high)), rings = rows.map(ring), top = rows.at(-1)[2];
  if (lid) rings.push(rings[0].map(() => on(0, 0, top)));
  loft(pen, mat, rings, { of: lid && lid !== mat ? (r) => (r === rows.length - 1 ? lid : mat) : null });
}
// A pipe that changes its shape on its way. rows: [x, y, z, half as wide, half as high, how square: 2 round, 8 nearly a box]. side: where its width lies
export function pipe(pen, mat, rows, side, { n = 16, between = 1, ends = 0 } = {}) {
  const line = between > 1 ? spline(rows, between) : rows, last = line.length - 1;
  // The next place on its way that is far enough to say where the way leads: at a collar several rings lie in one place
  const next = (i, step) => { let k = i; while (line[k + step] && Math.hypot(...[0, 1, 2].map((q) => line[k][q] - line[i][q])) < 0.002) k += step; return line[k].slice(0, 3); };
  let s = side;
  const rings = line.map(([x, y, z, w, h, e], i) => {
    const way = unit(sub(next(i, 1), next(i, -1)));
    s = unit(add(s, way, -dot(s, way)));
    const u = cross(way, s), pow = (v) => Math.sign(v) * Math.abs(v) ** (2 / e);
    return Array.from({ length: n }, (_, k) => { const t = ((k + 0.5) / n) * TURN; return add(add([x, y, z], s, pow(Math.cos(t)) * w), u, pow(Math.sin(t)) * h); });
  });
  const [near, far] = [0, last].map((i) => rings[i].map(() => line[i].slice(0, 3)));
  if (ends & 1) rings.unshift(near);
  if (ends & 2) rings.push(far);
  loft(pen, mat, rings);
}
// A small box with round edges on a plane: its middle, half as wide and half as high, how far it stands out
export const brick = (pen, mat, on, u, v, w, h, far, { r = 0.0016, from = 0, lid = mat, back = false } = {}) => pebble(pen, mat, on, panel(u - w, u + w, v - h, v + h, r, { n: 1 }), [[0, from], [0, from + far - 0.001], [0.001, from + far]], { lid, back });

// ---------- screws ----------

// A nut on its washer, with the end of the bolt in it
export function nut(pen, at, way, r = 0.0085, stud = 0.007, mat = GOLD) {
  turned(pen, mat, at, way, [[0, r * 1.55], [0.0018, r * 1.5, 1], [0.0018, r]], 12, 0);
  turned(pen, mat, add(at, unit(way), 0.0018), way, [[0, r], [r * 0.8, r, 1], [r * 0.95, r * 0.8, 1]], 6);
  if (stud) turned(pen, BRIGHT, add(at, unit(way), 0.0016 + r * 0.95), way, [[0, r * 0.55], [stud * 0.8, r * 0.52], [stud, r * 0.35]], 8);
}
// The head of a screw with the washer under it
export function screw(pen, at, way, r = 0.0052, mat = BRIGHT) {
  turned(pen, mat, at, way, [[0, r * 1.75], [0.0011, r * 1.65]], 10);
  bolt(pen, mat, add(at, unit(way), 0.0009), way, r, r * 0.8);
}

// ---------- what holds a hose ----------

// The place in the middle of a hose, and which way that goes there: t from 0 at its first to 1 at its last place
export function along(places, t) { const line = spline(places, 8), i = Math.min(line.length - 2, Math.max(1, Math.round(t * (line.length - 1)))); return [line[i], unit(sub(line[i + 1], line[i - 1]))]; }

// A band of bright steel, tightened with a screw that lies across it. up: on which side that is
export function clamp(pen, [at, way], r, up = UP) {
  turned(pen, BRIGHT, at, way, [[-0.0058, r - 0.0004], [-0.0058, r + 0.0011, 1], [0.0058, r + 0.0011, 1], [0.0058, r - 0.0004]], 18, 0);
  const u = unit(add(up, way, -dot(up, way))), side = cross(way, u), on = add(at, u, r + 0.0028);
  turned(pen, BRIGHT, add(on, side, -0.0085), side, [[0, 0.0026], [0.0005, 0.0034], [0.0125, 0.0034, 1], [0.0125, 0.0046, 1], [0.0165, 0.0046, 1]], 8);
}
// A ring of yellow wire with two ears to press together
export function spring(pen, [at, way], r, up = UP) {
  const u = unit(add(up, way, -dot(up, way))), side = cross(way, u);
  for (const d of [-0.0018, 0.0018]) turned(pen, GOLD, add(at, way, d), way, [[-0.0009, r - 0.0003], [-0.0009, r + 0.0012, 1], [0.0009, r + 0.0012, 1], [0.0009, r - 0.0003]], 14, 0);
  for (const s of [-1, 1]) hose(pen, GOLD, 0.0009, [add(add(at, u, r), side, s * 0.001), add(add(at, u, r + 0.005), side, s * 0.0035), add(add(add(at, u, r + 0.0085), side, s * 0.004), way, s * 0.003)], { n: 4, between: 1, caps: true });
}
// A black tie around a bundle, its end sticks out
export function tie(pen, [at, way], r, up = UP) {
  const u = unit(add(up, way, -dot(up, way))), side = cross(way, u);
  turned(pen, RUBBER, at, way, [[-0.0017, r - 0.0004], [-0.0017, r + 0.0009, 1], [0.0017, r + 0.0009, 1], [0.0017, r - 0.0004]], 10, 0);
  brick(pen, RUBBER, plane(add(at, u, r), side, way), 0, 0, 0.0026, 0.0024, 0.0034);
  hose(pen, RUBBER, 0.0009, [add(at, u, r + 0.002), add(add(at, u, r + 0.003), side, 0.007), add(add(at, u, r + 0.001), side, 0.014)], { n: 4, between: 1, caps: true, wide: 1.6 });
}

// ---------- leads ----------

// A sleeve of plastic with ribs around it, as it protects the leads. Each rib is one ring of pieces: its two edges look away from each other, so the light makes it round.
export function ribbed(pen, r, places, { mat = HOSE, n = 6, pitch = 0.0058 } = {}) {
  const line = spline(places, 6), dirs = line.map((_, i) => unit(sub(line[Math.min(i + 1, line.length - 1)], line[Math.max(i - 1, 0)]))), far = [0], light = pen.light ?? pen.dim;
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(...sub(line[i], line[i - 1])));
  const many = Math.max(2, Math.round(far.at(-1) / pitch)), rings = [];
  for (let i = 0, k = 0, u = null; i <= many; i++) {
    const s = (far.at(-1) * i) / many;
    while (k < line.length - 2 && far[k + 1] < s) k++;
    const t = (s - far[k]) / (far[k + 1] - far[k]), w = unit(mix3(dirs[k], dirs[k + 1], t)), p = mix3(line[k], line[k + 1], t);
    u = unit(u ? add(u, w, -dot(u, w)) : cross(Math.abs(w[1]) > 0.9 ? AHEAD : UP, w));
    const v = cross(w, u);
    rings.push({ w, out: Array.from({ length: n }, (_, q) => { const a = ((q + 0.5) / n) * TURN; return add(u.map((e) => e * Math.cos(a)), v, Math.sin(a)); }), p });
  }
  for (let i = 1; i <= many; i++) for (let q = 0; q < n; q++) {
    const j = (q + 1) % n, [a, b] = [rings[i - 1], rings[i]], at = [[a, q, -1], [a, j, -1], [b, j, 1], [b, q, 1]], pts = at.map(([g, e]) => add(g.p, g.out[e], r)), ns = at.map(([g, e, s]) => unit(add(g.out[e], g.w, s * 1.1)));
    pen.face(mat, pts, ns, light ? pts.map((p, e) => [light(p, at[e][0].out[at[e][1]]), p[1]]) : null);
  }
}
// Some thin leads side by side. from, to: places on their way; colours: one for each
export function wires(pen, places, colours, r = 0.0011, apart = 0.0024) {
  colours.forEach((hex, i) => { const d = (i - (colours.length - 1) / 2) * apart; hose(pen, soot(hex), r, places.map(([x, y, z], k) => [x + d * (k % 2 ? 0.5 : 0.2), y + (i % 2) * r, z + d]), { n: 4, between: 3 }); });
}
// A plug of black plastic on the end of a lead: two boxes, one a little thinner
export function plug(pen, at, way, up, [w, h, l], mat = BLACK) {
  const a = unit(way), u = unit(add(up, a, -dot(up, a))), on = plane(at, cross(u, a), u);
  brick(pen, mat, on, 0, 0, w, h, l * 0.62, { back: true });
  brick(pen, mat, on, 0, 0, w * 0.8, h * 0.8, l * 0.42, { from: l * 0.6 });
  brick(pen, mat, on, 0, h + 0.001, w * 0.35, 0.0012, l * 0.5, { from: l * 0.1 });
}
export { bar, flat, rect };
