// Berjaya Times Square: the two towers, 203 m. Brown piers between bands of dark glass, a crown with steps, the name of the hotel.
// The West Wing is the hotel. See docs/places/timessquare.md.

import { KIND } from '../../world/build.js';
import { UP, area, mix, slab } from '../../world/fronts.js';
import { board } from '../parts.js';
import { C, edges, footAt, pier, sheet } from './timesparts.js';
import { TOWERS, at, inset } from './timesplan.js';

const FOOT = 5; // the dark stone at the foot, metres
const PLAIN = 12; // the north end of the hotel is a plain wall up to here: the station builds a stair tower and a bridge there
const SHAFT = 190; // where the crown begins, metres above the street
const BAND = 198; // the top of the band under the roofs
const DEEP = 0.5; // how far the piers stand out of the glass
const SIGN = [84, 14, 1.1]; // the name of the hotel: height of its foot above the street, width, height

// A wall of dark glass bands between piers, from s0 to s1 along a side, with the foot at foot(s) and the top at `top`.
// pitch: metres from pier to pier; wide: width of a pier. ends: leave out the piers at the two ends of the side.
function bays(t, side, s0, s1, foot, top, ys, { pitch, wide, deep = DEEP, ends = true }) {
  const { b } = t, { w, len } = side, n = Math.max(1, Math.round(len / pitch)), step = Math.max(2, Math.ceil((s1 - s0) / 8));
  b.use(C.ribbon, KIND.tower, { night: 0.2 });
  for (let k = 0; k < step; k++) {
    const a = mix(s0, s1, k / step), c = mix(s0, s1, (k + 1) / step);
    sheet(b, w, a, c, [foot(a), foot(c)], top, -deep, ys);
  }
  b.use(C.pier, KIND.stone, { night: 0.2 });
  for (let k = 0; k <= n; k++) {
    const s = (len * k) / n;
    if (s < s0 - 0.01 || s > s1 + 0.01) continue;
    if (!ends && (k === 0 || k === n)) continue;
    pier(b, w, Math.max(0, s - wide / 2), Math.min(len, s + wide / 2), foot(s), top, -deep, 0, k === 0 ? 2 : k === n ? 1 : 3);
  }
}

// The shaft: the sides that can be seen, from the roofs of the mall (or the ground) up to the crown.
function shaft(t, lv, tw) {
  const { b, plain } = t, own = lv.of(tw), top = own.ys + SHAFT;
  for (const side of lv.sides(tw)) {
    const { w, len, runs } = side, end = len < 40, north = tw.id === 'west' && side.i === 0;
    for (const run of runs) {
      const gr = (s) => footAt(t, w, s), step = Math.max(1, Math.ceil((run.s1 - run.s0) / 8));
      if (!run.y) {
        // The foot of dark stone. At the north end of the hotel the wall stays plain, in brown stone, up to PLAIN metres.
        for (let k = 0; k < step; k++) {
          const a = mix(run.s0, run.s1, k / step), c = mix(run.s0, run.s1, (k + 1) / step);
          b.use(C.dark, KIND.stone, { night: 0.25 });
          sheet(b, w, a, c, [gr(a) - 0.4, gr(c) - 0.4], [gr(a) + FOOT, gr(c) + FOOT], 0, own.ys);
          if (north) {
            b.use(C.stone, KIND.stone, { night: 0.2 });
            sheet(b, w, a, c, [gr(a) + FOOT, gr(c) + FOOT], [gr(a) + PLAIN, gr(c) + PLAIN], 0, own.ys);
          }
        }
      }
      const from = (s) => (run.y || gr(s) + (north ? PLAIN : FOOT));
      bays(t, side, run.s0, run.s1, from, top, own.ys, { pitch: (end ? 4.7 : 6) * (plain ? 2 : 1), wide: end ? 1.3 : 1.5 });
    }
  }
}

// The crown: a ledge, a band, a roof, and two steps with red lights on top.
function crown(t, lv, tw) {
  const { b, plain } = t, own = lv.of(tw), y0 = own.ys + SHAFT, y1 = own.ys + BAND, steps = [[2.5, own.ys + 200.4], [6.5, own.roof]];
  const sides = edges(tw.poly);
  b.use(C.pier, KIND.stone, { night: 0.2 });
  for (const { w, len } of sides) slab(b, w, -0.9, len + 0.9, y0, y0 + 1.4, -DEEP, 0.9, false);
  for (const side of sides) {
    if (plain) {
      b.use(C.stone, KIND.stone, { night: 0.2 });
      sheet(b, side.w, 0, side.len, y0 + 1.4, y1, 0, own.ys);
    } else bays(t, side, 0, side.len, () => y0 + 1.4, y1, own.ys, { pitch: 3, wide: 1, deep: 0.3 });
  }
  b.use(C.roof, KIND.concrete, { night: 0.2 });
  area(b, tw.poly.map(([u, v]) => at(u, v)), y1, UP);
  let low = y1;
  for (const [d, high] of steps) {
    const ring = inset(tw.poly, d);
    b.use(C.pier, KIND.tower, { night: 0.2 });
    for (const { w, len } of edges(ring)) sheet(b, w, 0, len, low, high, 0, own.ys);
    b.use(C.roof, KIND.concrete, { night: 0.2 });
    area(b, ring.map(([u, v]) => at(u, v)), high, UP);
    low = high;
  }
  // A red light on the top, for aircraft.
  const [x, z] = at(...tw.poly.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]));
  b.use(0xff3a28, KIND.paint, { glow: 1 }).box(x - 0.6, x + 0.6, own.roof, own.roof + 1.2, z - 0.6, z + 0.6);
}

// The name of the hotel, high on the north end of the West Wing.
function hotel(t, lv) {
  const tw = TOWERS[0], own = lv.of(tw), { w, len } = edges(tw.poly)[0], [up, wide, high] = SIGN, y = own.ys + up, s = len / 2;
  t.b.use(0x2b211c, KIND.paint, { night: 0.5 });
  slab(t.b, w, s - wide / 2 - 0.4, s + wide / 2 + 0.4, y - 0.25, y + high + 0.25, -DEEP, 0.12);
  board(t, 'timesHotel', [w.at(s + wide / 2, y, 0.15), w.at(s - wide / 2, y, 0.15), w.at(s - wide / 2, y + high, 0.15), w.at(s + wide / 2, y + high, 0.15)]);
}

export function* towers(t, lv) {
  for (const tw of TOWERS) {
    shaft(t, lv, tw);
    yield;
    crown(t, lv, tw);
    yield;
  }
  hotel(t, lv);
}
