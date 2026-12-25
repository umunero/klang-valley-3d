// The monorail station of Imbi as seen from Jalan Imbi: a deck of black steel with trusses on both sides, slim grey steel piers that branch
// in a Y, and the five ways down with round roofs (Street View, May 2024, see docs/places/imbi.md). It is the `shell` of the station for
// src/transit/stations.js, see src/stations/README.md. The vault over the platforms is that of the line, see ../imbi.js.
// Places are along the platform (u), up from the rails (y) and across it (v). The ways are those of Bukit Bintang, in a paler metal.

import { KIND } from '../../world/build.js';
import { flat } from '../../world/fronts.js';
import { way } from '../bukitbintang/shell.js';
import { lid } from '../monorail/lid.js';

const BLACK = 0x2a2d30, GREY = 0x939ba0, PALE = 0xdadddb, LAMP = 0xfff4dc;
const LINE = -3.3; // across the platform: where the piers stand, between the two carriageways of Jalan Imbi
export const PIERS = [-24, -12, 0, 12, 24];
const REACH = 26; // the deck reaches this far along the platform to each side

// The passage from the end of the hall to exits A and C, over the middle of the street. The deck ends before it does, so its last part has a floor of its own,
// on two girders. The beams of the monorail are only 3.9 m above the floor and the ends of the platforms 3.35 m: the roof here is flat, and those of the two
// ways that begin here are flatter than elsewhere (LOW: how much higher their middle is than their feet).
const WAY = 1.6, ROOF = 2.75, ARCH = 2.1, LOW = 0.55, INNER = 0xe8eae8;
function passage({ b, L, plain }, { u0, u1, v, exits }) {
  const y = L.hall.y, end = u1 + WAY, n = plain ? 5 : 10;
  b.use(0xb9b6ae, KIND.concrete, { night: 0.3 }).box(REACH, end, y - 0.42, y - 0.02, v - WAY, v + WAY, 'XyzZ');
  b.use(0x8a8f92, KIND.steel, { night: 0.3 }).box(u0, end, y - 0.1, y, v - WAY, v + WAY, 'Y');
  b.use(BLACK, KIND.paint, { night: 0.25 });
  for (const k of [-1, 1]) b.box(REACH, end, y - 0.9, y - 0.42, v + k * 1.1 - 0.09, v + k * 1.1 + 0.09, 'XyzZ');
  b.use(PALE, KIND.ribs, { night: 0.25 }).box(u0, end + 0.35, y + ROOF, y + ROOF + 0.12, v - WAY, v + WAY, 'XYzZ');
  b.use(INNER, 0, { night: 0.5, lit: 0.08 }).box(u0, end + 0.35, y + ROOF, y + ROOF + 0.12, v - WAY, v + WAY, 'y');
  // Posts at the corners, and on both sides of the two bridges.
  b.use(0xcfc8b8, KIND.paint, { night: 0.45 });
  for (const k of [-1, 1]) {
    const gaps = exits.filter((e) => e.side === k).flatMap((e) => [e.u - WAY, e.u + WAY]);
    for (const u of new Set([u0 + 0.3, ...gaps, end])) b.box(u - 0.05, u + 0.05, y, y + ROOF, v + k * WAY - 0.05, v + k * WAY + 0.05, 'xXzZ');
  }
  // The round roofs of the bridges begin here: above the flat one their ends are closed, on both sides.
  for (const { side, shape: { start: [u, from] } } of exits) {
    const end = (up, z) => Array.from({ length: n + 1 }, (_, i) => { const q = (Math.PI * i) / n; return [u - Math.cos(q) * (ARCH + up), y + 2.7 + Math.sin(q) * (LOW + up), z]; });
    b.use(PALE, KIND.paint, { night: 0.3 });
    flat(b, end(0.08, from), [0, 0, -side]);
    b.use(INNER, 0, { night: 0.5, lit: 0.08 });
    flat(b, end(0, from + side * 0.03), [0, 0, side]);
  }
}

export const BOARDS = {
  mono: { text: 'Imbi', ink: '#ffffff', back: '#2e8b57', code: ['MR5', '#1f6b3e'], w: 700, h: 88 },
};

export const shell = {
  // A box of black steel under the hall and the platforms, with a truss on each side and ribs across below.
  *deck(t) {
    const { b, L, plain } = t, y = L.hall.y, V0 = L.v0 - 1.0, V1 = L.v1 + 0.5, U = REACH, low = y - 1.9;
    lid(b, L);
    b.use(BLACK, KIND.paint, { night: 0.25 }).box(-U, U, low, y - 0.02, V0, V1, 'xXyzZ');
    b.use(0x5b6065, KIND.paint, { night: 0.25 });
    for (const [from, to] of [[-U, -L.hall.u], [L.hall.u, U]]) b.box(from, to, y - 0.05, y - 0.02, V0, V1, 'Y');
    yield;
    // The trusses: a chord above and below, and diagonals between them.
    const step = plain ? 5.2 : 2.6;
    for (const v of [V0 - 0.08, V1 + 0.08]) {
      b.use(BLACK, KIND.paint, { night: 0.3 });
      b.beam([-U, y - 0.2, v], [U, y - 0.2, v], 0.16, 0.2);
      b.beam([-U, low + 0.15, v], [U, low + 0.15, v], 0.16, 0.2);
      for (let u = -U; u < U - 0.1; u += step) {
        b.beam([u, low + 0.15, v], [u + step / 2, y - 0.2, v], 0.1, 0.14);
        b.beam([u + step / 2, y - 0.2, v], [u + step, low + 0.15, v], 0.1, 0.14);
        if (!plain) b.beam([u, low + 0.15, v], [u, y - 0.2, v], 0.1, 0.1);
      }
    }
    yield;
    // Ribs across below, and lamps.
    b.use(BLACK, KIND.paint, { night: 0.25 });
    const ribs = [];
    for (let u = -U + 1.3; u < U; u += step) { ribs.push(u); b.box(u - 0.07, u + 0.07, low - 0.22, low, V0 + 0.2, V1 - 0.2, 'xXyzZ'); }
    b.use(LAMP, 0, { glow: 0.85 });
    // Every second rib has a strip lamp, hung on it (in both forms, so none stays in the air).
    for (const u of ribs.filter((r, i) => i % 2 === 1 && r + 0.8 < U - 0.2)) for (const v of [V0 + 2.2, V1 - 2.2]) b.box(u - 0.8, u + 0.8, low - 0.24, low - 0.22, v - 0.1, v + 0.1, 'y');
  },

  // Slim steel piers that branch in a Y under the deck.
  *legs({ b, L, plain, wall, ground }) {
    const y = L.hall.y;
    for (const u of PIERS) {
      yield;
      const low = ground(u, LINE) - 0.3, fork = y - 4.3, top = y - 2.05;
      b.use(GREY, KIND.steel, { night: 0.25 });
      b.tube([u, low, LINE], [u, fork, LINE], 0.34, 0.3, plain ? 6 : 10, false);
      for (const k of [-1, 1]) b.beam([u, fork - 0.1, LINE], [u, top, LINE + k * 6.2], 0.3, 0.3);
      b.box(u - 0.45, u + 0.45, top, top + 0.16, LINE - 7, LINE + 6.4, 'xXyYzZ');
      b.box(u - 0.6, u + 0.6, low, low + 0.25, LINE - 0.6, LINE + 0.6, 'xXyYzZ');
      for (const [p, q] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) wall(u + p * 0.34, LINE + q * 0.34, u + q * 0.34, LINE - p * 0.34, low, fork);
    }
  },

  *ways(t) {
    for (const e of t.exits) {
      yield* way(t, e, PALE, e.shape.gallery ? LOW : undefined);
      yield;
    }
    for (const g of t.galleries ?? []) passage(t, g);
  },
};
