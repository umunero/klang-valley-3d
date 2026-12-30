// House 8 of Jalan Sultan: the low pink row to the gate of Petaling Street. A black part at its beginning, shops below a blue-green awning, billboards on a frame of steel over its roof, a bakery at its end.
// The street goes up 1.4 m along it, the cornice stays level: awnings, boards and lintels go up with the street. What the shops are called and what lies behind the billboards is not known, so they get plain words.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { UP } from '../kit/ground.js';
import { arched, beside, moulding, opening, pane, plate, soft, stepped, strip, tiles } from '../kit/shapes.js';
import { across, aircon, awning, dice, pipe, sign, turned, wire, words } from '../kit/things.js';
import { BACK } from './plan.js';

const PINK = 0xdab3a9, TRIM = 0xe9d5cc, INK = 0x2b2d31, AWNING = 0x3b8582, CREAM = 0xe9e5dc, SAGE = 0x9fac9a;
const BLACK = 3.4, BAKERY = 30.4, FOOT = -1.4; // where the black part ends, where the bakery begins, how deep the walls go
const TOP = 7.7, LEDGE = 3.86; // the cornice and the ledge below the windows
const BAY = 3.42, POST = 0.34, DEPTH = 0.34, BAYS = 8; // the shops of the pink part, the posts between them
const foot = (x) => -0.4 + 0.0282 * x; // how high the pavement lies before the house in the photos, x metres along it: the heights of the shops are counted from there
const ground = (o, x) => o.low(x, -0.6) + UP; // and how high our pavement lies
const lintel = (x) => 2.42 + 0.55 * foot(x); // the lower edge of the wall over the shops
const DEEP = -BACK.row + 0.04;
const FACES = [[4.9, 12.3], [12.4, 19.8], [19.9, 27.5]], FACE = [8.4, 11.15]; // the billboards

const plaster = (b, color, tint = 0.6, night = 0.2) => b.use(color, KIND.plaster, { night, tint });

export function far(o) {
  black(o);
  pink(o);
  bakery(o);
  roofs(o);
  billboards(o);
}
const start = (i) => BLACK + i * BAY; // where bay i of the shops begins

// The black part: a wall like painted steel with one wide window, a door below, a tank on its roof.
function black(o) {
  const { b, plain } = o, y0 = foot(1.7);
  b.use(INK, KIND.panel, { night: 0.18 });
  plate(b, opening(0, BLACK, FOOT, 7.4), plain ? [] : [opening(0.45, 2.95, y0 + 0.05, y0 + 2.75)], { deep: 0.3 });
  beside(o, [0, -6], [0, 0], (s) => { s.b.use(INK, KIND.panel, { night: 0.12 }); strip(s.b, 0, s.wide, 3, 7.4, 0); });
  b.use(0x3f4349, KIND.paint, { night: 0.14 }).box(0, BLACK - 0.01, 7.4, 7.52, -0.24, 0.06, 'xXyYzZ');
  pane(o, { x0: 0.55, x1: 2.85, y0: 4.55, y1: 6.45, z: plain ? 0.014 : 0.03, side: 0.06, frame: 0x4a4e54, glass: 0x39434b, bars: [[0.33, 0.67], []], bar: 0.05, room: 0.35, deep: 0.005 });
  board(o, 'door', [[0.45, y0 + 0.05, plain ? 0.014 : -0.29], [2.95, y0 + 0.05, plain ? 0.014 : -0.29], [2.95, y0 + 2.75, plain ? 0.014 : -0.29], [0.45, y0 + 2.75, plain ? 0.014 : -0.29]]);
  sign(o, 'black', 0.3, 3.1, 2.75, 3.5, { thick: 0.1, frame: 0x1a1b1d, rim: 0.02 });
  o.wall(0, 0, BLACK, 0, FOOT, 4);
}

function pink(o) {
  const { b, plain } = o, end = BAKERY, windows = [0, 1, 2, 3, 4, 5].map((i) => 5.2 + 4.25 * i);
  plaster(b, PINK, 0.55);
  // The wall over the shops goes down to a lintel that goes up with the street, one step for each bay.
  const low = [];
  for (let i = 0; i < BAYS; i++) { const y = lintel(start(i) + BAY / 2); low.push([start(i), y], [Math.min(end, start(i + 1)), y]); }
  plate(b, [...low, [end, 7.24], [BLACK, 7.24]], plain ? [] : windows.map((x) => opening(x, x + 1, 4.75, 6.15)), { deep: 0.16, from: 0.9, to: 0.6 });
  for (const [i, x] of windows.entries()) {
    pane(o, { x0: x, x1: x + 1, y0: 4.75, y1: 6.15, z: plain ? 0.014 : -0.1, side: 0.07, frame: 0xe7ddd4, glass: 0x3d474e, bars: [[0.5], [0.66]], bar: 0.05, room: [0, 0.55, 0, 0, 0.7, 0][i] });
    b.use(TRIM, KIND.plaster, { night: 0.2, tint: 0.4 }).box(x - 0.2, x + 1.2, 6.24, 6.37, 0, 0.16, plain ? 'yZ' : 'xXyYZ').box(x - 0.12, x + 1.12, 4.62, 4.72, 0, 0.1, plain ? 'Z' : 'xXyYZ');
  }
  // The cornice and the ledge.
  b.use(TRIM, KIND.plaster, { night: 0.2, tint: 0.6 });
  const cornice = plain ? [[0, 7.2, 0.6], [0.3, 7.34, 1], [0.3, 7.6], [0, TOP]] : [[0, 7.1, 0.55], [0.06, 7.12, 0.8], [0.06, 7.2, 0.7], [0.14, 7.3, 0.85], [0.28, 7.36, 0.62], [0.28, 7.56, 1.02], [0.33, 7.6, 1.05], [0.33, TOP, 1], [0, TOP, 1]];
  ledge(b, BLACK, end, cornice);
  ledge(b, BLACK, end, plain ? [[0, LEDGE - 0.1, 0.65], [0.14, LEDGE - 0.02], [0.14, LEDGE + 0.1], [0, LEDGE + 0.12]] : stepped(LEDGE - 0.12, [[0.06, 0.05], [0.12, 0.14], [0.05, 0.1]]));
  // The shops, open to the street: posts, and behind them a room with shelves.
  shops(o);
}

// A ledge from x to x.
function ledge(b, x0, x1, profile) {
  const at = (x, [out, y]) => [x, y, out];
  for (let i = 1; i < profile.length; i++) { const p = profile[i - 1], q = profile[i]; soft(b, [at(x0, p), at(x1, p), at(x1, q), at(x0, q)], [p[2] ?? 1, p[2] ?? 1, q[2] ?? 1, q[2] ?? 1]); }
  for (const [x, turn] of [[x0, true], [x1, false]]) { const ring = [...profile.map((p) => at(x, p)), [x, profile.at(-1)[1], -0.01], [x, profile[0][1], -0.01]]; b.face(turn ? ring.reverse() : ring); }
}

const STALLS = ['shelves', 'coffee', 'shelves', 'bags', 'shelves', 'coffee', 'bags', 'shelves'], NAMES = ['kedai1', 'kedai2', 'kedai3', 'kedai4'];
function shops(o) {
  const { b, plain } = o;
  for (let i = 0; i < BAYS; i++) {
    const x0 = start(i), x1 = Math.min(BAKERY, start(i + 1)), y0 = foot((x0 + x1) / 2), y1 = lintel((x0 + x1) / 2), l = x0 + POST, r = x1;
    plaster(b, PINK, 0.8, 0.24);
    b.box(x0, x0 + POST, FOOT, y1, -DEPTH, 0, plain ? (i === 4 ? 'xXZ' : 'XZ') : 'xXzZ'); // left of the fifth one is the shutter, which stands back
    if (r - l < 0.6) continue;
    // One of them has a shutter that is down.
    if (i === 3) {
      b.use(0x8a9294, KIND.louver, { night: 0.27 });
      strip(b, l, r, FOOT, y1, -0.3, 0.95, 0.7);
      o.wall(l, -0.3, r, -0.3, FOOT, 4);
      continue;
    }
    if (plain) { board(o, STALLS[i], [[l, y0, -0.05], [r, y0, -0.05], [r, y1, -0.05], [l, y1, -0.05]]); continue; }
    const z = DEEP + 0.03, color = [0x7f7568, 0x8b7d6b, 0x6f756f, 0x776d69][i % 4];
    b.use(color, KIND.plaster, { night: 0.28, tint: 0.3 });
    soft(b, [[l, FOOT, -DEPTH], [l, FOOT, z], [l, y1, z], [l, y1, -DEPTH]], [0.85, 0.55, 0.45, 0.75]);
    soft(b, [[r, FOOT, z], [r, FOOT, -DEPTH], [r, y1, -DEPTH], [r, y1, z]], [0.55, 0.85, 0.75, 0.45]);
    soft(b, [[l, y1, z], [r, y1, z], [r, y1, 0], [l, y1, 0]], [0.45, 0.45, 0.7, 0.7]);
    board(o, STALLS[i], [[l, ground(o, l) + 0.02, z], [r, ground(o, r) + 0.02, z], [r, y1, z], [l, y1, z]]);
    o.wall(l, z, r, z, FOOT, 4);
    // A counter, or a table with goods that stands half in the street.
    b.use([0x7a5a3c, 0x8f938f, 0x6b4636, 0x5b6a70][i % 4], KIND.paint, { night: 0.3 }).box(l + 0.25, l + 1.75, FOOT, y0 + 0.86, -0.75, -0.2, 'xXYZ');
    o.wall(l + 0.25, -0.2, l + 1.75, -0.2, FOOT, 1.6);
  }
  for (const x of [...Array(BAYS).keys()].map(start)) o.wall(x, 0, x + POST, 0, FOOT, 4);
  o.wall(0, DEEP, BAKERY, DEEP, FOOT, 4);
  // The boards over the shops lie between lintel and ledge, four of them, and one that is blank.
  for (const [i, name, l, r] of [[0, 'blank', 0.5, 6.3], [2, 'kedai1', 0.35, 3], [3, 'kedai2', 0.35, 3.1], [5, 'kedai3', 0.35, 3], [6, 'kedai4', 0.35, 3.1]]) {
    const x = start(i), y = lintel(x + BAY / 2) + 0.55;
    if (name === 'blank') { b.use(0xd3c9b2, KIND.paint, { night: 0.22 }).box(x + l, x + r, 3.98, 4.6, 0.02, 0.14, 'xXyYZ'); continue; }
    sign(o, name, x + l, x + r, y, Math.min(LEDGE - 0.16, y + 0.62), { thick: 0.09, frame: 0x3b3a38, rim: 0.02 });
  }
  // The awning goes up in four pieces.
  const parts = [[BLACK, start(2)], [start(2), start(4)], [start(4), start(6)], [start(6), 27.2]];
  for (const [x0, x1] of parts) { const y = lintel((x0 + x1) / 2); awning(b, x0 + 0.03, x1 - 0.03, y - 0.02, y + 0.52, 1.15, AWNING, { hem: 0.2, every: 0.45, stripe: 0x357774, plain }); }
}

// The bakery: white over grey-green, a window with a round head and bars, white letters with a dark rim. It has its own floor, and goes on to the gate.
function bakery(o) {
  const { b, plain, wide: w } = o, x0 = BAKERY, y0 = foot(33.8), window = [x0 + 2.35, x0 + 4.4, 3.75, 5.2], top = 3.3;
  plaster(b, CREAM, 0.5, 0.22);
  plate(b, opening(x0, w, 5.15, 7.24), [], {});
  plaster(b, SAGE, 0.5, 0.22);
  const hole = opening(...window, 0.85, plain ? 5 : 10);
  plate(b, opening(x0, w, top, 5.15), [], {});
  arched(o, { x0: window[0], x1: window[1], y0: window[2], y1: window[3], rise: 0.85, z: 0.05, side: 0.08, frame: 0xc3ac83, glass: 0x4d3a2e, bars: [[0.2, 0.4, 0.6, 0.8], [0.3, 0.55]], bar: 0.045, room: 0.75, deep: 0.02 });
  b.use(0x8f9a8a, KIND.plaster, { night: 0.22, tint: 0.3 });
  moulding(b, [hole[1], ...hole.slice(2), hole[0]].map(([x, y]) => [x, y]).reverse(), plain ? [[0, 0, 0.7], [0.03, 0.09], [0.13, 0.09], [0.13, 0]] : [[0, 0.04, 0.6], [0, 0.1, 0.95], [0.1, 0.11, 1.05], [0.13, 0.06, 0.8], [0.13, 0, 0.7]]);
  b.use(0xefebe2, KIND.plaster, { night: 0.22, tint: 0.4 });
  ledge(b, x0 - 0.05, w + 0.05, plain ? [[0, 7.2, 0.6], [0.31, 7.34, 1], [0.31, 7.6], [0, TOP + 0.01]] : [[0, 7.1, 0.55], [0.08, 7.14, 0.8], [0.08, 7.22, 0.7], [0.18, 7.32, 0.85], [0.34, 7.37, 0.62], [0.34, 7.6, 1.02], [0.3, TOP + 0.01, 1.05], [0, TOP + 0.01, 1]]);
  // Letters in white boxes: each has a dark rim, so that one reads them on the white wall.
  board(o, 'something', [[x0 + 0.85, 6.3, 0.09], [w - 0.75, 6.3, 0.09], [w - 0.75, 7.02, 0.09], [x0 + 0.85, 7.02, 0.09]]);
  board(o, 'bakery', [[x0 + 1.55, 5.48, 0.09], [w - 1.5, 5.48, 0.09], [w - 1.5, 6.2, 0.09], [x0 + 1.55, 6.2, 0.09]]);
  // A flat steel canopy over dark shops: a stall with a red board on the left, a door on the right.
  b.use(0x5d554d, KIND.panel, { night: 0.25 }).box(x0 - 0.02, w + 0.1, top - 0.28, top + 0.08, 0, 1.05, 'xXyYZ');
  plaster(b, 0x8d9a8a, 0.6, 0.24);
  for (const [l, r] of [[x0, x0 + 0.3], [x0 + 3.35, x0 + 3.65], [w - 0.32, w]]) { b.box(l, r, FOOT, top, -DEPTH, 0, plain ? 'xXZ' : 'xXzZ'); o.wall(l, 0, r, 0, FOOT, 4); }
  for (const [l, r, name] of [[x0 + 0.3, x0 + 3.35, 'counter'], [x0 + 3.65, w - 0.32, 'cakes']]) {
    const z = plain ? -0.05 : DEEP + 0.03;
    if (!plain) {
      b.use(0x5c4e42, KIND.plaster, { night: 0.27, tint: 0.2 });
      soft(b, [[l, FOOT, -DEPTH], [l, FOOT, z], [l, top, z], [l, top, -DEPTH]], [0.9, 0.6, 0.5, 0.8]);
      soft(b, [[r, FOOT, z], [r, FOOT, -DEPTH], [r, top, -DEPTH], [r, top, z]], [0.6, 0.9, 0.8, 0.5]);
      soft(b, [[l, top, z], [r, top, z], [r, top, 0], [l, top, 0]], [0.5, 0.5, 0.75, 0.75]);
    }
    board(o, name, [[l, ground(o, l) + 0.02, z], [r, ground(o, r) + 0.02, z], [r, top, z], [l, top, z]]);
    o.wall(l, z, r, z, FOOT, 4);
  }
  sign(o, 'red', x0 + 0.35, x0 + 3.3, 2.42, 2.96, { z: 0.06, thick: 0.08, frame: 0x5a1c17, rim: 0.02 });
  // Its side to Petaling Street: plain, white over grey-green, with pipes and a board that hangs across.
  beside(o, [w, 0], [w, -6.2], (s) => {
    const { b: c } = s;
    plaster(c, SAGE, 0.7, 0.2);
    strip(c, 0, s.wide, FOOT + 0.6, 5.15, 0, 0.9, 1);
    plaster(c, CREAM, 0.7, 0.18);
    strip(c, 0, s.wide, 5.15, TOP, 0);
    c.use(0xdcdad3, KIND.paint, { night: 0.18 });
    pipe(c, [[0.5, 0.6, 0.1], [0.5, 7.4, 0.1]], 0.06, plain ? 4 : 7);
    s.wall(0, 0, s.wide, 0, FOOT, 4);
  });
}

// Behind the cornice: a slope of clay tiles over the pink part, a flat roof over the bakery and over the black part.
function roofs(o) {
  const { b, wide: w } = o;
  b.use(0x8f8a82, KIND.concrete, { night: 0.08 });
  const y = 7.45;
  b.face([[0, 7.4, -0.2], [BLACK, 7.4, -0.2], [BLACK, 7.4, -6], [0, 7.4, -6]]).face([[BLACK, y, 0], [w, y, 0], [w, y, -6.2], [BLACK, y, -6.2]]);
  strip(b, w, BLACK, y, TOP, -0.01, 0.6, 0.85);
  b.box(BLACK, w, 7.05, y, -6.2, -5, 'yz'); // it stands out over the body of the city at the back
  tiles(b, BLACK + 0.2, BAKERY - 0.4, -0.5, 7.5, -3, 8.55, 0x95604c);
  tiles(b, BLACK + 0.2, BAKERY - 0.4, -5.5, 7.5, -3, 8.55, 0x95604c);
  b.use(0x8d5f4e, KIND.plaster, { night: 0.1, tint: 0.5 });
  b.face([[BLACK + 0.2, 7.45, -5.5], [BLACK + 0.2, 7.45, -0.5], [BLACK + 0.2, 8.53, -3]]).face([[BAKERY - 0.4, 7.45, -0.5], [BAKERY - 0.4, 7.45, -5.5], [BAKERY - 0.4, 8.53, -3]]);
  // The tank of steel on the black part.
  b.use(0xb6babb, KIND.steel, { night: 0.12 });
  turned(b, 1.65, 7.4, -0.95, o.plain ? [[0, 0.75], [1, 0.75], [1.15, 0]] : [[0, 0.73], [0.25, 0.73], [0.3, 0.77], [0.35, 0.73], [0.62, 0.73], [0.67, 0.77], [0.72, 0.73], [0.95, 0.73], [1.12, 0.3], [1.14, 0]], o.plain ? 7 : 14);
}

// The billboards over the roof, on a frame of steel. Two are blue, the last one is paler. One sees them from both sides.
function billboards(o) {
  const { b, plain } = o, z = -0.35, [y0, y1] = FACE;
  for (const [i, [l, r]] of FACES.entries()) {
    board(o, i < 2 ? 'blue' : 'pale', [[l, y0, z + 0.08], [r, y0, z + 0.08], [r, y1, z + 0.08], [l, y1, z + 0.08]]);
    b.use(0x4b5a68, KIND.ribs, { night: 0.12 });
    b.face([[r, y0, z], [l, y0, z], [l, y1, z], [r, y1, z]], null, [[0, y0], [r - l, y0], [r - l, y1], [0, y1]]);
    b.use(0x2f3e4c, KIND.paint, { night: 0.15 }).box(l - 0.04, r + 0.04, y0 - 0.07, y0, z - 0.02, z + 0.1, 'xXyYzZ').box(l - 0.04, r + 0.04, y1, y1 + 0.07, z - 0.02, z + 0.1, 'xXyYzZ').box(l - 0.05, l, y0, y1, z - 0.02, z + 0.1, 'xzZ').box(r, r + 0.05, y0, y1, z - 0.02, z + 0.1, 'XzZ');
  }
  b.use(0x596066, KIND.steel, { night: 0.12 });
  for (let x = 5.1; x < 27.6; x += plain ? 7.2 : 3.6) {
    b.beam([x, 7.4, z - 0.06], [x, y1, z - 0.06], 0.12);
    if (!plain) b.beam([x, 7.5, -2.4], [x, y1 - 0.4, z - 0.1], 0.09).beam([x, 9.4, -1.2], [x, 8.2, z - 0.1], 0.06);
  }
}

export function near(o) {
  const { b, plain, wide: w } = o, chance = dice(8);
  if (plain) return;
  // Air-con boxes over the ledge, cables along the wall, pipes, a small red board.
  for (const x of [6.7, 11.1, 19.4, 23.8]) aircon(o, x, 4.05, { near: true });
  b.use(0x2a2a2a, 0, { night: 0.14 });
  for (const [y, sag] of [[4.42, 0.1], [4.5, 0.16]]) for (let x = 3.6; x < 28; x += 4.1) wire(b, [x, y, 0.05], [x + 4.1, y, 0.05], sag, 0.014, 4);
  b.use(0xd9cfc6, KIND.paint, { night: 0.18 });
  for (const x of [9.4, 17.95, 26.4]) pipe(b, [[x, 7.1, 0.1], [x, 4, 0.1]], 0.05, 6);
  b.use(0xa03127, KIND.paint, { night: 0.35 }).box(6.6, 7.7, 6.6, 6.95, 0.02, 0.08, 'xXyYZ');
  // Goods before the shops: crates and stools.
  for (let i = 0; i < 9; i++) {
    const bay = [0, 1, 2, 4, 5, 6, 7][i % 7], x = start(bay) + (i < 7 ? 2.1 : 2.75) + chance(0, 0.5), z = chance(-0.55, -0.25), y = ground(o, x);
    b.use([0xb63a2c, 0x2f6fa5, 0xd9a53a, 0x4c8b5c][i % 4], KIND.paint, { night: 0.28 }).box(x, x + 0.42, y - 0.1, y + chance(0.25, 0.5), z - 0.32, z, 'xXYZz');
  }
  // Two lamps and a hanging sign at the bakery, red lanterns as in the photo.
  b.use(0xfff0cf, 0, { glow: 0.55 });
  for (const x of [BAKERY + 1.2, BAKERY + 2.5, BAKERY + 4.6, BAKERY + 5.6]) b.box(x - 0.09, x + 0.09, 2.98, 3.01, 0.3, 0.48, 'xXyzZ');
  across(o, 'hotel', w - 0.05, 4.1, 5.55, 0.12, 0.8, { thick: 0.1, frame: 0x3c4a4a });
}

const back = (g, w, h, color) => { g.fillStyle = color; g.fillRect(0, 0, w, h); };
// A room behind a shop: a dark wall, two shelves with goods in many colours, a lamp.
const room = (wall, colors, rows, seed) => (g, w, h) => {
  back(g, w, h, wall);
  const chance = dice(seed), light = g.createLinearGradient(0, 0, 0, h);
  light.addColorStop(0, 'rgba(255,232,190,0.42)');
  light.addColorStop(0.6, 'rgba(255,232,190,0.06)');
  g.fillStyle = light;
  g.fillRect(0, 0, w, h);
  for (let r = 0; r < rows; r++) {
    const y = h * (0.3 + (r * 0.62) / rows), high = (h * 0.5) / rows;
    for (let x = 6; x < w - 14;) { const wide = chance(8, 21), tall = high * chance(0.45, 1); g.fillStyle = colors[Math.floor(chance(0, colors.length))]; g.fillRect(x, y - tall, wide, tall); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(x, y - tall, 2, tall); x += wide + 2; }
    g.fillStyle = 'rgba(30,24,20,0.75)';
    g.fillRect(2, y, w - 4, 4);
  }
};
// White letters with a dark rim; between them the wall is seen.
const letters = (text, size) => (g, w, h) => {
  g.clearRect(0, 0, w, h);
  back(g, w, h, 'rgba(84,82,106,0.2)');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${size}px Arial, sans-serif`;
  g.lineJoin = 'round';
  g.lineWidth = 15;
  g.strokeStyle = '#5c5a78';
  g.strokeText(text, w / 2, h * 0.53, w - 20);
  g.fillStyle = '#fbfaf7';
  g.fillText(text, w / 2, h * 0.53, w - 20);
};
const BLUES = ['#5c86ae', '#6b95ba', '#4f7aa4', '#7aa1c2'];
// A blue billboard in the photo: it is so pale that one reads nothing on it. Soft shapes and a mark in warm colours, no words.
const poster = (base, spots, mark, seed) => (g, w, h) => {
  back(g, w, h, base);
  const chance = dice(seed);
  g.globalAlpha = 0.3;
  for (let i = 0; i < 26; i++) { g.fillStyle = spots[i % spots.length]; g.beginPath(); g.ellipse(chance(0, w), chance(0, h), chance(12, 60), chance(5, 22), chance(-0.5, 0.5), 0, 7); g.fill(); }
  g.globalAlpha = 0.75;
  g.fillStyle = mark;
  g.beginPath(); g.arc(w * 0.27, h * 0.46, h * 0.17, 0, 7); g.fill();
  g.fillStyle = base;
  g.beginPath(); g.arc(w * 0.27, h * 0.46, h * 0.09, 0, 7); g.fill();
  g.globalAlpha = 0.5;
  g.fillStyle = '#dfe9f1';
  for (const [x, y, l] of [[0.44, 0.34, 0.4], [0.44, 0.5, 0.3], [0.44, 0.64, 0.35]]) g.fillRect(w * x, h * y, w * l, h * 0.07);
  g.globalAlpha = 1;
};
export const boards = {
  door: {
    w: 200, h: 216,
    paint(g, w, h) {
      back(g, w, h, '#4e4038');
      const light = g.createLinearGradient(0, 0, 0, h);
      light.addColorStop(0, 'rgba(255,222,170,0.4)'); light.addColorStop(1, 'rgba(255,222,170,0.04)');
      g.fillStyle = light; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2b2623'; for (const x of [0, 96, 192]) g.fillRect(x, 0, 8, h); g.fillRect(0, 0, w, 10); g.fillRect(0, 58, w, 6);
      g.fillStyle = '#b98f58'; g.fillRect(112, 96, 60, 4); g.fillRect(112, 132, 60, 4); g.fillStyle = '#c9c2b4'; g.fillRect(84, 118, 4, 34);
      for (let i = 0; i < 6; i++) { g.fillStyle = ['#8f4a34', '#c9a04a', '#5f7f6a'][i % 3]; g.fillRect(114 + i * 10, 80 + (i % 2) * 4, 7, 16 - (i % 2) * 4); }
    },
  },
  black: { text: 'KEDAI KOPI', ink: '#e9e2d0', back: '#232427', w: 448, h: 120 },
  blue: { w: 512, h: 190, paint: poster('#5b85ad', BLUES, '#dca763', 21) },
  pale: { w: 512, h: 190, paint: poster('#a08f95', ['#b7a5a4', '#8f838f', '#c0a9a0', '#97929c'], '#cf8f6d', 22) },
  shelves: { w: 256, h: 220, paint: room('#5b5147', ['#a8482f', '#c9973c', '#4f7a6c', '#d8cfbd', '#5b7f9d', '#8a5a3c'], 4, 5) },
  bags: { w: 256, h: 220, paint: room('#55504d', ['#5a3a2a', '#8a4a3a', '#2f3b4a', '#a07a4a', '#c9b79a', '#7a2f35'], 3, 6) },
  coffee: {
    w: 256, h: 220,
    paint(g, w, h) {
      room('#6a5644', ['#d9d2c2', '#8f3f2c', '#c79a4a', '#5a4436'], 2, 7)(g, w, h);
      // A tiled counter with a glass case.
      g.fillStyle = '#c9c4b6'; g.fillRect(0, h * 0.7, w, h * 0.3);
      g.fillStyle = 'rgba(90,84,72,0.4)'; for (let x = 0; x < w; x += 16) g.fillRect(x, h * 0.7, 1, h * 0.3); for (let y = h * 0.7; y < h; y += 16) g.fillRect(0, y, w, 1);
      g.fillStyle = 'rgba(214,228,230,0.55)'; g.fillRect(20, h * 0.54, 110, h * 0.17);
      for (let i = 0; i < 8; i++) { g.fillStyle = ['#c78a3c', '#e3c27a', '#a55a34'][i % 3]; g.beginPath(); g.arc(32 + i * 12, h * 0.67, 6, 0, 7); g.fill(); }
    },
  },
  counter: { w: 256, h: 224, paint: room('#4d3a30', ['#d8b06a', '#a65a32', '#efe3c8', '#7f3f2a'], 3, 11) },
  cakes: {
    w: 224, h: 224,
    paint(g, w, h) {
      back(g, w, h, '#5a4334');
      const light = g.createRadialGradient(w / 2, h * 0.3, 8, w / 2, h * 0.4, w * 0.8);
      light.addColorStop(0, 'rgba(255,226,170,0.75)'); light.addColorStop(1, 'rgba(255,226,170,0)');
      g.fillStyle = light; g.fillRect(0, 0, w, h);
      g.fillStyle = '#3a2c24'; g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); g.fillRect(w * 0.52, 0, 7, h); g.fillRect(0, 52, w, 6);
      for (let r = 0; r < 3; r++) { g.fillStyle = '#8d6a48'; g.fillRect(16, 112 + r * 36, w * 0.45, 5); for (let i = 0; i < 6; i++) { g.fillStyle = ['#e0a95a', '#c67c3a', '#f0dcae'][(i + r) % 3]; g.beginPath(); g.ellipse(27 + i * 15, 106 + r * 36, 7, 6, 0, 0, 7); g.fill(); } }
    },
  },
  red: { w: 400, h: 72, paint: words('#a2261f', [['KOPI   TEH   ROTI', 0.52, 40, '#f3e2b4']]) },
  something: { w: 640, h: 90, paint: letters('SOMETHING', 74) },
  bakery: { w: 520, h: 96, paint: letters('BAKERY', 78) },
  hotel: {
    w: 72, h: 152,
    paint(g, w, h) {
      back(g, w, h, '#2f7d5a');
      g.fillStyle = '#e9efe6';
      g.beginPath(); g.arc(w / 2, 32, 19, 0, 7); g.fill();
      for (let i = 0; i < 3; i++) { g.fillStyle = ['#c98a45', '#d9b06a', '#a55a34'][i]; g.beginPath(); g.arc(20 + i * 16, 72, 7, 0, 7); g.fill(); }
      g.fillStyle = '#e9efe6';
      for (let i = 0; i < 4; i++) g.fillRect(14 + (i % 2) * 5, 92 + i * 12, 44 - (i % 2) * 10, 5);
    },
  },
  kedai1: { text: 'KEDAI RUNCIT', ink: '#8a2320', back: '#e7d9a4', w: 448, h: 100 },
  kedai2: { text: 'KEDAI BEG', ink: '#f2efe6', back: '#b8402f', w: 448, h: 100 },
  kedai3: { text: 'KEDAI MAKAN', ink: '#7d1f1a', back: '#e2b43c', w: 448, h: 100 },
  kedai4: { text: 'CENDERAMATA', ink: '#f0efe9', back: '#3f6a92', w: 448, h: 100 },
};
