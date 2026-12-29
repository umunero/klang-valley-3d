// All number plates are blank, a wish of the owner of 29 December 2026. What stood on some of them before: docs/handover/wira.md
// Run: node --test tests/carplates.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAR_GLSL, KNOWN, MODEL_IDS, carPaint } from '../src/life/carshapes.js';
import { PLATE, look, sees } from './carlook.js';

test('every vehicle has a plate, near and in the middle distance', () => {
  for (const id of MODEL_IDS) for (const lod of [0, 1]) assert.ok(look(id, lod).points.some((p) => p.kind === PLATE), `${id}, ${lod}`);
});

// Letters are painted by the graphics chip, so here one can only read what it is told to do.
test('no words and no numbers stand on them', () => {
  const paint = carPaint('STATE', 'METALLIC', 'SKIN'), from = paint.indexOf(`k == ${PLATE})`), part = paint.slice(from, paint.indexOf('} else if', from));
  assert.ok(from > 0 && part.includes('diffuseColor'), 'the part of the paint for plates');
  assert.doesNotMatch(part, /letter|text|ink|vM/i); // vM: the place on the plate, which only letters need
  assert.doesNotMatch(CAR_GLSL, /plate/i);
});

// Between a front plate and something black below it there is no paint, or enough of it for a clean line. A strip of a few millimetres is a row of light dots from five metres away, and that looks
// like writing on a blank plate.
test('no thin strip of paint shines below a front plate', () => {
  const thin = [];
  for (const id of Object.keys(KNOWN)) {
    const shape = look(id, 0), low = Math.min(...shape.points.filter((p) => p.kind === PLATE && p.at[0] > 0).map((p) => p.at[1]));
    for (const z of [-0.2, -0.05, 0.1, 0.22]) {
      const below = Array.from({ length: 24 }, (_, i) => sees(shape, 'front', z, low + 0.002 - i * 0.001)), from = below.indexOf('body'), wide = from < 0 ? 0 : below.slice(from).findIndex((what) => what !== 'body');
      assert.equal(below[0], 'plate', id);
      if (wide > 0 && wide < 8) thin.push(`${id}: ${wide} mm at ${z}`);
    }
  }
  assert.deepEqual(thin, []);
});
