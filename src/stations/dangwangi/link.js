// What the way on foot between Dang Wangi and Bukit Nanas looks like, piece by piece, see src/transit/walks/dangwangi.js for where it
// runs and src/transit/walks/rooms.js for what a look can say. Seen in the video walks and on Street View of 25 December 2026
// (docs/places/dangwangi.md): below the ground the beige and pale grey of the hall; on Jalan Ampang a glazed hall at the head of the
// escalators and a footbridge with white steel and a roof; along Jalan Sultan Ismail a covered walkway with tan tile, a yellow
// guide strip, grey steel posts and clear and teal roof panels; at the end a long covered stair.
// Not known: how far the real walkway is open to the road. Here every piece is closed, with a band of windows.

import { toWorld } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';

const BEIGE = 0xdccdb2, PALE = 0xd6d1c5, SLATE = 0x3a3b40, TAN = 0xcab792, YELLOW = 0xe3b81c, STEEL = 0xa9b2b8, WHITE = 0xe9e8e3, TEAL = 0x2fa09a, GREY = 0x8d969b;

export const BOARDS = {};

// Below the ground, as the hall: beige walls, a pale floor and a dark ceiling.
const DEEP = { wall: BEIGE, floor: PALE, ceiling: SLATE };

// The yellow guide strip along the floor of the covered walkway: one box with a rough top.
function* strip(t, leg) {
  const { long, y } = leg;
  t.b.use(YELLOW, KIND.bumps, { night: 0.5, lit: 0.45 }).box(0.8, long - 0.8, y, y + 0.02, -0.21, 0.21, 'Y');
  yield;
}

const WALKWAY = { floor: TAN, wall: WHITE, ceiling: 0xdfe9e7, outside: STEEL, roof: TEAL, windows: [0.95, 2.75], inside: strip };
const BRIDGE = { floor: TAN, wall: WHITE, ceiling: 0xe8e8e3, outside: 0xdfe2e3, roof: GREY, windows: [0.95, 2.8], inside: strip };
const HALL = { floor: TAN, wall: WHITE, ceiling: 0xe8e8e3, outside: 0xc9d0d4, roof: GREY, windows: [0.5, 2.9] };

// What the people in the street bump into. The usual walls of rooms.js stop straight at the ends of a piece, which is wrong at a corner,
// and leave out every piece that floats higher than a person is tall over its lowest corner, also where the ground rises under it.
// Here each side is a row of walls with the mitre of the corner at both ends, and a piece is shut wherever the ground comes up to a
// metre and a half below its floor, or the floor is not high enough to walk below it.
const WALL = 0.14, HEAD = 2.6, REACH = 2.5, ROOM = 1.9;

function skirt(t, leg, ground) {
  const { half, high, long, y, y2, frame, stairs, start = 0, end = 0 } = leg, w = half + WALL, n = Math.max(1, Math.ceil(long / 3));
  const height = (u) => y + ((y2 - y) * u) / long, at = (u, v) => ground.at(...toWorld(frame, u, v));
  for (const s of [-1, 1]) {
    const [u0, u1] = stairs ? [0, long] : [s * w * start, long + s * w * end];
    for (let i = 0; i < n; i++) {
      const a = u0 + ((u1 - u0) * i) / n, c = u0 + ((u1 - u0) * (i + 1)) / n, [lo, hi] = a < c ? [a, c] : [c, a];
      const floor = Math.min(height(a), height(c)), roof = Math.max(height(a), height(c)) + high;
      // The ground along the wall, and the highest ground that somebody could stand on below the piece or beside it
      let low = Infinity, most = -Infinity;
      for (let u = lo - REACH; u <= hi + REACH + 0.01; u += 1) {
        for (let v = -w - REACH; v <= w + REACH + 0.01; v += 1) {
          const g = at(u, v);
          most = Math.max(most, g);
          if (Math.abs(v - s * w) < 0.6 && u >= lo - 0.01 && u <= hi + 0.01) low = Math.min(low, g);
        }
      }
      if (low === Infinity) low = at((a + c) / 2, s * w);
      if (roof < low) continue;
      if (!stairs && floor > low + HEAD && most < floor - ROOM) continue;
      t.wall(a, s * w, c, s * w, low - 1, roof);
    }
  }
  if (!stairs) return;
  // The closed end below the last steps
  const e = y2 > y ? long : 0, top = Math.max(y, y2), g = Math.min(...[-w, w].map((v) => at(e, v)));
  if (top - 0.5 > g) t.wall(e, -w, e, w, g - 1, top - 0.5);
}

// Drawn as the usual ones are, with these walls instead of the usual ones.
function* shut(t, leg, ground) {
  yield* t.usual();
  skirt(t, leg, ground);
}

// Long stairs stand on columns, and below their floor the real ones are open. Here that is shut (people must not walk in below them),
// so a dark panel with columns in front of it shows the shade there, and not a white wall as big as a house.
const SHADE = 0x394045, CONCRETE = 0xb9b6ae, SLAB = 0.45, OUT = 0.06;

function* onColumns(t, leg, ground) {
  yield* shut(t, leg, ground);
  const { half, long, y, y2, frame } = leg, { b } = t, w = half + WALL + OUT, up = y2 > y;
  const height = (u) => y + ((y2 - y) * u) / long, at = (u, v) => ground.at(...toWorld(frame, u, v));
  const n = Math.max(2, Math.ceil(long / 1.5));
  for (const s of [-1, 1]) {
    b.use(SHADE, KIND.panel, { night: 0.15 });
    for (let i = 0; i < n; i++) {
      const [p, r] = [(long * i) / n, (long * (i + 1)) / n], [a, c] = [p, r].map((u) => at(u, s * w) - 0.3), [d, e] = [p, r].map((u) => Math.max(at(u, s * w) - 0.3, height(u) - SLAB));
      if (d - a < 0.05 && e - c < 0.05) continue;
      const f = [[p, a, s * w], [r, c, s * w], [r, e, s * w], [p, d, s * w]];
      b.face(s > 0 ? f : f.reverse());
    }
    b.use(CONCRETE, KIND.concrete, { night: 0.3 });
    for (let u = 2.2; u < long - 1; u += 4) {
      const g = at(u, s * w) - 0.5, top = height(u) - SLAB;
      if (top - g > 1.5) b.box(u - 0.22, u + 0.22, g, top, s > 0 ? w - 0.1 : -w - 0.34, s > 0 ? w + 0.34 : -w + 0.1, 'xXYzZ');
    }
  }
  // The end below the last steps
  const k = up ? 1 : -1, e = (up ? long : 0) + k * OUT, top = Math.max(y, y2) - SLAB, g = Math.min(...[-w, w].map((v) => at(up ? long : 0, v))) - 0.3;
  if (top > g + 0.1) {
    const v = half + WALL, f = [[e, g, v], [e, g, -v], [e, top, -v], [e, top, v]];
    b.use(SHADE, KIND.panel, { night: 0.15 }).face(k > 0 ? f : f.reverse());
  }
}

const closed = (look) => ({ shell: shut, ...look, outline: false });

const WINDOWS = { floor: TAN, wall: WHITE, ceiling: 0xdfe9e7, outside: STEEL, roof: TEAL, windows: [0.95, 2.75] };

export const walk = {
  legs: Object.fromEntries(Object.entries({
    passage: DEEP,
    'long passage': DEEP,
    'foot of the escalators': DEEP,
    forecourt: HALL,
    'foot of the stairs': HALL,
    'stairs to the footbridge': { wall: WHITE, outside: 0xdfe2e3, roof: GREY, windows: [0.9, 2.7], shell: onColumns },
    'top of the stairs': BRIDGE,
    footbridge: BRIDGE,
    walkway: WALKWAY,
    'walkway 2': WALKWAY,
    'walkway 3': WALKWAY,
    'walkway 4': WALKWAY,
    'steps down': { wall: WHITE, outside: STEEL, roof: TEAL, windows: [0.9, 2.7] },
    'walkway 5': WALKWAY,
    'foot of the stair': WALKWAY,
    'stairs to the monorail': { wall: WHITE, outside: STEEL, roof: TEAL, windows: [0.9, 2.7] },
    gates: WINDOWS,
    'door of the hall': WINDOWS,
  }).map(([id, look]) => [id, look === DEEP ? look : closed(look)]).concat([['long escalators', { ...DEEP, outside: 0xc9d0d4, roof: GREY }]])),
};
