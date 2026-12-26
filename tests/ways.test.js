// The ways up from a ticket hall to the street: src/stations/hall/ways.js.
// Run: node --test tests/ways.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { wayUp } from '../src/stations/hall/ways.js';
import { heights, stage, walk } from './stage.js';

const F = 21, hall = { y: F, high: 3.5 };
// An escalator up to the left and stairs to the right; the other way round at an angle; two escalators beside each other; stairs alone.
const WAYS = [
  { at: [0, 0], dir: [1, 0], half: 1.85, lanes: ['up', 'stairs'], rise: 10 },
  { at: [-71.8, 8.9], dir: [-0.385, 0.923], half: 1.85, lanes: ['stairs', 'up'], rise: 9.5 },
  { at: [36.8, -12.6], dir: [-1, 0], half: 1.85, lanes: ['down', 'up'], rise: 10, glass: -1 },
  { at: [-120.9, 4.9], dir: [-1, 0], half: 1.4, lanes: ['stairs'], rise: 8.5 },
];
const made = (way, more) => {
  const slab = (t) => { const c = (s, q) => { const [u, v] = spot(way, s, q); return [u, F, v]; }; t.floor([c(-8, -3), c(0.05, -3), c(0.05, 3), c(-8, 3)]); };
  return stage(function* (t) { slab(t); yield* wayUp(t, hall, way); }, more);
};
const spot = ({ at, dir }, s, q) => { const l = Math.hypot(...dir), [du, dv] = [dir[0] / l, dir[1] / l]; return [at[0] + du * s - dv * q, at[1] + dv * s + du * q]; };

test('one walks up from the hall in every lane, and down again', () => {
  for (const way of WAYS) {
    const { solids } = made(way), wide = (2 * way.half) / way.lanes.length;
    way.lanes.forEach((_, i) => {
      const q = -way.half + wide * (i + 0.5), line = [spot(way, -5, 0), spot(way, -1.5, q), spot(way, 6.6, q)];
      const up = walk(solids, line, F), back = walk(solids, [...line].reverse(), up.y);
      assert.ok(up.y > F + 1.8, `only ${(up.y - F).toFixed(2)} m up on ${way.lanes[i]}`);
      assert.ok(Math.abs(back.y - F) < 0.01);
    });
  }
});

test('nobody leaves it to the sides or falls beside it', () => {
  for (const way of WAYS) {
    const { solids } = made(way);
    for (const q of [-way.half + 0.5, way.half - 0.5]) for (const aside of [-0.7, 0.7]) {
      walk(solids, [spot(way, 0.1, q), spot(way, 6, q)], F, { aside, look: ({ x, z }) => {
        const l = Math.hypot(...way.dir), side = ((x - way.at[0]) * -way.dir[1] + (z - way.at[1]) * way.dir[0]) / l, on = ((x - way.at[0]) * way.dir[0] + (z - way.at[1]) * way.dir[1]) / l;
        assert.ok(on < 0 || Math.abs(side) < way.half - 0.2, `${side.toFixed(2)} m beside the middle`);
      } });
    }
  }
});

// The street is in the game at the same time as the hall, 8 to 10 m over its floor. The way up must not reach into it.
test('what one stands on and bumps into ends below the street, and nobody falls there', () => {
  for (const way of WAYS) {
    const { solids } = made(way), wide = (2 * way.half) / way.lanes.length, [{ walls, floors }] = solids.extras;
    for (let i = 5; i < walls.length; i += 6) assert.ok(walls[i] <= F + 6, `a wall up to ${(walls[i] - F).toFixed(2)} m`);
    for (let i = 2; i < floors.length; i += 3) assert.ok(floors[i] <= F + 3.51, `a floor at ${(floors[i] - F).toFixed(2)} m`);
    way.lanes.forEach((lane, i) => {
      const q = -way.half + wide * (i + 0.5);
      let high = 0;
      assert.throws(() => walk(solids, [spot(way, -1.5, q), spot(way, 14, q)], F, { most: 900, look: ({ y }) => (high = y - F) }), /stuck/, `nothing stops them on ${lane}`);
      assert.ok(high > 2.6 && high < 3.6, `comes to ${high.toFixed(2)} m on ${lane}`);
    });
  }
});

// It may lead up over the hall itself, as at Pintu D of Bukit Bintang.
test('further on than anybody gets it stops nobody in the hall below it', () => {
  for (const way of WAYS) {
    const { solids } = made(way), wide = (2 * way.half) / way.lanes.length, at = (s, q) => { const [u, v] = spot(way, s, q); return solids.push(u, v, 0.32, F + 0.45, F + 1.75).hit; };
    let far = 0;
    assert.throws(() => walk(solids, [spot(way, -1.5, wide / 2 - way.half), spot(way, 14, wide / 2 - way.half)], F, { most: 900, look: ({ x, z }) => { const l = Math.hypot(...way.dir); far = Math.max(far, ((x - way.at[0]) * way.dir[0] + (z - way.at[1]) * way.dir[1]) / l); } }), /stuck/);
    for (const q of [-way.half, 0, way.half]) for (let s = far + 0.7; s < 26; s += 0.4) assert.ok(!at(s, q), `${s.toFixed(1)} m from the mouth, where they come ${far.toFixed(1)} m far`);
  }
});

test('over the head is always room, and one sees no hole in its ceiling from below', () => {
  for (const way of WAYS) {
    const { faces } = made(way);
    for (let s = 0.1; s < 16; s += 0.9) for (const q of [-way.half + 0.4, way.half - 0.4]) {
      const [u, v] = spot(way, s, q), feet = Math.max(...heights(faces, u, v, 1)), over = heights(faces, u, v, -1).filter((y) => y > feet + 0.4);
      assert.ok(over.length && over[0] > feet + 2.6, `${over.length ? (over[0] - feet).toFixed(2) : 'no ceiling'} at ${s.toFixed(1)}`);
    }
  }
});

test('its walls are closed on both sides, and where one looks in from the hall there is glass', () => {
  for (const way of WAYS) for (const k of [-1, 1]) {
    const { faces, g } = made(way), l = Math.hypot(...way.dir), n = [(-way.dir[1] / l) * -k, (way.dir[0] / l) * -k];
    // At 2.5 m up over the steps, 5 m from the hall.
    const hit = (s, y) => { const [u, v] = spot(way, s, k * way.half); return faces.some(({ p, n: m }) => m[0] * n[0] + m[2] * n[1] > 0.95 && cover(p, n, u, F + y, v)); };
    assert.ok(hit(5, 3.2) === (way.glass !== k), `side ${k}`);
    if (way.glass !== k) continue;
    assert.ok(g.idx.length > 0);
    // The ceiling of the hall reaches up to the glass. The white wall over it begins above that ceiling, or its lower edge shines below it.
    for (const s of [6, 7, 8]) assert.deepEqual([hit(s, hall.high + 0.005), hit(s, hall.high + 0.04)], [false, true], `${s} m from the hall`);
  }
});

// Stairs have landings, so they lie lower than an escalator beside them, the more the further up. The wall has to follow what lies beside it.
test('all the way up there is no hole between the steps and the wall beside them', () => {
  for (const [i, way] of WAYS.entries()) for (const k of [-1, 1]) {
    const { faces } = made(way), l = Math.hypot(...way.dir), n = [(-way.dir[1] / l) * -k, (way.dir[0] / l) * -k], holes = [];
    const beside = faces.filter(({ n: m }) => m[0] * n[0] + m[2] * n[1] > 0.95);
    for (let s = 0.2; s < 3 + way.rise * Math.sqrt(3); s += 0.35) {
      const [u, v] = spot(way, s, k * (way.half - 0.4)), [a, c] = spot(way, s, k * way.half), feet = Math.max(...heights(faces, u, v, 1).filter((y) => y < F + s / 1.6)) - F;
      for (let y = feet + 0.04; y < feet + 2.5; y += 0.06) if ((way.glass !== k || y > hall.high + 0.04) && !beside.some(({ p }) => cover(p, n, a, F + y, c))) holes.push(`${s.toFixed(1)} m from the mouth, ${(y - feet).toFixed(2)} m over the steps`);
    }
    assert.equal(holes.length, 0, `way ${i}, beside its ${way.lanes.at(k < 0 ? 0 : -1)}, ${holes.length} places, the first ${holes[0]}`);
  }
});

// Does an upright triangle that looks along n cover a place on its plane?
function cover(p, n, u, y, v) {
  const flat = p.map(([a, h, c]) => [(a - u) * n[1] - (c - v) * n[0], h - y, (a - u) * n[0] + (c - v) * n[1]]);
  if (flat.some((q) => Math.abs(q[2]) > 0.03)) return false;
  const cross = (i) => { const [a, b] = [flat[i], flat[(i + 1) % 3]]; return a[0] * b[1] - a[1] * b[0]; }, c = [0, 1, 2].map(cross);
  return c.every((q) => q >= -1e-9) || c.every((q) => q <= 1e-9);
}

test('weak devices get much less to draw', () => {
  const all = (more) => WAYS.reduce((sum, way) => sum + made(way, more).b.idx.length / 3, 0), [low, full] = [all({ plain: true }), all()];
  assert.ok(low < full * 0.75, `${low} of ${full} triangles`);
});
