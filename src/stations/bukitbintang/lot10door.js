// The front of Lot 10 across from Pintu D, as two films of December 2026 and a photo of 30 October 2021 show it. It is not flat: between a wall with a
// painting and a tall pier it bends inwards to a bay, 16.4 m wide and 5.7 m deep, and the door of the mall is at the end of it. Two round columns stand
// free before the door, the shops on both sides are curved, and a canopy of glass in green steel hangs over the passage. The floor goes in without a step.
// Measured on 28 December 2026, good to about half a metre, see chapter 5.5 of docs/handover/bukitbintang.md. `through` in shared/stations.js cuts the
// bay out of the house of the map.
// Nothing here needs three.js. All places are in the frame of Pintu D, as in pintud.js: x towards the monorail, z towards the road, so Lot 10 is at
// z < 0. y = 0 is the floor of the passage before the door.

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat, mix } from '../../world/fronts.js';
import { board, standing } from '../parts.js';
import { LAMP, bar, rod } from './helpers.js';
export { PICTURES } from './lot10pictures.js';

export const AT = { x: 3.57, z: 1219.42, a: 2.49 }; // exit D in shared/stations.js; a test compares them
const FLOOR = 50.45; // y = 0, in the world
const WALL = -9.7, SKIN = WALL + 0.12; // the straight wall of the map, and what is built before it
const END = -26.11, SIDE = 4.1, NEXT = 7.1; // the end towards Pavilion, the end of the pier, and where the corner at the crossing begins (START in lot10.js)

// The bay: from where to where, where the door stands, how far people can walk in, and the ceiling. `through` cuts out a little more.
export const BAY = { x0: -13.05, x1: 3.35, door: -15.4, end: -23.9, high: 9.3 };
export const DOOR = [-7.42, -2.58];
const FRAME = [-7.77, -2.22], BACK = BAY.door - 1, REAR = -15.76, SLOPE = -18.4, LOW = 3.45; // the frame of the door, its back, the wall behind it, and the lower ceiling
export const PILLARS = [[-8.83, -11.25], [-1.1, -11.15]], ROUND = 0.56;
const TOP = 17.9; // the green of the upper floors begins here
// Round things: middle, radius, and from which angle to which. They run from left to right for those who look at them.
const POTATO = { mid: [-14.75, -16.1], r: 6.75, from: 1.316, to: 0.05 }, TEA = { mid: [2.64, -15.57], r: 4.6, from: 3.183, to: Math.PI / 2 }; // the two shops
const EDGE = { ...TEA, r: 5, from: 2.904 }; // the panels over the tea shop stand out 0.4 m
const KIOSK = { mid: [0.75, -11], r: 1.13, from: Math.PI, to: 0 }, TOWER = { mid: [5.4, -11], r: 1.4, from: 3.3, to: -0.16 };
const bow = ({ mid: [x, z], r, from, to }, n, out = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(from, to, i / n); return [x + Math.cos(a) * (r + out), z + Math.sin(a) * (r + out)]; });

// Upright pieces along a line, seen from the side where it runs from left to right. color: one, or one for each piece. Panels have their joints at the
// ends of a piece and nowhere in it.
function upright({ b }, points, low, top, color, kind, light) {
  for (let i = 1; i < points.length; i++) {
    const [[a, c], [d, e]] = [points[i - 1], points[i]];
    b.use(Array.isArray(color) ? color[(i - 1) % color.length] : color, kind, light).face([[a, low, c], [d, low, e], [d, top, e], [a, top, c]], null, kind === KIND.panel ? [[0, 0.02], [1.2, 0.02], [1.2, 0.88], [0, 0.88]] : null);
  }
}

// A picture along such a line, or a part of one: [left, right, upper, lower], 0 to 1. feet: the line of its lower edge, if it leans out.
function picture(o, name, points, low, top, [left, right, upper, lower] = [0, 1, 0, 1], feet = points) {
  const [u0, v0, u1, v1, on] = o.part(name), n = points.length - 1, u = (i) => mix(u0, u1, mix(left, right, i / n));
  for (let i = 1; i <= n; i++) {
    const corners = [[feet[i - 1], low], [feet[i], low], [points[i], top], [points[i - 1], top]];
    o.signs.add(corners.map(([[x, z], y]) => o.move(x, y, z)), [u(i - 1), mix(v0, v1, upper), u(i), mix(v0, v1, lower), on]);
  }
}

// What holds people back, and the camera behind them.
const stop = (o, points, low = -1, top = 4) => { for (let i = 1; i < points.length; i++) o.wall(...points[i - 1], ...points[i], low, top); };
// A level strip between two lines.
const ledge = (b, a, c, y, to) => { for (let i = 1; i < a.length; i++) flat(b, [a[i - 1], a[i], c[i], c[i - 1]].map(([x, z]) => [x, y, z]), to); };

// ---------- seen from the street ----------

// Where the panels over the canopies begin: over the lower one, up along its slope, over the upper one.
const SLANT = [[-13.3, 5.3], [-9.35, 10.1]];
const above = (x) => mix(SLANT[0][1], SLANT[1][1], Math.min(1, Math.max(0, (x - SLANT[0][0]) / (SLANT[1][0] - SLANT[0][0]))));

function front(o) {
  const { b, plain } = o, wide = SIDE - END, light = { night: 0.55, lit: 0.05 };
  // Metal panels, 1.2 m wide and 2.7 m high, from grey-beige at the end towards Pavilion to olive green at the pier.
  const n = plain ? 5 : 25, blend = (s) => [16, 8, 0].reduce((c, k) => c | (Math.round(mix((0xa59b88 >> k) & 255, (0x6f7a4b >> k) & 255, s)) << k), 0);
  const edges = Array.from({ length: n + 1 }, (_, i) => END + (wide * i) / n).flatMap((x, i, all) => [x, ...SLANT.map(([s]) => s).filter((s) => s > x && s < all[i + 1])]);
  for (let i = 1; i < edges.length; i++) {
    const [p, q] = [edges[i - 1], edges[i]], uv = (x, y) => [((x - END) / wide) * 30, ((y - TOP) * 0.9) / 2.72], c = [[p, above(p)], [q, above(q)], [q, TOP], [p, TOP]];
    b.use(blend(((p + q) / 2 - END) / wide), KIND.panel, { night: 0.45, lit: 0.02 }).face(c.map(([x, y]) => [x, y, SKIN]), null, c.map((v) => uv(...v)));
  }
  b.face([[SIDE, 10.1, SKIN], [SIDE, 10.1, WALL - 0.6], [SIDE, TOP, WALL - 0.6], [SIDE, TOP, SKIN]]);
  // The wall under the lower canopy, with the painting and the gate of the food court, and the end of all that towards Pavilion.
  b.use(0x6d655f, KIND.panel, light).face([[END, -0.5, SKIN], [-13.85, -0.5, SKIN], [-13.85, 5.3, SKIN], [END, 5.3, SKIN]], null, [[0, 0.3], [6.6, 0.3], [6.6, 3.78], [0, 3.78]]);
  flat(b, [[END, -0.5, WALL], [END, -0.5, SKIN], [END, TOP, SKIN], [END, TOP, WALL]], [-1, 0, 0]);
  const on = SKIN + 0.04;
  picture(o, 'lot10Painting', [[-23.1, on], [-14.05, on]], -0.1, 4.2);
  picture(o, 'lot10Hutong', [[-26, on], [-24, on]], -0.3, 3.9);
  // The black board of the Japanese shop, and the big screen that reaches over the lane.
  b.use(0x141417, KIND.paint, { night: 0.3 }).box(-22.3, -16.5, 5.65, 17.7, SKIN, SKIN + 0.5, 'xXyYZ').box(-28, -22.7, 5, 16.6, WALL, WALL + 0.9, plain ? 'xXyZ' : 'xXyYzZ');
  picture(o, 'lot10Donki', [[-22.25, SKIN + 0.52], [-16.55, SKIN + 0.52]], 5.7, 17.65);
  picture(o, 'lot10Big', [[-27.85, WALL + 0.92], [-22.85, WALL + 0.92]], 5.15, 16.45);
  // Uprights at both ends of the bay: a low one of pink steel, and the pier, grey below, over that olive at its side and pink in front.
  b.use(0x86696a, KIND.panel, light).box(-13.85, BAY.x0, -0.5, 5.3, SKIN - 0.45, SKIN + 0.06, 'xXZ');
  const face = SKIN + 0.05, foot = [[SIDE, face], [SIDE, WALL - 0.6]];
  for (const [low, top, side, color] of [[-0.5, 3.55, 0x8f8c87, 0x9a9792], [3.55, 10.1, 0x4d4b35, 0xa58380]]) {
    const v = (y) => ((y - 5.65) * 0.9) / 1.65, uv = [[0.1, v(low)], [1.1, v(low)], [1.1, v(top)], [0.1, v(top)]];
    for (const [ink, [[a, c], [d, e]]] of [[side, [[BAY.x1, -10.98], [BAY.x1, face]]], [color, [[BAY.x1, face], [SIDE, face]]], [color, foot]]) b.use(ink, KIND.panel, light).face([[a, low, c], [d, low, e], [d, top, e], [a, top, c]], null, uv);
  }
  stop(o, [[BAY.x1, -11], [BAY.x1, face], ...foot]);
  // The green edge over the bay, and the dark beam along the slope, with the back of the panels over it.
  const [[s0, y0], [s1, y1]] = SLANT, cut = mix(s0, s1, (BAY.high - y0) / (y1 - y0));
  b.use(0x47704a, KIND.panel, light).face([[cut, BAY.high, SKIN], [SIDE, BAY.high, SKIN], [SIDE, y1, SKIN], [s1, y1, SKIN]]);
  b.use(0x4a4043, KIND.paint, { night: 0.5, lit: 0.03 });
  bar(b, [s0 - 0.1, y0 - 0.1, SKIN + 0.05], [s1, y1, SKIN + 0.05], 0.3, 0.34);
  b.face([[BAY.x0, BAY.high, SKIN - 0.02], [cut, BAY.high, SKIN - 0.02], [BAY.x0, above(BAY.x0), SKIN - 0.02]]);
}

// The round glass tower between the pier and the corner, under a beige edge of the upper floors.
function tower(o) {
  const { b, plain } = o, glass = bow(TOWER, plain ? 4 : 8), wall = [[SIDE, -10.03], [5.21, -10.13], [NEXT + 0.3, -10.72]], out = (by) => wall.map(([x, z]) => [x, z + by]);
  upright(o, out(0.12), -0.5, 17.25, 0x39443f, KIND.paint, { night: 0.35 });
  upright(o, out(0.5), 17.25, TOP, 0x958c7a, KIND.paint, { night: 0.4 });
  ledge(b, wall, out(0.5), 17.25, DOWN);
  picture(o, 'lot10Tower', glass, -0.5, 17.25);
  stop(o, glass);
}

// Glass in green steel over the passage: high before the bay, down along its slope, and low along the wall. The high part hangs on thin rods.
function canopy({ b, plain }) {
  const GREEN = 0x4b7955, wall = SKIN + 0.12;
  // Its cross sections, from the monorail end to the Pavilion end: [x, height at the wall, height at the outer edge, z of that edge].
  const ends = [[5.5, 10.1, 10.7, -4.2], [-9.55, 10.1, 10.7, -4.2], [-13.6, 5.3, 5.7, -6.5], [-22.6, 5.3, 5.7, -6.5]];
  const at = ([x, y, rim, z], s, down = 0) => [x, mix(y, rim, s) - down, mix(wall, z, s)], between = (i, s) => ends[i].map((v, k) => mix(v, ends[i + 1][k], s));
  for (const [to, light] of [[UP, { night: 0.4 }], [DOWN, { night: 0.6, lit: 0.12 }]]) {
    b.use(0xa8c4b4, KIND.glass, light);
    for (let i = 1; i < ends.length; i++) flat(b, [at(ends[i - 1], 0), at(ends[i], 0), at(ends[i], 1), at(ends[i - 1], 1)], to);
  }
  (plain ? [3, 1, 2] : [11, 3, 7]).forEach((n, i) => {
    b.use(GREEN, KIND.paint, { night: 0.6, lit: 0.05 });
    for (let k = 0; k < n; k++) bar(b, at(between(i, k / n), 0, 0.13), at(between(i, k / n), 1, 0.13), 0.12, 0.24, 'u');
    for (const [s, low] of plain ? [[1, 0.1]] : [[0, 0.1], [0.5, 0.16], [1, 0.1]]) bar(b, at(ends[i], s, low), at(ends[i + 1], s, low), 0.16, 0.3, s === 0.5 ? 'u' : '');
    // A bar of light in every field.
    b.use(LAMP, 0, { glow: 0.95 });
    if (i !== 1) for (let k = 0; k < n; k++) {
      const e = between(i, (k + 0.5) / n), [[x, y, z], [, h, w]] = [at(e, 0.1, 0.14), at(e, 0.9, 0.14)];
      flat(b, [[x - 0.045, y, z], [x + 0.045, y, z], [x + 0.045, h, w], [x - 0.045, h, w]], DOWN);
    }
  });
  if (plain) return;
  b.use(GREEN, KIND.paint, { night: 0.6, lit: 0.05 });
  bar(b, at(ends[3], 0, 0.13), at(ends[3], 1, 0.13), 0.12, 0.24);
  b.use(0x9fa8a4, KIND.steel, { night: 0.5 });
  for (const [from, x] of [[-8.65, -8.65], [-0.3, -2.7], [-0.3, 2.1]]) rod(b, [from, 14.1, SKIN], [x, 10.72, -4.4], 0.07);
}

// ---------- the bay ----------

const RED = 0x5f3a35, BROWN = 0x3b2c26, DEEP = 0x3f5b37;
const LEFT = [DEEP, 0x6aa351, 0x74ad58, 0x5f984b, DEEP, RED, 0x4c312d, RED], RIGHT = [0x33271f, 0x74302d, BROWN, 0x35502f, 0x4c7040, 0x587d4b, 0x93a582, 0x8f7467];

function bay(o) {
  const { b, plain } = o, n = plain ? 4 : 8, left = bow(POTATO, n), right = bow(TEA, n), roof = BAY.high, light = { night: 0.6, lit: 0.12 };
  const half = (line, k) => line.slice((k * n) / 2, (k * n) / 2 + n / 2 + 1), every = (list) => (plain ? list.filter((_, i) => i % 2 === 0) : list);
  b.roofed = true;
  // The ceiling: a dark mirror with thin lines of light. It covers all that is cut out of the house, or the sun would shine in from above.
  b.use(0x2a1e19, KIND.glass, { night: 0.2, lit: 0.05 }).face([[-13.4, roof, -24], [3.7, roof, -24], [3.7, roof, SKIN], [-13.4, roof, SKIN]]);
  const back = (x) => Math.max(REAR, ...[POTATO, TEA].map(({ mid, r }) => { const d = r * r - (x - mid[0]) ** 2; return d > 0 ? mid[1] + Math.sqrt(d) : REAR; }));
  b.use(LAMP, 0, { glow: 0.95 });
  for (const x of plain ? [-7.4, -2.6] : [-10.6, -8.6, -6.6, -4.6, -2.6, -0.6, 1.4]) b.face([[x - 0.035, roof - 0.02, back(x) + 0.2], [x + 0.035, roof - 0.02, back(x) + 0.2], [x + 0.035, roof - 0.02, WALL - 0.1], [x - 0.035, roof - 0.02, WALL - 0.1]]);
  // Left the shop of brick, with its window further back. Metal panels go over both shops, and over them glass with a zigzag, red on the left and grey
  // on the right.
  const window = bow(POTATO, n, -0.42);
  picture(o, 'lot10Potato', window, -0.35, 3.2);
  picture(o, 'lot10Brick', left, 3.2, 4.4);
  upright(o, left, 4.4, 5.8, every(LEFT), KIND.panel, light);
  // Right the shop of glass, as far as the kiosk before it. Its panels stand out, and they begin at the frame of the door.
  picture(o, 'lot10Tea', bow({ ...TEA, to: mix(TEA.from, TEA.to, 0.6) }, plain ? 3 : 5), -0.35, 4.4);
  const rim = bow(EDGE, n), inner = bow({ ...TEA, from: EDGE.from }, n, -0.06), [x, z] = right.at(-1);
  upright(o, [[FRAME[1], BAY.door], ...rim, [BAY.x1, rim.at(-1)[1]]], 4.4, 5.8, [BROWN, ...every(RIGHT), BROWN], KIND.panel, light);
  for (const [k, line] of [left, right].entries()) for (const h of [0, 1]) picture(o, k ? 'lot10ZigGrey' : 'lot10Zig', half(line, h), 5.8, roof);
  picture(o, 'lot10ZigGrey', [[x, z], [BAY.x1, z]], 5.8, roof, [0, 0.2, 0, 1]);
  b.use(BROWN, KIND.paint, { night: 0.4, lit: 0.06 });
  ledge(b, window, left, 3.2, DOWN);
  ledge(b, [[-1.9, REAR], ...inner], [[FRAME[1], REAR], ...rim], 4.4, DOWN); // it begins behind the glass, or one looks up behind the panels
  // Beside it posters and the door of the lifts, under a green edge.
  picture(o, 'lot10Lifts', [[1.75, z + 0.06], [BAY.x1, z + 0.06]], -0.2, 3.55);
  b.use(0x3f4a30, KIND.panel, light).box(1.75, BAY.x1, 3.55, 4.4, z, z + 0.45, 'xyZ');
  // The wall behind the frame of the door, and over it the zigzag once more.
  for (const [p, q] of [[-8.05, -5], [-5, -1.94]]) picture(o, 'lot10Zig', [[p, REAR], [q, REAR]], 7.7, roof, [0, 0.75, 0, 0.46]);
  b.use(BROWN, KIND.paint, { night: 0.4, lit: 0.06 });
  for (const [p, q] of [[-8.5, FRAME[0]], [FRAME[1], -1.94]]) b.face([[p, -0.4, REAR], [q, -0.4, REAR], [q, 7.7, REAR], [p, 7.7, REAR]]);
  // The two columns, of pale metal with small holes.
  for (const mid of PILLARS) {
    b.use(0xd2d3d0, KIND.bumps, { night: 0.55, lit: 0.2 }).tube([mid[0], -0.4, mid[1]], [mid[0], roof, mid[1]], ROUND, ROUND, plain ? 6 : 12, false);
    stop(o, bow({ mid, r: ROUND, from: 0, to: Math.PI * 2 }, 8), -1, roof);
  }
  // The door stands free: a frame of pale panels, 1 m deep.
  const [x0, x1] = DOOR, [f0, f1] = FRAME, door = BAY.door, over = 7.78, under = 7.43;
  const plate = (points, to) => flat(b, points, to, points.map(([, y]) => [0.6, ((y - 0.62) * 0.9) / 1.28])); // level joints only
  b.use(0xdedcd8, KIND.panel, { night: 0.6, lit: 0.16 });
  for (const [a, c, k] of [[f0, x0, 1], [f1, x1, -1]]) {
    plate([[a, -0.4, door], [c, -0.4, door], [c, over, door], [a, over, door]], [0, 0, 1]);
    plate([[c, -0.4, door], [c, -0.4, BACK], [c, under, BACK], [c, under, door]], [k, 0, 0]);
    plate([[a, -0.4, door], [a, -0.4, REAR], [a, over, REAR], [a, over, door]], [-k, 0, 0]);
  }
  plate([[x0, under, door], [x1, under, door], [x1, over, door], [x0, over, door]], [0, 0, 1]);
  plate([[x0, under, door], [x1, under, door], [x1, under, BACK], [x0, under, BACK]], DOWN);
  // In it a screen, a green band, and a dark ceiling that comes down towards the inside, with four lines of light.
  b.use(0x0d0e11, KIND.paint, { night: 0.2 }).face([[x0, 5.84, BACK], [x1, 5.84, BACK], [x1, under, BACK], [x0, under, BACK]]);
  picture(o, 'malaysia', [[x0 + 0.1, BACK + 0.03], [x1 - 0.1, BACK + 0.03]], 5.9, 7.38);
  b.use(0x3c6a35, KIND.panel, light).face([[x0, 4.98, BACK], [x1, 4.98, BACK], [x1, 5.84, BACK], [x0, 5.84, BACK]]);
  b.use(0x33231c, KIND.paint, { night: 0.4, lit: 0.12 });
  const lean = [0, -1, 0.7], down = (a, c, by = 0) => flat(b, [[a, 4.98 - by, BACK + by], [c, 4.98 - by, BACK + by], [c, LOW - by, SLOPE + by], [a, LOW - by, SLOPE + by]], lean);
  down(x0, x1);
  for (const [px, k] of [[x0, 1], [x1, -1]]) flat(b, [[px, LOW, BACK], [px, LOW, SLOPE], [px, 4.98, BACK]], [k, 0, 0]);
  b.use(LAMP, 0, { glow: 0.95 });
  for (const px of plain ? [-6, -4] : [-6.55, -5.5, -4.5, -3.45]) {
    b.face([[px - 0.035, 4.98, BACK + 0.02], [px + 0.035, 4.98, BACK + 0.02], [px + 0.035, 5.84, BACK + 0.02], [px - 0.035, 5.84, BACK + 0.02]]);
    down(px - 0.035, px + 0.035, 0.015);
  }
  b.roofed = false;
  // People walk around all that, and in at the door. What stands out higher up is for the camera.
  stop(o, [[-13.4, WALL], ...window, [f0, REAR], [f0, door], [x0, door], [x0, BAY.end], [x1, BAY.end], [x1, door], [f1, door], [f1, REAR], ...right, [BAY.x1, z]], -1, roof);
  stop(o, left, 3.2, roof);
  stop(o, rim, 4.4, 5.8);
  stop(o, [PILLARS[1], TEA.mid]); // the gaps behind the right column are too narrow for a person
  stop(o, [PILLARS[1], KIOSK.mid]);
}

export function lot10Door(t) {
  standing(t, AT.x, FLOOR, AT.z, AT.a, (o) => {
    front(o);
    tower(o);
    canopy(o);
    bay(o);
  });
}

// ---------- only close by ----------

// The name over the door, in letters of light that look as if written by hand: strokes of [x, y] in metres from the lower left corner. shut: a ring.
const oval = (x, y, wide, tall, lean, n) => Object.assign(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, h = Math.sin(a) * tall; return [x + Math.cos(a) * wide + h * lean, y + h]; }), { shut: true });
const name = (n) => [
  [[0.56, 1.16], [0.4, 0.74], [0.2, 0.2], [0.42, 0.12], [0.82, 0.26]], oval(1.02, 0.42, 0.17, 0.25, 0.2, n),
  [[1.5, 0.98], [1.36, 0.5], [1.32, 0.22], [1.54, 0.2]], [[1.2, 0.7], [1.7, 0.78]], [[2.06, 1.16], [1.86, 0.24]], oval(2.4, 0.72, 0.19, 0.42, 0.25, n),
];
function stroke(b, line, wide, x0, y0, z) {
  const n = line.length, sides = line.map(([x, y], i) => {
    const a = line[line.shut ? (i + n - 1) % n : Math.max(0, i - 1)], c = line[line.shut ? (i + 1) % n : Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]), u = ((a[1] - c[1]) / l) * (wide / 2), v = ((c[0] - a[0]) / l) * (wide / 2);
    return [[x0 + x + u, y0 + y + v], [x0 + x - u, y0 + y - v]];
  });
  for (let i = line.shut ? 0 : 1; i < n; i++) for (const to of [1, -1]) flat(b, [...sides[(i + n - 1) % n], ...[...sides[i]].reverse()].map(([x, y]) => [x, y, z + to * 0.03]), [0, 0, to]);
}

// What lies behind the door: a short way between shops. It is as long as people can walk, and at its end the picture of the mall goes on.
function inside(o) {
  const { b, plain } = o, [x0, x1] = DOOR, { end } = BAY;
  picture(o, 'lot10Left', [[x0, BACK], [x0, end]], -0.4, LOW);
  picture(o, 'lot10Right', [[x1, end], [x1, BACK]], -0.4, LOW);
  picture(o, 'lot10Inside', [[x0, end], [x1, end]], -0.4, LOW);
  picture(o, 'lot10Banner', [[x0, SLOPE], [x1, SLOPE]], 2.45, LOW);
  stop(o, [[x0, SLOPE], [x1, SLOPE]], 2.33, BAY.high); // people walk under it, the camera too
  b.roofed = true;
  b.use(0x2f8a58, KIND.paint, { night: 0.6, lit: 0.3 }).box(x0, x1, 2.33, 2.45, SLOPE - 0.12, SLOPE, 'yZ');
  b.use(0xe6e0d4, KIND.paint, { night: 0.5, lit: 0.45 }).face([[x0, LOW, end], [x1, LOW, end], [x1, LOW, SLOPE], [x0, LOW, SLOPE]]);
  b.face([[x1, 2.45, SLOPE - 0.03], [x0, 2.45, SLOPE - 0.03], [x0, LOW, SLOPE - 0.03], [x1, LOW, SLOPE - 0.03]]);
  b.use(LAMP, 0, { glow: 0.95 });
  for (const x of plain ? [-5] : [-6.2, -3.8]) b.box(x - 0.06, x + 0.06, LOW - 0.03, LOW, end + 0.2, SLOPE - 0.4, 'y');
  b.use(0xff2b50, KIND.paint, { glow: 0.55 });
  for (const line of name(plain ? 6 : 10)) stroke(b, line, 0.21, -6.45, 3.38, BAY.door - 0.5);
  b.roofed = false;
}

// The round kiosk of the tea shop beside the right column: white ribs, a warm window, and a screen between edges of yellow wood.
function kiosk(o) {
  const { b, plain } = o, n = plain ? 3 : 8, bend = bow(KIOSK, n), body = [[bend[0][0], -12.2], ...bend], WOOD = 0xc7892f, light = { night: 0.6, lit: 0.18 };
  b.roofed = true;
  upright(o, body, -0.4, 1.05, 0xf0eee8, KIND.ribs, light);
  picture(o, 'lot10Kiosk', body, 1.05, 2.5);
  upright(o, body, 2.5, 4.32, WOOD, KIND.paint, light);
  picture(o, 'drink', plain ? bow(KIOSK, 3, 0.03) : bow({ ...KIOSK, from: Math.PI * 0.875, to: Math.PI * 0.125 }, 6, 0.03), 2.64, 4.02);
  b.roofed = false;
  stop(o, body);
}

// The awnings of the brick shop, with the edge that hangs down from them.
function awnings(o) {
  const { b, plain } = o, n = plain ? 4 : 8, foot = bow(POTATO, n, 0.55), upper = bow(POTATO, n, 0.02);
  for (const k of [0, 1]) {
    const [p, q] = [upper, foot].map((line) => line.slice((k * n) / 2, (k * n) / 2 + n / 2 + 1));
    picture(o, 'lot10Awning', p, 2.42, 3.2, [0, 1, 0, 0.72], q);
    picture(o, 'lot10Awning', q, 2.16, 2.42, [0, 1, 0.76, 1]);
  }
  // Seen from below.
  b.roofed = true;
  b.use(0x4c1d22, KIND.cloth, { night: 0.5, lit: 0.12 });
  for (let i = 1; i <= n; i++) flat(b, [[upper[i - 1], 3.18], [upper[i], 3.18], [foot[i], 2.4], [foot[i - 1], 2.4]].map(([[x, z], y]) => [x, y, z]), DOWN);
  b.roofed = false;
}

// What stands out from the wall: the light box with its bulbs, which shows the way down to the food court on both sides, and small things.
function signs(o) {
  const { b, plain } = o, x = -23.6, z0 = SKIN, z1 = -8, y0 = 2.2, y1 = 4.2;
  b.roofed = true; // by the canopy
  b.use(0xb8862f, KIND.paint, { night: 0.6, lit: 0.15 }).box(x - 0.14, x + 0.14, y0, y1, z0, z1, 'xXyYZ');
  // A picture that looks along the passage, on a thing at x: from where to where, and how high.
  const both = (name, px, out, a, c, low, top) => { for (const k of [1, -1]) { const [l, r] = k > 0 ? [c, a] : [a, c], q = px + k * out; board(o, name, [[q, low, l], [q, low, r], [q, top, r], [q, top, l]]); } };
  both('lot10Box', x, 0.155, z0 + 0.03, z1 - 0.03, y0 + 0.03, y1 - 0.03);
  if (!plain) small(o, both);
  b.roofed = false;
}

function small({ b }, both) {
  // A round sign at the corner of the brick shop.
  const [mx, my, mz] = [-12.6, 4, -9.02], half = 0.355;
  b.use(0x26201f, KIND.paint, { night: 0.5 }).tube([mx - 0.11, my, mz], [mx + 0.11, my, mz], 0.52, 0.52, 16);
  both('lot10Round', mx, 0.125, mz - half, mz + half, my - half, my + half);
  // The feet of the columns, and rings round them. One of these shines.
  for (const [i, [px, pz]] of PILLARS.entries()) for (const [y, to] of [[-0.4, 0.1], [2.32, 2.38], [4.67, 4.73], [7.02, 7.08]]) {
    const lamp = i && y === 4.67;
    b.use(lamp ? 0xffc978 : 0x8b8d8d, KIND.paint, lamp ? { glow: 0.5 } : { night: 0.5, lit: 0.08 }).tube([px, y, pz], [px, to, pz], ROUND + 0.015, ROUND + 0.015, 12, false);
  }
  // Two small light boxes on arms from the right one, before the kiosk.
  b.use(0xffd98a, KIND.paint, { glow: 0.42 }).box(0.02, 0.32, 3.75, 4.25, -9.75, -9.35);
  b.use(0x20222a, KIND.paint, { night: 0.4 }).box(0.02, 0.32, 3.35, 3.68, -9.75, -9.35);
  b.use(0x3a3c3e, KIND.steel, { night: 0.5 });
  for (const y of [3.5, 3.95]) rod(b, [-0.85, y, -10.65], [0.04, y, -9.6], 0.05);
  // Lamps on arms over the painting.
  for (let i = 0; i < 4; i++) {
    const lx = -21.9 + i * 2.25;
    b.use(0x4a4a4a, KIND.steel, { night: 0.5 });
    rod(b, [lx, 4.75, SKIN], [lx, 4.95, SKIN + 0.95], 0.05);
    b.box(lx - 0.16, lx + 0.16, 4.86, 5, SKIN + 0.85, SKIN + 1.05, 'xXYzZ');
    b.use(LAMP, 0, { glow: 0.8 }).box(lx - 0.16, lx + 0.16, 4.86, 5, SKIN + 0.85, SKIN + 1.05, 'y');
  }
}

export function* lot10DoorNear(t) {
  for (const part of [inside, kiosk, awnings, signs]) {
    standing(t, AT.x, FLOOR, AT.z, AT.a, part);
    yield;
  }
}
