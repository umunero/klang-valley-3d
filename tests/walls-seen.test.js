// What stops people is there to be seen, and nobody gets into what is drawn: under stairs that stand on a platform, beside the ticket
// machines, and at the ends of the platforms below ground.

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, RUN, STAIR } from '../shared/station.js';
import { built, painted } from './built.js';

const RADIUS = 0.32, TALL = 1.75;

// Can somebody stand there, in station coordinates, with the feet at that height above the rails?
function free(s, u, v, y) {
  const { st } = s, x = st.x + st.tx * u - st.tz * v, z = st.z + st.tz * u + st.tx * v;
  return !s.solids.push(x, z, RADIUS, st.y + y + 0.45, st.y + y + TALL).hit;
}

for (const code of ['AG12', 'KT4', 'KJ4', 'SP15']) {
  test(`${code}: under the high part of the stairs one walks through, under the low part nobody gets`, () => {
    const s = built(code), { L } = s, high = L.hall.y - FLOOR;
    assert.equal(s.st.kind, 'ground');
    for (const q of L.stairs) {
      // k: towards the middle of the platform, away from the wall behind it
      const way = Math.sign(q.u0 - q.u1), at = (up) => q.u1 + way * up * RUN, k = Math.abs(q.v - L.v0) < Math.abs(q.v - L.v1) ? 1 : -1;
      for (const v of [q.v, q.v + (k * STAIR) / 2, q.v + k * STAIR]) {
        assert.ok(free(s, at(high - 0.3), v, FLOOR), `${code}: something unseen stands under the stairs at ${at(high - 0.3).toFixed(1)}, ${v.toFixed(1)}`);
      }
      // where the head would touch the steps, one cannot come from the side, and not from the middle
      for (const up of [0.4, 1, 1.6, 2.2]) assert.ok(!free(s, at(up), q.v + (k * STAIR) / 2, FLOOR), `${code}: the side of the stairs is open at ${at(up).toFixed(1)}`);
      assert.ok(!free(s, at(2.5), q.v, FLOOR), `${code}: one walks into the steps from below`);
      // and on the stairs everything is as before
      for (const up of [0.3, 1.2, 2.5, high - 0.6]) {
        assert.ok(free(s, at(up), q.v - 0.5, FLOOR + up), `${code}: something stands on the stairs at ${at(up).toFixed(1)}`);
        for (const e of [-1, 1]) assert.ok(!free(s, at(up), q.v + (e * STAIR) / 2, FLOOR + up), `${code}: one falls off the stairs at ${at(up).toFixed(1)}`);
      }
    }
  });
}

test('a ticket machine is solid from its sides too', () => {
  const s = built('AG9'), { L } = s, y = L.hall.y, blue = painted(s, 0x28508c);
  const places = new Set(blue.map(([u, , v]) => `${Math.sign(u)},${Math.round(v / 0.9)}`));
  assert.ok(places.size > 1, 'there are machines at the ends of the hall');
  for (const p of places) {
    const [k, n] = p.split(',').map(Number), one = blue.filter(([u, , v]) => Math.sign(u) === k && Math.round(v / 0.9) === n);
    const u = one.reduce((sum, q) => sum + q[0], 0) / one.length, v = one[0][2];
    // beside each of its sides, half a step into it
    for (const e of [-0.2, 0, 0.2]) assert.ok(!free(s, u, v + e, y), `one stands in the side of a machine at ${u.toFixed(1)}, ${(v + e).toFixed(1)}`);
  }
});

for (const code of ['PY18', 'KG22', 'KJ9', 'KG20']) {
  test(`${code}: the platform ends at its walls, also behind the last doors`, () => {
    const s = built(code), { st, L } = s, end = L.long + 3;
    s.world.underground = true;
    for (const [n, p] of L.platforms.entries()) for (const [e, f] of [[0, p.a], [1, p.b]]) {
      const k = e ? -1 : 1, y = FLOOR + (st.stacked ? st.ys[n] - st.y : 0);
      if (p.edges[e] < 0) continue;
      for (const u of [-end, end]) {
        assert.ok(!free(s, u, f(u) + k * 0.1, y), `${code}: one stands in the wall at ${u}, ${f(u).toFixed(1)}`);
        assert.ok(free(s, u, f(u) + k * 0.6, y), `${code}: there is no room beside the wall at ${u}`);
      }
    }
  });
}
