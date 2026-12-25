// Stadium Merdeka, the independence stadium of 1957 (Stanley Jewkes), reopened on 17 August 2024. It has its own file and is called from far() of
// the station, so it is seen from far away. `boards` are added to the boards of the station. About 4600 triangles, 2000 on weak devices.
//
// KNOWN, with the sources (looked up on 25 December 2026, see docs/places/merdeka.md):
// - The covered stand, the GRANDSTAND with the shell roof, is on the WEST side. OpenStreetMap has it as its own building (way 131746462,
//   building=grandstand, 94 m x 31 m); a Malay Mail article of 31 August 2024 on the restoration names the grandstand on the western side
//   under the shell roof; the satellite picture of 2026 (Airbus, Maxar) shows its roof in a grid on the west and open terraces on the east;
//   the photographs of September 2024 on Wikimedia Commons show it with a wavy, scalloped front edge and dark columns, and (August 2026) the back
//   of it with a red and white striped awning on the first floor and a row of arches above.
// - 25 000 seats in the brief (20 000 after the restoration, says Malay Mail), a lower and an upper terrace, 14 tunnel entrances, 50
//   turnstiles, four floodlight towers (120 ft, prestressed concrete), the biggest cantilever shell roofs in the world at its opening.
// - The east, north and south terraces are open: the upper tiers that were added later (1986 by Wikipedia, 1989 by Malay Mail) were taken away in 2024. The
//   old manual scoreboard is back on the east terrace. A national heritage building. The pitch is grass and the track is blue.
//
// NOT KNOWN, so made up (simplified, to compare with pictures): the height of the towers (about 40 m, estimated) and where the four of
// them stand (put at the corners of the oval, outside the wall); the heights and depths of the stands and of the roof (the span of the
// roof is not written down in any source found); the number of roof units (14, counted on a photograph); the sign on the roof is a red plate with white letters here; the colours of the seats (the old
// stands had blocks of blue, yellow and red; the grandstand has timber seats; here one plain grey-blue); the places of the 14 openings; the
// markings of the pitch (the standard ones) and the lanes of the track (eight, the standard 400 m); the lamps; the doors and windows of the
// back of the grandstand, its flags, and the inside of it (a hall and stairs, seen on a photograph, not built).
//
// WHERE. The map has the stadium as one block (28 305 m2) and the grandstand as ANOTHER block (94 m x 31 m, 23.8 m high, drawn by the city
// as a block of flats with shops). Both are hidden by `hide` in shared/stations.js. The outline of the stadium has 34 corners; corners 13 to 20
// are the back and the two ends of the grandstand, which sticks out 8 to 12 m behind the wall of the stands. So the wall of the stands runs
// straight (v = WEST), the stands there are as deep as in the east (21 m), and the back of the grandstand is built as its own block, the
// foyer, with the shape of those corners (see FOYER). The shell roof lies over the stands between the two ends of the grandstand.
// The pitch is not in the middle of the outline but 6 m east of it (taken from the pitch and the track of OpenStreetMap, which lie within 3 m
// of it): then both long stands are 21 m deep.
//
// The frame of this file: the middle of the pitch is the origin, u runs along the east side to the north-north-east (the long axis, 23 degrees
// from north), v out of the east side (to the east-south-east), so the grandstand is at v < 0. Heights are above sea level; P is the level of
// pitch and track. The land falls 5 to 8 m from east to west under the grandstand and the map has no way to level it, so the deck is level at
// the highest ground under it, and the wall is higher where the land is low (the back of the grandstand and the wall stand taller than on the
// photographs; the wall is about 15 m high at the south-west corner).
// A cut into the hill, as in real life, would need a level piece of ground (like `level` in shared/landmarks.js). The collision walls need
// a station circle that reaches them (x, z, r of merdeka.js).

import { KIND } from '../../world/build.js';
import { DOWN, UP, area, flat, mix } from '../../world/fronts.js';
import { board, standing } from '../parts.js';

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

export const boards = {
  // The name on the back of the roof of the grandstand (photographs of 2024 and 2026): plain letters, white on a red plate here (the real ones
  // are red letters that stand free). The same board is used on both sides of the sign.
  merdekasign: {
    w: 512, h: 40,
    paint(g, w, h) {
      g.fillStyle = '#b3343b';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f2eee4';
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.font = `800 ${h * 0.74}px ${FONT}`;
      g.fillText('STADIUM MERDEKA', w / 2, h / 2 + h * 0.74 * 0.358, w * 0.94);
    },
  },
  // The pitch from above: 105 m x 68 m and 0.8 m round it (more would reach into the track), mown in stripes, with the standard white lines.
  // Simplified: not checked against the real pitch.
  stdpitch: {
    w: 300, h: 196,
    paint(g, w, h) {
      const k = w / 106.6, X = (m) => (m + 53.3) * k, Y = (m) => (m + 34.8) * k;
      for (let i = 0; i < 16; i++) {
        g.fillStyle = i % 2 ? '#418a3b' : '#397f39';
        g.fillRect((i * w) / 16, 0, w / 16 + 1, h);
      }
      g.strokeStyle = g.fillStyle = '#f2f4ef';
      g.lineWidth = Math.max(1.4, 0.3 * k);
      g.strokeRect(X(-52.5), Y(-34), 105 * k, 68 * k);
      g.beginPath();
      g.moveTo(X(0), Y(-34));
      g.lineTo(X(0), Y(34));
      g.stroke();
      const dot = (u, v) => { g.beginPath(); g.arc(X(u), Y(v), 0.5 * k + 0.6, 0, Math.PI * 2); g.fill(); };
      g.beginPath();
      g.arc(X(0), Y(0), 9.15 * k, 0, Math.PI * 2);
      g.stroke();
      dot(0, 0);
      for (const e of [-1, 1]) {
        g.strokeRect(X(e * 52.5 - (e > 0 ? 16.5 : 0)), Y(-20.16), 16.5 * k, 40.32 * k);
        g.strokeRect(X(e * 52.5 - (e > 0 ? 5.5 : 0)), Y(-9.16), 5.5 * k, 18.32 * k);
        dot(e * 41.5, 0);
        // The arc of the penalty area, outside the box.
        const a = Math.acos(5.5 / 9.15);
        g.beginPath();
        g.arc(X(e * 41.5), Y(0), 9.15 * k, e > 0 ? Math.PI - a : -a, e > 0 ? Math.PI + a : a);
        g.stroke();
        for (const c of [-1, 1]) {
          g.beginPath();
          g.arc(X(e * 52.5), Y(c * 34), k, e > 0 ? Math.PI * (c > 0 ? 1 : 0.5) : Math.PI * (c > 0 ? 1.5 : 0), e > 0 ? Math.PI * (c > 0 ? 1.5 : 1) : Math.PI * (c > 0 ? 2 : 0.5));
          g.stroke();
        }
      }
    },
  },
};

// ---------- the plan: numbers that need no ground ----------

// The 34 corners of the block of the map (OpenStreetMap, world metres).
const OUTLINE = [
  [-1113.4, 2033.0], [-1155.7, 2134.2], [-1171.5, 2153.2], [-1182.3, 2161.9], [-1194.0, 2167.3], [-1207.2, 2170.0], [-1222.4, 2168.5], [-1257.9, 2153.9], [-1270.9, 2144.5],
  [-1279.7, 2134.5], [-1284.7, 2121.8], [-1287.0, 2109.7], [-1286.7, 2097.1], [-1280.5, 2078.3], [-1288.4, 2075.1], [-1281.0, 2056.9], [-1284.5, 2055.4], [-1263.6, 2004.5],
  [-1260.1, 2005.9], [-1252.7, 1988.0], [-1247.2, 1990.3], [-1239.2, 1972.8], [-1232.7, 1963.9], [-1224.6, 1957.8], [-1214.7, 1953.2], [-1204.4, 1949.9], [-1193.7, 1949.3],
  [-1180.2, 1950.5], [-1137.2, 1968.5], [-1126.4, 1976.2], [-1119.1, 1986.4], [-1114.5, 1996.1], [-1111.8, 2006.3], [-1110.5, 2018.3],
];
const NOTCH = [13, 20]; // the back and the two ends of the grandstand: built apart (FOYER), the wall of the stands does not follow them
const SHIFT = 6; // the pitch lies so far east of the middle of the outline
const GRAND = [-47.85, 46.35]; // the grandstand along u: its south end and its north end (corners 13 to 20 of the outline, way 131746462)
const WEST = -69; // the wall at the back of the stands in the west, straight (the outline has it 67 m to 71 m from the middle of the pitch)
const L = 42.2, R_IN = 36.5, W = 46.3, WF = 47.6; // half the straights; the inside of lane 1; the outside of lane 8; the front of the stands
const SIDE_H = 7.4, MAIN_H = 8.8; // the rim above the deck: at the open stands, at the grandstand (estimated from photographs, not measured)

const TURN = Math.atan2(OUTLINE[0][1] - OUTLINE[1][1], OUTLINE[0][0] - OUTLINE[1][0]), COS = Math.cos(TURN), SIN = Math.sin(TURN);
const RAW = OUTLINE.map(([x, z]) => [x * COS + z * SIN, -x * SIN + z * COS]);
const MID = [0, 1].map((k) => (Math.min(...RAW.map((p) => p[k])) + Math.max(...RAW.map((p) => p[k]))) / 2);
// The middle of the pitch, in the world.
const X0 = MID[0] * COS - (MID[1] + SHIFT) * SIN, Z0 = MID[0] * SIN + (MID[1] + SHIFT) * COS;
// The corners of the wall: all of the outline, but the west side runs straight at WEST from the south curve to the north curve, with a corner
// at each end of the grandstand (so that the rim is high between them and falls away beyond).
const CORNERS = RAW.flatMap(([u, v], i) => {
  const p = [u - MID[0], v - MID[1] - SHIFT];
  if (i === NOTCH[0] - 1) return [[p[0], WEST], [GRAND[0], WEST], [GRAND[1], WEST]];
  if (i === NOTCH[1] + 1) return [[p[0], WEST]];
  return i < NOTCH[0] || i > NOTCH[1] ? [p] : [];
});
const EAST_V = CORNERS[0][1]; // the back of the east stand (open, with the scoreboard)
const [U0, U1] = GRAND; // the covered stand: its two ends

// The wall: the corners, with long sides cut in pieces of at most 37 m.
const R = CORNERS.flatMap((p, i) => {
  const q = CORNERS[(i + 1) % CORNERS.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 37);
  return Array.from({ length: n }, (_, k) => [mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]);
});
const M = R.length;

// Where a ray from the middle meets the front of the stands (a stadium shape: two straights and two half circles).
function reach(du, dv, r) {
  let lo = 0, hi = 300;
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2, u = du * m;
    if (Math.hypot(u - Math.max(-L, Math.min(L, u)), dv * m) < r) lo = m;
    else hi = m;
  }
  return lo;
}
const near = (u, v) => Math.hypot(u - Math.max(-L, Math.min(L, u)), v); // how far from the middle line of the track
// T: the front of the stands, at the same angle as the wall R.
const T = R.map(([u, v]) => {
  const l = Math.hypot(u, v), t = reach(u / l, v / l, WF);
  return [(u / l) * t, (v / l) * t];
});
// Along the wall: the length up to every corner, and for every side the way out and the length.
const cum = [0];
const E = R.map((p, i) => {
  const q = R[(i + 1) % M], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
  cum.push(cum[i] + l);
  return { l, n: n[0] * (p[0] + q[0]) + n[1] * (p[1] + q[1]) > 0 ? n : [-n[0], -n[1]] };
});
// At every corner: the way out (to push a corner out by d metres, multiply by d).
const V = R.map((_, i) => {
  const a = E[(i + M - 1) % M].n, b = E[i].n, d = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / d, (a[1] + b[1]) / d];
});
// The height of the rim at every corner: high at the covered stand (from one end of the grandstand to the other), lower round the oval.
const H = R.map((_, i) => {
  let d = Infinity;
  R.forEach((p, j) => {
    const g = Math.abs(cum[i] - cum[j]);
    if (Math.abs(p[1] - WEST) < 0.05 && p[0] > U0 - 0.05 && p[0] < U1 + 0.05) d = Math.min(d, g, cum[M] - g);
  });
  const m = Math.max(0, 1 - d / 40);
  return mix(SIDE_H, MAIN_H, m * m * (3 - 2 * m));
});
// The 14 openings: [side, how far along it in metres], spread over what can be seen of the wall (not the part behind the foyer).
const OPENINGS = (() => {
  const seen = E.map((e, i) => ({ i, l: e.l, mid: [(R[i][0] + R[(i + 1) % M][0]) / 2, (R[i][1] + R[(i + 1) % M][1]) / 2] }))
    .filter(({ l, mid }) => l > 12 && !(mid[0] > U0 + 1 && mid[0] < U1 - 1 && mid[1] < -50));
  const total = seen.reduce((s, e) => s + e.l, 0), out = [];
  for (let k = 0; k < 14; k++) {
    let d = ((k + 0.5) * total) / 14;
    for (const { i, l } of seen) {
      if (d > l) d -= l;
      else {
        out.push([i, Math.min(l - 3.4, Math.max(3.4, d))]);
        break;
      }
    }
  }
  return out;
})();
// The four floodlight towers, at the four corners of the oval, 4 to 5 m outside the wall (the real places are not known). Looked up with the
// houses, paths and roads of the map: all four stand at least 6 m from a house and 4 m from a path. At the south-east corner of the oval
// a small house stands on the best place, so that tower is 14 m away from it, along the wall.
const TOWERS = [[95.5, 57.2], [96.6, -58.9], [-89.4, 58.2], [-103.4, -48.5]];

const C = {
  wall: 0xb9bbb6, band: 0xe6e7e2, frame: 0xd2d4cf, dark: 0x1f2124, seat: 0x6c7d92, step: 0xa9aca8, walk: 0xb4b6b1, cap: 0xc9cbc6,
  top: 0xd3d5d2, under: 0xece8da, column: 0x2e3033, beam: 0x9b9d98, mast: 0xc8cac6, steel: 0x3a3d41, lamp: 0xfff1d0,
  grass: 0x3d8539, track: 0x2b62ae, line: 0xf3f4ef, apron: 0xaaaaa4,
  foyer: 0xe8e3d3, glass: 0x23282d, red: 0xb3343b, white: 0xf0eee6,
};
// What the pieces of the section of a stand are made of: [colour, surface, light at night].
const LOOK = {
  wall: [C.band, KIND.paint, 0.35], step: [C.step, KIND.concrete, 0.3], seat: [C.seat, KIND.plain, 0.4], walk: [C.walk, KIND.concrete, 0.35], cap: [C.cap, KIND.concrete, 0.3],
};

// ---------- the pieces ----------

export function* stadium(t) {
  const { plain } = t;
  const ground = (u, v) => t.ground(X0 + u * COS - v * SIN, Z0 + u * SIN + v * COS);
  // The deck of pitch and track is level, so it lies above all the land under it.
  let top = -Infinity;
  for (let u = -92; u <= 92; u += 3) for (let v = -50; v <= 50; v += 3) if (near(u, v) < 48.5) top = Math.max(top, ground(u, v));
  const c = { P: Math.ceil((top + 0.1) * 20) / 20, ground, plain, K: plain ? 3 : 6 };
  const frame = (make) => standing(t, X0, 0, Z0, TURN, make);
  frame((o) => deck(o, c));
  yield;
  // Every piece is about 600 triangles or less; one `standing` call cannot yield.
  const steps = section(H[0], c.K).length;
  for (let k = 1; k < steps; k += 9) {
    frame((o) => stands(o, c, k, Math.min(steps, k + 9)));
    yield;
  }
  frame((o) => outside(o, c));
  yield;
  frame((o) => foyer(o, c));
  yield;
  frame((o) => scoreboard(o, c));
  const n = plain ? 7 : 14, half = Math.ceil(n / 2);
  frame((o) => roof(o, c, 0, half));
  yield;
  frame((o) => roof(o, c, half, n));
  yield;
  frame((o) => roofLegs(o, c));
  yield;
  frame((o) => towers(o, c));
  yield;
}

// A stadium shape of radius r round the middle line of the track: n steps on every half circle.
function oval(r, n) {
  const out = [];
  for (const [e, a0] of [[1, -Math.PI / 2], [-1, Math.PI / 2]]) {
    for (let k = 0; k <= n; k++) {
      const a = a0 + (Math.PI * k) / n;
      out.push([e * L + r * Math.cos(a), r * Math.sin(a)]);
    }
  }
  return out;
}

// The pitch, the track with its lines, and the ring round it.
function deck(o, { P, plain }) {
  const { b } = o, n = plain ? 8 : 16;
  const strip = (r0, r1, y) => {
    const A = oval(r0, n), B = oval(r1, n);
    A.forEach((p, i) => {
      const j = (i + 1) % A.length;
      flat(b, [[p[0], y, p[1]], [A[j][0], y, A[j][1]], [B[j][0], y, B[j][1]], [B[i][0], y, B[i][1]]], UP);
    });
  };
  b.use(C.grass, KIND.cloth, { night: 0.6 });
  area(b, oval(R_IN - 0.15, n), P, UP);
  // The pieces lie 3 to 5 cm over each other (not less: far away the picture flickers, and weak devices more).
  b.use(C.track, KIND.plain, { night: 0.6 });
  strip(R_IN, W, P + 0.05);
  b.use(C.apron, KIND.concrete, { night: 0.5 });
  strip(W, W + 1.7, P + 0.03);
  // White lines: the kerb, some of the lanes (they are 1.22 m wide) and the outside.
  b.use(C.line, KIND.paint, { night: 0.7 });
  for (const r of plain ? [R_IN + 0.1, W - 0.12] : [R_IN + 0.1, R_IN + 2.44, R_IN + 4.88, R_IN + 7.32, W - 0.12]) strip(r - 0.1, r + 0.1, P + 0.09);
  board(o, 'stdpitch', [[-53.3, P + 0.1, 34.8], [53.3, P + 0.1, 34.8], [53.3, P + 0.1, -34.8], [-53.3, P + 0.1, -34.8]]);
  if (plain) return;
  // The goals: posts 7.32 m apart and 2.44 m high.
  b.use(C.line, KIND.paint, { night: 0.7 });
  for (const e of [-1, 1]) {
    for (const k of [-1, 1]) b.box(e * 52.5 - 0.06, e * 52.5 + 0.06, P, P + 2.44, k * 3.66 - 0.06, k * 3.66 + 0.06, 'xXzZ');
    b.box(e * 52.5 - 0.06, e * 52.5 + 0.06, P + 2.38, P + 2.5, -3.72, 3.72);
  }
}

// The section of a stand, from the track (s = 0) to the rim (s = 1): [s, height above the deck, what it is]. `rim` is the height of the rim.
// The lower tier has K steps, then a level walk, then a wall, then the upper tier with K steps, a walk at the back and the wall of the rim.
function section(rim, K) {
  const top = rim - 1.3, lowTop = 1.1 + 0.46 * (top - 1.9), up0 = lowTop + 0.8, nodes = [[0, 0, 'wall'], [0, 1.1, 'wall']];
  const tier = (s0, s1, end, y0, y1) => {
    for (let k = 0; k < K; k++) {
      const y = mix(y0, y1, k / (K - 1));
      if (k) nodes.push([mix(s0, s1, k / K), y, 'step']);
      nodes.push([k === K - 1 ? end : mix(s0, s1, (k + 1) / K), y, k === K - 1 ? 'walk' : 'seat']);
    }
  };
  tier(0, 0.4, 0.47, 1.1, lowTop);
  nodes.push([0.47, up0, 'wall']);
  tier(0.47, 0.9, 0.955, up0, top);
  nodes.push([0.955, rim, 'wall'], [1, rim, 'cap']);
  return nodes;
}

// The terraces all round, in two tiers with steps. Simplified: all the seats have the same grey-blue.
function stands(o, { P, K }, from, to) {
  const { b } = o, sec = H.map((h) => section(h, K));
  const spot = (i, [s, y]) => [mix(T[i][0], R[i][0], s), P + y, mix(T[i][1], R[i][1], s)];
  for (let k = from; k < to; k++) {
    const [s, , kind] = sec[0][k], riser = s === sec[0][k - 1][0], [color, type, night] = LOOK[kind];
    b.use(color, type, { night });
    for (let i = 0; i < M; i++) {
      const j = (i + 1) % M;
      flat(b, [spot(i, sec[i][k - 1]), spot(j, sec[j][k - 1]), spot(j, sec[j][k]), spot(i, sec[i][k])], riser ? [-E[i].n[0], 0, -E[i].n[1]] : UP);
    }
  }
}

// The wall round the stands: light grey, a white band under the top, and 14 dark openings. People cannot go in.
function outside(o, { P, ground, plain }) {
  const { b } = o, low = R.map(([u, v]) => ground(u, v) - 1.5), high = H.map((h) => P + h);
  b.use(C.wall, KIND.concrete, { night: 0.25 });
  R.forEach((p, i) => {
    const j = (i + 1) % M, q = R[j];
    flat(b, [[p[0], low[i], p[1]], [q[0], low[j], q[1]], [q[0], high[j], q[1]], [p[0], high[i], p[1]]], [E[i].n[0], 0, E[i].n[1]], [[cum[i], low[i]], [cum[i + 1], low[j]], [cum[i + 1], high[j]], [cum[i], high[i]]]);
    o.wall(p[0], p[1], q[0], q[1], Math.min(low[i], low[j]) - 0.5, Math.max(high[i], high[j]) + 0.5);
  });
  // The band: 1.6 m high, 1.3 m under the top, standing out 0.35 m (a flat stripe on weak devices).
  b.use(C.band, KIND.paint, { night: 0.4 });
  const at = (i, d, y) => [R[i][0] + V[i][0] * d, y, R[i][1] + V[i][1] * d], out = plain ? 0.03 : 0.35;
  R.forEach((_, i) => {
    const j = (i + 1) % M, to = [E[i].n[0], 0, E[i].n[1]], y0 = [high[i] - 2.9, high[j] - 2.9], y1 = [high[i] - 1.3, high[j] - 1.3];
    flat(b, [at(i, out, y0[0]), at(j, out, y0[1]), at(j, out, y1[1]), at(i, out, y1[0])], to);
    if (plain) return;
    flat(b, [at(i, 0, y1[0]), at(j, 0, y1[1]), at(j, out, y1[1]), at(i, out, y1[0])], UP);
    flat(b, [at(i, 0, y0[0]), at(j, 0, y0[1]), at(j, out, y0[1]), at(i, out, y0[0])], DOWN);
  });
  for (const [i, d] of OPENINGS) {
    const q = R[(i + 1) % M], f = d / E[i].l, u = mix(R[i][0], q[0], f), v = mix(R[i][1], q[1], f);
    standing(o, u, 0, v, Math.atan2(E[i].n[1], E[i].n[0]), (a) => opening(a, ground(u, v), plain));
  }
}

// One opening in the wall (x runs out of the wall): dark, 4.4 m wide and 3.6 m high, with a frame.
function opening({ b }, g, plain) {
  const w = 2.2, h = 3.6;
  b.use(C.dark, KIND.plain, { night: 0.1 });
  flat(b, [[0.05, g + 0.05, w], [0.05, g + 0.05, -w], [0.05, g + h, -w], [0.05, g + h, w]], [1, 0, 0]);
  if (plain) return;
  b.use(C.frame, KIND.paint, { night: 0.35 });
  for (const k of [-1, 1]) b.box(-0.05, 0.3, g - 0.3, g + h + 0.5, k * w, k * (w + 0.55), 'XYzZ');
  b.box(-0.05, 0.4, g + h, g + h + 0.6, -w - 0.55, w + 0.55, 'XYyzZ');
}

// The back of the grandstand, the foyer: three blocks side by side, [from u, to u, how far out (v)]. In the outline of the map the two wings stand
// 7.5 m and the middle part 11.7 m behind the wall of the stands. Two floors, cream walls with a dark band of windows on each floor, a flat roof,
// and over the ground floor the red and white striped awning that a photograph of 2026 shows (the colour was restored in 2024, says Malay Mail).
// The heights are made up: the top is 9.2 m over the mean of the ground at the back, the awning 4.4 m under it; the windows and doors are guessed.
const BAYS = [[U0, -28.2, -76.5], [-28.2, 26.85, -80.65], [26.85, U1, -77.05]];
function foyer(o, { ground, plain }) {
  const { b } = o, [S, M0, N] = BAYS;
  let sum = 0;
  for (const [u0, u1, vb] of BAYS) sum += ground(u0, vb) + ground(u1, vb);
  const top = sum / 6 + 9.2, aw = top - 4.4;
  // A wall from (u0, v0) to (u1, v1) that looks along (nu, nv); people cannot go through it.
  const face = (u0, v0, u1, v1, nu, nv) => {
    const l = Math.hypot(u1 - u0, v1 - v0), g0 = ground(u0, v0) - 1.5, g1 = ground(u1, v1) - 1.5;
    flat(b, [[u0, g0, v0], [u1, g1, v1], [u1, top, v1], [u0, top, v0]], [nu, 0, nv], [[0, g0], [l, g1], [l, top], [0, top]]);
    o.wall(u0, v0, u1, v1, Math.min(g0, g1) - 0.5, top + 0.5);
  };
  b.use(C.foyer, KIND.paint, { night: 0.35 });
  face(U0, WEST, U0, S[2], -1, 0);
  face(S[0], S[2], S[1], S[2], 0, -1);
  face(S[1], S[2], S[1], M0[2], -1, 0);
  face(M0[0], M0[2], M0[1], M0[2], 0, -1);
  face(M0[1], M0[2], M0[1], N[2], 1, 0);
  face(N[0], N[2], N[1], N[2], 0, -1);
  face(U1, N[2], U1, WEST, 1, 0);
  b.use(C.top, KIND.concrete, { night: 0.3 });
  for (const [u0, u1, vb] of BAYS) flat(b, [[u0, top, WEST], [u1, top, WEST], [u1, top, vb], [u0, top, vb]], UP);
  // Windows in bays of about 6.7 m, the width of a unit of the roof, with a pilaster between: one band under the awning, one over it.
  b.use(C.glass, KIND.plain, { night: 0.1 });
  for (const [u0, u1, vb] of BAYS) {
    const n = Math.max(1, Math.round((u1 - u0) / 6.7)), s = (u1 - u0) / n, v = vb - 0.04;
    for (let k = 0; k < n; k++) {
      const a = u0 + k * s + 0.65, c = u0 + (k + 1) * s - 0.65;
      flat(b, [[a, aw - 3.3, v], [c, aw - 3.3, v], [c, aw - 0.5, v], [a, aw - 0.5, v]], [0, 0, -1]);
      if (!plain) flat(b, [[a, aw + 0.8, v], [c, aw + 0.8, v], [c, aw + 3.0, v], [a, aw + 3.0, v]], [0, 0, -1]);
    }
  }
  // The awning: 3 m out and 0.85 m lower at the edge, stripes of 1 m across (2.4 m on weak devices), cream underneath.
  for (const [u0, u1, vb] of BAYS) {
    const n = Math.max(2, Math.round((u1 - u0) / (plain ? 2.4 : 1))), s = (u1 - u0) / n, out = vb - 3, low = aw - 0.85;
    for (let k = 0; k < n; k++) {
      b.use(k % 2 ? C.white : C.red, KIND.cloth, { night: 0.35 });
      flat(b, [[u0 + k * s, aw, vb], [u0 + (k + 1) * s, aw, vb], [u0 + (k + 1) * s, low, out], [u0 + k * s, low, out]], UP);
    }
    b.use(C.under, KIND.paint, { night: 0.3 });
    flat(b, [[u0, aw, vb], [u1, aw, vb], [u1, low, out], [u0, low, out]], DOWN);
  }
}

// The old scoreboard of the east terrace, back since the restoration of 2024 (Malay Mail): a dark board on two posts, in the middle of the
// top of the stand, looking at the pitch. Its size and its place along the stand are guessed; no numbers are painted on it.
function scoreboard({ b }, { P }) {
  const v = EAST_V - 1.1, y0 = P + SIDE_H - 1.5, w = 4.4;
  b.use(C.frame, KIND.paint, { night: 0.3 });
  for (const k of [-1, 1]) b.box(k * (w - 0.7) - 0.18, k * (w - 0.7) + 0.18, y0, y0 + 3.4, v - 0.18, v + 0.18, 'xXYzZ');
  b.box(-w - 0.2, w + 0.2, y0 + 2.4, y0 + 5.5, v - 0.12, v + 0.0, 'xXyYZ');
  b.use(C.dark, KIND.plain, { night: 0.1 });
  b.box(-w, w, y0 + 2.6, y0 + 5.3, v - 0.2, v - 0.12, 'xXyYz');
}

// The roof of the grandstand (west): 14 thin shell units side by side, each one a shallow arch, so that the front edge is wavy with a point
// where two units meet. Pale on top, cream below. The columns at the back are dark.
// Back and front of the roof, and its height under the points where two units meet (back, front); the arch rises 1.5 m above the points.
// From the photographs of September 2024: the front edge is about 9 m to 10 m over the pitch, the columns are short (about 3 m to 4 m).
// The back is above the wall of the stands, the front looks at the pitch (to the east, +v).
const VB = WEST + 1.4, VF = VB + 14.4, RISE = 1.5, BACK = 11.2, FRONT = 9.9;
function roof(o, { P, plain }, from, to) {
  const { b } = o, n = plain ? 7 : 14, w = (U1 - U0) / n, [yb, yf, rise] = [P + BACK, P + FRONT, RISE];
  const arch = plain ? [0, 0.77, 1, 0.77, 0] : [0, 0.595, 0.898, 1, 0.898, 0.595, 0];
  const cut = (u0, v, y, th) => arch.map((f, m) => { const u = u0 + (w * m) / (arch.length - 1); return [[u, y + rise * f, v], [u, y + rise * f + th, v]]; });
  for (let k = from; k < to; k++) {
    const u0 = U0 + k * w, back = cut(u0, VB, yb, 0.55), front = cut(u0, VF, yf, 0.28);
    for (let m = 0; m + 1 < arch.length; m++) {
      const [bl0, bt0] = back[m], [bl1, bt1] = back[m + 1], [fl0, ft0] = front[m], [fl1, ft1] = front[m + 1];
      b.use(C.top, KIND.concrete, { night: 0.3 });
      flat(b, [bt0, bt1, ft1, ft0], UP);
      flat(b, [bl0, bl1, bt1, bt0], [0, 0, -1]);
      flat(b, [fl0, fl1, ft1, ft0], [0, 0, 1]);
      b.use(C.under, KIND.paint, { night: 0.55, lit: 0.04 });
      flat(b, [bl0, bl1, fl1, fl0], DOWN);
    }
    // The two ends of the roof.
    if (k === 0 || k === n - 1) {
      const m = k ? arch.length - 1 : 0;
      b.use(C.top, KIND.concrete, { night: 0.3 });
      flat(b, [back[m][0], front[m][0], front[m][1], back[m][1]], [k ? 1 : -1, 0, 0]);
    }
  }
}

// The columns at the back, on the last walk of the upper tier, and the beam along the back.
function roofLegs(o, { P, plain }) {
  const { b } = o, n = plain ? 7 : 14, w = (U1 - U0) / n, [yb, yf] = [P + BACK, P + FRONT];
  const yUnder = (v) => mix(yf, yb, (v - VF) / (VB - VF)), vc = VB + 0.6, y0 = P + MAIN_H - 1.7;
  b.use(C.column, KIND.concrete, { night: 0.15 });
  for (let k = 0; k <= n; k += plain ? 2 : 1) b.tube([U0 + k * w, y0, vc], [U0 + k * w, yUnder(vc), vc], 0.32, 0.28, plain ? 6 : 8, false);
  b.use(C.beam, KIND.concrete, { night: 0.2 });
  b.box(U0, U1, yb - 0.9, yb, VB - 0.05, VB + 0.9, 'xXyzZ');
  // The name on two thin posts at the back of the roof, in the middle, 16.4 m x 1.3 m: it reads from the pitch and from the street.
  const m = (U0 + U1) / 2, a = 8.2, sy = yb + RISE + 0.9, sv = VB - 0.15;
  b.use(C.steel, KIND.steel, { night: 0.3 });
  for (const k of [-1, 1]) b.box(m + k * 6.8 - 0.07, m + k * 6.8 + 0.07, yb + RISE, sy + 0.1, sv - 0.07, sv + 0.07, 'xXYzZ');
  board(o, 'merdekasign', [[m - a, sy, sv + 0.1], [m + a, sy, sv + 0.1], [m + a, sy + 1.3, sv + 0.1], [m - a, sy + 1.3, sv + 0.1]]);
  board(o, 'merdekasign', [[m + a, sy, sv - 0.1], [m - a, sy, sv - 0.1], [m - a, sy + 1.3, sv - 0.1], [m + a, sy + 1.3, sv - 0.1]]);
}

// The four floodlight towers: a slim shaft of pale concrete on a stepped foot, a platform, and a head of lamps that looks at the pitch.
// Their height (the lamps 40 m over the pitch) is estimated from the old picture.
function towers(o, { P, ground, plain }) {
  for (const [u, v] of TOWERS) standing(o, u, 0, v, Math.atan2(-v, -u), (q) => tower(q, ground(u, v), P, plain));
}

function tower({ b, wall }, g, P, plain) {
  const top = P + 38, head = P + 40.2, tilt = 0.32;
  b.use(C.mast, KIND.concrete, { night: 0.2 });
  b.box(-2, 2, g - 1.5, g + 1.4, -2, 2, 'xXYzZ');
  b.box(-1.5, 1.5, g + 1.4, g + 3.4, -1.5, 1.5, 'xXYzZ');
  b.tube([0, g + 3.2, 0], [0, top, 0], 1.0, 0.55, plain ? 6 : 10, false);
  b.use(C.steel, KIND.steel, { night: 0.3 });
  b.box(-1.8, 1.8, top - 0.1, top + 0.1, -1.8, 1.8);
  // The head: a square frame of 6.2 m x 5.4 m, tilted down; its face is a panel of lamps that shines.
  const N = [Math.cos(tilt), -Math.sin(tilt), 0], Up = [Math.sin(tilt), Math.cos(tilt), 0], Rt = [0, 0, 1];
  const at = (a, h, d) => [0.9 + Rt[0] * a + Up[0] * h + N[0] * d, head + Rt[1] * a + Up[1] * h + N[1] * d, Rt[2] * a + Up[2] * h + N[2] * d];
  const [A, B, D] = [3.1, 2.7, -0.6], neg = (a) => a.map((x) => -x);
  b.use(C.lamp, KIND.tile, { glow: 0.9 });
  flat(b, [at(-A, -B, 0), at(A, -B, 0), at(A, B, 0), at(-A, B, 0)], N);
  b.use(C.steel, KIND.steel, { night: 0.3 });
  flat(b, [at(-A, -B, D), at(A, -B, D), at(A, B, D), at(-A, B, D)], neg(N));
  flat(b, [at(-A, B, 0), at(A, B, 0), at(A, B, D), at(-A, B, D)], Up);
  flat(b, [at(-A, -B, 0), at(A, -B, 0), at(A, -B, D), at(-A, -B, D)], neg(Up));
  for (const k of [-1, 1]) flat(b, [at(k * A, -B, 0), at(k * A, B, 0), at(k * A, B, D), at(k * A, -B, D)], Rt.map((x) => x * k));
  if (!plain) for (const k of [-1, 1]) b.beam([0, top - 0.1, 0], at(k * 2.4, -B, D), 0.22);
  // Nobody comes close to the foot.
  for (const [x0, z0, x1, z1] of [[-2.3, -2.3, 2.3, -2.3], [2.3, -2.3, 2.3, 2.3], [2.3, 2.3, -2.3, 2.3], [-2.3, 2.3, -2.3, -2.3]]) wall(x0, z0, x1, z1, g - 2, g + 5);
}
