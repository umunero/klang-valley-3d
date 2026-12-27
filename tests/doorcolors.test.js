// The colours of the platform doors: black at the low screens of the Kajang Line, orange and yellow on the Putrajaya Line.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { knowLine } from '../src/stations/index.js';
import { built, painted } from './built.js';

test('platform doors in the colours of their line', async () => {
  const [kajang, putrajaya] = await Promise.all(['kajang', 'putrajaya'].map(async (id) => (await import(`../src/stations/lines/${id}.js`)).default));
  knowLine(kajang);
  knowLine(putrajaya);
  for (const [code, look] of [['KG08', kajang], ['PY06', putrajaya]]) {
    const s = built(code), { frame } = look.platform.doors;
    assert.ok(painted(s, frame).length > 0, `${code}: no screen in its colour`);
    const leaf = s.own.painted.solid.getAttribute('aPaint');
    assert.deepEqual([...leaf.array.slice(0, 3)], [(frame >> 16) & 255, (frame >> 8) & 255, frame & 255], `${code}: sliding doors`);
  }
});
