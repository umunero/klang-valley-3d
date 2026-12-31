// Houses 6 and 7 of Jalan Hang Lekir. 6 is lime green: a low part at the lane, whose tiles fall to it, and a high one with a gable, a shed of metal on its roof, dark barred windows all over, a lilac board
// and a red awning. 7 is low, with orange ribs: only its long side stands on this street. x is counted from the left edge of each.
// Photos show house 7 only from far: which shops it has is not known, so there are closed shutters. The bakery at its right corner is that of 2021. How deep the shops are is a guess.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { beside, ledge, moulding, niche, opening, pane, plate, soft, stepped, strip, tiles, tin } from '../kit/shapes.js';
import { SERIF, across, aircon, awning, bars, card, dice, palm, pipe, sign, wire } from '../kit/things.js';
import { LOW } from './plan.js';

const LIME = 0x8cb04a, LIGHT = 0xa3c564, SHADY = 0x73943a, TILE = 0xb8774f, FRAME = 0x5f6e38, GLASS = 0x33302e, GRID = 0x4c4844;
const DEEP = 9.15, ROOF = 4.75, SHOP = -2.4; // metres back from the front: the house, its gable roof, its shop
const BEAM = 3.42, BAND = [13.09, 14.45], MID = 11.9, PEAK = 17.3, EAVE = 8.28, MEET = 10.36; // where the tiles of the low part meet the high one
// The windows: from where to where, and how bright a room behind them is at night. First those of the front, row by row, then those to the lane, metres back from the front.
const ROWS = [
  [4.97, 6.43, [[0.24, 2.81, 0], [3.25, 5.88, 0], [6.29, 9.8, 0.4], [10.16, 13.22, 0], [13.62, 15.72, 0], [16.03, 17.64, 0.5]]],
  [7.86, 9.44, [[6.38, 9.56, 0], [9.96, 13.17, 0.5], [13.64, 15.86, 0], [16.18, 17.66, 0]]],
  [11.04, 12.68, [[6.24, 9.6, 0], [10.05, 13.36, 0], [13.75, 15.54, 0.45], [16.06, 17.92, 0]]],
];
const LANE = { low: [4.98, 6.45, [[0.7, 3.69, 0.35]]], high: [11.13, 12.58, [[0.42, 4.8, 0], [5.13, 6.95, 0]]] };
const POSTS = [[0, 0.95], [5.75, 6.15], [11.95, 12.35], [17.95, 18.4]];
const plaster = (b, color, tint = 0.6, night = 0.2) => b.use(color, KIND.plaster, { night, tint });

export const far = (o, n) => (n === 6 ? green : orange)(o);
export const near = (o, n) => o.plain || (n === 6 ? greenNear : orangeNear)(o);

function barred(o, [y0, y1, list]) {
  for (const [x0, x1, room] of list) {
    const n = Math.max(2, Math.round((x1 - x0) / (o.plain ? 1.7 : 0.85)));
    pane(o, { x0, x1, y0, y1, z: o.plain ? 0.014 : -0.07, side: 0.045, frame: FRAME, glass: GLASS, bars: [Array.from({ length: n - 1 }, (_, i) => (i + 1) / n), o.plain ? [] : [0.62]], bar: 0.045, room });
  }
}
const grids = (o, [y0, y1, list]) => { for (const [x0, x1] of list) { const n = Math.round((x1 - x0) / 0.21); bars(o.b, { x0, x1, y0, y1, z: 0.02, up: Array.from({ length: n + 1 }, (_, i) => i / n), level: [0.04, 0.5, 0.96], color: GRID, bar: 0.022 }); } };
const holes = (rows) => rows.flatMap(([y0, y1, list]) => list.map(([x0, x1]) => opening(x0, x1, y0, y1)));

// ---------- 6 ----------

function green(o) {
  const { b, plain, wide: w } = o, deep = { deep: plain ? 0 : 0.1 };
  plaster(b, LIME, 0.6, 0.22);
  plate(b, [[0, BEAM], [w, BEAM], [w, BAND[0]], [LOW, BAND[0]], [LOW, MEET - 0.03], [0, EAVE + 0.06]], plain ? [] : holes(ROWS), deep);
  for (const row of ROWS) barred(o, row);
  // Ledges over the two lower rows, the wide band round the high part, and over it the gable.
  plaster(b, LIGHT, 0.4, 0.24);
  ledge(b, [[0, -0.4], [0, 0], [w, 0]], stepped(6.47, [[0.1, 0.13]]), true);
  ledge(b, [[LOW, -0.6], [LOW, 0], [w, 0], [w, -0.6]], stepped(9.5, [[0.1, 0.26]]), true);
  ledge(b, [[LOW, -DEEP], [LOW, 0], [w, 0], [w, -DEEP]], [[0, BAND[0], 0.5], [0.15, BAND[0], 0.68], [0.15, BAND[1] - 0.05, 1]]);
  soft(b, [[LOW - 0.15, BAND[1], 0.15], [w + 0.15, BAND[1], 0.15], [MID, PEAK, 0.15]], [0.96, 0.96, 1]);
  b.use(SHADY, 0, { night: 0.18 });
  ledge(b, [[LOW, -DEEP], [LOW, 0], [w, 0], [w, -DEEP]], [[0.13, BAND[1] - 0.05], [0.13, BAND[1]]]);
  plaster(b, LIGHT, 0.3, 0.24);
  moulding(b, [[LOW - 0.25, BAND[1]], [MID, PEAK], [w + 0.25, BAND[1]]], [[-0.03, 0.15, 0.8], [-0.03, 0.22, 0.95], [0.09, 0.22, 1.12], [0.09, 0.02, 1]], true);
  moulding(b, [[-0.3, EAVE - 0.02], [LOW, MEET]], [[-0.14, 0, 0.7], [-0.14, 0.12, 0.9], [0.06, 0.12, 1.1], [0.06, 0, 1]], true);
  west(o);
  // Its other sides, which no photo shows: plain.
  plaster(b, 0x87a94a, 0.8, 0.14);
  b.box(w - 1, w + 0.02, 5.5, BAND[0], -DEEP, 0, 'X'); // 2 cm before the wall that the city draws
  strip(b, w, w + 0.02, 5.5, BAND[0], 0);
  beside(o, [w, -DEEP], [0, -DEEP], ({ b: s }) => { plaster(s, 0x87a94a, 0.8, 0.14); plate(s, [[0, 11.5], [w - LOW, 11.5], [w - LOW, -0.9], [w, -0.9], [w, EAVE], [w - LOW, MEET - 0.03], [w - LOW, BAND[1]], [0, BAND[1]]]); });
  roofs(o);
  shed(o);
  florist(o);
}

// The side to the lane: the low part right at it, over its tiles the high one.
function west(o) {
  const { plain } = o, at = ([y0, y1, list]) => [y0, y1, list.map(([p, q, room]) => [DEEP - q, DEEP - p, room])], low = at(LANE.low), high = at(LANE.high), deep = { deep: plain ? 0 : 0.1 };
  const [x0, x1] = [DEEP - 4.9, DEEP - 0.45]; // a shop with a small roof
  beside(o, [0, -DEEP], [0, 0], (s) => {
    const { b } = s, top = 2.72;
    plaster(b, LIME, 0.7, 0.2);
    plate(b, [[0, -0.9], [x0, -0.9], [x0, top], [x1, top], [x1, -0.9], [DEEP, -0.9], [DEEP, EAVE + 0.04], [0, EAVE + 0.04]], plain ? [] : holes([low]), deep);
    barred(s, low);
    // A white band with traces of rain, a strip of tiles below it, and a dark shop behind bars.
    plaster(b, 0xc9c6bb, 1, 0.24);
    b.box(x0 - 0.1, x1 + 0.12, 3.19, 3.6, 0, 0.03, 'xXyYZ');
    tiles(b, x0 - 0.05, x1 + 0.05, 0.42, top + 0.02, 0, 3.14, 0x8f5247, 0.2);
    b.use(0x5d3a33, KIND.paint, { night: 0.16 });
    soft(b, [[x0 - 0.05, top + 0.01, 0], [x1 + 0.05, top + 0.01, 0], [x1 + 0.05, top + 0.01, 0.42], [x0 - 0.05, top + 0.01, 0.42]], [0.6, 0.6, 1, 1]);
    b.box(x0 - 0.05, x1 + 0.05, top - 0.05, top + 0.02, 0.4, 0.43, 'xXyZ');
    b.use(0x4a4640, KIND.plaster, { night: 0.24, tint: 0.4 });
    niche(b, x0, x1, -0.9, top, -0.7, 0, 0.75, false);
    board(s, 'stock', [[x0 + 0.1, 0.1, -0.68], [x1 - 0.1, 0.1, -0.68], [x1 - 0.1, 2.3, -0.68], [x0 + 0.1, 2.3, -0.68]], true);
    b.use(0xc9c6bb, KIND.plaster, { night: 0.22, tint: 1 });
    strip(b, x1 + 0.01, DEEP, -0.9, top, 0.012, 0.8, 1);
    s.wall(0, 0, DEEP, 0, -1, 4);
  });
  beside(o, [LOW, -DEEP], [LOW, 0], (s) => {
    const { b } = s;
    plaster(b, LIME, 0.6, 0.2);
    plate(b, [[0, MEET - 0.1], [DEEP, MEET - 0.1], [DEEP, BAND[0]], [0, BAND[0]]], plain ? [] : holes([high]), deep);
    barred(s, high);
  });
}

function roofs(o) {
  const { wide: w } = o;
  for (const [p, q, x0, y0, far, y1, long] of [
    [[LOW - 0.17, -ROOF], [LOW - 0.17, 0.1], 0, BAND[1] + 0.02, MID - LOW + 0.17, PEAK, ROOF + 0.1], [[w + 0.17, 0.1], [w + 0.17, -ROOF], 0, BAND[1] + 0.02, w - MID + 0.17, PEAK, ROOF + 0.1], [[-0.3, -DEEP], [-0.3, 0.1], 0, EAVE, LOW + 0.3, MEET, DEEP + 0.1],
  ]) beside(o, p, q, (s) => tiles(s.b, x0, long, 0, y0, -far, y1, TILE, 0.12));
  const { b, plain } = o;
  b.use(0x9b6748, KIND.clay, { night: 0.12 }).box(MID - 0.1, MID + 0.1, PEAK - 0.02, PEAK + 0.1, -ROOF, 0.1, 'xXYzZ');
  // The gutter of the low part, and what one sees of its eaves from below.
  b.use(0xaaa89e, KIND.paint, { night: 0.18 }).box(-0.42, -0.3, EAVE - 0.1, EAVE + 0.03, -DEEP, 0.12, plain ? 'xyZ' : 'xXyzZ');
  b.use(SHADY, KIND.plaster, { night: 0.16, tint: 0.4 });
  soft(b, [[-0.3, EAVE - 0.02, -DEEP], [0, EAVE + 0.02, -DEEP], [0, EAVE + 0.02, 0.1], [-0.3, EAVE - 0.02, 0.1]], [0.7, 0.5, 0.5, 0.7]);
  b.use(0x8f8c84, KIND.concrete, { night: 0.1 }).face([[LOW, BAND[1] - 0.1, -ROOF], [w, BAND[1] - 0.1, -ROOF], [w, BAND[1] - 0.1, -DEEP], [LOW, BAND[1] - 0.1, -DEEP]]);
}

// On the roof behind the gable: posts and pale slats below a beam, grey sheets over it, a roof that rises to the right, and a dark net at the side to the lane.
function shed(o) {
  const { b, plain, wide: w } = o, z = -5.05, back = 0.05 - DEEP, l = LOW + 0.04, r = w - 0.04, foot = BAND[1] - 0.05, beam = 16.95, up = (x) => 17.15 + ((x - l) * 2.5) / (r - l);
  b.use(0x97987f, KIND.louver, { night: 0.1 });
  strip(b, l + 0.2, r, foot, beam, z, 0.75, 0.95);
  b.use(0x8e8b7c, KIND.paint, { night: 0.1 });
  for (let i = 0; i < (plain ? 1 : 4); i++) { const x = l + ((r - l - 0.2) * i) / 3; b.box(x, x + 0.18, foot, beam, z, z + 0.06, 'xXZ'); }
  b.use(0x3a3836, 0, { night: 0.08 });
  strip(b, l, r, beam, beam + 0.12, z + 0.05);
  b.use(0x6b6c6d, KIND.ribs, { night: 0.08 }).face([[l, beam + 0.12, z], [r, beam + 0.12, z], [r, up(r), z], [l, up(l), z]]);
  b.face([[r, foot, z], [r, foot, back], [r, up(r), back], [r, up(r), z]]).face([[r, foot, back], [l, foot, back], [l, up(l), back], [r, up(r), back]]);
  b.use(0x23383f, KIND.cloth, { night: 0.08 });
  soft(b, [[l, foot, back], [l, foot, z], [l, up(l), z], [l, up(l), back]], [0.9, 1.1, 0.8, 0.7]);
  beside(o, [l - 0.12, back - 0.1], [l - 0.12, z + 0.15], (s) => tin(s.b, 0, s.wide, 0, up(l) + 0.1, l - r - 0.24, up(r) + 0.14, 0xa3a5a6, 0.08));
  b.use(0x8a8c8d, KIND.paint, { night: 0.1 });
  b.box(l - 0.13, l - 0.02, up(l) - 0.12, up(l) + 0.1, back - 0.1, z + 0.15, 'xy');
  b.face([[l - 0.13, up(l) - 0.12, z + 0.15], [r + 0.12, up(r) - 0.1, z + 0.15], [r + 0.12, up(r) + 0.13, z + 0.15], [l - 0.13, up(l) + 0.1, z + 0.15]]);
}

// The shop below the lilac board: open under a red awning, dark, with shelves at its back.
function florist(o) {
  const { b, plain, wide: w } = o, left = 0.78; // the shop at the lane reaches so far behind the first post
  sign(o, 'weng', -0.65, 18.1, 3.63, 4.86, { z: 0.06, thick: 0.22, frame: 0x8d7b8a, rim: 0.03 });
  across(o, 'wengSide', 0.12, 6.6, 8.05, 0.4, 1.4, { thick: 0.12, frame: 0xa597a3 });
  const red = [0x99464a, 0x8c3d43];
  awning(b, 0.7, 18.7, 2.3, BEAM, 2.55, red[0], { hem: 0.14, wavy: false, every: 3.6, stripe: red[1], plain, night: 0.24 });
  b.use(0x47423d, KIND.plaster, { night: 0.3, tint: 0.4 });
  strip(b, left, w, -0.9, BEAM, SHOP, 0.9, 0.6);
  soft(b, [[left, BEAM - 0.01, SHOP], [w, BEAM - 0.01, SHOP], [w, BEAM - 0.01, 0], [left, BEAM - 0.01, 0]], [0.8, 0.8, 1, 1]);
  soft(b, [[left, -0.9, 0], [left, -0.9, SHOP], [left, BEAM, SHOP], [left, BEAM, 0]], [1, 0.7, 0.6, 0.8]);
  soft(b, [[w, -0.9, SHOP], [w, -0.9, 0], [w, BEAM, 0], [w, BEAM, SHOP]], [0.7, 1, 0.8, 0.6]);
  for (let i = 1; i < POSTS.length; i++) {
    const l = POSTS[i - 1][1] + 0.1, r = POSTS[i][0] - 0.1, mid = (l + r) / 2;
    for (const [p, q] of [[l, mid - 0.02], [mid + 0.02, r]]) board(o, 'stock', [[p, 0.12, SHOP + 0.02], [q, 0.12, SHOP + 0.02], [q, 2.42, SHOP + 0.02], [p, 2.42, SHOP + 0.02]]);
    b.use(0xf6efe0, 0, { glow: 0.7 }).box(mid - 0.6, mid + 0.6, BEAM - 0.1, BEAM - 0.05, -1.3, -1.2, 'xXyzZ');
    // Boxes in two steps before it.
    b.use([0x6f5a45, 0x5c5247, 0x74604a][i - 1], KIND.paint, { night: 0.3 });
    const y = o.low(mid, -0.6) + 0.1;
    b.box(l + 0.7, r - 0.7, y, y + 0.48, -0.85, -0.35, 'xXZ').box(l + 0.7, r - 0.7, y, y + 0.95, -1.35, -0.85, 'xXZ');
    for (const [z0, z1, h] of [[-0.85, -0.35, 0.48], [-1.35, -0.85, 0.95]]) board(o, 'trays', [[l + 0.7, y + h, z1], [r - 0.7, y + h, z1], [r - 0.7, y + h + 0.03, z0], [l + 0.7, y + h + 0.03, z0]], true);
    for (const [p, c, q, d] of [[l + 0.7, -0.35, r - 0.7, -0.35], [l + 0.7, -1.35, l + 0.7, -0.35], [r - 0.7, -1.35, r - 0.7, -0.35], [l + 0.7, -1.35, r - 0.7, -1.35]]) o.wall(p, c, q, d, -1, 1.5);
  }
  for (const [i, [p, q]] of POSTS.entries()) {
    b.use(0xb9b5aa, KIND.plaster, { night: 0.28, tint: 1 }).box(p, q, -0.9, BEAM, -0.45, i ? -0.02 : 0.012, i ? 'xXzZ' : 'XzZ');
    for (const [a, c, d, e] of [[p, -0.02, q, -0.02], [p, -0.45, q, -0.45], [p, -0.45, p, 0], [q, -0.45, q, 0]]) o.wall(a, c, d, e, -1, 4);
  }
  for (const [a, c, d, e] of [[left, SHOP, w, SHOP], [left, SHOP, left, 0], [w, SHOP, w, 0]]) o.wall(a, c, d, e, -1, 4);
}

function greenNear(o) {
  const { b } = o, chance = dice(17);
  for (const row of ROWS) grids(o, row);
  for (const near of [false, true]) for (const [x, y] of [[5.95, 6.95], [15.4, 6.72], [16.45, 6.72]]) aircon(o, x, y, { w: 0.8, near });
  beside(o, [LOW, -DEEP], [LOW, 0], (s) => {
    const at = ([y0, y1, list]) => [y0, y1, list.map(([p, q]) => [DEEP - q, DEEP - p])];
    grids(s, at(LANE.high));
    for (const near of [false, true]) for (const [back, y] of [[2.32, 10.62], [4.82, 10.55], [6.02, 10.6]]) aircon(s, DEEP - back, y, { w: 0.78, near });
    s.b.use(SHADY, KIND.paint, { night: 0.18 });
    pipe(s.b, [[DEEP - 4.96, 13.05, 0.06], [DEEP - 4.96, 10.5, 0.06]], 0.045, 6);
    s.b.use(0x33362a, 0, { night: 0.14 });
    pipe(s.b, [[DEEP - 0.3, 12.75, 0.05], [DEEP - 0.16, 12, 0.05], [DEEP - 0.2, 11.3, 0.05], [DEEP - 0.5, 10.85, 0.05], [DEEP - 1.4, 10.72, 0.05]], 0.028, 5);
  });
  beside(o, [0, -DEEP], [0, 0], (s) => {
    const [y0, y1, list] = LANE.low;
    grids(s, [y0, y1, list.map(([p, q]) => [DEEP - q, DEEP - p])]);
    // The bars of the shop, a pipe that comes down over the white band.
    bars(s.b, { x0: DEEP - 4.9, x1: DEEP - 0.45, y0: 0.05, y1: 2.68, z: -0.1, up: Array.from({ length: 24 }, (_, i) => i / 23), level: [0.02, 0.36, 0.7, 0.985], color: 0x55524c, bar: 0.026 });
    s.b.use(0x39382f, 0, { night: 0.14 });
    for (const d of [2.4, 3.2]) pipe(s.b, [[DEEP - d, 4.2, 0.06], [DEEP - d, 3.25, 0.06], [DEEP - d + 0.12, 3.1, 0.1]], 0.026, 5);
  });
  // Pipes and cables between the rows, arms below the awning.
  b.use(SHADY, KIND.paint, { night: 0.18 });
  pipe(b, [[9.6, 7.75, 0.05], [9.6, 6.65, 0.05]], 0.04, 6);
  pipe(b, [[9.6, 7.1, 0.05], [15.4, 7.02, 0.05]], 0.03, 5);
  b.use(0x2d2c2a, 0, { night: 0.14 });
  for (let i = 0; i < 3; i++) wire(b, [0.1, 6.72 + i * 0.07, 0.05], [18.3, 6.66 + i * 0.05, 0.05], chance(0.06, 0.16), 0.01, 10);
  b.use(0x4a4644, KIND.steel, { night: 0.18 });
  for (const x of [0.9, 4.4, 8, 11.6, 15.2, 18.5]) b.beam([x, 2.95, 0.02], [x, 2.24, 2.5], 0.035);
}

// ---------- 7 ----------

const RIBS = 0xb9603f, RUST = 0x8c4229, MINT = 0x93c0a0, STONE = 0xb7a999, TOP = 8.25, SIDE = 4.9; // TOP: its wall, SIDE: how long its end at Jalan Tun H.S. Lee is
const BAKERY = [13.3, 17.55], INSIDE = -2.88, LINTEL = 3.1;

function orange(o) {
  const { b, plain, wide: w } = o, z = 0.08;
  // The upper wall: ribs between posts, over them a slanting strip. Its top is flat.
  b.use(RIBS, KIND.ribs, { night: 0.2 }).box(0, w, 5.7, 7.76, 0, z, 'XyZ');
  b.use(RUST, KIND.paint, { night: 0.18 });
  for (let i = 0; i < 5; i++) { const x = 0.02 + ((w - 0.18) * i) / 4; b.box(x, x + 0.14, 5.7, 7.8, z, z + 0.05, plain ? 'Z' : 'xXZ'); }
  b.use(0xc0694a, KIND.paint, { night: 0.2 });
  soft(b, [[0, 7.74, 0.42], [w, 7.74, 0.42], [w, TOP + 0.04, 0.02], [0, TOP + 0.04, 0.02]], [0.9, 0.9, 1.05, 1.05]);
  b.use(0x4b2a20, 0, { night: 0.14 });
  soft(b, [[0, 7.73, 0], [w, 7.73, 0], [w, 7.73, 0.42], [0, 7.73, 0.42]], [0.7, 0.7, 1.2, 1.2]);
  b.face([[w, 7.74, 0.42], [w, 7.74, 0], [w, TOP, 0]]).face([[0, 7.74, 0], [0, 7.74, 0.42], [0, TOP, 0]]);
  b.use(0x8e8a84, KIND.concrete, { night: 0.08 }).face([[0, TOP, 0.03], [w, TOP, 0.03], [w, TOP, -SIDE], [0, TOP, -SIDE]]);
  // White frames below them, two yellow boards. What stands on the boards cannot be read in photos.
  plaster(b, 0x857970, 0.9, 0.2);
  strip(b, 0, w, LINTEL, 5.7, 0, 0.85, 0.8);
  b.use(0xc7bdb2, KIND.paint, { night: 0.2 }).box(0, w, 5.58, 5.72, 0, 0.14, 'xXyYZ');
  for (let i = 0; i < 11; i++) { const x = 0.3 + i * 1.62; pane(o, { x0: x, x1: x + 1.4, y0: 3.85, y1: 5.45, z: 0.045, side: 0.11, frame: 0xcfcabe, glass: 0x4a5052, bars: [[0.5], []], bar: 0.12, room: i % 4 === 2 ? 0.4 : 0 }); }
  b.use(0xc4a04a, KIND.paint, { night: 0.4 });
  for (const [x0, x1, y] of [[2.2, 5.9, 3.4], [11.7, 16.5, 3.3]]) b.box(x0, x1, y, y + 0.75, 0.07, 0.17, 'xXyYZ');
  awning(b, 3.4, 18.1, 2.24, 3.18, 1.15, 0xbf7747, { hem: 0.13, wavy: false, every: 2.94, stripe: 0xb36c3f, plain, night: 0.24 });
  // Closed shutters between plain posts.
  plaster(b, STONE, 1, 0.24);
  const posts = [[0, 0.4], [4.2, 4.6], [8.5, 8.9], [12.85, BAKERY[0]]];
  for (const [p, q] of posts) b.box(p, q, -0.9, LINTEL, -0.3, 0, 'xXZ');
  b.use(0x7f8181, KIND.louver, { night: 0.22 });
  for (let i = 1; i < posts.length; i++) strip(b, posts[i - 1][1], posts[i][0], -0.9, LINTEL, -0.28, 1, 0.7);
  b.use(0x4c4743, 0, { night: 0.2 }).face([[0, LINTEL, -0.3], [BAKERY[0], LINTEL, -0.3], [BAKERY[0], LINTEL, 0], [0, LINTEL, 0]]);
  o.wall(0, 0, BAKERY[0], 0, -1, 4);
  bakery(o);
  // Its end at Jalan Tun H.S. Lee: mint green below, as in 2021, plain above.
  beside(o, [w, 0], [w, -SIDE], ({ b: s }) => {
    s.use(MINT, KIND.plaster, { night: 0.24, tint: 0.6 });
    strip(s, 0.55, SIDE, -0.9, 3.7, 0, 0.9, 1);
    strip(s, 0, 0.55, LINTEL, 3.7, 0);
    plaster(s, STONE, 0.9, 0.18);
    strip(s, 0, SIDE, 3.7, TOP, 0, 0.9, 1);
    tin(s, 0.35, SIDE, 1.35, 3.95, 0, 4.4, 0xb9b6a6, 0.16);
    s.use(0x8b887c, KIND.ribs, { night: 0.14 }).face([[0.35, 4.39, 0], [SIDE, 4.39, 0], [SIDE, 3.94, 1.35], [0.35, 3.94, 1.35]], null, [[0.35, 0], [SIDE, 0], [SIDE, 1.4], [0.35, 1.4]]);
  });
  beside(o, [w, -SIDE], [w - 1.2, -SIDE], ({ b: s, wide }) => { plaster(s, STONE, 0.9, 0.16); strip(s, 0, wide, -0.9, TOP, 0); });
  o.wall(w, -0.55, w, -SIDE, -1, 4);
  // Two round golden signs that one reads from the west.
  for (const [y, r, name, c] of [[7.63, 0.65, 'ring', 0x9a7a33], [5.95, 0.52, 'disc', 0xb27a30]]) {
    const x = 1.18, h = 0.07, zz = 0.46 + r;
    b.use(c, KIND.gold, { night: 0.4 }).tube([x - h, y, zz], [x + h, y, zz], r, r, plain ? 8 : 16, true);
    for (const k of [-1, 1]) board(o, name, [[x + k * (h + 0.01), y - r, zz + k * r], [x + k * (h + 0.01), y - r, zz - k * r], [x + k * (h + 0.01), y + r, zz - k * r], [x + k * (h + 0.01), y + r, zz + k * r]].map(([a, c2, d]) => [a, c2, d]));
    b.use(0x3b3a38, 0, { night: 0.12 }).box(x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0, 0.5, 'xXyY');
  }
}

// The bakery at the corner, open to the street: a counter with cakes that faces Jalan Tun H.S. Lee, white tiles, mint green pillar and ceiling.
function bakery(o) {
  const { b, plain, wide: w } = o, [x0, x1] = BAKERY, c0 = 14.7, c1 = 15.6;
  b.use(0xc4c5bc, KIND.mosaic, { night: 0.42 });
  strip(b, x0, w, -0.9, LINTEL, INSIDE, 0.95, 0.8);
  soft(b, [[x0 + 0.01, -0.9, -0.3], [x0 + 0.01, -0.9, INSIDE], [x0 + 0.01, LINTEL, INSIDE], [x0 + 0.01, LINTEL, -0.3]], [0.95, 0.85, 0.7, 0.85]);
  b.use(MINT, KIND.paint, { night: 0.4 });
  soft(b, [[x0, LINTEL - 0.01, INSIDE], [w, LINTEL - 0.01, INSIDE], [w, LINTEL - 0.01, 0], [x0, LINTEL - 0.01, 0]], [0.7, 0.7, 0.9, 0.9]);
  soft(b, [[w - 0.01, -0.9, INSIDE], [w - 0.01, -0.9, -0.55], [w - 0.01, LINTEL, -0.55], [w - 0.01, LINTEL, INSIDE]], [0.75, 0.95, 0.8, 0.65]);
  if (!plain) for (const z of [-0.9, -1.9]) b.box(x0, w, LINTEL - 0.16, LINTEL - 0.01, z - 0.06, z + 0.06, 'yzZ');
  b.use(0xf4f6ec, 0, { glow: 0.8 }).box(14.4, 16.6, LINTEL - 0.24, LINTEL - 0.19, -1.45, -1.36, 'xXyzZ');
  // The pillar: a bundle of round ones, some of them are rain pipes.
  b.use(MINT, KIND.plaster, { night: 0.26, tint: 0.6 }).box(x1, w, -0.9, LINTEL, -0.55, 0, 'xXzZ');
  if (!plain) for (const [x, z, r] of [[x1 + 0.07, 0.03, 0.075], [x1 + 0.24, 0.05, 0.085], [x1 + 0.41, 0.04, 0.06], [w - 0.12, 0.05, 0.08], [w + 0.05, -0.14, 0.085], [w + 0.04, -0.36, 0.07]]) b.tube([x, -0.3, z], [x, LINTEL + 0.55, z], r, r, 8, true);
  // The counter: pictures of cakes below, a glass case with the real ones over them.
  const foot = o.low(c1, -1.4) + 0.12, y = foot + 0.72, top = foot + 1.28;
  b.use(0xd3c2ba, KIND.paint, { night: 0.4 }).box(c0, c1, foot - 0.1, y, INSIDE + 0.6, -0.35, 'xXzZ');
  b.use(0x9aa3a2, KIND.steel, { night: 0.4 }).box(c0, c1, y, top, INSIDE + 0.6, -0.35, 'xXYzZ');
  board(o, 'cakes', [[c1 + 0.012, foot + 0.04, -0.36], [c1 + 0.012, foot + 0.04, INSIDE + 0.61], [c1 + 0.012, top - 0.03, INSIDE + 0.61], [c1 + 0.012, top - 0.03, -0.36]]);
  board(o, 'cakes', [[c0 + 0.01, foot + 0.04, -0.338], [c1 - 0.01, foot + 0.04, -0.338], [c1 - 0.01, top - 0.03, -0.338], [c0 + 0.01, top - 0.03, -0.338]]);
  for (const [p, q, r, s] of [[x0, INSIDE, w, INSIDE], [x0, INSIDE, x0, 0], [w, INSIDE, w, -0.55], [x1, 0, w, 0], [x1, -0.55, w, -0.55], [x1, -0.55, x1, 0], [w, -0.55, w, 0]]) o.wall(p, q, r, s, -1, 4);
  for (const [p, q, r, s] of [[c0, -0.35, c1, -0.35], [c1, -0.35, c1, INSIDE + 0.6], [c0, -0.35, c0, INSIDE + 0.6], [c0, INSIDE + 0.6, c1, INSIDE + 0.6]]) o.wall(p, q, r, s, -1, 1.5);
}

function orangeNear(o) {
  const { b, wide: w } = o, chance = dice(9);
  // Small pictures on a string over the counter.
  const string = [[15.75, 1.98, -0.3], [15.75, 1.98, INSIDE + 0.3], [15.75, 2.4, INSIDE + 0.3], [15.75, 2.4, -0.3]];
  board(o, 'bunting', string);
  board(o, 'bunting', [1, 0, 3, 2].map((i) => string[i])); // and from behind
  b.use(0x2b2a28, 0, { night: 0.14 });
  for (let i = 0; i < 4; i++) wire(b, [0.05, 5.5 - i * 0.06, 0.16], [w, 5.46 - i * 0.05, 0.16], chance(0.05, 0.2), 0.01, 9);
  // Round the corner: air-con boxes in black frames below the sheets, a climbing plant and a palm in orange pots.
  beside(o, [w, 0], [w, -SIDE], (s) => {
    for (const x of [0.75, 1.9, 3.1]) {
      s.b.use(0x2a2a2b, 0, { night: 0.12 });
      for (const k of [0, 0.86]) s.b.beam([x + k, 3.3, 0], [x + k, 2.84, 0.62], 0.03).beam([x + k, 2.84, 0], [x + k, 2.84, 0.62], 0.03);
      aircon(s, x + 0.02, 2.87, { w: 0.82, z: 0.1, bare: true });
      aircon(s, x + 0.02, 2.87, { w: 0.82, z: 0.1, near: true, bare: true });
    }
    const y = s.low(1, 0.4) + 0.12, pot = 0xb0603a;
    s.b.use(pot, KIND.paint, { night: 0.24 }).tube([0.95, y, 0.3], [0.95, y + 0.34, 0.3], 0.14, 0.19, 9, false);
    s.b.use(0x3b2f26).face(Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return [0.95 + Math.cos(a) * 0.185, y + 0.33, 0.3 - Math.sin(a) * 0.185]; }));
    for (const [k, turn] of [[0, 0.3], [0.62, 1.4], [1.2, 2.3]]) card(s, 'shrub', 0.95, y + 0.3 + k, 0.26, 0.72, 0.85, turn);
    palm(s, 1.62, 0.36, 1.45, 0.5, pot, y);
    for (const [x, z, r] of [[0.95, 0.3, 0.19], [1.62, 0.36, 0.2]]) { s.wall(x - r, z, x + r, z, -1, 1.2); s.wall(x, z - r, x, z + r, -1, 1.2); }
  });
}

// ---------- the boards ----------

const fill = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
const text = (g, words, x, y, size, color, { font = 'Arial, sans-serif', align = 'center', weight = 700, wide } = {}) => { g.fillStyle = color; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(words, x, y, wide); };
const WARES = ['#a59a80', '#8a6338', '#7b3f34', '#5f6b48', '#6a5678', '#9b8250', '#54666f', '#8f7a68'];
export const boards = {
  weng: {
    w: 1200, h: 78,
    paint(g, w, h) {
      const lilac = g.createLinearGradient(0, 0, w, 0);
      [[0, '#c3aebe'], [0.4, '#cdb6c8'], [0.75, '#c0a1ba'], [1, '#c6adc0']].forEach(([t, c]) => lilac.addColorStop(t, c));
      g.fillStyle = lilac; g.fillRect(0, 0, w, h);
      text(g, 'WENG', 452, 40, 62, '#40203a', { font: SERIF, wide: 200 });
      text(g, 'HOA', 762, 40, 62, '#40203a', { font: SERIF, wide: 150 });
      // Smaller words that cannot be read in photos: only their places.
      g.globalAlpha = 0.75;
      for (const [x, y, wide, high, c] of [[126, 26, 108, 7, '#55304d'], [40, 56, 64, 5, '#7a5a72'], [846, 16, 218, 9, '#7a4a6d'], [846, 34, 200, 12, '#66395a'], [846, 56, 180, 7, '#7a4a6d']]) for (let k = x; k < x + wide; k += 12) fill(g, c, k, y, 8, high);
      g.globalAlpha = 1;
      g.fillStyle = '#40203a';
      for (const [x, y, r, q] of [[72, 36, 8, 20], [1090, 40, 14, 28]]) { g.beginPath(); g.ellipse(x, y, r, q, 0, 0, 7); g.fill(); }
    },
  },
  wengSide: {
    w: 96, h: 140,
    paint(g, w, h) {
      fill(g, '#c9b7c4', 0, 0, w, h);
      g.fillStyle = '#40203a'; g.beginPath(); g.ellipse(w / 2, 32, 8, 12, 0, 0, 7); g.fill();
      text(g, 'WENG', w / 2, 74, 22, '#5b3551', { font: SERIF });
      text(g, 'HOA', w / 2, 100, 22, '#5b3551', { font: SERIF });
      g.globalAlpha = 0.6; for (let k = 16; k < 80; k += 9) fill(g, '#7a5a72', k, 122, 6, 4); g.globalAlpha = 1;
    },
  },
  // Shelves in a dark room.
  stock: {
    w: 280, h: 224,
    paint(g, w, h) {
      const chance = dice(31), rows = 5;
      fill(g, '#2c2723', 0, 0, w, h);
      for (let r = 0; r < rows; r++) {
        const step = h / rows, foot = step * (r + 0.93);
        for (let x = 2; x < w - 6;) {
          const n = Math.floor(chance(1, 6)), wide = chance(8, 22), high = step * chance(0.4, 0.78), c = WARES[Math.floor(chance(0, 8))];
          for (let i = 0; i < n && x < w - 5; i++, x += wide) { g.globalAlpha = 0.85; fill(g, c, x, foot - high, wide - 1.5, high); g.globalAlpha = 0.35; fill(g, '#e9e2d0', x + 2, foot - high * 0.7, wide - 6, high * 0.22); }
          x += chance(1, 9);
        }
        g.globalAlpha = 1;
        const shade = g.createLinearGradient(0, step * r, 0, step * (r + 0.6));
        shade.addColorStop(0, 'rgba(18,14,12,0.8)'); shade.addColorStop(1, 'rgba(18,14,12,0)');
        g.fillStyle = shade; g.fillRect(0, step * r, w, step * 0.6);
        fill(g, '#6f675c', 0, foot, w, 3);
      }
    },
  },
  trays: {
    w: 320, h: 40,
    paint(g, w, h) {
      const chance = dice(5);
      fill(g, '#3a3029', 0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        fill(g, '#241d18', i * 40 + 2, 2, 36, h - 4);
        g.fillStyle = WARES[(i * 3) % 8];
        for (let k = 0; k < 40; k++) { g.globalAlpha = chance(0.5, 1); g.beginPath(); g.ellipse(i * 40 + chance(5, 35), chance(5, h - 5), chance(2, 5), chance(1.5, 3.5), chance(0, 3), 0, 7); g.fill(); }
        g.globalAlpha = 1;
      }
    },
  },
  // A golden ring with some strokes in it, round: what lies outside is see-through.
  ring: {
    w: 128, h: 128,
    paint(g, w) {
      const m = w / 2;
      g.clearRect(0, 0, w, w); g.fillStyle = 'rgba(168,134,60,0.2)'; g.fillRect(0, 0, w, w);
      for (const [r, c] of [[64, '#8a6c2c'], [61, '#c39c49'], [50, '#7b5e27'], [47, '#2e261c']]) { g.fillStyle = c; g.beginPath(); g.arc(m, m, r, 0, 7); g.fill(); }
      g.strokeStyle = '#c39c49'; g.lineWidth = 6; g.lineCap = 'round';
      for (const [x0, y0, x1, y1] of [[34, 46, 94, 46], [64, 30, 64, 62], [40, 62, 88, 62], [52, 62, 40, 92], [64, 62, 64, 94], [76, 62, 90, 90]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    },
  },
  disc: {
    w: 104, h: 104,
    paint(g, w) {
      const m = w / 2;
      g.clearRect(0, 0, w, w); g.fillStyle = 'rgba(190,126,48,0.2)'; g.fillRect(0, 0, w, w);
      for (const [r, c] of [[52, '#9a6a26'], [49, '#c98d3c'], [36, '#8a4a22']]) { g.fillStyle = c; g.beginPath(); g.arc(m, m, r, 0, 7); g.fill(); }
      g.fillStyle = '#dba85a'; for (const [x, y, a, c] of [[36, 36, 32, 5], [48, 36, 6, 34], [34, 52, 36, 5], [38, 66, 28, 5]]) g.fillRect(x, y, a, c);
    },
  },
  // Below big pictures on pink, over them three boards with cakes behind glass.
  cakes: {
    w: 300, h: 176,
    paint(g, w, h) {
      const chance = dice(27), y = h * 0.45;
      const inside = g.createLinearGradient(0, 0, 0, y);
      inside.addColorStop(0, '#6d7168'); inside.addColorStop(1, '#4f4d44');
      g.fillStyle = inside; g.fillRect(0, 0, w, y);
      for (let r = 0; r < 3; r++) {
        const foot = y * (r + 0.9) / 3;
        for (let x = 6; x < w - 14; x += 17) { const c = ['#c79a48', '#b9853a', '#d2b26a', '#a9672f'][Math.floor(chance(0, 4))], high = chance(9, 15); fill(g, c, x, foot - high, 14, high); g.globalAlpha = 0.5; fill(g, '#efdca4', x, foot - high, 14, 3); g.globalAlpha = 1; }
        fill(g, '#a9aca4', 0, foot, w, 2);
        for (let x = 14; x < w; x += 46) fill(g, '#e6e3d6', x, foot - 7, 11, 7);
      }
      g.fillStyle = 'rgba(226,234,230,0.14)'; for (const [x, wide] of [[20, 40], [130, 70], [246, 26]]) g.fillRect(x, 0, wide, y);
      fill(g, '#8f9693', 0, y, w, 5);
      const pink = g.createLinearGradient(0, y, 0, h);
      pink.addColorStop(0, '#d2aea6'); pink.addColorStop(1, '#ddc8be');
      g.fillStyle = pink; g.fillRect(0, y + 5, w, h - y);
      for (const [x, d, r, c, e] of [[38, 46, 20, '#c9a043', '#e0c56c'], [92, 58, 17, '#d0b154', '#b98a34'], [150, 42, 20, '#9c5a38', '#c08a58'], [206, 60, 18, '#d0b154', '#b98a34'], [262, 46, 20, '#b98a4a', '#dcc08a']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y + d, r, r * 0.8, 0, 0, 7); g.fill(); g.fillStyle = e; g.beginPath(); g.ellipse(x, y + d - 3, r * 0.68, r * 0.45, 0, 0, 7); g.fill(); }
    },
  },
  bunting: {
    w: 256, h: 46,
    paint(g, w, h) {
      g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(214,208,196,0.2)'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) { const x = 5 + i * 42.5, y = 3 + Math.sin((i + 0.5) / 6 * Math.PI) * 7; fill(g, '#ddd8cc', x, y, 34, 35); g.fillStyle = ['#a9572f', '#b9803c', '#c49a4a'][i % 3]; g.beginPath(); g.ellipse(x + 17, y + 20, 11, 8, 0, 0, 7); g.fill(); fill(g, '#6b5a4a', x + 6, y + 5, 22, 3); }
    },
  },
};
