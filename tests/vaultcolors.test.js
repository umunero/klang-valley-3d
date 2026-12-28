// `shell.vault`: the usual vault over the platforms in other colours.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { built, painted } from './built.js';

const COLOURS = { outside: 0x112233, inside: 0x223344, steel: 0x334455, slats: 0x445566 };

test('a vault can have colours of its own', () => {
  const plain = built('MR1', () => {}, { codes: [] }), own = built('MR1', () => {}, { codes: [], shell: { vault: COLOURS } });
  for (const hex of Object.values(COLOURS)) {
    assert.equal(painted(plain, hex, 'outer').length, 0);
    assert.ok(painted(own, hex, 'outer').length > 0, hex.toString(16));
  }
});
