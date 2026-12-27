// Entrance C of the MRT above the ground, on the way on foot to the LRT: the building over the long escalator, where the covered way begins.
// Looked at on 26 December 2026 (OpenStreetMap way 516568226, photos of Wikimedia Commons, Street View of May 2024), see docs/places/maluri.md,
// "Entrance C". What is known: the outline (an L of 61 m, 11 m wide in the north-west and 16 m wide in the south-east), a tall dark wall along
// Jalan Cheras with a white foot, mosaic panels in yellow, blue, green, orange and white on the south-east end and on the side to the covered way,
// and a lower pavilion at the south-east end with glass walls and a white roof, where the covered way starts. What is not known: the heights
// (read from pictures, by eye, good to 2 m), and where exactly the mosaic stops on the walls.
// The hall behind the glass: glasshall.js. The numbers of the building: building.js.

import { toWorld } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';
import { flat } from '../../world/fronts.js';
import { GLASS, GRANITE } from '../parts.js';
import { BAND as OVER, BAR, COLUMN, END, HIGH as INSIDE, LINING, NARROW, ROOF, STEP, TOWER, WIDE, inFrame, inverse, opening, world } from './building.js';
import { GRANITE as FLOOR } from './glasshall.js';

const HIGH = 14.6, CROWN = 17.4; // above the lowest ground: the dark walls, and the mosaic on the tower
const FOOT = 0.55, WHITE = 2.9; // the black stone, and the white panels above it, from the ground up

const DARK = 0x2b2f36, BAND = 0xd9dbda, TOP = 0xc9cccd, FASCIA = 0xeceae4, PANE = 0x6f8fa6, BACK = 0x56636e, GRID = 0x4d5359;
const TILES = [0xf2d12e, 0xf2d12e, 0xe8a91c, 0x2158c9, 0x2158c9, 0x9ccb98, 0xaed6a6, 0xeeeeea, 0xeeeeea, 0xe2e2dd, 0xc3c6c3, 0xb4b8b6];
const WIDTHS = [0.45, 0.9, 0.65, 1.15, 0.55, 0.85, 0.75, 1];
const HEIGHTS = [1.2, 1.7, 0.95, 1.45, 2, 1.1];
const hash = (i, j, k) => (Math.imul(i + 1, 73856093) ^ Math.imul(j + 7, 19349663) ^ Math.imul(k + 3, 83492791)) >>> 0;

export function* house(t, leg, ground) {
  const { b, g, plain } = t, { frame } = leg, k = plain ? 2 : 1;
  const bridge = t.s.passage.plan.legs.find((l) => l.id === 'bridge');
  const loc = (p) => inFrame(frame, world(...p));
  const land = (p) => ground.at(...world(...p));
  const low = Math.min(...[[0, 0], [0, NARROW], [STEP, WIDE], [END, 0], [END, WIDE], [TOWER, 0], [TOWER, WIDE]].map(land));
  const roofAt = (y) => low + y;

  const { hole, sill, lintel } = opening(bridge), floor = bridge.y, head = floor + INSIDE, under = head + 0.03, pavilion = floor + ROOF; // under: hidden by the ceiling of the hall, which hangs at head
  const [start] = inverse(toWorld(frame, leg.long, 0)); // where the hall of glass begins, at the head of the escalator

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
  mosaic(tower, TOWER - start, tower.long, plinth(tower, TOWER - start, tower.long), roofAt(CROWN), 3);
  mosaic(tower, 0, TOWER - start, head, roofAt(CROWN), 3); // over the panes of the hall
  mosaic(step, 0, step.long, plinth(step, 0, step.long), roofAt(CROWN), 7);
  mosaic(end, 0, end.long, pavilion, roofAt(CROWN), 5);
  mosaic(crown, 0, crown.long, roofAt(HIGH), roofAt(CROWN), 9);
  mosaic(road, 0, TOWER - STEP, roofAt(HIGH), roofAt(CROWN), 11, STEP);
  yield;
  // Flat roofs: over the north-west part, and over the tower that is higher.
  const lid = (corners, y, colour, kind) => flat(b.use(colour, kind, { night: 0.3 }), corners.map((p) => { const [u, v] = loc(p); return [u, y, v]; }), [0, 1, 0]);
  lid([[0, 0], [0, NARROW], [STEP, NARROW], [STEP, 0]], hi, TOP, KIND.concrete);
  lid([[STEP, 0], [STEP, WIDE], [TOWER, WIDE], [TOWER, 0]], roofAt(CROWN), TOP, KIND.concrete);
  // The sun must not shine through this closed part. Only what looks away from it throws a shadow, so the walls and roofs have an inner side, 3 cm behind
  // the outer one. Nobody sees it. It goes down to where the escalator is drawn with the city. Weak devices draw no shadows.
  if (!plain) {
    const root = Math.min(low, leg.top) - 1, peak = roofAt(CROWN), hidden = b.use(DARK, KIND.paint);
    const inner = (w, s0, s1, y0, y1) => flat(hidden, w.quad(s0, s1, y0, y1, -0.03), w.dir.map((k) => -k));
    for (const w of [nnw, side]) inner(w, 0, w.long, root, hi);
    inner(road, 0, STEP, root, hi);
    inner(road, STEP, TOWER, root, peak);
    inner(step, 0, step.long, root, peak);
    inner(crown, 0, crown.long, hi, peak);
    inner(end, 0, end.long, pavilion, peak);
    inner(tower, 0, TOWER - start, head, peak);
    inner(tower, TOWER - start, tower.long, root, peak);
    for (const [a0, a1, c1, y] of [[0, STEP, NARROW, hi], [STEP, TOWER, WIDE, peak]]) flat(hidden, [[a0, 0], [a0, c1], [a1, c1], [a1, 0]].map((p) => { const [u, v] = loc(p); return [u, y - 0.03, v]; }), [0, -1, 0]);
  }

  // ---- the hall of glass ----
  // Panes in a grid of dark steel over a foot of mosaic, and what is below the floor of the hall is dark.
  const [roadP, endP, sideP] = [wall([TOWER, 0], [END, 0], [0, -1]), wall([END, 0], [END, WIDE], [1, 0]), wall([END, WIDE], [start, WIDE], [0, 1])];
  const panes = (w, s0, s1, from = floor) => {
    const low = from > floor ? from : plinth(w, s0, s1) + 1.4;
    if (from === floor) {
      mosaic(w, s0, s1, low - 1.4, low, 13);
      flat(g.use(PANE, KIND.glass, { glow: 0.12 }), w.quad(s0, s1, low, floor, 0.12), w.dir);
      flat(b.use(BACK, KIND.panel, { night: 0.5, lit: 0.1 }), w.quad(s0, s1, low, floor + 0.02, -0.02), w.dir);
    }
    flat(g.use(GLASS, KIND.glass, { glow: 0.03 }), w.quad(s0, s1, from, under, 0.12), w.dir);
    b.use(GRID, KIND.paint, { night: 0.4, lit: 0.12 });
    const n = Math.max(1, Math.round((s1 - s0) / (plain ? 4.4 : 2.2)));
    for (let i = 0; i <= n; i++) {
      const [u, v] = loc(w.at(s0 + ((s1 - s0) * i) / n, 0.02));
      b.beam([u, low, v], [u, under, v], 0.12, 0.18);
    }
    for (const h of from > floor ? [from] : [floor, floor + BAR]) { const [p, q] = [loc(w.at(s0, -0.02)), loc(w.at(s1, -0.02))]; b.beam([p[0], h, p[1]], [q[0], h, q[1]], 0.22, 0.2); }
  };
  panes(roadP, 0, roadP.long);
  yield;
  panes(endP, 0, endP.long);
  yield;
  // On the side of the covered way: panes, then what stands behind the column, the opening with a white band and panes over it, and panes up to the end.
  // The wall runs from the end back to the head of the escalator.
  const [s0, s1, s2] = [END - hole[1], END - hole[0], END - COLUMN.foot[0]], foot = plinth(sideP, s0, s2);
  const white = (from, to, lo, up) => flat(b.use(BAND, KIND.panel, { night: 0.5, lit: 0.05 }), sideP.quad(from, to, lo, up), sideP.dir);
  panes(sideP, 0, s0);
  panes(sideP, s2, sideP.long);
  yield;
  mosaic(sideP, s0, s1, foot, sill, 17);
  mosaic(sideP, s1, s2, foot, floor, 17);
  white(s1, s2, floor, floor + OVER);
  white(s0, s1, lintel, floor + OVER);
  panes(sideP, s0, s2, floor + OVER);
  // What one sees through the panes from far away, as long as the hall itself is not drawn: its floor, its ceiling and the wall at the escalator.
  const back = LINING - 0.2; // between the dark face of the wall along the road and the panels of the hall, away from both
  lid([[start, back], [start, WIDE], [TOWER, WIDE], [TOWER, back]], floor - 0.03, FLOOR, KIND.concrete);
  lid([[END, WIDE], [TOWER, WIDE], [TOWER, back], [TOWER, 0], [END, 0]], floor - 0.03, FLOOR, KIND.concrete);
  const rear = wall([start - back, back], [start - back, WIDE], [1, 0]), mouth = [-1, 1].map((k) => inverse(toWorld(frame, leg.long, k * leg.half))[1] - back);
  b.use(BAND, KIND.panel, { night: 0.5, lit: 0.1 });
  for (const [from, to, lo] of [[0, mouth[0], floor], [mouth[1], rear.long, floor], [...mouth, floor + leg.high]]) flat(b, rear.quad(from, to, lo, head), rear.dir);
  for (const w of [wall([TOWER, back], [start - back, back], [0, 1]), wall([TOWER - 0.02, 0.05], [TOWER - 0.02, back], [1, 0])]) flat(b, w.quad(0, w.long, floor, head), w.dir);
  // The roof of the pavilion: a white slab that reaches out over the glass.
  const over = 0.9, edge = [[TOWER, -over], [END + over, -over], [END + over, WIDE + 0.4], [TOWER, WIDE + 0.4]];
  const ring = (y) => edge.map((p) => { const [u, v] = loc(p); return [u, y, v]; });
  const [mu, mv] = loc([(TOWER + END) / 2, WIDE / 2]);
  b.use(FASCIA, KIND.panel, { night: 0.5, lit: 0.2 });
  flat(b, ring(under), [0, -1, 0]);
  flat(b, [[start - back, back], [TOWER, back], [TOWER, WIDE + 0.13], [start - back, WIDE + 0.13]].map((p) => { const [u, v] = loc(p); return [u, under, v]; }), [0, -1, 0]);
  flat(b.use(0xd9dddf, KIND.ribs, { night: 0.06 }), ring(pavilion), [0, 1, 0]);
  if (!plain) flat(b, ring(pavilion - 0.02), [0, -1, 0]); // for the shadow, as above: the one below lies too near to the ceiling
  b.use(0xc6cbce, KIND.panel, { night: 0.3 });
  for (let i = 0; i < 3; i++) {
    const [p, q] = [loc(edge[i]), loc(edge[i + 1])], out = [(p[0] + q[0]) / 2 - mu, 0, (p[1] + q[1]) / 2 - mv];
    flat(b, [[p[0], head, p[1]], [q[0], head, q[1]], [q[0], pavilion, q[1]], [p[0], pavilion, p[1]]], out);
  }

  // ---- people bump into it ----
  const ends = [[[0, 0], [0, NARROW]], [[0, NARROW], [STEP, NARROW]], [[STEP, NARROW], [STEP, WIDE]], [[STEP, WIDE], [TOWER, WIDE]], [[END, WIDE], [END, 0]], [[END, 0], [0, 0]]];
  for (const [from, to] of ends) enough(from, to, roofAt(CROWN));
  // the side of the covered way, with the hole: the wall at both ends of it, and above and below it
  const sw = (a) => [a, WIDE], bottom = Math.min(land(sw(hole[0])), land(sw(hole[1]))) - 1;
  enough(sw(TOWER), sw(hole[0]), pavilion);
  enough(sw(hole[1]), sw(END), pavilion);
  t.wall(...loc(sw(hole[0])), ...loc(sw(hole[1])), bottom, sill);
  t.wall(...loc(sw(hole[0])), ...loc(sw(hole[1])), lintel, pavilion);
}
