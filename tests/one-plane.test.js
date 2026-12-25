// The closed side below the stairs to a platform must not stand in the plane of the front of the building: two surfaces in one plane
// flicker as soon as somebody walks past. Run: node --test tests/one-plane.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR } from '../shared/station.js';
import { built } from './built.js';

const near = (a, b) => Math.abs(a - b) < 0.03;

// All flat pieces of a station that look across it: [[u, y, v], [u, y, v], [u, y, v]].
function* across(s) {
  const { st } = s;
  for (const { geometry: { attributes: { position: p }, index } } of [...s.outer.objects, ...s.inner.objects]) {
    for (let i = 0; index && i < index.count; i += 3) {
      const t = [0, 1, 2].map((k) => index.getX(i + k)).map((n) => [p.getX(n) * st.tx + p.getZ(n) * st.tz, p.getY(n), p.getZ(n) * st.tx - p.getX(n) * st.tz]);
      if (Math.max(...t.map((q) => q[2])) - Math.min(...t.map((q) => q[2])) < 1e-3) yield t;
    }
  }
}

// With platforms at the sides, straight and curved, a monorail, on the ground.
for (const code of ['KJ33', 'KG25', 'PY03', 'SA7', 'AG3', 'MR2', 'AG12', 'KJ4']) {
  test(`at ${code} the sides of the stairs stand behind the front`, () => {
    const s = built(code), { L } = s, lo = Math.min(L.hall.y, FLOOR), hi = Math.max(L.hall.y, FLOOR), raised = s.kind === 'high';
    let sides = 0;
    for (const t of across(s)) {
      for (const q of L.stairs) {
        // The side has a corner at the foot of the stairs and one at their head.
        const foot = raised ? q.u0 : q.u1, head = raised ? q.u1 : q.u0;
        if (!t.some(([u, y]) => near(u, foot) && near(y, lo)) || !t.some(([u, y]) => near(u, head) && near(y, hi))) continue;
        const v = t[0][2];
        if (Math.abs(v - q.v) > 2) continue;
        sides++;
        for (const front of [L.v0, L.v1]) assert.ok(Math.abs(v - front) > 0.05, `a side at ${v.toFixed(3)}, the front is at ${front.toFixed(3)}`);
      }
    }
    assert.ok(sides >= L.stairs.length * 2, `${sides} sides found for ${L.stairs.length} stairs`);
  });
}
