// `t.station` in the tools of `shell`: a file for several stations knows which one it draws, and can hang up its name.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { built } from './built.js';

test('the shell of a station knows its code and can carry its name', () => {
  const seen = [];
  const file = (named) => ({
    codes: [], shell: {
      *roof(t) {
        seen.push([t.station.code, t.station.name]);
        if (named) t.station.signs.add([[-2, 6, 0], [2, 6, 0], [2, 7, 0], [-2, 7, 0]], t.station.part('name'));
        yield* t.usual();
      },
    },
  });
  const plain = built('KJ4', () => {}, file(false)), signed = built('KJ4', () => {}, file(true));
  assert.deepEqual(seen[0], ['KJ4', plain.st.name]);
  assert.equal(signed.outer.objects.length, plain.outer.objects.length + 1);
  assert.ok(signed.outer.material, 'the picture of the boards');
  assert.ok(!plain.outer.map, 'no picture is painted for nothing');
});
