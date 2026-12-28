// The side of house 9 at the lane that leads to Kwai Chai Hong, after a photo that looks into the lane: white paint as far as the walkway goes, then one old bare wall with dark pillars and
// without a single shop, air-con boxes on it, a small red shrine at its foot, and the gable of a second roof behind.

import { KIND } from '../../world/build.js';
import { beside, opening, plate, reveal, soft, strip } from '../kit/shapes.js';
import { aircon } from '../kit/things.js';

// Metres behind the front of house 9, and heights over its floor.
const NEW = 2, LEDGE = 4.3, TOP = 8.72, END = 41.7; // the white paint ends here; from this height on the wall is a little thicker; how high it is; where the house ends
const RIDGE = [5.2, 11.2], REAR = [10.8, 8.62], SECOND = [[15.6, TOP], [20.4, 10.4], [24.9, TOP]]; // the gable below the roof, that of the second roof
const PILLARS = [[4.85, 8], [12.25, 8], [20.45, 9.7], [24.55, 8], [32, 8], [38.6, 8]], WINDOW = [13.2, 14.8, 6.4, 7.6]; // the last two pillars are a guess
const BEND = 7.83, OUT = 0.05, PAINT = 0xc8c9b8;
// The two straight pieces of the wall: from, to (metres behind the front), and how far each end stands south of the end of the front.
const PIECES = [[NEW - 0.1, BEND, -0.024, 0.046], [BEND, END, 0.046, 1.38]];
const slope = (d) => 8.83 + (d * (RIDGE[1] - 8.83)) / RIDGE[0]; // the edge of the gable at the street

// make(s, at): a frame for each piece; at(d) is the place d metres behind the front.
const along = (o, make) => PIECES.forEach(([d0, d1, x0, x1], i) => beside(o, [o.wide + x0, -d0], [o.wide + x1, -d1], (s) => make(s, (d) => d - d0, d0, d1, i)));

// The white part with the round-headed way to the walkway.
export function white(o, way, color) {
  const { b, plain } = o;
  beside(o, [o.wide - 0.01, 0], [o.wide - 0.01, -3], () => { // 1 cm behind the side of the pillar
    b.use(color, KIND.plaster, { night: 0.21, tint: 0.4 });
    plate(b, [[0, -0.5], [2.5, -0.5], [2.5, 2.8], [2.33, 2.92], [2.2, 3.2], [2.08, 3.6], [NEW, LEDGE], [NEW, slope(NEW)], [0, slope(0)]], [way]);
    reveal(b, way, 0, -0.49, 0.95, 0.7);
    b.use(PAINT, KIND.peeled, { night: 0.12, tint: 0.5 });
    b.face([[NEW, LEDGE, -0.05], [NEW, LEDGE, 0.036], [NEW, slope(NEW), 0.036], [NEW, slope(NEW), -0.05]]); // where the thicker wall begins, 0.036 m before this one
    if (!plain) b.use(color, 0, { night: 0.21 }).face([[0, -0.5, 0.01], [0, -0.5, -0.01], [0, slope(0), -0.01], [0, slope(0), 0.01]]); // the edge of the pillar, seen from the lane
  });
}

export function far(o) {
  const { b, plain } = o;
  along(o, (s, at, d0, d1, i) => {
    b.use(PAINT, KIND.peeled, { night: 0.12, tint: 0.56 });
    strip(b, 0, at(d1), -0.9, LEDGE, 0, 0.82, 0.95);
    const from = i ? d0 : NEW, low = [[at(from), LEDGE], [at(d1), LEDGE]], bend = [BEND, RIDGE[1] + ((BEND - RIDGE[0]) * (REAR[1] - RIDGE[1])) / (REAR[0] - RIDGE[0])];
    const top = (i ? [[END, TOP], ...[...SECOND].reverse(), REAR, bend] : [bend, RIDGE, [NEW, slope(NEW)]]).map(([d, y]) => [at(d), y]);
    b.use(PAINT, KIND.peeled, { night: 0.1, tint: 0.5 });
    plate(b, [...low, ...top], i ? [opening(at(WINDOW[0]), at(WINDOW[1]), WINDOW[2], WINDOW[3])] : [], { z: OUT, deep: 0.1 });
    soft(b, [[at(from), LEDGE, 0], [at(d1), LEDGE, 0], [at(d1), LEDGE, OUT], [at(from), LEDGE, OUT]], [0.7, 0.7, 0.8, 0.8]);
    b.use(0x67635e, KIND.peeled, { night: 0.1, tint: 0.34 });
    for (const [d, y] of PILLARS) if (d > d0 && d < d1 && !(plain && d > 26)) b.box(at(d) - 0.33, at(d) + 0.33, -0.9, y, 0, 0.17, plain ? 'xXZ' : 'xXYZ');
    if (!i) return;
    b.use(0x3f4442, KIND.louver, { night: 0.1 });
    strip(b, at(WINDOW[0]) - 0.02, at(WINDOW[1]) + 0.02, WINDOW[2] - 0.02, WINDOW[3] + 0.02, OUT - 0.08);
    if (plain) return;
    for (const [d, y] of BOXES) aircon(s, at(d), y, { w: 0.86, z: y > LEDGE ? OUT : 0, bare: true });
    b.use(0x4a4844, 0, { night: 0.12 });
    for (const [d, to, y] of SHELVES) b.box(at(d), at(to), y - 0.05, y - 0.01, y > LEDGE ? OUT : 0, 0.5, 'xXyYZ');
    b.use(0x77756e, KIND.ribs, { night: 0.12 }).box(at(14.4), at(16.3), 1.98, 2.03, 0, 0.55, 'xXyYZ');
    shrine(s, at(18.6), s.low(at(19), 0.3));
  });
  // The second roof: two slopes from wall to wall, and its gable towards house 8.
  const [[d0, y0], [d1, y1], [d2, y2]] = SECOND, x = (d) => o.wide + 0.046 + OUT + ((d - BEND) * 1.334) / (END - BEND), long = Math.hypot(d1 - d0, y1 - y0);
  b.use(0x53403a, KIND.clay, { night: 0.1 });
  b.face([[0, y0, -d0], [x(d0), y0, -d0], [x(d1), y1, -d1], [0, y1, -d1]], null, [[0, 0], [6.5, 0], [6.5, long], [0, long]]);
  b.face([[x(d2), y2, -d2], [0, y2, -d2], [0, y1, -d1], [x(d1), y1, -d1]], null, [[0, 0], [6.5, 0], [6.5, long], [0, long]]);
  b.use(PAINT, KIND.peeled, { night: 0.1, tint: 0.5 }).face([[0.02, y2, -d2], [0.02, y0, -d0], [0.02, y1, -d1]]);
}

// The air-con boxes: their left edges and their feet. They stand on two shelves.
const BOXES = [...[14, 15, 16, 17].map((d) => [d, 4.62]), ...[14, 15, 16, 17.05, 18.1].map((d) => [d, 3.5])], SHELVES = [[13.9, 18, 4.62], [13.9, 19.1, 3.5]];

export function near(o) {
  if (o.plain) return;
  along(o, (s, at, d0, d1, i) => { if (i) for (const [d, y] of BOXES) aircon(s, at(d), y, { w: 0.86, z: y > LEDGE ? OUT : 0, near: true, foot: 0.4 }); });
}

// A small red shrine with a roof of its own. y: the ground.
function shrine({ b }, x, y) {
  const w = 0.76, top = y + 1.5, m = x + w / 2;
  b.use(0x8e2a20, KIND.paint, { night: 0.2 });
  b.box(x, x + 0.1, y - 0.1, top, 0, 0.5, 'xXZ').box(x + w - 0.1, x + w, y - 0.1, top, 0, 0.5, 'xXZ').box(x + 0.1, x + w - 0.1, y - 0.1, y + 0.62, 0, 0.46, 'YZ').box(x + 0.1, x + w - 0.1, top - 0.2, top, 0, 0.48, 'yZ');
  b.use(0x3a120d, 0, { night: 0.3, lit: 0.05 });
  strip(b, x + 0.1, x + w - 0.1, y + 0.6, top - 0.18, 0.06);
  b.use(0xc89a3a, KIND.gold, { night: 0.4 }).box(m - 0.12, m + 0.12, y + 0.86, y + 1.1, 0.1, 0.13, 'xXyYZ');
  b.use(0xa03326, KIND.clay, { night: 0.15 });
  b.face([[x - 0.1, top - 0.04, 0.62], [x + w + 0.1, top - 0.04, 0.62], [x + w + 0.04, top + 0.26, 0.2], [x - 0.04, top + 0.26, 0.2]]).face([[x + w + 0.04, top + 0.26, 0.2], [x + w + 0.1, top + 0.02, 0], [x - 0.1, top + 0.02, 0], [x - 0.04, top + 0.26, 0.2]]);
  b.use(0x7c251c, 0, { night: 0.2 }).face([[x - 0.1, top - 0.045, 0], [x + w + 0.1, top - 0.045, 0], [x + w + 0.1, top - 0.045, 0.62], [x - 0.1, top - 0.045, 0.62]]);
  for (const [p, k] of [[x - 0.1, 1], [x + w + 0.1, -1]]) { const end = [[p, top - 0.045, 0.62], [p + 0.06 * k, top + 0.26, 0.2], [p, top + 0.02, 0], [p, top - 0.045, 0]]; b.face(k > 0 ? end : [...end].reverse()); }
}
