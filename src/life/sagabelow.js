// What one sees below the Proton Saga of 1990 on the page that shows one car: the mud flaps, the exhaust, the axles and what hangs below the engine. See sagaskin.js, only that loads this.
// The places were measured in the photos from behind, from in front and from the corner: what is seen in two of them is right to about a centimetre. What each thing is for is a guess, and nobody sees more of it than this.
// Places are [x, y, z] in metres from the middle between the axles, forward is +x, up is +y, the right side is +z.

import { CHROME, DEEP, K, TRIM, add, backwards, mix, mix3, soft, unit } from './carshapes.js';
import { BACK } from './sagatail.js';
import { AHEAD, RIGHT, Twin, bar, loft, panel, pebble, plane, spline, turned } from './shaping.js';

// All of it is sheet, iron and rubber that mirrors no sky
const vinyl = (hex) => ({ hex, kind: K.vinyl }), DARK = vinyl(0x3e3d3c), PIPE = vinyl(0x8f8a84), TIN = vinyl(0xa09e9b), SHEET = vinyl(0xdcdad8), FLAP = vinyl(0x3d3d3f), BEAM = vinyl(0x7e7c7a), ROOM = vinyl(0x8c8a87), ARM = vinyl(0x807970), GOLD = vinyl(0xfff0dc);
const SHUT = 2, NEAR = 4; // no light of the sky gets there, and only that of the bright ground outside: see underCar() in movingcar.js
const DOWN = [0, -1, 0];

// In front, below the lip: the beam that carries the radiator, which is deeper on the right, a plate on it with two yellow bolts, the oil pan, the two pipes that come down from the engine and meet in a flange, the arms of the wheels and the
// beam between them. Behind that begins the floor of the cabin
function front(pen, twin, out) {
  const shade = (dark) => (p, [, y]) => NEAR + dark + Math.max(0, 0.75 - dark) * Math.max(0, -y) ** 2; // what looks down is darker than what looks ahead
  out.dim = shade(0);
  loft(pen, ROOM, [[0.55, 0.272], [0.54, 0.262], [0.5, 0.25], [0.36, 0.2505], [0.31, 0.2425], [0.275, 0.232], [0.243, 0.2243], [0.192, 0.2215], [0.178, 0.247], [0.15, 0.256], [-0.13, 0.255], [-0.3, 0.2535], [-0.46, 0.2545], [-0.5, 0.262], [-0.52, 0.272]].map(([z, y]) => [[1.866, 0.274], [1.864, y + 0.009], [1.86, y + 0.003], [1.852, y], [1.79, y], [1.778, y + 0.003], [1.772, 0.274]].map(([x, h]) => [x, Math.min(h, 0.274), z])), { closed: false, out: DOWN });
  pebble(pen, ROOM, plane([1.838, 0.256, 0.031], AHEAD, RIGHT), panel(-0.021, 0.021, -0.044, 0.044, 0.006, { n: 2 }), [[0, -0.006], [0, 0.02], [0.0015, 0.0225]]);
  for (const [x, z] of [[1.846, 0.056], [1.829, 0.006]]) turned(pen, GOLD, [x, 0.2345, z], DOWN, [[0, 0.0135], [0.002, 0.013], [0.0021, 0.0092], [0.0075, 0.0088], [0.0085, 0.0066]], 10, 1);
  turned(pen, GOLD, [1.645, 0.2455, -0.288], DOWN, [[-0.01, 0.0235], [0, 0.0235], [0.004, 0.021], [0.0072, 0.014], [0.0085, 0.006]], 16, 1);
  out.dim = shade(0.72);
  pen.box(ARM, 1.828, 1.84, 0.19, 0.236, 0.0245, 0.0325, 'xXyzZ');
  pebble(pen, ARM, plane([1.5, 0.272, -0.228], AHEAD, RIGHT), panel(-0.1, 0.1, -0.077, 0.077, 0.022, { n: 4 }), [[-0.008, 0], [-0.003, 0.03], [0, 0.058], [0.0035, 0.0695], [0.0095, 0.0758], [0.016, 0.0785]]);
  turned(pen, ARM, [1.52, 0.217, 0.148], AHEAD, [[0, 0.012], [0.001, 0.0195], [0.056, 0.0195], [0.058, 0.017], [0.0585, 0.008]], 14, 1);
  for (const [z, to, dark] of [[-0.0985, -0.1135, 0.12], [-0.0765, -0.0665, 0.4]]) {
    out.dim = ([x, y]) => NEAR + dark + (0.5 - dark) * (1 - soft(1.5, 1.6, x)) + 0.1 * (1 - soft(0.2, 0.25, y));
    bar(pen, SHEET, spline([[1.682, 0.31, z], [1.668, 0.275, mix(z, to, 0.7)], [1.642, 0.243, to], [1.606, 0.215, to], [1.557, 0.194, to], [1.5, 0.1835, mix(to, z, 0.3)], [1.47, 0.183, z]], 3), 0.0145, { n: 12 });
  }
  out.dim = shade(0.45);
  pebble(pen, ARM, plane([1.487, 0.1838, -0.0885], [0, 0, -1], [0.05, 1, 0]), panel(-0.047, 0.047, -0.0215, 0.0215, 0.0205, { n: 4 }), [[0, -0.006], [0, 0.004], [0.001, 0.005]], { back: true });
  // The arms lie level. At their inner end they turn in a round block of rubber
  out.dim = shade(0.84);
  loft(twin, ARM, [[0.35, 0.085], [0.42, 0.062], [0.54, 0.04], [0.6, 0.034], [0.625, 0.03]].map(([z, w]) => [[1.3 - w, 0.196], [1.3 - w * 0.8, 0.184], [1.3 + w * 0.8, 0.182], [1.3 + w, 0.194], [1.3 + w * 0.8, 0.207], [1.3 - w * 0.8, 0.209]].map(([x, y]) => [x, y, z])));
  turned(twin, ARM, [1.3, 0.2005, 0.342], AHEAD, [[0, 0.01], [0.001, 0.0225], [0.066, 0.0225], [0.069, 0.02], [0.069, 0.012, 1], [0.063, 0.0105, 1], [0.063, 0.004]], 16, 1);
  turned(twin, ARM, [1.3, 0.2, 0.582], DOWN, [[0, 0.03], [0.022, 0.029], [0.031, 0.02], [0.0315, 0.008]], 12, 1);
  loft(pen, ARM, [[0.35, 0.171], [0.3, 0.166], [0.24, 0.158], [0.1, 0.155], [-0.06, 0.159], [-0.14, 0.157], [-0.295, 0.172], [-0.35, 0.17]].map(([z, y]) => [[1.255, y + 0.012], [1.262, y + 0.002], [1.275, y], [1.345, y], [1.358, y + 0.002], [1.365, y + 0.012], [1.36, 0.189], [1.35, 0.196], [1.27, 0.196], [1.26, 0.189]].map(([x, h]) => [x, h, z])));
  // The floor of the cabin hangs lower than that of the car in the city. In its middle is a channel for the pipe
  out.dim = () => SHUT + 0.2;
  loft(pen, ROOM, [[1.03, 0.2725], [0.99, 0.23], [0.955, 0.204], [0.9, 0.196], [-0.42, 0.196], [-0.7, 0.2], [-0.738, 0.254]].map(([x, y]) => [[-0.582, 0.273], [-0.58, y], [-0.13, y], [-0.108, Math.min(0.264, y + 0.055)], [0.108, Math.min(0.264, y + 0.055)], [0.13, y], [0.58, y], [0.582, 0.273]].map(([z, h]) => [x, h, z])), { closed: false, out: DOWN });
}

export function below(out, { BONE }) {
  const twin = new Twin(out, BONE.body);
  // The mud flaps: sheets of rubber behind the wheels. line: where each hangs, from above to below. wide: from where to where it goes, above and below
  out.dim = () => 0;
  for (const [line, wide, thick] of [[[[-1.303, 0.585], [-1.351, 0.512], [-1.404, 0.425], [-1.426, 0.345], [-1.438, 0.28], [-1.455, 0.208]], [[0.555, 0.781], [0.567, 0.771]], 0.006], [[[0.927, 0.41], [0.915, 0.33], [0.9, 0.25], [0.888, 0.178]], [[0.56, 0.745], [0.565, 0.738]], 0.005]]) {
    const n = line.length - 1, rows = spline(line, 2).map(([x, y], i, all) => { const [a, b] = [all[Math.max(0, i - 1)], all[Math.min(all.length - 1, i + 1)]], w = unit([b[0] - a[0], b[1] - a[1], 0]); return { p: [x, y, 0], out: [w[1], -w[0], 0], t: i / (n * 2) }; });
    const rings = rows.map(({ p, out: way, t }, i) => { const felt = p[0] < -1.2 && p[1] > 0.4 ? 0.572 - 1.32 * (p[0] + 1.285) : 0, [z0, z1] = [Math.max(felt, mix(wide[0][0], wide[1][0], t)), mix(wide[0][1], wide[1][1], t)], // behind the rear wheel it stands outside the felt of the boot
         round = i === rows.length - 1 ? 0.02 : i === rows.length - 2 ? 0.004 : 0, [a, b] = [z0 + round, z1 - round]; return [[a, thick / 2], [mix(a, b, 0.5), thick / 2], [b, thick / 2], [b + 0.0015, 0], [b, -thick / 2], [mix(a, b, 0.5), -thick / 2], [a, -thick / 2], [a - 0.0015, 0]].map(([z, h]) => add([p[0], p[1], z], way, h)); });
    const last = rings.at(-1), end = [...last].map((p) => { const m = mix3(last[0], last[4], 0.5); return [mix(p[0], m[0], 1) + 0, m[1] - 0.004, mix(p[2], m[2], 0.06)]; });
    loft(twin, FLAP, [...rings, end]);
  }
  // The exhaust, on the right side: a round silencer behind the axle, a thin pipe that comes out of the lower half of its end, goes up and has a bend, and a bright end
  const pen = out.part(BONE.body), tip = [-1.9777, 0.3471, 0.439], way = unit([-1, -0.045, 0.004]), drum = unit([-1, 0.158, 0]);
  out.dim = ([x, y, z], [, up]) => SHUT + 0.42 - 0.42 * soft(0.23, 0.33, y) + 0.12 * Math.max(0, up);
  turned(pen, TIN, [-1.15, 0.298, 0.42], drum, [[0, 0.03], [0.012, 0.07], [0.022, 0.085], [0.034, 0.0895], [0.346, 0.0895], [0.352, 0.0925, 1], [0.361, 0.0925, 1], [0.363, 0.0855], [0.357, 0.08], [0.352, 0.05], [0.35, 0.02]], 28, 1);
  bar(pen, PIPE, spline([[-1.49, 0.29, 0.427], [-1.553, 0.2993, 0.4285], [-1.607, 0.3118, 0.43], [-1.662, 0.3258, 0.432], [-1.7475, 0.3515, 0.4345], [-1.797, 0.3605, 0.436], [-1.85, 0.3542, 0.4375], add(tip, way, -0.045)], 2), 0.0182, { n: 14 });
  turned(pen, TIN, [-1.518, 0.294, 0.4277], unit([-1, 0.17, 0.02]), [[0, 0.02], [0.001, 0.031, 1], [0.0085, 0.031, 1], [0.0095, 0.02]], 14, 0); // where it is welded in
  // The sheet with two holes that carries it, on the side of the middle
  const hanger = [[0.2825, 0.2665], [0.3695, 0.267], [0.3375, 0.312], [0.2835, 0.291]].map(([z, y]) => [-1.475 + (z - 0.28) * 0.5, y, z]);
  out.dim = () => 0.12;
  pen.look(SHEET, hanger, [-1, 0, 0]);
  pen.look(SHEET, [hanger[0], hanger[1], add(hanger[1], [0.03, -0.001, 0]), add(hanger[0], [0.03, -0.001, 0])], [0, -1, 0]);
  out.dim = () => 0.95;
  for (const [z, y, r] of [[0.3005, 0.2795, 0.0062], [0.329, 0.2835, 0.0088]]) turned(pen, DEEP, [-1.4757 + (z - 0.28) * 0.5, y, z], [-1, 0, 0], [[0, r], [0.0001, 0]], 10, 0);
  out.dim = null;
  turned(pen, CHROME, add(tip, way, -0.049), way, [[0, 0.0184], [0.003, 0.0208], [0.041, 0.0212], [0.0455, 0.0236], [0.0488, 0.0236], [0.049, 0.0222], [0.046, 0.0205]], 20, 0);
  turned(pen, DEEP, add(tip, way, -0.0031), way.map((v) => -v), [[0, 0.0206], [0.045, 0.0195]], 20, 1);
  // What reaches down out of the engine bay behind the wings has a black cover, or one sees it over the front wheels
  for (const [x0, x1, y0, y1, z0, z1, faces] of [[1.345, 1.42, 0.556, 0.615, 0.419, 0.512, 'xyZ'], [1.42, 1.485, 0.556, 0.596, 0.419, 0.545, 'xXyZ'], [1.597, 1.695, 0.43, 0.495, 0.419, 0.614, 'xy'], [1.597, 1.695, 0.43, 0.66, 0.419, 0.614, 'Z']]) pen.box(TRIM, x0, x1, y0, y1, z0, z1, faces);
  // Dark things below the car: behind the bumper the round bottom of the tank, the axle of the rear wheels with its arms, and the pipe that comes from the engine
  out.dim = ([, y]) => SHUT + 0.35 + 0.35 * soft(0.25, 0.4, y);
  const before = out.dim, pan = (z, k) => [[-1.47, 0.42], [-1.485, 0.365], [-1.525, 0.341], [-1.58, 0.3355], [-1.86, 0.3355], [-1.905, 0.345], [-1.935, 0.372], [-1.945, 0.42]].map(([x, y]) => [mix(-1.71, x, k), mix(0.42, y, k), z]);
  out.dim = ([, y, z], [, up]) => SHUT + 0.2 + 0.1 * up - 0.1 * soft(0.12, 0.3, z);
  loft(pen, TIN, [[-0.372, 0.5], [-0.355, 0.8], [-0.325, 0.95], [-0.28, 1], [0.24, 1], [0.285, 0.95], [0.315, 0.8], [0.332, 0.5]].map(([z, k]) => pan(z, k)), { closed: false, out: [0, -1, 0] });
  out.dim = before;
  // The body has a floor of its own there, higher than that of the car in the city: on the photos one sees the whole end of the silencer. foot: the lower edge of the bumper, from the middle around the corner to the wheel
  const HIGH = 0.452, foot = BACK.bend.map((_, j) => BACK.levels[0][0](j)), line = [...foot.filter(([x]) => x < -1.48), foot.at(-1)], roof = line.map(([x, , z]) => [x + 0.004, HIGH, z - 0.003]);
  out.dim = () => SHUT + 0.5;
  loft(twin, ROOM, [line.map(([x, y, z]) => [x + 0.004, y + 0.0015, z - 0.003]), roof], { closed: false, out: [0.6, 0, -0.8] });
  const half = [...roof, [-1.4, HIGH, 0.7], [-1.385, HIGH, 0.65]];
  pen.look(ROOM, [...half, ...backwards(half).slice(0, -1).map(([x, y, z]) => [x, y, -z])], [0, -1, 0]);
  pen.look(ROOM, [[-1.385, -0.65], [-1.385, 0.65], [-1.3, 0.65], [-1.3, -0.65]].map(([x, z]) => [x, HIGH, z]), [0, -1, 0]);
  twin.look(ROOM, [[-1.3, HIGH, 0.575], [-1.3, HIGH, 0.65], [-1.309, 0.608, 0.65], [-1.309, 0.608, 0.585]], [1, 0, 0]); // or one looks past the wheel into the boot
  pen.look(ROOM, [[-0.553, 0.305], [0.553, 0.305], [0.553, HIGH], [-0.553, HIGH]].map(([z, y]) => [-1.456, y, z]), [-1, 0, 0]);
  // Above the axle it goes up below the rear bench
  loft(pen, ROOM, [[-0.738, 0.254], [-0.752, 0.324], [-0.79, 0.332], [-0.955, 0.334], [-0.982, 0.35], [-1, 0.43], [-1.03, HIGH], [-1.3, HIGH]].map(([x, y]) => [-0.421, 0, 0.421].map((z) => [x, y, z])), { closed: false, out: [0, -1, 0] });
  // The axle with its arms, two blocks, a stub in the middle, and the pipe that goes past it to the silencer
  out.dim = before;
  bar(pen, BEAM, [[-1.14, 0.272, -0.6], [-1.14, 0.272, 0.6]], 0.036, { n: 12 });
  bar(twin, BEAM, spline([[-1.14, 0.254, 0.468], [-0.98, 0.262, 0.468], [-0.8, 0.285, 0.466], [-0.68, 0.3, 0.464]], 2), 0.034, { n: 8 });
  twin.box(BEAM, -1.17, -1.11, 0.2235, 0.27, 0.306, 0.367, 'xXyzZ');
  bar(pen, BEAM, [[-1.14, 0.26, -0.031], [-1.14, 0.205, -0.031], [-1.142, 0.189, -0.031]], 0.0185, { n: 8 });
  bar(pen, PIPE, spline([[-0.7, 0.29, 0], [-0.82, 0.235, 0.006], [-0.94, 0.2235, 0.05], [-1.03, 0.2205, 0.15], [-1.08, 0.2235, 0.25], [-1.115, 0.251, 0.345], [-1.165, 0.296, 0.415]], 3), 0.02, { n: 10 });
  front(pen, twin, out);
  out.dim = before;
  bar(pen, DARK, spline([[1.49, 0.184, -0.0885], [1.44, 0.196, -0.086], [1.38, 0.219, -0.08], [1.25, 0.2225, -0.06], [0.95, 0.224, -0.01], [0.6, 0.23, 0]], 3), 0.022, { n: 10 });
  out.dim = null;
}
