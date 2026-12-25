// Exit C of the MRT above the ground, on the way on foot to the LRT: the house of Entrance C over the long escalator, and
// what stands on the bridge. What was looked at and what is not known: docs/places/pasarseni.md, "The way on foot (Exit C)".

import { toWorld } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';
import { flat, mix } from '../../world/fronts.js';
import { GRANITE, LAMP, STEEL, board } from '../parts.js';

// ---------- the house of Entrance C ----------

// Its corners as OpenStreetMap has them, from the north-west to the north-east and round. It is 12.1 m high.
const HOUSE = [[-1778.8, 1696.3], [-1741.9, 1694.0], [-1741.2, 1707.1], [-1778.2, 1708.9]];
const HIGH = 12.1, ROOF = 0.4, PLINTH = 1; // the black stone, above the ground
const LEAN = 0.6, FOLDS = [0.25, 0.9]; // how far the walls lean out at the top: the glass ones, and the folds of the dark ones
const GLAZED = 5; // along the escalator: up to here, its eastern half, the long walls are glass
const DARK = [0x33363d, 0x474d56], INNER = 0xe4e5e1, PANE = 0x34495c, BLUE = 0x2d63c4;

const away = ([u, v], k = 1) => [u * k, 0, v * k]; // a direction for flat()

export function* house(t, leg, ground) {
  yield* t.usual();
  const { b, g, plain } = t, { frame } = leg;
  const land = ([u, v]) => ground.at(...toWorld(frame, u, v));
  const low = Math.min(...HOUSE.map(([x, z]) => ground.at(x, z))), eave = low + HIGH - ROOF, base = low + PLINTH;
  const local = ([x, z]) => [(x - frame.x) * frame.tx + (z - frame.z) * frame.tz, (z - frame.z) * frame.tx - (x - frame.x) * frame.tz];
  const corners = HOUSE.map(local);
  const middle = [0, 1].map((k) => corners.reduce((sum, c) => sum + c[k], 0) / corners.length);
  // Each wall from one corner to the next: how long, the way along it and the way out of the house.
  const walls = corners.map((a, i) => {
    const c = corners[(i + 1) % 4], long = Math.hypot(c[0] - a[0], c[1] - a[1]), along = [(c[0] - a[0]) / long, (c[1] - a[1]) / long];
    const k = Math.sign((a[0] - middle[0]) * along[1] - (a[1] - middle[1]) * along[0]);
    return { a, long, along, out: [along[1] * k, -along[0] * k] };
  });
  // Corner i, o metres out from both walls that meet there
  const corner = (i, o) => {
    const [u, v] = corners[i % 4], m = walls[(i + 3) % 4].out, n = walls[i % 4].out, k = o / (1 + m[0] * n[0] + m[1] * n[1]);
    return [u + (m[0] + n[0]) * k, v + (m[1] + n[1]) * k];
  };
  // s metres along wall i and o metres out of it
  const place = (i, s, o) => {
    const { a, long, along, out } = walls[i];
    if (s < 0.01) return corner(i, o);
    if (s > long - 0.01) return corner(i + 1, o);
    return [a[0] + along[0] * s + out[0] * o, a[1] + along[1] * s + out[1] * o];
  };
  // At height y on a wall that leans out by `lean` at the top
  const on = (i, s, y, lean, more = 0) => { const [u, v] = place(i, s, (lean * (y - base)) / (eave - base) + more); return [u, y, v]; };
  const foot = (i, s) => land(place(i, s, 0)) + PLINTH;
  // The dark walls are folded: two tones on the outside, white inside. quad(o): its corners, o metres out.
  const dark = (quad, out, turned) => {
    for (const [o, way, tones] of [[0, 1, DARK], [-0.12, -1, [INNER, INNER]]]) {
      const [p, q, r, s] = quad(o);
      [turned ? [p, q, s] : [p, q, r], turned ? [q, r, s] : [p, r, s]].forEach((three, i) => {
        flat(b.use(tones[i], KIND.panel, way > 0 ? { night: 0.4 } : { night: 0.6, lit: 0.25 }), three, away(out, way));
      });
    }
  };

  // Where a dark wall ends, the gap between its two skins is closed. k: it looks back (-1) or on (1) along the wall.
  const reveal = (i, s, y0, y1, k) => {
    const { along } = walls[i], side = [on(i, s, y0, LEAN), on(i, s, y1, LEAN), on(i, s, y1, LEAN, -0.12), on(i, s, y0, LEAN, -0.12)];
    flat(b.use(DARK[1], KIND.panel, { night: 0.4 }), side, away(along, k));
  };
  // It is no way in: people in the street bump into it, and the camera stays outside. Above their heads the walls lean
  // out, so there they are also met further out. under: only up to there.
  const solid = (i, from, to, under = null) => {
    for (let k = 0, m = Math.ceil((to - from) / 4); k < m; k++) {
      const s = [from + ((to - from) * k) / m, from + ((to - from) * (k + 1)) / m], [p, q] = s.map((x) => place(i, x, 0.1));
      const y = [land(p), land(q)];
      t.wall(...p, ...q, Math.min(...y) - 1, under ?? eave);
      if (under === null) t.wall(...place(i, s[0], 0.75), ...place(i, s[1], 0.75), Math.max(...y) + 2.2, eave);
    }
  };

  for (let i = 0; i < 4; i++) {
    const { long, out, a, along } = walls[i], n = Math.max(1, Math.round(long / (plain ? 9 : 4.6))), wide = long / n;
    // A plinth of black stone that follows the ground, with a ledge and a wall behind it.
    b.use(GRANITE, KIND.tile, { night: 0.35 });
    for (let k = 0; k < n; k++) {
      const [p, q, r, s] = [place(i, k * wide, 0.1), place(i, (k + 1) * wide, 0.1), place(i, k * wide, -0.15), place(i, (k + 1) * wide, -0.15)], yp = land(p), yq = land(q);
      flat(b, [[p[0], yp - 0.5, p[1]], [q[0], yq - 0.5, q[1]], [q[0], yq + PLINTH, q[1]], [p[0], yp + PLINTH, p[1]]], away(out));
      flat(b, [[p[0], yp + PLINTH, p[1]], [q[0], yq + PLINTH, q[1]], [s[0], yq + PLINTH, s[1]], [r[0], yp + PLINTH, r[1]]], [0, 1, 0]);
      flat(b, [[r[0], yp, r[1]], [s[0], yq, s[1]], [s[0], yq + PLINTH, s[1]], [r[0], yp + PLINTH, r[1]]], away(out, -1));
    }
    if (out[0] > 0.7) {
      // The west end, where the bridge comes out: dark walls around it and a blue frame.
      const br = t.s.passage.plan.legs.find((l) => l.id === 'bridge'), p = local([br.frame.x, br.frame.z]), q = local(toWorld(br.frame, br.long, 0));
      const d = [q[0] - p[0], q[1] - p[1]], mid = (d[0] * (a[1] - p[1]) - d[1] * (a[0] - p[0])) / (along[0] * d[1] - along[1] * d[0]);
      const s0 = mid - br.half - 0.12, s1 = mid + br.half + 0.12, under = br.y - 0.43, over = br.y + br.high + 0.33;
      const pieces = [[0, s0, null, null], [s1, long, null, null], [s0, s1, null, under], [s0, s1, over, null]];
      for (const [from, to, lo, hi] of pieces) {
        dark((o) => [on(i, from, lo ?? foot(i, from), LEAN, o), on(i, to, lo ?? foot(i, to), LEAN, o), on(i, to, hi ?? eave, LEAN, o), on(i, from, hi ?? eave, LEAN, o)], out, false);
      }
      reveal(i, s0, under, over, 1);
      reveal(i, s1, under, over, -1);
      solid(i, 0, s0);
      solid(i, s1, long);
      solid(i, s0, s1, under); // below the bridge
      t.wall(...place(i, s0, 0.1), ...place(i, s1, 0.1), over, eave); // and above it
      t.wall(...place(i, s0, 0.75), ...place(i, s1, 0.75), over, eave);
      const [c0, c1, c2, c3] = [on(i, s0, under, LEAN, 0.04), on(i, s1, under, LEAN, 0.04), on(i, s1, over, LEAN, 0.04), on(i, s0, over, LEAN, 0.04)];
      b.use(BLUE, KIND.paint, { night: 0.7, lit: 0.06 }).beam(c0, c1, 0.18, 0.18).beam(c3, c2, 0.18, 0.18).beam(c0, c3, 0.18, 0.18).beam(c1, c2, 0.18, 0.18);
    } else {
      // Glass in the east, folded dark walls in the west.
      const glazed = (s) => out[0] < -0.7 || place(i, s, 0)[0] < GLAZED;
      const lean = (k) => (k === 0 || k === n || glazed((k - 0.5) * wide) || glazed((k + 0.5) * wide) ? LEAN : FOLDS[k % 2]);
      for (let k = 0; k < n; k++) {
        const s0 = k * wide, s1 = s0 + wide, l0 = lean(k), l1 = lean(k + 1), y0 = foot(i, s0), y1 = foot(i, s1);
        const quad = (o) => [on(i, s0, y0, l0, o), on(i, s1, y1, l1, o), on(i, s1, eave, l1, o), on(i, s0, eave, l0, o)];
        if (!glazed((s0 + s1) / 2)) {
          dark(quad, out, k % 2);
          if (k > 0 && glazed(s0 - wide / 2)) reveal(i, s0, y0, eave, -1);
          if (k < n - 1 && glazed(s1 + wide / 2)) reveal(i, s1, y1, eave, 1);
          continue;
        }
        g.use(PANE, KIND.glass, { glow: 0.55 }).face(quad(0));
        // A point just in front of the glass: x along this piece, h from its foot to the roof, both from 0 to 1
        const at = (x, h) => on(i, mix(s0, s1, x), mix(mix(y0, y1, x), eave, h), LEAN, 0.04);
        b.use(STEEL, KIND.steel, { night: 0.5 });
        for (const x of plain ? [0.4] : [0.12, 0.58]) b.beam(at(x, 0), at(x + 0.25, 1), 0.09, 0.14);
        if (!plain) b.beam(at(0, 0.5), at(1, 0.5), 0.07, 0.07);
        // Blue frames around each piece, and one diagonal across it.
        b.use(BLUE, KIND.paint, { night: 0.7, lit: 0.06 }).beam(at(k % 2, 0), at(1 - (k % 2), 1), 0.14, 0.12);
        b.beam(at(0, 1), at(1, 1), 0.16, 0.16);
        if (!plain) b.beam(at(0, 0), at(1, 0), 0.16, 0.16);
      }
      solid(i, 0, long);
    }
    yield;
  }

  // A flat roof that reaches out over the walls, with strips of light below its edge.
  const roof = [0, 1, 2, 3].map((i) => corner(i, 1.25)), ring = (y) => roof.map(([u, v]) => [u, y, v]);
  flat(b.use(0xeceae4, KIND.panel, { night: 0.5, lit: 0.2 }), ring(eave), [0, -1, 0]);
  flat(b.use(0xd9dddf, KIND.ribs, { night: 0.06 }), ring(eave + ROOF), [0, 1, 0]);
  b.use(0xc6cbce, KIND.panel, { night: 0.3 });
  for (let i = 0; i < 4; i++) {
    const [p, q] = [roof[i], roof[(i + 1) % 4]];
    flat(b, [[p[0], eave, p[1]], [q[0], eave, q[1]], [q[0], eave + ROOF, q[1]], [p[0], eave + ROOF, p[1]]], away(walls[i].out));
  }
  b.use(LAMP, 0, { glow: 0.95 });
  for (let i = 0; i < 4; i++) flat(b, [corner(i, 0.98), corner(i + 1, 0.98), corner(i + 1, 1.1), corner(i, 1.1)].map(([u, v]) => [u, eave - 0.03, v]), [0, -1, 0]);
  if (plain) return;
  yield;

  // Inside, as seen from the windows of the escalator and the bridge: paved ground beside the stairs, and lamps.
  const edge = (i, u) => { const a = corners[i], c = corners[(i + 1) % 4]; return a[1] + ((c[1] - a[1]) * (u - a[0])) / (c[0] - a[0]); }; // wall 0 is north, 2 south
  b.use(0x8e8c86, KIND.tile, { night: 0.6, lit: 0.12 });
  for (let u = -12.4; u < 23.6; u += 4) {
    const u1 = Math.min(u + 4, 23.6), lanes = [[(x) => edge(2, x) + 0.2, () => -2.7], [() => 2.7, (x) => edge(0, x) - 0.2]];
    if (u1 < 8) lanes.push([() => -2.7, () => 2.7]); // where the stairs are still far below
    for (const [from, to] of lanes) flat(b, [[u, from(u)], [u1, from(u1)], [u1, to(u1)], [u, to(u)]].map(([x, v]) => [x, land([x, v]) + 0.08, v]), [0, 1, 0]);
  }
  b.use(LAMP, 0, { glow: 0.9 });
  for (let u = -9; u < 20; u += 6) {
    for (const v of [-4, 4.6]) flat(b, [[u, eave - 0.03, v - 0.12], [u + 2.4, eave - 0.03, v - 0.12], [u + 2.4, eave - 0.03, v + 0.12], [u, eave - 0.03, v + 0.12]], [0, -1, 0]);
  }
}

// ---------- the bridge ----------

// Small stalls against its walls, one side at a time: [metres along, side, colour of its roof]. Not known: the real ones.
const STALLS = [[6.6, 1, 0xc8372d], [12, -1, 0x2f8a5c], [17.6, 1, 0xd98a1f]];
const GOODS = [0xd0312d, 0xf0b429, 0x2f8a3c, 0x2d6db5, 0xf2f2ee];

// 1.7 m long and 0.68 m deep, its back against the wall.
function stall(t, y, u, side, colour) {
  const { b, plain } = t, back = 2.16, front = back - 0.68, face = side > 0 ? 'z' : 'Z';
  const box = (u0, u1, h0, h1, v0, v1, sides) => b.box(u0, u1, y + h0, y + h1, side * v0, side * v1, sides);
  b.use(0xb9bec2, KIND.steel, { lit: 0.6 });
  box(u - 0.8, u + 0.8, 0, 0.95, front + 0.05, back, `xX${face}`);
  b.use(colour, KIND.paint, { lit: 0.65 });
  box(u - 0.8, u + 0.8, 0.5, 0.72, front + 0.04, front + 0.05, face);
  b.use(0x6b4a2f, KIND.plain, { lit: 0.6 });
  box(u - 0.83, u + 0.83, 0.95, 1, front, back, `xXY${face}`);
  b.use(colour, KIND.paint, { lit: 0.65 });
  box(u - 0.85, u + 0.85, 2.05, 2.3, front - 0.02, back, `xXyY${face}`);
  b.use(0x8d959a, KIND.steel, { lit: 0.6 });
  for (const a of [u - 0.78, u + 0.78]) for (const v of [front, back - 0.04]) box(a - 0.02, a + 0.02, 1, 2.05, v, v + 0.04, 'xXzZ');
  b.use(LAMP, 0, { glow: 0.9 });
  box(u - 0.6, u + 0.6, 2.03, 2.05, front + 0.1, front + 0.2, 'y');
  if (!plain) {
    b.use(0x9aa1a6, KIND.steel, { lit: 0.6 });
    box(u - 0.8, u + 0.8, 1.5, 1.53, back - 0.26, back, `xXyY${face}`);
    // What is for sale: on the counter and on the shelf.
    for (let i = 0; i < 9; i++) {
      const a = u - 0.66 + (i % 5) * 0.33 + (i > 4 ? 0.16 : 0), h = i > 4 ? 1.53 : 1;
      b.use(GOODS[(i + Math.round(u)) % GOODS.length], KIND.plain, { lit: 0.65 });
      box(a - 0.1, a + 0.1, h, h + 0.14 + (i % 3) * 0.05, i > 4 ? back - 0.2 : front + 0.14, i > 4 ? back - 0.04 : front + 0.34, `xXY${face}`);
    }
  }
  t.wall(u - 0.85, side * front, u + 0.85, side * front, y - 0.2, y + 2.3);
  for (const a of [u - 0.85, u + 0.85]) t.wall(a, side * front, a, side * back, y - 0.2, y + 2.3);
}

// A name on a side wall of the bridge, read by who looks at that wall.
function onWall(t, name, u, side, y, w, h) {
  const v = side * 2.17, r = (side * w) / 2;
  board(t, name, [[u + r, y, v], [u - r, y, v], [u - r, y + h, v], [u + r, y + h, v]]);
}

export function* bridge(t, leg) {
  for (const [u, side, colour] of t.plain ? STALLS.slice(0, 2) : STALLS) {
    stall(t, leg.y, u, side, colour);
    yield;
  }
  // Where it meets the head of the escalator, high on the walls: across the way there hangs the sign to the trains.
  onWall(t, 'bridgeC', 2.4, 1, leg.y + 2.66, 2.4, 0.33);
  onWall(t, 'bridgeMrt', 2.4, -1, leg.y + 2.66, 2.1, 0.33);
}
