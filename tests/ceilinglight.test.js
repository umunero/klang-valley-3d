// A light on the ceiling of a hall: `inside.ceilingLight`, and `light` of lamps(). Without it a dark ceiling is nearly black.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lamps } from '../src/stations/lines/parts.js';
import { built } from './built.js';

const DARK = 0x243036;
// The highest light of the corners in the colour of the ceiling.
const lit = (inside) => {
  const s = built('MR1', () => {}, { codes: [], inside });
  let most = -1;
  for (const { geometry: { attributes: { aPaint: c, aInfo } } } of s.inner.objects) {
    for (let i = 0; c && aInfo && i < c.count; i++) {
      if (c.array[i * 4] === DARK >> 16 && c.array[i * 4 + 1] === ((DARK >> 8) & 255) && c.array[i * 4 + 2] === (DARK & 255)) most = Math.max(most, aInfo.array[i * 4 + 2]);
    }
  }
  return most;
};

test('a dark ceiling can have a light of its own', () => {
  assert.equal(lit({ ceiling: DARK }), 0);
  assert.ok(lit({ ceiling: DARK, ceilingLight: 0.4 }) > 0);
  assert.equal(lit({ ceiling: lamps({ color: DARK }) }), 0);
  assert.ok(lit({ ceiling: lamps({ color: DARK, light: 0.4 }) }) > 0);
});
