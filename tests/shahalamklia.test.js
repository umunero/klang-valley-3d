// The looks of the Shah Alam Line (src/stations/lines/shahalam.js) and of KLIA Transit (klia.js): what they draw at the stations of their
// line, and what they cost with the roof and the shell counted in. lines.test.js tries every file for walking, bumping and its
// weight in the hall; here are the parts that belong to these two lines. Run: node --test tests/shahalamklia.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR } from '../shared/station.js';
import shahalam, { EAVE } from '../src/stations/lines/shahalam.js';
import { built, painted } from './built.js';

const triangles = (s, part) => s[part].objects.reduce((n, o) => n + o.geometry.index.count / 3, 0);
const all = (s) => triangles(s, 'inner') + triangles(s, 'outer');

// One station of each kind of the Shah Alam Line: the end of the line with one platform, two platforms beside the tracks, one between them.
const SA = { SA1: 'single platform', SA15: 'two platforms', SA17: 'island' };

for (const [code, name] of Object.entries(SA)) {
  test(`Shah Alam, ${code} (${name}): hall, platform and roof together stay within 5,000 triangles more than the usual station, 1,500 on weak devices`, () => {
    for (const [plain, room] of [[false, 5000], [true, 1500]]) {
      const usual = built(code, undefined, null, { plain }), mine = built(code, undefined, shahalam, { plain });
      assert.ok(all(mine) < all(usual) + room, `${code}${plain ? ' (weak)' : ''}: ${all(mine)} triangles, the usual station has ${all(usual)}`);
    }
    const weak = built(code, undefined, shahalam, { plain: true }), normal = built(code, undefined, shahalam);
    assert.ok(all(weak) <= all(normal), `${code}: weak devices get more than the others`);
  });
}

test('Shah Alam: the hall has gates with red flaps, a red booth for customer service and blue machines, the platform a dark roof', () => {
  for (const code of Object.keys(SA)) {
    const s = built(code, undefined, shahalam);
    assert.ok(painted(s, 0xd2312b).length >= 4 * 3, `${code}: the flaps of the gates`);
    assert.ok(painted(s, 0xb4232a).length > 0, `${code}: the booth is not there`);
    assert.ok(painted(s, 0x1a8fc9).length > 0, `${code}: the front of the machines`);
    assert.ok(painted(s, 0x3b4046, 'outer').length > 0, `${code}: the roof`);
  }
});

test('Shah Alam: the roof is high over the platform, with trusses under it, and nothing hangs low enough to bump into', () => {
  for (const code of Object.keys(SA)) {
    const s = built(code, undefined, shahalam), sheet = painted(s, 0x3b4046, 'outer');
    // The lowest corner of a sheet is its eave, 3.7 m over the platform (and 0.18 more for the thickness).
    const low = Math.min(...sheet.map(([, y]) => y));
    assert.ok(Math.abs(low - (FLOOR + EAVE + 0.18)) < 0.05, `${code}: the eave is at ${(low - FLOOR).toFixed(2)} m over the platform`);
    // The trusses: dark beams, about every 9 m, all of them over the heads of the people (and of the camera, 3.35 m high at most).
    const steel = painted(s, 0x2a2f34, 'outer'), places = [...new Set(steel.map(([u]) => Math.round(u * 2) / 2))].sort((p, q) => p - q);
    const frames = places.filter((u, i) => i === 0 || u - places[i - 1] > 2);
    assert.ok(frames.length >= 8, `${code}: ${frames.length} trusses along the roof`);
    const hang = Math.min(...steel.map(([, y]) => y));
    assert.ok(hang > FLOOR + 3.3, `${code}: a truss comes down to ${(hang - FLOOR).toFixed(2)} m over the platform`);
  }
});

test('Shah Alam: along the outside of the tracks stand screens of louvres up to the roof, drawn by the roof or by the wall of the platform', () => {
  const white = (s, part, v, wide = 0.3) => painted(s, 0xeceeee, part).filter(([, y, z]) => Math.abs(z - v) < wide && y > FLOOR - 0.2 && y < FLOOR + EAVE + 0.1);
  const island = built('SA17', undefined, shahalam), { v0, v1 } = island.L;
  for (const v of [v0, v1]) assert.ok(white(island, 'outer', v).length >= 8, `island: no screen at ${v.toFixed(1)}`);
  // Beside the street the platform has its own wall, so the roof leaves it alone.
  const side = built('SA15', undefined, shahalam), [a, b] = [side.L.v0, side.L.v1];
  for (const v of [a, b]) {
    assert.ok(white(side, 'inner', v, 0.5).length >= 8, `two platforms: no wall at ${v.toFixed(1)}`);
    assert.equal(white(side, 'outer', v, 0.3).length, 0, `two platforms: the roof draws a second screen at ${v.toFixed(1)}`);
  }
});

test('Shah Alam: the hall has a cream floor with a guide strip, and a ceiling that stays open for the stairs', () => {
  const s = built('SA17', undefined, shahalam);
  const strip = painted(s, 0x6a7076).filter(([, y]) => y < s.L.hall.y + 0.05);
  assert.ok(strip.length >= 8, 'the guide strip');
  assert.ok(painted(s, 0xecdcb0).length > 0, 'the floor is cream');
  // Over the stairs there is no ceiling: no lamp and no panel at the height of the ceiling inside their openings.
  const top = s.L.hall.y + 3.35, panels = painted(s, 0xf2f6fb).filter(([, y]) => Math.abs(y - top) < 0.02);
  assert.ok(panels.length > 0, 'a ceiling');
  for (const q of s.L.stairs) {
    const [x0, x1] = [Math.min(q.u0, q.u1) + 0.05, Math.max(q.u0, q.u1) - 0.05];
    const inside = panels.filter(([u, , v]) => u > x0 && u < x1 && Math.abs(v - q.v) < 1.2);
    assert.equal(inside.length, 0, `the ceiling closes the stairs at ${q.u0}`);
  }
});
