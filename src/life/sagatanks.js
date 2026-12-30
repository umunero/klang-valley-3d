// What stands around the engine of the first Proton Saga: radiator and fan, the battery, the tank for the windscreen, the brake, and the oil for the steering.
// Only sagaengine.js loads this. The places come from a photo of a restored car from above, see docs/handover/saga.md.

import { add, dot, mix, sub, unit } from './carshapes.js';
import { AHEAD, LEFT, RIGHT, TURN, UP, block, dots, flat, loft, panel, pebble, plane, rect, turned } from './shaping.js';
import { ALU, AMBER, BLACK, BRIGHT, DARK, FINS, GLASS, GLOSS, GOLD, HOSE, NIGHT, PALE, RED, RUBBER, STEEL, WHITE, YELLOW, brick, cast, clamp, nut, over, pipe, ribbed, rise, screw, soot, lacquer, hose } from './sagametal.js';

// The radiator stands on the right half, its tank of black plastic has a toothed rim of bright metal
export const RAD = { x: 1.8, z0: -0.014, z1: 0.485, top: 0.642 };
export function radiator(pen) {
  const { x, z0, z1, top } = RAD, mid = (z0 + z1) / 2, half = (z1 - z0) / 2, shine = soot(0x25282c);
  for (const s of [-1, 1]) pen.look(FINS, [[x + s * 0.0145, 0.345, z0 + 0.012], [x + s * 0.0145, 0.345, z1 - 0.012], [x + s * 0.0145, top - 0.028, z1 - 0.012], [x + s * 0.0145, top - 0.028, z0 + 0.012]], [s, 0, 0]);
  for (const z of [z0, z1]) block(pen, DARK, [x - 0.018, x + 0.018], [0.34, top - 0.02], [z - 0.0135, z + 0.0135], 0.003, { top: 0.001 });
  for (const [y, up, s] of [[top - 0.034, UP, 1], [0.345, [0, -1, 0], -1]]) {
    const on = plane([x, y, mid], s > 0 ? RIGHT : LEFT, AHEAD);
    rise(pen, shine, on, [half - 0.004, 0.0175], [[0, 0, 0.004, 0.006], [0, 0, 0.0165, 0.006], [0.001, 0.0015, 0.0205, 0.006], [0.004, 0.0055, 0.0245, 0.005], [0.006, 0.0075, 0.025, 0.004]], { n: 3 });
    rise(pen, BRIGHT, on, [half, 0.0245], [[0, 0, 0, 0.004], [0, 0, 0.0055, 0.004], [0.004, 0.0055, 0.006, 0.003]], { n: 1, lid: null });
    // The teeth
    if (s > 0) for (let i = 0; i < 40; i++) for (const v of [-1, 1]) { const u = mix(-half + 0.008, half - 0.008, i / 39), q = [[u - 0.0036, v * 0.0248, 0.0054], [u + 0.0036, v * 0.0248, 0.0054], [u + 0.0036, v * 0.0183, 0.0104], [u - 0.0036, v * 0.0183, 0.0104]].map((p) => on(...p)); pen.look(BRIGHT, q, [v * 0.4, 0.9, 0]); }
  }
  // On the tank: a long raised field on the right, a short one on the left, at both ends a frame with a screw in it
  const lid = over(x, top - 0.0092, 0);
  pebble(pen, shine, lid, [[0.455, -0.0055], [0.441, -0.0115], [0.292, -0.0125], [0.286, -0.0105], [0.2, -0.0095], [0.2, 0.0095], [0.286, 0.0105], [0.292, 0.0125], [0.441, 0.0115], [0.455, 0.0055]], [[0, 0], [0.0007, 0.0028], [0.002, 0.0044], [0.0045, 0.005]]);
  pebble(pen, shine, lid, panel(0.0385, 0.0885, -0.0115, 0.0115, 0.0035, { n: 2 }), [[0, 0], [0.0007, 0.0034], [0.0022, 0.0048]]);
  pebble(pen, soot(0x343b45), lid, [[0.031, -0.009], [0.036, 0], [0.031, 0.009], [0.018, 0.011], [0.011, 0], [0.018, -0.011]], [[0, 0], [0.0008, 0.0022]]);
  for (const [z, s] of [[0.4785, 1], [-0.0055, -1]]) {
    for (const v of [-0.0125, 0.0125]) brick(pen, soot(0x3c4046), lid, z - s * 0.008, v, 0.0165, 0.0021, 0.007, { r: 0.001 });
    brick(pen, soot(0x3c4046), lid, z + s * 0.0075, 0, 0.0021, 0.0135, 0.007, { r: 0.001 });
    turned(pen, GOLD, lid(z - s * 0.001, 0, 0.004), [0, 0, s], [[0, 0.0032], [0.019, 0.0032, 1]], 8);
    nut(pen, lid(z + s * 0.01, 0, 0.004), [0, 0, s], 0.0058, 0);
    brick(pen, WHITE, lid, z - s * 0.0035, 0, 0.0026, 0.0052, 0.0095, { r: 0.0008 });
  }
  // Two clips of plastic hold the frame of the fan at its rim, a bright square head in each
  for (const z of [0.374, 0.081]) {
    brick(pen, soot(0x3a3d41), over(1.7655, 0.6385, z), 0, 0, 0.0125, 0.0205, 0.0165, { r: 0.003 });
    brick(pen, NIGHT, over(1.7575, 0.6548, z), 0, 0, 0.0092, 0.0088, 0.0006, { r: 0.001 });
    brick(pen, BRIGHT, over(1.7525, 0.6548, z), 0, 0, 0.0062, 0.0036, 0.0026, { r: 0.0008 });
  }
  // The cap: yellow, with two bright ears; beside it the nipple for the thin hose
  const cap = [1.8065, top - 0.006, 0.1315];
  turned(pen, BLACK, cap, UP, [[-0.006, 0.0235], [0.0052, 0.022]], 22, 0);
  const ears = Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * TURN, r = 0.0238 + 0.0145 * Math.max(0, Math.cos(t * 2)) ** 4 * (Math.abs(Math.cos(t)) > 0.7 ? 1 : 0); return [Math.cos(t) * r, Math.sin(t) * r]; });
  pebble(pen, BRIGHT, over(cap[0], cap[1] + 0.0052, cap[2]), ears, [[0, 0], [0, 0.0048], [0.001, 0.0066], [0.003, 0.0074]], { back: true });
  turned(pen, YELLOW, add(cap, [0, 0.0124, 0]), UP, [[0, 0.0192], [0.0012, 0.0186], [0.0015, 0.017]], 28);
  turned(pen, WHITE, add(cap, [0, 0.0139, 0]), UP, [[0, 0.0046], [0.0002, 0.0043]], 14);
  hose(pen, BLACK, 0.0052, [[1.8, top - 0.004, 0.156], [1.799, top + 0.0005, 0.168], [1.7985, top + 0.0025, 0.182]], { n: 8, between: 2, caps: true });
  // The lower and the upper neck for the thick hoses
  turned(pen, soot(0x25282c), [1.7945, top - 0.018, 0.275], [-0.62, 0.78, 0], [[0, 0.024], [0.0085, 0.0225], [0.0095, 0.0198], [0.04, 0.0192]], 20, 0);
  for (const s of [-1, 1]) brick(pen, soot(0x25282c), over(1.7805, top - 0.0135, 0.275 + s * 0.0225), 0, 0, 0.0016, 0.012, 0.018, { r: 0.0008 });
}

// Behind it the fan in its frame
export function fan(pen) {
  const c = [1.745, 0.478, 0.236], R = 0.148, back = plane(c, RIGHT, UP), grey = soot(0x303338); // seen from the engine: out is to the back
  const hood = (r, x, square) => Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * TURN, p = (v) => Math.sign(v) * Math.abs(v) ** (2 / square); return [c[0] + x, c[1] + p(Math.sin(t)) * r * 0.985, c[2] + p(Math.cos(t)) * r * 1.12]; });
  loft(pen, BLACK, [hood(R + 0.008, 0.034, 6), hood(R + 0.008, 0.02, 5), hood(R + 0.002, 0.008, 2.6), hood(R + 0.001, -0.022, 2.05), hood(R - 0.003, -0.025, 2.05), hood(R - 0.005, -0.022, 2.05), hood(R - 0.005, 0.012, 2.05)], { of: null });
  // Its upper side, a wide flat shelf between the radiator and the fan, and the rod that runs around it
  rise(pen, grey, over(1.7485, 0.602, 0.2255), [0.148, 0.027], [[0, 0, -0.02, 0.007], [0, 0, 0.0145, 0.007], [0.0008, 0.0008, 0.0164, 0.0065], [0.0025, 0.0025, 0.0174, 0.006]], { n: 3 });
  for (const [u, v] of [[0.1185, -0.0085], [-0.112, 0.0035]]) pebble(pen, grey, over(1.7485, 0.6192, 0.2255), dots(u, v, 0.003, 9).map(([a, b]) => [a, (b - v) * 1.6 + v]), [[0, 0], [0.0004, 0.0008], [0.001, 0.0002]]);
  hose(pen, BLACK, 0.0062, [[1.766, 0.366], [1.744, 0.366], [1.722, 0.3645], [1.7105, 0.3575], [1.706, 0.344], [1.7055, 0.32], [1.7055, 0.22], [1.7065, 0.12], [1.7085, 0.0885], [1.7145, 0.0765], [1.728, 0.0705], [1.75, 0.0695], [1.768, 0.0695]].map(([x, z]) => [x, 0.6325, z]), { n: 9, between: 2, caps: true });
  hose(pen, BLACK, 0.0052, [[1.7045, 0.6285, 0.318], [1.703, 0.627, 0.23], [1.7045, 0.6285, 0.13]], { n: 7, between: 2, caps: true });
  // The motor behind, with its cap and screws, arms and five blades
  turned(pen, DARK, add(c, [0.02, 0, 0]), [-1, 0, 0], [[0, 0.03], [0.006, 0.036], [0.05, 0.036], [0.062, 0.03], [0.066, 0.012]], 22, true);
  const cap = over(1.6945, 0.576, 0.226);
  turned(pen, soot(0x24262a), cap(0, 0), UP, [[-0.05, 0.036], [0.002, 0.0365], [0.006, 0.0355], [0.0075, 0.0325], [0.0062, 0.0295], [0.0062, 0.013], [0.009, 0.0118], [0.0098, 0.009]], 24);
  for (const t of [0.4, 2.5, 4.6]) screw(pen, cap(Math.cos(t) * 0.0225, Math.sin(t) * 0.0225, 0.006), UP, 0.003);
  for (let i = 0; i < 3; i++) { const t = i * 2.094 + 0.52; pen.tube(BLACK, back(Math.cos(t) * 0.03, Math.sin(t) * 0.03, 0.03), back(Math.cos(t) * (R - 0.004), Math.sin(t) * (R - 0.004), 0.014), 0.0055, 0.0055, 6, false); }
  turned(pen, BLACK, add(c, [0.012, 0, 0]), AHEAD, [[0, 0.04], [0.016, 0.042], [0.02, 0.036, 1]], 22, true);
  for (let i = 0; i < 5; i++) {
    const t0 = (i / 5) * TURN, blade = [0.04, 0.075, 0.11, R - 0.009].map((r, k) => Array.from({ length: 5 }, (_, q) => { const a = t0 + (q / 4 - 0.5) * (0.95 - 0.06 * k) + 0.09 * k, twist = (q / 4 - 0.5) * (0.03 - 0.004 * k); return [c[0] + 0.02 + twist, c[1] + Math.sin(a) * r, c[2] + Math.cos(a) * r]; }));
    for (const s of [-1, 1]) loft(pen, soot(0x2b2d2f), blade.map((ring) => ring.map((p) => add(p, AHEAD, s * 0.0012))), { closed: false, out: [s, 0, 0] });
  }
  // A yellow bracket between the fan and the engine, with a round rubber in it
  pebble(pen, GOLD, over(1.6765, 0.562, 0.166), [[-0.03, 0.004], [-0.018, -0.011], [0.004, -0.017], [0.022, -0.012], [0.026, 0.004], [0.012, 0.017], [-0.012, 0.02]], [[0, -0.004], [0, 0.0015], [0.001, 0.003]], { back: true });
  turned(pen, DARK, [1.68, 0.564, 0.1625], UP, [[0, 0.0085], [0.005, 0.0085, 1], [0.005, 0.0062, 1], [0.0025, 0.0055]], 14);
  hose(pen, GOLD, 0.0042, [[1.668, 0.564, 0.178], [1.655, 0.577, 0.181], [1.645, 0.573, 0.174], [1.64, 0.556, 0.17]], { n: 6, between: 3, caps: true });
}

// The battery stands askew on the right: black, with six plugs, a red clamp over it and clear dark covers over its poles
export function battery(pen) {
  const a = 0.53, along = [Math.cos(a), 0, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)], foot = [1.4865, 0.536, 0.4715], half = [0.0645, 0.118], top = 0.169; // side: outwards
  const at = (u, v, h = 0) => [foot[0] + side[0] * u + along[0] * v, foot[1] + h, foot[2] + side[2] * u + along[2] * v], on = Object.assign(at, { out: UP }), box = (mat, size, rows, opts) => rise(pen, mat, at, size, rows, opts), grey = lacquer(0x3a3d41), pack = lacquer(0x1f2124);
  // Its foot stands on a narrow shelf, for the wheel is below
  rise(pen, BLACK, Object.assign((u, v, h) => at(u - 0.036, v + 0.05, h), { out: UP }), [0.04, 0.08], [[0, 0, 0.028, 0.006], [0, 0, 0.047, 0.006], [0.0015, 0.0015, 0.0485, 0.005]], { n: 1 });
  box(pack, half, [[0.002, 0.002, 0.044, 0.007], [0, 0, 0.047, 0.008], [0, 0, 0.135, 0.008], [-0.0014, -0.0014, 0.1365, 0.008], [-0.0014, -0.0014, 0.145, 0.008], [0, 0, 0.1462, 0.008], [0, 0, 0.149, 0.008], [-0.0014, -0.0014, 0.1505, 0.008], [-0.0014, -0.0014, 0.163, 0.008], [0.0005, 0.0005, 0.1675, 0.007], [0.004, 0.004, 0.169, 0.005]], { n: 3 });
  // Its lid: two raised fields, a row of round plugs with a slot, stickers without words
  pebble(pen, grey, on, panel(-0.0565, -0.006, -0.108, 0.108, 0.006, { n: 2 }), [[0, top - 0.001], [0.0008, top + 0.0016], [0.002, top + 0.0022]]);
  pebble(pen, grey, on, panel(0.003, 0.057, -0.072, 0.072, 0.006, { n: 2 }), [[0, top - 0.001], [0.0008, top + 0.0012], [0.002, top + 0.0018]]);
  for (let i = 0; i < 6; i++) {
    const p = at(-0.0295, -0.0935 + i * 0.0374, top + 0.002), t = 0.5 + (i * 7) % 5 * 0.25, w = plane(add(p, UP, 0.0013), [Math.cos(t), 0, Math.sin(t)], [Math.sin(t), 0, -Math.cos(t)]), slot = w.out[1] > 0 ? w : plane(add(p, UP, 0.0013), [Math.cos(t), 0, Math.sin(t)], [-Math.sin(t), 0, Math.cos(t)]);
    turned(pen, grey, p, UP, [[-0.0005, 0.0132], [0.0002, 0.0114], [0.0018, 0.0106], [0.0013, 0.0088]], 16);
    flat(pen, NIGHT, slot, 0.0002, rect(-0.0074, 0.0074, -0.0013, 0.0013));
  }
  for (const [mat, u, v, w, h] of [[WHITE, -0.031, -0.0775, 0.0135, 0.0165], [soot(0xb9bbb6), 0.031, 0.0335, 0.0155, 0.0205]]) flat(pen, mat, on, top + 0.0026, rect(u - w, u + w, v - h, v + h));
  flat(pen, soot(0xe6e8e2), on, top + 0.0026, dots(0.0115, 0.1, 0.0128, 20));
  flat(pen, soot(0x9da09c), on, top + 0.0029, dots(0.0115, 0.1, 0.0108, 20));
  flat(pen, soot(0xe6e8e2), on, top + 0.0032, dots(0.0115, 0.1, 0.0098, 20));
  // The handles, folded down: two red loops
  for (const s of [-1, 1]) hose(pen, RED, 0.0034, [[0.0065, 0.024], [0.0065, 0.0485], [0.0095, 0.0575], [0.0185, 0.0605], [0.0515, 0.0605], [0.0605, 0.0575], [0.0635, 0.0485], [0.0635, 0.022]].map(([u, v]) => at(u, v * s, top + 0.0052)), { n: 7, caps: true });
  // Its sticker, without words: red with a yellow stripe. It looks to the engine
  const front = plane(at(-half[0] - 0.0012, 0.007, 0.0855), along, UP), face = dot(front.out, side) < 0 ? front : plane(at(-half[0] - 0.0012, 0.007, 0.0855), along.map((v) => -v), UP), f = dot(face.out, side) < 0 && dot(sub(face(1, 0), face(0, 0)), along) > 0 ? 1 : -1;
  flat(pen, RED, face, 0, rect(-0.075, 0.075, -0.032, 0.034));
  flat(pen, YELLOW, face, 0.0005, rect(-0.075, 0.075, -0.032, -0.0085));
  flat(pen, soot(0x17181a), face, 0.0008, rect(Math.min(0.052 * f, 0.07 * f), Math.max(0.052 * f, 0.07 * f), -0.028, -0.0125));
  flat(pen, YELLOW, face, 0.001, rect(Math.min(0.0535 * f, 0.0685 * f), Math.max(0.0535 * f, 0.0685 * f), -0.0267, -0.0138));
  flat(pen, YELLOW, face, 0.0005, dots(-0.006, 0.0125, 0.0125, 20).map(([x, y]) => [x * 3.2 + 0.0132, y]));
  flat(pen, RED, face, 0.0008, dots(-0.006, 0.0125, 0.0108, 20).map(([x, y]) => [x * 3.2 + 0.0132, y]));
  for (const x of [-0.045, -0.016, 0.013]) flat(pen, soot(0x17181a), face, 0.0008, rect(x - 0.009, x + 0.009, -0.0225, -0.0185)); // where the words are on the real one
  // The poles with their covers, and what goes out of them
  for (const [u, v, turn] of [[0.0345, -0.1135, 0.06], [0.0435, 0.1165, -0.45]]) {
    const p = at(u, v, top), [c, s] = [Math.cos(turn), Math.sin(turn)], cap = (x, y, h) => add(p, [(y * along[0] + x * side[0]) * c - (y * along[2] + x * side[2]) * s, h, (y * along[2] + x * side[2]) * c + (y * along[0] + x * side[0]) * s]), eye = Object.assign(cap, { out: UP });
    turned(pen, BRIGHT, p, UP, [[0, 0.0095], [0.016, 0.0085, 1]], 12);
    rise(pen, GLASS, cap, [0.0335, 0.0325], [[0.002, 0.002, -0.006, 0.012], [0, 0, -0.004, 0.0135], [0, 0, 0.017, 0.0135], [0.0014, 0.0014, 0.0225, 0.0135], [0.0045, 0.0045, 0.0275, 0.0125], [0.0085, 0.0085, 0.0295, 0.011]], { n: 5 });
    pebble(pen, soot(0x5b6066), eye, panel(-0.0235, 0.0235, -0.0225, 0.0225, 0.007, { n: 4 }), [[0, 0.0292], [0.0007, 0.0305], [0.002, 0.0302], [0.0028, 0.0294]], { lid: false });
    flat(pen, soot(0x3f444a), eye, 0.0297, panel(-0.0205, 0.0205, -0.0195, 0.0195, 0.005, { n: 3 }));
    flat(pen, soot(v < 0 ? 0xb39a55 : 0x17191b), eye, 0.03, v < 0 ? rect(-0.004, 0.0155, -0.0165, -0.0035) : rect(-0.0165, 0.0135, -0.0008, 0.0008));
    if (v < 0) { flat(pen, soot(0x1b1d20), eye, 0.03, rect(-0.0165, -0.0115, -0.0155, 0.0155)); flat(pen, soot(0x858a86), eye, 0.03, rect(-0.004, 0.0145, 0.002, 0.0145)); }
  }
  // The clamp across its middle: a red bow, narrow in the middle, held by two long yellow bolts
  const hold = [-1, -0.82, -0.6, -0.42, -0.25, 0, 0.25, 0.42, 0.6, 0.82, 1].map((q) => [q * 0.0745, 0.0085 + 0.0165 * Math.min(1, Math.abs(q) * 1.18) ** 2.6]), y = top + 0.0085;
  loft(pen, RED, [...hold.map(([u, w]) => [[-w, y], [-w, y + 0.0045], [-w * 0.72, y + 0.0092], [w * 0.72, y + 0.0092], [w, y + 0.0045], [w, y]].map(([v, h]) => at(u, v, h)))]);
  for (const q of [-1, 1]) {
    const tip = (d, w, h) => [[-w, 0], [-w, 0.0045 * h], [-w * 0.72, 0.0092 * h], [w * 0.72, 0.0092 * h], [w, 0.0045 * h], [w, 0]].map(([v, k]) => at(q * d, v, y + k - (1 - h) * 0.006));
    loft(pen, RED, [tip(0.0745, 0.025, 1), tip(0.0825, 0.0225, 0.95), tip(0.092, 0.0155, 0.8), tip(0.1, 0.0075, 0.7), tip(0.1008, 0, 0.7)]);
    turned(pen, GOLD, at(q * 0.0915, 0, q > 0 ? 0.1 : -0.02), UP, [[0, 0.0032], [top + (q > 0 ? -0.06 : 0.06), 0.0032], [top + (q > 0 ? -0.058 : 0.062), 0.002, 1]], 7);
    nut(pen, at(q * 0.0915, 0, y + 0.0072), UP, 0.0064, 0);
  }
  // Behind it a flat holder of black plastic, and its cable to the starter: ribbed, with a bend
  const shelf = over(1.329, 0.7, 0.514);
  pebble(pen, soot(0x26282b), shelf, [[-0.026, -0.05], [-0.018, -0.056], [0.047, 0.034], [0.043, 0.045], [0.011, 0.047]], [[0, 0], [0, 0.0085], [0.0012, 0.01]], { back: true });
  pebble(pen, soot(0x303236), shelf, [[-0.0205, -0.0465], [-0.0145, -0.0505], [0.0405, 0.0305], [0.0392, 0.0335], [0.036, 0.0335]], [[0, 0.009], [0, 0.0145], [0.0008, 0.0155]]);
  ribbed(pen, 0.0098, [at(0.0465, 0.139, top + 0.006), [1.6325, 0.7135, 0.5735], [1.671, 0.719, 0.5585], [1.703, 0.716, 0.533], [1.7265, 0.704, 0.4965], [1.7455, 0.689, 0.4545], [1.7535, 0.676, 0.41], [1.746, 0.66, 0.38], [1.727, 0.64, 0.373], [1.71, 0.61, 0.38]], { n: 8, pitch: 0.0072 });
  ribbed(pen, 0.0078, [at(0.03, -0.142, top + 0.004), [1.335, 0.695, 0.399], [1.34, 0.67, 0.372], [1.372, 0.64, 0.351], [1.43, 0.6, 0.338], [1.5, 0.565, 0.33]], { n: 6, pitch: 0.0095 });
}

// The tank for the water of the windscreen: milky plastic that fills the corner in front of the right wheel
export function waterTank(pen) {
  const milky = soot(0xffffff), deep = soot(0xc4ded9), on = over(0, 0, 0), wash = (mat, form, y, high, r) => {
    const k = Math.min(1, Math.min(r, ...form.map(([a, b], i) => 0.42 * Math.hypot(a - form.at(i - 1)[0], b - form.at(i - 1)[1]))) / 0.0142); // small corners, small roundings
    pebble(pen, mat, on, arcsOf(form, r), [[0.004 * k, y], [0, y + 0.004], [0, high - 0.013 * k], [0.0018 * k, high - 0.0062 * k], [0.0065 * k, high - 0.0016 * k], [0.0125 * k, high]], { back: true });
  };
  // From below to above: the deep body, the block in front, the high one behind with the neck, and the strip along its rear end
  wash(deep, [[0.597, 1.612], [0.597, 1.733], [0.553, 1.737], [0.545, 1.708], [0.512, 1.703], [0.512, 1.664], [0.543, 1.64], [0.566, 1.616]], 0.4, 0.612, 0.012);
  wash(milky, [[0.5965, 1.625], [0.5965, 1.706], [0.531, 1.706], [0.517, 1.688], [0.5185, 1.666], [0.549, 1.64], [0.569, 1.625]], 0.56, 0.7185, 0.014);
  wash(milky, [[0.648, 1.452], [0.6485, 1.55], [0.639, 1.594], [0.613, 1.597], [0.5985, 1.55], [0.573, 1.504], [0.548, 1.476], [0.548, 1.446], [0.6, 1.443]], 0.62, 0.7365, 0.016);
  wash(milky, [[0.65, 1.411], [0.65, 1.447], [0.57, 1.447], [0.497, 1.437], [0.494, 1.408], [0.54, 1.403], [0.62, 1.406]], 0.655, 0.721, 0.007);
  rise(pen, milky, over(1.609, 0.6, 0.5805), [0.0165, 0.032], [[0, 0, 0, 0.008], [0, 0, 0.09, 0.008], [0.002, 0.002, 0.099, 0.007], [0.006, 0.006, 0.102, 0.006]], { n: 2 });
  turned(pen, milky, [1.478, 0.733, 0.6005], UP, [[0, 0.0315], [0.0035, 0.031], [0.0075, 0.0285], [0.0095, 0.0245], [0.012, 0.0228], [0.0185, 0.0222], [0.0205, 0.0205], [0.021, 0.016]], 28);
  // Its hose of yellowed clear plastic leaves the neck to the back, over the battery
  turned(pen, milky, [1.473, 0.748, 0.592], [-0.62, 0.12, -0.45], [[0, 0.0135], [0.016, 0.0125]], 16, 0);
  hose(pen, AMBER, 0.0105, [[1.466, 0.75, 0.5865], [1.4515, 0.7525, 0.5755], [1.4365, 0.7545, 0.556], [1.427, 0.7535, 0.53], [1.4215, 0.749, 0.501], [1.413, 0.738, 0.478], [1.398, 0.718, 0.462]], { n: 14, between: 4 });
  // Ears with which it is screwed on
  brick(pen, milky, over(1.679, 0.586, 0.4975), 0, 0, 0.022, 0.0135, 0.0045, { r: 0.004 });
  nut(pen, [1.679, 0.5905, 0.492], UP, 0.0062, 0);
  nut(pen, [1.4225, 0.7205, 0.6375], UP, 0.0066, 0.008);
  pebble(pen, milky, plane([1.403, 0.695, 0.516], RIGHT, UP), [[-0.011, 0], [0.011, 0], [0.013, 0.032], [0.0045, 0.03], [0.0035, 0.018], [-0.0035, 0.018], [-0.0045, 0.03], [-0.013, 0.032]], [[0, 0], [0, 0.003]], { back: true });
  // The pump for it, below in front
  turned(pen, soot(0x2a2c2f), [1.735, 0.53, 0.567], AHEAD, [[-0.012, 0.0175], [0.002, 0.0185], [0.012, 0.0175], [0.0145, 0.0135, 1], [0.03, 0.0125], [0.032, 0.01]], 16);
}
const arcsOf = (form, r) => { const n = form.length; return form.flatMap(([u, v], i) => { const [p, q] = [form[(i + n - 1) % n], form[(i + 1) % n]].map(([a, b]) => { const l = Math.hypot(a - u, b - v), k = Math.min(r, l * 0.42) / l; return [u + (a - u) * k, v + (b - v) * k]; }); return [0, 0.5, 1].map((t) => [mix(mix(p[0], u, t), mix(u, q[0], t), t), mix(mix(p[1], v, t), mix(v, q[1], t), t)]); }); }; // an outline with soft corners

// The brake: the round servo at the bulkhead, in front of it the cylinder with its bottle under a white cap
export function brake(pen) {
  const s = [1.112, 0.668, 0.284], way = unit([1, 0.03, 0.03]);
  turned(pen, GLOSS, add(s, [-0.033, 0, 0]), way, [[0, 0.034], [0.039, 0.036, 1], [0.041, 0.07], [0.051, 0.089], [0.067, 0.0945], [0.079, 0.0945], [0.0795, 0.0985], [0.088, 0.0985, 1], [0.089, 0.093], [0.101, 0.0865], [0.113, 0.07], [0.118, 0.046], [0.1185, 0.034, 1], [0.131, 0.032], [0.132, 0.02]], 30, true);
  for (let i = 0; i < 4; i++) { const t = i * 1.571 + 0.785; nut(pen, add(s, [0.0815, Math.sin(t) * 0.058, Math.cos(t) * 0.058]), way, 0.005, 0); }
  const m = add(s, way, 0.098);
  turned(pen, ALU, m, way, [[0, 0.03], [0.009, 0.03, 1], [0.009, 0.0205], [0.18, 0.0205], [0.188, 0.016], [0.194, 0.0155], [0.197, 0.009]], 18);
  for (const d of [0.128, 0.166]) turned(pen, ALU, add(m, [d, 0.012, 0]), UP, [[0, 0.0145], [0.014, 0.0135]], 14, 0);
  // The bottle: brownish clear plastic with rings, then the white cap with a grip all around it
  const cup = [1.362, 0.7, 0.291], teeth = (r, h, deep = 0) => Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * TURN, d = r - (i % 2 ? deep : 0); return add(cup, [Math.cos(t) * d, h, Math.sin(t) * d]); });
  turned(pen, soot(0x9b8478), cup, UP, [[-0.006, 0.02], [0.002, 0.0295], [0.012, 0.0325], [0.03, 0.0335], [0.0305, 0.0352], [0.0335, 0.0352], [0.034, 0.0338], [0.06, 0.034]], 28, -1);
  loft(pen, WHITE, [teeth(0.0335, 0.0575), teeth(0.0368, 0.0585, 0.0008), teeth(0.0375, 0.0605, 0.0009), teeth(0.0375, 0.0745, 0.0009), teeth(0.0368, 0.0762, 0.0005), teeth(0.0326, 0.0775), teeth(0.0324, 0.0955), teeth(0.0314, 0.0985), teeth(0.0285, 0.0999), teeth(0, 0.1003)]);
  // Thin pipes with loops, so that they can give way, each on a bright nut
  for (const [d, z] of [[0.06, 0], [0.112, 0.006]]) {
    const p = add(m, [d, 0.003, -0.018]);
    turned(pen, STEEL, p, LEFT, [[0, 0.0068], [0.008, 0.0068, 1], [0.0085, 0.0048], [0.014, 0.0045, 1]], 6);
    hose(pen, PALE, 0.0026, [add(p, [0, 0, -0.013]), add(p, [0.002, 0.002, -0.03]), add(p, [0.014, 0.006, -0.043]), add(p, [0.027, 0.009, -0.034]), add(p, [0.025, 0.011, -0.018]), add(p, [0.01, 0.0095, -0.02]), add(p, [-0.004, -0.004, -0.043 - z]), add(p, [-0.02, -0.03, -0.055 - z]), [1.14, 0.59, 0.176 - z], [1.1, 0.56, 0.17 - z]], { n: 5, between: 4 });
  }
}

// The tank for the oil of the steering at the left front corner, and the thick hose of its pump
export function steering(pen) {
  const t = [1.674, 0.572, -0.5385];
  turned(pen, GLOSS, t, UP, [[-0.03, 0.032], [-0.024, 0.04], [0, 0.0422], [0.074, 0.0422], [0.0765, 0.0438], [0.0815, 0.0438], [0.0845, 0.0412], [0.0905, 0.0355], [0.0935, 0.025]], 34, true);
  turned(pen, RUBBER, add(t, [0, 0.03, 0]), UP, [[-0.01, 0.0424], [-0.01, 0.0442, 1], [0.012, 0.0442, 1], [0.012, 0.0424]], 30, 0);
  const cap = add(t, [0.002, 0.0935, -0.007]);
  turned(pen, GLOSS, cap, UP, [[-0.002, 0.0205], [0.004, 0.0205, 1]], 22);
  const lid = (r, h) => Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * TURN, d = r * (1 + 0.14 * Math.max(0, Math.cos(a - 0.6)) ** 14 + 0.14 * Math.max(0, -Math.cos(a - 0.6)) ** 14); return add(cap, [Math.cos(a) * d, h, Math.sin(a) * d]); });
  loft(pen, cast(0xb3a06c), [lid(0.0215, 0.0035), lid(0.0228, 0.005), lid(0.0226, 0.0095), lid(0.0208, 0.0118), lid(0.012, 0.0126), lid(0, 0.0128)]);
  const long = [[1.4925, 0.65, -0.3985], [1.476, 0.684, -0.3955], [1.4765, 0.7115, -0.4005], [1.497, 0.7285, -0.4145], [1.534, 0.727, -0.432], [1.585, 0.712, -0.4475], [1.6365, 0.687, -0.4535], [1.679, 0.655, -0.4505], [1.702, 0.612, -0.442], [1.711, 0.56, -0.43], [1.712, 0.51, -0.41]];
  hose(pen, HOSE, 0.0158, long, { n: 16 });
  clamp(pen, [[1.4815, 0.672, -0.3965], unit(sub(long[1], long[0]))], 0.0158, [-0.5, 0.2, -0.8]);
  turned(pen, BRIGHT, long[0], unit(sub(long[0], long[1])), [[-0.01, 0.013], [0.012, 0.013, 1], [0.012, 0.0155, 1], [0.02, 0.0155], [0.022, 0.011]], 16);
  hose(pen, HOSE, 0.0085, [[1.655, 0.575, -0.507], [1.642, 0.572, -0.482], [1.65, 0.56, -0.455], [1.68, 0.535, -0.42], [1.69, 0.5, -0.395]], { n: 10, between: 4 });
}
