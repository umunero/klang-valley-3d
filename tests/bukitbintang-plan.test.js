// The sizes of the MRT station Bukit Bintang have to fit together: src/stations/bukitbintang/plan.js.
// Run: node --test tests/bukitbintang-plan.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { doorsOf } from '../src/transit/network.js';
import { BLACK, CEILINGS, COLUMNS, EDGE, ESCALATOR, ESCALATORS, EXITS, FLOORS, GATES, HALL, HALL_RED, HALL_WALL, LIFT, MACHINES, MAP, OPENINGS, OVER, PLATFORM, RAILS, RED, SHAFT, SHOP, STAIRS, STREET, stepsAt } from '../src/stations/bukitbintang/plan.js';

const HEAD = 2.2; // so much room somebody needs over their feet
const TRUSS = 1.2; // so deep an escalator reaches below its steps
const SLAB = 0.8; // so thick a floor is with the ceiling below it
const within = (v, a, b) => v >= Math.min(a, b) - 0.01 && v <= Math.max(a, b) + 0.01;
const inBox = ([u, v], [u0, u1, v0, v1]) => within(u, u0, u1) && within(v, v0, v1);
const inside = ([u, v], ring) => {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) odd = !odd;
  }
  return odd;
};
const to = (e) => Math.sign(e.top - e.foot);
const sides = (e) => [e.v - ESCALATOR.wide / 2 + 0.02, e.v + ESCALATOR.wide / 2 - 0.02];

test('the heights are those of the engineers', () => {
  assert.equal(RAILS.upper - RAILS.lower, 13.5);
  assert.ok(within(FLOORS.hall - RAILS.upper, 7.5, 7.5) && within(STREET - FLOORS.hall, 10, 10) && within(FLOORS.middle, 6.6, 6.65));
  for (const level of ['lower', 'upper']) assert.ok(within(FLOORS[level] - RAILS[level], 1.05, 1.05), 'both floors lie as high as the floor of a train');
  assert.ok(FLOORS.lower + CEILINGS.lower < FLOORS.middle && FLOORS.upper + CEILINGS.upper < FLOORS.hall - 0.5);
});

test('the escalators climb at 30 degrees, start on a platform and end in the hall', () => {
  // Where their handrails end in photos of the platforms, in the map of the hall (u of the map), and in a film of the hall.
  const feet = [-21.3, 22.1, 22.1, -23.6, 24.4, 24.4], heads = [62.9, 25, 25, 36.7, 51, 51], film = [19.4, -18.7, -18.7, -7.2, 7.6, 7.6];
  assert.equal(ESCALATORS.length, 6);
  for (const [i, e] of ESCALATORS.entries()) {
    const rise = FLOORS[e.high] - FLOORS[e.low];
    assert.ok(Math.abs(rise / Math.abs(e.top - e.foot) - Math.tan(Math.PI / 6)) < 1e-6, e.name);
    assert.ok(Math.abs(e.foot - to(e) * ESCALATOR.rail - feet[i]) < 0.3, `${e.name}: its foot is where the photos show it`);
    for (const head of [heads[i] + MAP.u, film[i]]) assert.ok(Math.abs(e.top + to(e) * ESCALATOR.rail - head) < 0.6, `${e.name}: its head is where the map and the film show it`);
    assert.ok(inBox([e.foot - to(e) * ESCALATOR.plate, e.v], BLACK[e.low]), `${e.name}: one steps on from the black floor`);
    // Its comb is at the edge of an opening of the hall, and behind it there is floor.
    const comb = e.top + to(e) * ESCALATOR.comb;
    for (const v of sides(e)) {
      assert.ok(OPENINGS.hall.some((ring) => inside([comb - to(e) * 0.1, v], ring)) && !OPENINGS.hall.some((ring) => inside([comb + to(e) * 0.1, v], ring)), `${e.name}: its comb is at the edge of an opening`);
      assert.ok(inside([e.top + to(e) * (ESCALATOR.plate + 1), v], HALL) && !OPENINGS.hall.some((ring) => inside([e.top + to(e) * (ESCALATOR.plate + 1), v], ring)), `${e.name}: one can step off in the hall`);
    }
  }
});

test('nobody hits their head on the escalators', () => {
  for (const e of ESCALATORS) {
    for (let u = Math.min(e.foot, e.top) - ESCALATOR.comb + 0.05; u <= Math.max(e.foot, e.top) + ESCALATOR.comb - 0.05; u += 0.2) {
      const y = stepsAt(e, u);
      assert.notEqual(y, null);
      for (const v of sides(e)) {
        for (const [level, holes] of Object.entries(OPENINGS)) {
          if (y >= FLOORS[level] - 0.05 || y + HEAD < FLOORS[level] - SLAB) continue;
          assert.ok(holes.some((ring) => inside([u, v], ring)), `${e.name}: the floor "${level}" is open at u ${u.toFixed(1)}, v ${v.toFixed(1)}`);
        }
        if (e.low !== 'lower' || y > FLOORS.upper - SLAB || OPENINGS.upper.some((ring) => inside([u, v], ring))) continue;
        // The slanted ceiling of the shaft, and the usual one outside of it.
        const from = u < 0 ? SHAFT.u0 : SHAFT.u1, edge = OPENINGS.upper[0][u < 0 ? 0 : 1][0], low = FLOORS.lower + CEILINGS.lower;
        const ceiling = within(u, SHAFT.u0, SHAFT.u1) ? low + (SHAFT.high - low) * Math.min(1, (u - from) / (edge - from)) : low;
        assert.ok(y + HEAD <= ceiling + 0.05, `${e.name}: ${(ceiling - y).toFixed(2)} m below the ceiling at u ${u.toFixed(1)}`);
      }
    }
  }
});

test('over the two single escalators the ceiling of platform 1 has to rise before the edge of the hole', () => {
  const low = FLOORS.upper + CEILINGS.upper, seen = [];
  for (const e of ESCALATORS) {
    for (const ring of OPENINGS.hall) {
      if (!sides(e).every((v) => ring.some(([, w]) => w < v) && ring.some(([, w]) => w > v))) continue;
      // Where the steps pass below the edge of this hole
      const [edge] = ring.map(([u]) => u).filter((u) => { const y = stepsAt(e, u); return y !== null && y > FLOORS.upper - 0.5 && y < FLOORS.hall - 1 && !inside([u - to(e) * 0.1, e.v], ring) && inside([u + to(e) * 0.1, e.v], ring); });
      if (edge === undefined) continue;
      const room = low - stepsAt(e, edge), slanted = stepsAt(e, edge) + OVER;
      seen.push([e.name, room < HEAD]);
      assert.ok(slanted < FLOORS.hall - SLAB, `${e.name}: ${slanted.toFixed(2)} is below the floor of the hall`);
    }
  }
  assert.deepEqual(seen.filter(([, tight]) => tight).map(([name]) => name).filter((name) => name.endsWith('single')), ['platform 2 to hall, single', 'platform 1 to hall, single']);
});

test('the stairs lead from one platform to the other, and the long escalators pass over them', () => {
  const [one, two] = STAIRS.halves, [u0, u1, v0, v1] = STAIRS.landing;
  assert.equal(one.high, two.low);
  for (const h of [one, two]) {
    const long = (h.steps - h.flights) * STAIRS.step + (h.flights - 1) * STAIRS.rest, rise = (FLOORS[h.high] - FLOORS[h.low]) / h.steps;
    assert.ok(Math.abs(long - Math.abs(h.top - h.foot)) < 0.05, `as long as its steps: ${long.toFixed(2)}`);
    assert.ok(rise > 0.15 && rise < 0.18, `a step is ${rise.toFixed(3)} m high`);
    assert.ok(h.steps / h.flights <= 16, 'no more than 16 steps in one go, that is the law in Malaysia');
    assert.ok(h.v - h.wide / 2 >= RED - 0.01 && h.v + h.wide / 2 <= v1 + 0.01);
  }
  assert.ok(within(one.top, u0, u0) && within(two.foot, u0, u1) && within(v0, RED, RED));
  assert.ok(one.v - two.v >= (one.wide + two.wide) / 2, 'the two halves lie side by side');
  for (let u = two.top + 0.1; u < two.top + 6; u += 0.5) assert.ok(inside([u, two.v], OPENINGS.upper[1]), 'the floor of the upper platform is open over them');
  const over = ESCALATORS.filter((e) => e.low === 'lower' && to(e) < 0);
  assert.equal(over.length, 2);
  for (const h of [one, two]) {
    for (let i = 0; i <= 40; i++) {
      const u = h.foot + ((h.top - h.foot) * i) / 40, y = FLOORS[h.low] + ((FLOORS[h.high] - FLOORS[h.low]) * i) / 40;
      for (const e of over) assert.ok((stepsAt(e, u) ?? Infinity) - TRUSS - y >= HEAD, `room over the stairs at u ${u.toFixed(1)}`);
    }
  }
});

test('the walls of the hall do not cross, and everything in it lies inside', () => {
  const side = ([a, b], [c, d], [e, f]) => Math.sign((c - a) * (f - b) - (d - b) * (e - a));
  for (let i = 0; i < HALL.length; i++) {
    for (let k = i + 2; k < HALL.length; k++) {
      if (i === 0 && k === HALL.length - 1) continue;
      const [a, b, c, d] = [HALL[i], HALL[i + 1], HALL[k], HALL[(k + 1) % HALL.length]];
      assert.ok(!(side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0), `wall ${i} crosses wall ${k}`);
    }
  }
  assert.ok(HALL.some((p, i) => { const q = HALL[(i + 1) % HALL.length]; return p[1] === RED && q[1] === RED && within(HALL_RED[0], p[0], q[0]) && within(HALL_RED[1], p[0], q[0]); }), 'the red wall is one of them');
  for (const ring of OPENINGS.hall) {
    const mid = ring.reduce((sum, [u]) => sum + u / ring.length, 0);
    for (const [u, v] of ring) assert.ok(inside([u - Math.sign(u - mid) * 0.05, v + 0.05], HALL), 'the openings lie in the hall');
  }
  for (const u of COLUMNS.hall) {
    assert.ok(inside([u, COLUMNS.v], HALL));
    assert.ok(COLUMNS.v - COLUMNS.wide / 2 - EDGE > 2.5, 'between a column and an opening one can walk');
  }
  const doors = doorsOf({ id: 'KG', cars: 4, carLen: 22.6 });
  assert.equal(COLUMNS.platform.length, 7);
  for (const u of [...COLUMNS.platform, ...COLUMNS.hall]) assert.ok(Math.abs(u / COLUMNS.every - Math.round(u / COLUMNS.every)) < 0.01);
  for (const u of COLUMNS.platform) {
    const near = doors.map((d) => Math.abs(d - u)).sort((a, b) => a - b);
    assert.ok(within(u, PLATFORM.u0, PLATFORM.u1) && Math.abs(near[0] - near[1]) < 0.1, `the column at ${u} stands in the middle between two doors`);
  }
  for (const { u, v0, v1 } of GATES) {
    assert.ok(inside([u, v0 + 0.1], HALL) && inside([u, v1 - 0.1], HALL) && within(v1, HALL_WALL, HALL_WALL), 'the gates reach from wall to wall');
    assert.ok(!OPENINGS.hall.some((ring) => ring.some(([a]) => Math.abs(a - u) < 5)), 'before the gates there is room to stand');
  }
  assert.ok(inside([GATES[0].counter.u, GATES[0].counter.v + GATES[0].counter.r], HALL));
  for (const { u, v } of MACHINES) assert.ok(inside([u, v], HALL), 'the ticket machines');
  assert.ok(inside([(SHOP.u0 + SHOP.u1) / 2, SHOP.v], HALL));
  assert.ok(within(LIFT.v1, RED, RED) && inside([(LIFT.u0 + LIFT.u1) / 2, LIFT.v1 + 0.5], HALL), 'the door of the lift opens into the hall');
  assert.deepEqual(EXITS.map((e) => e.name), ['A', 'C', 'D', 'E', 'F']);
  for (const { name, dir: [a, c], up, down, stairs } of EXITS) {
    for (const p of [up, down, stairs].filter(Boolean)) assert.ok(inside([p[0] - a * 0.5, p[1] - c * 0.5], HALL), `Pintu ${name} begins in the hall`);
    assert.ok(Math.abs(Math.hypot(a, c) - 1) < 0.01);
  }
});

test('one walks past the escalators on both platforms and in the hall', () => {
  assert.ok(PLATFORM.doors - EDGE >= 3.4);
  for (const e of ESCALATORS) assert.ok(e.v + ESCALATOR.wide / 2 <= EDGE && e.v - ESCALATOR.wide / 2 > RED);
  for (const [a, b] of [[0, 1], [3, 4]]) assert.ok(ESCALATORS[a].v - ESCALATORS[b].v >= ESCALATOR.wide, 'the lanes do not overlap');
  for (const u of [PLATFORM.u0, PLATFORM.u1]) assert.ok(Math.abs(u) > Math.max(...ESCALATORS.map((e) => Math.abs(e.foot))) + ESCALATOR.plate);
});
