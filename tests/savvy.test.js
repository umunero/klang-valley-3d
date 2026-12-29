// The first Proton Savvy of 2005: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height, wheelbase and tyres are those of the data sheets. All other places were measured on a drawing, see docs/handover/savvy.md.
// Run: node --test tests/savvy.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DISTANCES, asBig, evenLines, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, look, noDents,
  noGaps, noHeavierThanOthers, noStreaks, plainOnWeakDevices, platesFree, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

const SIZE = { length: 3.71, width: 1.643, height: 1.48 };
const FRONT = 1.1, REAR = -1.295, RADIUS = 0.277; // the axles, and 165/60 R14

test('it is as long, wide and high as the real one', () => asBig('savvy', SIZE));

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('savvy', { front: FRONT, rear: REAR, radius: RADIUS, out: [0.715, 0.715] }));

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // The windows of the doors, whose lower edge makes a step in the front door, the pillar between them, and the dark corner that carries the mirror
  ['side', 0.1, 1.1, 'window', 1], ['side', 0.4, 1.05, 'window', 1], ['side', -0.05, 0.95, 'window', 1], ['side', -0.25, 1.05, 'window', 1], ['side', -0.2, 0.94, 'body', 1], ['side', -0.6, 1.2, 'window', 2], ['side', -1.05, 1.15, 'window', 1],
  ['side', 0.72, 0.9, 'black', 0], ['side', -0.365, 1.2, 'body', 0], ['side', -0.386, 1.2, 'body', 0], ['side', -0.6, 1.375, 'body', 1], ['side', -1.25, 1.15, 'body', 2],
  // Doors, sills and wings
  ['side', 0.3, 0.7, 'body', 2], ['side', -0.6, 0.7, 'body', 2], ['side', 1.05, 0.75, 'body', 2], ['side', -1.4, 0.95, 'body', 2], ['side', 0.2, 0.25, 'body', 1], ['side', 0.72, 0.72, 'amber', 0],
  // The handles: a flap in a dark bowl
  ['side', -0.198, 0.808, 'black', 0], ['side', -0.198, 0.845, 'body', 0], ['side', -1.12, 0.826, 'black', 0], ['side', -1.12, 0.863, 'body', 0],
  ['side', FRONT, 0.05, 'tyre', 2], ['side', REAR, 0.05, 'tyre', 2], ['side', FRONT, 0.58, 'black', 1], ['side', REAR, 0.567, 'black', 1],
  // What goes round the corners: the lamps and both bumpers
  ['side', 1.66, 0.7, 'head lamp', 1], ['side', 1.5, 0.78, 'head lamp', 1], ['side', -1.605, 0.825, 'red lamp', 1], ['side', -1.7, 0.73, 'red lamp', 1], ['side', 1.6, 0.55, 'body', 2], ['side', -1.7, 0.55, 'body', 2],
  // The front: the grille with the badge, the lamps beside it, the plate, and below it the wide opening between two round fog lamps
  ['front', 0.5, 0.69, 'head lamp', 2], ['front', 0.6, 0.74, 'head lamp', 1], ['front', 0.25, 0.665, 'black', 1], ['front', 0.17, 0.597, 'metal', 0], ['front', 0, 0.675, 'metal', 0], ['front', 0.071, 0.712, 'body', 0], ['front', 0.645, 0.763, 'amber', 1],
  ['front', 0, 0.49, 'plate', 1], ['front', 0.4, 0.5, 'body', 2], ['front', 0.2, 0.35, 'black', 1], ['front', 0.455, 0.345, 'head lamp', 1], ['front', 0.6, 0.35, 'body', 1],
  ['front', 0, 0.85, 'body', 2], ['front', 0, 1.2, 'window', 2], ['front', 0.45, 1.1, 'window', 1], ['front', 0.1, 1.42, 'body', 2], ['front', 0.86, 0.97, 'body', 1],
  // The back: the glass with a frame in the colour of the car, lamps that reach far in, and the plate in a hollow of the bumper
  ['back', 0, 1.2, 'window', 2], ['back', 0.45, 1.2, 'window', 1], ['back', 0.6, 1.1, 'body', 1], ['back', 0, 1.42, 'body', 1], ['back', 0.45, 0.72, 'red lamp', 1], ['back', 0.585, 0.8, 'red lamp', 1],
  ['back', 0.64, 0.78, 'amber', 1], ['back', 0.53, 0.755, 'metal', 0], ['back', 0, 0.92, 'metal', 0], ['back', 0.27, 0.515, 'black', 1], ['back', 0, 0.515, 'plate', 1], ['back', 0.45, 0.55, 'body', 2], ['back', 0, 0.76, 'body', 2], ['back', 0.3, 0.32, 'black', 1],
  // From above
  ['top', 1.35, 0.3, 'body', 2], ['top', -0.6, 0, 'body', 2], ['top', -0.6, 0.4, 'body', 2], ['top', 0.65, 0, 'window', 2], ['top', 1.035, 0.2, 'black', 0], ['top', -1.5, 0, 'window', 2],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('savvy', lod, PLACES));

test('alloy wheels with five openings and four bolts', () => {
  const shape = look('savvy', 0);
  for (const [side, s] of [['right', 1], ['left', -1]]) for (const axle of [FRONT, REAR]) for (const [r, many] of [[0.12, 5], [0.042, 4]]) {
    const ring = Array.from({ length: 360 }, (_, i) => sees(shape, side, axle + s * Math.cos((i / 180) * Math.PI) * r, RADIUS + Math.sin((i / 180) * Math.PI) * r) === 'black');
    assert.equal(ring.filter((dark, i) => dark && !ring.at(i - 1)).length, many, `${side}, ${r} from the hub`);
  }
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('savvy', 1.4));

test('both number plates are there, and nothing lies over them', () => platesFree('savvy', [0.49, 0.515]));

test('dark lines run around the doors, the bonnet and the tailgate, and between the bumpers and the wings', () => {
  const wrong = [], { on, crossed } = lines('savvy'), near = (side, x, y) => Array.from({ length: 25 }, (_, i) => on(side, x + (i - 12) * 0.001, y)).includes(true);
  const doors = [[0.66, 0.75], [0.656, 0.5], [0.65, 0.36], [-0.35, 0.85], [-0.343, 0.55], [-0.343, 0.42], [-0.371, 1.2], [-0.39, 1.37], [-1.268, 0.88], [-1.15, 0.65], [-0.98, 0.52], [-1.15, 1.185], [-1.2, 1.085]];
  const smooth = [['side', 0.3, 0.72], ['side', -0.6, 0.65], ['side', 1.05, 0.75], ['side', -1.45, 0.95], ['top', 1.35, 0], ['top', -0.6, 0.3], ['back', 0.2, 0.76]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!near(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (on(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    for (const x of [0.5, -0.5]) if (!crossed((d) => [side, x, 0.33 + d])) wrong.push(`no line above the sill at ${x}, ${side}`);
    for (const x of [1.1, 1.2]) if (!crossed((d) => ['top', x, s * (0.66 + d)])) wrong.push(`no line beside the bonnet at ${x}, ${side}`);
    for (const [x, y] of [[1.41, 0.64], [-1.605, 0.7]]) if (!crossed((d) => [side, x + d, y])) wrong.push(`no line between bumper and wing at ${x}, ${side}`);
    if (!crossed((d) => ['back', s * (0.36 + d), 0.8])) wrong.push(`no line beside the tailgate, ${side}`);
  }
  if (!crossed((d) => ['back', 0.1, 0.664 + d])) wrong.push('no line below the tailgate');
  assert.deepEqual(wrong, []);
});

test('there is a flap for the petrol on the left side only', () => {
  const { on } = lines('savvy'), steps = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.001), edges = [[-1.325, 0.825, 1, 0], [-1.495, 0.825, 1, 0], [-1.41, 0.742, 0, 1], [-1.41, 0.908, 0, 1]];
  const found = (side) => edges.filter(([x, y, a, b]) => steps.some((d) => on(side, x + a * d, y + b * d))).length;
  assert.deepEqual([found('right'), found('left')], [0, 4]);
});

test('the flap for the petrol lies on the paint', () => flapOnThePaint('savvy', [[-1.41, 0.826], [-1.35, 0.825], [-1.47, 0.825], [-1.41, 0.88], [-1.41, 0.77]]));

test('only the mirrors stand out at the sides, and their glass looks back', () => {
  for (const lod of [0, 1]) {
    const shape = look('savvy', lod), far = shape.points.filter((p) => Math.abs(p.at[2]) > SIZE.width / 2 + 0.02);
    assert.ok(far.length > 0, 'mirrors');
    for (const { at } of far) assert.ok(at[0] > 0.5 && at[0] < 0.72 && at[1] > 0.87 && at[1] < 1.04 && Math.abs(at[2]) < 0.97, `${at}`);
    if (!lod) for (const s of [-1, 1]) assert.equal(sees(shape, 'back', s * 0.86, 0.955), 'black');
  }
});

test('there are no dents in the doors', () => noDents('savvy', [-0.75, 0.45], [0.5, 0.74]));

test('two wipers lie on the windscreen', () => wipersOnTheGlass('savvy'));

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('savvy', [-0.8, 0.6]));

test('no streaks like dents above the rear wheels from the middle distance', () => noStreaks('savvy', [-1.3, -0.4, 0.66, 0.95]));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('savvy'));

test('the light runs on from the bonnet and the tailgate over the sides, without a crease', () => lightRunsOn('savvy', [0]));

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('savvy'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('savvy'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('savvy'));

test('the glass of every window touches its rubber all around', () => glassInItsRubber('savvy'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('savvy'));

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('savvy', 15));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('savvy'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('savvy'));
