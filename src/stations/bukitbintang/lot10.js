// Lot 10: the green house on the south-east corner of the crossing, with the glass part behind its food houses, and the square
// before its corner with the box of screens.
// Looked up on 24 December 2026 in Google Street View of 2024 and in photos, see docs/handover/bukitbintang.md, chapter 5.

import { KIND } from '../../world/build.js';
import { UP, back, flat, front, mix } from '../../world/fronts.js';
import { board, clad, standing } from '../parts.js';
import { DARK, outside, screen } from './helpers.js';

// The pictures of this place's fronts, painted into the second sheet of the station (`pictures` in the file of the station).
// Names must be different from all other boards and pictures, so begin them with the name of the place.
export const PICTURES = {
  // On the green frame at the end of the wide bridge from the station.
  lot10Welcome: { text: 'Welcome', ink: '#ffffff', back: '#0e6b45', w: 340, h: 44, weight: 700 },
};

const LOT10 = [[30.9, 1341], [27.4, 1336.3], [19.7, 1321], [14.9, 1306], [14.6, 1301.9], [-0.2, 1257.9], [-1.4, 1253.3], [-2.1, 1248.2], [-2, 1243.5], [-1.3, 1238.7], [0.6, 1233.8], [3.5, 1229], [7.1, 1225], [11.7, 1221], [28.2, 1208.6]];

// Lot 10: high shop windows, folded white metal above them, and at the top the wide green band with two red lines.
function house(t, y) {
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

// y(ring): the height of the street there, as the houses of the map have it.
export function lot10(t, street) {
  house(t, street([...LOT10, [77.5, 1274.3], [86.9, 1305.9], [44.9, 1339.9]]));
  annex(t, street([...ANNEX, [64.5, 1369.9], [42.6, 1342]]));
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
