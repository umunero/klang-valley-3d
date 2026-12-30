// The outside of the Proton Saga of 1990 on the page that shows one car: what makes it look different from the car of 1985 that drives in the city. Only that page loads this.
// Places and sizes were measured in photos of one restored car, see docs/handover/saga.md. The body with its windows, doors and lids is built like that in the city, but along other lines: SHAPE below, and DOORS in sagasides.js.
// Places are [x, y, z] in metres from the middle between the axles, forward is +x, up is +y, the right side is +z.

import { BLINK, CHROME, DEEP, FINS, K, KNOWN, PAINT, SHADED, TRIM, TYRE, add, at, backwards, bowed, clamp01, cross, dot, mix, mix3, sagaPanel, soft, sub, unit } from './carshapes.js';
import { nozzles } from './sagabonnet.js';
import { AMBER, FRONT, GUM, HOLLOW, RUBBER, TIP, bumper, indicator, ridge, strip } from './sagabumper.js';
import { BOWLS, lamps } from './sagalamps.js';
import { BENDS, DOORS, sides, upTo } from './sagasides.js';
import { BACK, HEM, OPENS, REST, RIBBON, corner, isOpen, lidLines, tail } from './sagatail.js';
import { AHEAD, TURN, Twin, UP, bar, edge, flat, loft, moulding, panel, pebble, plane, spline, turned } from './shaping.js';

const SILVER = { hex: 0xaaafb7, kind: K.steel }, BARE = { hex: 0x8d9194, kind: K.metal };
// Paint without its shine and its metal: walls that go in. Little of the sky gets there, but the light of what is around them does
const HOLDER = { hex: 0x606466, kind: K.trim };
const MATTE = { hex: 0xffffff, kind: K.vinyl, tint: 1 };
const BADGE = { hex: 0x1a2350, kind: K.dark };
const cast = (hex) => ({ hex, kind: K.cast }), IRON = cast(0x5d5a57), DRUM = cast(0x3a3a3b), DARK = cast(0x3c3e41), PIPE = { hex: 0x747372, kind: K.vinyl }, TIN = { hex: 0x3e3f42, kind: K.vinyl }, SHEET = { hex: 0x74767b, kind: K.vinyl }, FLAP = { hex: 0x2f3239, kind: K.vinyl }; // the last four are below the car, where they mirror no sky

// ---------- what the shape of the body itself does differently ----------

// The fold of the side meets the edge of the front arch. There its line gets a place at each of the three bends that make the fold
function across(line) {
  const steps = [0.575, 0.6005, 0.6085], v = line.map(([x, y]) => (x > 0.9 && x < 1.1 ? DOORS.level(x, y) : 0));
  return line.flatMap((b, i) => [...steps.filter((s) => v[i - 1] && v[i - 1] < s && s < v[i]).map((s) => b.map((n, k) => mix(line[i - 1][k], n, (s - v[i - 1]) / (v[i] - v[i - 1])))), ...(steps.some((s) => Math.abs(s - v[i]) < 0.0035) ? [] : [b])]);
}
// Between the lamps the nose of the body is left out: there is the panel with its openings. Behind all below the boot lid is left out, see sagatail.js
// Behind the bars below the lamps it is grey paint in the shade
const SHADE = { ...SHADED, open: true };
const skin = (parts, r, c) => { if ((r < 4 && c < 4) || isOpen(r, c)) return null; const mat = KNOWN.saga.skin(parts, r, c); return mat === BLINK ? AMBER : r === 1 && mat === TRIM ? SHADE : mat; };
// The arches of the wheels are round lines through measured places. Their ends stay where the sill and the bumpers meet them. Around the front one the paint bulges out: softly at first,
// then from a crisp line on like a round lip, which stands nearly upright at the edge. The third number says how far out it is there, the fourth how wide all of it is, the fifth how wide the lip is.
const ARCHES = [
  [[0.886, 0.246], [0.9155, 0.338], [0.951, 0.4365], [0.973, 0.492], [0.9925, 0.546], [1.0026, 0.5768, 0.0012, 0.02, 0.01], [1.0139, 0.6005, 0.0038, 0.036, 0.018], [1.029, 0.6225, 0.008, 0.052, 0.027], [1.0481, 0.6385, 0.0135, 0.068, 0.035], [1.075, 0.65, 0.0205, 0.081, 0.041], [1.1135, 0.658, 0.027, 0.09, 0.045],
    [1.1714, 0.6612, 0.0315, 0.095, 0.047], [1.2294, 0.6618, 0.033, 0.095, 0.046], [1.2874, 0.661, 0.033, 0.095, 0.046], [1.3454, 0.6585, 0.033, 0.095, 0.045], [1.4035, 0.6545, 0.0325, 0.093, 0.044], [1.4422, 0.65, 0.0315, 0.088, 0.042], [1.481, 0.6418, 0.03, 0.079, 0.039], [1.5082, 0.6315, 0.0275, 0.069, 0.035],
    [1.5316, 0.6157, 0.0225, 0.056, 0.029], [1.5511, 0.5975, 0.0162, 0.042, 0.022], [1.5668, 0.5755, 0.0095, 0.027, 0.014], [1.5823, 0.5435, 0.0021, 0.0095, 0.005]],
  [[-0.722, 0.255], [-0.735, 0.31], [-0.749, 0.3612], [-0.7647, 0.4194], [-0.7765, 0.4581], [-0.7961, 0.5006], [-0.8157, 0.5325], [-0.8351, 0.554], [-0.8507, 0.5673], [-0.8701, 0.5775], [-0.8894, 0.5828], [-0.9127, 0.586], [-0.99, 0.5908], [-1.0674, 0.5947], [-1.1449, 0.598], [-1.2224, 0.6], REST],
].map((line) => across(spline(line.map(([x, y, out = 0, wide = 0, lip = 0]) => [x, y, out, wide, lip]), 2).map(([x, y, ...rest]) => [x, y, ...rest.map((v) => Math.max(0, v))])));
// At each place of such a line the way that leads away from the wheel
const awayOf = (line) => line.map((_, i) => { const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], w = unit([b[0] - a[0], b[1] - a[1], 0]), s = a[0] < b[0] ? 1 : -1; return [-w[1] * s, w[0] * s]; });
// The same for the lines of the net on the bulge. Near the fold of the side they turn into its direction: it runs on to the edge
const linesOf = (line) => awayOf(line).map((way, i) => { const [x, y] = line[i], v = DOORS.level(x, y), k = x > 0.9 && x < 1.1 ? soft(0.5, 0.572, v) * (1 - soft(0.612, 0.66, v)) : 0; return unit([mix(way[0], -1, k), mix(way[1], 0.0153, k), 0]); });
// The net of the body ends where the bulge begins, the rest is drawn in archesOf()
const arches = ARCHES.map((line) => { const way = linesOf(line); return line.map(([x, y, , wide], i) => [x + way[i][0] * wide, y + way[i][1] * wide, 0]); });
// The line right below the fold runs just where the round arch of the rear wheel is highest: the rear wing does without it.
const hind = BENDS.filter((v) => v !== 0.575);
// How the car of the photos stands, measured in eight of them at once: with its nose a little down, and lower than a wheel is high, because a tyre is flat where it touches the road
export const STANCE = { low: 0.0386, nose: 0.0092, flat: 0.027, room: 0.028 };
export const SHAPE = { ...DOORS, dressed: { hollow: HOLLOW }, ribbon: upTo(RIBBON), opens: OPENS, bumpers: [FRONT, BACK], skin, more: ({ rows }) => corner(rows), seams: lidLines, arches, well: 0.6605, gum: { ...GUM, open: true }, hind, hem: HEM, bowls: BOWLS };

// ---------- wheels ----------

// Places on a wheel: so far from its axle, at which angle, and so far out from the middle of its tyre
const hubOf = ({ axles, track, r }, i) => { const s = i % 2 ? -1 : 1, rear = i > 1 ? 1 : 0, o = [axles[rear], r, s * track[rear]]; return { s, rear, o, way: [0, 0, s], on: (far, turn, d) => [o[0] + Math.cos(turn) * far, o[1] + Math.sin(turn) * far, o[2] + s * d] }; };
const WALL = [[0.0655, 0.1775], [0.0712, 0.1868], [0.0757, 0.202], [0.0775, 0.221], [0.0766, 0.24], [0.0728, 0.2565], [0.066, 0.2702], [0.0565, 0.2803], [0.0455, 0.2862]];
const SLOTS = 33, BAND = 0.0172, TILT = [-13, 9, -26, 31]; // how far the band across each cover is turned, in degrees

function wheels(out, spec, BONE) {
  for (let i = 0; i < 4; i++) {
    const hub = hubOf(spec, i), { s, rear, o, way, on } = hub, pen = out.part(BONE.wheel + i);
    // The tyre, from its inner bead over the tread to the outer one
    turned(pen, TYRE, o, way, [...WALL.filter((_, k) => k % 2 === 0).map(([d, r]) => [-d, r]), [-0.03, 0.2886], [-0.01, 0.289], [0.01, 0.289], [0.03, 0.2886], ...backwards(WALL)], 48, 0);
    cover(pen, hub, (TILT[i] * Math.PI) / 180);
    // Its inner side: the rim, and in it the brake
    out.dim = ([x, y, z]) => mix(0.35, 0.72, clamp01((0.078 - Math.abs(Math.abs(z) - Math.abs(o[2]))) / 0.09));
    turned(pen, DARK, o, way, [[0.031, 0.11], [0.03, 0.135], [0.02, 0.153], [-0.012, 0.1575], [-0.05, 0.1665], [-0.0665, 0.1725], [-0.0725, 0.181], [-0.0705, 0.1838], [-0.062, 0.1775]], 32, 0);
    if (rear) turned(pen, DRUM, o, way, [[-0.07, 0.03], [-0.04, 0.036], [-0.0285, 0.045], [-0.0285, 0.114], [-0.022, 0.119, 1], [-0.022, 0.1255, 1], [0.03, 0.128]], 28, true);
    else {
      turned(pen, IRON, o, way, [[-0.07, 0.022], [-0.05, 0.032], [-0.03, 0.04], [-0.024, 0.064], [-0.013, 0.07, 1], [-0.013, 0.115, 1], [0.004, 0.115, 1]], 28, true);
      turned(pen, DRUM, o, way, [[0.004, 0.115], [0.004, 0.07, 1], [0.03, 0.07]], 28, 0);
    }
    out.dim = null;
  }
}

// The cover of silver plastic: a round ring, a slope behind it, 33 slots with thin ribs, and a smooth lid with a shallow band across it that ends in one dark notch
function cover(pen, { s, o, way, on }, tilt) {
  const lathe = (mat, line, n = 66) => turned(pen, mat, o, way, line, n, 0), R = 0.1455, step = TURN / SLOTS;
  lathe(SILVER, [[0.055, 0.1812], [0.0635, 0.1812], [0.0685, 0.1797], [0.0705, 0.177], [0.0702, 0.1742], [0.068, 0.1722], [0.0615, 0.1692], [0.0545, 0.1662], [0.0465, 0.162]].map(([d, r]) => [d, r]));
  // The floor of the slots, and the edge of the lid that comes up from it
  const dark = { ...DEEP, hex: 0x141517 }, floor = 0.0455, turn = (k) => tilt * s + k * step;
  for (let k = 0; k < 66; k++) { const [a, b] = [k, k + 1].map((q) => (q * TURN) / 66); pen.look(dark, [on(0.163, a, floor), on(0.163, b, floor), on(R - 0.001, b, floor), on(R - 0.001, a, floor)], way, Array(4).fill([0.35, 0])); }
  const dome = (r) => 0.077 - 0.0062 * (r / R) ** 2;
  lathe(SILVER, [[0.045, R], [0.0675, R], [0.0695, 0.1447], [dome(0.143), 0.1428], [dome(0.139), 0.139]]);
  // The ribs. Where the band ends there is none
  for (let k = 0; k < SLOTS; k++) {
    const t = turn(k + 0.5), away = Math.abs(((t - tilt * s + Math.PI * 3) % TURN) - Math.PI);
    if (away < 0.125) continue;
    const side = [-Math.sin(t), Math.cos(t), 0], p = (r, d, w) => add(on(r, t, d), side, w), [w0, w1] = [0.0021, 0.0026];
    pen.look(SILVER, [p(R - 0.0005, 0.0645, -w0), p(0.1705, 0.0655, -w1), p(0.1705, 0.0655, w1), p(R - 0.0005, 0.0645, w0)], way);
    for (const e of [-1, 1]) pen.look(SILVER, [p(R - 0.0005, 0.0645, e * w0), p(0.1705, 0.0655, e * w1), p(0.1625, floor, e * w1), p(R - 0.0005, floor, e * w0)], side.map((v) => v * e));
  }
  // The lid: rows beside the band, each as long as the round lid is there. a: along the band, b: across it
  const [c, q] = [Math.cos(tilt), Math.sin(tilt)], lid = 0.1405, place = (a, b, d) => { const r = Math.hypot(a, b); return add(add(o, [c * s * a - q * s * b, q * a + c * b, 0]), way, dome(r) + d); };
  const long = (b) => Math.sqrt(Math.max(0, lid * lid - b * b)), rows = (list, n, deep, end = null) => loft(pen, SILVER, list.map((b) => Array.from({ length: n + 1 }, (_, i) => place(mix(-long(b), end ?? long(b), i / n), b, deep(b)))), { closed: false, out: way });
  for (const e of [-1, 1]) rows([BAND + 0.0012, 0.03, 0.055, 0.08, 0.105, 0.125, 0.136, 0.1403].map((b) => b * e), 14, () => 0);
  const notch = 0.118, low = -0.0016;
  rows([-BAND, -0.008, 0.008, BAND], 12, () => low, notch);
  for (const e of [-1, 1]) loft(pen, SILVER, [[BAND + 0.0012, 0], [BAND, low]].map(([b, d]) => Array.from({ length: 9 }, (_, i) => place(mix(-long(b), long(b), i / 8), b * e, d))), { closed: false, out: way });
  // The notch: its floor, and the walls around it
  const deep = -0.02, box = (a, b, d) => { const p = place(a, b, d); return p; };
  pen.look(dark, [box(notch, -BAND, deep), box(0.152, -BAND, deep), box(0.152, BAND, deep), box(notch, BAND, deep)], way, Array(4).fill([0.45, 0]));
  pen.look(dark, [box(notch, -BAND, low), box(notch, BAND, low), box(notch, BAND, deep), box(notch, -BAND, deep)], sub(box(0.2, 0, 0), box(notch, 0, 0)), [[0.2, 0], [0.2, 0], [0.45, 0], [0.45, 0]]);
  for (const e of [-1, 1]) pen.look(dark, [box(notch, e * BAND, 0), box(0.144, e * BAND, 0), box(0.144, e * BAND, deep), box(notch, e * BAND, deep)], sub(box(notch, 0, 0), box(notch, e * BAND, 0)), [[0.2, 0], [0.2, 0], [0.45, 0], [0.45, 0]]);
}

// ---------- strips of rubber, and the bright edges of the sheet metal ----------

// An edge of the sheet metal that catches the light
const lip = (high, out) => [[0, -0.004], [0, 0.6], [0.06, 0.88], [0.16, 1], [0.3, 0.95], [0.6, 0.62], [0.88, 0.24], [1, -0.004]].map(([v, h]) => [v * high, h === -0.004 ? h : h * out]);

// The middle of the strips and how high they are, by x: one line from the rear door to the front bumper
const LINE = [[-1.38, 0.5622], [-0.763, 0.5505], [-0.142, 0.54], [0.408, 0.5288], [0.857, 0.5232], [0.98, 0.5216], [1.61, 0.508]], HIGH = [[-1.38, 0.035], [-0.76, 0.037], [0.857, 0.041]];
function strips({ out, side, BONE, paint }) {
  const D = 0.012, frame = (x, y) => { const o = side([x, y]), up = unit(sub(side([x, y + D]), side([x, y - D]))); return { o, up, out: unit(cross(unit(sub(side([x + D, y]), side([x - D, y]))), up)) }; };
  const line = (x0, x1, y, step = 0.12) => { const n = Math.max(1, Math.round((x1 - x0) / step)); return Array.from({ length: n + 1 }, (_, i) => { const x = mix(x0, x1, i / n); return frame(x, y(x)); }); };
  for (const [bone, x0, x1, lean, b0, b1] of [[BONE.door + 2, -0.756, -0.1795, [-0.55, 0.05], -0.784, -0.164], [BONE.door, -0.141, 0.848, [0, 0.16], -0.149, 0.8535], [BONE.body, 0.8705, 0.971, [0, 0.33], 0.8655, 0.982]]) {
    const pen = new Twin(out, bone, bone === BONE.body ? bone : bone + 1), places = line(x0, x1, (x) => at(LINE, x)), xs = places.map(({ o }) => o[0]);
    out.dim = () => 0;
    moulding(pen, GUM, places, (i) => strip(at(HIGH, xs[i])), { of: ridge, lean });
    out.dim = paint;
    moulding(pen, PAINT, line(b0, b1, (x) => at(LINE, x) + at(HIGH, x) / 2 + 0.0022), lip(0.0132, 0.0098), { ends: [0.0008, 0.0008] });
  }
  // The same edge right below the doors, on the sill, and on in front of them
  const low = (x) => at([[-0.716, 0.2895], [-0.163, 0.2815], [0.41, 0.2738], [0.9, 0.2735]], x), sill = new Twin(out, BONE.body);
  for (const [x0, x1] of [[-0.717, 0.8055], [0.8135, 0.8895]]) moulding(sill, PAINT, line(x0, x1, low), lip(0.0145, 0.0125), { ends: [0.0008, 0.0008] });
}

// How far out the bulge is, so far from the edge of the arch. The lip goes straight at first, then round
const bulge = ([, , high, wide, lip], d) => {
  const low = (q) => (wide ? high * Math.max(0, 1 - q / wide) ** 2 : high), t = 1 - d / lip;
  return d < lip ? mix(low(lip), high, 1.19 * (t - Math.max(0, t - 0.6) ** 2)) : low(d);
};
// The side of the car, but in front of the front wheel that of the wing also where the bumper lies before it
const wingOf = (side) => ([x, y]) => (x > 1.4 && y < 0.549 ? [x, y, side([x, 0.549])[2]] : side([x, y]));
// The edge of the front arch in front of the wheel, by height, and how far out the lip around it stands beside it
const archAt = (y) => { const l = ARCHES[0], k = l.findIndex((p) => p[0] > 1.5 && p[1] <= y), i = k < 0 ? l.length - 1 : k, [a, b] = [l[i - 1], l[i]]; return mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])); };
const swell = (x, y) => {
  let near = 1, high = 0;
  for (let i = 1; i < ARCHES[0].length; i++) {
    const [a, b] = [ARCHES[0][i - 1], ARCHES[0][i]], [u, v] = [b[0] - a[0], b[1] - a[1]], t = clamp01(((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v)), d = Math.hypot(x - a[0] - u * t, y - a[1] - v * t);
    if (d < near) [near, high] = [d, bulge(a.map((p, k) => mix(p, b[k], t)), d)];
  }
  return high;
};
// Above the front wheel the paint bulges out to the edge of the arch. All edges are rolled in, to the black sheet around the wheel
function archesOf({ out, side, look, BONE, paint }) {
  const pen = new Twin(out, BONE.body), wing = wingOf(side);
  ARCHES.forEach((line, k) => {
    const away = awayOf(line), way = linesOf(line), last = line.length - 1;
    // So far from the edge are the places on each line. It begins a little below the paint around it, or there would be a hair of light between them. Two are beside the crisp line: between them the light changes
    const far = line.map(([, , , wide, lip]) => (k ? [0] : [wide * 1.04, wide, mix(wide, lip, 0.5), lip * 1.13, lip * 0.87, lip * 0.58, lip * 0.32, lip * 0.12, 0])), high = far.map((list, r) => list.map((d) => bulge(line[r], d)));
    const net = far.map((list, r) => list.map((d, i) => add(wing([line[r][0] + way[r][0] * d, line[r][1] + way[r][1] * d]), [0, 0, 1], i || k ? high[r][i] : -0.0008 * clamp01(line[r][3] / 0.01))));
    // The paint there looks as the side does, and up the slope of the bulge too
    const seen = (r, i) => {
      const o = look(net[r][i]), [u, v] = way[r], [a, b] = [Math.max(0, r - 1), Math.min(last, r + 1)], x = net[b][i][0] - net[a][i][0], y = net[b][i][1] - net[a][i][1], rise = high[b][i] - high[a][i], e = 1e-5, fall = k ? 0 : (bulge(line[r], far[r][i] + e) - high[r][i]) / e, all = u * y - v * x;
      return line[r][3] ? unit([o[0] / o[2] - (fall * y - v * rise) / all, o[1] / o[2] - (u * rise - fall * x) / all, 1]) : o;
    };
    out.dim = paint;
    if (!k) loft(pen, PAINT, net, { closed: false, out: [0, 0, 1], seen });
    const rolled = net.map((ring, r) => [[0, 0], [0.0022, 0.001], [0.0038, 0.0038], [0.0038, 0.014]].map(([d, z]) => { const o = ring.at(-1); return [o[0] - away[r][0] * d, o[1] - away[r][1] * d, o[2] - z]; })), turn = (r, i) => { const o = seen(r, far[r].length - 1); return unit([0, 1, 2].map((q) => mix(o[q], [-away[r][0], -away[r][1], 0][q], [0, 0.5, 1, 1][i]))); };
    loft(pen, PAINT, rolled.map((ring) => ring.slice(0, 3)), { closed: false, out: [0, 0, 1], seen: turn });
    out.dim = () => 0.5;
    loft(pen, SHADED, rolled.map((ring) => ring.slice(2)), { closed: false, out: [0, -1, 0], seen: (r) => turn(r, 3) });
  });
}

// ---------- the front ----------

// The panel between the lamps: the plane of the city's car, but down at its feet it turns back a little
const face = (z, y, out = 0) => { const low = Math.max(0, 0.605 - y); return low ? add(sagaPanel(z, 0.605, out), [low * 0.504 - 10.5 * low * low, -low, 0]) : sagaPanel(z, y, out); };
// The outer face of the bars below the lamps, from the middle of the car around the corner to the wheel
const NOSE = [[2.046, 0], [2.0435, 0.2], [2.0395, 0.335], [2.0385, 0.3665], [2.0365, 0.395], [2.026, 0.445], [2.013, 0.502], [1.9925, 0.62], [1.985, 0.655], [1.9785, 0.6755], [1.97, 0.689], [1.957, 0.6985], [1.94, 0.7065], [1.916, 0.7145], [1.893, 0.7205], [1.812, 0.7312], [1.7, 0.7472], [1.621, 0.7582], [1.57, 0.7632]];

function front(out, { rows, BONE, paint }) {
  const pen = new Twin(out, BONE.body), LOW = 0.553, foot = 0.588;
  // The opening, from its foot beside the middle leg over its top to its foot beside the lamp
  const hole = [[0.0107, 0.557], [0.0107, 0.574], [0.0107, 0.5895], [0.0148, 0.597], [0.0205, 0.604], [0.028, 0.6118], [0.0358, 0.619], [0.0432, 0.6255], [0.0514, 0.6302], [0.062, 0.632], [0.11, 0.632], [0.17, 0.632], [0.23, 0.632], [0.29, 0.632], [0.317, 0.632], [0.3275, 0.631], [0.335, 0.6275], [0.3387, 0.6215], [0.3402, 0.6135], [0.3415, 0.6005], [0.343, foot]];
  const border = [[0, 0.557], [0, 0.574], [0, 0.5895], [0, 0.605], [0, 0.62], [0, 0.638], [0, 0.658], [0, 0.678], [0, 0.698], [0, 0.7225], [0.075, 0.7225], [0.15, 0.7225], [0.225, 0.7225], [0.295, 0.7225], [0.335, 0.7225], [0.3705, 0.7225], [0.3705, 0.7], [0.3692, 0.672], [0.368, 0.645], [0.3667, 0.616], [0.3654, foot]];
  const n = hole.length, away = hole.map((p, i) => { const [a, b] = [hole[Math.max(0, i - 1)], hole[Math.min(n - 1, i + 1)]], w = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...w); return [-w[1] / l, w[0] / l]; }); // away from the opening
  const wide = at.bind(null, [[0, 0.003], [3, 0.004], [8, 0.007], [10, 0.034], [13, 0.034], [15, 0.018], [17, 0.012], [20, 0.011]]), sink = at.bind(null, [[0, 0.003], [3, 0.004], [8, 0.006], [10, 0.013], [13, 0.013], [15, 0.009], [17, 0.007], [20, 0.006]]);
  const BEND = [[1, 0], [0.68, 0.02], [0.42, 0.12], [0.22, 0.34], [0.08, 0.66], [0, 1]], lines = [border.map(([z, y]) => face(z, y)), border.map(([z, y], k) => { const [hz, hy] = hole[k], [a, b] = away[k], w = wide(k), q = [hz + a * w, hy + b * w]; return face(mix(z, q[0], 0.5), mix(y, q[1], 0.5)); })];
  for (const [f, g] of BEND) lines.push(hole.map(([z, y], k) => face(z + away[k][0] * wide(k) * f, y + away[k][1] * wide(k) * f, -sink(k) * g)));
  out.dim = paint;
  loft(pen, PAINT, lines, { closed: false, out: AHEAD });
  // Its walls go in: first in the colour of the car, then black
  const wall = (deep) => hole.map(([z, y], k) => add(face(z, y, -sink(k)), [-deep, 0, 0])), shade = (a, b) => { let k = 0; out.dim = () => (k++ < n ? a : b); };
  shade(0, 0.25);
  loft(pen, MATTE, [wall(0), wall(0.03)], { closed: false, out: AHEAD, inside: false });
  shade(0.75, 0.95);
  loft(pen, DEEP, [wall(0.03), hole.map(([z, y], k) => [1.968, y, z])], { closed: false, out: AHEAD });
  // The edges beside the lamp and at the foot
  const outer = border.slice(15);
  out.dim = null;
  for (let k = 1; k < outer.length; k++) {
    // Further in they stay below the painted edge that one sees when the bonnet is open
    const [near, middle, back] = [[0, 1], [0.03, 0.709], [0.06, 0.652]].map(([deep, top]) => [outer[k - 1], outer[k]].map(([z, y]) => { const p = face(z, y); return [p[0] - deep, Math.min(p[1], top), z]; }));
    pen.look(MATTE, [...near, ...backwards(middle)], [0, 0, 1], [[0, 0], [0, 0], [0.08, 0], [0.08, 0]]);
    pen.look(DEEP, [...middle, ...backwards(back)], [0, 0, 1], [[0.75, 0], [0.75, 0], [0.95, 0], [0.95, 0]]);
  }
  pen.look(DEEP, [face(0.343, foot, -0.006), face(0.3654, foot), add(face(0.3654, foot), [-0.03, 0, 0]), add(face(0.343, foot), [-0.03, 0, 0])], [0, -1, 0], Array(4).fill([0.8, 0]));

  // What is behind it: black down to the bumper and beside the lamps, a floor, the radiator
  const on = (r, z) => { const [a, b] = [rows[r][1], rows[r][2]], [c] = rows[r]; return z < a[2] ? mix3(c, a, z / a[2]) : mix3(a, b, (z - a[2]) / (b[2] - a[2])); }, part = (r, t, z) => mix3(on(r, z), on(r + 1, z), t), END = 0.349, SIDE = rows[0][2][2];
  const share = (LOW - rows[0][0][1]) / (rows[1][0][1] - rows[0][0][1]), pane = (mat, pts, way, shades) => pen.look(mat, pts, way, shades.map((v) => [v, 0]));
  for (const [z0, z1] of [[0, 0.195], [0.195, END]]) {
    pane(DEEP, [part(0, 0, z0), part(0, 0, z1), part(0, share, z1), part(0, share, z0)], AHEAD, [0.45, 0.45, 0.45, 0.45]);
    pane(DEEP, [part(0, share, z0), part(0, share, z1), [1.968, LOW, z1], [1.968, LOW, z0]], UP, [0.55, 0.55, 0.95, 0.95]);
    pen.look(FINS, [[1.968, LOW - 0.004, z0], [1.968, LOW - 0.004, z1], [1.968, 0.66, z1], [1.968, 0.66, z0]], AHEAD, [[LOW, z0], [LOW, z1], [0.66, z1], [0.66, z0]]); // its flat tubes stand upright
  }
  pane(DEEP, [part(0, share, END), [1.968, LOW, END], [1.968, 0.66, END], part(2, 0.45, END)], [0, 0, -1], [0.6, 0.95, 0.95, 0.7]);
  pen.look(TRIM, [face(0.3705, 0.7225), on(3, 0.3705), on(3, SIDE)], UP);

  // Three thin bars from wall to wall, and two struts behind them
  const inner = (y) => at([[0.5895, 0.012], [0.597, 0.016], [0.604, 0.0217], [0.6118, 0.0292]], y), grid = (z) => sagaPanel(z, 0.6)[0] - 0.024;
  out.dim = paint;
  for (const y of [0.57, 0.5886, 0.6072]) bar(pen, PAINT, [inner(y), 0.08, 0.16, 0.24, 0.3405].map((z) => [grid(z), y, z]), 0.0026, { n: 6 });
  out.dim = () => 0.1;
  for (const z of [0.1245, 0.2305]) bar(pen, SHADED, [[1.992, LOW, z], [1.992, 0.634, z]], 0.0015, { n: 4 });

  // At their outer end the bars of the grille are held by an upright plate. From it a flat tab goes to the middle bar below the lamp
  out.dim = paint;
  bar(pen, PAINT, [[grid(0.3425) + 0.0015, 0.5485, 0.3425], [grid(0.3425) + 0.0015, 0.604, 0.3425]], 0.0019, { n: 4 });
  pebble(pen, PAINT, (u, v, h) => [2.0265 + h, 0.5685 + v, 0.3548 + u], [[-0.011, -0.0042], [0.013, -0.0026], [0.013, 0.0026], [-0.011, 0.0042]], [[0, -0.003], [0, 0], [0.001, 0.0012]]);
  // Beside the middle leg, on the right side only, a grey plate with a screw holds the grille
  const one = out.part(BONE.body);
  pebble(one, HOLDER, (u, v, h) => [1.999 + h, 0.5675 + v, 0.0405 + u], panel(-0.0145, 0.0145, -0.0165, 0.0165, 0.002, { n: 1 }), [[0, -0.004], [0, 0]]);
  turned(one, SILVER, [1.999, 0.565, 0.034], AHEAD, [[0, 0.0046], [0.0016, 0.0046], [0.0024, 0.0036]], 10, 1);
  // The emblem without its picture: a shield of chrome with a ridge, and in it a round field of dark blue
  const crest = (z, y, h) => sagaPanel(z, y, h);
  out.dim = null;
  const shield = (g, h) => [[0, 0.595 - g * 1.6, h], [0.0445 + g, 0.682, h], [0, 0.719 + g, h]];
  pen.look(DEEP, shield(0.0022, 0.0006).map((p) => crest(...p)), AHEAD, Array(3).fill([0.9, 0]));
  const [low, right, top] = shield(0, 0.001), [low1, right1, top1] = [[0, 0.6085, 0.0078], [0.0385, 0.6815, 0.0078], [0, 0.7135, 0.0078]], peak = [0, 0.662, 0.0112];
  for (const ring of [[low, right, right1, low1], [right, top, top1, right1], [low1, right1, peak], [right1, top1, peak]]) pen.look(CHROME, ring.map((p) => crest(...p)), AHEAD);
  const field = (r, h, n = 24) => Array.from({ length: n }, (_, i) => { const t = (i / n) * TURN; return crest(r * Math.sin(t), 0.6822 + r * 0.93 * Math.cos(t), h); });
  loft(one, CHROME, [field(0.0272, 0.004), field(0.0272, 0.0118), field(0.0262, 0.0128), field(0.0252, 0.0118)], { out: AHEAD });
  one.look(BADGE, field(0.0254, 0.012), AHEAD);
}

// The bars below the lamps: thin in front, with grey metal in the shade behind them. On the wing they are flat ribs on a grey ground, rise a little to the rear and end at the edge of the wheel arch. Between two of them sits the small indicator.
function ribs(out, { rows, side, BONE, paint }) {
  // From the lowest on: at which place of NOSE each begins, its lower and upper edge in front, and those on the wing by x
  const BARS = [
    [0, 0.5447, 0.5507, [[1.59, 0.5545, 0.5625], [1.75, 0.552, 0.5605], [1.86, 0.5505, 0.558]]],
    [3, 0.5625, 0.5685, [[1.59, 0.576, 0.5845], [1.75, 0.572, 0.5805], [1.86, 0.5685, 0.577]]],
    [3, 0.5797, 0.5895, [[1.59, 0.5935, 0.5985], [1.75, 0.5875, 0.593], [1.86, 0.585, 0.5905]]],
  ];
  const pen = new Twin(out, BONE.body), wing = wingOf(side), skinAt = (x, y, d) => add(wing([x, y]), [0, 0, swell(x, y) + d]), high = (table, k, x) => at(table.map((r) => [r[0], r[k]]), x);
  const bend = NOSE.findIndex(([x]) => x < 1.9) + 1, INWARDS = backwards(NOSE); // from there on they lie on the wing
  out.dim = paint;
  for (const [first, a0, a1, rise] of BARS) {
    const end = archAt(high(rise, 1, 1.57) + 0.0045), xs = [...NOSE.slice(first, bend).map(([x]) => x), 1.82, 1.74, 1.66, 1.606, 1.587, ...(end < 1.57 ? [1.573] : []), end];
    const places = xs.map((x, i) => {
      const s = clamp01((1.978 - x) / 0.112), y0 = mix(a0, high(rise, 1, x), s), y1 = mix(a1, high(rise, 2, x), s), y = (y0 + y1) / 2, beside = soft(1.93, 1.8, x);
      return { o: [x, y, mix(i + first < bend ? NOSE[i + first][1] : at(INWARDS, x), beside ? skinAt(x, y, 0.0055)[2] : 0, beside)], s, half: (y1 - y0) / 2 };
    });
    places.forEach((q, i) => { const [a, b] = [places[Math.max(0, i - 1)], places[Math.min(places.length - 1, i + 1)]], w = unit([b.o[0] - a.o[0], 0, b.o[2] - a.o[2]]); q.up = UP; q.out = first + i ? [w[2], 0, -w[0]] : AHEAD; });
    moulding(pen, PAINT, places, (i) => { const { s, half } = places[i], r = mix(0.0022, 0.0018, s), foot = mix(-0.02, -0.008, s); return [[-half, foot], [-half, -r], [-half + r * 0.3, -r * 0.3], [-half + r, 0], [half - r, 0], [half - r * 0.3, -r * 0.3], [half, -r], [half, foot]]; }, { ends: [first ? 0.001 : 0, 0.001], lean: [0, 0.5] });
    if (!first) { out.dim = null; moulding(pen, TRIM, places, (i) => [[0.5415 - places[i].o[1], 0.001], [0.001 - places[i].half, -0.0012]], { ends: [0, 0], lean: [0, 0.5] }); out.dim = paint; } // the dark gap above the bumper. Its foot comes forward, over the grey sheet at the corner
  }
  // Between them one sees grey sheet metal on the wing, darkest below a bar. Below the edge of the wing it is black
  const line = (k, i, d) => (x) => high(BARS[k][3], i, x) + d, EDGE = [[1.555, 0.602], [1.6, 0.6005], [1.71, 0.598], [1.75, 0.5958], [1.8, 0.595], [1.86, 0.5935], [1.9, 0.5905], [1.92, 0.5895]], DIM = 0.12;
  const sheet = (mat, lines) => { const list = lines.flat(); let k = 0; out.dim = mat === TRIM ? null : () => list[k++].dim; loft(pen, mat, lines.map((l) => l.map((q) => q.p)), { closed: false, out: [0.3, 0, 1] }); };
  for (const [low, top, mat, d0, d1] of [[line(0, 2, -0.001), line(1, 1, 0.001), SHADED, 0.4, 0.62], [line(1, 2, -0.001), line(2, 1, 0.001), SHADED, 0.45, 0.62], [line(2, 2, -0.001), (x) => at(EDGE, x), TRIM]]) {
    sheet(mat, [low, top].map((h, j) => Array.from({ length: 13 }, (_, i) => { const x = mix(archAt(h(1.57)) + 0.001, 1.704 + ((h(1.7) - 0.527) / 0.061) * 0.207, (i / 12) ** 1.5); return { p: skinAt(x, h(x), 0.0008), dim: mix(j ? d1 : d0, DIM, soft(1.74, 1.88, x)) }; })));
  }
  out.dim = null;
  // Along their rear edge the lamps have a strip of rubber
  bar(pen, RUBBER, [rows[3][6], mix3(rows[3][6], rows[2][6], 0.5), rows[2][6]].map((p) => add(p, [-0.0035, 0, 0.0006])), 0.0042, { n: 6, ends: true });
  // The indicator between them
  const lamp = plane(skinAt(1.654, 0.574, 0.0014), sub(side([1.7, 0.574]), side([1.6, 0.574])), UP), glass = panel(-0.0335, 0.0335, -0.0142, 0.0142, 0.005);
  pebble(pen, RUBBER, lamp, panel(-0.0355, 0.0355, -0.0162, 0.0162, 0.006), [[0, -0.003], [0, 0.0062], [0.002, 0.007]], { lid: false });
  indicator(out, BONE.body, lamp, glass, [[0, 0.004], [0, 0.0085], ...edge(0.0035, 0.0125)], 1);
}
// ---------- the roof, the windows, and below the car ----------

function trims(out, { rows, side, skin: { above }, BONE, paint }) {
  const twin = new Twin(out, BONE.body);
  // Around the windscreen and the rear window a thin bright strip lies on the outer edge of the black rubber, right beside the paint, but not along the lower edge
  for (const [low, high] of [[8, 13], [24, 20]]) {
    const a = rows[low], b = rows[high], list = rows.slice(Math.min(low, high) + 1, Math.max(low, high)).map((r) => r[3]), n = unit(cross(sub(b[0], a[0]), [0, 0, 1])), up = n[1] < 0 ? n.map((v) => -v) : n;
    const half = bowed([b[0], b[1], b[2], b[3], ...(low < high ? backwards(list) : list), a[3], a[2], a[1], a[0]], SHAPE.tight[0]).slice(0, -6), middle = mix3(a[0], b[0], 0.5);
    const places = half.map((p, i) => { const w = unit(sub(half[Math.min(half.length - 1, i + 1)], half[Math.max(0, i - 1)])), q = unit(cross(up, w)); return { o: p, up: dot(q, sub(middle, p)) < 0 ? q : q.map((v) => -v), out: up }; });
    moulding(twin, CHROME, places, [[-0.0074, -0.004], [-0.0072, -0.0006], [-0.0058, 0.0008], [-0.0034, 0.0014], [-0.001, 0.001], [0.0002, 0.0001]], { ends: [0, 0.001] });
  }
  // The aerial on the front edge of the roof, on the right side only, leans to the middle of the car
  const pen = out.part(BONE.body), x = 0.128, z = 0.45, root = [x, above(x, z), z], tip = [-0.602, 1.816, 0.155], way = unit(sub(tip, root));
  out.dim = () => 0;
  turned(pen, RUBBER, add(root, UP, -0.003), UP, [[0, 0.0145], [0.0045, 0.0145], [0.008, 0.0118], [0.0095, 0.0068, 1], [0.013, 0.0068], [0.0175, 0.0045]], 14, 1);
  bar(pen, BARE, [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1].map((t) => add(add(mix3(add(root, UP, 0.011), tip, t), UP, 0.03 * Math.sin(t * Math.PI)), way, 0)), (i) => mix(0.0024, 0.0013, i / 7), { n: 6, ends: true });
  return pen;
}

function below(out, { BONE }) {
  const twin = new Twin(out, BONE.body);
  // The mud flaps: sheets of rubber behind the wheels. line: where each hangs, from above to below. wide: from where to where it goes, above and below
  out.dim = () => 0;
  for (const [line, wide, thick] of [[[[-1.303, 0.585], [-1.351, 0.512], [-1.404, 0.425], [-1.426, 0.345], [-1.438, 0.28], [-1.455, 0.208]], [[0.555, 0.781], [0.567, 0.771]], 0.006], [[[0.927, 0.41], [0.915, 0.33], [0.9, 0.25], [0.888, 0.178]], [[0.56, 0.745], [0.565, 0.738]], 0.005]]) {
    const n = line.length - 1, rows = spline(line, 2).map(([x, y], i, all) => { const [a, b] = [all[Math.max(0, i - 1)], all[Math.min(all.length - 1, i + 1)]], w = unit([b[0] - a[0], b[1] - a[1], 0]); return { p: [x, y, 0], out: [w[1], -w[0], 0], t: i / (n * 2) }; });
    const rings = rows.map(({ p, out: way, t }, i) => { const [z0, z1] = [0, 1].map((k) => mix(wide[0][k], wide[1][k], t)), round = i === rows.length - 1 ? 0.02 : i === rows.length - 2 ? 0.004 : 0, [a, b] = [z0 + round, z1 - round]; return [[a, thick / 2], [mix(a, b, 0.5), thick / 2], [b, thick / 2], [b + 0.0015, 0], [b, -thick / 2], [mix(a, b, 0.5), -thick / 2], [a, -thick / 2], [a - 0.0015, 0]].map(([z, h]) => add([p[0], p[1], z], way, h)); });
    const last = rings.at(-1), end = [...last].map((p) => { const m = mix3(last[0], last[4], 0.5); return [mix(p[0], m[0], 1) + 0, m[1] - 0.004, mix(p[2], m[2], 0.06)]; });
    loft(twin, FLAP, [...rings, end]);
  }
  // The exhaust, on the right side: a round silencer behind the axle, a thin pipe that comes out of the lower half of its end, goes up and has a bend, and a bright end
  const pen = out.part(BONE.body), tip = [-1.9777, 0.3471, 0.439], way = unit([-1, -0.045, 0.004]), drum = unit([-1, 0.158, 0]);
  out.dim = ([x, y, z], [, up]) => 0.4 + 0.35 * soft(0.27, 0.43, y) + 0.12 * up - 0.12 * soft(0.47, 0.52, z);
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
  for (const [x0, x1, y0, y1, z0, z1, faces] of [[1.255, 1.5, 0.515, 0.655, 0.419, 0.548, 'xXyZ'], [1.3, 1.46, 0.6, 0.655, 0.548, 0.618, 'xXyZ'], [1.42, 1.52, 0.578, 0.655, -0.475, -0.419, 'xXyz'], [1.52, 1.578, 0.545, 0.62, -0.58, -0.419, 'xXyz'], [1.571, 1.695, 0.43, 0.66, 0.419, 0.614, 'xyZ']]) pen.box(TRIM, x0, x1, y0, y1, z0, z1, faces);
  // Dark things below the car: behind the bumper the round bottom of the tank, the axle of the rear wheels with its arms, the arms of the front wheels, and the pipe that comes down from the engine
  out.dim = ([, y]) => 0.62 + 0.3 * soft(0.2, 0.38, y);
  const before = out.dim, pan = (z, k) => [[-1.47, 0.42], [-1.485, 0.365], [-1.525, 0.341], [-1.58, 0.3355], [-1.86, 0.3355], [-1.905, 0.345], [-1.935, 0.372], [-1.945, 0.42]].map(([x, y]) => [mix(-1.71, x, k), mix(0.42, y, k), z]);
  out.dim = ([, y, z], [, up]) => 0.3 + 0.1 * up - 0.16 * soft(0.12, 0.3, z);
  loft(pen, TIN, [[-0.372, 0.5], [-0.355, 0.8], [-0.325, 0.95], [-0.28, 1], [0.24, 1], [0.285, 0.95], [0.315, 0.8], [0.332, 0.5]].map(([z, k]) => pan(z, k)), { closed: false, out: [0, -1, 0] });
  out.dim = before;
  bar(pen, DARK, [[-1.14, 0.252, -0.6], [-1.14, 0.252, 0.6]], 0.042, { n: 12 });
  bar(twin, DARK, spline([[-1.14, 0.252, 0.52], [-0.98, 0.262, 0.515], [-0.8, 0.285, 0.5], [-0.68, 0.3, 0.49]], 2), 0.03, { n: 8 });
  bar(pen, DARK, [[1.36, 0.222, -0.36], [1.36, 0.222, 0.36]], 0.036, { n: 10 });
  loft(twin, DARK, [[0.3, 0.11], [0.42, 0.07], [0.56, 0.035], [0.625, 0.03]].map(([z, w]) => { const y = mix(0.214, 0.172, (z - 0.3) / 0.325); return [[1.3 - w, y], [1.3 - w * 0.6, y - 0.014], [1.3 + w * 0.6, y - 0.014], [1.3 + w, y], [1.3 + w * 0.6, y + 0.014], [1.3 - w * 0.6, y + 0.014]].map(([x, h]) => [x, h, z]); }));
  bar(pen, IRON, spline([[1.61, 0.36, -0.1], [1.605, 0.29, -0.1], [1.57, 0.225, -0.098], [1.5, 0.195, -0.09], [1.4, 0.186, -0.075]], 3), 0.0245, { n: 12 });
  bar(pen, DARK, spline([[1.4, 0.186, -0.075], [1.2, 0.192, -0.05], [0.95, 0.21, -0.02], [0.75, 0.236, 0], [0.6, 0.275, 0]], 3), 0.024, { n: 10 });
  out.dim = null;
}

// Around each wheel, inside of its arch: black sheet, that ends at a wall
function housings(out, { side, BONE }) {
  const twin = new Twin(out, BONE.body), R = 0.328, NEAR = 0.255, H = KNOWN.saga.r;
  out.dim = null;
  ARCHES.forEach((line, i) => {
    // From the sill over the wheel, and down behind the bumper: its end goes in below, and the sheet with it, or the sun shines through between them
    const x0 = KNOWN.saga.axles[i], own = [...line.map(([x, y, high]) => [x, y, wingOf(side)([x, y])[2] + high - 0.013]), ...(i ? [[-1.314, 0.6035, 0.764], [-1.37, 0.531], [-1.404, 0.476], [-1.429, 0.43], [-1.476, 0.328]] : TIP).map(([x, y, z = 0.748]) => [x, y, z])];
    const ring = (r) => own.map(([x, y]) => { const far = Math.hypot(x - x0, y - H); return [x0 + ((x - x0) / far) * r, H + ((y - H) / far) * r]; }), round = ring(R), inner = i ? ring(NEAR) : round, deep = i ? 0.583 : 0.424; // over the rear wheel its wall lies within the width of the tyre: the back seat reaches out that far
    loft(twin, RUBBER, own.map((p, k) => [p, [...round[k], Math.min(0.742, p[2] - 0.006)], [...round[k], 0.66], ...(i ? [[...inner[k], 0.652]] : []), [...inner[k], deep]]), { closed: false, out: [0, -1, 0] });
    if (i) for (let k = 1; k < round.length; k++) twin.look(RUBBER, [[x0, H - 0.05, deep], [...inner[k - 1], deep], [...inner[k], deep]], [0, 0, 1]);
  });
}

// ---------- all of it ----------

export function dress({ out, spec, rows, skin: places, side, look, high, BONE, LOOSE }) {
  const before = out.dim, paint = () => 9; // for paint: far from any gap
  const all = { out, rows, side, look, skin: places, BONE, LOOSE, paint };
  wheels(out, spec, BONE);
  strips(all);
  archesOf(all);
  sides(all);
  out.dim = () => 0;
  bumper(all);
  lamps(all);
  front(out, all);
  ribs(out, all);
  nozzles(new Twin(out, BONE.bonnet), high);
  trims(out, all);
  below(out, all);
  housings(out, all);
  tail(all);
  out.dim = before;
}
