// The colours of the platform doors: black at the low screens of the Kajang Line, orange and yellow on the Putrajaya Line.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flicker, trianglesOf } from '../scripts/stations/faces.js';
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

test('the bar on top of a screen and its posts, in two colours, do not end in one plane', async () => {
  const { default: putrajaya } = await import('../src/stations/lines/putrajaya.js'), { frame, rail } = putrajaya.platform.doors;
  knowLine(putrajaya);
  const pair = [frame, rail].map((c) => `#${c.toString(16).padStart(6, '0')}`).sort().join(' and ');
  for (const plain of [false, true]) {
    const found = flicker(trianglesOf(built('PY06', undefined, null, { plain })), false, 0.05).filter(({ what }) => what === pair);
    assert.deepEqual(found.map(({ size, at }) => `${size.toFixed(2)} m² at ${at.map((v) => v.toFixed(1))}`), [], plain ? 'weak devices' : '');
  }
});
