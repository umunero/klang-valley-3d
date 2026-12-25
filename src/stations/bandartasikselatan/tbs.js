// TBS, Terminal Bersepadu Selatan, the bus terminal beside Bandar Tasik Selatan. What the pictures show (Street View, Google satellite view, 2026; the
// notes are in docs/places/bandartasikselatan.md): a long grey and white block on legs, over the bus bays, with ribbons of green-tinted windows
// on two floors; the covered bridge from the stations meets its south-east face, 10.6 m over the ground, at a glass entrance under a blue name plate; and
// round the west end a huge white canopy of tubular steel on tall white round columns. Inside there is nothing: the way ends at the doors.
// The block and the canopy of the map are hidden (`hide` in shared/stations.js) and drawn here with the same corners. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { DOWN, UP, area, flat, front, mix, slab } from '../../world/fronts.js';
import { LAMP, tactile } from '../parts.js';
import { TBS } from './plan.js';

const WHITE = 0xeceeed, GREY = 0xc4c8ca, SOFFIT = 0x676d72, GREEN = 0x6d9b95, GLASS = 0xa9c8d0, CONCRETE = 0xb4b2ab;

export const BOARDS = {
  tbs: { text: 'TERMINAL BERSEPADU SELATAN', ink: '#ffffff', back: '#1f4aa0', w: 1000, h: 100 },
  entrance: { text: 'Bus tickets', sub: 'Tiket bas  ·  Departures', ink: '#ffffff', back: '#2f343b', w: 420, h: 112 },
  taxi: { text: 'TEKSI SAHAJA', sub: 'Taxi only', ink: '#222', back: '#f2c40e', w: 360, h: 100 },
};

const [D, A, E, B, C] = TBS.corners;
export const FACE = front(A, B); // the long south-east face: s along it from A, o out of the block (to the south-east)
// The corner of the map at the door lies 0.4 m off the line from A to B: the frame of the entrance is that line moved to it.
const SHIFT = (E[0] - A[0]) * FACE.out[0] + (E[1] - A[1]) * FACE.out[2];
export const ENTRY = front([A[0] + FACE.out[0] * SHIFT, A[1] + FACE.out[2] * SHIFT], [B[0] + FACE.out[0] * SHIFT, B[1] + FACE.out[2] * SHIFT]);
export const AT_DOOR = (E[0] - A[0]) * FACE.along[0] + (E[1] - A[1]) * FACE.along[2]; // metres along that face to the main door
export const FLOOR_DOOR = 10.62; // the floor of the entrance, over the ground there (the bridge arrives at this height)

// A point on the south-east face: s along it, o out of the block (negative: into it), y absolute.
export const at = (s, o, y) => FACE.at(s, y, o);
const atDoor = (s, o, y) => ENTRY.at(s, y, o); // the same at the entrance

const ring = [D, A, E, B, C];

// The block: soffit, five walls with ribbons of windows, the roof, columns under it, and the entrance.
export function* block(t) {
  const { b, plain, wall, ground } = t, { low, high } = TBS, base = ground(...E);
  b.use(SOFFIT, KIND.paint, { night: 0.5 });
  area(b, ring, base + low, DOWN);
  b.use(CONCRETE, KIND.concrete, { night: 0.1 });
  area(b, ring, base + high, UP);
  yield;
  // Each wall is a long front: a spandrel at the foot, a ribbon of green windows, the spandrel at the floor of the upper level, a second ribbon,
  // and a white parapet; white ribs every 8 m (16 m on weak devices).
  const levels = [[low, low + 0.7, GREY, KIND.panel], [low + 0.7, low + 3.9, GREEN, KIND.glass], [low + 3.9, low + 5.1, GREY, KIND.panel], [low + 5.1, high - 1.5, GREEN, KIND.glass], [high - 1.5, high, WHITE, KIND.panel]];
  for (let i = 0; i < ring.length; i++) {
    const w = front(ring[i], ring[(i + 1) % ring.length]), n = Math.max(1, Math.round(w.long / (plain ? 16 : 8)));
    for (const [y0, y1, color, kind] of levels) {
      b.use(color, kind, kind === KIND.glass ? { glow: 0.1, night: 0.25 } : { night: 0.35 });
      flat(b, [w.at(0, base + y0, 0), w.at(w.long, base + y0, 0), w.at(w.long, base + y1, 0), w.at(0, base + y1, 0)], w.out);
    }
    b.use(WHITE, KIND.paint, { night: 0.45 });
    for (let k = 1; k < n; k++) {
      const s = (w.long * k) / n;
      flat(b, [w.at(s - 0.18, base + low, 0.03), w.at(s + 0.18, base + low, 0.03), w.at(s + 0.18, base + high - 1.5, 0.03), w.at(s - 0.18, base + high - 1.5, 0.03)], w.out);
    }
    yield;
  }
  // Columns under the block: round and white, along the long faces and in a row between them.
  const step = plain ? 24 : 12, r = 0.55, sides = plain ? 6 : 10;
  b.use(WHITE, KIND.steel, { night: 0.4 });
  const column = (x, z) => {
    const g0 = ground(x, z);
    b.tube([x, g0 - 0.2, z], [x, base + low, z], r, r, sides, false);
    for (const [p, q] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) wall(x + p * r * 0.8, z + q * r * 0.8, x + q * r * 0.8, z - p * r * 0.8, g0 - 0.2, base + low);
  };
  const long = FACE.long, deep = Math.hypot(D[0] - A[0], D[1] - A[1]);
  for (const o of [-2.5, -deep / 2, -deep + 2.5]) {
    for (let s = 6; s < long - 3; s += step) {
      // The way in is up on the bridge, but the stair tower and the lift stand under it: no column in the middle of the front where people come out.
      if (o === -2.5 && Math.abs(s - AT_DOOR) < 5) continue;
      const [x, , z] = at(s, o, 0);
      column(x, z);
    }
    yield;
  }
  for (const s of [3, long - 3]) {
    for (let o = -deep / 4; o > -deep + 6; o -= deep / 4) {
      const [x, , z] = at(s, o, 0);
      column(x, z);
    }
  }
  // The bus bays are lit all night: lamps under the soffit in two rows, one along the front and one in the middle.
  if (!plain) {
    b.use(LAMP, 0, { glow: 0.9 });
    const y = base + low - 0.03;
    for (const o of [-1.6, -deep / 2]) for (let s = 6; s < long - 3; s += 12) flat(b, [at(s - 1.2, o - 0.15, y), at(s + 1.2, o - 0.15, y), at(s + 1.2, o + 0.15, y), at(s - 1.2, o + 0.15, y)], DOWN);
  }
  entrance(t, base + FLOOR_DOOR);
}

// The entrance: a glass wall 13 m wide in the south-east face, with the doors in the middle, a white canopy over them, and the blue plate over that. The
// bridge ends here: a wall in front of the glass stops people at the doors, and a board says where the doors lead.
function entrance(t, deck) {
  const { b, g, wall, part, move, signs } = t, S = AT_DOOR, half = 6.5;
  const P = (s, o, h) => atDoor(S + s, o, deck + h);
  b.use(WHITE, KIND.paint, { night: 0.45 });
  for (const s of [-half, -3.3, 0, 3.3, half]) b.beam(P(s, 0.1, 0), P(s, 0.1, 3), 0.16, 0.2);
  b.beam(P(-half, 0.1, 3), P(half, 0.1, 3), 0.2, 0.3);
  b.beam(P(-half, 0.1, 0.05), P(half, 0.1, 0.05), 0.2, 0.2);
  g.use(GLASS, KIND.glass, { glow: 0.08 });
  for (const [s0, s1] of [[-half, -3.3], [-3.3, 0], [0, 3.3], [3.3, half]]) flat(g, [P(s0, 0.06, 0.1), P(s1, 0.06, 0.1), P(s1, 0.06, 2.95), P(s0, 0.06, 2.95)], ENTRY.out);
  // A canopy over the doors: white, 1.4 m deep.
  b.use(WHITE, KIND.panel, { night: 0.45, lit: 0.2 });
  slab(b, ENTRY, S - half - 0.6, S + half + 0.6, deck + 3.0, deck + 3.3, 0, 1.4);
  // The plate: blue, the name in white, on the parapet over the canopy.
  const plate = [P(half + 0.6, 0.12, 3.4), P(-half - 0.6, 0.12, 3.4), P(-half - 0.6, 0.12, 4.5), P(half + 0.6, 0.12, 4.5)];
  signs.add(plate.map((q) => move(...q)), part('tbs'));
  const q = (s, h) => move(...P(s, 1.45, h));
  signs.add([q(2.6, 2.45), q(-2.6, 2.45), q(-2.6, 2.95), q(2.6, 2.95)], part('entrance'));
  // The wall that stops people at the glass.
  const [x0, , z0] = P(-half, 0.08, 0), [x1, , z1] = P(half, 0.08, 0); // a person (0.32 m round) stops 0.4 m from the glass: the way of the guide ends at the door
  wall(x0, z0, x1, z1, deck - 0.6, deck + 3.5);
}

// The canopy round the west end: white, on round columns, from the west face of the block to a rim of 12 corners (the outline of the map).
export function* canopy(t) {
  const { b, plain, wall, ground } = t, rim = TBS.canopy, top = 9.4, cx = -158, cz = 8890;
  const y = (x, z) => ground(x, z) + top;
  b.use(WHITE, KIND.ribs, { night: 0.12 });
  area(b, rim, y, UP);
  b.use(0xd8dcde, KIND.paint, { night: 0.45, lit: 0.12 });
  area(b, rim, (x, z) => y(x, z) - 0.5, DOWN);
  yield;
  // The edge, white.
  b.use(WHITE, KIND.paint, { night: 0.45 });
  for (let i = 1; i < rim.length; i++) {
    const p = rim[i - 1], q = rim[i];
    flat(b, [[p[0], y(...p) - 0.5, p[1]], [q[0], y(...q) - 0.5, q[1]], [q[0], y(...q), q[1]], [p[0], y(...p), p[1]]], [(p[0] + q[0]) / 2 - cx, 0, (p[1] + q[1]) / 2 - cz]);
  }
  // Columns on the rim, and in two rows inside it.
  const r = 0.4, sides = plain ? 6 : 10;
  b.use(WHITE, KIND.steel, { night: 0.4 });
  const column = (x, z) => {
    const g0 = ground(x, z);
    b.tube([x, g0 - 0.2, z], [x, g0 + top - 0.5, z], r, r, sides, false);
    for (const [p, q] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) wall(x + p * r * 0.8, z + q * r * 0.8, x + q * r * 0.8, z - p * r * 0.8, g0 - 0.2, g0 + top);
  };
  for (const k of plain ? [0, 0.5] : [0, 0.34, 0.68]) for (let i = 1; i < rim.length; i += plain ? 2 : 1) column(mix(rim[i][0], cx, k), mix(rim[i][1], cz, k));
  yield;
  // White tubes under the sheet, from the middle to the rim.
  if (plain) return;
  b.use(WHITE, KIND.steel, { night: 0.4 });
  for (let i = 1; i < rim.length - 1; i++) {
    const [x, z] = rim[i], [mx, mz] = [mix(x, cx, 0.6), mix(z, cz, 0.6)];
    b.beam([mx, y(mx, mz) - 0.6, mz], [x, y(x, z) - 0.6, z], 0.16, 0.2);
  }
}

// The taxi lane: a lean-to roof of 36 m under the south-east face, east of the entrance, on thin posts, with a yellow edge, the board "TEKSI SAHAJA" and a strip of yellow
// paving along the kerb (pictures on Wikimedia Commons, 2016 to 2025). The roof leans on the front of the block; people walk under it.
export function* taxi(t) {
  const { b, wall, signs, move, part, ground } = t, S1 = AT_DOOR - 14, S0 = S1 - 36, O0 = -0.8, O1 = 4.2, top = 3.4, base = ground(...E), y = base + top;
  b.use(0xdfe3e4, KIND.paint, { night: 0.5, lit: 0.1 });
  slab(b, FACE, S0, S1, y, y + 0.16, O0, O1);
  b.use(0xf2c40e, KIND.paint, { night: 0.6, lit: 0.1 });
  slab(b, FACE, S0, S1, y - 0.12, y + 0.5, O1, O1 + 0.1);
  yield;
  b.use(0x8d959a, KIND.steel, { night: 0.5 });
  for (let s = S0 + 0.8; s < S1; s += 6) {
    const [x, , z] = at(s, O1 - 0.25, 0), g = ground(x, z);
    b.tube([x, g - 0.3, z], [x, y, z], 0.07, 0.07, 8, false);
    wall(x - 0.07, z - 0.07, x + 0.07, z + 0.07, g - 0.5, y);
  }
  const mid = (S0 + S1) / 2, q = (s, h) => move(...at(s, O1 + 0.16, y + h));
  signs.add([q(mid + 1.8, 0.62), q(mid - 1.8, 0.62), q(mid - 1.8, 1.62), q(mid + 1.8, 1.62)], part('taxi'));
  const [x0, , z0] = at(S0, O1 + 1.1, 0), [x1, , z1] = at(S1, O1 + 1.1, 0);
  tactile(t, [[x0, z0], [x1, z1]]);
}
