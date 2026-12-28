// `signs.exit` and `signs.below`: other colours for exit boards, and for boards below the ground.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { built } from './built.js';

// The colours of the picture of the boards of a station: at the back of the name, and in an exit board.
const colours = (s) => {
  const g = s.inner.map.image.getContext('2d'), at = (x, y) => '#' + [...g.getImageData(x, y, 1, 1).data.slice(0, 3)].map((v) => v.toString(16).padStart(2, '0')).join('');
  return [at(500, 10), at(5, 517)];
};

test('a file can colour the exit boards, and the boards below the ground', () => {
  const signs = { back: '#102030', exit: { back: '#1f7a3d', ink: '#ffffff' }, below: { back: '#b3261e' } };
  const under = built('PY20', () => {}, { codes: [], signs });
  assert.deepEqual(colours(under), ['#b3261e', '#1f7a3d']);
  const above = built('KJ4', () => {}, { codes: [], signs });
  assert.deepEqual(colours(above), ['#102030', '#1f7a3d']);
  assert.equal(colours(built('KJ4', () => {}, { codes: [], signs: { back: '#102030' } }))[1], '#f2c417');
});
