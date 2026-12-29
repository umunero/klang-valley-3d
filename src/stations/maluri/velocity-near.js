// Sunway Velocity Mall, the way to it from the footway: the roof over the footway "To Sunway Velocity" (OpenStreetMap way 570476928, 224 m, covered=yes),
// the long escalator up to the bridge (way 1060208534, 34 m, 5.8 m up) and the covered bridge over Jalan Cheras (way 516646888). The map has the
// footway at the ground without a roof, the bridge as a bare slab with two piers, and the escalator not at all (docs/places/maluri.md).
// Looked at on 25 December 2026: Commons "SBK Line Maluri Walkway to Velocity 1" and "2" (the roof: flat, grey metal, on slim white columns, a lit
// underside), "Sunway Velocity staircase link bridge south maluri MRT.jpg" (the escalator: black handrails, a red side wall, a sloping grey roof)
// and Street View of September 2024 at the bridge (a grey deck with downlights, a red-orange edge). The sizes are by eye.

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat, front, mix } from '../../world/fronts.js';
import { board, nameOn, signpost } from '../parts.js';

export const boards = {
  // The arm of a signpost reads from its foot to its tip: the tip points the way.
  velocityTo: { text: 'Sunway Velocity Mall', ink: '#ffffff', back: '#c93a22', w: 480, h: 88, weight: 700 },
  velocityBridge: { text: 'Sunway Velocity Mall', ink: '#ffffff', back: '#c93a22', w: 800, h: 90, weight: 700 },
};

const RED = 0xd9482b, ROOF = 0x9da3a8, WHITE = 0xe9e7e2, DARK = 0x33383d, SILVER = 0xc7cbce, LAMP = 0xfff4dc;
// The bridge: from the door of the mall (north) to the landing (south), as in the map; its floor is 5.8 m over the ground.
const BRIDGE = [[1500.6, 3471.3], [1501.3, 3483.5], [1502, 3495.8], [1502.7, 3508], [1503.4, 3520.2], [1502.3, 3522.4]], LIFT = 5.8;
// The escalator: from the footway (low) to the bridge (high).
const FOOT = [1534.6, 3533.8], TOP = [1503.4, 3520.2];
// The footway from the foot of the escalator to the station, as in the map. West of the foot it goes on under the escalator and the bridge (open).
const FOOTWAY = [[1534.6, 3533.8], [1595.8, 3562.2], [1611.4, 3569.9], [1622.6, 3577.6], [1632.7, 3583.5], [1649.3, 3596], [1664, 3609], [1677.1, 3622], [1684.7, 3631.5]];

// The edge of a strip along a line of places [x, z, y]: o metres to the left of the way (met at the corners), h above the line.
function edge(line, o, h = 0) {
  const sides = line.slice(1).map((q, i) => front(line[i], q)), n = line.length;
  return line.map(([x, z, y], i) => {
    const a = sides[Math.max(0, i - 1)].out, c = sides[Math.min(n - 2, i)].out, k = Math.max(0.4, 1 + a[0] * c[0] + a[2] * c[2]);
    return [x + ((a[0] + c[0]) * o) / k, y + h, z + ((a[2] + c[2]) * o) / k];
  });
}

// A strip between two edges (left first). ribs: the folds of a metal sheet run along it.
function strip(b, left, right, to, ribs = false) {
  let s = 0;
  for (let i = 1; i < left.length; i++) {
    const long = Math.hypot(left[i][0] - left[i - 1][0], left[i][2] - left[i - 1][2]), wide = Math.hypot(left[i][0] - right[i][0], left[i][2] - right[i][2]);
    flat(b, [left[i - 1], left[i], right[i], right[i - 1]], to, ribs ? [[0, s], [0, s + long], [wide, s + long], [wide, s]] : null);
    s += long;
  }
}

// The side of a strip: from the edge down by `drop`, looking outwards (side: 1 left, -1 right).
function side(b, edgeLine, drop, side) {
  for (let i = 1; i < edgeLine.length; i++) {
    const w = front([edgeLine[i - 1][0], edgeLine[i - 1][2]], [edgeLine[i][0], edgeLine[i][2]]), out = w.out.map((v) => v * side);
    flat(b, [edgeLine[i - 1], edgeLine[i], [edgeLine[i][0], edgeLine[i][1] - drop, edgeLine[i][2]], [edgeLine[i - 1][0], edgeLine[i - 1][1] - drop, edgeLine[i - 1][2]]], out);
  }
}

// A slim square post, open at both ends.
const post = (b, x, z, y0, y1, r = 0.07) => b.tube([x, y0, z], [x, y1, z], r, r, 4, false);

// A flat roof over a way: a sheet of grey metal with a lit underside and a white edge, on slim white posts on both sides.
// line: [x, z, y] where y is the floor. half: half the width of the way. step: the distance of the posts along the way.
function roof(t, line, { half = 1.5, high = 2.9, step = 6, edgeColor = WHITE, deep = 0.2 } = {}) {
  const { b, plain } = t, over = half + 0.4;
  const top = edge(line, over, high), low = edge(line, -over, high);
  b.use(ROOF, KIND.ribs, { night: 0.1 });
  strip(b, top, low, UP, true);
  if (!plain) {
    b.use(0xf1f2f0, 0, { night: 0.5, lit: 0.3 });
    strip(b, top.map(([x, y, z]) => [x, y - 0.04, z]), low.map(([x, y, z]) => [x, y - 0.04, z]), DOWN);
    b.use(edgeColor, KIND.paint, { night: 0.5, lit: 0.04 });
    side(b, top, deep, 1);
    side(b, low, deep, -1);
  }
  // The posts, at the same distance along the whole line; and under the roof, half way between them, a lamp.
  b.use(WHITE, KIND.paint, { night: 0.5, lit: 0.04 });
  const lamps = [], put = (w, s, ay, cy) => {
    for (const o of [-half, half]) {
      const [px, , pz] = w.at(s, 0, o), gy = mix(ay, cy, s / w.long);
      post(b, px, pz, gy - 0.1, gy + high);
    }
    if (s - step / 2 > 0.8) lamps.push([w, s - step / 2, mix(ay, cy, (s - step / 2) / w.long) + high - 0.07]);
  };
  let next = 0, last;
  for (let i = 1; i < line.length; i++) {
    const [ax, az, ay] = line[i - 1], [cx, cz, cy] = line[i], w = front([ax, az], [cx, cz]);
    let s = next;
    while (s <= w.long + 0.01) { put(w, Math.min(s, w.long), ay, cy); s += step; }
    next = s - w.long;
    last = [w, ay, cy];
  }
  // A last post at the end, unless one stands close to it.
  if (step - next > step * 0.4) put(last[0], last[0].long, last[1], last[2]);
  if (!plain) {
    b.use(LAMP, 0, { glow: 0.9 });
    for (const [w, s, y] of lamps) if (s > 0.8) flat(b, [w.at(s - 0.7, y, -0.08), w.at(s + 0.7, y, -0.08), w.at(s + 0.7, y, 0.08), w.at(s - 0.7, y, 0.08)], DOWN);
  }
}

// The roof over the footway. Weak devices have it near the mall only.
function footway(t) {
  const way = FOOTWAY.map(([x, z]) => [x, z, t.ground(x, z)]);
  roof(t, t.plain ? way.slice(0, 3) : way, { step: t.plain ? 30 : 6 });
}

// The escalator: floor, red side walls, black handrails, and a sloping roof on posts. It is 2.2 m wide inside, as the link in shared/stations.js.
function escalator(t) {
  const { b, plain } = t, yA = t.ground(...FOOT), yB = t.ground(...TOP) + LIFT, w = front(FOOT, TOP), L = w.long;
  const p = (s, o, h) => { const q = w.at(s, 0, o); return [q[0], mix(yA, yB, s / L) + h, q[2]]; };
  const W = 1.1;
  // The floor with its steps (the folds run across), its underside and its sides.
  const floor = [p(0, -W, 0.03), p(L, -W, 0.03), p(L, W, 0.03), p(0, W, 0.03)];
  t.floor(floor);
  b.use(0x4a4e52, KIND.ribs, { night: 0.3 });
  flat(b, floor, UP, [[0, 0], [L, 0], [L, 2 * W], [0, 2 * W]]);
  b.use(DARK, KIND.paint, { night: 0.3 });
  flat(b, [p(0, -W, -0.5), p(L, -W, -0.5), p(L, W, -0.5), p(0, W, -0.5)], DOWN);
  for (const k of [-1, 1]) {
    // The red wall outside, the dark one inside, and the black handrail on top.
    b.use(RED, KIND.panel, { night: 0.4, lit: 0.04 });
    flat(b, [p(0, k * (W + 0.05), -0.5), p(L, k * (W + 0.05), -0.5), p(L, k * (W + 0.05), 1.0), p(0, k * (W + 0.05), 1.0)], w.out.map((v) => v * k));
    b.use(DARK, KIND.paint, { night: 0.3 });
    flat(b, [p(0, k * (W - 0.02), 0.03), p(L, k * (W - 0.02), 0.03), p(L, k * (W - 0.02), 1.0), p(0, k * (W - 0.02), 1.0)], w.out.map((v) => -v * k));
    flat(b, [p(0, k * (W + 0.05), 1.0), p(L, k * (W + 0.05), 1.0), p(L, k * (W - 0.02), 1.0), p(0, k * (W - 0.02), 1.0)], UP);
    if (!plain) b.use(0x15171a, KIND.paint, { night: 0.2 }).beam(p(0, k * (W + 0.01), 1.06), p(L, k * (W + 0.01), 1.06), 0.09, 0.06);
  }
  // The roof, parallel to the floor, 3.2 m over it, on posts every 6.8 m. A red edge at the lower end carries the name.
  const over = W + 0.45, high = 3.2, step = plain ? 34 : 6.8, n = Math.max(1, Math.round(L / step));
  b.use(ROOF, KIND.ribs, { night: 0.1 });
  flat(b, [p(0, -over, high), p(L, -over, high), p(L, over, high), p(0, over, high)], UP, [[0, 0], [L, 0], [L, 2 * over], [0, 2 * over]]);
  b.use(0xeef0ef, 0, { night: 0.5, lit: 0.12 });
  flat(b, [p(0, -over, high - 0.04), p(L, -over, high - 0.04), p(L, over, high - 0.04), p(0, over, high - 0.04)], DOWN);
  b.use(RED, KIND.paint, { night: 0.5, lit: 0.04 });
  for (const k of [-1, 1]) flat(b, [p(0, k * over, high - 0.25), p(L, k * over, high - 0.25), p(L, k * over, high), p(0, k * over, high)], w.out.map((v) => v * k));
  flat(b, [p(0, over, high - 0.25), p(0, -over, high - 0.25), p(0, -over, high + 0.55), p(0, over, high + 0.55)], w.along.map((v) => -v));
  // The reader stands at the foot and looks up the way, so his left is the left of the way.
  board(t, 'velocityTo', [p(-0.03, 1.3, high), p(-0.03, -1.3, high), p(-0.03, -1.3, high + 0.48), p(-0.03, 1.3, high + 0.48)]);
  b.use(WHITE, KIND.paint, { night: 0.5, lit: 0.04 });
  for (let k = 0; k <= n; k++) {
    for (const o of [-(W + 0.3), W + 0.3]) {
      const [x, y, z] = p((L * k) / n, o, 0);
      post(b, x, z, y - 0.5, y + high);
    }
  }
  // People get on at the foot. Where the floor is less than 2.5 m over the ground the red sides keep them from walking into it from the side.
  const reach = Math.min(L, (2.5 / (yB - yA)) * L), pieces = 4;
  for (let i = 0; i < pieces; i++) {
    for (const k of [-1, 1]) {
      const [x0, , z0] = p((reach * i) / pieces, k * (W + 0.05), 0), [x1, , z1] = p((reach * (i + 1)) / pieces, k * (W + 0.05), 0);
      t.wall(x0, z0, x1, z1, yA - 1, mix(yA, yB, (reach * (i + 1)) / pieces / L) + 1.1);
    }
  }
}

// The bridge: grey cladding under the floor, a silver screen on both sides, a roof with a red edge that carries the name on both sides.
function bridge(t) {
  const { b, plain } = t, line = BRIDGE.map(([x, z]) => [x, z, t.ground(x, z) + LIFT]);
  const half = 1.15;
  if (!plain) {
    b.use(0x8d9296, KIND.panel, { night: 0.3 });
    for (const k of [-1, 1]) side(b, edge(line, k * (half + 0.12), 0.05), 0.85, k);
  }
  b.use(SILVER, KIND.louver, { night: 0.4, lit: 0.03 });
  for (const k of [-1, 1]) side(b, edge(line, k * (half + 0.03), 1.15), 1.1, k);
  if (!plain) {
    b.use(DARK, KIND.paint, { night: 0.3 });
    for (const k of [-1, 1]) side(b, edge(line, k * (half - 0.04), 1.15), 1.1, -k);
  }
  roof(t, line, { half: half + 0.1, high: 3.1, step: plain ? 26 : 6.1, edgeColor: RED, deep: 0.8 });
  // The name, on the red edge, on both sides, in the middle of the bridge: the east side is read from the east.
  const [a, c] = [BRIDGE[1], BRIDGE[3]], y = (t.ground(...BRIDGE[2]) + LIFT) + 3.1 - 0.75;
  for (const k of [-1, 1]) {
    const from = edge([[...a, 0], [...c, 0]], k * (half + 0.62)).map(([x, , z]) => [x, z]);
    nameOn(t, 'velocityBridge', from[0], from[1], [BRIDGE[2][0] - k * 5, BRIDGE[2][1]], y, 6.1, 0.68, { s: 0.5, off: 0.06, color: RED });
  }
}

export function* velocityNear(t) {
  footway(t);
  yield;
  escalator(t);
  yield;
  bridge(t);
  yield;
  // A signpost where the footway starts, at the station: the arm points along the way (north-west).
  signpost(t, 1686.6, 3630, [['velocityTo', Math.atan2(-9.5, -7.6)]]);
}
