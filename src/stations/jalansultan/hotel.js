// The houses 6 and 7 of Jalan Sultan, two narrow towers whose ends look west over the gap: a pale blue one, and the dark D Loft Hotel, which has an open floor with water tanks below its steel roof.
// Behind them the white house, 11, of which one sees the end and the bare side, and the end of a low pale house between, 13. All of it stands 5 cm before the bodies that the city draws. Behind the food front it begins 3 m over the ground.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { beside, niche, opening, pane, plate, soft, strip } from '../kit/shapes.js';
import { aircon, card, dice, pipe, turned } from '../kit/things.js';

const BLUE = 0xb7c0d0, BAND = 0xdadad5, DARK = 0x3e4147, GLOSS = 0x2a2c31, WHITE = 0xe7e1db, RED = 0x7d2b2e, BARE = 0x927d73;
const Z = 0.05, FOOT = 3, LONG = 32.7; // the plates stand so far before the bodies, they begin at this height, and the towers are so long
const FLOORS = [6.9, 10.27, 13.65, 17, 20.4], EAVE = 26.1; // 6: the tops of its white bands, where a floor begins; its roof
const LOUVRES = [[6.9, 9.65], [10.2, 13], [13.55, 16.3], [16.9, 19.6], [20.2, 23]], DECK = 24.5, TOP = 28.6; // 7: from where to where the louvres go; the open floor and the roof over it
const HOODS = [9, 12.5, 16, 19.5, 23.1], COLUMNS = [14.9, 18.6, 22.3, 26, 29.7]; // 7: the small windows of its long side
const SOUTH = (w) => [w + 0.55, -34.24]; // where the long side of 11 ends
const BLOWERS = 0x4c4f55; // the air-con boxes of the dark tower are dark as well

const plaster = (b, color, tint = 0.6, night = 0.13) => b.use(color, KIND.plaster, { night, tint });
export const far = (o, n) => ({ 6: pale, 7: dark, 11: white, 13: low })[n](o);

function pale(o) {
  const { b, plain, wide: w } = o;
  plaster(b, BLUE, 0.75);
  strip(b, -Z, w, FOOT, EAVE, Z, 0.9, 1);
  plaster(b, BAND, 1);
  for (const y of FLOORS) strip(b, -Z, w, y - 0.63, y, Z + 0.012);
  for (const [i, y] of FLOORS.entries()) {
    // A window of two panes, two boxes below it, blocks with holes up to the next band.
    pane(o, { x0: 2.4, x1: 3.5, y0: y + 1.03, y1: y + 2.2, z: Z + (plain ? 0.014 : 0.04), side: plain ? 0 : 0.05, frame: 0xc9c8c0, glass: 0x4b423b, bars: [[0.5], []], bar: 0.06, room: [0, 0.7, 0, 0, 0.5][i], deep: 0.005 });
    board(o, 'vents', [[4, y + 0.04, Z + 0.012], [5.5, y + 0.04, Z + 0.012], [5.5, y + 2.7, Z + 0.012], [4, y + 2.7, Z + 0.012]], true);
    for (const x of [1.75, 2.66]) aircon(o, x, y + 0.42, { z: Z, w: 0.8 });
    if (!plain) for (const s of i < 4 ? [1.05, 1.66] : [1.05]) b.use(0xd4d2ca, 0, { night: 0.18 }).box(3.62, 3.93, y + s, y + s + 0.54, 0.12, 0.88, 'xXyYZ');
  }
  if (!plain) for (const x of [0.75, 1.75, 2.75, 3.85]) aircon(o, x, 5.72, { z: Z, w: 0.8 });
  // The top floor: a teal shutter over a dark opening, blocks with holes, grey ones on the left.
  b.use(0x23292e, KIND.room, { night: 0.08 });
  strip(b, 1.65, 3.2, 24.9, 25.3, Z + 0.014);
  b.use(0x346d83, KIND.louver, { night: 0.12 });
  strip(b, 1.65, 3.2, 25.25, 26, Z + 0.02);
  b.use(0x8d98a9, KIND.concrete, { night: 0.1 });
  strip(b, 0.3, 1.45, 23.7, 24.85, Z + 0.014);
  board(o, 'vents', [[4, 23.8, Z + 0.012], [5.5, 23.8, Z + 0.012], [5.5, 25, Z + 0.012], [4, 25, Z + 0.012]], true);
  b.use(0xe1e2df, KIND.paint, { night: 0.15 });
  pipe(b, [[0.22, FOOT, 0.14], [0.22, 24.9, 0.14], [-0.02, 25.15, 0.1]], 0.085, plain ? 4 : 7);
  if (!plain) pipe(b, [[3.8, 7, 0.12], [3.8, 25.2, 0.12], [3.3, 25.35, 0.12]], 0.06, 6);
  // The thin roof, and an old block of bare concrete on it.
  b.use(0x8f8e8a, KIND.concrete, { night: 0.1 }).box(-0.3, w, EAVE, EAVE + 0.14, -LONG - 0.1, 0.38, 'xyYZz');
  b.use(0x89827a, KIND.concrete, { night: 0.08 }).box(3.4, w - 0.02, EAVE + 0.13, 27.95, -4.4, -0.35, 'xXYZz');
  b.use(0x2b2c2e, 0, { night: 0.06 });
  for (const x of [3.95, 4.6, 5.2]) strip(b, x, x + 0.26, 26.65, 27.3, -0.336);
  // Its side to the north, over the low house beside it, and its other end.
  plaster(b, BLUE, 0.85, 0.08);
  beside(o, [0, -LONG], [0, 0], (s) => {
    strip(s.b, -Z, s.wide + Z, 7, EAVE, Z, 0.9, 1);
    if (plain) return;
    plaster(s.b, BAND, 1, 0.08);
    for (const y of FLOORS.slice(1)) strip(s.b, -Z, s.wide + Z, y - 0.63, y, Z + 0.012);
  });
  beside(o, [w, -LONG], [0, -LONG], (s) => strip(s.b, 0, s.wide + Z, 6, EAVE, Z, 0.9, 1));
}

function dark(o) {
  const { b, plain, wide: w } = o, open = [1.1, 5.9, DECK, 28.3];
  plaster(b, DARK, 0.35, 0.1);
  plate(b, opening(0, w + Z, FOOT, TOP), [opening(...open)], { z: Z });
  plaster(b, 0x2c2e33, 0.2, 0.08);
  niche(b, ...open, -3.8, Z, 0.75);
  plaster(b, DARK, 0.35, 0.1);
  b.box(6.2, w + Z, FOOT, DECK - 0.015, Z, Z + 0.07, plain ? 'Z' : 'xXYZ');
  // The edge of the open floor, and two tanks on it.
  b.use(0x575b62, KIND.concrete, { night: 0.1 }).box(0, w, DECK - 0.45, DECK, Z, 0.2, 'xXyYZ');
  b.use(0xa62f2b, KIND.paint, { night: 0.12 });
  turned(b, 1.85, DECK, -0.85, [[0, 0.56], [1.85, 0.56], [2, 0.44], [2.02, 0]], plain ? 7 : 12);
  b.use(0xb9bdbf, KIND.steel, { night: 0.12 });
  turned(b, 3.4, DECK, -0.8, plain ? [[0, 0.48], [1.2, 0.48], [1.35, 0]] : [[0, 0.46], [0.28, 0.46], [0.34, 0.5], [0.4, 0.46], [0.68, 0.46], [0.74, 0.5], [0.8, 0.46], [1.15, 0.46], [1.32, 0.2], [1.34, 0]], plain ? 7 : 12);
  for (const [i, [y0, y1]] of LOUVRES.entries()) {
    // Slats in a frame, two small windows, a column of boxes between them.
    b.use(0x33363b, KIND.louver, { night: 0.07 });
    strip(b, 4.1, 6.05, y0, y1, Z + 0.03);
    if (!plain) { b.use(GLOSS, 0, { night: 0.08 }); for (const [p, q, r, s] of [[4.04, 4.12, y0, y1], [6.03, 6.11, y0, y1], [4.04, 6.11, y0 - 0.07, y0], [4.04, 6.11, y1, y1 + 0.07]]) b.box(p, q, r, s, Z, 0.17, 'xXyYZ'); }
    for (const [x, tint] of [[0.85, [0, 0.5, 0, 0.65, 0][i]], [3, [0.6, 0, 0, 0.4, 0][i]]]) pane(o, { x0: x, x1: x + 0.8, y0: y0 + 1.05, y1: y0 + 2.2, z: Z + (plain ? 0.014 : 0.03), side: 0.06, frame: GLOSS, glass: 0x3c4146, bars: [[0.5], []], bar: 0.03, room: tint, deep: 0.005 });
    for (const [x, y] of [...(i < 4 ? [[0.85, 0.42], [2.02, 0.45], [2.02, 1.09], [2.02, 1.73]] : []), [2.98, 0.48]]) if (!plain || x > 2) aircon(o, x, y0 + y, { w: 0.74, z: Z, color: BLOWERS });
  }
  if (!plain) for (const x of [1.95, 2.95, 3.95, 4.95]) aircon(o, x, DECK - 0.95, { w: 0.72, z: Z, color: BLOWERS });
  // The steel roof. It stands out to the south, and is a little lower there.
  const edge = [[-0.15, TOP + 0.35], [w + 1.3, TOP - 0.25]], [[l, high], [r, low]] = edge, z0 = 0.4, z1 = -LONG - 0.3;
  b.use(0x33363c, KIND.ribs, { night: 0.08 });
  b.face([[l, high, z0], [r, low, z0], [r, low, z1], [l, high, z1]], null, [[0, 0], [0, r - l], [z0 - z1, r - l], [z0 - z1, 0]]);
  soft(b, [[l, high - 0.14, z1], [r, low - 0.14, z1], [r, low - 0.14, z0], [l, high - 0.14, z0]], [0.6, 0.6, 0.75, 0.75]);
  b.use(GLOSS, 0, { night: 0.08 });
  b.face([[l, high - 0.14, z0], [r, low - 0.14, z0], [r, low, z0], [l, high, z0]]).face([[r, low - 0.14, z0], [r, low - 0.14, z1], [r, low, z1], [r, low, z0]]).face([[l, high - 0.14, z1], [l, high - 0.14, z0], [l, high, z0], [l, high, z1]]).face([[r, low - 0.14, z1], [l, high - 0.14, z1], [l, high, z1], [r, low, z1]]);
  // The long side to the street, over the low row: plain, then five columns of small windows below dark hoods. The open floor goes along it as a dark strip between posts.
  beside(o, [w, 0], [w + 0.22, -LONG], (s) => {
    const { b: c, wide: d } = s;
    plaster(c, DARK, 0.45, 0.1);
    strip(c, -Z, d + Z, 3.5, DECK, Z);
    strip(c, -Z, d + Z, DECK, 25.6, Z);
    strip(c, -Z, d + Z, 27.9, TOP + 0.2, Z);
    for (const x of [0, 6.4, 12.9, 19.4, 25.9, d - 0.3]) strip(c, x, x + 0.3, 25.6, 27.9, Z);
    c.use(0x1d1f22, 0, { night: 0.05 });
    strip(c, 0.3, d - 0.3, 25.6, 27.9, -0.12, 1, 0.8);
    c.use(0x595d64, KIND.concrete, { night: 0.1 });
    for (const y of [DECK - 0.45, 21.05, 17.7, 14.4, 11.05]) if (!plain || y > 20) c.box(0, d, y, y + (y > 22 ? 0.45 : 0.1), Z, Z + 0.05, 'yYZ');
    for (const [k, y] of HOODS.entries()) for (const [i, x] of COLUMNS.entries()) {
      if (k === 4 && i === 4) continue;
      c.use(0x3b4248, KIND.room, { night: 0.07, tint: (k * 7 + i * 3) % 5 === 0 ? 0.55 : 0 });
      strip(c, x, x + 0.95, y - 1.35, y - 0.2, Z + 0.014);
      c.use(GLOSS, 0, { night: 0.08 });
      if (plain) { c.box(x - 0.15, x + 1.1, y - 0.15, y + 0.25, Z, 0.5, 'yZ'); continue; }
      strip(c, x + 0.45, x + 0.5, y - 1.35, y - 0.2, Z + 0.024);
      // The hood: a slanting plate with two cheeks.
      const p = [x - 0.15, x + 1.1], up = [y + 0.3, Z], out = [y - 0.12, 0.6];
      c.face([[p[0], ...out], [p[1], ...out], [p[1], ...up], [p[0], ...up]]).face([[p[0], out[0] - 0.02, out[1]], [p[0], up[0] - 0.1, Z], [p[1], up[0] - 0.1, Z], [p[1], out[0] - 0.02, out[1]]]);
      for (const [q, turn] of [[p[0], false], [p[1], true]]) { const cheek = [[q, out[0] - 0.02, Z], [q, ...out], [q, ...up]]; c.face(turn ? [...cheek].reverse() : cheek).face(turn ? cheek : [...cheek].reverse()); }
    }
  });
  plaster(b, DARK, 0.45, 0.08);
  beside(o, [w + 0.22, -LONG], [w - 5.8, -LONG], (s) => strip(s.b, -Z, s.wide, 4, TOP - 0.1, Z));
}

// The white house behind: its end has blocks with holes and wide windows, and two dark red ledges that curl up at the corner. Its long side is bare.
function white(o) {
  const { b, plain, wide: w } = o, H = 25.5;
  plaster(b, WHITE, 0.45, 0.14);
  strip(b, -Z, w + Z, 7, H, Z);
  for (const [i, y] of [11.5, 15.1, 18.7, 22.3].entries()) {
    board(o, 'holes', [[0.12, y - 0.3, Z + 0.012], [1.5, y - 0.3, Z + 0.012], [1.5, y + 1.7, Z + 0.012], [0.12, y + 1.7, Z + 0.012]], true);
    pane(o, { x0: 1.85, x1: 3.3, y0: y, y1: y + 1.6, z: Z + (plain ? 0.014 : 0.03), side: plain ? 0 : 0.06, frame: 0xcfcabd, glass: 0x3b4246, bars: [[0.5], [0.5]], bar: 0.06, room: i === 2 ? 0.6 : 0, deep: 0.005 });
  }
  for (const y of [13.66, 17.3]) {
    // The upper edge of a ledge, from the left to its curl at the corner.
    const edge = [[-0.1, y + 0.55], [w - 1.15, y + 0.55], [w - 0.7, y + 0.66], [w - 0.35, y + 0.95], [w - 0.12, y + 1.35], [w + 0.12, y + 1.35]], ring = [[-0.1, y], [w + 0.12, y], ...[...edge].reverse()], out = 0.5;
    b.use(RED, KIND.paint, { night: 0.12 });
    plate(b, ring, [], { z: out });
    for (let i = 1; i < edge.length; i++) b.face([[...edge[i - 1], out], [...edge[i], out], [...edge[i], Z], [...edge[i - 1], Z]]);
    b.box(-0.1, w + 0.12, y, y + 0.55, Z, out, 'xyX');
    b.face([[w + 0.12, y + 0.55, out], [w + 0.12, y + 0.55, Z], [w + 0.12, y + 1.35, Z], [w + 0.12, y + 1.35, out]]);
  }
  b.use(0xb9b3a8, KIND.concrete, { night: 0.1 }).box(-0.12, w + 0.1, H, H + 0.25, -34.3, 0.25, 'xXyYZz');
  beside(o, [w, 0], SOUTH(w), (s) => {
    const { b: c, wide: d } = s;
    c.use(BARE, KIND.plaster, { night: 0.08, tint: 1 });
    for (const [l, r, light] of [[-Z, 9.4, 1], [9.4, 21, 0.94], [21, d + Z, 1.03]]) strip(c, l, r, 7, H, Z, light, light * 0.96);
    if (plain) return;
    c.use(0x6b5a52, 0, { night: 0.06 });
    for (const x of [9.4, 21]) strip(c, x - 0.04, x + 0.04, 7, H, Z + 0.012);
  });
}

// The low house between the white one and the towers: its end is a plain pale wall.
function low(o) {
  const { b, plain, wide: w } = o, H = 7.8;
  plaster(b, 0xcfc8b8, 0.8, 0.14);
  strip(b, -Z, w + Z, -0.9, H, Z);
  b.use(0x9b948a, KIND.concrete, { night: 0.12 }).box(-0.05, w + 0.05, H - 0.42, H - 0.24, Z, 0.32, plain ? 'yZ' : 'xXyYZ');
  b.use(0x4d4a46, KIND.louver, { night: 0.12 });
  strip(b, 0.7, 3.1, -0.9, 2.5, Z + 0.014);
  b.use(0x3b3f41, KIND.room, { night: 0.1 });
  strip(b, 4, 5.1, 4.2, 5.3, Z + 0.014);
  if (plain) return;
  aircon(o, 4.1, 3.2, { z: Z });
  b.use(0xdcdad3, KIND.paint, { night: 0.14 });
  pipe(b, [[3.6, -0.9, 0.11], [3.6, H - 0.4, 0.11]], 0.05, 6);
}

export function near(o, n) {
  const { b, plain, wide: w } = o, chance = dice(n);
  if (plain) return;
  if (n === 6) {
    // The fans of the boxes.
    const front = Z + 0.43;
    for (const [x, y] of [...FLOORS.flatMap((f) => [[1.75, f + 0.42], [2.66, f + 0.42]]), ...[0.75, 1.75, 2.75, 3.85].map((x) => [x, 5.72])]) board(o, 'fan', [[x, y, front], [x + 0.8, y, front], [x + 0.8, y + 0.56, front], [x, y + 0.56, front]], true);
    b.use(0x2f3032, 0, { night: 0.1 });
    for (const y of FLOORS) pipe(b, [[3.58, y + 0.5, 0.1], [3.58, y + 2.6, 0.1], [3.72, y + 2.75, 0.1]], 0.03, 5);
    b.use(0x55585c, 0, { night: 0.08 });
    for (const [x, z, h] of [[4.4, -1.6, 2.3], [5.1, -2.4, 1.8], [3.9, -3.2, 1.5]]) b.beam([x, 27.9, z], [x, 27.9 + h, z], 0.04).beam([x - 0.5, 27.8 + h, z], [x + 0.5, 27.8 + h, z], 0.03);
  }
  if (n === 7) {
    // Pipes and cables that run along the wall, a pale pipe beside the louvres, a small sign on each box.
    b.use(GLOSS, 0, { night: 0.08 });
    for (const [y0] of LOUVRES) pipe(b, [[0.18, y0 + 2.86, 0.12], [2.6, y0 + 2.86, 0.12], [2.75, y0 + 2.7, 0.12], [2.75, y0 + 0.5, 0.12]], 0.035, 5);
    pipe(b, [[0.12, FOOT, 0.12], [0.12, 27.6, 0.12]], 0.07, 6);
    b.use(0xbfc2c3, KIND.paint, { night: 0.12 });
    pipe(b, [[3.92, 5, 0.13], [3.92, 23.6, 0.13]], 0.045, 6);
    for (const [y0] of LOUVRES.slice(0, 4)) for (const [x, y] of [[0.85, 0.42], [2.02, 0.45], [2.02, 1.09], [2.02, 1.73], [2.98, 0.48]]) strip(b, x + 0.5, x + 0.64, y0 + y + 0.4, y0 + y + 0.46, Z + 0.425);
    b.use(0x26282c, 0, { night: 0.08 });
    for (const [y0] of LOUVRES) for (let i = 0; i < 3; i++) { const x = chance(2.1, 2.9); b.beam([x, y0 + 0.4, 0.09], [x + chance(-0.3, 0.3), y0 + 2.8, 0.09], 0.02); }
    b.use(0xb6babc, KIND.steel, { night: 0.1 });
    pipe(b, [[5.1, DECK, 0], [5.1, 26.1, 0], [5.8, 26, 0]], 0.03, 5);
  }
  if (n === 11) {
    // Plants that grow out of the bare side below its edge, two antennas.
    beside(o, [w, 0], SOUTH(w), (s) => { for (const [x, y, h] of [[27.5, 24.6, 1.7], [30.2, 24.9, 1.3], [3.2, 25.2, 0.9]]) card(s, 'shrub', x, y, 0.2, h * 1.1, h, 0.2, -0.2); });
    b.use(0x55585c, 0, { night: 0.08 });
    for (const [x, z] of [[1.4, -2], [3.9, -5]]) b.beam([x, 25.7, z], [x, 28.4, z], 0.05).beam([x - 0.6, 28, z], [x + 0.6, 28, z], 0.03).beam([x - 0.45, 27.6, z], [x + 0.45, 27.6, z], 0.03);
  }
}

// Blocks with holes: nx in a row, ny rows, the wall, the holes and the edge that catches the light.
const holes = (nx, ny, [wall, hole, light], [high, wide]) => (g, w, h) => {
  g.fillStyle = wall;
  g.fillRect(0, 0, w, h);
  const sx = w / nx, sy = h / ny;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    g.fillStyle = hole;
    g.fillRect(sx * (i + (1 - wide) / 2), sy * (j + (1 - high) / 2), sx * wide, sy * high);
    g.fillStyle = light;
    g.fillRect(sx * (i + (1 - wide) / 2), sy * (j + (1 + high) / 2), sx * wide, 1.5);
  }
};
export const boards = {
  vents: { w: 108, h: 192, paint: holes(6, 19, ['#b3bccd', '#4d566a', '#d5dbe4'], [0.52, 0.8]) },
  holes: { w: 96, h: 136, paint: holes(5, 7, ['#dfd9d1', '#7f7a72', '#f0ece6'], [0.6, 0.62]) },
};
