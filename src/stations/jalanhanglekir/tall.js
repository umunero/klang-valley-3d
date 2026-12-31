// The houses 3 and 4 of Jalan Hang Lekir, five floors high. House 3 is cream below and green above, with a band of windows in every floor and an open eating place at its foot; its bare side stands high
// over the houses 1 and 2. House 4 has seven thin upright fins of brown concrete before three dark floors, over a dark way in. x is counted from the left edge of each house.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { beside, ledge, niche, opening, pane, plate, soft, strip, tin } from '../kit/shapes.js';
import { across, aircon, dice, pipe, sign, wire } from '../kit/things.js';

const CREAM = 0xd2c08c, GREEN = 0x7cad50, INSIDE = 0x55292a, FRAME = 0x3a352f, BROWN = 0x997d64, PALE = 0xc6c3bd, RED = 0x5d3638, GREY = 0x86837f, DARK = 0x222124;
const plaster = (b, color, tint = 0.6, night = 0.2) => b.use(color, KIND.plaster, { night, tint });

export const far = (o, n) => (n === 3 ? cream : fins)(o);
export const near = (o, n) => { if (!o.plain) (n === 3 ? creamNear : finsNear)(o); };

// ---------- house 3 ----------

const BANDS = [[4.95, 7.09], [8.27, 10.49], [11.68, 13.95], [15.18, 17.4]], LEFT = 0.4, RIGHT = 5.8; // the windows of every floor, from where to where
const LEDGES = [[7.67, CREAM], [11.11, CREAM], [14.59, GREEN]], SHOP = 3.7, OPEN = [0.5, 3.5], DOOR = [3.75, 4.65, 1.9];
// The top of the side wall, metres behind the front and high, and how long the wall is.
const TOP = [[0, 18.1], [1.8, 20.3], [3.7, 21.9], [7, 22], [11, 21.5], [17, 19.9]], STEP = 15.4, LONG = 21;

function cream(o) {
  const { b, plain, wide: w } = o, z = plain ? 0.014 : -0.17;
  for (const [color, y0, y1, list] of [[CREAM, SHOP, 11, BANDS.slice(0, 2)], [GREEN, 11, 18.3, BANDS.slice(2)]]) {
    plaster(b, color, 0.65);
    plate(b, opening(0, w, y0, y1), plain ? [] : list.map(([p, q]) => opening(LEFT, RIGHT, p, q)), { deep: 0.22 });
  }
  for (const [i, [y0, y1]] of BANDS.entries()) {
    if (i > 1 || !plain) pane(o, { x0: LEFT, x1: RIGHT, y0, y1, z, side: 0.05, frame: FRAME, glass: [null, null, 0x2f3a3d, 0x2b3538][i], bars: [[1, 2, 3, 4, 5, 6, 7].map((k) => k / 8), [0.5]], bar: 0.06, room: [0.45, 0.6, 0, 0.35][i] });
    // Pictures of dishes stick on the panes of the two lower floors.
    const rim = plain ? 0 : 0.06, h = plain ? z : z - 0.02, half = (RIGHT - LEFT) / 2;
    if (i < 2) for (const l of [LEFT, LEFT + half]) board(o, i ? 'panesHigh' : 'panesLow', [[l + rim, y0 + rim, h], [l + half - rim, y0 + rim, h], [l + half - rim, y1 - rim, h], [l + rim, y1 - rim, h]], true);
  }
  for (const [y, color] of LEDGES) { plaster(b, color, 0.8); ledge(b, [[0, 0], [w + 0.3, 0]], [[0, y - 0.27, 0.5], [0.26, y - 0.25, 0.8], [0.26, y, 1.05], [0, y, 1]], true); }
  plaster(b, 0xa9b494, 0.8);
  ledge(b, [[0, 0], [w + 0.1, 0]], [[0, 18.2, 0.5], [0.26, 18.22, 0.8], [0.26, 18.44, 1.05], [-0.1, 18.44, 1]], true);
  side(o);
  // The strip of roof over the way in, with the board on it.
  b.use(0x96513a, KIND.paint, { night: 0.24 }).box(-0.12, w + 0.02, 3.94, 4.21, 0.5, 0.6, 'xXYzZ');
  for (const [x, k] of [[-0.12, 1], [w + 0.02, -1]]) { const end = [[x, SHOP, 0], [x, 3.95, 0.5], [x, 4.2, 0.5], [x, 4.2, 0]]; b.face(k > 0 ? end : end.reverse()); }
  b.use(0x8a5040, KIND.concrete, { night: 0.2 }).face([[-0.12, 4.2, 0.5], [w + 0.02, 4.2, 0.5], [w + 0.02, 4.2, 0], [-0.12, 4.2, 0]]);
  b.use(INSIDE, KIND.plaster, { night: 0.24, tint: 0.4 });
  soft(b, [[-0.12, SHOP, 0], [w + 0.02, SHOP, 0], [w + 0.02, 3.95, 0.5], [-0.12, 3.95, 0.5]], [0.7, 0.7, 1, 1]);
  sign(o, 'albaik', 0.02, w - 0.05, 4.28, 5.47, { z: 0.2, thick: 0.25, frame: 0x2a2226 });
  // The eating place, and beside it a wall with a dark door.
  b.use(INSIDE, KIND.plaster, { night: 0.36, tint: 0.4 });
  niche(b, OPEN[0], OPEN[1], -0.9, SHOP - 0.02, -2.6, 0, 0.75, false);
  board(o, 'eatery', [[OPEN[0], 0.14, -2.58], [OPEN[1], 0.14, -2.58], [OPEN[1], SHOP - 0.05, -2.58], [OPEN[0], SHOP - 0.05, -2.58]]);
  plaster(b, CREAM, 0.7, 0.24);
  strip(b, 0, OPEN[0], -0.9, SHOP, 0, 0.85, 1);
  plate(b, opening(OPEN[1], w, -0.9, SHOP), plain ? [] : [opening(DOOR[0], DOOR[1], -0.6, DOOR[2])], { deep: 0.3 });
  b.use(DARK, KIND.louver, { night: 0.1 });
  strip(b, DOOR[0] - 0.01, DOOR[1] + 0.01, plain ? -0.9 : -0.62, DOOR[2] + 0.01, plain ? 0.014 : -0.3, 1, 0.7);
  b.use(0xfff0d0, 0, { glow: 0.7 });
  if (!plain) for (const x of [1.2, 2.8]) b.box(x - 0.5, x + 0.5, SHOP - 0.1, SHOP - 0.04, -1.2, -1.1, 'xXyzZ');
  for (const [x0, z0, x1, z1] of [[0, 0, OPEN[0], 0], [OPEN[0], 0, OPEN[0], -2.5], [OPEN[0], -2.5, OPEN[1], -2.5], [OPEN[1], -2.5, OPEN[1], 0], [OPEN[1], 0, w, 0]]) o.wall(x0, z0, x1, z1, -1, 4);
  // An upright sign that one reads from the west, and an air-con box on the first ledge.
  across(o, 'bistro', w + 0.15, 5.97, 8.45, 0.5, 1.75, { thick: 0.2, frame: 0xdfe0dc });
  aircon(o, 1.7, 7.69, { w: 0.86, z: 0.02, bare: true });
}

// The bare side over the houses 1 and 2, the roof of metal sheets, and the other side over house 4. A big painting covers the first one: only its colours are here, as soft fields without any figure.
function side(o) {
  const { b, plain, wide: w } = o, back = [[17, STEP], [LONG, STEP]];
  beside(o, [0, -LONG], [0, 0], (s) => {
    const x = (d) => LONG - d;
    plaster(s.b, 0xd4c05c, 0.55, 0.12);
    plate(s.b, [[0, 5], [LONG, 5], ...[...TOP, ...back].map(([d, y]) => [x(d), y - 0.04])]);
    // Each has its colour and two lines, its lower and its upper edge from the street to the back: metres behind the front and high. They lie side by side like waves.
    const waves = [
      [0xa3c4cf, [[0.04, 12.6], [2.5, 12.9], [5, 14.6], [7.5, 17], [9.4, 20]], [[0.04, 17.7], [1.8, 19.8], [3.7, 21.4], [6.6, 21.6], [8.6, 21.4]]], [0x7ba6bd, [[0.04, 11.2], [2.6, 11.4], [5.4, 13], [8.4, 15.6], [10.6, 18.6], [11.6, 21]], [[0.04, 12.56], [2.5, 12.86], [5, 14.56], [7.5, 16.96], [9.45, 19.96], [10, 21.3]]],
      [0x51788f, [[5.6, 11.4], [8.6, 13], [11.6, 15.6], [13.6, 18.2], [14.4, 20]], [[5.45, 12.9], [8.45, 15.5], [10.7, 18.5], [11.7, 20.9], [12.4, 20.9]]], [0xb5644f, [[8.6, 9.6], [11.4, 11.2], [14, 13.8], [16, 16.8]], [[8.7, 12.9], [11.7, 15.5], [13.75, 18.1], [14.8, 19.9]]],
    ];
    for (const [color, low, high] of waves.slice(0, plain ? 3 : 4)) { plaster(s.b, color, 0.45, 0.12); const line = (list) => (plain ? list : soften(list)).map(([d, y]) => [x(d), y]); plate(s.b, [...line(low).reverse(), ...line(high)], [], { z: 0.012 }); }
  });
  beside(o, [w, 0], [w, -LONG], (s) => { plaster(s.b, 0xb9b39f, 0.9, 0.1); plate(s.b, [[0, 15.9], [17, 15.9], ...[...TOP].reverse().map(([d, y]) => [d, y - 0.04])]); });
  beside(o, [w, -17], [0, -17], (s) => { plaster(s.b, 0xb9b39f, 0.9, 0.1); strip(s.b, 0, w, STEP - 0.1, 19.88, 0); });
  plaster(b, 0xcfb552, 0.6, 0.1);
  b.face([[0.25, 5, -LONG], [0, 5, -LONG], [0, STEP - 0.04, -LONG], [0.25, STEP - 0.04, -LONG]]);
  for (let i = 1; i < TOP.length; i++) { const [[p, y0], [q, y1]] = [TOP[i - 1], TOP[i]]; if (y1 > y0) tin(b, -0.08, w + 0.08, -p, y0 + (i === 1 ? 0.3 : 0), -q, y1, 0xbfc2c0); else tin(b, -0.08, w + 0.08, -q, y1, -p, y0, 0xbfc2c0); }
  // Their edge over the side wall.
  b.use(0xd5d6d2, KIND.paint, { night: 0.1 });
  for (let i = 1; i < TOP.length; i++) b.beam([-0.03, TOP[i - 1][1] - 0.06, -TOP[i - 1][0]], [-0.03, TOP[i][1] - 0.06, -TOP[i][0]], 0.1, 0.16);
}

// More places along a line, so that it bends softly.
const soften = (line, n = 4) => line.slice(1).flatMap((q, i) => { const p = line[i], a = line[i - 1] ?? p, d = line[i + 2] ?? q; return Array.from({ length: n }, (_, k) => { const t = k / n; return [0, 1].map((j) => 0.5 * (2 * p[j] + (q[j] - a[j]) * t + (2 * a[j] - 5 * p[j] + 4 * q[j] - d[j]) * t * t + (3 * p[j] - a[j] - 3 * q[j] + d[j]) * t * t * t)); }); }).concat([line.at(-1)]);

function creamNear(o) {
  const { b, wide: w } = o, chance = dice(3);
  aircon(o, 1.7, 7.69, { w: 0.86, z: 0.02, bare: true, near: true });
  b.use(0x232323, KIND.paint, { night: 0.14 });
  pipe(b, [[2.56, 8.1, 0.2], [2.82, 7.95, 0.2], [2.86, 7.4, 0.3], [2.6, 7.32, 0.05]], 0.022, 5);
  // The cream pipe beside the windows, a pole for flags, some casements that stand open.
  plaster(b, CREAM, 0.4);
  b.tube([w - 0.2, 4.3, 0.07], [w - 0.2, 7.4, 0.07], 0.045, 0.045, 7, false).tube([w - 0.2, 7.67, 0.07], [w - 0.2, 10.84, 0.07], 0.045, 0.045, 7, false);
  for (const [k, row] of [[2, 1], [4, 1], [5, 0]]) {
    const wide = (RIGHT - LEFT) / 8, l = LEFT + wide * k + 0.04, r = l + wide - 0.08, y = 11.72 + row * 1.12, h = 1.05, out = 0.46;
    b.use(FRAME, KIND.paint, { night: 0.15 }).beam([l, y + h, -0.13], [l, y + 0.12, out], 0.04).beam([r, y + h, -0.13], [r, y + 0.12, out], 0.04).beam([l, y + 0.12, out], [r, y + 0.12, out], 0.04);
    b.use(0x8fa3a0, KIND.glass, { night: 0.12 }).face([[l, y + 0.12, out], [r, y + 0.12, out], [r, y + h, -0.13], [l, y + h, -0.13]]).face([[r, y + 0.12, out], [l, y + 0.12, out], [l, y + h, -0.13], [r, y + h, -0.13]]);
  }
  // Two posts of steel carry the upright sign. Below it hangs a bundle of cables over the wall with the door, and pale pipes go down beside it.
  b.use(0x232224, 0, { night: 0.14 });
  for (let i = 0; i < 7; i++) wire(b, [4.85 + i * 0.13, 3.62, 0.05 + (i % 3) * 0.03], [5.5 + chance(0, 0.25), 3.3 + chance(0, 0.2), 0.06 + (i % 2) * 0.04], chance(0.25, 0.8), 0.012, 8);
  for (let i = 0; i < 5; i++) wire(b, [5.45 + i * 0.09, 3.4, 0.08], [5.5 + i * 0.1, chance(1.5, 2.6), 0.07], -chance(0.02, 0.2), 0.011, 5);
  for (let i = 0; i < 4; i++) wire(b, [w - chance(0, 0.4), 3.6, 0.09], [w + chance(1.4, 3.4), 3.55 + chance(0, 0.25), 0.1], chance(0.12, 0.4), 0.009, 7);
  b.use(0xc9c4b4, KIND.paint, { night: 0.2 });
  for (const x of [5.72, 5.84]) pipe(b, [[x, 3.1, 0.06], [x, 0.05, 0.06]], 0.03, 6);
  b.box(4.86, 5.16, 1.45, 1.95, 0.004, 0.03, 'xXyYZ');
  // Bulbs over the way in.
  for (const x of [1.35, 2.5, 3.5]) { b.use(0x2b2a29, 0, { night: 0.2 }).beam([x, 3.86, 0.3], [x, 3.6, 0.3], 0.016); b.use(0xfff2d2, 0, { glow: 0.9 }).tube([x, 3.5, 0.3], [x, 3.6, 0.3], 0.045, 0.02, 7, true); }
}

// ---------- house 4 ----------

// The fins are thin and deep: where the first one stands, from one to the next, how wide, how many; so far they stand out before the house, and so far back lies the dark wall between them.
const FIN = [0.4, 0.907, 0.15, 7], PROUD = 0.3, DEEP = -0.3, JOINTS = [6.12, 9.28, 12.48, 15.55], CREST = 16.8;
const BACK = -0.35, WALL = [2.5, 4.2], BAND = [0.75, 5.55, 4.25, 5.45], PIER = 5.75;

function fins(o) {
  const { b, plain, wide: w } = o, [x0, step, wide, n] = FIN;
  b.use(0x352c27, 0, { night: 0.07 });
  strip(b, 0, w, JOINTS[0] + 0.45, JOINTS[3], DEEP, 0.7, 0.9);
  for (let i = 0; i < n; i++) for (let k = 1; k < (plain ? 2 : 4); k++) {
    const [y0, y1] = plain ? [JOINTS[0], JOINTS[3]] : [JOINTS[k - 1] + (k > 1 ? 0.03 : 0), JOINTS[k] - (k < 3 ? 0.03 : 0)], x = x0 + step * i, side = [[x, y0, DEEP], [x, y0, PROUD], [x, y1, PROUD], [x, y1, DEEP]];
    // Their sides are brown and get dark towards the wall. The narrow front is worn and pale.
    b.use([BROWN, 0x94785f, 0x9e8268][(i * 2 + k) % 3], KIND.concrete, { night: 0.16 });
    soft(b, side, [0.35, 1, 1, 0.35]);
    soft(b, side.map(([, y, z]) => [x + wide, y, z]).reverse(), [0.35, 1, 1, 0.35]);
    b.box(x, x + wide, y0, y1, DEEP, PROUD, plain ? 'y' : 'yY');
    b.use(0xc9baab, KIND.concrete, { night: 0.24 });
    strip(b, x, x + wide, y0, y1, PROUD);
  }
  // On every floor a thin pale ledge in the wall between them.
  if (!plain) { b.use(0xa39c94, 0, { night: 0.1 }); for (const y of JOINTS.slice(0, 3)) b.box(0, w, y + 1.12, y + 1.19, DEEP, DEEP + 0.1, 'yYZ'); }
  // The wall over the fins with the flat roof behind it.
  plaster(b, PALE, 0.8, 0.16);
  b.box(0, w, JOINTS[3], CREST, DEEP - 0.02, 0.05, 'xXyYzZ');
  b.use(0x8f8b84, KIND.concrete, { night: 0.08 }).face([[0, 16.2, -0.4], [w, 16.2, -0.4], [w, 16.2, -3.1], [0, 16.2, -3.1]]);
  // Below the fins the concrete slopes in to a band of glass, and between them it goes up into the dark. Under the glass the wall with the name.
  b.use(0x8f7356, KIND.concrete, { night: 0.2 });
  soft(b, [[0, BAND[3], BACK], [w, BAND[3], BACK], [w, JOINTS[0], -0.13], [0, JOINTS[0], -0.13]], [0.75, 0.75, 1, 1]);
  soft(b, [[0, JOINTS[0], -0.13], [w, JOINTS[0], -0.13], [w, JOINTS[0] + 0.45, DEEP], [0, JOINTS[0] + 0.45, DEEP]], [1, 1, 0.3, 0.3]);
  plaster(b, GREY, 0.6);
  strip(b, 0, BAND[0], WALL[1], BAND[3], BACK, 1, 0.75);
  strip(b, BAND[1], w, WALL[1], BAND[3], BACK, 1, 0.75);
  pane(o, { x0: BAND[0], x1: BAND[1], y0: BAND[2] - 0.04, y1: BAND[3], z: BACK + 0.04, side: 0.05, frame: 0x74777a, glass: 0x20242a, bars: [[0.25, 0.5, 0.75], []], bar: 0.05, room: 0.25 });
  plaster(b, RED, 0.6);
  strip(b, 0, PIER, WALL[0], WALL[1], 0, 0.95, 1);
  soft(b, [[0, WALL[1], 0], [PIER, WALL[1], 0], [PIER, WALL[1], BACK], [0, WALL[1], BACK]], [1, 1, 0.7, 0.7]);
  board(o, 'teo', [[0.15, 2.66, 0.02], [5.65, 2.66, 0.02], [5.65, 4, 0.02], [0.15, 4, 0.02]]);
  // The dark way in, and the grey pillar where the next house begins.
  b.use(DARK, KIND.plaster, { night: 0.2, tint: 0.3 });
  niche(b, 0, PIER, -0.9, WALL[0], -2.6, -0.02, 0.8, false);
  board(o, 'entry', [[0, 0.13, -2.58], [PIER, 0.13, -2.58], [PIER, WALL[0] - 0.02, -2.58], [0, WALL[0] - 0.02, -2.58]]);
  soft(b, [[0, WALL[0], -0.02], [PIER, WALL[0], -0.02], [PIER, WALL[0], 0], [0, WALL[0], 0]], [0.8, 0.8, 0.8, 0.8]);
  b.use(RED, KIND.plaster, { night: 0.2, tint: 0.5 });
  strip(b, 0, 0.16, -0.9, WALL[0], 0.004, 0.85, 1);
  b.use(GREY, KIND.concrete, { night: 0.2 }).box(PIER, w, 3.2, JOINTS[0], BACK, 0.06, 'xyYZ');
  b.use(0xb23c33, KIND.paint, { night: 0.28 }).box(PIER, w, -0.9, 3.2, -0.55, 0.06, 'xXzZ');
  for (const [p, q, r, s] of [[0, 0, 0.16, 0], [0, 0, 0, -2.5], [0, -2.5, PIER, -2.5], [PIER, -2.5, PIER, 0.06], [PIER, 0.06, w, 0.06]]) o.wall(p, q, r, s, -1, 4);
}

function finsNear(o) {
  const { b } = o, chance = dice(5);
  // A pale post in the way in, and cables below the band of glass.
  b.use(0xb9b7ae, KIND.paint, { night: 0.2 }).tube([1.05, -0.05, -0.5], [1.05, 1.6, -0.5], 0.04, 0.04, 7, true);
  b.use(0x29282a, 0, { night: 0.14 });
  for (let i = 0; i < 5; i++) wire(b, [chance(0, 0.6), 4.2 + chance(0, 0.1), 0.05], [5.5 + chance(0, 0.4), 4.15 + chance(0, 0.15), 0.06], chance(0.1, 0.5), 0.009, 9);
  for (let i = 0; i < 6; i++) wire(b, [5.6 + chance(0, 0.4), chance(3.4, 4.1), 0.1], [5.7 + chance(0, 0.5), chance(2, 3.1), 0.1], chance(0.02, 0.2), 0.01, 5);
}

// ---------- the boards ----------

const fill = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
const text = (g, words, x, y, size, color, { font = 'Arial, sans-serif', align = 'center', weight = 700, wide } = {}) => { g.fillStyle = color; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(words, x, y, wide); };
// A plate with something on it, seen from above.
function dish(g, x, y, r, seed) {
  const chance = dice(seed);
  g.fillStyle = 'rgba(228,224,214,0.85)'; g.beginPath(); g.ellipse(x, y, r, r * 0.62, 0, 0, 7); g.fill();
  for (let i = 0; i < 9; i++) { g.fillStyle = ['#b5803a', '#8a5a2c', '#a5452b', '#6f8a3c', '#caa35a'][Math.floor(chance(0, 5))]; g.beginPath(); g.ellipse(x + chance(-0.5, 0.5) * r, y + chance(-0.3, 0.3) * r, r * chance(0.14, 0.3), r * chance(0.1, 0.2), chance(0, 3), 0, 7); g.fill(); }
}
// Panes with pictures of drinks and dishes behind them, all in a greenish shade.
const panes = (seed, rows) => (g, w, h) => {
  const chance = dice(seed);
  fill(g, '#2c3733', 0, 0, w, h);
  for (let r = 0; r < rows; r++) for (let c = 0; c < 4; c++) {
    if (chance() < 0.14) continue;
    const l = (c * w) / 4 + 5, y = (r * h) / rows + 5, wide = w / 4 - 10, high = h / rows - 9;
    fill(g, ['#4d6a60', '#5d7a6c', '#45625a', '#667f62', '#56716e', '#72806c'][Math.floor(chance(0, 6))], l, y, wide, high);
    g.globalAlpha = 0.5;
    for (let i = 0; i < 9; i++) { g.fillStyle = ['#38524a', '#8fa389', '#7d6a48', '#a3aa8e', '#4b6a58'][Math.floor(chance(0, 5))]; g.beginPath(); g.ellipse(l + chance(0.2, 0.8) * wide, y + chance(0.25, 0.85) * high, wide * chance(0.05, 0.2), high * chance(0.05, 0.16), chance(0, 3), 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  const shine = g.createLinearGradient(0, 0, w, h);
  [[0, 'rgba(20,28,28,0.45)'], [0.4, 'rgba(190,210,210,0.12)'], [0.6, 'rgba(20,28,28,0.3)'], [1, 'rgba(20,28,28,0.5)']].forEach(([t, c]) => shine.addColorStop(t, c));
  g.fillStyle = shine; g.fillRect(0, 0, w, h);
};
export const boards = {
  albaik: {
    w: 800, h: 158,
    paint(g, w, h) {
      fill(g, '#2b2327', 0, 0, w, h);
      text(g, 'RESTORAN', 22, 34, 38, '#eeeae2', { align: 'left', wide: 214 });
      for (const [words, x, wide] of [['AL Baik', 74, 236], ['Nasi Kandar', 432, 336]]) {
        g.font = 'italic 700 66px Georgia, serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#7c2413';
        g.strokeText(words, x, 98, wide); g.fillStyle = '#f0852a'; g.fillText(words, x, 98, wide);
      }
      for (const [r, c] of [[45, '#b5421c'], [40, '#ecd9a0'], [36, '#a83b1a'], [32, '#e8c22e']]) { g.fillStyle = c; g.beginPath(); g.arc(372, 82, r, 0, 7); g.fill(); }
      g.fillStyle = '#c98f22'; for (const [x, y, a, c] of [[372, 74, 15, 8], [372, 92, 20, 6]]) { g.beginPath(); g.ellipse(x, y, a, c, 0, 0, 7); g.fill(); }
      for (const x of [262, 470]) { g.fillStyle = '#c9a15a'; g.beginPath(); g.arc(x, 32, 15, 0, 7); g.fill(); g.fillStyle = '#6b4423'; g.beginPath(); g.arc(x, 32, 9, 0, 7); g.fill(); }
      fill(g, '#d9d4ca', 600, 146, 180, 3);
    },
  },
  bistro: {
    w: 128, h: 254,
    paint(g, w, h) {
      fill(g, '#e2e4de', 0, 0, w, h);
      fill(g, '#54a77c', 3, 3, w - 6, 34);
      fill(g, '#d8d32c', 3, 37, w - 6, 134);
      g.fillStyle = '#33312c'; g.beginPath(); g.ellipse(w / 2, 72, 52, 25, 0, 0, 7); g.fill();
      text(g, 'AL-BAIK', w / 2, 74, 22, '#d8d32c', { wide: 84 });
      text(g, 'AL BAIK', w / 2, 120, 27, '#2f2d29', { wide: 104 });
      text(g, 'DI BISTRO', w / 2, 149, 27, '#2f2d29', { wide: 110 });
      for (let i = 0; i < 4; i++) dish(g, 34 + (i % 2) * 60, 192 + Math.floor(i / 2) * 38, 25, i + 2);
    },
  },
  panesLow: { w: 256, h: 192, paint: panes(11, 2) },
  panesHigh: { w: 256, h: 204, paint: panes(17, 2) },
  // The back of the eating place: a board with pictures of dishes, a counter with pots, the kitchen in the dark.
  eatery: {
    w: 320, h: 396,
    paint(g, w, h) {
      const sky = g.createLinearGradient(0, 0, 0, h);
      [[0, '#5c2c28'], [0.3, '#43211f'], [1, '#2a2324']].forEach(([t, c]) => sky.addColorStop(t, c));
      g.fillStyle = sky; g.fillRect(0, 0, w, h);
      fill(g, '#2b211f', 14, 96, w - 28, 58);
      for (let i = 0; i < 5; i++) { fill(g, '#5e3a2a', 20 + i * 57, 101, 52, 48); dish(g, 46 + i * 57, 122, 22, i + 7); fill(g, 'rgba(232,222,200,0.7)', 28 + i * 57, 141, 36, 3); }
      fill(g, '#242c3a', 40, 172, 220, 128);
      const lamp = g.createRadialGradient(150, 176, 4, 150, 190, 120);
      lamp.addColorStop(0, 'rgba(255,240,208,0.6)'); lamp.addColorStop(1, 'rgba(255,240,208,0)');
      g.fillStyle = lamp; g.fillRect(20, 160, 270, 150);
      for (let i = 0; i < 6; i++) fill(g, ['#8d8f8e', '#777a7c', '#a19d94'][i % 3], 50 + i * 35, 196 + (i % 3) * 10, 26, 22);
      fill(g, '#9a9c9b', 0, 290, w, 10); fill(g, '#6c6e70', 0, 300, w, 96);
      for (let i = 0; i < 7; i++) { g.fillStyle = ['#a9a296', '#8b5a34', '#94502f', '#7f8a5a'][i % 4]; g.beginPath(); g.ellipse(30 + i * 44, 288, 19, 8, 0, 0, 7); g.fill(); }
      for (let i = 1; i < 6; i++) fill(g, 'rgba(30,32,34,0.45)', i * 54, 302, 2, 92);
    },
  },
  // Grey letters on the wall, without a board behind them.
  teo: {
    w: 512, h: 124,
    paint(g, w, h) {
      g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(190,187,181,0.2)'; g.fillRect(0, 0, w, h);
      for (const [words, x, y, wide] of [['TEO HANG SAM REALTY', 8, 32, 496], ['SDN BERHAD', 132, 94, 256]]) { g.save(); g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '800 58px "Arial Narrow", Arial, sans-serif'; g.fillStyle = '#7d6a68'; g.fillText(words, x + 3, y + 3, wide); g.fillStyle = '#c2bfb9'; g.fillText(words, x, y, wide); g.restore(); }
    },
  },
  // The way in: a shutter that is closed, a red door, much in the dark.
  entry: {
    w: 384, h: 170,
    paint(g, w, h) {
      fill(g, '#1b1a1d', 0, 0, w, h);
      for (let i = 0; i < 26; i++) fill(g, i % 2 ? '#3a393b' : '#302f32', 22, 30 + i * 5.4, 150, 4);
      fill(g, '#7e2723', 232, 36, 78, 134); fill(g, '#6a1f1d', 269, 36, 3, 134); fill(g, '#c9c2b4', 252, 74, 14, 18);
      fill(g, '#48464a', 330, 44, 40, 126);
      const lamp = g.createRadialGradient(210, 8, 2, 210, 14, 110);
      lamp.addColorStop(0, 'rgba(255,238,204,0.45)'); lamp.addColorStop(1, 'rgba(255,238,204,0)');
      g.fillStyle = lamp; g.fillRect(80, 0, 270, 130);
    },
  },
};
