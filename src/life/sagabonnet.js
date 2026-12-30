// The bonnet of the Proton Saga of 1990 on the page that shows one car: its middle is raised, with a narrow slope on both sides that runs out towards the front, and its front edge is round.
// The body gives it only a few big flat pieces. Here they are cut finer and bent to the shape that five photos show from five sides, see docs/handover/saga.md. Its outline stays where the body has it.
// Places are [x, y, z] in metres from the middle between the axles, forward is +x, up is +y, the right side is +z.

import { PAINT, TRIM, at, clamp01, mix, unit } from './carshapes.js';
import { panel, pebble } from './shaping.js';

// By x, every 0.2 m from here on: how high the edge of the raised middle is, how much lower the bonnet is beside it, how much the middle is higher than that edge, how far from the middle of the car the edge is, and how wide the slope
const FROM = 0.8, STEP = 0.2, PROFILE = [
  [0.9395, 0.008, 0.0088, 0.4645, 0.0095], [0.9177, 0.0105, 0.0087, 0.4598, 0.0119], [0.895, 0.0118, 0.0081, 0.4482, 0.014], [0.8693, 0.0105, 0.0071, 0.4335, 0.0135],
  [0.8378, 0.0071, 0.006, 0.4173, 0.0113], [0.7907, 0.003, 0.0043, 0.3955, 0.0062], [0.729, 0.0002, 0.0026, 0.369, 0.003], [0.655, 0, 0.0015, 0.338, 0.003],
], EDGE = [0.9092, 0.8872, 0.8632, 0.834, 0.7985, 0.7625, 0.7185, 0.665].map((v) => [v]); // how high it is where its side begins to turn down
// A smooth line through such a table
function along(list, x) {
  const t = Math.max(0, Math.min(list.length - 1.001, (x - FROM) / STEP)), i = Math.floor(t), k = t - i, of = (j) => list[j] ?? list[j < 0 ? 0 : list.length - 1].map((v, q) => 2 * v - list[j < 0 ? 1 : list.length - 2][q]);
  const [a, b, c, d] = [of(i - 1), of(i), of(i + 1), of(i + 2)];
  return b.map((v, q) => v + 0.5 * k * (c[q] - a[q] + k * (2 * a[q] - 5 * v + 4 * c[q] - d[q] + k * (3 * (v - c[q]) + d[q] - a[q]))));
}

// The outline of the body, from the middle to the side: its rear and its front edge, and where its side begins to turn down and where that ends, by x
const REAR = [[0, 1.04], [0.2574, 1.0284], [0.5148, 0.9475], [0.66, 0.845]], NOSE = [[0, 1.955], [0.1947, 1.9538], [0.3893, 1.9458], [0.65, 1.912]], LOW = [[0, 0.7245], [0.1947, 0.7245], [0.3893, 0.7242], [0.65, 0.723]];
const BEND = [[0.845, 0.66], [1.32, 0.665], [1.6, 0.66], [1.868, 0.65], [1.912, 0.65]], SIDE = [[0.843, 0.7323], [1.2893, 0.7232], [1.5744, 0.7049], [1.8128, 0.6865], [1.8706, 0.6805], [1.8976, 0.6691], [1.912, 0.6501]];
const ROUND = 0.024, LIFT = 0.16; // how deep the round front edge is, and how far the rear edge reaches forward that is lifted to the strip below the windscreen
const soft = (t) => { const k = clamp01(t); return k * k * (3 - 2 * k); };
// How far down the slope a place is, 0 above and 1 below. Its two folds are a little round.
const FOLD = 0.25, HARD = 0.4, slope = (u) => { const t = u + FOLD, full = 1 / (1 + 2 * FOLD - HARD), end = 1 + 2 * FOLD; return t <= 0 ? 0 : t >= end ? 1 : t < HARD ? (full * t * t) / (2 * HARD) : t > end - HARD ? 1 - (full * (end - t) ** 2) / (2 * HARD) : full * (t - HARD / 2); };

// How high the bonnet is without its round front edge
function top(x, z) {
  const [ridge, drop, crown, wide0, across] = along(PROFILE, x), [low] = along(EDGE, x), foot = wide0 + across, end = at(BEND, x);
  if (z <= wide0 + across / 2) return ridge + crown * (1 - (z / wide0) ** 2) - drop * slope((z - wide0) / across);
  // Beside the raised middle it goes on as it came, and falls off to the side more and more
  const fall = (-2 * crown) / wide0, far = end - foot, height = ridge - drop, d = z - foot;
  return height + crown * (1 - (foot / wide0) ** 2) * (1 - soft(d / far)) + fall * d + ((low - height - fall * far) / far ** 2) * Math.max(0, d) ** 2 + drop * (1 - slope((z - wide0) / across));
}

const NOZZLE = [1.176, 0.293]; // where the two nozzles for the windscreen stand

// Where the pieces are cut. By x, and from the middle to the side: shares of the raised middle, the slope with its two round folds, and shares of what lies beside it. coarse: for what one only sees with the bonnet open
const X = [0.9, 0.97, 1.04, 1.12, 1.2, 1.28, 1.36, 1.44, 1.52, 1.6, 1.67, 1.73, 1.79, 1.84, 1.885], COARSE = [0.97, 1.2, 1.44, 1.67, 1.84];
const lines = (coarse) => (x) => {
  const [, , , ridge, across] = along(PROFILE, x), foot = ridge + across, end = at(BEND, x);
  return coarse ? [ridge * 0.5, ridge, foot] : [ridge * 0.2, ridge * 0.4, ridge * 0.6, ridge * 0.8, ...[-FOLD, HARD - FOLD, 1 + FOLD - HARD, 1 + FOLD].map((u) => ridge + across * u), mix(foot, end, 0.3), mix(foot, end, 0.6)];
};
const DEEP = [1, 0.75, 0.52, 0.32, 0.15]; // the round front edge, by shares of its depth

// clip(piece, along): the part of a piece where along(point) is more than 0. base(x, z): how high the flat pieces of the body are there
export function bonnetOf({ clip, base }) {
  // The rear edge is never lower than the strip behind it
  const lift = (x, z) => { const x0 = at(REAR, z), t = clamp01((x - x0) / LIFT); return t < 1 ? Math.max(0, (base(x0 + 1e-5, z) ?? 0) - top(x0, z)) * (1 - t) ** 2 * (1 + 2 * t) : 0; };
  const sheet = (x, z) => top(x, z) + lift(x, z);
  // Where a place of the flat pieces goes, [x, y], up to the line where the side begins to turn down. The front edge is one bent line from the top to the lower edge, which stays where it is; in between it stands out a little.
  const place = (x, z) => {
    const nose = at(NOSE, z), u = 1 - (nose - x) / ROUND;
    if (u <= 0) return [x, sheet(x, z)];
    const x0 = nose - ROUND, y0 = sheet(x0, z), y3 = at(LOW, z), a = ROUND * 0.55, v = 1 - u, curve = (p0, p1, p2, p3) => v * v * v * p0 + 3 * v * v * u * p1 + 3 * v * u * u * p2 + u * u * u * p3;
    const out = 1 - soft((z - 0.39) / 0.26); // in the middle a lip hangs over the panel, towards the lamps it runs out
    return [curve(x0, x0 + a, nose + mix(0.0065, 0.0604, out), nose), curve(y0, y0 + ((y0 - sheet(x0 - 0.004, z)) / 0.004) * a, y3 + mix(0.012, -0.014, out), y3)];
  };
  // How far it moves there, and less and less beyond that line
  const shift = (x, side) => {
    const z = Math.abs(side), end = at(BEND, x), inside = Math.min(z, end), [px, py] = place(x, inside), low = base(x, inside);
    if (low === null) return [0, 0];
    const far = z > end ? 1 - soft((z - end) / Math.max(1e-4, at(SIDE, x) - end)) : 1;
    return [(px - x) * far, (py - low) * far];
  };
  // The edges and the inner sheet go up and down with the skin, but its round front edge does not roll them up
  const under = (x, side) => {
    const z = Math.abs(side), end = at(BEND, x), inside = Math.min(z, end), nose = at(NOSE, inside), back = Math.min(x, nose - ROUND), low = base(back, inside);
    return low === null ? 0 : (sheet(back, inside) - low) * soft((nose - x) / 0.01) * (z > end ? 1 - soft((z - end) / Math.max(1e-4, at(SIDE, x) - end)) : 1);
  };
  const moved = ([x, y, z], skin) => {
    if (!skin) return [x, y + under(x, z), z];
    if (Math.abs(z) < at(BEND, x) + 1e-5) return [...place(x, Math.abs(z)), z];
    const [dx, dy] = shift(x, z);
    return [x + dx, y + dy, z];
  };
  const D = 0.001, wayOn = (x, side) => {
    const z = Math.abs(side), nose = at(NOSE, z), end = at(BEND, x), [xa, xb, za, zb] = [x - D, Math.min(nose, x + D), Math.max(0, z - D), Math.min(end, z + D)], p = place(xa, z), q = place(xb, z), r = place(x, za), s = place(x, zb);
    const u = [(q[0] - p[0]) / (xb - xa), (q[1] - p[1]) / (xb - xa)], w = [(s[0] - r[0]) / (zb - za), (s[1] - r[1]) / (zb - za)];
    return unit([-u[1], u[0], (Math.sign(side) || 1) * (w[0] * u[1] - w[1] * u[0])]);
  };
  const bent = ([x, y, z], n, skin) => {
    if (skin && Math.abs(z) < at(BEND, x) + 1e-5) return wayOn(x, z);
    const [a, b, c, d] = skin ? [shift(x - D, z)[1], shift(x + D, z)[1], shift(x, z - D)[1], shift(x, z + D)[1]] : [under(x - D, z), under(x + D, z), under(x, z - D), under(x, z + D)];
    return unit([n[0] - (n[1] * (b - a)) / (2 * D), n[1], n[2] - (n[1] * (d - c)) / (2 * D)]);
  };
  // Everything that opens with the bonnet goes with it: it is cut along the same lines and bent
  const cuts = [X, COARSE].map((xs, i) => ({ xs, of: lines(i) }));
  return {
    high: (x, z) => base(x, Math.abs(z)) + shift(x, z)[1],
    *pieces(piece) {
      const skin = piece.mat === PAINT && Array.isArray(piece.n?.[0]) && piece.pts.every(([x, y, z], i) => piece.n[i][1] > 0.02 && Math.abs((base(x, Math.abs(z)) ?? 9) - y) < 6e-4), { xs, of } = cuts[piece.mat === PAINT ? 0 : 1];
      const split = (list, f) => list.flatMap((p) => { const v = p.pts.map(f); return v.every((d) => d > -1e-6) || v.every((d) => d < 1e-6) ? [p] : [clip(p, f), clip(p, (q) => -f(q))].filter(Boolean); });
      let list = xs.reduce((all, x) => split(all, (p) => p[0] - x), [piece]);
      list = list.flatMap((p) => {
        const x = p.pts.reduce((s, q) => s + q[0], 0) / p.pts.length, i = xs.findIndex((v) => v > x), a = i < 0 ? xs.at(-1) : i ? xs[i - 1] : 0.84, b = i < 0 ? 1.96 : xs[i], [from, to] = [of(a), of(b)];
        return from.reduce((all, z, k) => split(all, (q) => Math.abs(q[2]) - mix(z, to[k], (q[0] - a) / (b - a))), [p]);
      });
      if (skin) for (const d of DEEP) list = split(list, (p) => p[0] - at(NOSE, Math.abs(p[2])) + d * ROUND);
      for (const { pts, n, ...rest } of list) {
        // Two pieces that meet have worked out the same corner in two ways. Rounded, both have the same one, or one would see single dots of what lies below.
        const own = Array.isArray(n?.[0]), even = pts.map((p) => p.map((v) => Math.round(v * 1e6) / 1e6));
        yield { ...rest, pts: even.map((p) => moved(p, skin)), n: n && even.map((p, i) => bent(p, own ? n[i] : n, skin)) };
      }
    },
  };
}

// The nozzles for the windscreen: two small black blocks with round edges. They are bent with the bonnet, so they begin on the flat pieces
export function nozzles(pen, high) {
  const [x, z] = NOZZLE, y = high(x, z);
  pebble(pen, TRIM, (u, v, h) => [x + u, y + h, z + v], panel(-0.009, 0.009, -0.0062, 0.0062, 0.004, { n: 3 }), [[0, -0.002], [0, 0.0075], [0.0014, 0.0105], [0.0036, 0.0118]]);
}
