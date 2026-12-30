// The footbridges at Bukit Bintang: from the monorail station to Lot 10 and over Jalan Sultan Ismail to Sungei Wang.
// Parts, each with its own look, after Street View from the street (May and June 2024) and on the bridges (August 2025). The letters are
// those of chapter 6 of docs/handover/bukitbintang.md and of docs/places/bukitbintang.md; `look` is the name in LOOKS below:
//   hall, door (A)  station to platform B: cream steel with one slanted bar to a field, grey panels below, a flat roof of grey ribbed metal with a pale edge
//   level (I)       the level bridge from the east hall into Lot 10: wide, white ceiling, a green frame at the end
//   up (C)          from platform B up to Lot 10: white sides, a round roof, 13 steps, the landing, then two narrow flights with a block between
//   over (D)        over the street: a round roof of cream plastic in pieces, low walls with two pipes, a green band with the name of the station
//   ramp, link (E)  beside the street up to the west hall: white-cream beams, a nearly flat peach roof, blue columns, the lift
//   sungei (F)      the last part: dark steel with leaning posts and a wide roof like two wings, up to the door of Sungei Wang. Below it the stairs
//                   to the lower door (`mallStairs`) and a painting of our own on the old house beside them (`mural`)
// The map gives the places. The general concrete shape is left out there (`steel` and `own` in shared/stations.js), its walls to walk against stay.
// Heights: the hall is 6.4 m over the street here, platform B too, the bridge over the street 5.8 (in reality 7.9, 6.7 and 6.1).

import { KIND } from '../../world/build.js';
import { DOWN, UP, back, flat, front, mix } from '../../world/fronts.js';
import { board, boardAcross, standing } from '../parts.js';
import { bar, rod } from './helpers.js';

const LAMP = 0xfff4dc, CREAM = 0xe6d3b8, TOP = 0xc9b596;

// The pictures of this place's fronts, painted into the second sheet of the station (`pictures` in the file of the station).
export const PICTURES = {
  // A painting of our own on the white foot wall of the old house beside Sungei Wang: big faces in red, blue, orange and white strokes.
  bridgeMural: { w: 256, h: 112, paint(g, w, h) {
    g.fillStyle = '#f3f1ea';
    g.fillRect(0, 0, w, h);
    g.lineCap = 'round';
    const faces = [[0.11, 0.55, 0.17, '#d6362b'], [0.32, 0.45, 0.2, '#2c63b8'], [0.54, 0.54, 0.17, '#ee8a2c'], [0.75, 0.45, 0.21, '#2c63b8'], [0.93, 0.56, 0.12, '#d6362b']];
    faces.forEach(([x, y, r, color], i) => {
      const cx = w * x, cy = h * y, rx = h * r * 0.78, ry = h * r * 1.3;
      g.lineWidth = h * 0.045;
      g.strokeStyle = color;
      g.fillStyle = i === 3 ? '#ffffff' : '#faf8f2';
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      // Eyes, a nose and a mouth in strokes of another colour; the fourth face has a white mask and the second has glasses.
      g.strokeStyle = ['#2c63b8', '#ee8a2c', '#d6362b', '#2a9a5a', '#2c63b8'][i];
      g.lineWidth = h * 0.03;
      for (const k of [-1, 1]) {
        g.beginPath();
        if (i === 1) g.arc(cx + k * rx * 0.42, cy - ry * 0.18, rx * 0.26, 0, Math.PI * 2);
        else g.ellipse(cx + k * rx * 0.42, cy - ry * 0.18, rx * 0.17, ry * 0.07, 0, 0, Math.PI * 2);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(cx, cy - ry * 0.1);
      g.lineTo(cx - rx * 0.1, cy + ry * 0.2);
      g.lineTo(cx + rx * 0.08, cy + ry * 0.22);
      g.moveTo(cx - rx * 0.35, cy + ry * 0.5);
      g.quadraticCurveTo(cx, cy + ry * (i === 2 ? 0.74 : 0.6), cx + rx * 0.35, cy + ry * 0.5);
      g.stroke();
      if (i === 3) {
        g.fillStyle = 'rgba(255,255,255,0.9)';
        g.fillRect(cx - rx * 0.9, cy - ry * 0.4, rx * 1.8, ry * 0.5);
        g.fillStyle = '#1b1d20';
        for (const k of [-1, 1]) g.fillRect(cx + k * rx * 0.42 - rx * 0.18, cy - ry * 0.2, rx * 0.36, ry * 0.05);
      }
    });
    // Splashes of colour between them.
    [[0.21, 0.82, '#ee8a2c'], [0.44, 0.84, '#d6362b'], [0.64, 0.16, '#2c63b8'], [0.86, 0.85, '#ee8a2c'], [0.02, 0.2, '#2c63b8']].forEach(([x, y, color]) => {
      g.fillStyle = color;
      g.beginPath();
      g.ellipse(w * x, h * y, h * 0.05, h * 0.03, 0.6, 0, Math.PI * 2);
      g.fill();
    });
  } },
};

// line: [x, z, metres above the ground]. They are the `links` in shared/stations.js and lines of the map, and a test compares them.
// trim: how much of the roof is missing at the beginning and at the end, where another one goes on.
// stairs: which pieces of the line (from 0) are steps. flat: from x to x the roof is low and flat.
export const BRIDGES = [
  { name: 'hall', look: 'lot10', line: [[8.9, 1307.7, 6.4], [6.7, 1313.5, 6.4], [9.2, 1323, 6.4], [11.7, 1332.6, 6.4], [14.2, 1342.2, 6.4]], trim: [0, -1.6] },
  { name: 'door', look: 'lot10', line: [[2.7, 1322.66, 6.57], [9.2, 1323, 6.4]], trim: [0.4, 1.7] },
  { name: 'level', look: 'hall', line: [[8.9, 1307.7, 6.4], [14.9, 1306, 6.4]], trim: [0.3, 0] },
  { name: 'up', look: 'steps', line: [[14.2, 1342.2, 6.4], [15.4, 1341.65, 6.4], [19.3, 1339.9, 8.5], [22.1, 1338.65, 8.5], [27.4, 1336.3, 11.1]], stairs: [1, 3], trim: [1.7, 0.3] },
  { name: 'over', look: 'cross', line: [[14.2, 1342.2, 6.4], [10.7, 1343.75, 6.4], [9.4, 1344.33, 5.8], [4.5, 1346.5, 5.8], [0, 1348.5, 5.8], [-5.2, 1350.8, 5.8], [-14.8, 1355.1, 5.8]], stairs: [1], flat: [-5, 4], trim: [1.7, 1.2] },
  { name: 'ramp', look: 'west', line: [[-25.2, 1323.7, 6.1], [-23.45, 1328.95, 6.0], [-21.7, 1334.2, 5.8], [-18.3, 1344.7, 5.8], [-14.8, 1355.1, 5.8]], trim: [0, 1.9] },
  { name: 'link', look: 'west', line: [[-13.74, 1327.83, 6.35], [-16.6, 1328.73, 6.35], [-23.45, 1328.95, 6.0]], trim: [0.3, 0] },
  { name: 'sungei', look: 'sungei', line: [[-14.8, 1355.1, 5.8], [-21.6, 1359.1, 5.8], [-30.1, 1366.8, 5.8]], trim: [-1.2, 0.3] },
];
const by = (name) => BRIDGES.find((q) => q.name === name);
// Columns the map does not have: [x, z, thickness, colour].
// The one in the planted strip is where it was measured (0.3, 1347.7) since the road of the Lot 10 side lies where it really is (shared/stations.js, `roads`).
export const PIERS = [[-20.2, 1338.8, 0.34, 0x414f7c], [0.3, 1347.7, 0.45, 0xb9b6ae], [19.6, 1339.85, 0.45, 0xc9c7c0]];
// From the end of a rail to the wall of the station: [x, z], [x, z], metres above the ground. The last two close the west end of the wide bridge, on both sides of the way that goes on
// from it: from its rail to that of the next bridge.
const GAPS = [[[-14.12, 1326.61], [-14.22, 1326.3], 6.35], [[-13.36, 1329.05], [-13.26, 1329.36], 6.35], [[3.2, 1321.56], [2.1, 1321.5], 6.5], [[10.15, 1310.67], [9.93, 1308.71], 6.4], [[8.03, 1304.62], [7.67, 1307.23], 6.4]];

const LOOKS = {
  lot10: { half: 1.32, floor: 0xa89f90, steel: 0xcdbfae, girder: 0xcdbfae, below: 0x6d6b72, every: 2 },
  hall: { half: 3.2, floor: 0x9c9a96, steel: 0x0e6b45, girder: 0xe4e6e2, below: 0xdcdcd6, every: 3.2 },
  steps: { half: 1.32, floor: 0xd8cdb6, steel: 0xeeeeea, girder: 0xeeeeea, below: 0x6e6962, every: 2.6 },
  cross: { half: 1.32, floor: 0xb8976f, steel: 0x9a8a72, girder: 0xc9c5bc, below: 0x6e6962, every: 2.6 },
  west: { half: 1.32, floor: 0xb8976f, steel: 0xcfc9ba, girder: 0xcfc9ba, below: 0x6e6962, every: 3.2 },
  sungei: { half: 1.32, floor: 0xb9a88f, steel: 0x5f5d59, girder: 0x575551, below: 0x55585c, every: 3.6 },
};

const reach = (x, z, [ax, az], [bx, bz]) => {
  const dx = bx - ax, dz = bz - az, s = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * s, z - az - dz * s);
};

// The straight pieces of a bridge. p(s, o, h): s metres along, o to the side, h above the floor.
function pieces(t, bridge) {
  const others = BRIDGES.filter((q) => q !== bridge).map((q) => q.line), { line } = bridge, half = LOOKS[bridge.look].half;
  return line.slice(1).map((to, i) => {
    const from = line[i], w = front(from, to), y0 = t.ground(from[0], from[1]) + from[2], y1 = t.ground(to[0], to[1]) + to[2];
    const p = (s, o, h) => { const q = w.at(s, 0, o); return [q[0], mix(y0, y1, s / w.long) + h, q[2]]; };
    // Where the sides are closed: not where another bridge joins, and not inside a bend.
    const sides = [-1, 1].map((k) => {
      const runs = [], n = Math.ceil(w.long / 0.2);
      let start = -1;
      for (let j = 0; j <= n + 1; j++) {
        const s = Math.min(j, n) * (w.long / n), [x, , z] = p(s, k * half, 0);
        const free = j <= n && !others.some((l) => l.slice(1).some((q, m) => reach(x, z, l[m], q) < (half > 2 ? 2.2 : 1.25))) && !line.slice(1).some((q, m) => m !== i && reach(x, z, line[m], q) < half - 0.05);
        if (free && start < 0) start = s;
        if (!free && start >= 0) {
          const end = Math.max(0, j - 1) * (w.long / n);
          if (end - start > 0.4) runs.push([start, end]);
          start = -1;
        }
      }
      return { k, runs };
    });
    return { w, p, sides, i, first: i === 0, last: i === line.length - 2, stair: !!bridge.stairs?.includes(i), y0, y1, from, to };
  });
}

// Evenly spaced places in a run, both ends included.
const spots = ([from, to], every) => { const n = Math.max(1, Math.round((to - from) / every)); return Array.from({ length: n + 1 }, (_, i) => mix(from, to, i / n)); };

// A roof from an outline across the bridge: [o, h] from one side to the other. Seen from above and from below.
function roof(b, { w, p }, from, to, ring, top, under) {
  for (let i = 1; i < ring.length; i++) {
    const [q, r] = [ring[i - 1], ring[i]], c = [p(from, ...q), p(to, ...q), p(to, ...r), p(from, ...r)], uv = [[from, i], [to, i], [to, i + 1], [from, i + 1]];
    const n = [w.out[0] * (q[1] - r[1]), r[0] - q[0], w.out[2] * (q[1] - r[1])];
    b.use(...top);
    flat(b, c, n, uv);
    b.use(...under);
    flat(b, c.map(([x, y, z]) => [x, y - 0.04, z]), back(n), uv);
  }
}

const ARCH = (n, lift = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [-Math.cos(a) * 1.95, 1.62 + lift + Math.sin(a) * 1.28]; });
const FLAT = [[-1.95, 2.12], [1.95, 2.12]];

// The along-the-bridge place of a place with this x, on a straight piece that runs mostly east or west.
const along = ({ w, p }, x) => { const [x0] = p(0, 0, 0), [x1] = p(w.long, 0, 0); return Math.abs(x1 - x0) < 0.5 ? NaN : ((x - x0) / (x1 - x0)) * w.long; };

// What is seen from the street and from far away: the floor, the steel that carries it, posts, roofs, columns.
export function* bridges(t) {
  const { b, plain } = t;
  for (const [number, bridge] of BRIDGES.entries()) {
    yield;
    const L = LOOKS[bridge.look], up = 0.02 + number * 0.004, out = L.half + 0.16;
    for (const s of pieces(t, bridge)) {
      const { w, p, sides, first, last, stair } = s, a = first ? 0 : -0.5, e = last ? w.long : w.long + 0.5;
      // The floor, a little higher than that of the map, which is not seen. Steps are drawn as steps, up close.
      if (stair && !plain) {
        t.floor([p(0, -out, 0), p(w.long, -out, 0), p(w.long, out, 0), p(0, out, 0)]);
        steps(t, bridge, s, L);
      } else {
        // It reaches into the next piece, but not over the steps of a stair: there it ends with a low edge.
        const flight = (i) => !plain && !!bridge.stairs?.includes(i), c = flight(s.i - 1) ? 0 : a, d = flight(s.i + 1) ? w.long : e;
        const deck = [p(c, -out, up), p(d, -out, up), p(d, out, up), p(c, out, up)];
        t.floor(deck);
        b.use(L.floor, KIND.tile, { night: 0.65 });
        flat(b, deck, UP, [[c, 0], [d, 0], [d, out * 2], [c, out * 2]]);
        for (const [q, k] of [[0, -1], [w.long, 1]]) if (flight(s.i + k)) flat(b, [p(q, -out, -0.05), p(q, out, -0.05), p(q, out, up), p(q, -out, up)], w.along.map((v) => v * k));
      }
      b.use(L.below, KIND.ribs, { night: 0.35 });
      flat(b, [p(a, -out, -0.22), p(e, -out, -0.22), p(e, out, -0.22), p(a, out, -0.22)], DOWN, [[0, a], [0, e], [out * 2, e], [out * 2, a]]);
      // Two long beams of steel, with a lip below and above.
      for (const { k, runs } of sides) {
        for (const [from, to] of runs) {
          const f = from < 0.3 ? a * 0.5 : from, g = to > w.long - 0.3 ? mix(w.long, e, 0.5) : to;
          b.use(L.girder, KIND.paint, { night: 0.35 });
          // Its top and its underside lie inside the two lips, where there are lips. Weak devices have no lips: of the top only
          // 6 cm would show beside the floor, so it is left out.
          bar(b, p(f, k * out, -0.24), p(g, k * out, -0.24), 0.12, 0.6, plain ? 'u' : 'ud');
          if (!plain) for (const h of [-0.55, 0.05]) bar(b, p(f, k * (out + 0.06), h), p(g, k * (out + 0.06), h), 0.26, 0.06);
        }
      }
      // Beams across, below the floor.
      if (!plain) {
        b.use(L.girder, KIND.paint, { night: 0.25 });
        for (const q of spots([0.6, w.long - 0.6], 3.4)) bar(b, p(q, -out, -0.34), p(q, out, -0.34), 0.12, 0.24, 'u'); // the floor lies on them
      }
      const from = first ? bridge.trim[0] : -0.3, to = last ? w.long - bridge.trim[1] : w.long + 0.3;
      ROOFS[bridge.look](t, s, L, from, to, bridge);
      // Long lamps under the roof.
      b.use(LAMP, 0, { glow: 0.9 });
      const lampAt = { lot10: 2.72, hall: 2.95, steps: 2.6, cross: 2.7, west: 2.5, sungei: 2.62 }[bridge.look];
      for (let q = from + 1.6; q < to - 1.4; q += plain ? 7 : 4.6) for (const o of bridge.look === 'hall' ? [-1.6, 1.6] : [0]) flat(b, [p(q, o - 0.09, lampAt), p(q + 1.3, o - 0.09, lampAt), p(q + 1.3, o + 0.09, lampAt), p(q, o + 0.09, lampAt)], DOWN);
    }
  }
  yield;
  for (const [x, z, r, color] of PIERS) {
    const y = t.ground(x, z), top = y + 5.8 - 0.46;
    b.use(color, r < 0.4 ? KIND.paint : KIND.concrete, { night: 0.25 }).tube([x, y - 0.4, z], [x, top - 0.5, z], r, r, plain ? 6 : 12, false);
    const beam = r < 0.4 ? [[x - 1.5, top - 0.27, z + 0.46], [x + 1.5, top - 0.27, z - 0.46]] : [[x - 0.6, top - 0.27, z - 1.35], [x + 0.6, top - 0.27, z + 1.35]];
    b.beam(...beam, 0.8, 0.54);
  }
  ends(t);
  lift(t);
  mallStairs(t);
  mural(t);
}

// The stairs from the street to the lower door of Sungei Wang, under the bridge: 4 m wide, dark, 12 steps up 2 m and a landing before a door
// with a brown frame. They lead into the mall, not up to the bridge (the ramp of the map there is gone, see `drop` in shared/stations.js).
// The line is the same as the two `links` there. The wall of the map stands 3.8 m behind the door, so the door sits in a little box.
const MALL = { foot: [-23.1, 1357.24], top: [-26.88, 1360.2], door: [-29.09, 1361.93], wall: [-32.08, 1364.27], half: 2, rail: 0.95 };

function mallStairs(t) {
  const { b, plain } = t, { foot, top, door, wall, half, rail } = MALL;
  // Everything stands 7 cm above the floor that the map code keeps for walking, so that the two never fight for the same pixels (weak devices
  // have a coarse depth). The steps are 0.15 m wider than the stairs, to go under the walls at the sides.
  const y0 = t.ground(foot[0], foot[1]), nudge = 0.07, rise = t.ground(top[0], top[1]) + 2 - y0, run = Math.hypot(top[0] - foot[0], top[1] - foot[1]);
  const land = Math.hypot(door[0] - top[0], door[1] - top[1]), deep = Math.hypot(wall[0] - door[0], wall[1] - door[1]), end = run + land;
  // The ground under the first step and under the door: the parapets reach down to it.
  const g0 = 0, g1 = t.ground(door[0], door[1]) - y0, low = (a) => mix(g0, g1, Math.min(1, a / end)) - 0.4;
  standing(t, foot[0], y0 + nudge, foot[1], Math.atan2(top[1] - foot[1], top[0] - foot[0]), (o) => {
    // The steps and the landing. Weak devices get a plain slope.
    const slope = [[0, 0, -half - 0.15], [run, rise, -half - 0.15], [run, rise, half + 0.15], [0, 0, half + 0.15]];
    o.floor(slope);
    o.floor([[run, rise, -half - 0.15], [end, rise, -half - 0.15], [end, rise, half + 0.15], [run, rise, half + 0.15]]);
    if (plain) {
      b.use(0x2e3034, KIND.concrete, { night: 0.5 });
      flat(b, slope, UP, [[0, 0], [run, 0], [run, half * 2 + 0.3], [0, half * 2 + 0.3]]);
    } else b.use(0x3c3f44, KIND.tile, { night: 0.5 }).steps(0, run, 0, rise, -half - 0.15, half + 0.15, 0.17);
    b.box(0.003, 0.3, low(0), 0.1, -half - 0.15, half + 0.15, 'x'); // down to the ground, because of these 7 cm; a little behind the first step, or a slit shows between them
    b.use(0x4a4d52, KIND.tile, { night: 0.5 }).box(run, end, rise - 0.4, rise, -half - 0.15, half + 0.15, 'Y');
    // Low walls of dark panels on both sides, going up with the steps, with a steel rail on top.
    for (const k of [-1, 1]) {
      const ri = k * half, ro = k * (half + 0.2), edge = [[0, low(0)], [end, low(end)], [end, rise + rail], [run, rise + rail], [0, rail]];
      b.use(0x4c4f54, KIND.panel, { night: 0.4 });
      flat(b, edge.map(([a, h]) => [a, h, ro]), [0, 0, k]);
      flat(b, edge.map(([a, h]) => [a, h, ri]), [0, 0, -k]);
      flat(b, [[0, rail, ro], [run, rise + rail, ro], [run, rise + rail, ri], [0, rail, ri]], UP);
      flat(b, [[run, rise + rail, ro], [end, rise + rail, ro], [end, rise + rail, ri], [run, rise + rail, ri]], UP);
      flat(b, [[0, low(0), ro], [0, rail, ro], [0, rail, ri], [0, low(0), ri]], [-1, 0, 0]);
      if (!plain) {
        b.use(0x9aa1a6, KIND.steel, { night: 0.4 });
        const r = k * (half + 0.1);
        b.tube([0, rail + 0.1, r], [run, rise + rail + 0.1, r], 0.04, 0.04, 6, false);
        b.tube([run, rise + rail + 0.1, r], [end - 0.2, rise + rail + 0.1, r], 0.04, 0.04, 6, false);
      }
      o.wall(0, k * (half + 0.1), end, k * (half + 0.1), -0.5, rise + 1);
    }
    // Black stone balls at the foot, as bollards.
    if (!plain) {
      b.use(0x1c1d20, KIND.stone, { night: 0.3 });
      for (const [a, r, rad] of [[0.2, -2.9, 0.36], [0.2, 2.9, 0.36], [-0.6, 3.9, 0.3]]) {
        // A ball of 8 sides: rings at 5 heights between its foot and its top.
        const base = t.ground(...o.at(a, r)) - y0 - nudge - rad * 0.2, ring = (angle) => Array.from({ length: 8 }, (_, i) => {
          const q = (i / 8) * Math.PI * 2, e = Math.cos(angle) * rad;
          return [a + Math.cos(q) * e, base + rad * (1 + Math.sin(angle)), r - Math.sin(q) * e]; // this way round, or one looks into them
        });
        const rings = [-1.13, -0.44, 0.26, 0.96, 1.48].map(ring);
        b.skin(rings);
        b.face(rings[4]);
      }
    }
    // The door in a box: a cream wall with the opening, the wood frame, a warm room behind it and a flat roof.
    const wide = half + 0.2, open = 1.1, high = rise + 3.3, hole = rise + 2.4;
    b.use(0xd9d2c4, KIND.paint, { night: 0.6, lit: 0.05 });
    for (const k of [-1, 1]) b.box(end, end + 0.2, rise - 0.4, high, k * open, k * wide, 'xzZY');
    b.box(end, end + 0.2, hole, high, -open, open, 'xyY');
    for (const k of [-1, 1]) b.box(end, end + deep, rise - 0.4, high, k * wide, k * (wide - 0.15), 'zZXY');
    b.box(end, end + deep, high - 0.15, high, -wide, wide, 'yY');
    b.use(0x6b4326, KIND.paint, { night: 0.6, lit: 0.1 });
    for (const r of [-open, 0, open]) b.box(end - 0.02, end + 0.1, rise, hole, r - 0.06, r + 0.06, 'xXzZ');
    b.box(end - 0.02, end + 0.1, hole - 0.12, hole, -open, open, 'xXyY');
    b.use(0xffdfae, 0, { night: 0.9, glow: 0.35 });
    flat(b, [[end + 0.12, rise, -open], [end + 0.12, rise, open], [end + 0.12, hole, open], [end + 0.12, hole, -open]], [-1, 0, 0]);
    b.use(0x3a2f28, KIND.glass, { night: 0.7, lit: 0.1 });
    for (const k of [-1, 1]) flat(b, [[end + 0.05, rise + 0.05, k * 0.06], [end + 0.05, rise + 0.05, k * (open - 0.06)], [end + 0.05, hole - 0.12, k * (open - 0.06)], [end + 0.05, hole - 0.12, k * 0.06]], [-1, 0, 0]);
    o.wall(end - 0.05, -wide, end - 0.05, wide, rise - 0.5, rise + 3.4);
  });
}

// The painting on the old house north of the stairs, from the corner (-27.2, 1351.3) 8 m along its wall that looks to the street.
function mural(t) {
  const [ax, az] = [-27.2, 1351.3], d = [-0.334, -0.943], out = [0.943, -0.334], long = 8, o = 0.06;
  const p = (s, h) => { const x = ax + d[0] * s + out[0] * o, z = az + d[1] * s + out[1] * o; return [x, t.ground(x, z) + h, z]; };
  board(t, 'bridgeMural', [p(0, 1), p(long, 1), p(long, 4.6), p(0, 4.6)]);
}

// The lift beside the top of the ramp, up to the west hall: pale metal, dark fields towards the street, a black foot.
function lift(t) {
  const { b } = t, [x, z] = [-27.3, 1323];
  standing(t, x, t.ground(x, z), z, -0.278, (o) => {
    b.use(0xacabae, KIND.panel, { night: 0.5 }).box(-0.73, 0.73, 0.4, 9.7, -0.7, 0.7, 'xXzZY');
    b.use(0x2b2a2a, KIND.paint, { night: 0.4 }).box(-0.76, 0.76, -0.3, 0.4, -0.73, 0.73);
    b.use(0x605e5e, KIND.panel, { night: 0.5 });
    if (!t.plain) for (let i = 0; i < 7; i++) b.box(0.725, 0.76, 0.6 + i * 1.28, 1.6 + i * 1.28, -0.62, 0.62, 'X');
    else b.box(0.725, 0.76, 0.6, 9.2, -0.62, 0.62, 'X');
    for (const [u0, v0, u1, v1] of [[-0.73, -0.7, 0.73, -0.7], [0.73, -0.7, 0.73, 0.7], [0.73, 0.7, -0.73, 0.7], [-0.73, 0.7, -0.73, -0.7]]) o.wall(u0, v0, u1, v1, -0.4, 9.7);
  });
}

// Steps from the start of a piece to its end: 13 up to the landing, 16 up to Lot 10, 4 down to the bridge over the street.
// Where there are two narrow flights, a cream block lies between them.
function steps(t, bridge, { w, p, y0, y1, from, to }, L) {
  const { b } = t, rise = y1 - y0, two = bridge.name === 'up' && rise > 2.4, wide = L.half + 0.04, heading = Math.atan2(to[1] - from[1], to[0] - from[0]);
  standing(t, from[0], y0, from[1], heading, (o) => {
    const high = rise < 0 ? 0.17 : 0.16, c = (z0, z1, color) => o.b.use(color, KIND.tile, { night: 0.6 }).steps(0, w.long, 0, rise, z0, z1, high);
    if (!two) {
      c(-wide, wide, L.floor);
      if (rise < 0) {
        // The edges of the steps going down are yellow.
        const n = Math.max(1, Math.round(-rise / high)), l = w.long / n;
        o.b.use(0xf0c20c, KIND.paint, { night: 0.55 });
        for (let i = 0; i < n; i++) flat(o.b, [[l * (i + 1) - 0.07, rise * (i / n) + 0.012, -wide], [l * (i + 1) - 0.07, rise * (i / n) + 0.012, wide], [l * (i + 1), rise * (i / n) + 0.012, wide], [l * (i + 1), rise * (i / n) + 0.012, -wide]], UP);
      }
      return;
    }
    c(-wide, -0.58, 0x8f8e8c);
    c(0.58, wide, 0x8f8e8c);
    // The block: a slope of cream between the flights.
    const top = (s, z) => [s, rise * (s / w.long) + 0.05, z], block = [top(0, -0.58), top(w.long, -0.58), top(w.long, 0.58), top(0, 0.58)];
    o.floor(block);
    o.b.use(0xe3d9c3, KIND.paint, { night: 0.6, lit: 0.04 });
    flat(o.b, block, UP);
    for (const k of [-1, 1]) flat(o.b, [[0, 0, k * 0.58], [w.long, rise, k * 0.58], [w.long, rise + 0.05, k * 0.58], [0, 0.05, k * 0.58]], [0, 0, k]);
  });
}

const ROOFS = {
  // White posts, one slanted bar to a field, a beam on top and at the bottom, a flat roof with a pale edge.
  lot10(t, { w, p, sides }, L, from, to) {
    const { b, plain } = t, ring = [[-2.05, 2.72], [0, 2.86], [2.05, 2.72]];
    roof(b, { w, p }, from, to, ring, [0x8d8c90, KIND.ribs, { night: 0.2 }], [0xa59c94, KIND.ribs, { night: 0.55, lit: 0.1 }]);
    b.use(L.steel, KIND.paint, { night: 0.5 });
    for (const { k, runs } of sides) {
      const o = k * (L.half + 0.12);
      for (const run of runs) {
        const at = spots(run, L.every * (plain ? 2 : 1));
        bar(b, p(run[0], o, 2.5), p(run[1], o, 2.5), 0.16, 0.2);
        at.forEach((s, i) => {
          bar(b, p(s, o, 0), p(s, o, 2.5), 0.13);
          if (i && at[i] - at[i - 1] > 0.9) bar(b, p(at[i - 1], o, i % 2 ? 0.1 : 2.45), p(at[i], o, i % 2 ? 2.45 : 0.1), 0.1);
        });
      }
      // The pale edge of the roof, 0.6 m.
      if (!plain) {
        b.use(0xc1c0c2, KIND.paint, { night: 0.4 });
        flat(b, [p(from, k * 2.06, 2.38), p(to, k * 2.06, 2.38), p(to, k * 2.06, 2.98), p(from, k * 2.06, 2.98)], [w.out[0] * k, 0, w.out[2] * k]);
      }
    }
    if (!plain) for (const s of spots([Math.max(0.2, from), Math.min(w.long - 0.2, to)], L.every)) bar(b, p(s, -L.half - 0.12, 2.54), p(s, L.half + 0.12, 2.54), 0.1);
  },

  // The wide bridge into Lot 10: a white ceiling with a red stripe, posts of white steel, glass between them.
  hall(t, { w, p, sides }, L, from, to) {
    const { b, plain } = t, wide = L.half + 0.2;
    roof(b, { w, p }, from, to, [[-wide, 3.0], [wide, 3.0]], [0xe9eae6, KIND.paint, { night: 0.3 }], [0xf1f1ee, KIND.ribs, { night: 0.7, lit: 0.2 }]);
    b.use(0xc3202f, KIND.paint, { night: 0.55 });
    flat(b, [p(from, -0.4, 2.955), p(to, -0.4, 2.955), p(to, 0.4, 2.955), p(from, 0.4, 2.955)], DOWN);
    for (const { k, runs } of sides) {
      for (const run of runs) {
        b.use(L.steel, KIND.paint, { night: 0.5 });
        for (const s of spots(run, L.every * (plain ? 2 : 1))) bar(b, p(s, k * (L.half + 0.1), 0), p(s, k * (L.half + 0.1), 3.0), 0.16, 0.18);
        bar(b, p(run[0], k * (L.half + 0.1), 2.9), p(run[1], k * (L.half + 0.1), 2.9), 0.18, 0.2);
        b.use(0x3f6f5c, KIND.glass, { night: 0.45, lit: 0.08 });
        const o = k * (L.half + 0.1), q = [p(run[0], o, 0.95), p(run[1], o, 0.95), p(run[1], o, 2.85), p(run[0], o, 2.85)];
        flat(b, q, [w.out[0] * k, 0, w.out[2] * k]);
        flat(b, q, [-w.out[0] * k, 0, -w.out[2] * k]);
        b.use(0xe4e6e2, KIND.paint, { night: 0.5 });
        const low = [p(run[0], o, 0), p(run[1], o, 0), p(run[1], o, 0.95), p(run[0], o, 0.95)];
        flat(b, low, [w.out[0] * k, 0, w.out[2] * k]);
        flat(b, low, [-w.out[0] * k, 0, -w.out[2] * k]);
        t.wall(low[0][0], low[0][2], low[1][0], low[1][2], low[0][1] - 0.5, low[0][1] + 1.1); // the wall of the map ends before it, where the narrow bridge joins
      }
    }
  },

  // A round roof on square posts.
  cross(t, piece, L, from, to, bridge) { round(t, piece, L, from, to, bridge, [TOP, CREAM, 0xa8977d]); },

  // The same roof, grey with white ribs at the foot, cream with dark ribs further up; the sides are white walls without posts.
  steps(t, piece, L, from, to, bridge) { round(t, piece, L, from, to, bridge, piece.i < 2 ? [0x7e7b7f, 0xd6d3cd, 0xf1f1ee] : [0xb0a58e, 0xd6c7a6, 0x4d4a47]); },

  // Nearly flat, a little lower at both sides, peach and see-through, on slanted round tubes in pairs.
  west(t, { w, p, sides }, L, from, to) {
    const { b, plain } = t, ring = [[-2.35, 2.42], [0, 2.72], [2.35, 2.42]];
    roof(b, { w, p }, from, to, ring, [0xb99c80, KIND.paint, { night: 0.35, lit: 0.04 }], [0xd9bfa2, KIND.plain, { night: 0.6, lit: 0.16 }]);
    b.use(L.steel, KIND.paint, { night: 0.45 });
    for (const { k, runs } of sides) {
      for (const run of runs) {
        bar(b, p(run[0], k * 1.66, 2.4), p(run[1], k * 1.66, 2.4), 0.1, 0.16);
        // Two tubes in the shape of a V, about every 9.6 m.
        for (const s of spots(run, 9.6)) for (const d of plain ? [0] : [-0.7, 0.7]) bar(b, p(s, k * L.half, 0), p(Math.max(0, Math.min(w.long, s + d)), k * 1.66, 2.4), 0.13);
      }
    }
    if (!plain) for (const s of spots([from + 0.1, to - 0.1], L.every / 2)) for (const k of [-1, 1]) bar(b, p(s, k * 2.35, 2.36), p(s, 0, 2.66), 0.09);
  },

  // Two wings that rise to the sides, on posts that lean to the outside.
  sungei(t, { w, p, sides }, L, from, to) {
    const { b, plain } = t, ring = [[-3.1, 3.3], [-1.75, 2.78], [1.75, 2.78], [3.1, 3.3]];
    roof(b, { w, p }, from, to, ring, [0xb9c4c2, KIND.paint, { night: 0.3 }], [0xd3dcd9, KIND.plain, { night: 0.6, lit: 0.12 }]);
    b.use(L.steel, KIND.paint, { night: 0.45 });
    for (const { k, runs } of sides) {
      for (const run of runs) {
        for (const s of spots(run, L.every * (plain ? 2 : 1))) bar(b, p(s, k * L.half, 0), p(s, k * 1.8, 2.74), 0.15);
        bar(b, p(run[0], k * 1.8, 2.7), p(run[1], k * 1.8, 2.7), 0.14, 0.18);
      }
    }
    for (const s of spots([from + 0.1, to - 0.1], plain ? 6 : 2)) {
      bar(b, p(s, -1.8, 2.7), p(s, 1.8, 2.7), 0.1, 0.14);
      if (!plain) for (const k of [-1, 1]) bar(b, p(s, k * 1.75, 2.72), p(s, k * 3.1, 3.24), 0.09, 0.14);
    }
  },
};

// A round roof on posts: [outside, inside, seams]. In pieces where the bridge says `flat`: low, flat and of bronze glass, where the monorail goes over.
function round(t, piece, L, from, to, bridge, [outside, inside, seam]) {
  const { w, p, sides, stair } = piece, { b, plain } = t, ring = ARCH(plain ? 4 : 10, stair ? 0.3 : 0);
  const cuts = bridge.flat ? [along(piece, bridge.flat[0]), along(piece, bridge.flat[1])].sort((x, y) => x - y) : [];
  const runs = [];
  if (cuts.length === 2 && cuts.every(Number.isFinite)) {
    for (const [s0, s1, low] of [[from, Math.min(to, cuts[0]), false], [Math.max(from, cuts[0]), Math.min(to, cuts[1]), true], [Math.max(from, cuts[1]), to, false]]) if (s1 - s0 > 0.05) runs.push([s0, s1, low]);
  } else runs.push([from, to, false]);
  for (const [s0, s1, low] of runs) {
    if (low) {
      roof(b, piece, s0, s1, FLAT, [0x8a6a45, KIND.glass, { night: 0.4, lit: 0.04 }], [0x9c7c55, KIND.glass, { night: 0.5, lit: 0.1 }]);
      b.use(0x7d7f84, KIND.paint, { night: 0.4 });
      for (const o of [-1.95, 1.95]) bar(b, p(s0, o, 2.12), p(s1, o, 2.12), 0.1, 0.12);
    } else roof(b, piece, s0, s1, ring, [outside, KIND.paint, { night: 0.35, lit: 0.04 }], [inside, KIND.plain, { night: 0.6, lit: 0.16 }]);
  }
  b.use(L.steel, KIND.paint, { night: 0.45 });
  for (const { k, runs: sideRuns } of sides) {
    for (const run of sideRuns) {
      bar(b, p(run[0], k * L.half, 1.55), p(run[1], k * L.half, 1.55), 0.12, 0.14);
      for (const s of spots(run, L.every * (plain ? 2 : 1))) bar(b, p(s, k * L.half, 0), p(s, k * L.half, runs.find(([a, c, low]) => low && s >= a && s <= c) ? 2.1 : 1.62 + (stair ? 0.3 : 0)), 0.13);
    }
  }
  if (plain) return;
  const small = ARCH(6, stair ? 0.3 : 0), seams = ring.map(([o, h]) => [o * 1.012, h + 0.02]);
  b.use(seam, KIND.paint, { night: 0.3 });
  for (const [s0, s1, low] of runs) {
    if (low) continue;
    for (const s of spots([s0, s1], L.every)) for (let i = 1; i < seams.length; i++) flat(b, [p(s, ...seams[i - 1]), p(s + 0.12, ...seams[i - 1]), p(s + 0.12, ...seams[i]), p(s, ...seams[i])], [w.out[0] * (seams[i - 1][1] - seams[i][1]), seams[i][0] - seams[i - 1][0], w.out[2] * (seams[i - 1][1] - seams[i][1])]);
  }
  b.use(L.steel, KIND.paint, { night: 0.45 });
  for (const [s0, s1, low] of runs) {
    if (low) continue;
    for (const s of spots([s0 + 0.1, s1 - 0.1], L.every)) for (let i = 1; i < small.length; i++) bar(b, p(s, small[i - 1][0] * 0.99, small[i - 1][1] - 0.05), p(s, small[i][0] * 0.99, small[i][1] - 0.05), 0.09);
  }
}

// The doors at the ends: a cream wall with the name for Sungei Wang, a white one with green for Lot 10, a plain one at the top of the ramp, where the west hall is.
function ends(t) {
  for (const [name, at, label, wall, wide, up, door] of [['sungei', 'last', 'sungei', 0xe9e2d0, 0.95, 0.3, 0.95], ['up', 'last', 'toLot10', 0xeef0ed, 1.6, 0.27, 0.95], ['ramp', 'first', null, 0xe9e2d0, 0, 0, 0.95]]) {
    const { line } = by(name), [to, from] = at === 'last' ? [line.at(-1), line.at(-2)] : [line[0], line[1]];
    const y = t.ground(to[0], to[1]) + to[2];
    standing(t, to[0], y, to[1], Math.atan2(from[1] - to[1], from[0] - to[0]), (o) => {
      const { b } = t, deep = 0.35;
      b.use(wall, KIND.paint, { night: 0.6, lit: 0.05 });
      for (const k of [-1, 1]) b.box(0, deep, -0.1, 3.4, k > 0 ? door : -2, k > 0 ? 2 : -door, 'XzZY');
      b.box(0, deep, 2.25, 3.4, -door, door, 'XyY');
      // Behind the door a warm room, with a frame of wood.
      b.use(0x6b4326, KIND.paint, { night: 0.6, lit: 0.1 });
      for (const k of [-1, 1]) b.box(deep, deep + 0.05, 0, 2.3, k > 0 ? door - 0.08 : -door - 0.04, k > 0 ? door + 0.04 : -door + 0.08);
      b.box(deep, deep + 0.05, 2.22, 2.34, -door, door);
      b.use(0xffdfae, 0, { night: 0.9, glow: 0.35 });
      flat(b, [[0.06, 0, -door], [0.06, 0, door], [0.06, 2.25, door], [0.06, 2.25, -door]], [1, 0, 0]);
      b.use(0x3a2f28, KIND.glass, { night: 0.7, lit: 0.1 });
      for (const k of [-1, 1]) flat(b, [[0.1, 0, k * 0.03], [0.1, 0, k * door * 0.6], [0.1, 2.1, k * door * 0.6], [0.1, 2.1, k * 0.03]], [1, 0, 0]);
      if (label) boardAcross(o, label, deep + 0.06, 2.36, 0, wide, up, 1);
      o.wall(0.2, -2, 0.2, 2, -0.5, 3.4);
    });
  }
  // The end of the wide bridge: a green frame in front of the shop windows of Lot 10, with the word "Welcome".
  const { line } = by('level'), [to, from] = [line.at(-1), line.at(-2)], y = t.ground(to[0], to[1]) + to[2], wide = LOOKS.hall.half;
  standing(t, to[0], y, to[1], Math.atan2(from[1] - to[1], from[0] - to[0]), (o) => {
    const { b } = o;
    b.use(0xffdfae, 0, { night: 0.9, glow: 0.35 });
    flat(b, [[0.2, 0, -wide], [0.2, 0, wide], [0.2, 3.0, wide], [0.2, 3.0, -wide]], [1, 0, 0]);
    b.use(0x0e6b45, KIND.paint, { night: 0.55, lit: 0.05 });
    for (const k of [-1, 1]) b.box(0.05, 0.4, -0.05, 3.5, k > 0 ? wide - 0.1 : -wide - 0.3, k > 0 ? wide + 0.3 : -wide + 0.1);
    b.box(0.05, 0.4, 3.0, 3.5, -wide - 0.3, wide + 0.3);
    boardAcross(o, 'lot10Welcome', 0.42, 3.04, 0, 3.4, 0.42, 1);
    // The roller shutter of the opening into Lot 10, rolled up under the lintel: a grey drum as wide as the way.
    b.use(0x9aa0a5, KIND.louver, { night: 0.5 }).box(0.4, 0.72, 2.64, 3.0, 0.1 - wide, wide - 0.1, 'xXyzZ');
    o.wall(0.2, -wide - 0.3, 0.2, wide + 0.3, -0.5, 3.5);
  });
}

// What only counts from close by: railings, low walls, the band with the name, boards.
export function* bridgeRails(t) {
  const { b, plain } = t;
  for (const bridge of BRIDGES) {
    yield;
    const L = LOOKS[bridge.look], { look } = bridge, half = L.half;
    for (const { w, p, sides } of pieces(t, bridge)) {
      for (const { k, runs } of sides) {
        for (const run of runs) {
          const o = k * (half - 0.04), long = (h, wide, high = wide) => bar(b, p(run[0], o, h), p(run[1], o, h), wide, high);
          if (look === 'cross') {
            b.use(0xa89d8f, KIND.concrete, { night: 0.5 });
            bar(b, p(run[0], k * (half + 0.02), 0.17), p(run[1], k * (half + 0.02), 0.17), 0.24, 0.36);
            b.use(0xa8937f, KIND.steel, { night: 0.5 });
            for (const h of plain ? [1.05] : [0.68, 1.05]) long(h, 0.07);
            name(t, w, p, k, run);
            continue;
          }
          if (look === 'steps') {
            // White walls, 0.9 m high, with a pale cap.
            b.use(0xf1f1ee, KIND.paint, { night: 0.6, lit: 0.05 });
            const q = [p(run[0], o, 0), p(run[1], o, 0), p(run[1], o, 0.9), p(run[0], o, 0.9)];
            flat(b, q, [w.out[0] * k, 0, w.out[2] * k]);
            flat(b, q, [-w.out[0] * k, 0, -w.out[2] * k]);
            b.use(0xc9c7c0, KIND.paint, { night: 0.5 });
            bar(b, p(run[0], o, 0.93), p(run[1], o, 0.93), 0.2, 0.06);
            continue;
          }
          if (look === 'lot10') {
            // Grey panels below, a rail on top.
            b.use(0x989891, KIND.paint, { night: 0.5 });
            const q = [p(run[0], o, 0.05), p(run[1], o, 0.05), p(run[1], o, 0.9), p(run[0], o, 0.9)];
            flat(b, q, [w.out[0] * k, 0, w.out[2] * k]);
            flat(b, q, [-w.out[0] * k, 0, -w.out[2] * k]);
            b.use(0xaeb3b5, KIND.steel, { night: 0.5 });
            long(0.94, 0.07, 0.05);
            continue;
          }
          if (look === 'hall') continue;
          b.use(L.steel, KIND.steel, { night: 0.5 });
          long(1.08, 0.075);
          if (plain) { long(0.55, 0.05); continue; }
          for (const h of [0.14, 0.34, 0.54, 0.74, 0.92]) rod(b, p(run[0], o, h), p(run[1], o, h), 0.028);
          const at = spots(run, L.every / 2);
          at.forEach((s, i) => { if (i) rod(b, p(at[i - 1], o, i % 2 ? 0.05 : 1.02), p(s, o, i % 2 ? 1.02 : 0.05), 0.04); });
          // Beside the street the same bars once more below the roof.
          if (look !== 'west') continue;
          const high = (h) => k * mix(half, 1.66, h / 2.4), row = (h, wide) => bar(b, p(run[0], high(h), h), p(run[1], high(h), h), wide);
          b.use(L.steel, KIND.paint, { night: 0.5 });
          row(1.78, 0.07);
          for (const h of [1.92, 2.06, 2.2]) rod(b, p(run[0], high(h), h), p(run[1], high(h), h), 0.03);
          at.forEach((s, i) => { if (i) rod(b, p(at[i - 1], high(i % 2 ? 1.8 : 2.3), i % 2 ? 1.8 : 2.3), p(s, high(i % 2 ? 2.3 : 1.8), i % 2 ? 2.3 : 1.8), 0.04); });
        }
      }
    }
  }
  yield;
  for (const [x, z, r] of PIERS) {
    const y = t.ground(x, z), w = r * 0.9;
    for (const [i, j, m, n] of [[-w, -w, w, -w], [w, -w, w, w], [w, w, -w, w], [-w, w, -w, -w]]) t.wall(x + i, z + j, x + m, z + n, y - 0.4, y + 5);
  }
  // The bridges meet the hall of the station, and the wide one the next bridge, at an angle. Short rails close the gaps.
  for (const [[ax, az], [cx, cz], up] of GAPS) {
    const y = t.ground(ax, az) + up, at = (q, h) => [q[0], y + h, q[1]];
    t.wall(ax, az, cx, cz, y - 0.5, y + 1.1);
    b.use(0xaeb3b5, KIND.steel, { night: 0.5 });
    for (const h of plain ? [1.08] : [0.3, 0.55, 0.8, 1.08]) bar(b, at([ax, az], h), at([cx, cz], h), h > 1 ? 0.075 : 0.03);
  }
  // Boards that hang from the roofs and say where the way leads.
  for (const [x, z, y, ahead, there, behind] of [[-17.6, 1356.75, 5.8, [-21.6, 1359.1], 'toSungei', 'toLot10'], [-19.4, 1341.3, 5.8, [-18.3, 1344.7], 'toSungei', null], [11.2, 1330.7, 6.4, [11.7, 1332.6], 'toSungei', 'toLot10'], [17.5, 1340.75, 6.4, [20.8, 1339.3], 'toLot10', 'toSungei']]) {
    standing(t, x, t.ground(x, z) + y, z, Math.atan2(ahead[1] - z, ahead[0] - x), (o) => {
      b.use(0x2b2d31, KIND.paint, { night: 0.5 }).box(-0.05, 0.05, 2.12, 2.46, -1, 1);
      boardAcross(o, there, -0.06, 2.14, 0, 1.8, 0.3, -1);
      if (behind) boardAcross(o, behind, 0.06, 2.14, 0, 1.8, 0.3, 1);
    });
  }
}

// The band outside, below the railing: green with the name of the station above the wide side of the street, white on the way to Lot 10.
function name(t, w, p, k, [from, to]) {
  const { b } = t, half = LOOKS.cross.half, o = k * (half + 0.27), [x] = p((from + to) / 2, 0, 0), green = x < 4.5;
  b.use(green ? 0x57a02c : 0xdfe2dc, KIND.paint, { night: 0.5, lit: 0.05 });
  const c = [p(from, o, -0.62), p(to, o, -0.62), p(to, o, 0.2), p(from, o, 0.2)];
  flat(b, c, w.out.map((v) => v * k));
  flat(b, c, w.out.map((v) => -v * k));
  if (!green || to - from < 6.6) return;
  // Out is to the left of the way, so there the reader sees the end of it on the left.
  const m = (from + to) / 2, h = 3.1 * k, q = o + k * 0.03;
  board(t, 'mono', [p(m + h, q, -0.58), p(m - h, q, -0.58), p(m - h, q, 0.17), p(m + h, q, 0.17)]);
}
