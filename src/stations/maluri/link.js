// Entrance C of the MRT above the ground, on the way on foot to the LRT: the building over the long escalator, where the covered way begins.
// Looked at on 26 December 2026 (OpenStreetMap way 516568226, photos of Wikimedia Commons, Street View of May 2024), see docs/places/maluri.md,
// "Entrance C". What is known: the outline (an L of 61 m, 11 m wide in the north-west and 16 m wide in the south-east), a tall dark wall along
// Jalan Cheras with a white foot, mosaic panels in yellow, blue, green, orange and white on the south-east end and on the side to the covered way,
// and a lower pavilion at the south-east end with glass walls and a white roof, where the covered way starts. What is not known: the heights
// (read from pictures, by eye, good to 2 m), what is inside, and where exactly the mosaic stops on the walls.

import { toWorld } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';
import { flat } from '../../world/fronts.js';
import { GRANITE, STEEL } from '../parts.js';

// The building has its own axes: a runs from its north-west end to the south-east, parallel to Jalan Cheras, and c from the road
// side to the covered way (west-south-west). Metres, from its eastern corner at the road.
const ORIGIN = [1740.7, 3729.2], A = [0.5395, 0.8419], C = [-0.8419, 0.5395];
export const world = (a, c) => [ORIGIN[0] + A[0] * a + C[0] * c, ORIGIN[1] + A[1] * a + C[1] * c];
export const inverse = ([x, z]) => [(x - ORIGIN[0]) * A[0] + (z - ORIGIN[1]) * A[1], (x - ORIGIN[0]) * C[0] + (z - ORIGIN[1]) * C[1]];

export const NARROW = 11.1, WIDE = 15.95; // across, in the north-west part and in the south-east part
export const STEP = 33.5, TOWER = 48, END = 61.2; // along: where the wide part begins, where the pavilion begins, the south-east end
const HIGH = 14.6, CROWN = 17.4; // above the lowest ground: the dark walls, and the mosaic on the tower
const FOOT = 0.55, WHITE = 2.9; // the black stone, and the white panels above it, from the ground up

const DARK = 0x2b2f36, BAND = 0xd9dbda, ROOF = 0xc9cccd, FASCIA = 0xeceae4, PANE = 0x6f8fa6, BACK = 0x56636e;
const TILES = [0xf2d12e, 0xf2d12e, 0xe8a91c, 0x2158c9, 0x2158c9, 0x9ccb98, 0xaed6a6, 0xeeeeea, 0xeeeeea, 0xe2e2dd, 0xc3c6c3, 0xb4b8b6];
const WIDTHS = [0.45, 0.9, 0.65, 1.15, 0.55, 0.85, 0.75, 1];
const HEIGHTS = [1.2, 1.7, 0.95, 1.45, 2, 1.1];
const hash = (i, j, k) => (Math.imul(i + 1, 73856093) ^ Math.imul(j + 7, 19349663) ^ Math.imul(k + 3, 83492791)) >>> 0;

// Where the covered way leaves the pavilion through its wall on the side of the LRT: from where to where along the wall, and the heights of the
// floor of the opening, of its top, and of the underside of the roof of the pavilion.
export function opening(bridge) {
  const [a0, c0] = inverse(toWorld(bridge.frame, 0, 0)), [a1, c1] = inverse(toWorld(bridge.frame, 1, 0));
  const exit = a0 + ((a1 - a0) * (WIDE - c0)) / (c1 - c0), reach = (bridge.half + 0.45) / Math.abs(c1 - c0);
  const lintel = bridge.y + bridge.high + 0.62;
  return { hole: [exit - reach, exit + reach], sill: bridge.y - 0.62, lintel, pavilion: lintel + 0.5 };
}

export function* house(t, leg, ground) {
  const { b, g, plain } = t, { frame } = leg, k = plain ? 2 : 1;
  const bridge = t.s.passage.plan.legs.find((l) => l.id === 'bridge');
  const local = ([x, z]) => [(x - frame.x) * frame.tx + (z - frame.z) * frame.tz, (z - frame.z) * frame.tx - (x - frame.x) * frame.tz];
  const loc = (p) => local(world(...p));
  const land = (p) => ground.at(...world(...p));
  const low = Math.min(...[[0, 0], [0, NARROW], [STEP, WIDE], [END, 0], [END, WIDE], [TOWER, 0], [TOWER, WIDE]].map(land));
  const roofAt = (y) => low + y;

  const { hole, sill, lintel, pavilion } = opening(bridge);

  // A wall from corner `from` to corner `to`, looking out along `out`: its quads in the frame of the leg.
  const wall = (from, to, out) => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]), along = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
    const at = (s, o = 0) => [from[0] + along[0] * s + out[0] * o, from[1] + along[1] * s + out[1] * o];
    const [m, n] = [loc(from), loc([from[0] + out[0], from[1] + out[1]])], dir = [n[0] - m[0], 0, n[1] - m[1]];
    const ground = (s) => land(at(s));
    const peak = Math.max(...[0, long / 2, long].map(ground));
    return {
      long, at, ground, dir, peak,
      quad: (s0, s1, y0, y1, o = 0) => { const [[u0, v0], [u1, v1]] = [loc(at(s0, o)), loc(at(s1, o))]; return [[u0, y0, v0], [u1, y0, v1], [u1, y1, v1], [u0, y1, v0]]; },
      solid: (s0, s1, lo, hi) => t.wall(...loc(at(s0)), ...loc(at(s1)), lo, hi),
    };
  };

  // Panels in columns of changing width, each column cut into panels of changing height.
  const mosaic = (w, s0, s1, y0, y1, seed, shift = 0) => {
    for (let s = s0, i = 0; s < s1 - 0.02; i++) {
      const wide = Math.min(WIDTHS[(i + seed) % WIDTHS.length] * k, s1 - s);
      for (let y = y0, j = 0; y < y1 - 0.02; j++) {
        const high = Math.min(HEIGHTS[(i * 2 + j + seed) % HEIGHTS.length] * k, y1 - y);
        flat(b.use(TILES[hash(i, j, seed) % TILES.length], KIND.paint, { night: 0.5, lit: 0.06 }), w.quad(s + shift, s + wide + shift, y, y + high), w.dir);
        y += high;
      }
      s += wide;
    }
  };

  // The black stone at the foot, following the ground, up to the same height all along the wall.
  const plinth = (w, s0, s1) => {
    const top = w.peak + FOOT, n = Math.max(1, Math.ceil((s1 - s0) / (plain ? 12 : 5)));
    for (let i = 0; i < n; i++) {
      const [p, q] = [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n], [y0, y1] = [w.ground(p), w.ground(q)];
      const [[u0, v0], [u1, v1]] = [loc(w.at(p, 0.05)), loc(w.at(q, 0.05))];
      flat(b.use(GRANITE, KIND.tile, { night: 0.35 }), [[u0, y0 - 0.5, v0], [u1, y1 - 0.5, v1], [u1, top, v1], [u0, top, v0]], w.dir);
    }
    return top;
  };

  // A dark wall with a white foot, from s0 to s1, up to `top` above the lowest ground.
  const dark = (w, s0, s1, top) => {
    const foot = plinth(w, s0, s1);
    flat(b.use(BAND, KIND.panel, { night: 0.5, lit: 0.05 }), w.quad(s0, s1, foot, roofAt(WHITE)), w.dir);
    flat(b.use(DARK, KIND.panel, { night: 0.35 }), w.quad(s0, s1, roofAt(WHITE), roofAt(top)), w.dir);
  };

  // The outline of the whole building, for people who bump into it.
  const hi = roofAt(HIGH);
  const enough = (from, to, top) => t.wall(...loc(from), ...loc(to), Math.min(land(from), land(to)) - 1, top);

  // ---- the tall part ----
  const nnw = wall([0, NARROW], [0, 0], [-1, 0]), road = wall([0, 0], [TOWER, 0], [0, -1]), side = wall([STEP, NARROW], [0, NARROW], [0, 1]);
  const step = wall([STEP, WIDE], [STEP, NARROW], [-1, 0]), tower = wall([TOWER, WIDE], [STEP, WIDE], [0, 1]), end = wall([TOWER, 0], [TOWER, WIDE], [1, 0]);
  dark(nnw, 0, NARROW, HIGH);
  dark(road, 0, TOWER, HIGH);
  dark(side, 0, STEP, HIGH);
  yield;
  // The mosaic: on the wall to the covered way, on the step beside it, high on the end over the pavilion and as a crown along the road.
  const crown = wall([STEP, NARROW], [STEP, 0], [-1, 0]); // the face of the tower over the north-west part
  mosaic(tower, 0, tower.long, plinth(tower, 0, tower.long), roofAt(CROWN), 3);
  mosaic(step, 0, step.long, plinth(step, 0, step.long), roofAt(CROWN), 7);
  mosaic(end, 0, end.long, pavilion, roofAt(CROWN), 5);
  mosaic(crown, 0, crown.long, roofAt(HIGH), roofAt(CROWN), 9);
  mosaic(road, 0, TOWER - STEP, roofAt(HIGH), roofAt(CROWN), 11, STEP);
  yield;
  // Flat roofs: over the north-west part, and over the tower that is higher.
  const lid = (corners, y, colour, kind) => flat(b.use(colour, kind, { night: 0.3 }), corners.map((p) => { const [u, v] = loc(p); return [u, y, v]; }), [0, 1, 0]);
  lid([[0, 0], [0, NARROW], [STEP, NARROW], [STEP, 0]], hi, ROOF, KIND.concrete);
  lid([[STEP, 0], [STEP, WIDE], [TOWER, WIDE], [TOWER, 0]], roofAt(CROWN), ROOF, KIND.concrete);

  // ---- the pavilion ----
  const [roadP, endP, sideP] = [wall([TOWER, 0], [END, 0], [0, -1]), wall([END, 0], [END, WIDE], [1, 0]), wall([END, WIDE], [TOWER, WIDE], [0, 1])];
  for (const w of [roadP, endP]) {
    const top = plinth(w, 0, w.long), glass = top + 1.4;
    mosaic(w, 0, w.long, top, glass, 13);
    flat(g.use(PANE, KIND.glass, { glow: 0.55 }), w.quad(0, w.long, glass, pavilion - 0.45, 0.12), w.dir);
    flat(b.use(BACK, KIND.panel, { night: 0.7, lit: 0.35 }), w.quad(0, w.long, glass, pavilion - 0.45, -0.3), w.dir);
    b.use(STEEL, KIND.steel, { night: 0.5 });
    const n = Math.max(1, Math.round(w.long / (plain ? 6.6 : 2.2)));
    for (let i = 0; i <= n; i++) {
      const [u, v] = loc(w.at((w.long * i) / n, 0.14));
      b.beam([u, glass, v], [u, pavilion - 0.45, v], 0.07, 0.09);
    }
    yield;
  }
  // On the side of the covered way: white panels with mosaic at the foot, and the opening where the covered way goes out.
  const foot = plinth(sideP, 0, sideP.long), [s0, s1] = [END - hole[1], END - hole[0]]; // the wall runs from the end back to the tower
  const piece = (from, to, lo, up, tiles) => {
    if (to - from < 0.05) return;
    const mid = tiles ? Math.min(up, lo + 3) : lo;
    if (tiles) mosaic(sideP, from, to, lo, mid, 17);
    if (up - mid > 0.05) flat(b.use(BAND, KIND.panel, { night: 0.5, lit: 0.05 }), sideP.quad(from, to, mid, up), sideP.dir);
  };
  piece(0, s0, foot, pavilion - 0.45, true);
  piece(s1, sideP.long, foot, pavilion - 0.45, true);
  piece(s0, s1, foot, sill, true);
  piece(s0, s1, lintel, pavilion - 0.45, false);
  // The roof of the pavilion: a white slab that reaches out over the glass.
  const over = 0.9, edge = [[TOWER, -over], [END + over, -over], [END + over, WIDE + 0.4], [TOWER, WIDE + 0.4]];
  const ring = (y) => edge.map((p) => { const [u, v] = loc(p); return [u, y, v]; });
  const [mu, mv] = loc([(TOWER + END) / 2, WIDE / 2]);
  flat(b.use(FASCIA, KIND.panel, { night: 0.5, lit: 0.2 }), ring(pavilion - 0.45), [0, -1, 0]);
  flat(b.use(0xd9dddf, KIND.ribs, { night: 0.06 }), ring(pavilion), [0, 1, 0]);
  b.use(0xc6cbce, KIND.panel, { night: 0.3 });
  for (let i = 0; i < 3; i++) {
    const [p, q] = [loc(edge[i]), loc(edge[i + 1])], out = [(p[0] + q[0]) / 2 - mu, 0, (p[1] + q[1]) / 2 - mv];
    flat(b, [[p[0], pavilion - 0.45, p[1]], [q[0], pavilion - 0.45, q[1]], [q[0], pavilion, q[1]], [p[0], pavilion, p[1]]], out);
  }

  // ---- people bump into it ----
  const ends = [[[0, 0], [0, NARROW]], [[0, NARROW], [STEP, NARROW]], [[STEP, NARROW], [STEP, WIDE]], [[STEP, WIDE], [TOWER, WIDE]], [[END, WIDE], [END, 0]], [[END, 0], [0, 0]]];
  for (const [from, to] of ends) enough(from, to, roofAt(CROWN));
  // the pavilion side, with the hole: the wall at both ends of it, and above and below it
  const sw = (a) => [a, WIDE], floor = Math.min(land(sw(hole[0])), land(sw(hole[1]))) - 1;
  enough(sw(TOWER), sw(hole[0]), pavilion);
  enough(sw(hole[1]), sw(END), pavilion);
  t.wall(...loc(sw(hole[0])), ...loc(sw(hole[1])), floor, sill);
  t.wall(...loc(sw(hole[0])), ...loc(sw(hole[1])), lintel, pavilion);
}
