// The Perodua Kancil of 1994 to 1997: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height and wheelbase are those of Perodua. All other places were measured on photos of real cars, see docs/handover/kancil.md.
// Run: node --test tests/kancil.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BRAKE, DISTANCES, asBig, evenLines, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, look, noDents, noGaps,
  noHeavierThanOthers, plainOnWeakDevices, platesFree, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

test('it is as long, wide and high as the real one', () => asBig('kancil', { length: 3.365, width: 1.405, height: 1.415 }));

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('kancil', { front: 1.07, rear: -1.21, radius: 0.261, out: [0.6, 0.6] })); // 155/70 R12

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // The windows of the doors. The frames have the colour of the car, not black as on newer cars, and the last window leans.
  ['side', 0.1, 1.1, 'window', 2], ['side', 0.4, 0.94, 'window', 1], ['side', -0.15, 0.95, 'window', 1], ['side', -0.6, 1.1, 'window', 2], ['side', -0.4, 0.95, 'window', 1], ['side', -1.05, 0.95, 'window', 0],
  ['side', -0.28, 1.1, 'body', 1], ['side', -0.6, 1.325, 'body', 1], ['side', -1.1, 1.25, 'body', 1], ['side', -1.25, 1, 'body', 2],
  ['side', -0.87, 1.1, 'black', 0], // the thin upright in the last window
  ['side', 0.58, 0.92, 'black', 1], // the corner that carries the mirror
  // Doors, sills and wings, with a black strip along the doors
  ['side', -0.7, 0.8, 'body', 2], ['side', 0.4, 0.7, 'body', 2], ['side', 0.9, 0.81, 'body', 2], ['side', -0.7, 0.47, 'body', 2], ['side', -0.2, 0.275, 'body', 1],
  ['side', -0.7, 0.578, 'black', 1], ['side', 0.3, 0.578, 'black', 1], ['side', -1.0, 0.815, 'black', 0], ['side', -0.11, 0.8, 'black', 0], ['side', 0.9, 0.728, 'amber', 0],
  ['side', 1.55, 0.45, 'body', 2], ['side', -1.6, 0.45, 'body', 2], ['side', 1.07, 0.05, 'tyre', 2], ['side', -1.21, 0.05, 'tyre', 2], ['side', 1.07, 0.57, 'black', 1],
  // The tail lamps go round the corner: amber above, red below
  ['side', -1.47, 0.77, 'amber', 1], ['side', -1.48, 0.65, 'red lamp', 1],
  // The front: a narrow slot with a round badge between the lamps. The amber lamps sit in the bumper, and so does the plate.
  ['front', 0.48, 0.62, 'head lamp', 2], ['front', 0.2, 0.617, 'black', 1], ['front', 0, 0.615, 'metal', 0], ['front', 0.15, 0.568, 'body', 1],
  ['front', 0.515, 0.455, 'amber', 1], ['front', 0.403, 0.455, 'body', 0], ['front', 0.3, 0.45, 'black', 1], ['front', 0, 0.384, 'plate', 1], ['front', 0.5, 0.35, 'body', 2], ['front', 0, 0.285, 'body', 1],
  ['front', 0, 0.8, 'body', 2], ['front', 0, 1.1, 'window', 2], ['front', 0.45, 1, 'window', 1], ['front', 0.585, 1.1, 'body', 1], ['front', 0, 1.385, 'body', 2], ['front', 0.82, 0.955, 'black', 1],
  // The back: a window nearly as wide as the car, slim upright lamps with a clear one in the middle, the plate in the bumper
  ['back', 0, 1.1, 'window', 2], ['back', 0.45, 1, 'window', 1], ['back', 0.36, 1.24, 'window', 0], ['back', 0.545, 1.1, 'body', 1], ['back', 0.3, 0.75, 'body', 2],
  ['back', 0.61, 0.78, 'amber', 1], ['back', 0.53, 0.77, 'amber', 1], ['back', 0.555, 0.7, 'metal', 0], ['back', 0.57, 0.64, 'red lamp', 2], ['back', 0.57, 0.58, 'body', 0],
  ['back', 0.5, 0.45, 'body', 2], ['back', 0, 0.393, 'plate', 1], ['back', 0, 0.285, 'body', 1],
  // From above
  ['top', -0.5, 0, 'body', 2], ['top', -0.5, 0.4, 'body', 2], ['top', 1.2, 0.3, 'body', 2], ['top', 0.5, 0, 'window', 2], ['top', 0.84, 0.2, 'black', 0], ['top', -1.42, 0, 'window', 1],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('kancil', lod, PLACES));

test('the wheels have caps with slots at the edge, no open spokes', () => {
  const shape = look('kancil', 0), round = (r) => Array.from({ length: 48 }, (_, i) => sees(shape, 'right', 1.07 + Math.cos((i / 48) * Math.PI * 2) * r, 0.261 + Math.sin((i / 48) * Math.PI * 2) * r));
  assert.ok(round(0.075).every((w) => w === 'metal'), `inside: ${round(0.075)}`);
  const slots = round(0.125), dark = slots.filter((w) => w === 'black').length;
  assert.ok(dark >= 10 && dark <= 34 && slots.every((w) => w === 'black' || w === 'metal'), `${dark} of 48 at the slots are dark`);
  const holes = slots.filter((w, i) => w === 'black' && slots[(i + 47) % 48] === 'metal').length;
  assert.equal(holes, 8, 'slots');
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('kancil', 1.4));

test('a third brake lamp shines behind the rear window', () => {
  const lamp = look('kancil', 0).points.filter((p) => p.kind === BRAKE);
  assert.ok(lamp.length > 0 && lamp.every(({ at }) => at[0] < -1.4 && at[1] > 0.88 && at[1] < 1 && Math.abs(at[2]) < 0.1), `${lamp.length} points`);
});

test('both number plates are there, and nothing lies over them', () => platesFree('kancil', [0.39, 0.39]));

test('dark lines run around the doors, the bonnet and the tailgate', () => {
  const wrong = [], { on: line, crossed } = lines('kancil');
  const doors = [[0.6622, 0.5], [0.657, 0.8], [-0.276, 0.7], [-0.276, 0.4], [-1.139, 0.75], [-0.9, 0.407], [0.2, 0.305], [-0.6, 0.305]];
  const smooth = [['side', 0.3, 0.7], ['side', -0.7, 0.7], ['side', 0.9, 0.8], ['side', -1.3, 0.75], ['side', 0.2, 0.28], ['top', 1.1, 0], ['back', 0, 0.75]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!line(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (line(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    if (!crossed((d) => ['top', 1.1, s * (0.5 + d)])) wrong.push(`no line beside the bonnet, ${side}`);
    for (const y of [1, 1.2]) if (!crossed((d) => [side, -1.22 - d, y])) wrong.push(`no line beside the tailgate at height ${y}, ${side}`);
  }
  if (!crossed((d) => ['front', 0, 0.6 + d])) wrong.push('no line in front of the bonnet');
  assert.deepEqual(wrong, []);
});

test('only the mirrors stand out at the sides, and they are black', () => {
  for (const lod of [0, 1]) {
    const out = look('kancil', lod).points.filter((p) => Math.abs(p.at[2]) > 0.72);
    assert.ok(out.length > 0, 'mirrors');
    assert.deepEqual([...new Set(out.map((p) => p.what))], ['black']);
    for (const { at } of out) assert.ok(at[0] > 0.4 && at[0] < 0.7 && at[1] > 0.88 && at[1] < 1.03 && Math.abs(at[2]) < 0.89, `${at}`);
  }
});

test('there are no dents in the sides', () => noDents('kancil', [-1.3, 1], [0.64, 0.86]));

test('two wipers lie on the windscreen', () => wipersOnTheGlass('kancil'));

test('the flap for the petrol lies on the paint', () => flapOnThePaint('kancil', [[-1.33, 0.8], [-1.31, 0.82], [-1.35, 0.82], [-1.31, 0.78], [-1.35, 0.78]]));

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('kancil', [-0.85, 0.7]));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('kancil'));

test('the light runs on from the bonnet and the boot over the sides, without a crease', () => lightRunsOn('kancil'));

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('kancil'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('kancil'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('kancil'));

test('the glass of every window touches its rubber all around', () => glassInItsRubber('kancil'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('kancil'));

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('kancil', 15));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('kancil'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('kancil'));
