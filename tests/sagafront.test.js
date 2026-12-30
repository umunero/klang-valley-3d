// The front and the wheels of the first Proton Saga, compared with three photos of a car of 1990: see docs/handover/saga.md. What was measured in the photos stays where it is.
// Run: node --test tests/sagafront.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BONE, movingShape } from '../src/life/carparts.js';
import { SILVER, STRIP, TYRE } from '../src/life/outsidepaint.js';
import { close, first, lit, parts } from './carlook.js';

const PAINT = 20, FINS = 38, DEEP = 39;
const shape = movingShape({ id: 'saga' }), all = parts(shape).triangles.filter((t) => t.part !== BONE.driver), car = { triangles: all };
const ahead = (y, z) => { const hit = first(car, [4, y, z], [-1, 0, 0]); return hit && { kind: hit.piece.corners[0].kind, x: 4 - hit.away, up: (Math.asin(lit(hit)[1]) * 180) / Math.PI }; };

test('three bars in each opening of the grille, light and leaning back, and the radiator between them', () => {
  for (const s of [-1, 1]) for (const z of [0.07, 0.19, 0.3]) {
    for (const y of [0.5737, 0.5912, 0.6085]) { const bar = ahead(y, s * z); assert.equal(bar.kind, PAINT, `a bar at ${y} ${s * z}`); assert.ok(bar.up > 12 && bar.up < 40, `it looks up by ${bar.up}`); }
    for (const y of [0.5825, 0.6]) assert.equal(ahead(y, s * z).kind, FINS, `between them at ${y} ${s * z}`);
    assert.equal(ahead(0.5558, s * z).kind, PAINT, 'the foot of the frame');
  }
  // The frame stands inside the opening, and between the two it is dark
  for (const s of [-1, 1]) { assert.equal(ahead(0.5825, s * 0.331).kind, DEEP); assert.ok(ahead(0.5825, s * 0.331).x > 1.985); assert.ok(ahead(0.5825, s * 0.337).x < 1.985); }
});

test('below each head lamp three light bars, and between them it is dark', () => {
  for (const s of [-1, 1]) for (const z of [0.42, 0.5, 0.6]) {
    for (const y of [0.55, 0.567, 0.589]) assert.equal(ahead(y, s * z).kind, PAINT, `${y} ${s * z}`);
    for (const y of [0.5585, 0.5775]) assert.equal(ahead(y, s * z).kind, DEEP, `${y} ${s * z}`);
  }
});

test('the strip of the front bumper is 36 mm high in front and 39 at the sides, and the painted edge above it looks up into the light', () => {
  const rows = (from, way) => Array.from({ length: 140 }, (_, i) => 0.47 + i * 0.0005).filter((y) => first(car, from(y), way)?.piece.corners[0].kind === STRIP.kind);
  const front = rows((y) => [4, y, 0.2], [-1, 0, 0]), side = rows((y) => [1.8, y, 3], [0, 0, -1]);
  close(front[0], 0.4905, 0.0015, 'its foot in front'); close(front.at(-1), 0.526, 0.003, 'its top in front');
  close(side[0], 0.4925, 0.002, 'its foot at the side'); close(side.at(-1), 0.531, 0.003, 'its top at the side');
  const edge = [0.5295, 0.5305, 0.5315].map((y) => ahead(y, 0.2));
  for (const { kind, up } of edge) { assert.equal(kind, PAINT); assert.ok(up > 12 && up < 48, `it looks up by ${up}`); }
});

test('each place on a tyre knows how far across it lies, and the cover has a bright ring 17 mm wide', () => {
  const { axles, radius } = shape.joints;
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? -1 : 1, wheel = { triangles: all.filter((t) => t.part === BONE.wheel + i) }, x = axles[i >> 1];
    const across = wheel.triangles.filter((t) => t.corners[0].kind === TYRE.kind).flatMap((t) => t.corners.map((c) => c.uv[0]));
    close(Math.min(...across), -1, 0.02, 'the wall inside'); close(Math.max(...across), 1, 0.02, 'the wall outside');
    const ring = Array.from({ length: 80 }, (_, k) => 0.15 + k * 0.0005).filter((r) => { const hit = first(wheel, [x + r * Math.cos(0.095), radius + r * Math.sin(0.095), s * 3], [0, 0, -s]); return hit?.piece.corners[0].kind === SILVER.kind && Math.abs(lit(hit)[2]) > 0.8 && 3 - hit.away > 0.7 - (i > 1 ? 0.025 : 0) + 0.03; });
    assert.ok(ring.length * 0.0005 > 0.009, `the ring of wheel ${i}: ${ring.length * 0.5} mm`);
  }
});
