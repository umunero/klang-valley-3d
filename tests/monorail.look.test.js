// The look of the KL Monorail in src/stations/lines/monorail.js, for the stations that have no file of their own (MR1 to MR3, MR7 to MR11), and the two
// files for single stations beside it (teal roofs over the ways at MR8 to MR10, Tun Sambanthan MR2): they build in every way, and the street is not
// heavier than it was: weaker devices get less than the usual station, stronger ones only a little more.

import assert from 'node:assert/strict';
import test from 'node:test';
import { knowLine, ownOf } from '../src/stations/index.js';
import whole from '../src/stations/lines/monorail.js';
import amber from '../src/stations/lines/monorail-amber.js';
import teal from '../src/stations/lines/monorail-teal.js';
import tun from '../src/stations/lines/monorail-tunsambanthan.js';
import { built } from './built.js';

const CODES = ['MR1', 'MR2', 'MR3', 'MR7', 'MR8', 'MR9', 'MR10', 'MR11'];
const SINGLE = { MR2: tun, MR3: amber, MR7: amber, MR8: teal, MR9: teal, MR10: teal, MR11: amber }; // what a station gets instead of the look of the line
const lookOf = (code) => SINGLE[code] ?? whole;
const triangles = (g) => g.objects.reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0);

for (const code of CODES) {
  test(`the monorail look at ${code}: hall, platforms, roof, deck and ways`, () => {
    const look = lookOf(code), usual = built(code), strong = built(code, undefined, look), weak = built(code, undefined, look, { plain: true }), poor = built(code, undefined, undefined, { plain: true });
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
    const s = built(code, undefined, lookOf(code));
    assert.ok(s.exits.length >= 1 && s.exits.every((e) => !e.shape.gallery), `${code}: no gallery`);
    for (const e of s.exits) {
      const [sx, sz] = e.shape.step;
      assert.ok(Math.abs(Math.hypot(sx, sz) - 1) < 1e-6, `${code} ${e.name}: the stairs have a direction`);
      assert.ok(Math.abs(sx) > 0.9 || Math.abs(sz) > 0.9, `${code} ${e.name}: the stairs run along u or along v`);
    }
  }
});

test('the files for single stations go before the look of the line, and only for their stations', () => {
  for (const file of [whole, teal, tun, amber]) knowLine(file);
  const own = (code) => ownOf({ codes: { MR: code } })?.file;
  for (const code of ['MR8', 'MR9', 'MR10']) assert.equal(own(code), teal, `${code}: teal ways`);
  assert.equal(own('MR2'), tun);
  for (const code of ['MR3', 'MR7', 'MR11']) assert.equal(own(code), amber, `${code}: amber squares`);
  assert.equal(own('MR1'), whole, 'MR1: the look of the line');
  for (const code of ['MR4', 'MR5', 'MR6']) assert.ok(![teal, tun, amber].includes(own(code)), `${code}: not given a look for single stations`);
});

test('the ways of MR8 to MR10 are not tin: a clear teal roof, and the stairwells of MR2 are not cream', () => {
  assert.notEqual(teal.shell.ways, whole.shell.ways);
  assert.equal(whole.inside.stairs, 0xd9cfb4);
  assert.notEqual(tun.inside.stairs, whole.inside.stairs);
  assert.deepEqual(teal.codes, ['MR8', 'MR9', 'MR10']);
  assert.deepEqual(tun.codes, ['MR2']);
  assert.deepEqual(amber.codes, ['MR3', 'MR7', 'MR11']);
});
