// The sides of the Proton Saga of 1990 from near by: the frames of its door windows, the strip below them, the plates that carry the mirrors, and the handles of chrome.
// All places were measured in photos of one restored car, see docs/handover/saga.md. They are those of the right side, [x, y]: x forward, y up. Only sagaskin.js loads this.
//
// Its doors are pressed in one piece with the frame of their window. That frame covers the pillar of the windscreen and the edge of the roof: the gap around a door runs along the rubber of the windscreen
// and below the roof, not beside the window.

import { CHROME, K, KNOWN, PAINT, SHADED, add, at, clamp01, cross, dot, mix, soft, sub, unit } from './carshapes.js';
import { Twin, flat, loft, moulding, panel, pebble, plane, rect, shrink, spline, turned } from './shaping.js';
import { MARKS, screens } from './sagatop.js';

const BLACK = { hex: 0x17181a, kind: K.vinyl }, BRIGHT = { hex: 0x525457, kind: K.vinyl }, WORN = { hex: 0x2a2c2f, kind: K.vinyl }, SKY = { hex: 0x45484c, kind: K.vinyl }; // the strip stands in the sun: its rubber is greyer than that of the windows
const CHANNEL = { hex: 0x2d2f32, kind: K.vinyl };
const BOWL = { hex: 0xb9bec2, kind: K.cast }, SLOT = { hex: 0x0c0d0e, kind: K.vinyl };

// ---------- the shape of the sides ----------

const SAGA = KNOWN.saga, tilted = (x, y) => y + SAGA.tilt * x;
// A table as a smooth curve: more places between those that were measured, and no corner at any of them
const smooth = (list, n = 6) => {
  const wide = list.slice(1).map((b, i) => b[0] - list[i][0]), steep = list.slice(1).map((b, i) => (b[1] - list[i][1]) / wide[i]), last = steep.length;
  const way = list.map((_, i) => (i === 0 ? steep[0] : i === last ? steep[last - 1] : (wide[i] * steep[i - 1] + wide[i - 1] * steep[i]) / (wide[i - 1] + wide[i])));
  return list.flatMap(([x, y], i) => (i ? Array.from({ length: n }, (_, k) => {
    const t = (k + 1) / n, [x0, y0] = list[i - 1], w = wide[i - 1];
    return [mix(x0, x, t), (2 * t ** 3 - 3 * t * t + 1) * y0 + (t ** 3 - 2 * t * t + t) * w * way[i - 1] + (3 * t * t - 2 * t ** 3) * y + (t ** 3 - t * t) * w * way[i]];
  }) : [[x, y]]));
};
// Half the width along the car: in front of the front door it gets narrower sooner than the car of the city
const WIDTH = smooth([...SAGA.width.filter(([x]) => x < 0.5), [0.53, 0.797], [0.7, 0.791], [0.85, 0.7865], [0.95, 0.781], [1.05, 0.7758], [1.2, 0.772], [1.3, 0.7715], [1.4, 0.769], ...SAGA.width.filter(([x]) => x > 1.5)]);
// All along the car runs a sharp fold, 4 cm above the strip of rubber. Down to it the sides lean out, right below it they go in by 7 mm, and in that hollow the strip stands upright. Further down they bend in more and more.
// The gap between the doors shows this shape in three photos, where one looks along the car. LEAN tells it as the table lean of the city's car does: the height, and the share of the full width.
// Above the belt the doors and the pillars are curved out: seen from the front and from behind their outline is a bow, not a straight line.
const SILL = 0.248, EDGE = 0.6045, SHOULDER = 0.86;
const LEAN = [
  ...smooth([[SILL, 0.895], [0.3, 0.9205], [0.335, 0.9396], [0.395, 0.9678], [0.455, 0.9856], [0.505, 0.9943], [0.575, 0.9972], [0.6005, 1.0046]]),
  ...smooth([[0.6085, 1.0054], [0.66, 0.9993], ...SAGA.lean.filter(([v]) => v > 0.7 && v < 0.9), [0.913, 0.902], [0.97, 0.8702], [1.03, 0.8409], [1.09, 0.8091], [1.15, 0.7703], [1.21, 0.7274], [1.27, 0.6816], [1.33, 0.6289], [1.37, 0.5705]]),
];
const fold = (x) => 0.6075 - 0.0211 * x + 0.0029 * x * x;
// It ends at the front wheel, and at the lamp behind
const gone = (x) => soft(1.05, 1.5, x) + soft(-1.78, -1.88, x);
// The table is told for the gap between the doors. Elsewhere the fold lies a little higher or lower: what is between it, the sill and the belt is stretched
const level = (x, y) => { const v = tilted(x, y), f = mix(tilted(x, fold(x)), EDGE, gone(x)); return v < f ? SILL + ((v - SILL) * (EDGE - SILL)) / (f - SILL) : v < SHOULDER ? EDGE + ((v - f) * (SHOULDER - EDGE)) / (SHOULDER - f) : v; };
// The gap beside the bonnet. Below it the front wing has a round shoulder
const SEAM = [[0.841, 0.831], [1.26, 0.799], [1.55, 0.7684], [1.76, 0.743], [1.831, 0.7305]], under = (x, y) => at(SEAM, x) - y;
const shoulder = (x, y) => 0.014 * at([[0.86, 0], [1, 1], [1.42, 1], [1.6, 0]], x) * clamp01(1 - under(x, y) / 0.018) ** 2;
// How much of the width is left: less at both ends of the roof, beside the bonnet, and there
const roof = (x, y) => at([[-1.4, 0.03], [-1.28, 0.0413], [-1.13, 0.0553], [-0.98, 0.0607], [-0.88, 0.0636], [-0.7, 0.045], [-0.5, 0.025], [-0.24, 0.006], [-0.05, 0], [0.25, 0.01]], x) * clamp01((y - 0.88) / 0.42);
const ahead = (x, y) => at([[1.1, 0], [1.6, 0.031], [1.91, 0.034]], x) * soft(0.52, 0.765, y), share = (x, y) => 1 - roof(x, y) - ahead(x, y) - shoulder(x, y);
// Where the fold is gone the sides have the shape of the city's car
const PLAIN = smooth(SAGA.lean), pinch = (x, y) => 1 - (share(x, y) * mix(at(LEAN, level(x, y)), at(PLAIN, tilted(x, y)), gone(x))) / at(LEAN, level(x, y));
export const BENDS = [0.335, 0.395, 0.455, 0.505, 0.575, 0.6005, 0.6085, 0.66, 0.718, 0.778, 0.818];
// The front wing is also cut on its round shoulder: 18 and 9 mm below the gap beside the bonnet
const wing = [...BENDS, ...[0.018, 0.009].map((d) => [([x, y]) => -under(x, y), -d])];
const PILLAR = [0.875, 0.93, 0.985, 1.04, 1.095, 1.15, 1.205, 1.26];
// Which way the side looks. The paint is made of flat pieces from bend to bend, and its light goes evenly from one bend to the next. A place between two bends gets the light that those pieces have there
const steep = (list) => [SILL, ...BENDS, ...PILLAR, 1.315, 1.36].map((v) => [v, (at(list, v + 0.005) - at(list, v - 0.005)) / 0.01]), [FOLDED, EVEN] = [LEAN, PLAIN].map(steep);
const asked = new Map(); // every corner is asked for by all the pieces around it
export const look = ([x, y]) => {
  const place = `${x} ${y}`, known = asked.get(place);
  if (known) return known;
  const D = 0.005, v = level(x, y), t = tilted(x, y), g = gone(x), slope = (f) => (f(D) - f(-D)) / (2 * D), out = (a) => at(WIDTH, a) * share(a, y) * mix(at(LEAN, level(a, y)), at(PLAIN, tilted(a, y)), gone(a));
  const up = slope((d) => share(x, y + d)) * mix(at(LEAN, v), at(PLAIN, t), g) + share(x, y) * mix(at(FOLDED, v) * slope((d) => level(x, y + d)), at(EVEN, t), g);
  const way = unit([-slope((d) => out(x + d)), -up * at(WIDTH, x), 1]);
  asked.set(place, way);
  return way;
};

// ---------- where the doors end ----------

// The frame around each window: [x, y] where the paint ends, and [x, y] where the glass begins, from its lower front corner up and back
const FRONT = [
  [0.65, 0.8665, 0.627, 0.8665], [0.648, 0.983, 0.627, 0.972], [0.509, 1.0915, 0.4976, 1.0763], [0.4306, 1.1515, 0.418, 1.1347], [0.352, 1.2085, 0.3395, 1.1905], [0.2734, 1.2616, 0.2605, 1.2405], [0.2342, 1.2844, 0.2255, 1.2658],
  [0.195, 1.2998, 0.189, 1.2785], [0.156, 1.3066, 0.154, 1.2815], [0.0783, 1.31, 0.077, 1.2861], [-0.0384, 1.3144, -0.0389, 1.2922], [-0.2151, 1.318, -0.1875, 1.295], [-0.184, 1.1225, -0.1557, 1.1229], [-0.1568, 0.9686, -0.1367, 0.9689], [-0.1432, 0.8905, -0.1255, 0.8905],
];
const REAR = [
  [-0.2181, 0.8925, -0.2405, 0.8925], [-0.2272, 0.9676, -0.2496, 0.9673], [-0.246, 1.1216, -0.2688, 1.1213], [-0.2652, 1.32, -0.2885, 1.295], [-0.5, 1.3212, -0.5, 1.296], [-0.716, 1.318, -0.705, 1.2934], [-0.733, 1.3145, -0.7175, 1.2918], [-0.744, 1.304, -0.727, 1.284],
  [-0.757, 1.2903, -0.7425, 1.2705], [-0.8139, 1.2425, -0.7985, 1.2236], [-0.9271, 1.1383, -0.9108, 1.1208], [-1.01, 1.056, -0.987, 1.044], [-1.0381, 1.0294, -1.011, 1.02], [-1.0523, 1.0137, -1.0222, 1.0065], [-1.0675, 0.9866, -1.0308, 0.9871], [-1.0706, 0.9634, -1.0342, 0.9639],
  [-1.0662, 0.9404, -1.0271, 0.9409], [-1.059, 0.9213, -1.0183, 0.9218],
];
// The places of a frame, with two more between those of each bend: [from, to]. A bend goes on as it lies in the straight pieces before and behind it: so far as its own places are apart
const round = (frame, ...bends) => bends.reverse().reduce((list, [from, to]) => {
  const next = (a, b, c) => { const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); return a && a.map((v, i) => mix(list[b][i], v, Math.min(1, far(list[b], list[c]) / far(list[b], a)))); };
  const first = next(list[from - 1], from, from + 1), last = next(list[to + 1], to, to - 1), all = [...(first ? [first] : []), ...list.slice(from, to + 1), ...(last ? [last] : [])];
  return [...list.slice(0, from), ...spline(all, 3).slice(first ? 3 : 0, last ? -3 : undefined), ...list.slice(to + 1)];
}, frame);
// The hole in the paint: a little larger than the glass that one sees, so its edge and the rim of the glass lie under the frame
// Where three places lie on one line the middle one is left out
const straight = (a, b, c) => Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) < 0.0013 * Math.hypot(c[0] - a[0], c[1] - a[1]);
const RUBBER = 0.018, more = (list) => list.flatMap((q, i) => { const p = list[i - 1], n = p && p[1] > 0.86 && q[1] > 0.86 ? Math.ceil(Math.abs(q[1] - p[1]) / 0.09) : 1; return [...Array.from({ length: n - 1 }, (_, k) => p.map((v, j) => mix(v, q[j], (k + 1) / n))), q]; });
const hole = (frame) => shrink(frame.map((r) => r.slice(2)).filter((p, i, all) => !i || i === all.length - 1 || !straight(all[i - 1], p, all[i + 1])), -RUBBER - 0.0015).map((p) => [...p, 2]);
const HOLES = [FRONT, REAR].map((frame) => more(hole(frame)));
// The strip below the windows: x, its lower and its upper edge
const BELT = [[-1.14, 0.8973, 0.9246], [-1.0735, 0.8953, 0.9226], [-0.9574, 0.8935, 0.9169], [-0.7639, 0.8885, 0.9112], [-0.609, 0.883, 0.9061], [-0.4543, 0.8779, 0.9009], [-0.2995, 0.8724, 0.895], [-0.2028, 0.868, 0.8929], [-0.0869, 0.8673, 0.8903], [0.0871, 0.8616, 0.8851], [0.2418, 0.8549, 0.8795], [0.3965, 0.8494, 0.874], [0.5511, 0.8438, 0.868], [0.66, 0.8391, 0.8662]];
const [LOW, HIGH] = [1, 2].map((k) => (x) => at(BELT.map((r) => [r[0], r[k]]), x));
// The gap behind the rear door, from the belt up to the roof, and the crease that runs beside it
const upward = (t) => [mix(-1.1385, -0.8155, t), mix(0.997, 1.297, t)]; // its straight part, to where the row -0.81 of the ribbon ends, and over the edge of the roof. The real one bulges 3 mm there: each bend in it would be a small step in the drawn line
const BEHIND = [...spline([[-1.1465, 0.898], [-1.1536, 0.9195], [-1.161, 0.947], [-1.1613, 0.9615], [-1.1548, 0.976], upward(0), upward(0.061)], 3).slice(0, -3), ...[0.17, 0.33, 0.5, 0.67, 0.83].map(upward)];
// The same gap from the belt down: straight to the fold, there it turns round to the front, and after 13 cm down again beside the wheel
const AFTER = [...spline([[-1.1318, 0.8395], [-1.1017, 0.7629], [-1.0859, 0.7246], [-1.0525, 0.6479], [-1.0462, 0.633], [-1.0402, 0.6268], [-1.03, 0.6239], [-0.9903, 0.6218], [-0.913, 0.6198], [-0.8937, 0.6174], [-0.8742, 0.6099], [-0.8548, 0.6005], [-0.8354, 0.5873], [-0.8159, 0.5682], [-0.7964, 0.5452], [-0.7768, 0.5125], [-0.7572, 0.4662], [-0.7396, 0.4175], [-0.7179, 0.336]], 1), [-0.703, 0.309]];
const CREASE = [[-1.1364, 0.9185], [-1.144, 0.936], [-1.1475, 0.9546], [-1.1465, 0.9635], [-1.1384, 0.9745], [-1.1186, 0.9935], [-1.0411, 1.0694], [-0.9284, 1.1758], [-0.815, 1.2763], [-0.7885, 1.299], [-0.7771, 1.3085], [-0.7617, 1.3143], [-0.735, 1.3158], [-0.712, 1.3195]];
// The bead of rubber on that crease. It comes up beside the end of the strip below the window
const BEAD = spline([[-1.1427, 0.8985], [-1.144, 0.911], [-1.146, 0.926], [-1.1478, 0.941], [-1.1482, 0.9546], ...CREASE.slice(3)], 3);

// What the net of the body gets from here in place of the numbers of the city's car, see sagaskin.js
//   eaves: the upper edges of both doors, from the front corner to the gap between them, and on to the corner behind. In front of the rear window and behind the windscreen it is the outer edge of the roof, column 3 of the ribbon.
const ROOF = 3, SIDE = 6;
// Where the rows beside both windows end: [x, y, z] at the rubber, and [x, y] on the side
const BESIDE = new Map([
  [0.9, [0.818, 0.906, 0.683, 0.8165, 0.9035]], [0.836, [0.751, 0.9533, 0.6705, 0.735, 0.947]], [0.7, [0.6171, 1.0478, 0.6377, 0.6, 1.044]], [0.532, [0.462, 1.1621, 0.5835, 0.445, 1.1535]], [0.385, [0.3205, 1.2606, 0.522, 0.305, 1.254]],
  [-1.055, [-1.0058, 1.2655, 0.5085, -0.975, 1.2156]], [-1.195, [-1.1474, 1.1665, 0.5563, -1.095, 1.1122]], [-1.359, [-1.3126, 1.051, 0.6066, -1.175, 1.0369]], [MARKS.low, [-1.407, 0.985, 0.629, -1.39, 0.96]],
]);
// The round corner between such an edge and the side is pulled to the place where the way on from the roof, or from the glass, meets the way up from the side: so nothing sticks out there. fall: how much the first of both falls on its way out.
const wideAt = (x, y) => at(WIDTH, x) * share(x, y) * at(LEAN, level(x, y));
const bend = ([ex, ey, ez], [sx, sy], fall) => { const over = wideAt(ex, ey), low = wideAt(sx, sy), t = Math.min(0.9, Math.max(0.02, (over - ez) / (Math.hypot(ex - sx, ey - sy) / fall + over - low))); return [mix(ex, sx, t), mix(ey, sy, t), mix(over, low, t)]; };
// The wide pillar behind is a flat panel that comes in towards the rear window, from a soft line 4 to 8 cm behind the gap of the door on. Beside the rubber it folds over within 2 cm, and it ends on the shoulder of the wing.
const isPanel = (x) => x <= -0.87 && x > -1.44;
const folded = ([ex, ey, ez], [sx, sy]) => { const down = (sx - ex) * 0.572 + (ey - sy) * 0.82, [t, u] = [0.0023, 0.0108].map((d) => Math.sqrt(d / down)); return { corner: [ex, ey, ez + (0.0085 - (wideAt(sx, sy) - ez) * t * t) / (2 * t * (1 - t))], shares: [t, u] }; };
const endsOf = (r) => { const [ex, ey, ez, sx, sy] = BESIDE.get(r[0]) ?? [...r.slice(2, 5), ...r.slice(6, 8)]; return [[ex, ey, ez], [sx, sy]]; };
export const upTo = (ribbon) => ribbon.map((r) => { const [x, y] = r, [e, s] = endsOf(r); return [x, y, ...e, r[5], ...s, ...(isPanel(x) ? folded(e, s).corner : x <= 0.7 && x >= -0.81 ? bend(e, s, x > 0.34 ? 0.2 : 0.11) : []), ...r.slice(8)]; });
export const sharesOf = (ribbon) => ribbon.filter((r) => isPanel(r[0])).map((r) => [r[0], ...folded(...endsOf(r)).shares]);
export const DOORS = {
  look, width: WIDTH, lean: LEAN, level, pinch, bends: BENDS, wing,
  doors: [SAGA.doors[0], [[-0.1775, 0.872], ...SAGA.doors[1].slice(1)], [BEHIND[0], ...AFTER]], post: [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((t) => [mix(-0.1775, -0.2395, t), mix(0.872, 1.3262, t)]),
  windows: HOLES, rubber: [0.022, RUBBER], tight: true, screens, pillar: PILLAR, corner: [[0.764, 0.8395], [0.7255, 0.912], [...HOLES[0][1].slice(0, 2)], [...HOLES[0][0].slice(0, 2)]], bar: [[-0.683, 0.9], [-0.663, 0.9], [-0.644, 1.297], [-0.664, 1.297]],
  // Its straight part is bent in by up to 1 cm for the cut into triangles, see cut() in carshapes.js: else the paint of the door goes the short way from one end to the other, up to 1 cm under its own edge
  behind: BEHIND, bowed: (x) => 0.3 * (x + 1.1613) * (x + 0.7985),
  eaves: ({ rows, rim, begin, foot, head, rear }) => {
    const across = (r) => rows[r].slice(ROOF, SIDE), edge = rows.map((r) => r[ROOF]);
    return [[rim[begin], rim[foot], ...across(foot).reverse(), ...edge.slice(foot + 1, head), ...across(head), rim[head]], [rim[head], ...across(head).reverse(), ...edge.slice(head + 1, rear - 1), ...across(rear - 1), rim[rear - 1], rim[rear]]];
  },
};

// ---------- the frames of the windows ----------

// Across the frame: so far in from the paint and so high, then for the rest of its width a share of that. A dark line, a bright one, and black rubber down to the glass.
const LINES = [[0, -0.0015], [0.0003, 0.0012], [0.0034, 0.0014], [0.0043, 0.0031], [0.0072, 0.0038], [0.0099, 0.0029], [0.0113, 0.001]], REST = [[0.22, 0.002], [0.6, 0.0009], [1, -0.0062]];
const framed = (i) => (i > 1 && i < 5 ? BRIGHT : BLACK);

// A place on the side of the car, so far out from its skin
const skinOf = (side) => (x, y, h = 0) => {
  const D = 0.012, o = side([x, y]), n = unit(cross(unit(sub(side([x + D, y]), side([x - D, y]))), unit(sub(side([x, y + D]), side([x, y - D])))));
  return add(o, n, n[2] < 0 ? -h : h);
};

function frames({ out, on, BONE }) {
  [round(FRONT, [5, 8]), round(REAR, [5, 8], [11, 17])].map(more).forEach((frame, k) => {
    const rim = frame.map((r) => r.slice(0, 2)), pane = frame.map((r) => r.slice(2)), first = LINES.map(([d]) => shrink(rim, d)), last = first.at(-1);
    // Both ends go on down behind the strip
    const rings = frame.map((_, i) => [...LINES.map(([, h], q) => [...first[q][i], h]), ...REST.map(([t, h]) => [mix(last[i][0], pane[i][0], t), mix(last[i][1], pane[i][1], t), h])]);
    const ends = [0, frame.length - 1].map((i) => rings[i].map(([x, , h]) => [x, HIGH(x) + 0.0015, h]));
    const down = (ring) => ring.map(([x, y, h]) => [x, y - 0.012, h]);
    const all = [down(ends[0]), ends[0], ...rings.slice(1, -1), ends[1], down(ends[1])];
    loft(new Twin(out, BONE.door + k * 2, BONE.door + 1 + k * 2), BLACK, all.map((ring) => ring.map(([x, y, h]) => on(x, y, h))), { closed: false, out: [0, 0.4, 0.9], of: (_, i) => framed(i) });
  });
  // The upright in the rear window: rubber on both sides of a bright bar
  const pen = new Twin(out, BONE.door + 2, BONE.door + 3), across = [[-0.0132, -0.0064], [-0.0124, 0.0006], [-0.009, 0.0018], [-0.0052, 0.001], [-0.0044, 0.0026], [0, 0.0034], [0.0044, 0.0026], [0.0052, 0.001], [0.009, 0.0018], [0.0124, 0.0006], [0.0132, -0.0064]];
  loft(pen, BLACK, [0.892, 0.96, 1.03, 1.1, 1.17, 1.235, 1.299].map((y) => across.map(([d, h]) => on(-0.6703 + (y - 0.9614) * 0.048 + d, y, h))), { closed: false, out: [0, 0.4, 0.9], of: (_, i) => (i > 3 && i < 6 ? BRIGHT : BLACK) });
}

// ---------- the strip below them, and the lines behind them ----------

// From below to above, as shares of its height: round and black, then a slope that looks up at the sky, and down to the glass
const STRIP = [[0, -0.002], [0, 0.0032], [0.07, 0.0052], [0.25, 0.006], [0.48, 0.0054], [0.63, 0.004], [0.67, 0.0042], [0.77, 0.0038], [0.87, 0.0024], [0.9, 0.0004], [1.03, -0.0066]];
function belt({ out, on, BONE }) {
  for (const [door, from, to] of [[0, -0.1695, 0.66], [2, -1.1402, -0.182]]) {
    const xs = [from, ...BELT.map((r) => r[0]).filter((x) => x > from + 0.03 && x < to - 0.03), to], pen = new Twin(out, BONE.door + door, BONE.door + 1 + door);
    const places = xs.map((x) => { const o = on(x, LOW(x)), up = unit(sub(on(x, HIGH(x)), o)), n = unit(sub(on(x, (LOW(x) + HIGH(x)) / 2, 0.01), on(x, (LOW(x) + HIGH(x)) / 2))); return { o, up, out: n }; });
    moulding(pen, WORN, places, (i) => STRIP.map(([v, h]) => [v * (HIGH(xs[i]) - LOW(xs[i])), h]), { of: (_, i) => (i > 4 && i < 8 ? SKY : i > 7 ? BLACK : WORN), ends: door ? [0.0015, 0.0015] : [0.0015, 0], skin: on });
  }
}
// A crease in the paint: a flat line on it, darker than the paint. wide: at each share of its way. The paint is made of flat pieces: the line gets a place wherever it goes over the edge of one.
function along(on, curve) {
  const fine = curve.flatMap((p, i) => { const q = curve[i + 1]; if (!q) return [p]; const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.003); return Array.from({ length: n }, (_, k) => [mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]); }), at3 = fine.map(([x, y]) => on(x, y));
  const need = (a, b) => { let far = 0.00025, k = 0; const w = unit(sub(at3[b], at3[a])); for (let i = a + 1; i < b; i++) { const v = sub(at3[i], at3[a]), d = Math.hypot(...cross(v, w)); if (d > far) [far, k] = [d, i]; } return k ? [...need(a, k), ...need(k, b).slice(1)] : [a, b]; };
  const kept = need(0, fine.length - 1), places = kept.map((i) => fine[i]), share = kept.map((i) => i / (fine.length - 1));
  const way = (i) => { const [a, b] = [places[Math.max(0, i - 1)], places[Math.min(places.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  return { places, share, way };
}
function line(pen, on, curve, wide, dark) {
  const { places, share, way } = along(on, curve);
  pen.out.dim = () => dark;
  loft(pen, SHADED, places.map(([x, y], i) => [-1, 0, 1].map((s) => { const [u, v] = way(i), d = (s * wide(share[i])) / 2; return on(x + u * d, y + v * d, 0.0007); })), { closed: false, out: [0, 0.3, 0.9] });
}

// The gap behind the rear door beside its window, once more on the paint: each half on its own part, as wide as the painted line. That one has a small step at each bend, and it gets narrower where a piece does not touch the gap
function seam({ out, on, BONE }) {
  const { places, way } = along(on, [...BEHIND, upward(1), upward(1.09)]);
  // Both halves overlap a little, or there would be a row of light dots between them. That of the door ends where the dark channel begins.
  for (const [pen, s, wide] of [[new Twin(out, BONE.door + 2, BONE.door + 3), -1, 0.0022], [new Twin(out, BONE.body, BONE.body), 1, 0.0024]]) {
    const rows = places.map(([x, y], i) => { const [u, v] = way(i); return [-0.0004, wide].map((d) => { const q = [x + u * d * s, y + v * d * s]; return { p: on(...q, 0.0009), n: look(q), m: [-0.0004 - (s < 0 ? 1 : 1.35) * Math.max(0, d), y] }; }); });
    for (let i = 1; i < rows.length; i++) { const four = [rows[i - 1][0], rows[i - 1][1], rows[i][1], rows[i][0]], list = s > 0 ? four.reverse() : four; pen.face(PAINT, list.map((c) => c.p), list.map((c) => c.n), list.map((c) => c.m)); }
  }
}

// Between that gap and the bead on the frame of the door lies a dark channel, from the strip up to the roof. Beside the bead one sees a hair of paint, down to where both meet
const PAINTED = 0.0075;
function channel(pen, on) {
  const { places } = along(on, [...BEHIND, upward(1)]);
  const beside = ([x, y]) => BEAD.slice(1).map((b, i) => { const a = BEAD[i], w = [b[0] - a[0], b[1] - a[1]], t = clamp01(((x - a[0]) * w[0] + (y - a[1]) * w[1]) / (w[0] ** 2 + w[1] ** 2)); return [a[0] + w[0] * t, a[1] + w[1] * t]; }).reduce((p, q) => (Math.hypot(q[0] - x, q[1] - y) < Math.hypot(p[0] - x, p[1] - y) ? q : p));
  pen.out.dim = () => 0.2;
  loft(pen, CHANNEL, places.map((p) => { const q = beside(p), far = Math.hypot(q[0] - p[0], q[1] - p[1]), from = Math.min(0.5, 0.0018 / far), end = mix(from, 1 - Math.min(0.7, (PAINTED * soft(0.915, 0.945, p[1])) / far), soft(-0.815, -0.9, p[0])); return [0, 0.5, 1].map((t) => on(mix(p[0], q[0], mix(from, end, t)), mix(p[1], q[1], mix(from, end, t)), 0.0005)); }), { closed: false, out: [0, 0.3, 0.9] });
}
// The bead: half round. Above the window it gets lower and narrower, until it is only a crease
const ROUND = [[-1, -0.0008], [-0.93, 0.0014], [-0.65, 0.0031], [-0.23, 0.0039], [0.23, 0.0039], [0.65, 0.0031], [0.93, 0.0014], [1, -0.0008]];
function bead(pen, on) {
  const { places, share, way } = along(on, BEAD);
  pen.out.dim = () => 0.12;
  const ring = (i, high = 1) => { const [x, y] = places[i], [u, v] = way(i), k = mix(1, 0.5, soft(0.6, 0.85, share[i])) * soft(1.01, 0.95, share[i]); return ROUND.map(([a, h]) => on(x + u * a * 0.004 * k, y + v * a * 0.004 * k, h > 0 ? mix(-0.0008, h * k, high) : h)); };
  loft(pen, BLACK, [ring(0, 0), ...places.map((_, i) => ring(i))], { closed: false, out: [0, 0.3, 0.9] });
}

// ---------- the plates of the mirrors ----------

const PLATE = [[0.6265, 0.9986], [0.6656, 0.9695], [0.7, 0.9395], [0.7205, 0.9215], [0.7345, 0.9075], [0.7478, 0.8895], [0.758, 0.8715], [0.7655, 0.8525], [0.7688, 0.8425], [0.7683, 0.8372], [0.7635, 0.8352], [0.633, 0.8405]];
const plates = ({ out, on, BONE }) => pebble(new Twin(out, BONE.door, BONE.door + 1), BLACK, on, PLATE, [[0, -0.002], [0, 0.0016], [0.0012, 0.0034], [0.0035, 0.0044]]);

// ---------- the handles ----------

// A round frame of chrome, a flap of chrome in its upper half, and below that a bowl for the fingers. at: its middle. lean: how much it sinks towards the front.
const GRIPS = [{ door: 2, at: [-0.9215, 0.8172], lean: -0.0497 }, { door: 0, at: [-0.0282, 0.7892], lean: -0.0565 }], LOCK = [-0.08, 0.716];
const OUTER = panel(-0.075, 0.075, -0.0373, 0.0373, 0.0142), inner = (d) => panel(d - 0.0608, 0.0608 - d, d - 0.0262, 0.0226 - d, Math.max(0.0015, 0.0095 - d), { top: Math.max(0.0015, 0.006 - d) }), INNER = inner(0);
const SWELL = [[0, 0.002], [0.03, 0.0056], [0.16, 0.0088], [0.42, 0.0104], [0.7, 0.0098], [0.9, 0.0074], [1, 0.0044]]; // from the outer to the inner edge of the frame
const FLAP = [[0.0206, 0.004], [0.0206, 0.0078], [0.0196, 0.0104], [0.0168, 0.0122], [0.0118, 0.0132], [0.0062, 0.0134], [0.0008, 0.0128], [-0.0028, 0.0114], [-0.0046, 0.0088], [-0.005, 0.0062], [-0.0036, 0.004]], FLAP_ENDS = [[-0.0574, 0], [-0.0572, 0.62], [-0.0556, 0.9], [-0.0525, 1], [0.0525, 1], [0.0556, 0.9], [0.0572, 0.62], [0.0574, 0]];
function handles({ out, side, BONE }) {
  const place = ([x, y], lean) => { const o = side([x, y]); return plane(o, sub(side([x + 0.05, y + lean * 0.05]), side([x - 0.05, y - lean * 0.05])), sub(side([x, y + 0.03]), side([x, y - 0.03]))); };
  for (const { door, at: middle, lean } of GRIPS) {
    const on = place(middle, lean), twin = new Twin(out, BONE.door + door, BONE.door + 1 + door), ring = (t, h) => OUTER.map(([u, v], i) => on(mix(u, INNER[i][0], t), mix(v, INNER[i][1], t), h));
    // A thin line of rubber lies around it
    out.dim = () => 0;
    loft(twin, CHROME, [OUTER.map(([u, v]) => on(u * 1.032, v * 1.075 - 0.0004, -0.001)), OUTER.map(([u, v]) => on(u * 1.026, v * 1.06 - 0.0004, 0.001)), ...SWELL.map(([t, h]) => ring(t, h))], { out: on.out, of: (r) => (r < 2 ? BLACK : CHROME) });
    // The bowl. It is drawn 4 mm deep, but it has the directions of one that goes 16 mm in: the door behind it has no hole
    const deep = Object.create(twin, { face: { value: (mat, pts, n, uv) => twin.face(mat, pts.map((p) => { const far = dot(sub(p, on(0, 0)), on.out); return add(p, on.out, far > 0.0044 ? 0 : 0.0044 + (far - 0.0044) * 0.24 - far); }), n, uv) } });
    const up = unit(sub(on(0, 1), on(0, 0)));
    out.dim = (p) => { const v = dot(sub(p, on(0, 0)), up); return 0.3 + 0.68 * soft(-0.0245, -0.0135, v); }; // below the flap it is dark
    const floor = [[0, 0.0044], [0.0008, 0.0005], [0.0028, -0.005], [0.0062, -0.0094], [0.0105, -0.0115], [0.0155, -0.012]].map(([d, h]) => inner(d).map(([u, v]) => on(u, v, h)));
    loft(deep, BOWL, [...floor, INNER.map(([u]) => on(clamp01((u + 0.045) / 0.09) * 0.09 - 0.045, -0.0018, -0.012))], { out: on.out });
    // Black gaps at both sides of the flap and above it, then the flap itself: one round section, with round ends
    out.dim = () => 0;
    flat(twin, SLOT, on, 0.0047, rect(-0.0604, 0.0604, -0.0035, 0.0222));
    loft(twin, CHROME, FLAP_ENDS.map(([u, k]) => FLAP.map(([v, h]) => on(u, 0.0078 + (v - 0.0078) * mix(1, k, 0.4), 0.004 + (h - 0.004) * k))), { closed: false, out: on.out });
  }
  const lock = place(LOCK, 0), twin = new Twin(out, BONE.door, BONE.door + 1);
  turned(twin, CHROME, lock(0, 0, -0.003), lock.out, [[0, 0.0116], [0.0046, 0.0116], [0.0064, 0.0108], [0.007, 0.0092], [0.0066, 0.0078], [0.0066, 0]], 18, 0);
  flat(twin, SLOT, lock, 0.0038, rect(-0.0007, 0.0007, -0.0045, 0.0045));
}

export function sides({ out, side, BONE, paint }) {
  const on = skinOf(side), all = { out, on, side, BONE };
  out.dim = () => 0;
  frames(all);
  belt(all);
  plates(all);
  const [fore, rear] = [0, 2].map((k) => new Twin(out, BONE.door + k, BONE.door + 1 + k));
  // The gap between the doors beside their windows: each door has its half of it
  for (const [pen, d] of [[fore, 0.0012], [rear, -0.0012]]) line(pen, on, [[-0.1804, 0.8935], [-0.2395, 1.3262]].map(([x, y]) => [x + d, y]), () => 0.0024, 1);
  channel(rear, on);
  bead(rear, on);
  seam(all);
  handles(all);
  out.dim = paint;
}
