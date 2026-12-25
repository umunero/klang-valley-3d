// The look of the KL Monorail in src/stations/lines/monorail.js, for the stations that have no file of their own (MR1 to MR3, MR7 to MR11): it builds
// in every way, and the street is not heavier than it was: weaker devices get less than the usual station, stronger ones only a little more.

import assert from 'node:assert/strict';
import test from 'node:test';
import look from '../src/stations/lines/monorail.js';
import { built } from './built.js';

const CODES = ['MR1', 'MR2', 'MR3', 'MR7', 'MR8', 'MR9', 'MR10', 'MR11'];
const triangles = (g) => g.objects.reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0);

for (const code of CODES) {
  test(`the monorail look at ${code}: hall, platforms, roof, deck and ways`, () => {
    const usual = built(code), strong = built(code, undefined, look), weak = built(code, undefined, look, { plain: true }), poor = built(code, undefined, undefined, { plain: true });
    for (const s of [strong, weak]) assert.ok(s.outer.objects.length && s.inner.objects.length, `${code}: something is built`);
    // The platforms and the hall: at most 1,500 more on weak devices and 5,000 on strong ones, as for every look of a line.
    assert.ok(triangles(strong.inner) < triangles(usual.inner) + 5000, `${code}: inside ${triangles(strong.inner)}, usually ${triangles(usual.inner)}`);
    assert.ok(triangles(weak.inner) < triangles(poor.inner) + 1500, `${code}: inside on weak devices ${triangles(weak.inner)}, usually ${triangles(poor.inner)}`);
    // The street: weak devices get less than the usual station, strong ones at most 2,000 more.
    assert.ok(triangles(weak.outer) <= triangles(poor.outer), `${code}: street on weak devices ${triangles(weak.outer)}, usually ${triangles(poor.outer)}`);
    assert.ok(triangles(strong.outer) < triangles(usual.outer) + 2000, `${code}: street ${triangles(strong.outer)}, usually ${triangles(usual.outer)}`);
    assert.ok(triangles(weak.outer) <= triangles(strong.outer));
  });
}

test('the stairs of every exit of the monorail stations run along u or along v, which is what the ways of the look build', () => {
  for (const code of CODES) {
    const s = built(code, undefined, look);
    assert.ok(s.exits.length >= 1 && s.exits.every((e) => !e.shape.gallery), `${code}: no gallery`);
    for (const e of s.exits) {
      const [sx, sz] = e.shape.step;
      assert.ok(Math.abs(Math.hypot(sx, sz) - 1) < 1e-6, `${code} ${e.name}: the stairs have a direction`);
      assert.ok(Math.abs(sx) > 0.9 || Math.abs(sz) > 0.9, `${code} ${e.name}: the stairs run along u or along v`);
    }
  }
});
