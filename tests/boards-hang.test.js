// Every board over a platform hangs on two rods that end at the roof, whatever roof a station has, also those over the head of the
// stairs that say which exits are below. Run: node --test tests/boards-hang.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR } from '../shared/station.js';
import { built, painted } from './built.js';

const THICK = 0.03; // of a rod
const HIGH = FLOOR + 3.5; // boards over a platform end below this. What hangs higher belongs to a ticket hall over the platforms

// The rods in the picture of the signs: [x, z, low, high]. A box is six flat pieces of four corners.
function rods(s) {
  const out = [];
  for (const { geometry: { attributes: { position: p, aGone } } } of s.inner.objects) {
    if (!aGone) continue;
    for (let i = 0; i + 24 <= p.count; i += 4) {
      const at = [0, 1, 2].map((k) => Array.from({ length: 24 }, (_, n) => p.array[(i + n) * 3 + k])), [[x0, x1], [y0, y1], [z0, z1]] = at.map((l) => [Math.min(...l), Math.max(...l)]);
      // The station lies at an angle, so a rod is a little wider along x and z than it is thick.
      if (x1 - x0 < THICK * 1.5 && z1 - z0 < THICK * 1.5 && y1 - y0 > 0.2 && y0 > FLOOR + 1 && y0 < HIGH) out.push([(x0 + x1) / 2, (z0 + z1) / 2, y0, y1]);
    }
  }
  return out;
}

// Heights of everything the shell has straight above a place.
function heights(s, x, z) {
  const out = [];
  for (const { geometry: { attributes: { position: p }, index } } of s.outer.objects) {
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => index.getX(i + k)).map((n) => [p.getX(n), p.getY(n), p.getZ(n)]);
      const d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
      if (Math.abs(d) < 1e-3) continue;
      const m = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / d, n = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / d;
      if (m >= 0 && n >= 0 && m + n <= 1) out.push(a[1] + m * (b[1] - a[1]) + n * (c[1] - a[1]));
    }
  }
  return out;
}

// Raised with stairs along the walls, with a platform in the middle, with a vault, a monorail; on the ground, and half below it.
for (const code of ['KJ33', 'KJ31', 'KJ37', 'SP24', 'KG05', 'KG25', 'SA5', 'PY03', 'MR3', 'AG12', 'KJ4']) {
  test(`at ${code} the boards over the platforms hang from the roof`, () => {
    const s = built(code), all = rods(s), stairs = s.kind === 'high' ? s.L.stairs.length : 0;
    assert.ok(all.length >= stairs * 2 + 8, `${all.length} rods`);
    let free = 0;
    for (const [x, z, y0, y1] of all) {
      const over = heights(s, x, z).filter((h) => h > y0 + 0.05).sort((a, b) => a - b);
      if (!over.length) free++;
      else assert.ok(Math.abs(over[0] - y1) < 0.03, `a rod ends ${y1.toFixed(2)} m high, the roof there is ${over[0].toFixed(2)} m high`);
    }
    assert.ok(free <= all.length / 3, `${free} of ${all.length} rods hang under the open sky`);
  });
}

test('over the head of the stairs hangs a board, not only a picture in the air', () => {
  const s = built('KG25'), { st, L } = s, all = rods(s);
  for (const q of L.stairs) {
    const x = st.tx * q.u1 - st.tz * q.v, z = st.tz * q.u1 + st.tx * q.v;
    assert.equal(all.filter((r) => Math.hypot(r[0] - x, r[1] - z) < 0.7).length, 2, `stairs at ${q.u1.toFixed(1)}, ${q.v.toFixed(1)}`);
  }
});

test('no post of the roof stands before a poster on the wall behind the platform', () => {
  for (const code of ['KJ15', 'KJ22', 'KJ7']) {
    const s = built(code), round = (list) => [...new Set(list.map(([u, , v]) => `${u.toFixed(2)} ${Math.sign(v)}`))].map((q) => q.split(' ').map(Number));
    const frames = round(painted(s, 0x2a2e33, 'inner').filter(([, y]) => y > FLOOR + 1.1 && y < FLOOR + 3.1)), posts = round(painted(s, 0xb4bbc0, 'outer').filter(([, y]) => Math.abs(y - FLOOR) < 0.01));
    const posters = frames.filter(([u, side]) => frames.some(([w, other]) => other === side && Math.abs(w - u - 1.1) < 0.02));
    assert.ok(posters.length > 3 && posts.length > 3, `${code}: ${posters.length} posters, ${posts.length} edges of posts`);
    for (const [u, side] of posters) assert.ok(!posts.some(([w, other]) => other === side && w > u + 0.05 && w < u + 1.05), `${code}: a post before the poster at ${(u + 0.55).toFixed(1)}`);
  }
});
