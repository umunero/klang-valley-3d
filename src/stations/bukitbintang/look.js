// What makes people know the crossing of Jalan Bukit Bintang and Jalan Sultan Ismail at once: yellow stripes from corner to
// corner, the round house with giant screens above McDonald's, the dark tower of WOLO, Lot 10 with its green band, the boards
// along the monorail and the cube on the pavement. Then the malls to the east, with the fountain of Pavilion, and Jalan Alor.
// Looked up on 24 December 2026 in Google Street View of 2024 and in photos of Starhill Global REIT, Wikipedia, iStock,
// Alamy, Dreamstime and McDonald's Malaysia. Simplified, and the pictures on the screens are made up.

import { KIND } from '../../world/build.js';
import { UP, back, flat, front, mix } from '../../world/fronts.js';
import { board, boardAcross, clad, nameOn, stall, standing } from '../parts.js';

const DARK = 0x211d18, LAMP = 0xfff4dc;
const off = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// Rounds the corners of a line.
const round = (line, times) => {
  for (; times > 0; times--) line = [line[0], ...line.slice(1).flatMap((q, i) => { const p = line[i]; return [[mix(p[0], q[0], 0.25), mix(p[1], q[1], 0.25)], [mix(p[0], q[0], 0.75), mix(p[1], q[1], 0.75)]]; }), line.at(-1)];
  return line;
};
// Turns a line so that its left side looks away from a place in the building, and moves it out by o metres.
function outside(line, inside, o) {
  const f = front(line[0], line.at(-1)), m = line[line.length >> 1];
  if (f.out[0] * (m[0] - inside[0]) + f.out[2] * (m[1] - inside[1]) < 0) line = [...line].reverse();
  const outs = line.slice(1).map((q, i) => front(line[i], q).out);
  const push = (by) => line.map((p, i) => {
    const a = outs[Math.max(0, i - 1)], c = outs[Math.min(outs.length - 1, i)], x = a[0] + c[0], z = a[2] + c[2], l = x * x + z * z || 1;
    return [p[0] + (x * 2 * by) / l, p[1] + (z * 2 * by) / l];
  });
  return { line, outs, at: push(o), push };
}

// A screen along a line in front of a house, bent like the line, from y0 to y1. It has a dark frame and a back.
export function screen(t, name, line, inside, y0, y1, { out = 0.8, deep = 0.5, edge = 0.25, frame = DARK } = {}) {
  const s = outside(line, inside, out), rear = s.push(out - deep), { b } = t, [u0, v0, u1, v1, on] = t.part(name);
  const long = s.at.slice(1).reduce((sum, q, i) => sum + off(s.at[i], q), 0);
  let gone = 0;
  for (let i = 1; i < s.at.length; i++) {
    const [p, q, pr, qr] = [s.at[i - 1], s.at[i], rear[i - 1], rear[i]], d = s.outs[i - 1], lift = ([x, z], k = 0.03) => [x + d[0] * k, z + d[2] * k];
    b.use(frame, KIND.paint, { night: 0.3 });
    flat(b, [[p[0], y0 - edge, p[1]], [q[0], y0 - edge, q[1]], [q[0], y1 + edge, q[1]], [p[0], y1 + edge, p[1]]], d);
    flat(b, [[pr[0], y0 - edge, pr[1]], [qr[0], y0 - edge, qr[1]], [qr[0], y1 + edge, qr[1]], [pr[0], y1 + edge, pr[1]]], back(d));
    for (const [y, dir] of [[y1 + edge, UP], [y0 - edge, back(UP)]]) flat(b, [[p[0], y, p[1]], [q[0], y, q[1]], [qr[0], y, qr[1]], [pr[0], y, pr[1]]], dir);
    // The line runs from the right to the left for who reads the board.
    const a = gone / long, c = (gone += off(p, q)) / long, P = lift(p), Q = lift(q);
    t.signs.add([[Q[0], y0, Q[1]], [P[0], y0, P[1]], [P[0], y1, P[1]], [Q[0], y1, Q[1]]].map((v) => t.move(...v)), [mix(u0, u1, 1 - c), v0, mix(u0, u1, 1 - a), v1, on]);
  }
  for (const [i, k] of [[0, -1], [s.at.length - 1, 1]]) {
    const w = front(s.line[Math.max(0, i - 1)], s.line[Math.max(1, i)]).along, p = s.at[i], r = rear[i];
    flat(b, [[p[0], y0 - edge, p[1]], [r[0], y0 - edge, r[1]], [r[0], y1 + edge, r[1]], [p[0], y1 + edge, p[1]]], w.map((v) => v * k));
  }
}

// ---------- the crossing (its yellow stripes: shared/stations.js) ----------

// Red ground in front of the stripes, where motorbikes wait: [middle, the way the traffic comes from, width].
export const ZONES = [[[-37, 1258.9], [0.316, 0.949], 9.6], [[-13.6, 1219.9], [0.807, -0.59], 9.6]];

function zones(t) {
  const { b, ground } = t;
  const lay = (points, up) => flat(b, points.map(([x, z]) => [x, ground(x, z) + up, z]), UP);
  for (const [[x, z], [dx, dz], wide] of ZONES) {
    const p = (a, o) => [x + dx * a - dz * o, z + dz * a + dx * o], h = wide / 2;
    b.use(0xb01f29, KIND.concrete, { night: 0.5 });
    lay([p(-3.4, -h), p(-3.4, h), p(3.4, h), p(3.4, -h)], 0.07);
    b.use(0xe8e8e4, KIND.plain, { night: 0.5 });
    lay([p(-4.1, -h), p(-4.1, h), p(-3.7, h), p(-3.7, -h)], 0.075);
    // Drivers read it as they come. They look against the way they come from.
    t.signs.add([p(1.3, h * 0.94), p(1.3, -h * 0.94), p(-1.1, -h * 0.94), p(-1.1, h * 0.94)].map(([u, v]) => t.move(u, ground(u, v) + 0.085, v)), t.part('zone'));
  }
}

// ---------- the four corners ----------

const LOT10 = [[30.9, 1341], [27.4, 1336.3], [19.7, 1321], [14.9, 1306], [14.6, 1301.9], [-0.2, 1257.9], [-1.4, 1253.3], [-2.1, 1248.2], [-2, 1243.5], [-1.3, 1238.7], [0.6, 1233.8], [3.5, 1229], [7.1, 1225], [11.7, 1221], [28.2, 1208.6]];

// Lot 10: high shop windows, folded white metal above them, and at the top the wide green band with two red lines.
function lot10(t, y) {
  const inside = [33, 1278], green = (n) => [0x1f9a68, 0x1b9061, 0x24a470][n % 3], red = { color: 0xd8232f, kind: KIND.paint, night: 0.5, lit: 0.12, out: 0.35 }, { b, plain } = t;
  // The names of the shops hang 0.16 in front of the wall, so the windows stay behind them.
  clad(t, LOT10, inside, y - 0.6, [{ to: y + 6.2, color: 0x4a4b4c, kind: KIND.stone, night: 0.6 }], { off: 0.1 });
  const { line } = outside(LOT10, inside, 0);
  for (let i = 1; i < line.length; i++) {
    const w = front(line[i - 1], line[i]), n = Math.max(1, Math.round(w.long / 6.4));
    for (let k = 0; k < n; k++) { 
      // Two pictures, each also mirrored, so that no window is like its neighbours.
      const a = (w.long * k) / n, c = (w.long * (k + 1)) / n;
      const [u0, v0, u1, v1, on] = t.part((i + k) % 2 ? 'window' : 'window2');
      t.signs.add([w.at(c, y + 0.45, 0.13), w.at(a, y + 0.45, 0.13), w.at(a, y + 6.1, 0.13), w.at(c, y + 6.1, 0.13)].map((p) => t.move(...p)), (i + (k >> 1)) % 2 ? [u1, v0, u0, v1, on] : [u0, v0, u1, v1, on]);
    }
  }
  clad(t, LOT10, inside, y + 6.2, [
    { to: y + 6.9, color: 0x4a2a2c, kind: KIND.paint, night: 0.5, out: 0.8 },
    { to: y + 14.6, color: (n) => (n % 2 ? 0xf0f1ef : 0xdfe2e1), kind: KIND.ribs, night: 0.5, lit: 0.05, out: 0.1 },
    { to: y + 17.4, color: green, night: 0.45, out: 0.3 }, { to: y + 17.9, ...red }, { to: y + 31.2, color: green, night: 0.45, out: 0.3 }, { to: y + 31.7, ...red },
    { to: y + 34.4, color: green, night: 0.45, out: 0.3 },
  ], { panel: 4.5 });
  // The name in red, bent like the wall.
  const name = (line) => screen(t, 'lot10', line, inside, y + 20.4, y + 28.6, { out: 0.95, deep: 0.3, edge: 0, frame: 0x1b8a5d });
  name([[7.4, 1280.5], [0.8, 1261]]);
  name([[-1.4, 1253.3], [-2.1, 1248.2], [-2, 1243.5], [-1.3, 1238.7], [0.2, 1234.6]]);
  name([[10.6, 1221.8], [26.4, 1210]]);
  // Slanted roofs of green glass over the doors at the corner.
  for (const [p, q] of [[[0.6, 1233.8], [7.1, 1225]], [[-1.4, 1253.3], [-2, 1243.5]]]) {
    const f = front(...outside([p, q], inside, 0).line), c = [f.at(0, y + 9.4, 0.5), f.at(f.long, y + 7.6, 0.5), f.at(f.long + 1, y + 6.4, 4.4), f.at(-1, y + 7.6, 4.4)];
    b.use(0x2f7d5c, KIND.glass, { night: 0.6, lit: 0.1 });
    flat(b, c, UP);
    flat(b, c, back(UP));
    b.use(0x20242a, KIND.steel, { night: 0.5 });
    for (let i = 0, n = plain ? 2 : 5; i <= n; i++) b.beam(c[0].map((v, k) => mix(v, c[1][k], i / n)), c[3].map((v, k) => mix(v, c[2][k], i / n)), 0.12, 0.22);
  }
  // Bushes on the roof.
  b.use(0x3f7a35, KIND.cloth, { night: 0.2 });
  for (let i = 1; i < LOT10.length; i += plain ? 3 : 1) { const [p, q] = [LOT10[i - 1], LOT10[i]], w = front(p, q); if (w.long > 2) b.beam([p[0] + 2, y + 34.6, p[1] + 1], [q[0] + 2, y + 35, q[1] + 1], 1.6, 1.4); }
}

// The part of Lot 10 behind the food houses: blue glass, with the bands of the main house around it.
const ANNEX = [[30.9, 1341], [31, 1345.3], [34.4, 1357.6], [39.5, 1365.6], [49.9, 1370.1], [58.4, 1371.3]];
function annex(t, y) {
  const green = (n) => [0x1f9a68, 0x1b9061, 0x24a470][n % 3], red = { color: 0xd8232f, kind: KIND.paint, night: 0.5, lit: 0.12, out: 0.35 }, glass = (n) => [0x4d86ad, 0x5b95ba, 0x447a9f][n % 3];
  clad(t, ANNEX, [45, 1352], y + 5.6, [
    { to: y + 6.2, color: 0xdfe2e1, kind: KIND.paint, night: 0.5, out: 0.6 }, { to: y + 9.4, color: 0x2f5168, kind: KIND.glass, night: 0.6, lit: 0.1 },
    { to: y + 9.9, ...red }, { to: y + 12.6, color: green, night: 0.45, out: 0.3 }, { to: y + 14.4, ...red, color: 0xc9525a }, { to: y + 17.4, color: green, night: 0.45, out: 0.3 }, { to: y + 17.9, ...red },
    { to: y + 27.3, color: glass, kind: KIND.glass, night: 0.4, lit: 0.06 },
  ], { panel: 3 });
}

// The round house on the other side: a band of grey stone, and above it screens that are higher than the house.
const PLAZA = [[-70.4, 1194.8], [-68.6, 1200.6], [-66.1, 1209.4], [-65.1, 1220.8], [-69.1, 1233], [-76.7, 1242.3], [-83.9, 1247.9], [-88.7, 1251.7], [-93.6, 1255.4]];
function plaza(t, y) {
  const inside = [-92, 1218], corner = round([[-66.6, 1207.6], [-65.1, 1220.8], [-69.1, 1233], [-73.4, 1238.3]], t.plain ? 1 : 3), stone = (n) => [0xa08f72, 0x94836a, 0xab9a7c][n % 3];
  clad(t, PLAZA, inside, y + 5, [
    { to: y + 5.4, color: 0x2a2a2c, kind: KIND.paint, night: 0.5, out: 0.7 }, { to: y + 8.8, color: stone, kind: KIND.stone, night: 0.7, lit: 0.16, out: 0.1 },
    { to: y + 9.4, color: 0x1f2124, kind: KIND.paint, night: 0.4, out: 0.9 }, { to: y + 16.4, color: 0x55534f, kind: KIND.panel, night: 0.3 },
  ], { panel: 3 });
  // At the corner two bent screens in one black frame. Along Jalan Bukit Bintang one very large, flat screen, with a board on top.
  screen(t, 'sale', corner, inside, y + 9.7, y + 15.2, { out: 1.6, edge: 0.5, deep: 1 });
  screen(t, 'city', corner, inside, y + 16.2, y + 27, { out: 1.6, edge: 0.5, deep: 1 });
  const flatOne = [[-74.6, 1240.4], [-97, 1258]];
  screen(t, 'malaysia', flatOne, inside, y + 9.8, y + 21.6, { out: 2.2, edge: 0.4, deep: 1 });
  screen(t, 'rent', flatOne, inside, y + 22.3, y + 26.4, { out: 2.2, edge: 0.2, deep: 0.5 });
  screen(t, 'durian', [[-99, 1259.2], [-112, 1269.4]], [-114, 1252], y + 10.4, y + 17.4, { out: 1.4 });
  screen(t, 'train', [[-70.9, 1192], [-67.4, 1204.4]], inside, y + 10.8, y + 18.4, { out: 1.3 });
  screen(t, 'fashion', [[-75.6, 1177], [-71.6, 1190]], [-92, 1190], y + 9.8, y + 16.4, { out: 1.1 });
  // Bars hold the tall ones from behind.
  t.b.use(0x3a3d42, KIND.steel, { night: 0.2 });
  for (const [x, z] of [[-68.5, 1212], [-69, 1226], [-75, 1236], [-83, 1244], [-92, 1251]]) t.b.beam([x - 6, y + 16, z - 6], [x, y + 25, z], 0.2);
  nameOn(t, 'mcd', [-65.1, 1220.8], [-69.1, 1233], inside, y + 5.9, 11, 2.5, { off: 0.75, color: 0xa08f72 });
  nameOn(t, 'mcd', [-69.1, 1233], [-76.7, 1242.3], inside, y + 5.9, 10.5, 2.4, { off: 0.75, color: 0xa08f72 });
}

// WOLO: a foot of brown brick with high round arches, above it a tower of dark glass with three red screens at its corner.
const WOLO = [[-36.4, 1182.9], [-27.1, 1195.4], [-19.1, 1198.3], [-4.4, 1187.5], [-1.9, 1190.8], [11.5, 1180.9]], HOTELS = [[11.5, 1180.9], [58, 1146.5]];
function wolo(t, y) {
  const inside = [0, 1165], { b, plain } = t;
  clad(t, WOLO, inside, y - 0.6, [{ to: y + 5.5, color: (n) => (n % 2 ? 0x6a5140 : 0x5f4838), kind: KIND.tile, night: 0.7, lit: 0.02 }], { panel: 3.6, off: 0.1 });
  clad(t, WOLO, inside, y + 5.5, [
    { to: y + 13.2, color: (n) => (n % 2 ? 0x6a5140 : 0x5f4838), kind: KIND.tile, night: 0.7, lit: 0.02 }, { to: y + 14.2, color: 0x2a2723, kind: KIND.paint, night: 0.5, out: 0.5 },
    ...Array.from({ length: 5 }, (_, i) => [{ to: y + 24.2 + i * 10.4, color: (n) => [0x514638, 0x463c30, 0x5c5041][n % 3], kind: KIND.paint }, { to: y + 24.6 + i * 10.4, color: 0x24211c, kind: KIND.paint, night: 0.2, out: 0.12 }]).flat(),
    { to: y + 68, color: 0x211e1a, kind: KIND.paint, night: 0.2, out: 0.12 },
  ], { panel: 4.4 });
  // Two rows of round arches with green grey glass and pale edges.
  for (const [p, q] of [[WOLO[0], WOLO[1]], [WOLO[2], WOLO[3]], [WOLO[4], WOLO[5]]]) {
    const w = outside([p, q], inside, 0), f = front(w.line[0], w.line[1]), n = Math.max(1, Math.round(f.long / 5)), m = plain ? 4 : 8;
    for (let i = 0; i < n; i++) {
      const c = (f.long * (i + 0.5)) / n;
      for (const [low, mid, o] of [[5.6, 7.4, 0.5], [9.6, 10.9, 0.5]]) for (const [r, more, color, kind] of [[1.95, 0.02, 0xb9a88c, KIND.stone], [1.65, 0.06, 0x2c3a33, KIND.glass]]) {
        b.use(color, kind, { night: 0.6, lit: kind === KIND.glass ? 0.2 : 0 });
        const ring = Array.from({ length: m + 1 }, (_, k) => { const a = (k / m) * Math.PI; return f.at(c + Math.cos(a) * r, y + mid + Math.sin(a) * r * 0.9, o + more); });
        flat(b, [f.at(c - r, y + low, o + more), f.at(c + r, y + low, o + more), ...ring], f.out);
      }
    }
  }
  const face = [WOLO[1], WOLO[2]], strip = (a, c) => [[mix(face[0][0], face[1][0], a), mix(face[0][1], face[1][1], a)], [mix(face[0][0], face[1][0], c), mix(face[0][1], face[1][1], c)]];
  for (const i of [0, 1, 2]) {
    screen(t, i === 1 ? 'bloom' : 'festive', strip(0.03, 0.97), inside, y + 15 + i * 17.4, y + 29.6 + i * 17.4, { out: 1.2 });
    screen(t, 'woloRed', strip(0.03, 0.97), inside, y + 29.8 + i * 17.4, y + 32.2 + i * 17.4, { out: 1.2 });
  }
  // The door at the corner: dark, high glass below the name.
  clad(t, strip(0.08, 0.92), inside, y - 0.4, [{ to: y + 8.2, color: 0x1c2326, kind: KIND.glass, night: 0.6, lit: 0.3 }], { off: 0.7 });
  nameOn(t, 'wolo', ...face, inside, y + 8.6, 6, 2.1, { off: 0.9, color: 0x15171a });
  nameOn(t, 'wolo', ...face, inside, y + 67.4, 7.6, 2.6, { off: 1.1, color: 0x15171a });
  // The hotels beside it are pale.
  const pale = [];
  for (let i = 0; i < 12; i++) pale.push({ to: y + 7.8 + i * 4, color: i % 4 ? 0xd9cfbb : 0xc9b391, kind: KIND.stone, night: 0.35 }, { to: y + 10 + i * 4, color: (n) => (n % 3 === 2 ? 0xb9ab90 : 0x46535a), kind: KIND.panel, night: 0.2, out: 0.01 });
  pale.push({ to: y + 56, color: 0xd9cfbb, kind: KIND.stone, night: 0.3 });
  clad(t, HOTELS, inside, y + 6, pale, { panel: 5.4 });
}

// Yayasan Selangor: ten floors of pale concrete, each with a thick ledge above a strip of dark windows, and the name on the roof.
const YAYASAN = [[-77.9, 1293.5], [-60.6, 1280.1], [-51.8, 1281.8], [-39.8, 1315.6]];
function yayasan(t, y) {
  // The windows of the kind "tower" repeat every 4 m, counted from the sea, so the ledges keep to them.
  const inside = [-57, 1299], base = Math.ceil((y + 9) / 4) * 4, bands = [{ to: y + 6.6, color: 0x7d2a24, kind: KIND.paint, out: 0.9, night: 0.6 }, { to: base - 0.2, color: 0xc9c1b1, kind: KIND.concrete, night: 0.35, out: 0.1 }];
  for (let k = 0; k < 10; k++) bands.push({ to: base + 1.2 + k * 4, color: 0xd8d1c2, kind: KIND.plain, night: 0.25, out: 0.9 }, { to: base + 3.8 + k * 4, color: 0xb9b2a5, kind: KIND.tower, night: 0.15 });
  bands.push({ to: base + 42.4, color: 0xd8d1c2, kind: KIND.plain, night: 0.25, out: 0.9 });
  clad(t, YAYASAN, inside, y + 5.4, bands, { off: 0.35 });
  nameOn(t, 'yayasan', [-51.8, 1281.8], [-39.8, 1315.6], inside, base + 42.6, 24, 2.4, { off: 0.5, color: 0xcfc8ba });
  nameOn(t, 'yayasan', [-77.9, 1293.5], [-60.6, 1280.1], inside, base + 42.6, 19, 2, { off: 0.5, color: 0xcfc8ba });
  t.b.use(0x4b4f54, KIND.steel, { night: 0.2 });
  for (const [x, z] of [[-59, 1284], [-55, 1285]]) t.b.beam([x, base + 42, z], [x, base + 48, z], 0.25);
  t.b.beam([-60, base + 48, 1284], [-54, base + 48, 1285], 0.4, 2);
}

// ---------- further along the streets ----------

const SUNGEI = [[-30.1, 1366.8], [-26, 1371], [-21.4, 1379.7], [-18.2, 1388.5], [-9.1, 1406], [2.2, 1438.2], [6.3, 1446.8], [17, 1478.9]];
const FAHRENHEIT = [[79.2, 1171.7], [135.5, 1127.8], [139.5, 1126.2], [144.2, 1126], [148, 1127.4], [150.7, 1129.6], [177.5, 1163.6]];
const STARHILL = [[180, 1136], [174, 1127], [173, 1124], [175, 1121], [178, 1120], [180, 1118], [181, 1114], [184, 1110], [186, 1107], [189, 1106]];

// Sungei Wang: golden plates full of small holes, and pale green glass where the name hangs.
function sungei(t, y) {
  const inside = [-35, 1438], gold = (n) => [0xc79a33, 0xb5872a, 0xd6ae4c, 0xa87c28, 0xcfa440][(n * 7) % 5];
  clad(t, SUNGEI.slice(0, 4), inside, y + 9.2, [{ to: y + 10, color: 0xe6e6e0, kind: KIND.paint, night: 0.5, out: 0.9 }, { to: y + 25.4, color: 0xa9cfc2, kind: KIND.glass, night: 0.4, lit: 0.08 }, { to: y + 26.2, color: 0xe6e6e0, kind: KIND.paint, night: 0.4, out: 0.2 }], { panel: 3 });
  clad(t, SUNGEI.slice(3), inside, y + 9.2, [{ to: y + 10, color: 0xe6e6e0, kind: KIND.paint, night: 0.5, out: 0.4 }, { to: y + 15.5, color: gold, kind: KIND.louver, night: 0.45, lit: 0.05 }, { to: y + 21, color: (n) => gold(n + 3), kind: KIND.louver, night: 0.45, lit: 0.05 }, { to: y + 27, color: (n) => gold(n + 1), kind: KIND.louver, night: 0.45, lit: 0.05 }, { to: y + 27.8, color: 0xe6e6e0, kind: KIND.paint, night: 0.4, out: 0.2 }], { panel: 3 });
  nameOn(t, 'sungei', [-26, 1371], [-21.4, 1379.7], inside, y + 17.5, 9.4, 3, { off: 0.8, color: 0xa9cfc2 });
  nameOn(t, 'sungei', [-9.1, 1406], [2.2, 1438.2], inside, y + 18, 19, 6, { off: 0.8, color: 0xbfe0d2 });
}

// Fahrenheit 88: glass over the pavement, screens on both sides of the name, a round corner with a high picture.
function fahrenheit(t, y) {
  const inside = [130, 1202], open = [117.5, 1141.8], { b, g, plain } = t, w = outside([open, FAHRENHEIT[1]], inside, 0), f = front(w.line[0], w.line[1]);
  g.use(0xbcd6da, KIND.glass, { glow: 0.12 });
  for (const dir of [1, -1]) flat(g, [f.at(0, y + 6.7, 0.4), f.at(f.long, y + 6.7, 0.4), f.at(f.long, y + 7.5, 5.2), f.at(0, y + 7.5, 5.2)], [0, dir, 0]);
  b.use(0xe9ecec, KIND.paint, { night: 0.6, lit: 0.06 });
  for (let i = 0, n = plain ? 4 : 11; i <= n; i++) b.beam(f.at((f.long * i) / n, y + 6.6, 0.3), f.at((f.long * i) / n, y + 7.4, 5.3), 0.12, 0.26);
  for (const [o, h] of [[0.4, 6.6], [5.2, 7.4]]) b.beam(f.at(0, y + h, o), f.at(f.long, y + h, o), 0.16, 0.3);
  clad(t, [[95, 1159.4], FAHRENHEIT[1]], inside, y + 9.4, [{ to: y + 27.6, color: 0xe6e8e6, kind: KIND.panel, night: 0.4 }, { to: y + 28.3, color: 0xffffff, kind: KIND.paint, night: 0.4, out: 0.2 }], { panel: 3 });
  clad(t, FAHRENHEIT.slice(1), inside, y + 6.2, [{ to: y + 8.8, color: 0xe9ecec, kind: KIND.paint, night: 0.5, lit: 0.05, out: 1.2 }, { to: y + 28, color: 0xe6e8e6, kind: KIND.panel, night: 0.35 }, { to: y + 28.8, color: 0xffffff, kind: KIND.paint, night: 0.4, out: 0.2 }], { panel: 2.4, off: 0.35 });
  nameOn(t, 'fahrenheit', open, FAHRENHEIT[1], inside, y + 8, 19, 2.8, { off: 5.4, color: 0xf2f3f1 });
  const bend = round([[133.5, 1129.4], [139.5, 1126.2], [144.2, 1126], [150.7, 1129.6], [156, 1136.3]], plain ? 1 : 2);
  screen(t, 'fashion', bend, inside, y + 10, y + 22.6, { out: 1.1 });
  nameOn(t, 'fahrenheit', [139.5, 1126.2], [144.2, 1126], inside, y + 23.4, 15, 2.2, { off: 2.4, color: 0xf2f3f1 });
  screen(t, 'malaysia', [[99, 1156.2], [115, 1143.7]], inside, y + 13, y + 21, { out: 1 });
  screen(t, 'durian', [[119, 1140.7], [131.6, 1130.8]], inside, y + 13.4, y + 21, { out: 1 });
}

// The Starhill: a round corner of warm glass below, and above it plates that stand out like a cut stone.
function starhill(t, y) {
  const inside = [215, 1150], line = round(STARHILL, 0), { b, plain } = t, s = outside(line, inside, 0.6);
  clad(t, line, inside, y + 4.6, [{ to: y + 5.4, color: 0xf0ede6, kind: KIND.paint, night: 0.6, lit: 0.1, out: 1.6 }, { to: y + 10.4, color: (k) => [0x9a7a4c, 0x5d4c36, 0xb08d58][k % 3], kind: KIND.glass, night: 0.6, lit: 0.22, out: 0.4 }, { to: y + 11.2, color: 0xf0ede6, kind: KIND.paint, night: 0.6, lit: 0.1, out: 1.8 }], { panel: 2 });
  const n = plain ? 5 : 11, rows = [11.2, 16.5, 22, 28], long = s.at.length - 1;
  const spot = (i, r) => {
    const v = Math.min(long, Math.max(0, ((i + (r % 2 ? 0.5 : 0)) / n) * long)), k = Math.min(long - 1, Math.floor(v)), o = s.outs[k], lean = [1.9, 0.5, 2.3, 0.7][(i + r * 3) % 4];
    return [mix(s.at[k][0], s.at[k + 1][0], v - k) + o[0] * lean, y + rows[r], mix(s.at[k][1], s.at[k + 1][1], v - k) + o[2] * lean];
  };
  const tones = [0xd5d8dc, 0x9aa0a8, 0x5c636c, 0xb9bec5, 0x7a828b, 0xe6e8ea];
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
    const o = s.outs[Math.min(long - 1, Math.floor(((i + 0.5) / n) * long))], [a, c, d, e] = [spot(i, r), spot(i + 1, r), spot(i, r + 1), spot(i + 1, r + 1)];
    for (const [k, tri] of (r % 2 ? [[a, c, e], [a, e, d]] : [[a, c, d], [c, e, d]]).entries()) {
      b.use(tones[(i * 5 + r * 3 + k * 2) % 6], KIND.panel, { night: 0.35, lit: 0.03 });
      flat(b, tri, o);
    }
  }
  nameOn(t, 'starhill', [173, 1124], [184, 1110], inside, y + 11.6, 13, 1.8, { off: 3.6, color: 0x4a4f55 });
}

// Pavilion: silver walls on both sides of a high open gate that carries the name.
function pavilion(t, y) {
  const inside = [190, 1030], [p, q] = [[158.3, 1051.7], [172.3, 1061]], { b, plain } = t, w = outside([p, q], inside, 0), f = front(w.line[0], w.line[1]);
  const wall = [{ to: y + 6.4, color: 0x35302c, kind: KIND.paint, night: 0.5, out: 0.5 }, { to: y + 13, color: (n) => (n % 3 ? 0x6a5d49 : 0x2f2c29), kind: KIND.glass, night: 0.5, lit: 0.16 }, { to: y + 28.6, color: (n) => (n % 2 ? 0xc4c8c9 : 0xb2b7b9), kind: KIND.ribs, night: 0.4, lit: 0.03, out: 0.2 }, { to: y + 30.2, color: 0xdadddc, kind: KIND.paint, night: 0.4, out: 0.3 }];
  clad(t, [[145.1, 1042.8], p], inside, y + 5, wall, { panel: 5 });
  clad(t, [q, [187.6, 1070.9]], inside, y + 5, wall, { panel: 5 });
  clad(t, [[199.4, 1063.6], [304.8, 1053.8]], inside, y + 5, wall, { panel: 12 });
  const at = (s, h, o) => f.at(s, y + h, o);
  b.use(0xc9cdcd, KIND.steel, { night: 0.5, lit: 0.04 });
  for (const s of [0.5, f.long - 0.5]) b.beam(at(s, -0.5, 1), at(s, 29, 1), 0.9).beam(at(s, 28.6, -8), at(s, 28.6, 5), 0.8);
  for (let i = 0, n = plain ? 3 : 6; i <= n; i++) b.beam(at(0.5, 28.8, -8 + (13 * i) / n), at(f.long - 0.5, 28.8, -8 + (13 * i) / n), 0.3, 0.6);
  nameOn(t, 'pavilion', p, q, inside, y + 24.8, 15, 2.2, { off: 5.2, color: 0x6d7475 });
}

// The crystal fountain in front of it: three bowls with flowers above each other, in a round pool.
export function crystalFountain(t, x, z) {
  standing(t, x, t.ground(x, z), z, 0, (o) => {
    const { b, g, plain } = o, n = plain ? 8 : 16, R = 6.4, ring = (r, h, m = n) => Array.from({ length: m }, (_, i) => [Math.cos((i / m) * 6.2832) * r, h, Math.sin((i / m) * 6.2832) * r]);
    b.use(0x4a4d50, KIND.stone, { night: 0.6 }).tube([0, -0.4, 0], [0, 0.6, 0], R, R, n, true);
    b.use(0x8fc7d6, KIND.glass, { night: 0.6, lit: 0.25 });
    flat(b, ring(R - 0.35, 0.63), UP);
    const bowls = [[0.6, 2.2, 1.1, 2.5, 0x2f6b46], [2.5, 3.9, 0.9, 1.95, 0xb8322b], [4.2, 5.4, 0.7, 1.45, 0x2f6b46]];
    b.use(0x3a3d40, KIND.steel, { night: 0.5 }).tube([0, 0.5, 0], [0, 4.4, 0], 0.5, 0.4, n);
    for (const [y0, y1, r0, r1, color] of bowls) {
      b.use(color, KIND.gold, { night: 0.7, lit: 0.12 }).tube([0, y0 + 0.2, 0], [0, y1, 0], r0, r1, n);
      b.use(0xf2a53a, KIND.paint, { night: 0.7, lit: 0.2 }).tube([0, y1, 0], [0, y1 + 0.12, 0], r1 + 0.05, r1 + 0.05, n);
      b.use(0x9fd3df, KIND.glass, { night: 0.6, lit: 0.25 });
      flat(b, ring(r1, y1 + 0.125), UP);
    }
    // Water in arcs, from the edge towards the bowls.
    g.use(0xeaf6fa, KIND.plain, { glow: 0.3 });
    for (let i = 0, m = plain ? 6 : 12; i < m; i++) {
      const a = (i / m) * 6.2832, c = Math.cos(a), s = Math.sin(a), p = (k) => [c * (5.6 - 3 * k), 0.7 + 13 * k * (1 - k), s * (5.6 - 3 * k)], parts = plain ? 3 : 5;
      for (let k = 0; k < parts; k++) g.beam(p(k / parts), p((k + 1) / parts), 0.09);
    }
    ring(R, 0, 10).forEach(([u, , v], i, all) => { const [p, , q] = all[(i + 1) % 10]; o.wall(u, v, p, q, -1, 1.4); });
  });
}

// The red brown tower behind McDonald's, with a pointed roof. It closes the view along Jalan Sultan Ismail.
function redTower(t, y) {
  const ring = [[-109.4, 1043.8], [-81.9, 1045.7], [-84.1, 1076.5], [-88.9, 1080.7], [-111.9, 1079.1], [-109.4, 1043.8]], bands = [];
  for (let k = 0; k < 16; k++) bands.push({ to: y + 15 + k * 6, color: 0x6e3a34, kind: KIND.stone, night: 0.15 }, { to: y + 18 + k * 6, color: (n) => (n % 2 ? 0x34434c : 0x6e3a34), kind: KIND.panel, night: 0.1 });
  bands.push({ to: y + 113, color: 0x8f5347, kind: KIND.stone, night: 0.1, out: 0.5 });
  clad(t, ring, [-96, 1062], y + 12, bands, { panel: 4 });
  t.b.use(0x4e7f78, KIND.ribs, { night: 0.1 });
  const top = [-96, y + 132, 1062];
  for (let i = 1; i < ring.length; i++) { const [p, q] = [ring[i - 1], ring[i]]; flat(t.b, [[p[0], y + 113, p[1]], [q[0], y + 113, q[1]], top], [(p[0] + q[0]) / 2 + 96, 8, (p[1] + q[1]) / 2 - 1062]); }
}

// Long boards along the two beams of the monorail, beside the trains and below them.
const BEAMS = [[[-28.5, 1261, 61.6], [-33.5, 1246.4, 61.6], [-39.9, 1227.6, 61.4], [-45.9, 1208.6, 61.3]], [[-23, 1264, 61.6], [-29.6, 1245.2, 61.4], [-36, 1226.4, 61.2], [-42, 1207.4, 61.1]]];
function ribbons(t) {
  BEAMS.forEach((line, i) => screen(t, 'ribbon', line.map(([x, z]) => [x, z]), i ? [-60, 1236] : [0, 1236], 58.1, 60.3, { out: 0.75, deep: 0.25, edge: 0.12 }));
}

// y(ring): the height of the street there, as the houses of the map have it.
export function* fronts(t, y) {
  lot10(t, y([...LOT10, [77.5, 1274.3], [86.9, 1305.9], [44.9, 1339.9]]));
  annex(t, y([...ANNEX, [64.5, 1369.9], [42.6, 1342]]));
  yield;
  plaza(t, y([[-65.1, 1220.8], [-69.1, 1233], [-95.2, 1222.7]]));
  yield;
  wolo(t, y([...WOLO, [58, 1146.5], [41.9, 1125]]));
  yield;
  yayasan(t, y([...YAYASAN, [-54.7, 1325.9]]));
  yield;
  sungei(t, y([...SUNGEI, [-82.7, 1554.7], [-158.4, 1458.2], [-33.7, 1362.2]]));
  yield;
  fahrenheit(t, y(FAHRENHEIT));
  yield;
  starhill(t, y(STARHILL));
  pavilion(t, y([[145.1, 1042.8], [187.6, 1070.9]]));
  yield;
  redTower(t, y([[-81.9, 1045.7], [-111.9, 1079.1]]));
  yield;
  ribbons(t);
  yield;
  zones(t);
}

// ---------- on the pavement ----------

// Hedges between the pavement and the road, with gaps to walk through, and leaning banners behind them.
export const HEDGES = [
  [[-32.2, 1300.1], [-29, 1311.1]], [[-38.2, 1277.8], [-35.8, 1285.8]], [[-55.3, 1221.6], [-69.1, 1171.2]], [[-59.4, 1245.6], [-76.4, 1257.2]], [[-71, 1268.8], [-86, 1280.6]],
  [[-36.9, 1213.1], [-41.7, 1193.9]], [[24.9, 1197.7], [19, 1202.4]], [[29, 1178.4], [14.6, 1190]], [[-4.4, 1220.9], [-14.6, 1228.3]], [[-22.4, 1263], [-6.6, 1312.8]],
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
    const w = front(p, q), n = Math.max(1, Math.round(w.long / (plain ? 6 : 2.4))), turn = Math.atan2(q[1] - p[1], q[0] - p[0]);
    for (let k = 0; k < n; k++) {
      const [x, , z] = w.at((w.long * (k + 0.5)) / n), half = w.long / n / 2, high = 0.72 + ((i * 5 + k * 3) % 4) * 0.07;
      standing(t, x, t.ground(x, z), z, turn, (o) => {
        o.b.use([0x2f4f22, 0x375a28, 0x29461e][(i + k) % 3], KIND.cloth, { night: 0.5 }).box(-half, half, 0.1, high, -0.42, 0.42, 'xXYzZ');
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
        c.use(0x9aa0a5, KIND.steel, { night: 0.5 }).beam([0, 0, 0], [0.45, 3.9, 0], 0.06);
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
      t.b.beam(a, up(a, 1.05), 0.07);
      if (i === n) continue;
      const c = foot((w.long * (i + 1)) / n);
      t.b.beam(up(a, 1.02), up(c, 1.02), 0.06);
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

// Traffic lights: a pole at the kerb with an arm over the road. [x, z, the way the cars go, length of the arm; under 0 it points to the left].
// The game does not tell the city which light is on, so the lamps stay dark.
export const LIGHTS = [[-41.6, 1265.2, -1.89, 5.2], [-22.6, 1262.1, -1.89, -5.2], [-2, 1219, 2.51, 5.2], [-12, 1207.1, 2.51, -5.2]];
export function lights(t) {
  for (const [x, z, turn, arm] of LIGHTS) standing(t, x, t.ground(x, z), z, turn, (o) => {
    const { b } = o, m = t.plain ? 5 : 6;
    b.use(0x2b2e31, KIND.paint, { night: 0.5 }).tube([0, -0.3, 0], [0, 6.1, 0], 0.11, 0.08, m, true);
    b.beam([0, 5.9, 0], [0, 6.2, arm], 0.11);
    for (const [v, low] of [[0, 2.7], [arm, 5.5]]) {
      b.use(0x1b1c1e, KIND.paint, { night: 0.4 }).box(-0.3, -0.1, low, low + 1.15, v - 0.2, v + 0.2);
      [0x2f8a55, 0xb98a24, 0xa8322c].forEach((color, i) => {
        b.use(color, KIND.paint, { night: 0.5 });
        const h = low + 0.2 + i * 0.37;
        flat(b, Array.from({ length: m }, (_, k) => { const a = (k / m) * 6.2832; return [-0.31, h + Math.sin(a) * 0.14, v + Math.cos(a) * 0.14]; }), [-1, 0, 0]);
      });
    }
    o.wall(-0.12, 0, 0.12, 0, -0.5, 6);
    o.wall(0, -0.12, 0, 0.12, -0.5, 6);
  });
}

// The columns of the monorail at the crossing get screens all around, above the heads. The columns themselves are in the map.
// [x, z, the way of the line, height].
export const COLUMNS = [[-28.2, 1244.54, -1.91, 7.4], [-36.25, 1215.9, -1.89, 6.7], [-18.95, 1273.2, -1.89, 8.1]];
export function wraps(t) {
  COLUMNS.forEach(([x, z, turn, top], i) => standing(t, x, t.ground(x, z), z, turn, (o) => {
    const a = 0.8, c = 1.3;
    o.b.use(DARK, KIND.paint, { night: 0.5 }).box(-a, a, -0.4, 2.7, -a, a, 'xXzZ').box(-c, c, 2.7, top, -c, c, 'xXyYzZ');
    const low = 2.95, high = top - 0.25, w = c * 0.93;
    for (const to of [-1, 1]) {
      const d = to * (c + 0.03);
      boardAcross(o, i % 2 ? 'cube' : 'festive', d, low, 0, w * 2, high - low, to);
      board(o, i % 2 ? 'festive' : 'cube', [[-w * to, low, d], [w * to, low, d], [w * to, high, d], [-w * to, high, d]]);
    }
  }));
}

// The cube with screens on its sides. It stands on one edge in a round piece of grass.
export function cube(t, x, z) {
  standing(t, x, t.ground(x, z), z, 2.55, (o) => {
    const { b, plain } = o, n = plain ? 8 : 20, r = 3.4, tilt = 0.3, c = Math.cos(tilt), s = Math.sin(tilt), a = 2.1;
    const ring = Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.2832) * r, Math.sin((i / n) * 6.2832) * r]);
    b.use(0x3f7d2e, KIND.cloth, { night: 0.5 });
    flat(b, ring.map(([u, v]) => [u, 0.3, v]), UP);
    b.use(0xb9b4a9, KIND.stone, { night: 0.5 });
    ring.forEach(([u, v], i) => { const [p, q] = ring[(i + 1) % n]; flat(b, [[u, -0.3, v], [p, -0.3, q], [p, 0.3, q], [u, 0.3, v]], [u + p, 0, v + q]); });
    // p(i, j, k): a corner of the cube, from -1 to 1.
    const p = (i, j, k) => { const u = i * a, h = j * a; return [u * c - h * s, 0.45 + a * (c + s) + u * s + h * c, k * a]; };
    const sides = [[[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]], [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]], [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]], [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]]];
    for (const [[i, j, k], corners] of sides) {
      b.use(DARK, KIND.paint, { night: 0.4 });
      flat(b, corners.map((q) => p(...q)), [i * c - j * s, i * s + j * c, k]);
      if (!j) board(o, 'cube', corners.map((q) => { const [u, h, v] = p(...q.map((v2, m) => ([i, j, k][m] ? v2 * 1.012 : v2 * 0.94))); return [u, h, v]; }));
    }
    for (let i = 0; i < 8; i++) { const [u, v] = [Math.cos((i / 8) * 6.2832) * r, Math.sin((i / 8) * 6.2832) * r], [p2, q] = [Math.cos(((i + 1) / 8) * 6.2832) * r, Math.sin(((i + 1) / 8) * 6.2832) * r]; o.wall(u, v, p2, q, -1, 5); }
  });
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
    for (const k of s > 5 && s < 26 ? [1] : [-1, 1]) b.tube(w.at(s, y - 6, k * half), w.at(s, y + 0.2, k * half), 0.05, 0.05, 4);
    for (let k = 0; k < count; k++) {
      const a = mix(-half, half, k / count), c = mix(-half, half, (k + 1) / count), m = (a + c) / 2, h = dip(m) - 0.35;
      b.use(0x2a2a2a, KIND.paint, { night: 0.4 }).beam(w.at(s, dip(a), a), w.at(s, dip(c), c), 0.03);
      b.use(0xd81c1c, KIND.cloth, { night: 0.5, glow: 0.16, lit: 0.1 }).tube(w.at(s, h - 0.22, m), w.at(s, h, m), 0.16, 0.27, plain ? 5 : 6).tube(w.at(s, h, m), w.at(s, h + 0.22, m), 0.27, 0.16, plain ? 5 : 6);
    }
  }
  const stalls = [['satay', 0xc8372d], ['noodles', 0xe07b1a], ['coconut', 0x1f7a3d], ['lemak', 0xf2c417]], many = plain ? 4 : ALOR_STALLS.length;
  for (let i = 0; i < many; i++) {
    yield;
    const [x, z, turn] = ALOR_STALLS[i], [name, color] = stalls[i % 4];
    stall(t, x, z, turn, name, [color, 0xf3efe2], { tables: plain || turn > 0 ? 0 : 1 });
  }
}
