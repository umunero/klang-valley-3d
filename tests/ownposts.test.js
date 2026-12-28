// `shell.posts`: what stands on a platform keeps clear of the posts that a file adds, also under a vault.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { built, painted } from './built.js';

const SEAT = 0x654321;

test('seats keep clear of the posts of a file, also under a vault', () => {
  for (const code of ['MR1', 'KJ4']) {
    const seats = (posts) => painted(built(code, () => {}, { codes: [], seat: SEAT, shell: posts && { posts, *roof(t) { yield* t.usual(); } } }), SEAT, 'inner').filter(([, y]) => y > 0.9 && y < 2.5).map(([u]) => u);
    const before = seats(), at = before[0];
    assert.ok(before.length, `${code}: there are seats`);
    assert.ok(!seats([at]).some((u) => Math.abs(u - at) < 0.4), `${code}: a seat stands where the post is`);
    assert.ok(!seats(() => [at]).some((u) => Math.abs(u - at) < 0.4), `${code}: also with a function`);
  }
});
