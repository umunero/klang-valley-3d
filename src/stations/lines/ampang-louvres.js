// Miharja (AG12): a long white building at the street with a barrel roof, banks of louvre windows, a tall box for the stairs and a canopy
// on white trusses, and a covered walk with a ribbed round roof, as in the photos on Wikimedia Commons (only looked at, nothing taken
// from them). Pandan Jaya (ampang-pandanjaya.js) has the same, built here, with blue columns and a round balcony.
//
// Measured: the walk follows the covered paths of the map, and the building stands between the platform and that path. Guessed: the
// sizes of the building, where along the platform it stands, and the short piece of walk to the foot of the stairs.
// Places are as in shared/station.js: u along the platforms, v across (the street is at minus v), y up from the rails.

import AG from './ampang.js';
import { KIND } from '../../world/build.js';
import { board } from '../parts.js';

const { lines: _line, ...OLD } = AG;

const LOUVRE = 0xd3d8da, HALL = { night: 0.8 };
const WHITE = 0xe9e7e0, TRUSS = 0xf6f5f0, SHEET = 0xc9cdd0, SHINY = 0xdfe3e4, DARK = 0x39424a, BLUE = 0x1d4e9f;
const STREET = { night: 0.5 };
// Heights over the ground, in metres.
const BAND = 3.3, EAVE = 7.0, RISE = 1.5, BOX = 9.8, WALK = 2.7, CROWN = 0.65;
const HALF = 1.45; // from the middle of the walk to its posts: the path of the map is 1.1 wide to each side

// The building. o: from u0 to u1, `front` at the street and `back` at the platform, the colour of its columns, `balcony` at its far end.
function* house(t, o) {
  const { b, plain, wall, post, ground } = t;
  const { u0, u1, front, back } = o, column = o.column ?? WHITE;
  const g = Math.min(ground(u0, front), ground(u1, front), ground(u0, back), ground(u1, back)), top = g + EAVE;
  const bays = Math.round((u1 - u0) / 4), wide = (u1 - u0) / bays;

  // On weak devices the side away from the sun comes out dark grey: there the white walls get a little light of their own.
  const pale = plain ? { night: 0.5, lit: 0.3 } : STREET;
  b.use(WHITE, KIND.panel, pale).box(u0, u1, g - 0.2, top, front, back, 'xXzZ');
  // Both long sides: banks of louvres upstairs (the platform sees one of them), doors and shop windows below.
  for (const [v, out] of [[front, -1], [back, 1]]) {
    const pane = (x0, x1, y0, y1, d) => {
      const z = v + out * d, q = [[x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]];
      b.face(out < 0 ? q : [q[1], q[0], q[3], q[2]]);
    };
    for (let i = 0; i < bays; i++) {
      const x = u0 + i * wide;
      b.use(LOUVRE, KIND.louver, pale);
      pane(x + 0.45, x + wide - 0.45, g + BAND + 0.9, top - 0.45, 0.02);
      if (out > 0) continue;
      b.use(DARK, KIND.glass, { night: 0.2, glow: 0.05 });
      pane(x + 0.7, x + wide - 0.7, g + 0.15, g + 2.5, 0.02);
    }
    b.use(BLUE, KIND.paint, { night: 0.5 });
    pane(u0 + 0.02, u1 - 0.02, g + BAND, g + BAND + 0.55, 0.03);
    yield;
  }
  // Posts between the bays, standing out of the wall.
  b.use(column, KIND.paint, STREET);
  for (let i = 0; i <= bays; i++) {
    const x = Math.min(u1 - 0.18, Math.max(u0 + 0.18, u0 + i * wide));
    b.box(x - 0.16, x + 0.16, g, top, front - 0.12, front, 'xXz');
  }

  // The barrel roof: from the front eave over to the back, which keeps clear of the roof of the platform.
  const N = plain ? 4 : 8, v0 = front - 0.45, v1 = back + 0.08;
  const arc = (u, lift = 0) => Array.from({ length: N + 1 }, (_, k) => [u, top + lift + RISE * Math.sin((Math.PI * k) / N) ** 0.8, v0 + ((v1 - v0) * k) / N]);
  const rings = [arc(u0 - 0.4), arc(u1 + 0.4)];
  b.use(SHEET, KIND.ribs, { night: 0.06 }).skin([arc(u0 - 0.4, 0.1), arc(u1 + 0.4, 0.1)], { closed: false });
  b.use(WHITE, KIND.panel, { night: 0.4, lit: 0.15 }).skin([rings[1], rings[0]], { closed: false });
  b.face(arc(u1)).face(arc(u0).reverse());
  b.use(TRUSS, KIND.paint, STREET);
  for (const [u, flip] of [[u0 - 0.4, false], [u1 + 0.4, true]]) {
    const [low, high] = [arc(u), arc(u, 0.1)];
    for (let k = 0; k < N; k++) {
      const q = [low[k], low[k + 1], high[k + 1], high[k]];
      b.face(flip ? q.reverse() : q);
    }
  }
  for (const v of [v0, v1]) b.box(u0 - 0.4, u1 + 0.4, top - 0.08, top + 0.12, v - 0.04, v + 0.04, 'yYzZ');
  yield;

  // The tall box of the stairs at the end by the gates, with a tall bank of louvres and a flat cap.
  const s0 = u1 - 4.2, s1 = u1 + 0.1, sf = front - 0.55, sb = back - 0.05;
  b.use(WHITE, KIND.panel, pale).box(s0, s1, g, g + BOX, sf, sb, 'xXzZ');
  b.use(SHINY, KIND.steel, STREET).box(s0 - 0.25, s1 + 0.25, g + BOX, g + BOX + 0.2, sf - 0.25, sb, 'xXyYzZ');
  b.use(LOUVRE, KIND.louver, pale).face([[s1 - 1.1, g + BAND + 0.9, sf - 0.02], [s0 + 1.1, g + BAND + 0.9, sf - 0.02], [s0 + 1.1, g + BOX - 0.6, sf - 0.02], [s1 - 1.1, g + BOX - 0.6, sf - 0.02]]);
  b.use(DARK, KIND.glass, { night: 0.2, glow: 0.08 }).face([[s1 - 0.9, g + 0.1, sf - 0.02], [s0 + 0.9, g + 0.1, sf - 0.02], [s0 + 0.9, g + 2.6, sf - 0.02], [s1 - 0.9, g + 2.6, sf - 0.02]]);
  // Its name, over the door.
  const mid = (s0 + s1) / 2;
  board(t, 'front', [[mid + 1.9, g + BAND - 0.02, sf - 0.04], [mid - 1.9, g + BAND - 0.02, sf - 0.04], [mid - 1.9, g + BAND + 0.69, sf - 0.04], [mid + 1.9, g + BAND + 0.69, sf - 0.04]]);

  // The low canopy along the front, shiny on top, on small white trusses.
  const edge = front - 1.2, c = g + 2.85;
  b.use(SHINY, KIND.steel, { night: 0.45 }).box(u0, s0 - 0.01, c, c + 0.08, edge, front - 0.13, 'xXyYzZ');
  if (!plain) {
    b.use(TRUSS, KIND.paint, STREET);
    for (let i = 0; i < bays; i++) {
      const x = u0 + i * wide + 0.3;
      if (x > s0 - 0.3) continue;
      b.beam([x, c - 0.6, front - 0.12], [x, c, edge + 0.1], 0.06);
      b.beam([x, c - 0.6, front - 0.12], [x, c, front - 0.6], 0.05);
    }
  }

  // Half a round balcony at the far end.
  if (o.balcony) {
    const R = 1.9, M = plain ? 4 : 8, m = (front + back) / 2, y = g + BAND + 0.55;
    const ring = (r, h) => Array.from({ length: M + 1 }, (_, k) => [u0 - r * Math.sin((Math.PI * k) / M), h, m - r * Math.cos((Math.PI * k) / M)]);
    b.use(WHITE, KIND.panel, STREET);
    b.face(ring(R, y)).face(ring(R, y - 0.25).reverse()).skin([ring(R, y), ring(R, y - 0.25)], { closed: false });
    // The parapet, seen from both sides.
    b.skin([ring(R, y + 1.0), ring(R, y)], { closed: false }).skin([ring(R - 0.08, y), ring(R - 0.08, y + 1.0)], { closed: false });
    b.use(column, KIND.paint, STREET).skin([ring(R + 0.03, y + 1.12), ring(R + 0.03, y + 0.88)], { closed: false });
    b.skin([ring(R - 0.1, y + 1.12), ring(R + 0.03, y + 1.12)], { closed: false });
    b.skin([ring(R + 0.03, y + 0.02), ring(R + 0.03, y - 0.27)], { closed: false });
    // Its door.
    b.use(DARK, KIND.glass, { night: 0.2, glow: 0.05 }).face([[u0 - 0.02, y, m - 0.7], [u0 - 0.02, y, m + 0.7], [u0 - 0.02, y + 2.3, m + 0.7], [u0 - 0.02, y + 2.3, m - 0.7]]);
  }

  const hi = g + 3.2;
  wall(u0, front, s0, front, g - 0.5, hi);
  wall(s0, sf, s1, sf, g - 0.5, hi);
  wall(s0, sf, s0, front, g - 0.5, hi);
  wall(s1, sf, s1, back, g - 0.5, hi);
  wall(u0, back, s1, back, g - 0.5, hi);
  wall(u0, front, u0, back, g - 0.5, hi);
  if (column !== WHITE) {
    // Its round columns, under the canopy.
    b.use(column, KIND.paint, STREET);
    for (let i = 0; i < bays; i += 2) {
      const x = u0 + i * wide + 0.3;
      if (x > s0 - 0.3) continue;
      b.tube([x, g, edge + 0.2], [x, c, edge + 0.2], 0.12, 0.12, plain ? 5 : 8, false);
      post(x, edge + 0.2, 0.12, g);
    }
  }
}

// One straight piece of the covered walk, from a to c, both [u, v]. `open`: places along u (or v, if the piece runs across) where another
// way joins: no post stands there.
function* walk(t, a, c, color, open = []) {
  const { b, plain, ground, post } = t;
  const long = Math.hypot(c[0] - a[0], c[1] - a[1]), d = [(c[0] - a[0]) / long, (c[1] - a[1]) / long], side = [-d[1], d[0]]; // side: to the right
  const n = Math.max(1, Math.round(long / (plain ? 9 : 4.5))), N = plain ? 2 : 5, across = Math.abs(d[1]) > Math.abs(d[0]) ? 1 : 0;
  const at = (s, o) => [a[0] + d[0] * s + side[0] * o, a[1] + d[1] * s + side[1] * o];
  const arc = (s, lift = 0) => {
    const g = ground(...at(s, 0));
    return Array.from({ length: N + 1 }, (_, k) => {
      const [u, v] = at(s, -HALF - 0.1 + ((2 * HALF + 0.2) * k) / N);
      return [u, g + WALK + lift + CROWN * Math.sin((Math.PI * k) / N), v];
    });
  };
  const stands = (s) => !open.some((o) => Math.abs(at(s, 0)[across] - o) < 2);
  for (let i = 0; i <= n; i++) {
    const s = (long * i) / n, g = ground(...at(s, 0));
    if (i) {
      const last = (long * (i - 1)) / n;
      b.use(SHEET, KIND.ribs, { night: 0.1 }).skin([arc(last, 0.06), arc(s, 0.06)], { closed: false });
      b.use(WHITE, KIND.panel, { night: 0.6, lit: 0.2 }).skin([arc(s), arc(last)], { closed: false });
      b.use(TRUSS, KIND.paint, STREET);
      for (const o of [-HALF, HALF]) {
        const [p, q] = [at(last, o), at(s, o)];
        b.beam([p[0], ground(...p) + WALK, p[1]], [q[0], ground(...q) + WALK, q[1]], 0.09, 0.14);
      }
    }
    if (!plain) { // the ribs, under the sheet, where who walks here sees them
      b.use(SHEET, KIND.paint, STREET);
      b.skin([arc(Math.min(long, s + 0.09), -0.04), arc(Math.max(0, s - 0.09), -0.04)], { closed: false });
    }
    b.use(color, KIND.paint, STREET);
    for (const o of [-HALF, HALF]) {
      const [u, v] = at(s, o);
      if (!stands(s)) continue;
      b.tube([u, g - 0.05, v], [u, g + WALK, v], 0.07, 0.07, plain ? 4 : 6, false);
      post(u, v, 0.07, g);
    }
    if (i % 3 === 0) yield;
  }
}

// What stands on the street side of a station. o: `house` (see above), `walks`: the pieces of the covered walk as [from, to, open].
export const frontage = (o) => function* ways(t) {
  yield* t.usual();
  const color = o.house.column ?? WHITE;
  yield* house(t, o.house);
  for (const [from, to, open] of o.walks) yield* walk(t, from, to, color, open);
};

// No tree grows into the building or the walk.
const clear = ({ house: { u0, u1, front, back }, walks }) => [[u0 - 3, (front + back) / 2, u1, (front + back) / 2, back - front + 8], ...walks.map(([[a, c], [d, e]]) => [a, c, d, e, 7])];

// The usual wall, and over its glass a bank of louvres in every field between the posts (inside the posts, so no face lies in
// the plane of another).
export function* walls(t, facts) {
  yield* AG.inside.walls(t, facts);
  const { wide, high, door, end } = facts;
  if (door || end) return;
  const x = wide / 2, n = Math.max(1, Math.round(wide / 2.4));
  t.b.use(LOUVRE, KIND.louver, HALL);
  for (let i = 0; i < n; i++) t.b.box(-x + (wide * i) / n + 0.06, -x + (wide * (i + 1)) / n - 0.06, 0.97, high - 0.33, 0.03, 0.09, 'zZ');
}

export const louvred = (code, name, o) => ({
  ...OLD,
  codes: [code],
  boards: { ...AG.boards, front: { text: name, back: '#1d4e9f', w: 512, h: 96 } },
  inside: { ...AG.inside, walls },
  shell: { ...AG.shell, ways: frontage(o), bare: clear(o) },
});

export default louvred('AG12', 'LRT  Miharja', {
  house: { u0: -52, u1: -22, front: -16.1, back: -11.05 },
  // Along the covered path of the map, beside Jalan 1/93, and from it to the foot of the stairs of exit B.
  walks: [
    [[-68.4, -23.9], [-24.2, -19.8], [-68.9, -31.4]],
    [[-24.2, -19.8], [-7.4, -19.3], [-17, -7.4]],
    [[-7.4, -19.3], [27.7, -17.5], [-7.4, 27.7]],
    [[-17, -18], [-17, -11.8], [-13.5]],
  ],
});
