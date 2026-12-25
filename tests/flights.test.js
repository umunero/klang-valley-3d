// Escalators and stairs that somebody really walks on, from the platforms up to the hall and from there to the street:
// src/stations/hall/flights.js. Each one stands alone in an empty world here, with the real player.
// Run: node --test tests/flights.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { escalator, lay, stairs } from '../src/stations/hall/flights.js';
import { stage, walk } from './stage.js';

const near = (a, b, more = 1e-6, what = '') => assert.ok(Math.abs(a - b) <= more, `${what} ${a} is not ${b}`);
// The long escalator from platform 2 to the hall, the short one from platform 1, one that leads to the street at an angle, and stairs with landings.
const LONG = { foot: [-18, -6], top: [16.55, -6], y0: 1.05, y1: 21 }, SHORT = { foot: [21, -8], top: [9.83, -8], y0: 14.55, y1: 21, glass: false };
const SLANT = { foot: [-70, 9], top: [-70 - 0.385 * 16.5, 9 + 0.923 * 16.5], y0: 21, y1: 30.5, glass: false };
const STEPS = { foot: [-19, -8], top: [-8.6, -8], y0: 1.05, y1: 6.63, wide: 1.6, steps: 32, flights: 2, rest: 1.4 };

// One flight and the two floors it joins, 12 m long each. more: how its world differs.
function alone(make, f, more) {
  const laid = lay(f), out = stage(function* (t) {
    const slab = (from, to, y) => t.floor([[from, -3], [to, -3], [to, 3], [from, 3]].map(([s, q]) => { const [u, v] = laid.place(s, q); return [u, y, v]; }));
    yield* make(t, f);
    slab(-14, 3, f.y0);
    slab(laid.long + laid.flat, laid.long + 14, f.y1);
  }, more);
  return { ...out, laid };
}

// Walks from one place on the flight to another, so many metres from its foot, and pushes to a side. Gives how high they end, the
// highest step and how far from its middle they came.
function ride({ laid, solids }, from, to, y, aside = 0) {
  let high = 0, wide = 0;
  const [u, v] = laid.place(0), look = (player, step) => {
    const x = player.x - u, z = player.z - v, s = x * laid.dir[0] + z * laid.dir[1];
    high = Math.max(high, Math.abs(step));
    if (s > 0 && s < laid.long) wide = Math.max(wide, Math.abs(-x * laid.dir[1] + z * laid.dir[0]));
  };
  return { y: walk(solids, [laid.place(from), laid.place(to)], y, { aside, look }).y, high, wide };
}

test('an escalator is flat at both ends, bends softly and climbs at 30 degrees', () => {
  const f = lay(LONG);
  near(f.long, 34.55);
  assert.deepEqual(f.dir, [1, 0]);
  near(f.at(-1.9), 1.05);
  near(f.at(-0.8), 1.05);
  near(f.at(f.long + 0.8), 21);
  near(f.at(f.long / 2), (1.05 + 21) / 2);
  near((Math.atan2(f.at(20) - f.at(10), 10) * 180) / Math.PI, 30, 0.05);
  let last = f.at(-2);
  for (let s = -2; s < f.long + 2; s += 0.05) {
    assert.ok(f.at(s) >= last - 1e-9 && f.at(s) - last < 0.031, `a jump at ${s.toFixed(2)}`);
    last = f.at(s);
  }
});

test('stairs climb in flights with landings between them', () => {
  const f = lay(STEPS), r = (6.63 - 1.05) / 32;
  near(f.long, 10.4);
  near(f.at(-0.2), 1.05);
  near(f.at(10.6), 6.63);
  // Half way is the landing, 1.4 m long: 16 steps are behind them.
  for (const s of [4.7, 5.2, 5.7]) near(f.at(s), 1.05 + 16 * r);
  near(f.at(1.5) - f.at(1.2), r, 1e-6, 'a step');
});

test('to the right of a flight is to the right of whoever goes up', () => {
  for (const f of [LONG, SHORT, SLANT].map(lay)) {
    const [u, v] = f.place(3), [p, q] = f.place(3, 0.5);
    near(Math.hypot(p - u, q - v), 0.5);
    near((p - u) * -f.dir[1] + (q - v) * f.dir[0], 0.5);
    near((p - u) * f.dir[0] + (q - v) * f.dir[1], 0);
  }
});

test('one walks up and down, also when pushing against a side, and gets off at the other end', () => {
  for (const [make, f] of [[escalator, LONG], [escalator, SHORT], [escalator, SLANT], [stairs, STEPS]]) {
    const s = alone(make, f), end = s.laid.long + 6;
    for (const aside of [0, 0.5, -0.5]) {
      const up = ride(s, -6, end, f.y0), pushed = ride(s, -1, s.laid.long + 1, f.y0, aside);
      near(up.y, f.y1, 0.01, 'up');
      near(pushed.y, f.y1, 0.12, `up, pushing ${aside}`);
      const half = (f.wide ?? 1.3) / 2;
      assert.ok(pushed.wide < half, `beside it: ${pushed.wide.toFixed(2)}`);
      if (aside) assert.ok(pushed.wide > 0.2, 'it is wide enough to step aside');
      near(ride(s, end, -6, f.y1).y, f.y0, 0.01, 'down');
      assert.ok(up.high < 0.2, `a step of ${up.high.toFixed(2)}`);
    }
  }
});

test('an escalator is never taken for stairs, also when somebody tells it how wide its steps are', () => {
  const plain = alone(escalator, LONG), told = alone(escalator, { ...LONG, steps: 1 });
  assert.deepEqual(told.walls, plain.walls);
  for (const s of [5, 17, 30]) near(told.solids.floor(LONG.foot[0] + s, LONG.foot[1], plain.laid.at(s) + 0.3, 0.6), plain.laid.at(s), 0.02, `at ${s}:`);
});

test('feet stand on the steps that are drawn', () => {
  for (const [make, f] of [[escalator, LONG], [escalator, SLANT], [stairs, STEPS]]) {
    const { faces, laid, solids } = alone(make, f), tops = [];
    // All flat pieces that look up, with their middle in coordinates of the flight.
    for (const { p, n } of faces) {
      if (n[1] < 0.95) continue;
      const x = (p[0][0] + p[1][0] + p[2][0]) / 3 - f.foot[0], z = (p[0][2] + p[1][2] + p[2][2]) / 3 - f.foot[1], s = x * laid.dir[0] + z * laid.dir[1], q = -x * laid.dir[1] + z * laid.dir[0];
      if (Math.abs(q) < 0.4 && s > -1.8 && s < laid.long + 1.8) tops.push([s, q, p[0][1]]);
    }
    assert.ok(tops.length > f.y1 - f.y0, `${tops.length} steps`);
    for (const [s, q, y] of tops) {
      const [x, z] = laid.place(s, q);
      near(solids.floor(x, z, y + 0.3, 0.3), y, 0.125, `at ${s.toFixed(1)}:`);
    }
  }
});

test('nothing hangs or stands in the way of who rides up', () => {
  for (const [make, f] of [[escalator, LONG], [escalator, SHORT], [stairs, STEPS]]) {
    const { b, laid } = alone(make, f);
    for (let i = 0; i < b.pos.length; i += 3) {
      const x = b.pos[i] - f.foot[0], z = b.pos[i + 2] - f.foot[1], s = x * laid.dir[0] + z * laid.dir[1], q = -x * laid.dir[1] + z * laid.dir[0], h = b.pos[i + 1] - laid.at(s);
      if (Math.abs(q) < 0.49 && s > -1.9 && s < laid.long + 1.9) assert.ok(h < 0.14 || h > 2.2, `${h.toFixed(2)} m above the steps at ${s.toFixed(1)}, ${q.toFixed(2)}`);
    }
  }
});

// Is this point inside the triangle?
function covers([a, b, c], x, y) {
  const d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), q = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / d, r = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / d;
  return q > -1e-6 && r > -1e-6 && q + r < 1 + 1e-6;
}

test('the sides of a flight stand on the floor as far as it is closed: one sees no strip of what lies behind below them', () => {
  for (const [make, f] of [[escalator, LONG], [escalator, SHORT], [stairs, STEPS]]) for (const plain of [false, true]) {
    const { faces, laid } = alone(make, f, { plain }), half = (f.wide ?? 1.7) / 2;
    for (const k of [-1, 1]) {
      const side = faces.filter(({ p, n }) => n[2] * k > 0.9 && p.every(([, , z]) => Math.abs((z - f.foot[1]) * k - half) < 0.01));
      for (let s = 0.05; laid.at(s) - f.y0 < 2.5; s += 0.1) assert.ok(side.some(({ p }) => covers(p, laid.place(s)[0], f.y0 + 0.01)), `a gap ${s.toFixed(2)} m behind the foot`);
    }
  }
});

test('the steel beside the steps of stairs is closed at both ends: nobody looks into it', () => {
  for (const plain of [false, true]) {
    const { faces, laid } = alone(stairs, STEPS, { plain });
    for (const [s, to, y] of [[-laid.deep / 2, -1, STEPS.y0], [laid.long + laid.deep / 2, 1, STEPS.y1]]) {
      const ends = faces.filter(({ p, n }) => n[0] * to > 0.9 && p.every(([x]) => Math.abs(x - laid.place(s)[0]) < 0.01));
      for (const k of [-1, 1]) assert.ok(ends.some(({ p }) => covers(p.map(([, h, z]) => [z, h]), STEPS.foot[1] + k * (STEPS.wide / 2 - 0.02), y + 0.07)), `open at ${s.toFixed(1)}, side ${k}`);
    }
  }
});

test('nobody gets below a flight where they would hit their head', () => {
  for (const [make, f] of [[escalator, LONG], [stairs, { ...STEPS, y1: 6.63 }]]) {
    const { laid, solids } = alone(make, f), half = (f.wide ?? 1.7) / 2, low = (s) => laid.at(s) - (f.steps ? 0.35 : 1) - f.y0 < 2.15, free = (s) => {
      const [x0, z0] = laid.place(s, half + 0.6), [x1, z1] = laid.place(s, -half - 0.6);
      return solids.sweep(x0, f.y0 + 0.6, z0, x1, f.y0 + 0.6, z1, 0.3) === 1;
    };
    for (let s = f.steps ? 0.3 : -1; low(s); s += 0.4) assert.ok(!free(s), `one gets through ${s.toFixed(1)} m behind the foot`);
    assert.ok(free(laid.long - 1), 'and further on one walks below it');
  }
});

test('where an escalator passes through a floor nobody gets below it either, and past that one walks under it', () => {
  const Y = 14.55, { laid, solids, faces } = alone(escalator, { ...LONG, through: [Y] }), cross = (Y - LONG.y0) * Math.sqrt(3), free = (s) => {
    const [x0, z0] = laid.place(s, 1.5), [x1, z1] = laid.place(s, -1.5);
    return solids.sweep(x0, Y + 0.6, z0, x1, Y + 0.6, z1, 0.3) === 1;
  };
  for (let s = cross + 0.3; laid.at(s) - 1.05 - Y < 2.15; s += 0.4) assert.ok(!free(s), `one gets through ${(s - cross).toFixed(1)} m behind the floor`);
  assert.ok(free(cross + 6.8));
  // It is closed there, down to that floor, but not on the floor in between: that one has nothing below its body.
  const panels = (y) => faces.filter(({ p, n }) => Math.abs(n[2]) > 0.9 && Math.abs(Math.min(...p.map((q) => q[1])) - y) < 0.01).length;
  assert.ok(panels(Y) >= 2 && panels(9) === 0);
});

test('where nobody sees what is below a flight it is not closed there', () => {
  for (const [make, f] of [[escalator, SHORT], [stairs, STEPS]]) assert.ok(alone(make, { ...f, shut: false }).b.idx.length < alone(make, f).b.idx.length);
});

test('people beside the foot and the head bump into its sides, not through them', () => {
  const { laid, solids } = alone(escalator, SHORT);
  for (const [s, y] of [[-1.5, SHORT.y0], [0.5, SHORT.y0], [laid.long + 2.3, SHORT.y1]]) for (const k of [-1, 1]) {
    const [x0, z0] = laid.place(s, k * 2), [x1, z1] = laid.place(s, 0), got = solids.clear(x0, y + 0.8, z0, x1, y + 0.8, z1);
    near(2 - got * 2, 0.85, 0.03, `at ${s.toFixed(1)}:`);
  }
});

test('nothing of an escalator lies in the plane of the floors at its ends, or both would flicker', () => {
  for (const f of [LONG, SHORT]) for (const plain of [false, true]) {
    const { faces } = stage((t) => escalator(t, f), { plain }), { long, dir } = lay(f), along = ([x, , z]) => (x - f.foot[0]) * dir[0] + (z - f.foot[1]) * dir[1];
    for (const [y, there] of [[f.y0, (s) => s < -0.7], [f.y1, (s) => s > long + 0.7]]) {
      const flat = faces.filter(({ p, n }) => n[1] > 0.9 && p.every((q) => there(along(q)) && Math.abs(q[1] - y) < 0.05));
      assert.ok(flat.length > 2 && flat.every(({ p }) => p.every((q) => q[1] > y + 0.003)), `at ${y}`);
    }
  }
});

test('nothing hides the notices at the ends of an escalator', () => {
  for (const f of [LONG, SHORT]) {
    const { faces, boards } = stage((t) => escalator(t, { ...f, notes: ['careful', 'left'] })), mid = f.foot[1];
    assert.equal(boards.length, 4);
    for (const { corners, name } of boards) for (const [x, y, z] of corners) {
      // Where the sides of the escalator are at x, y, seen from the middle of its steps.
      const to = Math.sign(z - mid), at = faces.flatMap(({ p: [a, b, c], n }) => {
        if (n[2] * to > -0.3) return [];
        const d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), q = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / d, r = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / d;
        return q >= 0 && r >= 0 && q + r <= 1 ? [(a[2] + q * (b[2] - a[2]) + r * (c[2] - a[2]) - mid) * to] : [];
      }).filter((q) => q > 0);
      assert.ok(at.every((q) => q > (z - mid) * to + 0.004), `${name} at ${((z - mid) * to).toFixed(3)}, a side at ${at.map((q) => q.toFixed(3))}`);
    }
  }
});

test('weak devices get much less to draw', () => {
  const full = alone(escalator, LONG), plain = alone(escalator, LONG, { plain: true });
  assert.ok(plain.b.idx.length < full.b.idx.length * 0.6, `${plain.b.idx.length / 3} of ${full.b.idx.length / 3} triangles`);
  assert.ok(full.b.idx.length / 3 < 3200, `${full.b.idx.length / 3} triangles`);
  assert.deepEqual(plain.walls, full.walls, 'but the same walls');
});
