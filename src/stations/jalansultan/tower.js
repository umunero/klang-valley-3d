// House 2 of Jalan Sultan: the brown tower of twelve floors. Cream beams stand on the line of the houses and get thicker where they meet a pair of uprights; the brick with its turquoise band lies
// 0.9 m behind them. At the street the lowest two floors are an open walkway behind tall piers. Photos show the whole side to the lane, and of the front to the street only the last two metres
// at its right end: the beams, the band, the pier. What lies between is made like the side to the lane, and the back of the walkway is a guess.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { beside, soft, strip } from '../kit/shapes.js';
import { HAN, dice } from '../kit/things.js';
import { BACK, FRONTS, OUTLINE, local } from './plan.js';

const BRICK = 0x8a5140, CREAM = 0xdccda8, PINK = 0xdcc0b2, FIN = 0xcfbbb0, TEAL = 0x57a0a0, PANEL = 0xb7a8a0, GLASS = 0x344350, WHITE = 0xe6e4de, SHUTTER = 0x6d625b;
const BEAMS = Array.from({ length: 11 }, (_, k) => 5.9 + 3.34 * k), HIGH = 0.5; // the feet of the cream beams, and how high they are
const LANE = 2; // the side to the lane begins at this beam, below it is plain
const BAND = [0.85, 1.05], LAST = BEAMS.length - 1, ATTIC = 41.3, SIGN = 43.7, TOP = 45.5, RAIL = 47; // the turquoise band, counted from the top of a beam; the grey half floor ends, the band with the letters, the roof
const WALL = -0.85, SLIM = -0.48, PIER = 1.25, NOTCH = 0.55; // metres from the line of the map: the brick, the front of the uprights; how wide the piers at the corners are; how far the right one is from house 3
const PANE = 0.78, SIDE = 0.42; // one pane of a window, and how far a window is from the uprights
const REAR = local(FRONTS[2], OUTLINE[2][0]), EAST = local(FRONTS[2], OUTLINE[2][9]); // where its west and its east side end
const COURT = -BACK.pair + 0.05, INNER = 0.9; // the back of the walkway, and its left end behind the west side

// The windows of the bays of a floor: how many panes at the left end of the bay, and how many at its right end.
const WEST = [[0, 3], [0, 2], [0, 2], [1, 1], [1, 0]], STREET = [[0, 2], [0, 2], [0, 2], [2, 0], [2, 0]];

const plaster = (b, color = PINK, tint = 0.5, night = 0.14) => b.use(color, KIND.plaster, { night, tint });

export function far(o) {
  const w = o.wide, r = w - NOTCH - PIER;
  beside(o, REAR, [0, 0], (s) => {
    bays(s, 0.2, s.wide - PIER, WEST, LANE, true);
    // Below: plain plaster with a few small windows, in the shade of the lowest beam.
    const y = BEAMS[LANE];
    plaster(s.b, PINK, 0.8);
    strip(s.b, 0, s.wide - PIER, -0.9, y - 1.2, WALL, 0.9, 1);
    strip(s.b, 0, s.wide - PIER, y - 1.2, y, WALL, 1, 0.4);
    for (const x of [15.6, 20.2]) small(s, x, y - 2.4);
    s.wall(0, WALL, s.wide, WALL, -1, 4);
  });
  bays(o, PIER, r, STREET, 0, false);
  piers(o, PIER, r);
  court(o, r);
  sides(o);
}

// A small window with a pale frame, its lower left corner at x, y.
function small({ b, plain }, x, y, z = WALL) {
  b.use(0xc6a494, 0, { night: 0.14 });
  if (plain) strip(b, x - 0.08, x + 1.08, y - 0.08, y + 1.28, z + 0.012); else b.box(x - 0.08, x + 1.08, y - 0.1, y + 1.28, z, z + 0.06, 'xXyYZ');
  b.use(GLASS, KIND.room, { night: 0.1 });
  strip(b, x, x + 1, y, y + 1.2, z + (plain ? 0.022 : 0.07), 1, 0.75);
}

// The piers at both corners, up to the roof, and those of the walkway between them.
function piers(o, x0, x1) {
  const { b, plain } = o, w = o.wide, e = x1 + PIER, w0 = (x1 - x0) / 5;
  plaster(b, PINK, 0.7, 0.18);
  b.box(0, x0, -0.9, TOP, -PIER, 0, 'xXzZ').box(x1, e, -0.9, TOP, -1.2, 0, 'xXZ');
  for (let i = 1; i < 5; i++) b.box(x0 + w0 * i - 0.45, x0 + w0 * i + 0.45, -0.9, BEAMS[0], -0.9, -0.02, 'xXZ');
  // A strip of plaster beside the right pier, and the wall behind it up to the house next door.
  strip(b, x1 - 0.7, x1, BEAMS[0] + HIGH, BEAMS[LAST], WALL + 0.012, 1, 0.9);
  strip(b, e, w, 6.4, TOP, -1.2);
  // The beams go round both corners: on the left one flush with the pier, on the right they stand out to the side.
  plaster(b, CREAM, 0.4, 0.12);
  for (const [k, y] of BEAMS.entries()) {
    const lo = y - (plain ? 0.006 : 0.346), hi = y + HIGH + (plain ? 0.006 : 0.246); // a hair more than between the piers
    b.box(-0.015, x0, lo, hi, -PIER, 0.015, 'xyYZ').box(x1, e, lo, hi, -1, 0.015, 'yYZ');
    if (k) b.box(e, w, lo, hi, -1.2, -0.06, 'XyYZ');
  }
  b.box(-0.05, x0, TOP, TOP + 0.3, -PIER, 0.05, 'xyYZ').box(x1, w, TOP, TOP + 0.3, -1.2, 0.05, 'XyYZ');
  plaster(b, PINK, 0.4, 0.1).box(0, x0, TOP + 0.3, RAIL - 0.1, -PIER, 0, 'xXYzZ').box(x1, e, TOP + 0.3, RAIL - 0.1, -PIER, 0, 'xXYzZ');
  for (const [l, r, z] of [[0, x0, -PIER], [x1, e, -1.2], ...[1, 2, 3, 4].map((i) => [x0 + w0 * i - 0.45, x0 + w0 * i + 0.45, -0.9])]) {
    for (const [p, q, s, t] of [[l, 0, r, 0], [r, 0, r, z], [r, z, l, z], [l, z, l, 0]]) o.wall(p, q, s, t, -1, 6);
  }
}

// The upper floors of one side, its bays from x0 to x1, from the beam `first` on.
function bays(o, x0, x1, windows, first, letters) {
  const { b, plain } = o, n = windows.length, w = (x1 - x0) / n, at = (i) => x0 + w * i, chance = dice(x1), foot = BEAMS[first];
  const floors = [...BEAMS.slice(first, LAST).map((y) => [y + HIGH, y + 3.34, BAND[1]]), [ATTIC + 0.45, SIGN, 0.3]];
  b.use(BRICK, KIND.brick, { night: 0.1 });
  for (const [y0, y1] of floors) strip(b, x0, x1, y0, y1, WALL, 1, 0.62);
  // Under each window a pale panel; the window goes up to the next beam. A few have light.
  for (const [y0, y1, up] of floors) {
    for (const [i, ends] of windows.entries()) for (const [e, panes] of ends.entries()) {
      if (!panes) continue;
      const wide = panes * PANE, l = e ? at(i + 1) - SIDE - wide : at(i) + SIDE, r = l + wide, sill = y0 + up;
      if (up > 0.5) { plaster(b, PANEL, 0.7, 0.1); strip(b, l, r, y0, sill, WALL + 0.015, 1, 0.9); }
      b.use(GLASS, KIND.room, { night: 0.08, tint: chance() > 0.86 ? chance(0.3, 0.7) : 0 });
      strip(b, l, r, sill, y1, WALL + 0.02, 1, 0.6);
      b.use(WHITE, 0, { night: 0.12 });
      for (let j = plain ? 1 : 0; j <= panes - (plain ? 1 : 0); j++) strip(b, l + j * PANE - 0.035, l + j * PANE + 0.035, sill, y1, WALL + 0.035, 1, 0.65);
    }
  }
  b.use(TEAL, KIND.paint, { night: 0.12 });
  for (const [y, , up] of floors) if (up > 0.5) { if (plain) strip(b, x0, x1, y + BAND[0], y + BAND[1], WALL + 0.06); else b.box(x0, x1, y + BAND[0], y + BAND[1], WALL, WALL + 0.16, 'yYZ'); }
  // Two thin uprights between the bays, and the dark gap between them.
  for (let i = 0; i <= n; i++) {
    plaster(b, FIN, 0.4, 0.12);
    for (const [l, r] of [[-0.36, -0.13], [0.13, 0.36]]) if ((i || l > 0) && (i < n || l < 0)) b.box(at(i) + l, at(i) + r, foot, SIGN, WALL, SLIM, 'xXZ');
    b.use(0x4b332c, 0, { night: 0.08 });
    if (i && i < n) strip(b, at(i) - 0.13, at(i) + 0.13, foot, SIGN, WALL + 0.05);
  }
  // The beams. Over and under the uprights they are thicker.
  plaster(b, CREAM, 0.4, 0.12);
  for (const y of BEAMS.slice(first)) {
    if (plain) { b.box(x0, x1, y, y + HIGH, WALL, 0, 'yZ'); continue; }
    for (let i = 0; i < n; i++) {
      const l = at(i), r = at(i + 1), line = [[l, 1], [l + 0.42, 1], [l + 0.95, 0], [r - 0.95, 0], [r - 0.42, 1], [r, 1]];
      for (let k = 1; k < line.length; k++) {
        const [[a, p], [c, q]] = [line[k - 1], line[k]], low = (v) => y - 0.34 * v, high = (v) => y + HIGH + 0.24 * v;
        soft(b, [[a, low(p), 0], [c, low(q), 0], [c, high(q), 0], [a, high(p), 0]], [0.92, 0.92, 1, 1]);
        soft(b, [[a, low(p), WALL], [c, low(q), WALL], [c, low(q), 0], [a, low(p), 0]], [0.42, 0.42, 0.62, 0.62]);
      }
    }
    b.face([[x0, y + HIGH, 0], [x1, y + HIGH, 0], [x1, y + HIGH, WALL], [x0, y + HIGH, WALL]]);
  }
  // Over them a grey half floor, one more row of windows, a pale band and the edge of the roof.
  const [low, high] = [BEAMS[LAST] + HIGH, ATTIC];
  b.use(0x77716e, KIND.concrete, { night: 0.08 });
  strip(b, x0, x1, low, high, WALL + 0.02, 1, 0.7);
  b.use(0x2b2b30, KIND.louver, { night: 0.06 });
  for (let i = 0; i < n; i++) strip(b, at(i) + 0.5, at(i + 1) - 0.5, low + 0.2, high - 0.25, WALL + 0.035);
  plaster(b, 0xd3b8a9, 0.5, 0.1).box(x0, x1, ATTIC, ATTIC + 0.45, WALL, -0.28, 'yYZ').box(x0, x1, SIGN, TOP, WALL, -0.4, 'yZ');
  b.use(0x8a6d60, 0, { night: 0.08 });
  for (let i = 1; i < n; i++) strip(b, at(i) - 0.05, at(i) + 0.05, SIGN, TOP, -0.388);
  if (letters) [...NAME].forEach((_, i) => { const x = (at(i) + at(i + 1)) / 2; board(o, `letter${i}`, [[x - 0.7, SIGN + 0.2, -0.385], [x + 0.7, SIGN + 0.2, -0.385], [x + 0.7, SIGN + 1.6, -0.385], [x - 0.7, SIGN + 1.6, -0.385]], true); });
  plaster(b, CREAM, 0.4, 0.1).box(x0, x1, TOP, TOP + 0.3, WALL, 0.05, 'yYZ').box(x0, x1, RAIL - 0.22, RAIL, -0.6, -0.3, 'yYzZ');
  // The balustrade: slats that stand upright. Behind it the flat roof.
  const wide = x1 - x0, uvs = [[TOP, 0], [TOP, wide], [RAIL, wide], [RAIL, 0]].map(([v, u]) => [v, u * 0.42]), back = -BACK.pair;
  b.use(0xc9aa9c, KIND.louver, { night: 0.1 }).face([[x0, TOP + 0.3, -0.42], [x1, TOP + 0.3, -0.42], [x1, RAIL - 0.22, -0.42], [x0, RAIL - 0.22, -0.42]], null, uvs);
  b.use(0x8d8a83, KIND.concrete, { night: 0.05 }).face([[x0, TOP + 0.28, WALL], [x1, TOP + 0.28, WALL], [x1, TOP + 0.28, back], [x0, TOP + 0.28, back]]);
}

// The tall open walkway at the street: its ceiling with lamps, and at its back closed shutters and a door of glass.
function court(o, r) {
  const { b, plain } = o, w = o.wide, y = BEAMS[0], n = 5, step = w / n;
  plaster(b, 0xb9a79d, 0.4, 0.3);
  soft(b, [[INNER, y, COURT], [w, y, COURT], [w, y, WALL], [INNER, y, WALL]], [0.55, 0.55, 0.9, 0.9]);
  strip(b, INNER, w, -0.9, y, COURT, 0.8, 0.5);
  soft(b, [[INNER, -0.9, -PIER], [INNER, -0.9, COURT], [INNER, y, COURT], [INNER, y, -PIER]], [0.8, 0.6, 0.5, 0.75]);
  soft(b, [[w, -0.9, COURT], [w, -0.9, -1.2], [w, y + 0.6, -1.2], [w, y + 0.6, COURT]], [0.6, 0.8, 0.9, 0.6]);
  strip(b, r + PIER, w, -0.9, 6.4, -1.2);
  for (let i = 0; i < n; i++) {
    const l = Math.max(INNER + 0.2, step * i + 0.35), e = step * (i + 1) - 0.35, door = i === 2;
    b.use(door ? 0x2b3339 : SHUTTER, door ? KIND.room : KIND.louver, { night: 0.3 });
    strip(b, l, e, -0.9, 3.3, COURT + 0.02, 0.85, 0.65);
    b.use(0x8f8279, KIND.paint, { night: 0.3 }).box(l - 0.08, e + 0.08, 3.3, 3.75, COURT, COURT + 0.14, 'yZ');
    if (!door || plain) continue;
    b.use(0x9a9c9c, KIND.steel, { night: 0.3 });
    for (let k = 0; k <= 4; k++) { const x = l + ((e - l) * k) / 4; b.box(x - 0.03, x + 0.03, -0.9, 3.3, COURT, COURT + 0.06, 'xXZ'); }
    b.box(l, e, 2.3, 2.38, COURT, COURT + 0.06, 'yYZ');
  }
  b.use(0xfff0d0, 0, { glow: 0.5 });
  for (let i = 0; i < n; i++) b.box(step * (i + 0.5) - 0.18, step * (i + 0.5) + 0.18, y - 0.07, y, -1.75, -1.4, 'xXyzZ');
  o.wall(INNER, COURT, w, COURT, -1, 6);
}

// The sides that look over the roofs of the old houses: plain plaster, thin ledges, a few small windows.
function sides(o) {
  const { plain } = o, ring = OUTLINE[2].slice(0, 10).map((p) => local(FRONTS[2], p)).reverse();
  const wall = (p, q, from, at) => beside(o, p, q, (s) => {
    const { b } = s;
    plaster(b, PINK, 0.8, 0.08);
    strip(b, 0, s.wide, from, TOP + 0.8, 0.05, 0.9, 1);
    if (s.wide < 2) return;
    plaster(b, CREAM, 0.5, 0.08);
    for (const y of BEAMS.slice(2)) if (plain) strip(b, 0, s.wide, y, y + 0.35, 0.062); else b.box(0, s.wide, y, y + 0.35, 0.05, 0.17, 'yZ');
    b.use(GLASS, KIND.room, { night: 0.06 });
    for (const x of plain ? at.slice(0, 1) : at) for (const y of BEAMS.slice(2)) strip(b, x - 0.55, x + 0.55, y + 1.35, y + 2.6, 0.062, 1, 0.8);
  });
  wall([o.wide, -1.2], EAST, 5, [4.3, 11, 18, 24]);
  for (let i = 1; i < ring.length; i++) wall(ring[i - 1], ring[i], 5, [1.3, 3.6]);
  // The edge of its west side towards the back, where the beams end.
  beside(o, REAR, [REAR[0] + 1, REAR[1]], (s) => {
    plaster(s.b, PINK, 0.6, 0.08);
    s.b.face([[0, -0.9, 0], [0, TOP + 0.8, 0], [0.9, TOP + 0.8, 0], [0.9, -0.9, 0]]);
  });
}

export function near() {}

const NAME = '文華太平洋'; // five letters stand at the top of the side to the lane. These five are the name of the hotel that was here, as far as one can tell
export const boards = Object.fromEntries([...NAME].map((letter, i) => [`letter${i}`, {
  w: 64, h: 64,
  paint(g, w, h) {
    g.fillStyle = 'rgba(211,184,169,0.2)';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#4d3a35';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 56px ${HAN}`;
    g.fillText(letter, w / 2, h * 0.53);
  },
}]));
