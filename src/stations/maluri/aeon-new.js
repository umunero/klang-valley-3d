// AEON Taman Maluri, the New Wing (OpenStreetMap way 1060208538, "New Wing", 5 levels, 7,447 m2). Looked at in photos of Wikimedia Commons and in
// Street View on 26 December 2026; what matches and what is by eye is in docs/places/maluri.md (the table of the report of the helper).
//   - The tower at the south corner: 21 m wide on the south-west front, 13 m on the south-east front, about 34 m over the street (the wing is 20 m).
//     Light grey perforated panels with a lattice of diagonal bands, the name in magenta block letters on both fronts, near the top.
//   - The south-west front beside Jalan Cheras: a pale smooth wall over a black plinth, two square frames with a cross next to the tower, two tall
//     glazed slots, the opening of the car park drive and, at the notch of the outline, the door that the passage from the MRT leads to.
//   - The west wall (towards Entrance A): a block of upright fins on the upper levels with the name on it, a beige base with the opening of the
//     car park, a stair core at the north end.
//   - The south-east front: a dark ground floor with the shop entrance "AEON STYLE", pale panels, two rows of narrow glass.
// The map has the building as a plain box of 19.9 m: the skin stands 0.45 m in front of its walls and goes up to the same height, the roof is
// made new on top of it. Nothing here is a picture of a brand: the name is made of plain pieces.

import { KIND } from '../../world/build.js';
import { UP, area, flat } from '../../world/fronts.js';
import { board } from '../parts.js';
import { Skin, arrays, lattice, word, widthOf } from './aeon-skin.js';

export const NEW_WING = [[1828.1, 3618.8], [1814.4, 3626.6], [1817, 3631.1], [1775.2, 3655.3], [1753.6, 3618.4], [1760.7, 3613.3], [1754.4, 3602.5], [1746.5, 3606.9],
  [1719.2, 3559.3], [1718.9, 3557.5], [1719.7, 3555.8], [1721, 3554.4], [1724.8, 3552.5], [1723.2, 3550.3], [1723.1, 3548.9], [1725.3, 3546.3], [1766.3, 3511.7],
  [1796.7, 3564.4], [1784.8, 3571.2], [1794.5, 3587.7], [1805.4, 3579.5]];

// The roof of the wing: the city makes it 19.9 m high from the middle of the ground (65.05); the skin goes a little over that.
export const NEW_TOP = 65.3;
export const OFF = 0.45;
export const MAGENTA = 0xc4177c;
const C = {
  granite: 0x26282b, beige: 0xcdc5b6, cream: 0xdad8d2, pale: 0xe1e3e4, tower: 0xcdd2d5, band: 0xa6aeb3, cap: 0xd6d9db, dark: 0x575d62, glass: 0x4f6670,
  fins: 0xdcd6c8, grey: 0xaeb0ad, roof: 0x7d8287, panel: 0x1f2d49, white: 0xe9e7e0, dim: 0x17191c,
};

// The way up a wall: a black plinth, a ground floor, and the wall to the roof with a cap that stands out a little (not on weak devices).
function stack(t, floor, wall, kind = KIND.paint, extra = {}) {
  const head = t.plain
    ? [{ to: NEW_TOP, color: wall, kind, night: 0.3, lit: 0.02, ...extra }]
    : [{ to: NEW_TOP - 0.5, color: wall, kind, night: 0.3, lit: 0.02, ...extra }, { to: NEW_TOP, color: C.cap, kind: KIND.paint, night: 0.3, out: 0.1 }];
  return [{ up: 1.3, color: C.granite, kind: KIND.tile, night: 0.35 }, { up: 5.4, color: floor, kind: KIND.paint, night: 0.35, lit: 0.04 }, ...head];
}

// A pane of glass in an opening: both sides, so that it shows from inside too.
function pane(g, k, i, s0, s1, y0, y1, o) {
  const P = (s, y) => k.at(i, s, y, o);
  g.use(0x8fb6c2, KIND.glass, { glow: 0.14 });
  g.face([P(s0, y0), P(s1, y0), P(s1, y1), P(s0, y1)]);
  g.face([P(s1, y0), P(s0, y0), P(s0, y1), P(s1, y1)]);
}

export function* newWing(t) {
  const { b, g, plain } = t, k = new Skin(t, NEW_WING, { off: OFF });
  const gr = (i, s) => k.ground(i, s), side = (i) => k.sides[i];

  // The roof, new: the map's own roof is a brown plate. Rows of dark panels on it, as in the satellite picture.
  b.use(C.roof, KIND.concrete, { night: 0.1 });
  area(b, NEW_WING, NEW_TOP - 0.12, UP);
  if (!plain) {
    // Along the long axis of the wing (north-north-west to south-south-east), as in the satellite picture.
    arrays(t, NEW_WING, NEW_TOP - 0.06, [1741, 3566], [0.5, 0.866], { rows: 3, count: 5, w: 15, d: 5, gap: 3.5 });
    arrays(t, NEW_WING, NEW_TOP - 0.06, [1745, 3585], [0.5, 0.866], { rows: 2, count: 3, w: 14, d: 5, gap: 4 });
  }
  yield;

  // ---- the south-east front along Jalan Jejaka: faces 0, 1 and 2 (up to the tower) ----
  const se = stack(t, C.dark, C.pale, KIND.panel, { color: (n) => (n % 4 === 1 ? 0xd9dcde : 0xe3e5e6) }), SE_END = side(2).long - 13 - OFF;
  k.run(0, 0, side(0).long, se, { panel: 7 });
  k.run(1, 0, side(1).long, se, { panel: 7 });
  k.run(2, 0, 13, se.slice(0, 2), { panel: 7 });
  k.run(2, 25, SE_END, se.slice(0, 2), { panel: 7 });
  k.run(2, 0, SE_END, se.slice(2), { panel: 7, start: { up: 5.4 } });
  // The shop entrance "AEON STYLE": a dark glass front 12 m wide, the name on a dark plate over it.
  k.hole(2, 13, 25, (s) => gr(2, s) - 0.2, (s) => gr(2, s) + 5.4, 0xd9d3c6, { night: 0.2, lit: 0.45 });
  pane(g, k, 2, 13.3, 24.7, gr(2, 19) + 0.05, gr(2, 19) + 5.2, 0.24);
  if (!plain) {
    for (let s = 13.3; s < 25; s += 2.85) k.strip(2, s - 0.06, s + 0.06, { up: 0.1 }, { up: 5.2 }, 0x2a2e32, KIND.steel, { o: -0.2 });
    const y0 = gr(2, 19) + 6.2;
    k.slab(2, 14.6, 23.4, y0 - 0.08, y0 + 1.28, 0.3, 0.75, 0x1c1e22, KIND.paint);
    const o = OFF + 0.31;
    board(t, 'aeonStyle', [k.at(2, 23.2, y0, o), k.at(2, 14.8, y0, o), k.at(2, 14.8, y0 + 1.2, o), k.at(2, 23.2, y0 + 1.2, o)]);
    // Two rows of narrow glass under the roof, with piers between.
    for (const [i, s0, s1] of [[0, 1.2, 14.6], [2, 1.2, 33.7]]) {
      for (const [a, c] of [[9.0, 10.6], [13.2, 14.8]]) for (let s = s0; s + 4.8 <= s1 + 0.01; s += 6) k.strip(i, s, s + 4.8, { up: a }, { up: c }, C.glass, KIND.glass, { o: 0.03, night: 0.4, lit: 0.1 });
    }
  }
  yield;

  // ---- the tower at the south corner ----
  const A3 = side(3).along, A2 = side(2).along, T0 = NEW_WING[3];
  const T1 = [T0[0] + A3[0] * 21, T0[1] + A3[2] * 21], T3 = [T0[0] - A2[0] * 13, T0[1] - A2[2] * 13], T2 = [T1[0] - A2[0] * 13, T1[1] - A2[2] * 13];
  const tw = new Skin(t, [T0, T1, T2, T3], { off: OFF, base: 40 }), TOP = t.ground(...T0) + 34;
  const face = () => stack(t, 0x40474c, C.tower, KIND.panel, {}).slice(0, 2).concat([
    { to: TOP - 1.4, color: C.tower, kind: KIND.panel, night: 0.3, lit: 0.03 },
    { to: TOP, color: 0xd3d7da, kind: KIND.panel, night: 0.3, out: plain ? 0 : 0.1 },
  ]);
  tw.run(0, 0, tw.sides[0].long, face(), { panel: 5.25 });
  tw.run(3, 0, tw.sides[3].long, face(), { panel: 6.5 });
  for (const i of [1, 2]) tw.run(i, 0, tw.sides[i].long, face().slice(2), { panel: 6.5, start: { to: NEW_TOP - 0.2 } });
  b.use(0x70777c, KIND.concrete, { night: 0.1 });
  flat(b, [0, 1, 2, 3].map((i) => { const [x, z] = tw.corner(i, 0); return [x, TOP - 0.1, z]; }), UP);
  yield;
  // Over the panels the lattice of diagonal bands, and the name on both fronts, near the top.
  const lift = (f) => Math.max(tw.ground(f, 0), tw.ground(f, tw.sides[f].long)) + 5.7;
  for (const f of [0, 3]) {
    const W = tw.sides[f].long, y0 = lift(f);
    if (!plain) for (const poly of lattice(W, TOP - 1.7 - y0, 10.5, 0.8, f ? 1.5 : 2.0)) tw.poly(f, poly.map(([u, v]) => [u, y0 + v]), C.band, KIND.paint, { o: 0.05, night: 0.3 });
    const h = f ? 3.0 : 3.4, sLeft = W - (f ? 1.25 : 1.9);
    word(b, (u, v) => tw.at(f, sLeft - u, TOP - 5.8 + v, OFF + 0.17), tw.sides[f].out, 'AEON', h, { plain });
  }
  // Plant on the roof of the tower: a louvred box.
  if (!plain) {
    tw.slab(0, 6, 15, TOP, TOP + 2.4, -8.5, -4.5, 0x8f979b, KIND.louver, { night: 0.2 });
  }
  yield;

  // ---- the south-west front beside Jalan Cheras: faces 3 (from the tower to the notch) ----
  const WING = 21 + OFF, SW = stack(t, C.beige, C.cream);
  const DRIVE = [23.5, 30.1], DOOR = [35.6, 42.4];
  k.run(3, WING, DRIVE[0], SW.slice(0, 2), { panel: 7 });
  k.run(3, DRIVE[1], DOOR[0], SW.slice(0, 2), { panel: 7 });
  k.run(3, WING, side(3).long, SW.slice(2), { panel: 7, start: { up: 5.4 } });
  // The opening of the car park drive (OpenStreetMap: the covered one-way road leads in here) and the door of the mall.
  k.hole(3, DRIVE[0], DRIVE[1], (s) => gr(3, s) - 0.2, (s) => gr(3, s) + 4.7);
  k.strip(3, DRIVE[0] - 0.5, DRIVE[0], { up: 0 }, { up: 5.4 }, C.white, KIND.paint, { o: 0.06 });
  k.strip(3, DRIVE[1], DRIVE[1] + 0.5, { up: 0 }, { up: 5.4 }, C.white, KIND.paint, { o: 0.06 });
  k.hole(3, DOOR[0], DOOR[1], (s) => gr(3, s) - 0.2, (s) => gr(3, s) + 4.4, 0xd9d3c6, { night: 0.2, lit: 0.45 });
  pane(g, k, 3, DOOR[0] + 0.2, DOOR[1] - 0.2, gr(3, 39) + 0.05, gr(3, 39) + 4.3, 0.2);
  for (let i = 0; i <= 4; i++) k.strip(3, DOOR[0] + 0.2 + i * 1.5 - 0.06, DOOR[0] + 0.2 + i * 1.5 + 0.06, { up: 0.1 }, { up: 4.3 }, 0x2a2e32, KIND.steel, { o: -0.17 });
  // The canopy over the door and the name over the canopy.
  const door = gr(3, 39);
  k.slab(3, DOOR[0] - 0.4, DOOR[1] + 0.2, door + 4.4, door + 4.95, 0.3, 2.2, 0xf1f3f4, KIND.panel, { night: 0.5, lit: 0.1, under: 0xe8ecee });
  const o = OFF + 0.14, sL = 39 + widthOf('AEON', 1.25) / 2;
  word(b, (u, v) => k.at(3, sL - u, door + 5.3 + v, o), side(3).out, 'AEON', 1.25, { plain });
  board(t, 'aeonLower', [k.at(3, DOOR[1] - 0.5, door + 4.46, 2.23), k.at(3, DOOR[0] + 0.1, door + 4.46, 2.23), k.at(3, DOOR[0] + 0.1, door + 4.9, 2.23), k.at(3, DOOR[1] - 0.5, door + 4.9, 2.23)]);
  yield;
  if (!plain) {
    // Two square frames with a cross, next to the tower, and two tall glazed slots.
    for (const y1 of [NEW_TOP - 1.6, NEW_TOP - 5.2]) {
      const s0 = 22.6, s1 = 25.6, y0 = y1 - 3, d = 0.14;
      k.strip(3, s0, s1, y0, y1, 0xc4c3be, KIND.paint, { o: 0.03 });
      for (const [a, c, e, f] of [[s0, s1, y0, y0 + d], [s0, s1, y1 - d, y1], [s0, s0 + d, y0, y1], [s1 - d, s1, y0, y1]]) k.strip(3, a, c, e, f, 0x7e848a, KIND.steel, { o: 0.07 });
      k.poly(3, [[s0, y0], [s0 + d * 1.4, y0], [s1, y1], [s1 - d * 1.4, y1]], 0x7e848a, KIND.steel, { o: 0.07 });
      k.poly(3, [[s1, y0], [s1 - d * 1.4, y0], [s0, y1], [s0 + d * 1.4, y1]], 0x7e848a, KIND.steel, { o: 0.07 });
    }
    for (const s0 of [29.4, 32.5]) {
      const y0 = gr(3, s0) + 6, y1 = y0 + 11.5;
      k.strip(3, s0, s0 + 2.2, y0, y1, 0x8aa59d, KIND.glass, { o: 0.05, night: 0.4, lit: 0.12 });
      for (let r = 0; r <= 4; r++) k.strip(3, s0 - 0.06, s0 + 2.26, y0 + (r * (y1 - y0)) / 4 - 0.07, y0 + (r * (y1 - y0)) / 4 + 0.07, 0x22262a, KIND.steel, { o: 0.09 });
      for (const e of [0, 2.2]) k.strip(3, s0 + e - 0.07, s0 + e + 0.07, y0, y1, 0x22262a, KIND.steel, { o: 0.09 });
    }
  }
  yield;

  // ---- the notch (faces 4, 5, 6) and the west wall (face 7) ----
  for (const i of [4, 5, 6]) k.run(i, 0, side(i).long, SW, { panel: 8 });
  const fins = (up) => ({ up, color: C.fins, kind: KIND.ribs, night: 0.35, lit: 0.03 });
  const W = 7, WL = side(W).long, OPEN = [45.1, 52.1], base = stack(t, C.beige, C.cream);
  k.run(W, 0, OPEN[0], base.slice(0, 2), { panel: 7 });
  k.run(W, OPEN[1], WL, base.slice(0, 2), { panel: 7 });
  const cap = base.slice(3), TOPY = plain ? NEW_TOP : NEW_TOP - 0.5;
  // From the south: a low block, then the block of upright fins in steps, then the stair core.
  const parts = [
    [0, 14, [{ up: 12.5, color: C.beige, kind: KIND.paint, night: 0.3 }, { to: TOPY, color: 0xcfcac0, kind: KIND.paint, night: 0.3 }]],
    [14, 26, [fins(15), { to: TOPY, color: C.grey, kind: KIND.paint, night: 0.3 }]],
    [26, 38, [fins(17.5), { to: TOPY, color: C.grey, kind: KIND.paint, night: 0.3 }]],
    [38, 50, [{ to: TOPY, color: C.fins, kind: KIND.ribs, night: 0.35, lit: 0.03 }]],
    [50, WL, [{ to: TOPY, color: 0xd2cbbc, kind: KIND.paint, night: 0.3 }]],
  ];
  for (const [s0, s1, list] of parts) k.run(W, s0, s1, [...list, ...cap], { panel: 12, start: { up: 5.4 } });
  // The opening of the car park, with two white columns, and the name on the fins, high on the left.
  k.hole(W, OPEN[0], OPEN[1], (s) => gr(W, s) - 0.2, (s) => gr(W, s) + 4.8);
  for (const s of [OPEN[0] - 0.55, OPEN[1]]) k.strip(W, s, s + 0.55, { up: 0 }, { up: 5.4 }, C.white, KIND.paint, { o: 0.06 });
  word(b, (u, v) => k.at(W, 46.5 - u, NEW_TOP - 5.5 + v, OFF + 0.17), side(W).out, 'AEON', 3.2, { plain });
  if (!plain) {
    // Small windows in the low block and the stair core.
    for (const [s0, s1] of [[3, 7.5], [9.5, 13]]) k.strip(W, s0, s1, { up: 3.2 }, { up: 4.4 }, C.glass, KIND.glass, { o: 0.03, night: 0.3, lit: 0.08 });
    for (const y of [8.5, 12, 15.5, 19]) k.strip(W, 52, 53, { up: y }, { up: y + 1.0 }, 0x46565e, KIND.glass, { o: 0.03, lit: 0.08 });
  }
  yield;

  // ---- the corner in the north-west (faces 8 to 14) and the north wall (face 15) ----
  const NW = stack(t, C.beige, 0xd2cbbc);
  for (let i = 8; i <= 14; i++) k.run(i, 0, side(i).long, NW, { panel: 20 });
  const N = 15, NL = side(N).long;
  k.run(N, 0, NL, stack(t, C.beige, 0xd8d4ca), { panel: 8 });
  if (!plain) for (const y of [8.5, 13.5]) for (let s = 4; s + 6 < NL - 2; s += 9) k.strip(N, s, s + 6, { up: y }, { up: y + 1.1 }, 0x39434a, KIND.glass, { o: 0.03, night: 0.3, lit: 0.08 });
  // The wall above the roof of the old wing, where both stand against each other.
  const shared = [{ to: NEW_TOP, color: 0xd2d4d6, kind: KIND.paint, night: 0.3 }];
  k.run(16, 0, side(16).long, shared, { panel: 14, start: { to: 63.1 } });
  k.run(20, 0, side(20).long, shared, { panel: 14, start: { to: 63.1 } });
  yield;
}
