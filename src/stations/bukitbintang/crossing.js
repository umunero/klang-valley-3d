// The four corners of the crossing of Jalan Bukit Bintang and Jalan Sultan Ismail, except Lot 10 (lot10.js): McDonald's with its
// giant screens, WOLO, Yayasan Selangor (now Redland), the red tower behind them, the red places for motorbikes, and the traffic lights.

import { KIND } from '../../world/build.js';
import { UP, flat, front, mix } from '../../world/fronts.js';
import { clad, nameOn, standing } from '../parts.js';
import { outside, round, screen } from './helpers.js';

// The pictures of this place's fronts, painted into the second sheet of the station (`pictures` in the file of the station).
// Names must be different from all other boards and pictures, so begin them with the name of the place.
export const PICTURES = {};

// ---------- the crossing (its yellow stripes: shared/stations.js) ----------

// Red ground in front of the stripes, where motorbikes wait: [middle, the way the traffic comes from, width].
export const ZONES = [[[-37, 1258.9], [0.316, 0.949], 9.6], [[-13.6, 1219.9], [0.807, -0.59], 9.6]];

export function zones(t) {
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

// The round house on the other side: a band of grey stone, and above it screens that are higher than the house.
const PLAZA = [[-70.4, 1194.8], [-68.6, 1200.6], [-66.1, 1209.4], [-65.1, 1220.8], [-69.1, 1233], [-76.7, 1242.3], [-83.9, 1247.9], [-88.7, 1251.7], [-93.6, 1255.4]];
export function plaza(t, street) {
  const y = street([[-65.1, 1220.8], [-69.1, 1233], [-95.2, 1222.7]]);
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
export function wolo(t, street) {
  const y = street([...WOLO, [58, 1146.5], [41.9, 1125]]);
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
export function yayasan(t, street) {
  const y = street([...YAYASAN, [-54.7, 1325.9]]);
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

// The red brown tower behind McDonald's, with a pointed roof. It closes the view along Jalan Sultan Ismail.
export function redTower(t, street) {
  const y = street([[-81.9, 1045.7], [-111.9, 1079.1]]);
  const ring = [[-109.4, 1043.8], [-81.9, 1045.7], [-84.1, 1076.5], [-88.9, 1080.7], [-111.9, 1079.1], [-109.4, 1043.8]], bands = [];
  for (let k = 0; k < 16; k++) bands.push({ to: y + 15 + k * 6, color: 0x6e3a34, kind: KIND.stone, night: 0.15 }, { to: y + 18 + k * 6, color: (n) => (n % 2 ? 0x34434c : 0x6e3a34), kind: KIND.panel, night: 0.1 });
  bands.push({ to: y + 113, color: 0x8f5347, kind: KIND.stone, night: 0.1, out: 0.5 });
  clad(t, ring, [-96, 1062], y + 12, bands, { panel: 4 });
  t.b.use(0x4e7f78, KIND.ribs, { night: 0.1 });
  const top = [-96, y + 132, 1062];
  for (let i = 1; i < ring.length; i++) { const [p, q] = [ring[i - 1], ring[i]]; flat(t.b, [[p[0], y + 113, p[1]], [q[0], y + 113, q[1]], top], [(p[0] + q[0]) / 2 + 96, 8, (p[1] + q[1]) / 2 - 1062]); }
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
