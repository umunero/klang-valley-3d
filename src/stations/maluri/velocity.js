// Sunway Velocity Mall: every wall except the north-west one (that one is built in cochrane/street.js), the round "drum" at the corner of Jalan
// Cheras with its name, the hotel tower, and the way up to the mall from the footway (velocity-near.js). Looked at on 25 December 2026: Street View
// of May 2024 (Jalan Cheras, the long south wall; the hotel tower), of September 2024 (the bridge and the stair tower) and of December 2017 (the
// drum), and the photos of Wikimedia Commons in "Category:Sunway Velocity Mall" ("Exterior of SVM", "Jalan Cheras Kuala Lumpur 1", "Sunway
// velocity 10", "Sunway Velocity Mall.jpg"). What they show: a long podium of 6 floors along Jalan Cheras, covered with large panels in orange,
// yellow, red-orange, white and pale blue-grey, cut in slanted shapes, over a dark ground floor, with a ribbon of blue windows and a red-orange
// edge at the top. At the east end a round building like a pumpkin with bands of orange-red metal and windows, a dome and a silver crown with the
// name; a blue glass round part beside it. Behind the west end of the podium the hotel tower.

import { KIND } from '../../world/build.js';
import { UP, area, flat, front, mix, sheet } from '../../world/fronts.js';
import { board, nameOn } from '../parts.js';
import { boards as near } from './velocity-near.js';
import { wrap } from './wrap.js';

// The outline of the mall as the city has it (OpenStreetMap way 458630896, 25 December 2026), 44 corners [x, z], not repeated at the end.
export const RING = [[1401.1, 3273.4], [1439.5, 3332.6], [1465.7, 3315.5], [1481.5, 3339.6], [1455.8, 3355.8], [1459.4, 3361.4], [1439.7, 3373.9], [1451.2, 3392],
  [1468, 3381.4], [1472.4, 3388.2], [1452.1, 3401.6], [1468, 3426.8], [1491.6, 3412.7], [1497.5, 3422], [1524.7, 3404.8], [1544.3, 3434], [1546.1, 3437.2],
  [1547.1, 3440.8], [1547.2, 3444], [1546.9, 3446.7], [1545.8, 3449.9], [1544, 3452.3], [1535.2, 3453.3], [1534.8, 3457.5], [1534.2, 3459.4], [1532.4, 3462.7],
  [1529.8, 3465.2], [1528.2, 3466.1], [1526.3, 3466.8], [1522.3, 3467.5], [1518, 3467.2], [1515.8, 3466.6], [1512, 3464.8], [1500.6, 3471.3], [1488, 3472.2],
  [1486.1, 3474.6], [1324.7, 3399.3], [1320.1, 3395.6], [1317.6, 3390.8], [1316.9, 3385], [1318.3, 3379.6], [1320.6, 3372.7], [1318.2, 3369.1], [1357.5, 3301.7]];

// How high the podium is. The map says 22 m; the photos show 6 floors (the ribbon of windows under the red edge is the 6th). By eye: 31.5 m.
// The city's own box of 22 m stays inside the skin and is not seen, so the entry in shared/stations.js needs no `tall`.
export const TALL = 31.5;

// The edges of the outline that other parts build: the north-west wall is Cochrane's (cochrane/street.js), the glass cylinder, the connector and the
// drum are made here with their own code.
const NORTH_WEST = [42, 43], CYLINDER = [15, 16, 17, 18, 19, 20], CONNECTOR = 21, DRUM = [22, 23, 24, 25, 26, 27, 28, 29, 30, 31];
const SKIP = new Set([...NORTH_WEST, ...CYLINDER, CONNECTOR, ...DRUM]);

// The same colours as Cochrane's wall of the same mall (PATCHES and FEW in cochrane/street.js), so that both parts agree.
const WHITE = 0xe9e7e2, ORANGE = 0xf08a4b, YELLOW = 0xf6c244, BLUE = 0xc3ccd6, CORAL = 0xe9714f, RED = 0xd9482b;
const PATCHES = [WHITE, WHITE, ORANGE, YELLOW, BLUE, WHITE, CORAL, BLUE, YELLOW, WHITE];
const FEW = [ORANGE, WHITE, YELLOW, BLUE, WHITE, CORAL, YELLOW, BLUE];

export const boards = {
  ...near,
  // The name, in plain letters, on the long wall, on the crown of the round part and on the hotel.
  velocityName: { text: 'Sunway Velocity Mall', ink: '#2b2d31', back: '#eceae5', w: 800, h: 90, weight: 700 },
  velocityHotel: { text: 'Sunway Velocity Hotel', ink: '#f4f1ea', back: '#c93a22', w: 800, h: 90, weight: 700 },
  velocityCrown: { w: 360, h: 300, paint(g, w, h) {
    g.fillStyle = '#e9ecee';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c5282f';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 54px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
    g.fillText('SUNWAY', w / 2, h * 0.28);
    let size = 62;
    g.font = `800 ${size}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
    while (g.measureText('VELOCITY').width > w - 24 && size > 20) g.font = `800 ${(size -= 2)}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
    g.fillText('VELOCITY', w / 2, h * 0.62);
    g.fillRect(w * 0.12, h * 0.86, w * 0.76, 5);
  } },
};

// The ground is not level: 42.4 m at the south-east, 44.6 m at the west end (the city's own model, 25 December 2026).
const footOf = (t) => Math.min(...RING.map(([x, z]) => t.ground(x, z))) - 0.3;

// Big slanted shapes on the long south wall: [from, to along the base, where the top is, how high, colour]. Triangles with a flat foot, as on the
// photos. Metres from the east end of the wall (the corner at the drum) to the west.
const SHAPES = [
  [4, 30, 12, 17, YELLOW], [34, 58, 52, 20, ORANGE], [62, 78, 74, 14, CORAL], [84, 112, 92, 19, YELLOW], [118, 136, 128, 21, CORAL],
  [140, 166, 150, 16, ORANGE],
];

export function* velocity(t) {
  const { b, plain } = t, y = footOf(t), top = y + TALL;
  const color = plain ? (n) => FEW[n % FEW.length] : (n) => PATCHES[(n * 3 + (n >> 1)) % PATCHES.length];
  wrap(t, RING, y, plain ? [
    { to: y + 5.4, color: 0x353a40, kind: KIND.paint, night: 0.5, lit: 0.05, glow: 0.2 },
    { to: y + 28.5, color, kind: KIND.panel, night: 0.3, lit: 0.03 },
    { to: top, color: RED, kind: KIND.paint, night: 0.5, lit: 0.04, out: 0.35 },
  ] : [
    { to: y + 5.4, color: 0x353a40, kind: KIND.paint, night: 0.5, lit: 0.05, glow: 0.2 },
    { to: y + 6.3, color: 0xd5d8da, kind: KIND.paint, night: 0.4, out: 0.45 },
    { to: y + 27.5, color, kind: KIND.panel, night: 0.3, lit: 0.03 },
    { to: y + 30.3, color: 0x4a6785, kind: KIND.tower, night: 0.85, lit: 0.06 },
    { to: top, color: RED, kind: KIND.paint, night: 0.5, lit: 0.04, out: 0.35 },
  ], { panel: 5.4, off: 0.5, skip: (i) => SKIP.has(i) });
  yield;
  // The roof, so that the top is closed whatever the city's own box does.
  b.use(0x9a9fa3, KIND.concrete, { night: 0.1 });
  area(b, RING, top + 0.06, UP);
  yield;
  shapes(t, y);
  yield;
  nameOn(t, 'velocityName', RING[35], RING[36], [1420, 3380], y + 8.2, 18, 2, { s: 0.2, off: 0.8, color: 0x2b2d31 });
  yield;
  yield* drum(t, y);
  yield* cylinder(t, y);
  yield* hotel(t, y, top);
}

// The slanted shapes: flat pieces a little in front of the panels, on the south wall.
function shapes(t, y) {
  const { b, plain } = t, w = front(RING[35], RING[36]), foot = y + 6.3;
  for (const [s0, s1, s2, h, hex] of SHAPES.slice(0, plain ? 3 : SHAPES.length)) {
    b.use(hex, KIND.panel, { night: 0.3, lit: 0.03 });
    flat(b, [w.at(s0, foot, 0.62), w.at(s1, foot, 0.62), w.at(s2, foot + h, 0.62)], w.out);
  }
  // A few strips that lean the other way, in the pale blue-grey.
  if (!plain) {
    b.use(BLUE, KIND.panel, { night: 0.3, lit: 0.03 });
    for (const [s, h] of [[22, 21], [70, 17], [124, 22]]) flat(b, [w.at(s, foot, 0.66), w.at(s + 5, foot, 0.66), w.at(s + 12, foot + h, 0.66), w.at(s + 7, foot + h, 0.66)], w.out);
  }
}

// The round building at the corner: a pumpkin of orange-red bands and windows on a glass base, a dome, a silver crown with the name. Centre and
// radius from a circle through the corners of the map (OpenStreetMap, error 0.3 m: centre 1521.3, 3453.7, radius 14.1); the sizes of the rest are
// by eye from the photos. The city's own wall (22 m, radius 14.1) stands inside, so the skin is 0.5 m or more in front of it.
const CENTRE = [1521.3, 3453.7], R = 14.1, FOOT = 4.9, DOME = 21, CROWN = 31.2;
const radius = (h) => {
  if (h <= FOOT) return R + 0.5;
  if (h <= DOME) return R + 0.6 + 0.9 * Math.sin((Math.PI * (h - FOOT)) / (DOME - FOOT));
  return 5.4 + (R + 0.6 - 5.4) * Math.sqrt(Math.max(0, 1 - ((h - DOME) / (CROWN - DOME)) ** 2));
};
// Bands from the bottom: [from, to, colour, what, pieces high]. Orange-red metal, and between the metal dark windows. The dome gets lighter.
const BANDS = [
  [4.9, 8.4, 0xd9472b, 'metal', 2], [8.4, 10, 0x2f4458, 'glass', 1], [10, 13.4, 0xd94a2b, 'metal', 2], [13.4, 15, 0x2f4458, 'glass', 1], [15, 18.4, 0xdb552c, 'metal', 2],
  [18.4, 20, 0x2f4458, 'glass', 1], [20, 24, 0xe0612d, 'metal', 2], [24, 27, 0xe8742f, 'metal', 2], [27, 29.3, 0xef8838, 'metal', 2], [29.3, CROWN, 0xf59a44, 'metal', 2],
];

function* drum(t, y) {
  const { b, plain } = t, [cx, cz] = CENTRE, steps = plain ? 10 : 24, deg = Math.PI / 180;
  // A strip round the drum from angle a0 to a1 (the angle runs from east towards south), from the height h0 to h1.
  const around = (a0, a1, h0, h1, rows) => {
    const n = Math.max(1, Math.round((steps * Math.abs(a1 - a0)) / (Math.PI * 2)));
    sheet(b, n, plain ? Math.max(1, rows - 1) : rows, (u, v) => {
      const h = mix(h0, h1, v), a = mix(a0, a1, u), r = radius(h);
      return [cx + Math.cos(a) * r, y + h, cz + Math.sin(a) * r];
    }, (u) => { const a = mix(a0, a1, u); return [Math.cos(a), 0.25, Math.sin(a)]; }, (u, v) => [mix(a0, a1, u) * R, mix(h0, h1, v)]);
  };
  // The outside of the mall is the arc from east to south-west; the rest of the drum is inside the podium.
  const south = [-6 * deg, 136 * deg];
  b.use(0x3f5f7c, KIND.glass, { night: 0.9, lit: 0.08, glow: 0.04 });
  around(south[0], south[1], 0, FOOT, 1);
  yield;
  for (const [h0, h1, hex, what, rows] of BANDS) {
    // Below the roof of the podium only the side that faces the street is seen; the dome stands free.
    const arc = h0 >= DOME + 3 ? [0, Math.PI * 2] : south;
    if (plain && what === 'glass') continue;
    if (what === 'glass') b.use(hex, KIND.glass, { night: 0.95, lit: 0.1, glow: 0.05 });
    else b.use(hex, plain || h0 >= DOME ? KIND.paint : KIND.ribs, { night: 0.9, lit: 0.04 });
    around(arc[0], arc[1], h0, h1, rows);
  }
  yield;
  // The crown: a silver drum with the name on its sides, and a rim under it.
  const crown = plain ? 6 : 8, cr = 5.2, c0 = CROWN, c1 = CROWN + 5.2, angle = (k) => (k / crown) * Math.PI * 2;
  const at = (k, r, h) => [cx + Math.cos(angle(k)) * r, y + h, cz + Math.sin(angle(k)) * r];
  b.use(0xaeb3b7, KIND.steel, { night: 0.5 });
  for (let k = 0; k < crown; k++) flat(b, [at(k, 5.5, c0), at(k + 1, 5.5, c0), at(k + 1, 5.5, c0 + 0.5), at(k, 5.5, c0 + 0.5)], [Math.cos(angle(k + 0.5)), 0, Math.sin(angle(k + 0.5))]);
  b.use(0xdfe3e6, KIND.panel, { night: 0.6, lit: 0.1 });
  for (let k = 0; k < crown; k++) flat(b, [at(k, cr, c0 + 0.5), at(k + 1, cr, c0 + 0.5), at(k + 1, cr, c1), at(k, cr, c1)], [Math.cos(angle(k + 0.5)), 0, Math.sin(angle(k + 0.5))]);
  flat(b, Array.from({ length: crown }, (_, k) => at(k, cr, c1)), UP);
  // The name on the sides. Seen from outside the angle grows from the right to the left, so the left corner is the later one.
  for (let k = 0; k < crown; k++) {
    if (plain && k % 2) continue;
    const p = (kk, h) => at(kk, cr + 0.05, h);
    board(t, 'velocityCrown', [p(k + 1, c0 + 0.7), p(k, c0 + 0.7), p(k, c1 - 0.2), p(k + 1, c1 - 0.2)]);
  }
  yield;
}

// The round glass part east of the drum (centre 1532.3, 3443.1 and radius 15 from the corners of the map, error 0.1 m) and the short wall between
// the two: dark ground floor, blue glass, a pale edge. Lower than the podium.
const LOW = 24.4;
function* cylinder(t, y) {
  const { b, plain } = t, cx = 1532.3, cz = 3443.1, r = 15, deg = Math.PI / 180, a0 = -37.2 * deg, a1 = 38.2 * deg, n = plain ? 3 : 6;
  const at = (a, h, o = 0) => [cx + Math.cos(a) * (r + 0.5 + o), y + h, cz + Math.sin(a) * (r + 0.5 + o)];
  const rows = [[0, 5.4, 0x353a40, KIND.paint, 0.5, 0.2], [5.4, 22.5, 0x4f7096, plain ? KIND.glass : KIND.tower, 0.9, 0], [22.5, LOW, 0xd5d8da, KIND.paint, 0.4, 0]];
  for (const [h0, h1, hex, kind, night, glow] of rows) {
    b.use(hex, kind, { night, lit: 0.06, glow });
    sheet(b, n, 1, (u, v) => at(mix(a0, a1, u), mix(h0, h1, v), h0 > 22 ? 0.2 : 0), (u) => [Math.cos(mix(a0, a1, u)), 0, Math.sin(mix(a0, a1, u))], (u, v) => [mix(a0, a1, u) * r, mix(h0, h1, v)]);
  }
  // The roof of this part, up to the podium behind it.
  b.use(0x9a9fa3, KIND.concrete, { night: 0.1 });
  const roof = [[cx, cz], ...Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(mix(a0, a1, i / n)) * (r + 0.7), cz + Math.sin(mix(a0, a1, i / n)) * (r + 0.7)])];
  for (let i = 1; i < roof.length - 1; i++) flat(b, [roof[0], roof[i], roof[i + 1]].map(([x, z]) => [x, y + LOW + 0.05, z]), UP);
  // The short wall between this part and the drum (edge 21 of the outline), with the same skin.
  wrap(t, RING, y, [
    { to: y + 5.4, color: 0x353a40, kind: KIND.paint, night: 0.5, lit: 0.05, glow: 0.2 },
    { to: y + 22.5, color: 0x4f7096, kind: plain ? KIND.glass : KIND.tower, night: 0.9, lit: 0.06 },
    { to: y + LOW, color: 0xd5d8da, kind: KIND.paint, night: 0.4, out: 0.2 },
  ], { panel: 9, off: 0.5, skip: (i) => i !== CONNECTOR });
  yield;
}

// The hotel tower, "Sunway Velocity Hotel": behind the west end of the podium, set back 38 m from the south wall. Its place was worked out from
// two photos of Street View (May 2024, from 1331, 3440 and from 1406, 3474; error some 10 m), the size and the height are by eye: 34 m by 18 m,
// 60 m over the podium. Window rows, a red-orange top with the name on the south face. It is not in the map.
const HOTEL = [1373, 3380], LONG = 17, DEEP = 9, HEIGHT = 60, TURN = [0.906, 0.423];
function* hotel(t, y, top) {
  const { b } = t, [cx, cz] = HOTEL, [ux, uz] = TURN, [vx, vz] = [-uz, ux];
  const ring = [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([i, j]) => [cx + ux * LONG * i + vx * DEEP * j, cz + uz * LONG * i + vz * DEEP * j]);
  wrap(t, ring, top, [
    { to: top + HEIGHT - 4.5, color: 0xd3d6d8, kind: KIND.tower, night: 0.4, lit: 0.04 },
    { to: top + HEIGHT - 1.2, color: 0x39414a, kind: KIND.louver, night: 0.3, lit: 0.03 },
    { to: top + HEIGHT, color: RED, kind: KIND.paint, night: 0.7, lit: 0.06, out: 0.4 },
  ], { panel: 50, off: 0.1 });
  b.use(0x9a9fa3, KIND.concrete, { night: 0.1 });
  flat(b, ring.map(([x, z]) => [x, top + HEIGHT + 0.05, z]), UP);
  yield;
  // Which of the walls looks south: the one whose outward direction has the largest z.
  const sides = ring.map((p, i) => front(p, ring[(i + 1) % 4]));
  const best = sides.reduce((m, w, i) => (w.out[2] > sides[m].out[2] ? i : m), 0);
  nameOn(t, 'velocityHotel', ring[best], ring[(best + 1) % 4], [cx, cz], top + HEIGHT - 4.2, 12, 1.3, { s: 0.5, off: 0.6, color: 0xf4f1ea });
}

export { velocityNear } from './velocity-near.js';
