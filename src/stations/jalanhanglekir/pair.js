// The houses 1 and 2 of Jalan Hang Lekir, two old low ones under roofs of metal sheets. House 1, lime green, stands at the corner of Jalan Hang Kasturi and shows its painted side there. House 2 is
// orange-red, a shop that is open all night. Behind their front pillars goes one covered walkway, through round arches in the side walls.
// Along the street the numbers are those of docs/places/jalanhanglekir.md, less the 6.2 m of house 1 for house 2. What lies in the depth of the shops is a guess.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { arc, beside, curved, ledge, moulding, opening, pane, plate, soft, stepped, strip, tin } from '../kit/shapes.js';
import { HAN, across, aircon, bars, card, dice, pipe, sign, wire } from '../kit/things.js';

const LIME = 0x98b03a, SHADY = 0x7c9432, ORANGE = 0xb64b29, WHITE = 0xe0ded8, GREEN = 0x1d4c3c, BROWN = 0x64452f, SHEET = 0xd6d4cb, GREY = 0xa7abae;
const LONG = 12.9, RIDGE = [-5.8, 9.42], REAR = 6.5; // metres: how long the side wall is, where the ridge lies and how high, how high the eaves at the back are
const EAVE = { 1: [0.73, 6.3], 2: [0.37, 6.25] }, WALL = { 1: 6.12, 2: 6.08 };
const LINTEL = 2.3, CEILING = 2.36, THICK = 0.35, DEEP = 1.95, ARCH = [-1.8, -0.45, 2.1]; // the walkway: the foot of the wall over it, its ceiling, its pillars, how deep it is, the arches from z to z and how high
const WINDOWS = { 1: [[1.2, 2.1], [2.75, 3.7], [4.3, 5.25]], 2: [[0.5, 2.3], [3.65, 5.35]] }, HIGH = { 1: [4.12, 5.56], 2: [4.24, 5.36] };

const plaster = (b, color, tint = 0.5, night = 0.2) => b.use(color, KIND.plaster, { night, tint });
const slope = ([out, y]) => (z) => y + ((z - out) * (RIDGE[1] - y)) / (RIDGE[0] - out); // the height of the roof, z metres from the front

export const far = (o, n) => (n === 1 ? lime : orange)(o);
export const near = (o, n) => { if (!o.plain) (n === 1 ? limeNear : orangeNear)(o); };

// ---------- house 1 ----------

function lime(o) {
  const { b, plain, wide: w } = o;
  front(o, 1, LIME, 0.45);
  for (const [i, [x0, x1]] of WINDOWS[1].entries()) pane(o, { x0, x1, y0: HIGH[1][0], y1: HIGH[1][1], z: plain ? 0.014 : -0.1, side: 0.05, frame: 0x7a7a3c, glass: 0x3d3f3c, bars: [[0.5], []], bar: 0.07, room: i === 1 ? 0.35 : 0 });
  // The flat pillars at both ends go up to a head below the gutter.
  plaster(b, LIME);
  for (const [x0, x1] of [[0, 0.6], [5.8, w]]) {
    b.box(x0, x1, LINTEL, WALL[1], 0, 0.06, x0 ? 'xXZ' : 'XZ');
    b.box(x0, x1, -0.9, LINTEL, -THICK, 0.06, x0 ? 'xzZ' : 'XzZ');
    ledge(b, [[x0, 0], [x0, 0.06], [x1, 0.06], [x1, 0]], plain ? stepped(5.72, [[0.36, 0.06]]) : stepped(5.68, [[0.06, 0.035], [0.18, 0.015], [0.07, 0.05], [0.09, 0.09]]), true);
  }
  gable(o);
  roof(o, 1, -0.1, 6.12, SHEET);
  // A small second roof on the ridge lets the hot air out.
  const y = slope(EAVE[1]), [x0, x1, half] = [1.5, 5.1, 1.2], [z0, z1] = [RIDGE[0] + half, RIDGE[0] - half], low = 9.16;
  b.use(0x3a322a, KIND.louver, { night: 0.08 });
  strip(b, x0, x1, y(z0) - 0.06, low + 0.02, z0 - 0.06, 0.7, 0.5);
  strip(b, x1, x0, y(z0) - 0.06, low + 0.02, z1 + 0.06, 0.7, 0.5);
  for (const z of [z0 + 0.14, z1 - 0.14]) tin(b, x0 - 0.08, x1 + 0.08, z, low + 0.08, RIDGE[0], 9.82, SHEET);
  b.use(0x9aa074, KIND.paint, { night: 0.1 }).box(x0 - 0.08, x1 + 0.08, low - 0.04, low + 0.08, z0 + 0.08, z0 + 0.13, 'xXyZz');
  plaster(b, 0x8f9a5a, 0.5, 0.1);
  for (const [x, k] of [[x0, 1], [x1, -1]]) { const end = [[x, 8.6, z1], [x, 8.6, z0], [x, low + 0.1, z0], [x, 9.78, RIDGE[0]], [x, low + 0.1, z1]]; b.face(k > 0 ? end : end.reverse()); }
  // The walkway: its two side walls with arches, the ceiling, a brown panel over the way in. The shop behind it has panes between thin posts of wood.
  const side = (x, west, color, deep, hole = true) => beside(o, west ? [x, -DEEP] : [x, 0], west ? [x, 0] : [x, -DEEP], (s) => { plaster(s.b, color, 0.4, 0.27); plate(s.b, opening(0, DEEP, -0.9, CEILING), hole ? [west ? arch(DEEP + ARCH[0], DEEP + ARCH[1], plain) : arch(-ARCH[1], -ARCH[0], plain)] : [], { deep, light: 0.85 }); });
  side(0.25, false, SHADY, 0);
  side(5.95, true, SHADY, 0.3);
  ceiling(o, 0.25, 5.95);
  b.use(BROWN, KIND.louver, { night: 0.22 }).box(0.6, 5.8, 1.8, LINTEL + 0.02, -0.3, -0.08, 'yzZ');
  plaster(b, 0x6f6350, 0.5, 0.28);
  strip(b, 0.25, 5.95, -0.9, 0.14, -DEEP, 0.7, 0.9);
  board(o, 'crystals', [[0.25, 0.14, -DEEP], [5.95, 0.14, -DEEP], [5.95, CEILING, -DEEP], [0.25, CEILING, -DEEP]]);
  b.use(0x7b5634, KIND.paint, { night: 0.3 });
  for (const x of [0.3, 1.62, 3.02, 4.42, 5.82]) b.box(x - 0.045, x + 0.045, -0.3, CEILING, -DEEP + 0.01, -DEEP + 0.07, 'xXZ');
  b.box(0.25, 5.95, 0.14, 0.2, -DEEP + 0.01, -DEEP + 0.05, 'yYZ').box(0.25, 5.95, 2.02, 2.09, -DEEP + 0.01, -DEEP + 0.05, 'yYZ');
  o.wall(0.25, -DEEP + 0.07, 5.95, -DEEP + 0.07, -1, 4);
  for (const [x0, x1] of [[0, 0.6], [5.8, w]]) { o.wall(x0, 0.06, x1, 0.06, -1, 4); o.wall(x0, -THICK, x1, -THICK, -1, 4); o.wall(x0 || x1, 0.06, x0 || x1, -THICK, -1, 4); }
  o.wall(0, -LONG, 0, ARCH[0], -1, 4);
  o.wall(0, ARCH[1], 0, 0.06, -1, 4);
  for (const x of [5.95, 6.25]) { o.wall(x, -DEEP, x, ARCH[0], -1, 4); o.wall(x, ARCH[1], x, -0.1, -1, 4); }
  // The board of the shop, and three air-con boxes over it.
  sign(o, 'gift', 0.4, 5.9, 2.33, 3.56, { z: 0.08, thick: 0.17, frame: 0xc9c8c2 });
  for (const [x, y0] of [[1.9, 3.68], [3.2, 3.7], [4.5, 3.66]]) aircon(o, x, y0, { w: 0.8 });
}
const arch = (from, to, plain) => opening(from, to, -0.5, ARCH[2], (to - from) / 2, plain ? 4 : 8);

// The side at Jalan Hang Kasturi, x from its far end to the street. An artist has painted all of it. The picture is theirs and is not copied: here are only soft fields of its colours.
function gable(o) {
  const { b: all, plain } = o;
  beside(o, [0, -LONG], [0, 0], (s) => {
    const { b } = s, x = (d) => LONG - d, z = plain ? 0.014 : -0.12, top = [[x(0), slope(EAVE[1])(0) - 0.02], [x(5.8), RIDGE[1] - 0.02], [0, REAR - 0.05]], holes = [[2.4, 3.4], [8.2, 9]].map(([p, q]) => opening(x(q), x(p), 3.9, 5.1));
    plaster(b, 0xded3bd, 0.6);
    plate(b, [[0, -0.9], [LONG, -0.9], ...top], [arch(x(1.8), x(0.45), plain), ...(plain ? [] : holes)], { deep: 0.25 });
    for (const [i, [p, q]] of [[2.4, 3.4], [8.2, 9]].entries()) pane(s, { x0: x(q), x1: x(p), y0: 3.9, y1: 5.1, z, side: 0.06, frame: 0x8b8a86, glass: 0x3a4044, bars: [[0.5], []], bar: 0.05, room: i ? 0.4 : 0 });
    // The fields of colour, 1 cm before the wall. They leave out the windows, the arch and the round hole.
    // Each has its colour and its line, metres from the street and high. What reaches below a ledge or behind a flat pillar is hidden there.
    const fields = [
      [0xd9cf9a, [[1.9, 1], [2.1, 2.6], [3.6, 2.8], [5.5, 2.75], [5.8, 1.2], [5.5, -0.7], [3.6, -0.85], [2.05, -0.75]]], [0x557396, [[0.3, 5.3], [1.8, 5.22], [3.5, 5.3], [4, 5.6], [3.9, 5.98], [2, 6], [0.3, 6]]],
      [0xc07a45, [[4.2, 5.98], [4.1, 5.4], [3.62, 4.6], [4.3, 3.9], [5.4, 4], [5.8, 5], [5.6, 5.98]]], [0xa9c6cf, [[5.9, 5.98], [6.2, 4.8], [6.7, 3.9], [6.2, 3], [7.5, 2.95], [7.95, 3.9], [7.5, 4.9], [7.9, 5.98]]],
      [0x83808c, [[9.2, 5.95], [9.15, 4.6], [9.8, 3.7], [9.6, 3], [12.5, 3], [12.7, 4.5], [12.5, 5.98]]], [0x9dc0b4, [[6.1, 2.9], [6.7, 1.6], [6.15, 0.4], [6.3, -0.8], [8.2, -0.8], [8.6, 0.5], [8, 1.8], [8.4, 2.85]]],
      [0xb67f5e, [[9.2, 2.8], [8.95, 1.6], [9.5, 0.5], [10.9, 0.3], [11.8, 1.3], [11.4, 2.7], [10.3, 2.9]]], [0xc07a45, [[2.4, 6.2], [3.8, 6.1], [5, 6.2], [5.25, 6.9], [4.7, 7.7], [3.5, 7]]], [0xa9c6cf, [[6.5, 6.2], [8, 6.1], [9.5, 6.2], [9.2, 7], [7.6, 7.75], [6.6, 7.8]]],
    ];
    for (const [color, line] of fields.slice(0, plain ? 5 : 9)) {
      const mid = line.reduce((sum, [, y]) => sum + y, 0) / line.length, [low, high] = [[-0.9, 2.9], [2.94, 5.98], [6.04, 9]].find(([, top]) => mid < top);
      plaster(b, color, 0.45);
      plate(b, turnLeft(curved(line.map(([d, y]) => [x(d), y]), plain ? 1 : 4).map(([p, y]) => [p, Math.max(low, Math.min(high, y))])), [], { z: 0.012 });
    }
    // Flat pillars, ledges, a triangle of mouldings and a round hole for the air.
    plaster(b, 0xd2c8b2, 0.5);
    for (const [p, q] of [[-0.06, 0.42], [5.62, 6.02], [LONG - 0.42, LONG]]) b.box(x(q), x(p), -0.9, 6, 0, 0.07, 'xXZ');
    for (const y of [2.84, 5.95]) ledge(b, [[0, 0.07], [LONG, 0.07]], plain ? [[0, y, 0.6], [0.08, y + 0.04], [0.08, y + 0.14], [0, y + 0.16]] : stepped(y, [[0.05, 0.03], [0.09, 0.09], [0.04, 0.05]]), true);
    if (!plain) moulding(b, [[x(11), 6.62], [x(5.8), 8.62], [x(1.75), 6.42]], [[0, 0, 0.7], [0, 0.04], [0.1, 0.04], [0.1, 0]], true);
    b.use(0x2b2b2c, 0, { night: 0.05 }).face(arc(x(6.27), x(5.33), 7.3, 0.47, 8).concat(arc(x(6.27), x(5.33), 7.3, 0.47, 8).slice(1, -1).reverse().map(([p, q]) => [p, 14.6 - q])).map(([p, q]) => [p, q, 0.025]).reverse());
    plaster(b, 0xd2c8b2, 0.3);
    moulding(b, Array.from({ length: plain ? 9 : 17 }, (_, i, l) => { const a = (i / (plain ? 8 : 16)) * Math.PI * 2; return [x(5.8) - Math.cos(a) * 0.47, 7.3 + Math.sin(a) * 0.47]; }), [[0, 0, 0.7], [0, 0.05], [0.09, 0.05], [0.09, 0]]);
  });
  // The wall is 0.5 m thick at its back end, up to the body that the city draws.
  plaster(all, 0xded3bd, 0.6);
  all.face([[0.62, -0.9, -LONG], [0, -0.9, -LONG], [0, REAR - 0.05, -LONG], [0.62, REAR - 0.05, -LONG]]);
}
const turnLeft = (ring) => (ring.reduce((sum, [x, y], i) => { const [p, q] = ring[(i + 1) % ring.length]; return sum + x * q - p * y; }, 0) > 0 ? ring : [...ring].reverse());

function limeNear(o) {
  const { b } = o, chance = dice(4);
  // White bars with rings before the windows.
  for (const [x0, x1] of WINDOWS[1]) {
    const mid = (x0 + x1) / 2, [y0, y1] = HIGH[1];
    for (const [l, r] of [[x0 + 0.05, mid - 0.035], [mid + 0.035, x1 - 0.05]]) bars(b, { x0: l, x1: r, y0: y0 + 0.05, y1: y1 - 0.05, z: -0.045, up: [0.02, 0.24, 0.5, 0.76, 0.98], level: [0.02, 0.2, 0.4, 0.58, 0.78, 0.98], rings: [[0.5, 0.13, 0.07], [0.5, 0.68, 0.075]], color: 0xb9b8ae });
  }
  for (const [x, y0] of [[1.9, 3.68], [3.2, 3.7], [4.5, 3.66]]) aircon(o, x, y0, { w: 0.8, near: true });
  // The pipe of the gutter, a weed on the wall over it, and the black cables.
  b.use(0xaebb7c, KIND.paint, { night: 0.18 });
  pipe(b, [[0.16, 6.2, 0.62], [0.16, 5.95, 0.6], [0.16, 5.6, 0.14], [0.16, 0.02, 0.14]], 0.05, 7);
  card(o, 'shrub', -0.05, 6.62, 0.15, 0.75, 0.7, 0.3, -0.05);
  card(o, 'shrub', 0.05, 6.4, 0.3, 0.5, 0.55, 1.5, 0.05);
  b.use(0x232323, KIND.paint, { night: 0.14 });
  pipe(b, [[2.95, 5.5, 0.03], [3.55, 5.47, 0.05], [3.95, 5.4, 0.05], [4.02, 5.25, 0.05], [4.02, 3.9, 0.05]], 0.025, 5);
  wire(b, [0.55, 3.62, 0.06], [1.95, 3.8, 0.12], -0.13, 0.02, 7);
  wire(b, [5.3, 3.78, 0.1], [5.72, 3.5, 0.1], -0.05, 0.02, 5);
  for (let i = 0; i < 6; i++) wire(b, [5.95 + chance(0, 0.2), chance(1.9, 3.4), 0.09], [6 + chance(0, 0.3), chance(0.9, 1.7), 0.09], chance(0.05, 0.4), 0.008, 6);
  b.use(0x2e3133, KIND.paint, { night: 0.16 }).box(6.02, 6.2, 1.15, 1.75, 0.06, 0.2, 'xXyYZ');
  // Tubes of light at the ceiling of the walkway.
  b.use(0xfff3dc, 0, { glow: 0.6 });
  for (const x of [1.7, 4.3]) b.box(x - 0.5, x + 0.5, CEILING - 0.05, CEILING - 0.01, -1.12, -1.04, 'xXyzZ');
}

// ---------- house 2 ----------

function orange(o) {
  const { b, plain, wide: w } = o, PIERS = [[0, 0.3], [5.55, w]];
  front(o, 2, ORANGE, 0.45);
  for (const [i, [x0, x1]] of WINDOWS[2].entries()) pane(o, { x0, x1, y0: HIGH[2][0], y1: HIGH[2][1], z: plain ? 0.014 : -0.07, side: 0.05, frame: 0x97431f, glass: 0x42463f, bars: [[1 / 3, 2 / 3], []], bar: 0.08, room: i ? 0 : 0.3 });
  roof(o, 2, -0.08, w, GREY);
  // Between the two roofs the wall of house 1 stands up, white, with a grey block at its foot.
  const y = slope(EAVE[1]);
  b.use(WHITE, KIND.plaster, { night: 0.12, tint: 0.7 });
  for (const [z0, y0, z1, y1] of [[0.5, y(0.5) + 0.2, ...RIDGE.map((v, i) => (i ? v + 0.26 : v))], [-LONG, REAR + 0.24, RIDGE[0], RIDGE[1] + 0.26]]) b.beam([-0.02, y0 - 0.12, z0], [-0.02, y1 - 0.12, z1], 0.34, 0.3);
  b.use(0x8f918f, KIND.concrete, { night: 0.12 }).box(-0.24, 0.2, 6.06, 6.72, 0.36, 0.66);
  // And a strip of white metal covers the seam at the wall of house 3.
  const up = slope(EAVE[2]);
  b.use(0xdadfe2, KIND.paint, { night: 0.12 });
  b.face([[w - 0.03, up(0.1) + 0.02, 0.1], [w - 0.03, RIDGE[1], RIDGE[0]], [w - 0.03, RIDGE[1] + 0.42, RIDGE[0]], [w - 0.03, up(0.1) + 0.4, 0.1]].reverse());
  b.face([[w - 0.03, up(0.1) + 0.4, 0.1], [w - 0.03, RIDGE[1] + 0.42, RIDGE[0]], [w + 0.03, RIDGE[1] + 0.42, RIDGE[0]], [w + 0.03, up(0.1) + 0.4, 0.1]].reverse());
  b.face([[w - 0.03, up(0.1), 0.1], [w + 0.1, up(0.1), 0.1], [w + 0.1, up(0.1) + 0.4, 0.1], [w - 0.03, up(0.1) + 0.4, 0.1]]);
  // The open shop: pillars with white and green stripes, side walls, the light ceiling, shelves at the back and in the middle.
  for (const [x0, x1] of PIERS) {
    plaster(b, ORANGE, 0.4, 0.25);
    b.box(x0, x1, -0.9, LINTEL, -THICK, 0, x0 ? 'xzZ' : 'XzZ');
    for (const [y0, y1, color] of plain ? [[0.52, 0.72, GREEN]] : [[1.06, 1.12, WHITE], [0.78, 0.84, WHITE], [0.54, 0.72, GREEN], [0.42, 0.48, WHITE]]) { b.use(color, KIND.paint, { night: 0.25 }); strip(b, x0, x1, y0, y1, 0.01); const x = x0 ? x0 - 0.01 : x1 + 0.01, face = [[x, y0, 0.01], [x, y0, -THICK], [x, y1, -THICK], [x, y1, 0.01]]; b.face(x0 ? [...face].reverse() : face); }
  }
  const back = -2.7, side = (x, west, hole, deep) => beside(o, west ? [x, back] : [x, 0], west ? [x, 0] : [x, back], (s) => { plaster(s.b, 0xc65a2c, 0.3, 0.36); plate(s.b, opening(0, -back, -0.9, CEILING), [hole], { deep, light: 0.9 }); });
  side(0.05, false, arch(-ARCH[1], -ARCH[0], plain), 0);
  side(6, true, arch(-back + ARCH[0], -back + ARCH[1], plain), 0.15); // it is not known where this one leads
  beside(o, [6.15, back], [6.15, 0], (s) => { s.b.use(0x2a2420, KIND.room, { night: 0.12, tint: 0.2 }); strip(s.b, -back + ARCH[0] - 0.05, -back + ARCH[1] + 0.05, -0.5, ARCH[2] + 0.05, 0, 1, 0.6); });
  ceiling(o, 0.05, 6, back, 0xd9d5cc);
  board(o, 'store', [[0.05, 0.14, back], [6, 0.14, back], [6, CEILING, back], [0.05, CEILING, back]]);
  rack(o, 'gas', 0.34, 1.42, 1.7, -0.62, -0.14, 0x2f9d76);
  rack(o, 'snacks', 3.75, 5.35, 1.62, -1.35, -0.75, 0x9b2c25);
  rack(o, 'snacks', 1.75, 2.75, 1.5, -2.3, -1.75, 0xb9b4aa);
  b.use(0xfff6e4, 0, { glow: 0.75 });
  for (const x of plain ? [3] : [1.2, 3, 4.8]) b.box(x - 0.6, x + 0.6, CEILING - 0.06, CEILING - 0.01, -1.5, -1.38, 'xXyzZ');
  o.wall(0.05, back + 0.05, 6, back + 0.05, -1, 4);
  for (const [x0, x1] of PIERS) { o.wall(x0, 0, x1, 0, -1, 4); o.wall(x0, -THICK, x1, -THICK, -1, 4); o.wall(x0 || x1, 0, x0 || x1, -THICK, -1, 4); }
  o.wall(0.05, back, 0.05, ARCH[0], -1, 4);
  o.wall(6, back, 6, -0.1, -1, 4);
  // The big board with the air-con boxes on it, a banner below, an upright sign that looks west, a small orange one.
  sign(o, 'kk', 0.1, 6.1, 2.26, 3.48, { z: 0.2, thick: 0.4, frame: 0xd9d6cf });
  for (const x of [0.5, 1.85, 3.1]) aircon(o, x, 3.5, { w: 0.9, z: 0.02, deep: 0.34, bare: true, color: 0xd9d5c8 });
  board(o, 'banner', [[0.6, 1.67, 0.42], [5.1, 1.67, 0.42], [5.1, 2.2, 0.42], [0.6, 2.2, 0.42]]);
  b.use(0xe4e2dc, KIND.cloth, { night: 0.3 }).face([[5.1, 1.67, 0.41], [0.6, 1.67, 0.41], [0.6, 2.25, 0.41], [5.1, 2.25, 0.41]]);
  across(o, 'kkside', 0.2, 4, 5.35, 0.25, 1.4, { thick: 0.22, frame: 0xe4e2dc });
  sign(o, 'atm', 5.7, 6.22, 1.85, 2.24, { z: 0.24, thick: 0.1, frame: 0xd98a26 });
}

// A shelf that stands in a shop, with a picture of what lies on it. One bumps into it.
function rack(o, name, x0, x1, high, z0, z1, frame) {
  const { b } = o, y = o.low((x0 + x1) / 2, z1) + 0.19;
  b.use(frame, KIND.paint, { night: 0.4 }).box(x0, x1, y - 0.1, y + high, z0, z1, 'xXYz');
  board(o, name, [[x0, y + 0.03, z1], [x1, y + 0.03, z1], [x1, y + high, z1], [x0, y + high, z1]], true);
  for (const [p, q, r, s] of [[x0, z1, x1, z1], [x0, z0, x1, z0], [x0, z0, x0, z1], [x1, z0, x1, z1]]) o.wall(p, q, r, s, -1, 1.5);
}

function orangeNear(o) {
  const { b, wide: w } = o, chance = dice(8);
  // The panes of the windows are louvres of glass, with a thin bright edge each.
  for (const [x0, x1] of WINDOWS[2]) for (let k = 0; k < 3; k++) {
    const step = (x1 - x0 - 0.1) / 3, l = x0 + 0.05 + step * k + (k ? 0.05 : 0.01), r = x0 + 0.05 + step * (k + 1) - (k < 2 ? 0.05 : 0.01), [y0, y1] = HIGH[2], n = 11;
    b.use(0x7e837c, 0, { night: 0.16 });
    for (let i = 0; i < n; i++) { const y = y0 + 0.07 + ((y1 - y0 - 0.14) * i) / n; soft(b, [[l, y, -0.055], [r, y, -0.055], [r, y + 0.028, -0.06], [l, y + 0.028, -0.06]], [1, 1, 0.6, 0.6]); }
  }
  for (const x of [0.5, 1.85, 3.1]) aircon(o, x, 3.5, { w: 0.9, z: 0.02, deep: 0.34, bare: true, near: true });
  // The orange pipe of the gutter at the wall of house 3, and cables.
  b.use(0xb8491f, KIND.paint, { night: 0.18 });
  pipe(b, [[w - 0.22, 6.1, 0.3], [w - 0.22, 5.9, 0.28], [w - 0.22, 5.65, 0.07], [w - 0.22, 3.4, 0.07]], 0.045, 7);
  b.use(0x232323, 0, { night: 0.14 });
  for (let i = 0; i < 6; i++) wire(b, [chance(5.4, 6), chance(1.75, 2.2), 0.05], [chance(5.7, 6.15), chance(0.6, 1.5), 0.03], chance(0.05, 0.35), 0.008, 6);
  wire(b, [0.15, 3.95, 0.04], [5.9, 3.85, 0.04], 0.1, 0.012, 8);
  b.use(0xb5b2aa, KIND.paint, { night: 0.24 }).box(5.62, 5.95, 1.35, 1.8, 0.012, 0.16, 'xXyYZ');
  // Bulbs below the board.
  for (const x of [1.3, 2.75, 4.1, 5.4]) { b.use(0x2b2a29, 0, { night: 0.2 }).beam([x, 2.27, 0.5], [x, 2.2, 0.5], 0.02); b.use(0xfff2d2, 0, { glow: 0.9 }).tube([x, 2.12, 0.5], [x, 2.2, 0.5], 0.035, 0.02, 7, true); }
}

// ---------- what both have ----------

// The wall over the walkway, and what one sees of the eaves from below: slanted boards and the gutter.
function front(o, n, color, tint) {
  const { b, plain, wide: w } = o, [out, y] = EAVE[n];
  plaster(b, color, tint);
  plate(b, opening(0, w, LINTEL, WALL[n]), plain ? [] : WINDOWS[n].map(([p, q]) => opening(p, q, ...HIGH[n])), { deep: 0.14 });
  strip(b, w, 0, LINTEL, CEILING + 0.05, -0.1, 0.5, 0.5); // its foot, seen from the walkway
  const x0 = n === 1 ? -0.1 : 0.2, x1 = w, foot = Math.min(x0, 0);
  b.use(n === 1 ? SHADY : 0xa83c1a, KIND.ribs, { night: 0.18 });
  soft(b, [[foot, WALL[n] - 0.02, 0], [w, WALL[n] - 0.02, 0], [w, y - 0.13, out - 0.12], [foot, y - 0.13, out - 0.12]], [0.55, 0.55, 0.95, 0.95]);
  b.use(n === 1 ? 0x9aa06c : 0xc2491d, KIND.paint, { night: 0.16 });
  ledge(b, [[x0, out], [x1, out]], [[-0.14, y - 0.16, 0.55], [-0.02, y - 0.16, 0.7], [0, y - 0.1, 0.95], [0, y + 0.03, 1.05], [-0.03, y + 0.03, 1.05]]);
  // The ends of the eaves.
  for (const [x, k] of [[x0 + 0.002, 1], [x1 - 0.002, -1]]) { const end = [[x, WALL[n] - 0.05, 0], [x, y - 0.16, out - 0.14], [x, y - 0.16, out - 0.02], [x, y + 0.03, out], [x, slope(EAVE[n])(0) - 0.01, 0]]; b.face(k > 0 ? end : end.reverse()); }
}

// The roof: sheets up to the ridge and down behind it, and the wall below its back edge.
function roof(o, n, x0, x1, color) {
  const { b, plain } = o, [out, y] = EAVE[n];
  tin(b, x0, x1, out + 0.03, y + 0.01, ...RIDGE, color);
  tin(b, x0, x1, -LONG - 0.25, REAR - 0.1, ...RIDGE, color);
  b.use(color, KIND.paint, { night: 0.12 }).beam([x0, RIDGE[1] + 0.01, RIDGE[0]], [x1, RIDGE[1] + 0.01, RIDGE[0]], 0.34, 0.05);
  plaster(b, n === 1 ? 0xb5b48f : 0xb3a79a, 0.7, 0.1);
  strip(b, x1, n === 1 ? 0.62 : 0, 5.4, REAR, -LONG, 0.9, 0.6);
  soft(b, [[x0, REAR - 0.12, -LONG - 0.24], [x1, REAR - 0.12, -LONG - 0.24], [x1, REAR - 0.01, -LONG], [x0, REAR - 0.01, -LONG]], [0.8, 0.8, 0.5, 0.5]);
  // The end over the free side: a board along the slope covers the edge of the sheets.
  if (n === 1) { b.use(0x93a357, KIND.paint, { night: 0.12 }); for (const [z, h] of [[out, y], [-LONG - 0.25, REAR - 0.1]]) b.beam([x0 + 0.04, h - 0.04, z], [x0 + 0.04, RIDGE[1] - 0.04, RIDGE[0]], 0.12, 0.17); }
}

function ceiling(o, x0, x1, back = -DEEP, color = 0xb9b6ac) {
  const { b } = o;
  b.use(color, KIND.plaster, { night: 0.3, tint: 0.3 });
  soft(b, [[x0, CEILING, back], [x1, CEILING, back], [x1, CEILING, -0.1], [x0, CEILING, -0.1]], [0.6, 0.6, 0.85, 0.85]);
  soft(b, [[x0, LINTEL, -0.1], [x1, LINTEL, -0.1], [x1, LINTEL, 0], [x0, LINTEL, 0]], [0.6, 0.6, 0.85, 0.85]);
}

// ---------- the boards ----------

const fill = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
const text = (g, words, x, y, size, color, { font = 'Arial, sans-serif', align = 'left', weight = 700, wide } = {}) => { g.fillStyle = color; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(words, x, y, wide); };
export const boards = {
  gift: {
    w: 800, h: 178,
    paint(g, w, h) {
      fill(g, '#e2e1da', 0, 0, w, h);
      // Pale stones and small squares at the right end.
      for (const [x, y, s, c] of [[610, 40, 60, '#d3d2cb'], [668, 70, 74, '#c9dcd8'], [640, 96, 40, '#dedcc2'], [712, 34, 44, '#d8d7d0'], [720, 88, 34, '#e3d08a'], [662, 32, 22, '#a8d5cc'], [748, 66, 22, '#e8c659'], [690, 118, 18, '#a8d5cc'], [752, 112, 26, '#d2d1ca']]) { g.fillStyle = c; g.save(); g.translate(x + s / 2, y + s / 2); g.rotate(((x * 7) % 10) / 14); g.fillRect(-s / 2, -s / 2, s, s); g.restore(); }
      text(g, 'Pemborong Kristal & Aksesori', 18, 24, 26, '#4c4a46', { weight: 400 });
      g.font = '900 74px Georgia, serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillStyle = '#8d2330'; g.fillText('GIFT ZONE', 20, 91, 388);
      g.fillStyle = '#cf3f4f'; g.fillText('GIFT ZONE', 16, 87, 388);
      text(g, '天然水晶与配件', 418, 62, 30, '#4b4a46', { font: HAN, weight: 400, wide: 190 });
      fill(g, '#7c8b6a', 418, 82, 196, 2);
      text(g, 'RESOURCES', 418, 106, 38, '#3f3e3b', { weight: 400, wide: 212 });
      fill(g, '#2f6fae', 0, 141, w, h - 141);
      text(g, 'CRYSTAL  •  GEM  •  GLASS BEADS  •  PEARL  •  ACCESSORIES  •  BEADING DIY  •', 14, 160, 21, '#eef2f6', { wide: w - 28 });
    },
  },
  // What one sees through the panes: racks with strings of beads and small things, much of it in the dark, and the light of the street in the glass.
  crystals: {
    w: 640, h: 268,
    paint(g, w, h) {
      const chance = dice(21), back = g.createLinearGradient(0, 0, 0, h);
      [[0, '#54524a'], [0.35, '#3d4142'], [1, '#2c3031']].forEach(([t, c]) => back.addColorStop(t, c));
      g.fillStyle = back; g.fillRect(0, 0, w, h);
      for (const x of [90, 250, 400, 560]) { const light = g.createRadialGradient(x, 20, 2, x, 30, 80); light.addColorStop(0, 'rgba(255,246,220,0.75)'); light.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = light; g.fillRect(0, 0, w, 120); }
      for (let r = 0; r < 4; r++) {
        const y = 62 + r * 50;
        fill(g, 'rgba(160,164,156,0.4)', 0, y, w, 1);
        // Bundles of strings that hang side by side, each of small beads, all of one bundle nearly alike.
        for (let x = chance(2, 8); x < w - 4; x += chance(3, 9)) {
          const color = ['#8c6a68', '#66797c', '#978d72', '#77836b', '#a8a49b', '#75697c', '#5f6d80', '#8c7259'][Math.floor(chance(0, 8))], n = Math.floor(chance(3, 9)), long = chance(16, 38);
          g.fillStyle = color; g.globalAlpha = chance(0.4, 0.85);
          for (let i = 0; i < n && x < w; i++, x += 3) for (let d = 3; d < long - (i % 2) * 3; d += 3) g.fillRect(x, y + d, 2, 2);
        }
        g.globalAlpha = 1;
      }
      // The bright side of the street in the glass.
      g.fillStyle = 'rgba(206,216,220,0.13)';
      for (const [x, wide] of [[0, 104], [150, 60], [262, 150], [452, 88], [566, 74]]) g.fillRect(x, 0, wide, chance(120, 190));
      fill(g, 'rgba(232,232,224,0.7)', 210, 96, 26, 16); fill(g, 'rgba(232,232,224,0.6)', 470, 118, 18, 24);
    },
  },
  kk: {
    w: 800, h: 164,
    paint(g, w, h) {
      fill(g, '#e9e7e1', 0, 0, w, h);
      for (const [x, l] of [[0, 222], [576, 224]]) { fill(g, '#d3321f', x, 0, l, 50); fill(g, '#17493a', x, 64, l, 34); fill(g, '#d3321f', x, 112, l, 52); }
      text(g, 'KEDAI SERBANEKA', 14, 27, 23, '#7c1a10', { wide: 196 });
      text(g, 'SUPER MART', w - 12, 139, 23, '#7c1a10', { align: 'right', wide: 170 });
      text(g, 'K', 316, 86, 186, '#cf2a1c', { align: 'center', weight: 900, wide: 158 });
      text(g, 'K', 482, 86, 186, '#cf2a1c', { align: 'center', weight: 900, wide: 158 });
    },
  },
  kkside: {
    w: 116, h: 136,
    paint(g, w, h) {
      fill(g, '#e9e7e1', 0, 0, w, h);
      text(g, 'KK', w / 2, 44, 74, '#cf2a1c', { align: 'center', weight: 900, wide: 100 });
      fill(g, '#d3321f', 8, 80, w - 16, 12); fill(g, '#d3321f', 8, 118, w - 16, 12);
      text(g, '24', w / 2, 105, 24, '#27478c', { align: 'center' });
    },
  },
  banner: {
    w: 512, h: 60,
    paint(g, w, h) {
      fill(g, '#e7e5df', 0, 0, w, h);
      text(g, 'MyKasih', 24, 30, 30, '#b5333a', { wide: 118 });
      text(g, 'SUMBANGAN', 178, 18, 20, '#6b6672', { wide: 190 });
      text(g, 'ASAS RAHMAH', 178, 42, 21, '#b0492c', { wide: 190 });
      fill(g, '#cf3a2c', 420, 10, 74, 40); text(g, 'KK', 457, 31, 30, '#f2eeea', { align: 'center', weight: 900 });
    },
  },
  atm: { w: 72, h: 52, paint(g, w, h) { fill(g, '#dd8a22', 0, 0, w, h); text(g, 'ATM', w / 2, h / 2 + 1, 28, '#2a3f7a', { align: 'center' }); } },
  // A cage for bottles of cooking gas.
  gas: {
    w: 124, h: 190,
    paint(g, w, h) {
      fill(g, '#2f9d76', 0, 0, w, h);
      fill(g, '#dfe9e2', 8, 6, w - 16, 20); text(g, 'GAS MEMASAK', w / 2, 17, 13, '#2f7f64', { align: 'center' });
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
        const x = 9 + c * 56, y = 32 + r * 52;
        fill(g, '#1d2a27', x, y, 50, 44);
        for (let i = 0; i < 2; i++) { const color = (r + c + i) % 3 ? '#2b8a6c' : '#a8322b'; g.fillStyle = color; g.beginPath(); g.roundRect(x + 4 + i * 23, y + 12, 19, 31, 6); g.fill(); fill(g, color, x + 9 + i * 23, y + 6, 9, 8); }
        g.strokeStyle = 'rgba(190,226,212,0.7)'; g.lineWidth = 1.5;
        for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x + i * 10, y); g.lineTo(x + i * 10, y + 44); g.stroke(); }
      }
    },
  },
  // Packets of snacks on shelves, and the bright back of the shop with fridges.
  snacks: { w: 176, h: 180, paint(g, w, h) { goods(g, 0, 0, w, h, 6, 31); } },
  store: {
    w: 512, h: 202,
    paint(g, w, h) {
      fill(g, '#4b443c', 0, 0, w, h);
      goods(g, 6, 34, 150, 168, 6, 5);
      goods(g, 330, 34, 176, 168, 6, 9);
      // Two fridges with a light in them.
      for (const x of [166, 246]) { fill(g, '#c9d3d6', x, 30, 74, 172); fill(g, '#6f8d97', x + 5, 44, 64, 150); goods(g, x + 8, 48, 58, 142, 6, x); }
      const light = g.createLinearGradient(0, 0, 0, 44);
      light.addColorStop(0, 'rgba(255,250,234,0.85)'); light.addColorStop(1, 'rgba(255,250,234,0)');
      g.fillStyle = light; g.fillRect(0, 0, w, 44);
      for (const x of [40, 230, 420]) fill(g, '#fffaf0', x, 4, 64, 5);
    },
  },
};

// Rows of packets: `rows` shelves in a field of the picture.
function goods(g, x0, y0, w, h, rows, seed) {
  const chance = dice(seed), step = h / rows;
  fill(g, '#2d2723', x0, y0, w, h);
  for (let r = 0; r < rows; r++) {
    for (let x = x0 + 2; x < x0 + w - 6;) {
      // Some of one kind side by side: bags that are wider than high, boxes, bottles.
      const n = Math.floor(chance(2, 6)), wide = chance(5, 13), high = step * chance(0.45, 0.8), foot = y0 + step * (r + 0.92), [c, label] = [['#8a3a31', '#c9a86a'], ['#a87a3a', '#7a3326'], ['#4c6a4e', '#c2c0a4'], ['#9b9054', '#5c6b3e'], ['#40586f', '#b9bdbc'], ['#b0aa9c', '#7d4238'], ['#6d4258', '#c2a9a4'], ['#7d5a3c', '#cdbb94'], ['#595856', '#a9a59a']][Math.floor(chance(0, 9))];
      for (let i = 0; i < n && x < x0 + w - 4; i++, x += wide) {
        const tall = high * chance(0.93, 1.03);
        fill(g, c, x, foot - tall, wide - 1, tall);
        g.globalAlpha = 0.75; fill(g, label, x + wide * 0.15, foot - tall * 0.68, wide * 0.6, tall * 0.26); g.globalAlpha = 1;
        fill(g, 'rgba(255,255,255,0.14)', x, foot - tall, wide * 0.3, tall);
      }
      x += chance(0, 3);
    }
    const shade = g.createLinearGradient(0, y0 + step * r, 0, y0 + step * (r + 0.6));
    shade.addColorStop(0, 'rgba(20,14,10,0.7)'); shade.addColorStop(1, 'rgba(20,14,10,0)');
    g.fillStyle = shade; g.fillRect(x0, y0 + step * r, w, step * 0.6);
    fill(g, '#b9b3a6', x0, y0 + step * (r + 0.92), w, Math.max(2, step * 0.08));
  }
}
