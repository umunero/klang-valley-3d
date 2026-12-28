// Two faces in one place that look different: the graphics chip cannot say which of them is in front, so the wall flickers while one walks past it. In a
// picture that stands still one sees nothing of it. The remedy is to put one of them 1 cm before the other. (Issue 32)
// Run: node --test tests/flicker.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { cross, dot, flicker, minus, trianglesOf } from '../scripts/stations/faces.js';
import { know, knowLine } from '../src/stations/index.js';

// The files of all stations and lines, before the stations are built.
const files = (folder, not) => Promise.all(fs.readdirSync(new URL(folder, import.meta.url)).filter((f) => f.endsWith('.js') && !not.includes(f)).map(async (f) => (await import(folder + f)).default));
(await files('../src/stations/', ['index.js', 'parts.js', 'boards.js', 'hall.js'])).forEach((file) => know(file));
(await files('../src/stations/lines/', ['parts.js'])).forEach((file) => knowLine(file));
const { stations } = await import('./place.js');

test('the check finds two faces in one place, but not what stands 1 cm before the other', () => {
  const wall = (z, paint, turned = false) => [[[0, 0, z], [2, 0, z], [2, 2, z]], [[0, 0, z], [2, 2, z], [0, 2, z]]].map((pts) => {
    if (turned) pts.reverse();
    const e = minus(pts[1], pts[0]), g = minus(pts[2], pts[0]), n = cross(e, g).map((v) => v / Math.hypot(...cross(e, g)));
    return { pts, e, g, n, far: dot(n, pts[0]), both: false, paint, kind: 0, light: [0, 0, 0], low: [0, 0, z], top: [2, 2, z] };
  });
  const red = [200, 0, 0, 0], blue = [0, 0, 200, 0];
  assert.equal(flicker([...wall(0, red), ...wall(0, blue)]).length, 1);
  assert.deepEqual(flicker([...wall(0, red), ...wall(0, red)]), [], 'the same colour');
  assert.deepEqual(flicker([...wall(0, red), ...wall(0.01, blue)]), [], '1 cm');
  assert.deepEqual(flicker([...wall(0, red), ...wall(0, blue, true)]), [], 'back to back: from each side one sees only one of them');
});

test('the closed top of a column in the plane of the ceiling counts for nobody, in whatever order the faces come', () => {
  const face = (paint, n, ...p) => [[p[0], p[1], p[2]], [p[0], p[2], p[3]]].map((pts) => {
    if (dot(cross(minus(pts[1], pts[0]), minus(pts[2], pts[0])), n) < 0) pts.reverse();
    const of = (k) => pts.map((q) => q[k]);
    return { pts, e: minus(pts[1], pts[0]), g: minus(pts[2], pts[0]), n, far: dot(n, pts[0]), both: true, paint, kind: 0, light: [0, 0, 0], low: [0, 1, 2].map((k) => Math.min(...of(k))), top: [0, 1, 2].map((k) => Math.max(...of(k))) };
  });
  const flat = (paint, n, r, y) => face(paint, n, [-r, y, -r], [r, y, -r], [r, y, r], [-r, y, r]), grey = [90, 90, 90, 0], white = [230, 230, 230, 0];
  const hall = [...flat(grey, [0, 1, 0], 5, 0), ...flat(grey, [0, -1, 0], 5, 4)], sides = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const column = [...flat(white, [0, 1, 0], 0.6, 4), ...sides.flatMap(([x, z]) => face(white, [x, 0, z], ...[[-1, 0], [1, 0], [1, 4], [-1, 4]].map(([a, y]) => [(x || a) * 0.6, y, (z || a) * 0.6])))];
  assert.deepEqual(flicker([...hall, ...column], true), []);
  assert.deepEqual(flicker([...column, ...hall], true), []);
  assert.equal(flicker([...column.slice(0, 2), ...hall], true).length, 1, 'without its sides one sees it');
});

test('no wall flickers at any station', () => {
  const bad = [];
  for (const s of stations.list) {
    stations.need(s);
    bad.push(...flicker(trianglesOf(s), s.st.kind === 'under').map(({ what, size, at }) => `${Object.values(s.st.codes)[0]} ${s.name}: ${what}, ${size.toFixed(1)} m², at [${at.map((v) => v.toFixed(2)).join(', ')}] (along, up, across)`));
  }
  assert.deepEqual(bad, []);
});
