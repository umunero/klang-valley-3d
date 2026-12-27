// What stops people is there to be seen, and nobody gets into what is drawn: under stairs that stand on a platform, beside the ticket
// machines, and at the ends of the platforms below ground.

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, RUN, STAIR } from '../shared/station.js';
import { TALL } from '../src/life/avatar-dress.js';
import { gatesOf } from '../src/transit/turns.js';
import { built, painted } from './built.js';

const RADIUS = 0.32;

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

for (const code of ['AG9', 'KJ33', 'KG09', 'MR4']) {
  test(`${code}: nobody gets into the ticket machines, not from the lane, from the hall or from their sides`, () => {
    const s = built(code), y = s.L.hall.y, blue = painted(s, 0x28508c);
    for (const { at } of gatesOf(s)) {
      const [u0, v0] = at(0, 0), [u1, v1] = at(1, 0), [u2, v2] = at(0, 1);
      // Their corners as somebody in the door sees them: [along the wall, into the hall].
      const seen = blue.map(([u, , v]) => [(u - u0) * (u1 - u0) + (v - v0) * (v1 - v0), (u - u0) * (u2 - u0) + (v - v0) * (v2 - v0)]).filter(([a, d]) => Math.abs(a) < 3 && d > 0 && d < 2);
      assert.ok(seen.length > 0, `${code}: no machines at the door at ${u0.toFixed(1)}, ${v0.toFixed(1)}`);
      const [a0, a1, d0, d1] = [0, 1].flatMap((k) => [Math.min, Math.max].map((f) => f(...seen.map((q) => q[k]))));
      for (let i = 0; i <= 6; i++) for (const a of [a0, (a0 + a1) / 2, a1]) {
        const d = d0 + ((d1 - d0) * i) / 6;
        assert.ok(!free(s, ...at(a, d), y), `${code}: one stands in a machine, ${a.toFixed(1)} m beside the door and ${d.toFixed(1)} m behind it`);
      }
      // Before them there is room to stand.
      const front = Math.abs(a0) < Math.abs(a1) ? a0 : a1;
      assert.ok(free(s, ...at(front - Math.sign(front) * 0.62, (d0 + d1) / 2), y), `${code}: nobody can stand at the machines`);
    }
  });
}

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
