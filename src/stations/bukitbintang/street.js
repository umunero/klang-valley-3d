// On the pavements around the crossing: hedges with banners, railings, lamps with boards, and Jalan Alor.

import { KIND } from '../../world/build.js';
import { back, flat, front, mix } from '../../world/fronts.js';
import { boardAcross, stall, standing } from '../parts.js';
import { DARK, LAMP, lathe, rod } from './helpers.js';

// ---------- on the pavement ----------

// Hedges between the pavement and the road, with gaps to walk through, and leaning banners behind them.
export const HEDGES = [
  [[-32.2, 1300.1], [-29, 1311.1]], [[-38.2, 1277.8], [-35.8, 1285.8]], [[-55.3, 1221.6], [-69.1, 1171.2]], [[-59.4, 1245.6], [-76.4, 1257.2]], [[-71, 1268.8], [-86, 1280.6]],
  [[-32.6, 1212.6], [-34.5, 1203.2]], [[24.9, 1197.7], [19, 1202.4]], [[29, 1178.4], [14.6, 1190]], [[-4.4, 1220.9], [-14.6, 1228.3]], [[-15.1, 1263], [-0.1, 1312.8]],
];
// Every piece of hedge as [from, to], long is its length in metres.
export const hedgePieces = () => HEDGES.flatMap(([p, q]) => {
  const w = front(p, q), n = Math.max(1, Math.round((w.long + 2.6) / 13)), long = (w.long - 2.6 * (n - 1)) / n, at = (s) => { const [x, , z] = w.at(s); return [x, z]; };
  return Array.from({ length: n }, (_, i) => [at(i * (long + 2.6)), at(i * (long + 2.6) + long)]);
});
const FLAGS = [0xf2f2f0, 0xb01f6e, 0xf2f2f0, 0xd8232f, 0xf2f2f0, 0x5a2a86];
export function* hedges(t) {
  const { plain } = t;
  let flag = 0;
  for (const [i, [p, q]] of hedgePieces().entries()) {
    if (i % 3 === 0) yield;
    const w = front(p, q), n = Math.max(1, Math.round(w.long / (plain ? 6 : 3.2))), turn = Math.atan2(q[1] - p[1], q[0] - p[0]);
    for (let k = 0; k < n; k++) {
      const [x, , z] = w.at((w.long * (k + 0.5)) / n), half = w.long / n / 2, high = 0.72 + ((i * 5 + k * 3) % 4) * 0.07;
      standing(t, x, t.ground(x, z), z, turn, (o) => {
        // The ends of the pieces touch, so only the ends of the whole hedge are closed.
        o.b.use([0x2f4f22, 0x375a28, 0x29461e][(i + k) % 3], KIND.cloth, { night: 0.5 }).box(-half, half, 0.1, high, -0.42, 0.42, `YzZ${k ? '' : 'x'}${k < n - 1 ? '' : 'X'}`);
        if (!plain && !(k % 2)) o.b.use(0x3f6a2d, KIND.cloth, { night: 0.5 }).box(-half * 0.5, half * 0.6, high - 0.05, high + 0.16, -0.3, 0.26, 'xXYzZ');
      });
    }
    const y = t.ground(...p);
    for (const k of [-0.42, 0.42]) t.wall(...at2(w, 0, k), ...at2(w, w.long, k), y - 1, y + 1.1);
    for (const s of [0, w.long]) t.wall(...at2(w, s, -0.42), ...at2(w, s, 0.42), y - 1, y + 1.1);
    // Banners like feathers: a pole that leans over the road, and cloth that is wide at the top.
    for (let s = 1.6; s < w.long - 0.5; s += plain ? 9 : 4.6) {
      const [x, , z] = w.at(s);
      standing(t, x, t.ground(x, z), z, turn, ({ b: c }) => {
        rod(c.use(0x9aa0a5, KIND.steel, { night: 0.5 }), [0, 0, 0], [0.45, 3.9, 0], 0.08);
        c.use(FLAGS[flag++ % FLAGS.length], KIND.cloth, { night: 0.7, lit: 0.05 });
        for (const k of [-1, 1]) flat(c, [[0.17, 1.5, 0.03 * k], [0.42, 1.8, 0.03 * k], [0.98, 3.5, 0.03 * k], [1.12, 4.05, 0.03 * k], [0.75, 4.15, 0.03 * k], [0.45, 3.9, 0.03 * k]], [0, 0, k]);
      });
    }
  }
}
const at2 = (w, s, o) => { const [x, , z] = w.at(s, 0, o); return [x, z]; };

// Railings of steel along the kerb where no hedge stands, each from one end to the other.
export const RAILINGS = [[[9.1, 1194.5], [-5, 1205.8]], [[15.8, 1204.9], [-0.8, 1218]], [[-35.2, 1288.4], [-33, 1298]], [[-41.2, 1267], [-39.1, 1275.5]], [[-69.2, 1267.8], [-63.4, 1263.2]]];
export function railings(t) {
  for (const [p, q] of RAILINGS) {
    const w = front(p, q), n = Math.max(1, Math.round(w.long / 2.8)), foot = (s) => { const [x, , z] = w.at(s); return [x, t.ground(x, z) + 0.1, z]; };
    const up = ([x, y, z], h) => [x, y + h, z], y = t.ground(...p);
    t.b.use(0xaeb3b5, KIND.steel, { night: 0.6 });
    for (let i = 0; i <= n; i++) {
      const a = foot((w.long * i) / n);
      rod(t.b, a, up(a, 1.05), 0.09);
      if (i === n) continue;
      const c = foot((w.long * (i + 1)) / n);
      rod(t.b, up(a, 1.02), up(c, 1.02), 0.08);
      if (t.plain) continue;
      // Flat bars are enough: nobody sees how thick they are.
      const bar = (u0, u1, h0, h1) => {
        const at = (u, h) => up(a.map((v, j) => mix(v, c[j], u)), h), four = [at(u0, h0), at(u1, h0), at(u1, h1), at(u0, h1)];
        flat(t.b, four, w.out);
        flat(t.b, four, back(w.out));
      };
      bar(0, 1, 0.18, 0.23);
      for (let k = 1; k < 6; k++) bar(k / 6 - 0.006, k / 6 + 0.006, 0.23, 1);
    }
    t.wall(...p, ...q, y - 1, y + 1.2);
  }
}

// A black street lamp with two arms and a board that lights up.
export function lantern(t, x, z, turn, picture) {
  standing(t, x, t.ground(x, z), z, turn, (o) => {
    const { b, plain } = o, n = plain ? 5 : 8;
    b.use(0x17191b, KIND.paint, { night: 0.5 }).tube([0, -0.3, 0], [0, 0.9, 0], 0.17, 0.11, n).tube([0, 0.9, 0], [0, 8.4, 0], 0.08, 0.06, n);
    for (const k of [-1, 1]) {
      b.use(0x17191b, KIND.paint, { night: 0.5 }).beam([0, 7.6, 0], [0, 8.2, k * 0.9], 0.06).beam([0, 8.2, k * 0.9], [0, 7.95, k * 1.7], 0.06).tube([0, 7.72, k * 1.75], [0, 7.95, k * 1.75], 0.34, 0.1, n);
      b.use(LAMP, 0, { glow: 0.9 }).box(-0.18, 0.18, 7.68, 7.73, k * 1.75 - 0.18, k * 1.75 + 0.18);
    }
    b.use(DARK, KIND.paint, { night: 0.5 }).box(-0.13, 0.13, 3.5, 5.7, -0.72, 0.72);
    for (const k of [-1, 1]) boardAcross(o, picture, k * 0.14, 3.58, 0, 1.32, 2.04, k);
    o.wall(-0.15, 0, 0.15, 0, -0.5, 3);
    o.wall(0, -0.15, 0, 0.15, -0.5, 3);
  });
}

// Jalan Alor: strings of red lanterns over the street, and stalls with tables below them.
export const ALOR = [[-215, 1089], [-248, 1143]];
// [x, z, the way it looks]: clear of the houses, which stand close on the west side.
export const ALOR_STALLS = [[-214.7, 1098.5, -2.593], [-234, 1111.4, 0.549], [-221, 1108.8, -2.593], [-240.3, 1121.6, 0.549], [-228.8, 1121.6, -2.593], [-246.5, 1131.8, 0.549], [-236.6, 1134.4, -2.593]];
export function* alor(t) {
  const { b, plain, ground } = t, w = front(...ALOR), n = plain ? 5 : 10, half = 5.2;
  for (let i = 0; i < n; i++) {
    if (i % 3 === 0) yield;
    const s = ((i + 0.5) * w.long) / n, [mx, , mz] = w.at(s, 0, 0), y = ground(mx, mz) + 5.6, dip = (o) => y - 1.1 * (1 - (o / half) ** 2), count = plain ? 4 : 6;
    b.use(0x2a2a2a, KIND.paint, { night: 0.4 });
    // A house stands at the west side of the first metres.
    for (const k of s > 5 && s < 26 ? [1] : [-1, 1]) rod(b, w.at(s, y - 6, k * half), w.at(s, y + 0.2, k * half), 0.1);
    for (let k = 0; k < count; k++) {
      const a = mix(-half, half, k / count), c = mix(-half, half, (k + 1) / count), m = (a + c) / 2, h = dip(m) - 0.35, [lx, , lz] = w.at(s, 0, m);
      rod(b.use(0x2a2a2a, KIND.paint, { night: 0.4 }), w.at(s, dip(a), a), w.at(s, dip(c), c), 0.05);
      // A lantern is two cones, a round one of 3 rings with its foot closed: nobody looks into it from above.
      lathe(b.use(0xd81c1c, KIND.cloth, { night: 0.5, glow: 0.16, lit: 0.1 }), lx, lz, [[h - 0.22, 0.16], [h, 0.27], [h + 0.22, 0.16]], plain ? 5 : 6, 'b');
    }
  }
  const stalls = [['satay', 0xc8372d], ['noodles', 0xe07b1a], ['coconut', 0x1f7a3d], ['lemak', 0xf2c417]], many = plain ? 4 : ALOR_STALLS.length;
  for (let i = 0; i < many; i++) {
    yield;
    const [x, z, turn] = ALOR_STALLS[i], [name, color] = stalls[i % 4];
    stall(t, x, z, turn, name, [color, 0xf3efe2], { tables: plain || turn > 0 ? 0 : 1 });
  }
}
