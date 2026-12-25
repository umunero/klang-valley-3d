// Escalators and stairs that somebody really walks on, from the platforms up to the hall and from there to the street:
// src/stations/hall/flights.js. Each one stands alone in an empty world here, with the real player.
// Run: node --test tests/flights.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { Player } from '../src/life/player.js';
import { escalator, lay, stairs } from '../src/stations/hall/flights.js';
import { Build } from '../src/world/build.js';
import { Solids } from '../src/world/solids.js';

const near = (a, b, more = 1e-6, what = '') => assert.ok(Math.abs(a - b) <= more, `${what} ${a} is not ${b}`);
// The long escalator from platform 2 to the hall, the short one from platform 1, one that leads to the street at an angle, and stairs with landings.
const LONG = { foot: [-18, -6], top: [16.55, -6], y0: 1.05, y1: 21 }, SHORT = { foot: [21, -8], top: [9.83, -8], y0: 14.55, y1: 21, glass: false };
const SLANT = { foot: [-70, 9], top: [-70 - 0.385 * 16.5, 9 + 0.923 * 16.5], y0: 21, y1: 30.5, glass: false };
const STEPS = { foot: [-19, -8], top: [-8.6, -8], y0: 1.05, y1: 6.63, wide: 1.6, steps: 32, flights: 2, rest: 1.4 };

// A world with one flight and the two floors it joins, 12 m long each. more: how it differs.
function stage(make, f, more = {}) {
  const walls = [], floors = [], boards = [], b = new Build(), g = new Build(), t = {
    b, g, plain: false, move: (x, y, z) => [x, y, z], part: (name) => name, signs: { add: (corners, name) => boards.push({ corners, name }) },
    wall: (x0, z0, x1, z1, lo, hi) => walls.push(x0, z0, x1, z1, lo, hi), lintel() {},
    floor: (p) => { const q = p.map(([x, y, z]) => [x, z, y]); for (let i = 2; i < q.length; i++) floors.push(...q[0], ...q[i - 1], ...q[i]); }, ...more,
  };
  t.floors = floors;
  const laid = lay(f), slab = (from, to, y) => t.floor([[from, -3], [to, -3], [to, 3], [from, 3]].map(([s, q]) => { const [u, v] = laid.place(s, q); return [u, y, v]; }));
  b.move = g.move = t.move;
  for (const _ of make(t, f)) void _;
  slab(-14, 3, f.y0);
  slab(laid.long + (laid.flat || 0), laid.long + 14, f.y1);
  const solids = new Solids({ terrain: { at: () => 200 }, tiles: new Map(), underground: true });
  solids.add(0, 0, 100, walls, floors);
  return { t, laid, solids, b, g, boards, walls };
}

// Walks from one place on the flight to another, [metres from the foot, to the right], pushing so far to a side. Gives how high they
// end, the highest step and how far from its middle they came.
function walk({ laid, solids }, from, to, y, aside = 0) {
  const player = Object.create(Player.prototype), [x, z] = laid.place(...from), [tx, tz] = laid.place(...to);
  Object.assign(player, { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });
  player.place(x, y, z);
  const l = Math.hypot(tx - x, tz - z), way = [(tx - x) / l, (tz - z) / l];
  let high = 0, wide = 0;
  for (let n = 0; n < 4000; n++) {
    const left = (tx - player.x) * way[0] + (tz - player.z) * way[1];
    if (left < 0.1) break;
    const before = player.y;
    player.walk(1 / 30, { x: 0, y: 0.5 }, Math.atan2(-(way[0] - way[1] * aside), -(way[1] + way[0] * aside)), { solids });
    assert.ok(player.ground, `falls ${left.toFixed(1)} m before the end`);
    high = Math.max(high, Math.abs(player.y - before));
    const dx = player.x - laid.place(0)[0], dz = player.z - laid.place(0)[1], s = dx * laid.dir[0] + dz * laid.dir[1];
    if (s > 0 && s < laid.long) wide = Math.max(wide, Math.abs(-dx * laid.dir[1] + dz * laid.dir[0]));
  }
  return { y: player.y, high, wide };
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
    const s = stage(make, f), end = s.laid.long + 6;
    for (const aside of [0, 0.5, -0.5]) {
      const up = walk(s, [-6, 0], [end, 0], f.y0, 0), pushed = walk(s, [-1, 0], [s.laid.long + 1, 0], f.y0, aside);
      near(up.y, f.y1, 0.01, 'up');
      near(pushed.y, f.y1, 0.12, `up, pushing ${aside}`);
      const half = (f.wide ?? 1.3) / 2;
      assert.ok(pushed.wide < half, `beside it: ${pushed.wide.toFixed(2)}`);
      if (aside) assert.ok(pushed.wide > 0.2, 'it is wide enough to step aside');
      near(walk(s, [end, 0], [-6, 0], f.y1).y, f.y0, 0.01, 'down');
      assert.ok(up.high < 0.2, `a step of ${up.high.toFixed(2)}`);
    }
  }
});

test('feet stand on the steps that are drawn', () => {
  for (const [make, f] of [[escalator, LONG], [escalator, SLANT], [stairs, STEPS]]) {
    const { b, laid, solids } = stage(make, f), { pos, dir, idx } = b, tops = [];
    // All flat pieces that look up, with their middle in coordinates of the flight.
    for (let i = 0; i < idx.length; i += 3) {
      if (dir[idx[i] * 4 + 1] < 120) continue;
      const c = [0, 1, 2].map((k) => idx[i + k] * 3), x = (pos[c[0]] + pos[c[1]] + pos[c[2]]) / 3 - f.foot[0], z = (pos[c[0] + 2] + pos[c[1] + 2] + pos[c[2] + 2]) / 3 - f.foot[1];
      const s = x * laid.dir[0] + z * laid.dir[1], q = -x * laid.dir[1] + z * laid.dir[0];
      if (Math.abs(q) < 0.4 && s > -1.8 && s < laid.long + 1.8) tops.push([s, q, pos[c[0] + 1]]);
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
    const { b, laid } = stage(make, f);
    for (let i = 0; i < b.pos.length; i += 3) {
      const x = b.pos[i] - f.foot[0], z = b.pos[i + 2] - f.foot[1], s = x * laid.dir[0] + z * laid.dir[1], q = -x * laid.dir[1] + z * laid.dir[0], h = b.pos[i + 1] - laid.at(s);
      if (Math.abs(q) < 0.49 && s > -1.9 && s < laid.long + 1.9) assert.ok(h < 0.14 || h > 2.2, `${h.toFixed(2)} m above the steps at ${s.toFixed(1)}, ${q.toFixed(2)}`);
    }
  }
});

test('nobody gets below a flight where they would hit their head', () => {
  for (const [make, f] of [[escalator, LONG], [stairs, { ...STEPS, y1: 6.63 }]]) {
    const { laid, solids } = stage(make, f), half = (f.wide ?? 1.7) / 2, low = (s) => laid.at(s) - (f.steps ? 0.35 : 1.2) - f.y0 < 2.15, free = (s) => {
      const [x0, z0] = laid.place(s, half + 0.6), [x1, z1] = laid.place(s, -half - 0.6);
      return solids.sweep(x0, f.y0 + 0.6, z0, x1, f.y0 + 0.6, z1, 0.3) === 1;
    };
    for (let s = f.steps ? 0.3 : -1; low(s); s += 0.4) assert.ok(!free(s), `one gets through ${s.toFixed(1)} m behind the foot`);
    assert.ok(free(laid.long - 1), 'and further on one walks below it');
  }
});

test('people beside the foot and the head bump into its sides, not through them', () => {
  const { laid, solids } = stage(escalator, SHORT);
  for (const [s, y] of [[-1.5, SHORT.y0], [0.5, SHORT.y0], [laid.long + 2.3, SHORT.y1]]) for (const k of [-1, 1]) {
    const [x0, z0] = laid.place(s, k * 2), [x1, z1] = laid.place(s, 0), got = solids.clear(x0, y + 0.8, z0, x1, y + 0.8, z1);
    near(2 - got * 2, 0.85, 0.03, `at ${s.toFixed(1)}:`);
  }
});

test('weak devices get much less to draw', () => {
  const full = stage(escalator, LONG), plain = stage(escalator, LONG, { plain: true });
  assert.ok(plain.b.idx.length < full.b.idx.length * 0.6, `${plain.b.idx.length / 3} of ${full.b.idx.length / 3} triangles`);
  assert.ok(full.b.idx.length / 3 < 3200, `${full.b.idx.length / 3} triangles`);
  assert.deepEqual(plain.walls, full.walls, 'but the same walls');
});
