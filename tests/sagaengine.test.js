// The engine room of the Saga, compared with the photo of a restored car. It was worked out where the camera of that photo stood, then the car was drawn through that camera.
// That is right to about a centimetre. Whether it looks like the photo no program can tell: this only says that what was compared stays where it is.
// Run: node --test tests/sagaengine.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LACQUER, RAW, ROAD } from '../src/life/cabinpaint.js';
import { BONE, LOOSE, movingShape } from '../src/life/carparts.js';
import { close, dot, first, parts } from './carlook.js';

const CAST = 41, VINYL = 42; // surfaces by their numbers in carshapes.js: metal, and black plastic or rubber
const open = parts(movingShape({ id: 'saga' })).triangles.filter((t) => t.part !== BONE.driver && t.part !== BONE.bonnet), of = (part) => open.filter((t) => t.part === LOOSE[part]);
const above = (triangles) => (x, z) => { const hit = first({ triangles }, [x, 1, z], [0, -1, 0]); return hit && { y: 1 - hit.away, kind: hit.piece.corners[0].kind }; };

// The camera of the photo: where it stood, its way to the front, to the right and up. The picture is 1800 wide and 1200 high, the camera sees 1323 as far as it looks deep
const EYE = [1.71522, 1.23789, 0.00477], FRONT = [-0.29357, -0.95594, 0.00238], RIGHT = [0.00178, -0.00304, -0.99999], UP = [-0.95594, 0.29356, -0.0026], WIDE = 680.4;
function seen(x, y) {
  const way = FRONT.map((v, i) => v + (RIGHT[i] * (x - 900) + UP[i] * (600 - y)) / WIDE), long = Math.hypot(...way), to = way.map((v) => v / long);
  return first({ triangles: open.filter((t) => dot(t.n, to) < 0) }, EYE, to)?.piece;
}

test('through the camera of the photo one sees each thing where the photo shows it', () => {
  const PHOTO = [
    ['lid', 955, 253], ['duct', 1110, 562], ['duct', 1405, 860], ['cover', 843, 688], ['cover', 917, 597], ['cover', 1230, 640], ['battery', 351, 492], ['battery', 450, 597], ['brake', 531, 330], ['brake', 541, 260], ['hoses', 618, 731],
    ['radiator', 534, 920], ['radiator', 742, 920], ['radiator', 850, 925], ['gearbox', 569, 674], ['ignition', 660, 640], ['exhaust', 969, 794], ['mount', 1384, 702], ['steering', 1560, 794],
  ];
  for (const [part, x, y] of PHOTO) assert.equal(seen(x, y)?.part, LOOSE[part], `${part} at ${x} ${y}`);
  // What belongs to the car itself: the rubber on both springs, the flat box and the plates on the wall, the thick hose on the left, the bar in front
  for (const [what, x, y, kind] of [['the spring on the right', 298, 267, LACQUER], ['the spring on the left', 1524, 267, LACQUER], ['the flat box', 1271, 155, VINYL], ['a plate', 965, 85, CAST], ['a plate', 1122, 90, CAST], ['the thick hose', 1461, 492, VINYL], ['the bar', 843, 1011, LACQUER], ['the bar', 1200, 1015, LACQUER], ['the cooler of the air condition', 1090, 1056, CAST]]) {
    const piece = seen(x, y);
    assert.deepEqual([piece?.part, piece?.corners[0].kind], [BONE.body, kind], what);
  }
});

test('the lid of the air filter, the battery and the cover of the valves have the size of the photo', () => {
  const lid = above(of('lid')), reach = (side) => { let r = 0.05; while (lid(1.337, -0.03 + side * r)?.y > 0.77) r += 0.0005; return r; };
  close(reach(1) + reach(-1), 0.232, 0.006, 'the lid');
  // Twelve ribs run from its middle to its edge
  const round = Array.from({ length: 360 }, (_, i) => lid(1.337 + Math.cos((i * Math.PI) / 180) * 0.085, -0.03 + Math.sin((i * Math.PI) / 180) * 0.085).y), low = Math.min(...round);
  assert.equal(round.filter((y, i) => y > low + 0.002 && round.at(i - 1) <= low + 0.002).length, 12);
  // Five ribs lie across the cover on each side of its cap, 14 mm apart
  const cover = above(of('cover')), rows = (z) => { const line = Array.from({ length: 200 }, (_, i) => cover(1.52 + i * 0.0005, z)?.y ?? 0), top = Math.max(...line); return line.filter((y, i) => y > top - 0.0035 && line[i - 1] <= top - 0.0035).length; };
  for (const z of [0.15, -0.03, -0.12]) assert.equal(rows(z), 5, `at ${z}`);
});

test('what lies in the shade under the bonnet knows how dark it is there', () => {
  // The first number that a corner carries is its shade, from 0 to 1. A piece that got its place there instead was black
  const wrong = open.filter((t) => [CAST, VINYL, LACQUER, RAW].includes(t.corners[0].kind) && t.corners.every(({ at }) => at[0] > 0.9 && at[0] < 1.93 && Math.abs(at[2]) < 0.72) && t.corners.some(({ uv }) => uv[0] < -0.001 || uv[0] > 1.001));
  assert.equal(wrong.length, 0, `${wrong.length} pieces, the first at ${wrong[0]?.corners[0].at}`);
});

test('in front of the engine and behind the grille one looks down on the road, not into a black hole', () => {
  for (const [x, y] of [[960, 880], [1050, 900], [648, 1056]]) assert.equal(seen(x, y)?.corners[0].kind, ROAD, `at ${x} ${y}`);
});
