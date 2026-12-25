// Shared pieces that the files of stations are put together from: what people walk over, and what they bump into.
// Run: node --test tests/parts.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from '../src/stations/hall.js';
import { travelator } from '../src/stations/parts.js';
import { Build } from '../src/world/build.js';

// Draws a piece without moving it, and gives its corners, its walls and how many triangles it has.
function drawn(draw, plain = false) {
  const b = new Build(), g = new Build(), walls = [], move = (x, y, z) => [x, y, z];
  b.move = g.move = move;
  for (const _ of draw({ b, g, plain, move, wall: (...w) => walls.push(w) }));
  const at = (m) => Array.from({ length: m.pos.length / 3 }, (_, i) => [...m.pos.slice(i * 3, i * 3 + 3)]);
  return { points: [...at(b), ...at(g)], walls, triangles: (b.idx.length + g.idx.length) / 3 };
}

test('a travelator: one walks over its belt, bumps into its handrails, and weak devices draw less of it', () => {
  const place = { u0: 2, u1: 42, v0: 1.2, v1: 2.4 }, F = 10, make = (plain) => drawn((t) => travelator(t, F, place, 0.8), plain), full = make(false), less = make(true);
  for (const { points, walls } of [full, less]) {
    // Two walls along it, from one end to the other, as high as a hand, and none across it. The arrow looks for its way below them
    for (const v of [place.v0, place.v1]) assert.ok(walls.some(([a, p, c, q, lo, hi]) => p === v && q === v && a <= place.u0 && c >= place.u1 && lo > F + 0.5 && lo < F + 0.7 && hi > F + 0.9 && hi < F + 1.3), `the handrail at ${v}`);
    assert.ok(walls.every(([, p, , q]) => p === q && [place.v0, place.v1].includes(p)));
    // Between the handrails there is no step
    for (const [u, y, v] of points) if (v > place.v0 + 0.1 && v < place.v1 - 0.1) assert.ok(y > F && y < F + 0.02, `a step of ${(y - F).toFixed(3)} m at ${u.toFixed(1)}`);
    assert.ok(points.some(([, y, v]) => y < F + 0.02 && v > place.v0 + 0.04 && v < place.v1 - 0.04), 'its belt');
    assert.ok(Math.max(...points.map((p) => p[1])) < F + 1.05 && Math.min(...points.map((p) => p[1])) >= F);
  }
  assert.ok(less.triangles <= full.triangles / 3, `${less.triangles} of ${full.triangles} triangles`);
});

test('the ticket gates of a hall have the colour that its station gives them, and that of steel without one', () => {
  const colours = (more) => {
    const b = new Build(), nothing = () => {};
    b.move = (x, y, z) => [x, y, z];
    const plan = { y: 7, high: 3, rooms: [[-9, 9, -4, 4]], wells: [], exits: [], boards: [], marks: [], gates: [{ u: 0, v0: -4, v1: 4 }], look: { floor: 0x999999, wall: 0xeeeeee, ceiling: 0x333333 }, ...more };
    for (const _ of build({ b, wall: nothing, floor: nothing }, plan));
    return new Set(Array.from({ length: b.paint.length / 4 }, (_, i) => b.paint.slice(i * 4, i * 4 + 3).reduce((hex, c) => hex * 256 + c, 0)));
  };
  assert.ok(colours({}).has(0xb9c1c6) && !colours({}).has(0x1c9aa0));
  assert.ok(colours({ gateColor: 0x1c9aa0 }).has(0x1c9aa0) && !colours({ gateColor: 0x1c9aa0 }).has(0xb9c1c6));
});
