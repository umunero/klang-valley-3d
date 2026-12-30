// The wipers of the first Proton Saga, for the car whose parts move, as they lie on photos of a real one: long arms from the lower edge of the glass, and blades low on it. Only sagacabin.js loads this.

import { K, TRIM, add, cross, dot, mix3, sub, unit } from './carshapes.js';
import { arcs, bar, loft, spline, turned } from './shaping.js';

// The arms are black paint that has seen much sun: dark grey where the light falls on them
const ARM = { hex: 0x3a3b3e, kind: K.cast }, BLACK = { hex: 0x27282b, kind: K.cast }, PLASTIC = { ...TRIM, hex: 0x1a1b1d }, RUBBER = { ...TRIM, hex: 0x101113 }, LIP = { ...TRIM, hex: 0x26282b };

// The one before the driver and the other one. nut: where its axle comes out of the panel under the glass. joint: where the arm is hinged to its root. ends: both ends of the rubber at rest, bow: how far its middle stands out from the line between them.
// The arms turn by sweep. The windscreen is bowed: meanwhile the arm goes up and down with it (lift), and the blade turns about its pin (rock), each w * (a + w * (b + w * c)) radians, w from 0 at rest to 1. See bonesOf() in carmoves.js.
const SIDES = [
  { nut: [0.881, 0.9115, 0.566], joint: [0.905, 0.9385, 0.513], ends: [[0.8436, 0.9217, 0.429], [0.8087, 0.9662, -0.055]], bow: 0.0049, sweep: 1.222, lift: [-0.0037, -0.0144, -0.0482], rock: [0.0118, 0.1289, -0.1039] },
  { nut: [1.01, 0.9185, 0.043], joint: [0.985, 0.945, -0.045], ends: [[0.8447, 0.9408, -0.131], [0.7455, 0.9576, -0.614]], bow: 0.007, sweep: 1.239, lift: [0.0474, 0.0416, -0.0515], rock: [0.0247, 0.1296, -0.105] },
];
const AT = 0.51, PIN = 0.027; // where the arm holds the blade: how far along it from its inner end, how high above the edge of the rubber

// Something long with round edges: places [place, half its width, half its height, how round]. up: where its top looks. ends: they are closed, and round as well
function rail(pen, mat, line, up, { ends = true, n = 2 } = {}) {
  const last = line.length - 1, way = (i) => unit(sub(line[Math.min(i + 1, last)][0], line[Math.max(i - 1, 0)][0]));
  const ring = (i, d = 0, far = 0) => {
    const [p, w, h, r] = line[i], a = way(i), side = unit(cross(a, up)), top = cross(side, a), c = add(p, a, far), q = Math.max(r - d * 0.8, 1e-4);
    return arcs([[d - w, d - h, q], [w - d, d - h, q], [w - d, h - d, q], [d - w, h - d, q]], n).map(([u, v]) => add(add(c, side, u), top, v));
  };
  const rings = line.map((_, i) => ring(i));
  if (ends) for (const [i, s] of [[0, -1], [last, 1]]) {
    const [p,,, r] = line[i], tip = add(p, way(i), r * s), more = [ring(i, r * 0.3, r * 0.7 * s), ring(i, r, r * s), rings[0].map(() => tip)];
    if (s < 0) rings.unshift(...more.reverse()); else rings.push(...more);
  }
  loft(pen, mat, rings);
}

const RIM = [[0.0005, 0], [0.0009, 0.0032], [0.0029, 0.0052], [0.0029, 0.0082], [0.002, 0.0094]], SECTION = [...RIM, ...RIM.map(([u, v]) => [-u, v]).reverse()]; // the rubber, seen from its end: a thin lip, and what the claws hold

export function wipers({ out, joints, BONE }) {
  const { screen: [sx, sy] } = joints, away = [sx, sy, 0], { dim } = out;
  joints.wipers = SIDES.map(({ nut }) => nut);
  out.dim = () => 0;
  joints.wiping = SIDES.map(({ nut, joint, ends: [inner, tip], bow, sweep, lift, rock }, i) => {
    const long = unit(sub(tip, inner)), up = unit(add(away, long, -dot(away, long))), across = cross(long, up), on = (t, high, side = 0) => add(add(mix3(inner, tip, t), up, high + 4 * t * (1 - t) * bow), across, side);
    const pin = on(AT, PIN), hold = on(AT, 0.0332), bend = add(hold, long, -0.046), way = unit(sub(bend, joint)), far = Math.hypot(...sub(bend, joint)), arm = (d, high = 0) => add(add(joint, way, d), away, high);

    // The root: a cap over the nut, the foot, and the neck that rises to the joint
    let pen = out.part(BONE.wiper + i);
    const foot = add(nut, away, 0.0052), rise = [0, joint[1] - foot[1], 0], ahead = sub(sub(joint, foot), rise);
    turned(pen, RUBBER, nut, away, [[-0.016, 0.0165], [-0.0005, 0.0155], [0.002, 0.0125]], 16, 0);
    turned(pen, ARM, nut, away, [[0.0014, 0.0108], [0.0024, 0.0126], [0.0036, 0.0132], [0.0062, 0.0132], [0.0074, 0.0126], [0.0082, 0.0108], [0.0084, 0.009]], 18, 0);
    turned(pen, PLASTIC, nut, away, [[0.008, 0.0106], [0.0108, 0.0102], [0.0124, 0.0088], [0.0132, 0.0054], [0.0134, 0]], 16, 0);
    const neck = spline([[0, 0, 10.4, 3.4], [0.3, 0.12, 9.8, 3.3], [0.55, 0.46, 9, 3.3], [0.8, 0.88, 8.6, 3.4], [1, 1, 8.4, 3.8]], 2);
    rail(pen, ARM, neck.map(([a, b, w, h]) => [add(add(foot, ahead, a), rise, b), w / 1000, h / 1000, 0.0022]), away, { ends: false });

    // The joint: a round knuckle with its pin, then the cover over the spring, open below, that gets narrower until only the flat arm is left
    const side = unit(cross(way, away));
    turned(pen, ARM, add(joint, side, -0.0106), side, [[-0.0016, 0], [-0.0014, 0.0024], [0, 0.0032], [0.0002, 0.0042], [0.0014, 0.0058], [0.0026, 0.0062], [0.0186, 0.0062], [0.0198, 0.0058], [0.021, 0.0042], [0.0212, 0.0032], [0.0226, 0.0024], [0.0228, 0]], 12, 0);
    const cover = spline([[0.0046, 9.2, 5], [0.024, 10, 5.8], [0.07, 8.4, 5], [0.125, 6.3, 3.6], [0.172, 4.9, 2.4]], 2), top = unit(add(away, way, -dot(away, way)));
    loft(pen, ARM, cover.map(([d, w, h]) => { const [W, H, T] = [w / 1000, h / 1000, 0.0013]; return arcs([[-W, -H], [-W, H, 0.0024], [W, H, 0.0024], [W, -H], [W - T, -H], [W - T, H - T, 0.0012], [T - W, H - T, 0.0012], [T - W, -H]], 2).map(([u, v]) => add(add(arm(d), side, u), top, v)); }));
    bar(pen, RUBBER, [arm(0.006, -0.0006), arm(0.05, -0.0006), arm(0.1, -0.0002), arm(0.128)], (k) => [0.0038, 0.0038, 0.0032, 0.002][k], { n: 6, up: away });
    rail(pen, ARM, [[arm(0.12), 4.4], [arm(0.172), 4.4], [arm(far * 0.75), 4.2], [arm(far - 0.012), 4.1], [add(bend, long, 0.008), 4], [hold, 4]].map(([p, w]) => [p, w / 1000, 0.0016, 0.0011]), away);

    // The blade: a wide bow, two small ones that hang in its ends, and their four claws, which hold the rubber
    pen = out.part(BONE.blade + i);
    const table = (list, between) => spline(list, between).map(([t, high, w, h, r]) => [on(t, high / 1000), w / 1000, h / 1000, r / 1000]);
    rail(pen, BLACK, table([[0.226, 18, 4.2, 5, 1.6], [0.246, 18.5, 4.6, 5.6, 1.8], [0.268, 21.2, 4.6, 3.9, 1.6], [0.38, 25, 4.6, 3.8, 1.6], [AT, 26.6, 4.6, 3.8, 1.6], [0.635, 25, 4.6, 3.8, 1.6], [0.747, 21.2, 4.6, 3.9, 1.6], [0.769, 18.5, 4.6, 5.6, 1.8], [0.789, 18, 4.2, 5, 1.6]], 2), up);
    for (const [from, to] of [[0.016, 0.442], [0.578, 0.962]]) {
      const middle = (from + to) / 2, half = (to - from) / 2;
      rail(pen, BLACK, [-1, -0.78, -0.5, 0, 0.5, 0.78, 1].map((k) => [on(middle + half * k, 0.0182 - 0.0084 * k * k), 0.0033, 0.0026 - 0.0006 * k * k, 0.0012]), up);
      for (const t of [from, to]) rail(pen, BLACK, [[on(t - 0.007, 0.0088), 0.0044, 0.0035, 0.0012], [on(t + 0.007, 0.0088), 0.0044, 0.0035, 0.0012]], up);
      for (const s of [-1, 1]) turned(pen, BLACK, on(middle < AT ? 0.236 : 0.779, 0.0178, 0.0042 * s), across.map((v) => v * s), [[0, 0.0028], [0.0011, 0.0026], [0.0016, 0.0016], [0.0017, 0]], 8, 0);
    }
    // The clip on the arm's end, with the head of the pin on both sides
    rail(pen, PLASTIC, [[-0.021, 27.6, 5.6, 5.4], [-0.012, 28.2, 6.2, 7.2], [0, 28.6, 6.3, 7.9], [0.012, 28.2, 6.2, 7.2], [0.021, 27.6, 5.6, 5.4]].map(([d, high, w, h]) => [add(on(AT, high / 1000), long, d), w / 1000, h / 1000, 0.002]), up);
    for (const s of [-1, 1]) turned(pen, BLACK, on(AT, PIN, 0.006 * s), across.map((v) => v * s), [[0, 0.0034], [0.001, 0.0032], [0.0017, 0.002], [0.0018, 0]], 10, 0);
    const line = Array.from({ length: 9 }, (_, k) => k / 8), strip = line.map((t) => SECTION.map(([u, v]) => on(t, v, u)));
    loft(pen, RUBBER, [line.slice(0, 1).flatMap(() => SECTION.map(() => on(0, 0.006))), ...strip, SECTION.map(() => on(1, 0.006))], { of: (_, k) => (k === 0 || k > 7 ? LIP : RUBBER) });
    rail(pen, RUBBER, [[on(0.983, 0.0074), 0.0034, 0.0029, 0.001], [on(0.998, 0.0074), 0.0034, 0.0029, 0.001]], up);
    return { sweep, across, pin, lift, rock };
  });
  out.dim = dim;
}
