// The sizes of the MRT station Bukit Bintang have to fit together: src/stations/bukitbintang/plan.js.
// Run: node --test tests/bukitbintang-plan.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { exitsOf } from '../shared/stations.js';
import { doorsOf } from '../src/transit/network.js';
import { BLACK, BOX, CEILINGS, CLIMBS, COLUMNS, EDGE, ESCALATOR, ESCALATORS, EXITS, FLOORS, GATES, HALL, HALL_RED, HALL_WALL, LIFT, MAP, OPENINGS, OVER, PLATFORM, RAILS, RED, SHAFT, SHOP, SIDE_OPENING, SIDE_STAIR, STAIRS, STREET, stepsAt } from '../src/stations/bukitbintang/plan.js';
import { entranceOf } from '../src/stations/hall/climb.js';
import { built, terrain } from './built.js';

const HEAD = 2.2; // so much room somebody needs over their feet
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
  // Where their handrails end in photos of the platforms (the last two: in a film), in the map of the hall (u of the map), and in a film of the hall.
  const feet = [-21.3, 22.1, 22.1, -23.6, 25.26, 25.26], heads = [62.9, 25, 25, 36.7, 51, 51], film = [19.4, -18.7, -18.7, -7.2, 7.6, 7.6];
  assert.equal(ESCALATORS.length, 6);
  for (const [i, e] of ESCALATORS.entries()) {
    const rise = FLOORS[e.high] - FLOORS[e.low];
    assert.ok(Math.abs(rise / Math.abs(e.top - e.foot) - Math.tan(Math.PI / 6)) < 1e-6, e.name);
    assert.ok(Math.abs(e.foot - to(e) * ESCALATOR.rail - feet[i]) < 0.3, `${e.name}: its foot is where the photos and the film show it`);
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
      for (const e of over) assert.ok((stepsAt(e, u) ?? Infinity) - ESCALATOR.deep - y >= HEAD, `room over the stairs at u ${u.toFixed(1)}`);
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
  const row = COLUMNS.hall.filter((p) => !Array.isArray(p)), columns = COLUMNS.hall.map((p) => (Array.isArray(p) ? p : [p, COLUMNS.v]));
  assert.ok(COLUMNS.v - COLUMNS.wide / 2 - EDGE > 2.5, 'between a column and an opening one can walk');
  for (const [u, v] of columns) for (const a of [-1, 1]) for (const c of [-1, 1]) assert.ok(inside([u + (a * COLUMNS.long) / 2, v + (c * COLUMNS.wide) / 2], HALL), `the column at ${u}, ${v}`);
  const doors = doorsOf({ id: 'KG', cars: 4, carLen: 22.6 });
  assert.equal(COLUMNS.platform.length, 7);
  // Those of the hall stand on those of the platforms. Further out, over no platform, they do not (measured in a film).
  for (const u of [...COLUMNS.platform, ...row.filter((p) => Math.abs(p) < PLATFORM.u1)]) assert.ok(Math.abs(u / COLUMNS.every - Math.round(u / COLUMNS.every)) < 0.01);
  for (const u of COLUMNS.platform) assert.ok(row.includes(u), `the column at ${u} goes on in the hall`);
  for (const u of COLUMNS.platform) {
    const near = doors.map((d) => Math.abs(d - u)).sort((a, b) => a - b);
    assert.ok(within(u, PLATFORM.u0, PLATFORM.u1) && Math.abs(near[0] - near[1]) < 0.1, `the column at ${u} stands in the middle between two doors`);
  }
  for (const { u, v0, v1, counter: c } of GATES) {
    assert.ok(inside([u, v0], HALL) && inside([u, v1], HALL));
    assert.ok(!OPENINGS.hall.some((ring) => ring.some(([a]) => Math.abs(a - u) < 4)), 'before the gates there is room to stand');
    if (!c) continue;
    // The back of a desk stands at a wall, and it does not reach into the gates.
    const wall = HALL.some((p, i) => { const q = HALL[(i + 1) % HALL.length]; return Math.abs(p[1] - c.v) < 0.11 && Math.abs(q[1] - c.v) < 0.11 && within(c.u - 1, p[0], q[0]) && within(c.u + 1, p[0], q[0]); });
    assert.ok(wall && inside([c.u, c.v - Math.sign(c.v) * c.r], HALL), `the desk at ${c.u}`);
    for (const v of [v0, v1]) assert.ok(Math.hypot(u - c.u, v - c.v) > c.r + 0.8, `between the desk at ${c.u} and the gates`);
  }
  assert.ok(inside([(SHOP.u0 + SHOP.u1) / 2, SHOP.v], HALL));
  assert.ok(within(LIFT.v1, RED, RED) && inside([(LIFT.u0 + LIFT.u1) / 2, LIFT.v1 + 0.5], HALL), 'the door of the lift opens into the hall');
  assert.deepEqual(EXITS.map((e) => e.name), ['A', 'C', 'C', 'D', 'E', 'F']); // Pintu C has two ways up: its escalators, and stairs of their own
  for (const { name, at: [u, v], dir: [a, c], half } of EXITS) {
    assert.ok(Math.abs(Math.hypot(a, c) - 1) < 0.01);
    // Its mouth lies in the wall of the hall, and one goes out of the hall there. That of Pintu D is in a white box that stands in the hall.
    const there = (s, q) => { const p = [u + a * s - c * q, v + c * s + a * q]; return inside(p, HALL) && !(name === 'D' && inside(p, BOX)); };
    for (const q of [-half + 0.3, 0, half - 0.3]) assert.deepEqual([there(-0.5, q), there(0.5, q)], [true, false], `Pintu ${name}, ${q} beside its middle`);
  }
});

test('every way up from the hall ends right in the glass house of its Pintu, at the height of the street there', () => {
  const { st } = built('KG18A'), exits = exitsOf(st);
  for (const way of CLIMBS) {
    const e = exits.find((q) => q.name === way.name), is = entranceOf(st, way), title = `Pintu ${way.name}, ${way.lanes.join(' and ')}`;
    // shared/stations.js has them once more, because the tools for the map and the planner know no plan of a station.
    assert.ok(Math.hypot(e.x - is.x, e.z - is.z) < 0.02 && Math.abs(e.a - is.a) < 0.0004, `${title}: ${JSON.stringify(is)} in the plan, ${JSON.stringify(e)} in the list`);
    if (way.door === undefined) continue;
    // The floor of the house lies as high as the ground before its door. At D steps lead up to it.
    const [u, v] = way.goal, x = e.x + Math.cos(e.a) * u - Math.sin(e.a) * v, z = e.z + Math.sin(e.a) * u + Math.cos(e.a) * v, up = st.ys[0] + way.street - terrain.at(x, z);
    assert.ok(Math.abs(up - (way.porch?.up ?? 0)) < 0.35, `${title}: the floor is ${up.toFixed(2)} m above the street`);
  }
});

test('one walks past the escalators on both platforms and in the hall', () => {
  assert.ok(PLATFORM.doors - EDGE >= 3.4);
  for (const e of ESCALATORS) assert.ok(e.v + ESCALATOR.wide / 2 <= EDGE && e.v - ESCALATOR.wide / 2 > RED);
  for (const [a, b] of [[0, 1], [3, 4]]) assert.ok(ESCALATORS[a].v - ESCALATORS[b].v >= ESCALATOR.wide, 'the lanes do not overlap');
  for (const u of [PLATFORM.u0, PLATFORM.u1]) assert.ok(Math.abs(u) > Math.max(...ESCALATORS.map((e) => Math.abs(e.foot))) + ESCALATOR.plate);
});

test('beside the gates railings close the hall from one wall to the other', () => {
  const near = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
  const on = ([u, v], [a, b], [c, d]) => { const l = near([a, b], [c, d]), t = Math.max(0, Math.min(1, ((u - a) * (c - a) + (v - b) * (d - b)) / l ** 2)); return near([u, v], [a + (c - a) * t, b + (d - b) * t]) < 0.05; };
  const along = (p, line) => line.slice(1).some((q, i) => on(p, line[i], q));
  // Each end of a railing stands at a post of the gates, at a wall, at a desk, at a column or at another railing.
  const posts = GATES.flatMap(({ u, v0, v1 }) => [[u, v0], [u, v1]]), all = GATES.flatMap(({ fences }) => fences), wall = (p) => along(p, [...HALL, HALL[0]]);
  const desk = (p) => GATES.some(({ counter: c }) => c && Math.abs(near(p, [c.u, c.v]) - c.r) < 0.1);
  const opening = (p) => OPENINGS.hall.some((ring) => along(p, [...ring, ring[0]])); // they have railings all around
  const column = ([u, v]) => COLUMNS.hall.some((p) => { const [a, b] = Array.isArray(p) ? p : [p, COLUMNS.v]; return within(Math.abs(u - a), 0, COLUMNS.long / 2 + 0.05) && within(Math.abs(v - b), 0, COLUMNS.wide / 2 + 0.05); });
  for (const { name, fences } of GATES) for (const line of fences) for (const p of [line[0], line.at(-1)]) {
    assert.ok(posts.some((q) => near(p, q) < 0.35) || wall(p) || desk(p) || column(p) || opening(p) || all.some((other) => other !== line && along(p, other)), `${name}: a railing ends at ${p}, beside nothing`);
  }
});

test('the stair behind the gates is as steep as the law allows, turns twice and has room over it', () => {
  const { flights, landings, step, roof } = SIDE_STAIR, hole = SIDE_OPENING.hall;
  assert.deepEqual([flights[0].low, flights.at(-1).high], [FLOORS.upper, FLOORS.hall]);
  for (const [i, { along, foot, top, at, wide, low, high, steps }] of flights.entries()) {
    if (i) assert.equal(low, flights[i - 1].high, 'it goes on where the one below it ends');
    assert.ok(steps <= 16, 'no more than 16 steps in one go');
    assert.ok(within((high - low) / steps, 0.164, 0.167), `a step is ${((high - low) / steps).toFixed(4)} m high`);
    assert.ok(Math.abs(Math.abs(top - foot) - (steps - 1) * step) < 0.01, 'as long as its steps');
    // Its ends lie on a landing, on the platform or in the hall.
    const p = (s) => (along === 'u' ? [s, at] : [at, s]), k = Math.sign(top - foot);
    const lands = (s, y) => (y === FLOORS.upper ? s < PLATFORM.u1 : y === FLOORS.hall ? inside(p(s), HALL) && !inside(p(s), hole) : landings.some((l) => inBox(p(s), l)));
    assert.ok(lands(top + k * 0.4, high) && lands(foot - k * (i === 1 ? 1.4 : 0.4), low), `the ends of flight ${i}`);
    for (let n = 0; n <= 20; n++) for (const side of [-1, 1]) {
      const s = foot + ((top - foot) * n) / 20, y = low + ((high - low) * n) / 20, q = at + side * (wide / 2 - 0.05), place = along === 'u' ? [s, q] : [q, s];
      // From below the ceiling of the platform one comes through its opening, from below the floor of the hall through that one.
      const [[e0, r0], , [e1, r1]] = SIDE_OPENING.ceiling, first = inBox(place, [e0, e1, r0, r1]) ? roof : FLOORS.upper + CEILINGS.upper;
      if (y > FLOORS.hall - 0.05) continue;
      const over = i === 0 ? first : inside(place, hole) ? Infinity : roof;
      assert.ok(over - y >= HEAD, `flight ${i}: ${(over - y).toFixed(2)} m of room at ${place.map((v) => v.toFixed(1))}`);
    }
  }
  assert.ok(roof - flights[0].high >= HEAD, 'over the lower landing');
  const middle = hole.reduce((sum, [u]) => sum + u / hole.length, 0);
  for (const [u, v] of hole) assert.ok(inside([u - Math.sign(u - middle) * 0.05, v + 0.05], HALL), 'its opening lies in the hall');
  assert.ok(flights.at(-1).at > GATES[0].u + 3, 'one has paid before one gets to it');
});
