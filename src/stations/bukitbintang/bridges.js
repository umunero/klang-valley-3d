// The footbridges at Bukit Bintang: from the monorail station to Lot 10 and over Jalan Sultan Ismail to Sungei Wang.
// Four parts, each with its own look, after Street View from the street (May and June 2024) and on the bridges (August 2025):
//   lot10  white steel with slanted bars like a crane, a ribbed roof, a floor of grey tiles
//   cross  over the street: a round roof of cream plastic, low walls with two pipes, a green band with the name of the station
//   west   beside the street: brown-grey steel, a nearly flat cream roof, blue columns
//   sungei the last part: dark steel with leaning posts and a wide roof like two wings, up to the door of Sungei Wang
// The map gives the places. The general concrete shape is left out there (`steel` in shared/stations.js), its walls to walk against stay.

import { KIND } from '../../world/build.js';
import { DOWN, UP, back, flat, front, mix } from '../../world/fronts.js';
import { board, boardAcross, standing } from '../parts.js';

const LAMP = 0xfff4dc, CREAM = 0xe6d3b8, TOP = 0xc9b596, half = 1.32;

// line: [x, z, metres above the ground]. trim: how much of the roof is missing at the beginning and at the end, where another one goes on.
export const BRIDGES = [
  { look: 'lot10', line: [[8.9, 1307.7, 5.8], [5.5, 1308.6, 5.8], [6.7, 1313.5, 5.8], [9.2, 1323, 5.8], [11.7, 1332.6, 5.8], [14.2, 1342.2, 5.8]], trim: [0, 1.7] },
  { look: 'lot10', line: [[2.7, 1322.66, 6.57], [9.2, 1323, 5.8]], trim: [0.4, 1.7] },
  { look: 'cross', line: [[27.4, 1336.3, 5.8], [20.8, 1339.3, 5.8], [14.2, 1342.2, 5.8], [4.5, 1346.5, 5.8], [0, 1348.5, 5.8], [-5.2, 1350.8, 5.8], [-14.8, 1355.1, 5.8]], trim: [0, 1.2] },
  { look: 'west', line: [[-13.8, 1327.85, 6.35], [-21.7, 1334.2, 5.8], [-18.3, 1344.7, 5.8], [-14.8, 1355.1, 5.8]], trim: [0, 1.9] },
  { look: 'sungei', line: [[-14.8, 1355.1, 5.8], [-21.6, 1359.1, 5.8], [-30.1, 1366.8, 5.8]], trim: [-1.2, 0.3] },
];
// The stairs of the map that come up beside a bridge: the rail is open there.
const STAIRS = [[[-30.1, 1365.2], [-29.3, 1365.9], [-30.1, 1366.8]], [[27.4, 1336.3], [29.3, 1335.4]]];
// Columns the map does not have: [x, z, thickness, colour].
export const PIERS = [[-20.2, 1338.8, 0.34, 0x414f7c], [4.5, 1346.5, 0.45, 0xb9b6ae], [19.6, 1339.85, 0.45, 0xc9c7c0]];
// From the end of a rail to the wall of the station: [x, z], [x, z], metres above the ground.
const GAPS = [[[-14.75, 1327.2], [-13.9, 1326.5], 6.3], [[3.2, 1321.56], [2.1, 1321.5], 6.5]];

const LOOKS = {
  lot10: { floor: 0xa89f90, steel: 0xe6dfd0, girder: 0xdcd5c6, below: 0x6d6b72, every: 3 },
  cross: { floor: 0xb8976f, steel: 0x9a8a72, girder: 0xc9c5bc, below: 0x6e6962, every: 2.6 },
  west: { floor: 0xb8976f, steel: 0x9a8a72, girder: 0xc4c0b7, below: 0x6e6962, every: 3.2 },
  sungei: { floor: 0xb9a88f, steel: 0x5f5d59, girder: 0x575551, below: 0x55585c, every: 3.6 },
};

const reach = (x, z, [ax, az], [bx, bz]) => {
  const dx = bx - ax, dz = bz - az, s = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * s, z - az - dz * s);
};

// The straight pieces of a bridge. p(s, o, h): s metres along, o to the side, h above the floor.
function pieces(t, bridge) {
  const others = [...BRIDGES.filter((q) => q !== bridge).map((q) => q.line), ...STAIRS], { line } = bridge;
  return line.slice(1).map((to, i) => {
    const from = line[i], w = front(from, to), y0 = t.ground(from[0], from[1]) + from[2], y1 = t.ground(to[0], to[1]) + to[2];
    const p = (s, o, h) => { const q = w.at(s, 0, o); return [q[0], mix(y0, y1, s / w.long) + h, q[2]]; };
    // Where the sides are closed: not where another bridge joins, and not inside a bend.
    const sides = [-1, 1].map((k) => {
      const runs = [], n = Math.ceil(w.long / 0.2);
      let start = -1;
      for (let j = 0; j <= n + 1; j++) {
        const s = Math.min(j, n) * (w.long / n), [x, , z] = p(s, k * half, 0);
        const free = j <= n && !others.some((l) => l.slice(1).some((q, m) => reach(x, z, l[m], q) < 1.25)) && !line.slice(1).some((q, m) => m !== i && reach(x, z, line[m], q) < half - 0.05);
        if (free && start < 0) start = s;
        if (!free && start >= 0) {
          const end = Math.max(0, j - 1) * (w.long / n);
          if (end - start > 0.4) runs.push([start, end]);
          start = -1;
        }
      }
      return { k, runs };
    });
    return { w, p, sides, first: i === 0, last: i === line.length - 2 };
  });
}

// A bar with four sides and open ends, `wide` across and `high` up.
function bar(b, a, c, wide, high = wide) {
  const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d) || 1, flatLong = Math.hypot(d[0], d[2]);
  const r = flatLong > 1e-3 ? [d[2] / flatLong, 0, -d[0] / flatLong] : [1, 0, 0];
  const u = [(d[1] * r[2] - d[2] * r[1]) / l, (d[2] * r[0] - d[0] * r[2]) / l, (d[0] * r[1] - d[1] * r[0]) / l];
  const at = (q, i, k) => q.map((v, n) => v + (r[n] * i * wide) / 2 + (u[n] * k * high) / 2);
  for (const [[i, k], [m, n], to] of [[[-1, -1], [-1, 1], back(r)], [[1, -1], [1, 1], r], [[-1, 1], [1, 1], u], [[-1, -1], [1, -1], back(u)]]) flat(b, [at(a, i, k), at(a, m, n), at(c, m, n), at(c, i, k)], to, [[0, 0], [0, 0.1], [l, 0.1], [l, 0]]);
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

const ARCH = (n) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [-Math.cos(a) * 1.95, 1.72 + Math.sin(a) * 1.5]; });
const LOW = (n) => Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * 2 - 1; return [u * 2.15, 3.15 - u * u * 0.85]; });

// What is seen from the street and from far away: the floor, the steel that carries it, posts, roofs, columns.
export function* bridges(t) {
  const { b, plain } = t;
  for (const [number, bridge] of BRIDGES.entries()) {
    yield;
    const L = LOOKS[bridge.look], up = 0.02 + number * 0.004, out = half + 0.16;
    for (const s of pieces(t, bridge)) {
      const { w, p, sides, first, last } = s, a = first ? 0 : -0.5, e = last ? w.long : w.long + 0.5;
      // The floor. The one of the map lies just below it and carries people.
      b.use(L.floor, KIND.tile, { night: 0.65 });
      flat(b, [p(a, -out, up), p(e, -out, up), p(e, out, up), p(a, out, up)], UP, [[a, 0], [e, 0], [e, out * 2], [a, out * 2]]);
      b.use(L.below, KIND.ribs, { night: 0.35 });
      flat(b, [p(a, -out, -0.22), p(e, -out, -0.22), p(e, out, -0.22), p(a, out, -0.22)], DOWN, [[0, a], [0, e], [out * 2, e], [out * 2, a]]);
      // Two long beams of steel, with a lip below and above.
      for (const { k, runs } of sides) {
        for (const [from, to] of runs) {
          const f = from < 0.3 ? a * 0.5 : from, g = to > w.long - 0.3 ? mix(w.long, e, 0.5) : to;
          b.use(L.girder, KIND.paint, { night: 0.35 });
          bar(b, p(f, k * out, -0.24), p(g, k * out, -0.24), 0.12, 0.6);
          if (!plain) for (const h of [-0.55, 0.05]) bar(b, p(f, k * (out + 0.06), h), p(g, k * (out + 0.06), h), 0.26, 0.06);
        }
      }
      // Beams across, below the floor.
      if (!plain) {
        b.use(L.girder, KIND.paint, { night: 0.25 });
        for (const q of spots([0.6, w.long - 0.6], 3.4)) bar(b, p(q, -out, -0.34), p(q, out, -0.34), 0.12, 0.24);
      }
      const from = first ? bridge.trim[0] : -0.3, to = last ? w.long - bridge.trim[1] : w.long + 0.3;
      ROOFS[bridge.look](t, s, L, from, to);
      // Long lamps under the roof.
      b.use(LAMP, 0, { glow: 0.9 });
      const lampAt = { lot10: 2.72, cross: 2.95, west: 2.5, sungei: 2.62 }[bridge.look];
      for (let q = from + 1.6; q < to - 1.4; q += plain ? 7 : 4.6) flat(b, [p(q, -0.09, lampAt), p(q + 1.3, -0.09, lampAt), p(q + 1.3, 0.09, lampAt), p(q, 0.09, lampAt)], DOWN);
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
}

const ROOFS = {
  // White posts, slanted bars between them, a beam on top and at the bottom.
  lot10(t, { w, p, sides }, L, from, to) {
    const { b, plain } = t;
    roof(b, { w, p }, from, to, LOW(plain ? 2 : 6), [0xb9bcbd, KIND.ribs, { night: 0.2 }], [0xd9d8d3, KIND.ribs, { night: 0.55, lit: 0.1 }]);
    b.use(L.steel, KIND.paint, { night: 0.5 });
    for (const { k, runs } of sides) {
      const o = k * (half + 0.12);
      for (const run of runs) {
        const at = spots(run, L.every * (plain ? 2 : 1));
        bar(b, p(run[0], o, 2.62), p(run[1], o, 2.62), 0.18, 0.2);
        at.forEach((s, i) => {
          bar(b, p(s, o, 0), p(s, o, 2.6), 0.15);
          if (i && at[i] - at[i - 1] > 1.2) {
            const m = (at[i] + at[i - 1]) / 2; // like the letter W: down to the middle of each field
            if (plain) bar(b, p(at[i - 1], o, 2.55), p(at[i], o, 0.1), 0.14);
            else for (const e of [at[i - 1], at[i]]) bar(b, p(e, o, 2.55), p(m, o, 0.08), 0.12);
          }
        });
      }
    }
    if (!plain) for (const s of spots([Math.max(0.2, from), Math.min(w.long - 0.2, to)], L.every)) bar(b, p(s, -half - 0.12, 2.68), p(s, half + 0.12, 2.68), 0.12);
  },

  // A round roof on square posts.
  cross(t, { w, p, sides }, L, from, to) {
    const { b, plain } = t, ring = ARCH(plain ? 4 : 10);
    roof(b, { w, p }, from, to, ring, [TOP, KIND.paint, { night: 0.35, lit: 0.04 }], [CREAM, KIND.plain, { night: 0.6, lit: 0.16 }]);
    b.use(L.steel, KIND.paint, { night: 0.45 });
    for (const { k, runs } of sides) {
      for (const run of runs) {
        bar(b, p(run[0], k * half, 2.2), p(run[1], k * half, 2.2), 0.12, 0.14);
        for (const s of spots(run, L.every * (plain ? 2 : 1))) bar(b, p(s, k * half, 0), p(s, k * half, 2.85), 0.13);
      }
    }
    if (!plain) {
      const small = ARCH(6), seams = ring.map(([o, h]) => [o * 1.012, h + 0.02]);
      b.use(0xa8977d, KIND.paint, { night: 0.3 });
      for (const s of spots([from, to], L.every)) for (let i = 1; i < seams.length; i++) flat(b, [p(s, ...seams[i - 1]), p(s + 0.12, ...seams[i - 1]), p(s + 0.12, ...seams[i]), p(s, ...seams[i])], [w.out[0] * (seams[i - 1][1] - seams[i][1]), seams[i][0] - seams[i - 1][0], w.out[2] * (seams[i - 1][1] - seams[i][1])]);
      b.use(L.steel, KIND.paint, { night: 0.45 });
      for (const s of spots([from + 0.1, to - 0.1], L.every)) for (let i = 1; i < small.length; i++) bar(b, p(s, small[i - 1][0] * 0.99, small[i - 1][1] - 0.05), p(s, small[i][0] * 0.99, small[i][1] - 0.05), 0.09);
    }
  },

  // Nearly flat, a little lower at both sides.
  west(t, { w, p, sides }, L, from, to) {
    const { b, plain } = t, ring = [[-2.35, 2.42], [0, 2.72], [2.35, 2.42]];
    roof(b, { w, p }, from, to, ring, [TOP, KIND.paint, { night: 0.35, lit: 0.04 }], [CREAM, KIND.plain, { night: 0.6, lit: 0.16 }]);
    b.use(L.steel, KIND.paint, { night: 0.45 });
    for (const { k, runs } of sides) {
      for (const run of runs) {
        bar(b, p(run[0], k * 1.66, 2.4), p(run[1], k * 1.66, 2.4), 0.1, 0.16);
        for (const s of spots(run, L.every * (plain ? 2 : 1))) bar(b, p(s, k * half, 0), p(s, k * 1.66, 2.4), 0.13);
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
        for (const s of spots(run, L.every * (plain ? 2 : 1))) bar(b, p(s, k * half, 0), p(s, k * 1.8, 2.74), 0.15);
        bar(b, p(run[0], k * 1.8, 2.7), p(run[1], k * 1.8, 2.7), 0.14, 0.18);
      }
    }
    for (const s of spots([from + 0.1, to - 0.1], plain ? 6 : 2)) {
      bar(b, p(s, -1.8, 2.7), p(s, 1.8, 2.7), 0.1, 0.14);
      if (!plain) for (const k of [-1, 1]) bar(b, p(s, k * 1.75, 2.72), p(s, k * 3.1, 3.24), 0.09, 0.14);
    }
  },
};

// The doors at both ends: a cream wall with the name for Sungei Wang, a white one with green for Lot 10.
function ends(t) {
  for (const [n, name, wall, wide, up] of [[4, 'sungei', 0xe9e2d0, 0.95, 0.3], [2, 'toLot10', 0xeef0ed, 1.6, 0.27]]) {
    const { line } = BRIDGES[n], [to, from] = n === 4 ? [line.at(-1), line.at(-2)] : [line[0], line[1]];
    const y = t.ground(to[0], to[1]) + to[2];
    standing(t, to[0], y, to[1], Math.atan2(from[1] - to[1], from[0] - to[0]), (o) => {
      const { b } = t, deep = 0.35, door = 0.95;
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
      boardAcross(o, name, deep + 0.06, 2.36, 0, wide, up, 1);
    });
  }
}

// What only counts from close by: railings, low walls, the band with the name, boards.
export function* bridgeRails(t) {
  const { b, plain } = t;
  for (const bridge of BRIDGES) {
    yield;
    const L = LOOKS[bridge.look], { look } = bridge;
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
          b.use(look === 'lot10' ? 0xaeb3b5 : L.steel, KIND.steel, { night: 0.5 });
          long(1.08, 0.075);
          if (plain) { long(0.55, 0.05); continue; }
          for (const h of look === 'lot10' ? [0.12, 0.3, 0.48, 0.66, 0.84] : [0.14, 0.34, 0.54, 0.74, 0.92]) long(h, 0.028);
          const at = spots(run, look === 'lot10' ? 1.5 : L.every / 2);
          at.forEach((s, i) => {
            if (look === 'lot10') bar(b, p(s, o, 0), p(s, o, 1.05), 0.045);
            else if (i) bar(b, p(at[i - 1], o, i % 2 ? 0.05 : 1.02), p(s, o, i % 2 ? 1.02 : 0.05), 0.04);
          });
          // Beside the street the same bars once more below the roof.
          if (look !== 'west') continue;
          const high = (h) => k * mix(half, 1.66, h / 2.4), row = (h, wide) => bar(b, p(run[0], high(h), h), p(run[1], high(h), h), wide);
          b.use(L.steel, KIND.paint, { night: 0.5 });
          row(1.78, 0.07);
          for (const h of [1.92, 2.06, 2.2]) row(h, 0.03);
          at.forEach((s, i) => { if (i) bar(b, p(at[i - 1], high(i % 2 ? 1.8 : 2.3), i % 2 ? 1.8 : 2.3), p(s, high(i % 2 ? 2.3 : 1.8), i % 2 ? 2.3 : 1.8), 0.04); });
        }
      }
    }
  }
  yield;
  for (const [x, z, r] of PIERS) {
    const y = t.ground(x, z), w = r * 0.9;
    for (const [i, j, m, n] of [[-w, -w, w, -w], [w, -w, w, w], [w, w, -w, w], [-w, w, -w, -w]]) t.wall(x + i, z + j, x + m, z + n, y - 0.4, y + 5);
  }
  // The bridges meet the hall of the station at an angle. A short rail closes the gap beside each door.
  for (const [[ax, az], [cx, cz], up] of GAPS) {
    const y = t.ground(ax, az) + up, at = (q, h) => [q[0], y + h, q[1]];
    t.wall(ax, az, cx, cz, y - 0.5, y + 1.1);
    b.use(0xaeb3b5, KIND.steel, { night: 0.5 });
    for (const h of plain ? [1.08] : [0.3, 0.55, 0.8, 1.08]) bar(b, at([ax, az], h), at([cx, cz], h), h > 1 ? 0.075 : 0.03);
  }
  // Boards that hang from the roofs and say where the way leads.
  for (const [x, z, y, ahead, there, behind] of [[-17.6, 1356.75, 5.8, [-21.6, 1359.1], 'toSungei', 'toLot10'], [-19.4, 1341.3, 5.8, [-18.3, 1344.7], 'toSungei', null], [11.2, 1330.7, 5.8, [11.7, 1332.6], 'toSungei', null], [17.5, 1340.75, 5.8, [20.8, 1339.3], 'toLot10', 'toSungei']]) {
    standing(t, x, t.ground(x, z) + y, z, Math.atan2(ahead[1] - z, ahead[0] - x), (o) => {
      b.use(0x2b2d31, KIND.paint, { night: 0.5 }).box(-0.05, 0.05, 2.12, 2.46, -1, 1);
      boardAcross(o, there, -0.06, 2.14, 0, 1.8, 0.3, -1);
      if (behind) boardAcross(o, behind, 0.06, 2.14, 0, 1.8, 0.3, 1);
    });
  }
}

// The band outside, below the railing: green with the name of the station above the wide side of the street, white on the way to Lot 10.
function name(t, w, p, k, [from, to]) {
  const { b } = t, o = k * (half + 0.27), [x] = p((from + to) / 2, 0, 0), green = x < 4.5;
  b.use(green ? 0x57a02c : 0xdfe2dc, KIND.paint, { night: 0.5, lit: 0.05 });
  const c = [p(from, o, -0.62), p(to, o, -0.62), p(to, o, 0.2), p(from, o, 0.2)];
  flat(b, c, w.out.map((v) => v * k));
  flat(b, c, w.out.map((v) => -v * k));
  if (!green || to - from < 6.6) return;
  // Out is to the left of the way, so there the reader sees the end of it on the left.
  const m = (from + to) / 2, h = 3.1 * k, q = o + k * 0.03;
  board(t, 'mono', [p(m + h, q, -0.58), p(m - h, q, -0.58), p(m - h, q, 0.17), p(m + h, q, 0.17)]);
}
