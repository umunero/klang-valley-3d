// Sri Petaling (SP18): the hall is open, with no ceiling, under white trusses and a brown sheet roof; its floor is pale pink with dark
// brown squares, as in the photos on Wikimedia Commons (only looked at, nothing taken from them). The pitch of the roof, the shape of the
// trusses and where they stand are guessed. The rest is as at the other old stations.

import AG, { floorOf } from './ampang.js';
import { KIND } from '../../world/build.js';

const { lines: _line, ...OLD } = AG;

const TRUSS = 0xf4f3ee, BROWN = 0x7a5236, UNDER = 0x8a6042, LAMP = 0xfff4dc;
const HIGH = 3.28, RISE = 1.5, EAVES = 0.8; // from the floor of the hall to the lower chords, up from there to the ridge, and past the walls
const FANS = 0.3; // where across the hall the fans of `moreOf` hang: a beam runs there to hold them

// Where the trusses stand along the hall, which reaches to U on both sides.
const places = (U, plain) => (plain ? [-U - 0.5, 0, U + 0.5] : [-U - 0.5, -U / 3, U / 3, U + 0.5]);

// Over the bridge of the hall: the slab with its band as at the other old stations, then trusses across it and a sheet that shows its brown
// underside to the hall.
function* deck(t) {
  const { b, L, color, plain } = t, { u: U, y } = L.hall, low = y + HIGH;
  b.use(0xb9b6ae, KIND.concrete, { night: 0.2 }).box(-U, U, y - 0.45, y - 0.02, L.v0, L.v1, 'xXyzZ');
  b.use(color, KIND.paint, { night: 0.35 }).box(-U - 0.03, U + 0.03, y - 0.34, y - 0.12, L.v0 - 0.03, L.v1 + 0.03, 'xXzZ');
  const v0 = L.v0 - EAVES, v1 = L.v1 + EAVES, mid = (v0 + v1) / 2;
  const roof = (v) => low + 0.12 + RISE * (1 - Math.abs(v - mid) / ((v1 - v0) / 2)); // the underside of the sheet at v
  const slope = (lift) => [-U - EAVES, U + EAVES].map((u) => [v0, mid, v1].map((v) => [u, roof(v) + lift, v]));
  b.use(BROWN, KIND.ribs, { night: 0.06 }).skin(slope(0.08), { closed: false });
  b.use(UNDER, KIND.ribs, { night: 0.45, lit: 0.3 }).skin(slope(0).reverse(), { closed: false });
  b.use(TRUSS, KIND.paint, { night: 0.62, lit: 0.3 });
  for (const v of [v0, v1]) b.box(-U - EAVES, U + EAVES, roof(v) - 0.06, roof(v) + 0.08, v - 0.03, v + 0.03, 'yzZ');
  const bays = plain ? 4 : 8;
  for (const u of places(U, plain)) {
    yield;
    b.beam([u, low + 0.06, L.v0], [u, low + 0.06, L.v1], 0.09, 0.12);
    b.beam([u, roof(v0) - 0.07, v0], [u, roof(mid) - 0.07, mid], 0.09, 0.12);
    b.beam([u, roof(mid) - 0.07, mid], [u, roof(v1) - 0.07, v1], 0.09, 0.12);
    // The zigzag between the lower and the upper chord.
    for (let i = 0; i < bays; i++) {
      const [a, c] = [L.v0 + ((L.v1 - L.v0) * i) / bays, L.v0 + ((L.v1 - L.v0) * (i + 1)) / bays], m = (a + c) / 2;
      b.beam([u, low + 0.06, a], [u, roof(m) - 0.1, m], 0.05);
      b.beam([u, roof(m) - 0.1, m], [u, low + 0.06, c], 0.05);
    }
  }
  // Beams along the hall that tie the trusses: over both walls, and where the fans and the lamps hang.
  for (const v of [L.v0 + 0.06, L.v0 + FANS * (L.v1 - L.v0), mid, L.v0 + 0.75 * (L.v1 - L.v0), L.v1 - 0.06]) b.box(-U - 0.5, U + 0.5, low, low + 0.1, v - 0.045, v + 0.045);
}

// No ceiling: only strip lamps under the beams along the hall.
function* lamps({ b, plain }, { z0, z1, high, clear }) {
  b.use(LAMP, 0, { glow: 0.9 });
  for (const z of [(z0 + z1) / 2, z0 + 0.75 * (z1 - z0)]) {
    for (const [p, q] of clear(z - 0.1, z + 0.1)) {
      for (let x = p + 0.8; x < q - 1.8; x += plain ? 7.2 : 3.6) b.box(x, x + 1.2, high - 0.08, high - 0.02, z - 0.07, z + 0.07, 'yxXzZ');
    }
  }
  yield;
}

export default {
  ...OLD,
  codes: ['SP18'],
  inside: { ...AG.inside, floor: floorOf(0xcdb4a8, 0x94695c, true), ceiling: lamps },
  shell: { ...AG.shell, deck },
};
