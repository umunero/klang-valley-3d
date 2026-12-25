// The boards on the platforms: nothing stands before them, also where a platform is curved. Run: node --test tests/boards.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, toWorld } from '../shared/station.js';
import { drawn } from './drawn.js';
import { AG, KJ, by, passage, stations } from './jamek.js';

// Straight ones, and those with the sharpest curves below the ground
for (const code of ['KJ13', 'KJ12', 'KG17', 'KG16', 'PY23']) {
  test(`every board over the doors of a platform can be read from end to end: ${code}`, () => {
    const st = by(code), { around, seen } = drawn(st), s = stations.list[st.id], bad = [];
    for (const [lv, p] of s.L.platforms.entries()) {
      const y = (st.stacked ? st.ys[lv] : st.y) + FLOOR + 2.87;
      for (const [e, f] of [[0, p.a], [1, p.b]]) {
        if (p.edges[e] < 0) continue;
        const long = []; // of the boards, in steps of 10 cm
        for (let u = -s.L.long, n = 0, last = false; u <= s.L.long; u += 0.1, n++) {
          const [x, z] = toWorld(st, u, f(u) + (e ? -0.65 : 0.65)), [x1, z1] = toWorld(st, u, f(u) + (e ? -0.05 : 0.05));
          if (n % 50 === 0) around({ x, y, z }, 8);
          const now = seen(x, y, z, x1, y, z1)?.what === 'a sign';
          if (now) last ? long[long.length - 1]++ : long.push(1);
          last = now;
        }
        if (long.length < 6 || long.some((n) => Math.abs(n - 40) > 1)) bad.push(`platform ${lv}, side ${e}: ${long.map((n) => (n / 10).toFixed(1)).join(', ')} m`);
      }
    }
    assert.deepEqual(bad, []);
  });
}

test('at Masjid Jamek no two signs that are read together show different ways to the same line', () => {
  const bad = [], name = (s) => `${s.part} ${s.u.toFixed(1)}, ${s.v.toFixed(1)}`;
  for (const a of passage.signs) {
    for (const b of passage.signs) {
      const du = b.u - a.u, dv = b.v - a.v, [fu, fv] = a.face;
      if (a === b || a.part !== b.part || fu * b.face[0] + fv * b.face[1] < 0.7 || Math.hypot(du, dv) > 9) continue;
      const along = fu * du + fv * dv, aside = fu * dv - fv * du; // so far behind a and to its right hangs b
      if (along < -1) continue;
      for (const { goal, arrow } of a.rows) {
        const other = b.rows.find((r) => r.goal === goal)?.arrow;
        if (!other || other === arrow) continue;
        // An arrow to the side may lead to the other sign, and from there on it goes ahead, up or down.
        const leads = arrow === 'right' ? aside > 1 : arrow === 'left' ? aside < -1 : arrow !== 'back';
        if (!leads || other === 'back') bad.push(`${goal}: ${arrow} at ${name(a)}, then ${other} at ${name(b)}`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('nobody reads only the lower half of a sign, because a door frame hides the upper one', () => {
  // Along the passage below the street, towards the hall: the first sign that can be read there at all shows all its rows.
  const { around, seen } = drawn(KJ), half = [];
  for (let u = -60; u < -32; u += 1) {
    const [x, z] = toWorld(KJ, u, -17), y = KJ.y + 6.74 + 1.6, rows = (s) => [s.low + 0.1, s.top - 0.1].map((h) => {
      const [x1, z1] = toWorld(KJ, s.u - 0.1, s.v), hit = seen(x, y, z, x1, h, z1);
      return !hit || hit.at > 0.985;
    });
    around({ x, y, z }, 30);
    const near = passage.signs.filter((s) => s.f === 0 && s.face[0] > 0.9 && s.u > u + 2 && Math.abs(s.v + 17) < 1 && s.u < u + 14).sort((a, b) => a.u - b.u)[0];
    if (!near) continue;
    const [lower, upper] = rows(near);
    if (lower && !upper) half.push(`the sign at ${near.u.toFixed(1)} from ${u}`);
  }
  assert.deepEqual(half, []);
});

test('the way out of the passage below the street is not a turn where it only bends a little', () => {
  for (const sign of passage.signs.filter((q) => q.part === 'hall' && q.back && q.u < -12)) {
    const row = sign.rows.find((r) => r.goal === 'kelana');
    assert.equal(row.arrow, 'ahead', `at ${sign.u.toFixed(1)}, ${sign.v.toFixed(1)}`);
  }
});

test('the boards with the next trains leave the sign over the head of the stairs free', () => {
  // Somebody comes from the end of a raised platform and has the stairs before them.
  for (const st of [AG, by('KJ16')]) {
    const { around, seen } = drawn(st), s = stations.list[st.id], q = s.L.stairs.find((k) => k.u1 > 0), head = Math.abs(q.u1);
    for (const v of [q.v, q.v + Math.sign(-q.v) * 1.2]) {
      const [x, z] = toWorld(st, head + 5.5, v), [x1, z1] = toWorld(st, head + 0.4, q.v), y = st.y + FLOOR;
      around({ x, y: y + 2, z }, 7);
      const hit = seen(x, y + 1.9, z, x1, y + 2.75, z1);
      assert.ok(!hit || hit.at > 0.93, `${st.name}, ${v.toFixed(1)}: ${hit?.what} at ${(hit?.at * 5.5).toFixed(1)} m`);
    }
  }
  assert.ok(KJ);
});
