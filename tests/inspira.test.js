// The Proton Inspira: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height and wheelbase are those of the data sheets. All other places were measured on a picture, see docs/handover/inspira.md.
// Run: node --test tests/inspira.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DISTANCES, asBig, evenLines, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, look, noDents,
  noGaps, noHeavierThanOthers, noStreaks, plainOnWeakDevices, platesFree, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

const SIZE = { length: 4.57, width: 1.76, height: 1.49 };
const FRONT = 1.3175, REAR = -1.3175, RADIUS = 0.326; // the axles, and 205/60 R16

test('it is as long, wide and high as the real one', () => asBig('inspira', SIZE));

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('inspira', { front: FRONT, rear: REAR, radius: RADIUS, out: [0.762, 0.762] }));

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // The windows of the doors, the dark pillar between them, and the dark corner that carries the mirror
  ['side', 0.1, 1.2, 'window', 1], ['side', 0.42, 1.12, 'window', 1], ['side', -0.18, 1.3, 'window', 1], ['side', -0.65, 1.2, 'window', 2], ['side', -1.12, 1.15, 'window', 1], ['side', -0.983, 1.2, 'black', 0],
  ['side', 0.75, 0.985, 'black', 0], ['side', -0.27, 1.2, 'black', 0], ['side', -0.32, 1.2, 'black', 0], ['side', -0.55, 1.425, 'body', 1], ['side', -1.45, 1.04, 'body', 2],
  // Doors, sills and wings
  ['side', 0.4, 0.75, 'body', 2], ['side', -0.6, 0.75, 'body', 2], ['side', 1.2, 0.83, 'body', 2], ['side', -1.7, 0.8, 'body', 2], ['side', 0.2, 0.23, 'body', 1], ['side', 0.915, 0.734, 'amber', 0],
  ['side', FRONT, 0.05, 'tyre', 2], ['side', REAR, 0.05, 'tyre', 2], ['side', FRONT, 0.69, 'black', 1], ['side', REAR, 0.68, 'black', 1],
  // What goes round the corners: the lamps and both bumpers
  ['side', 1.9, 0.7, 'head lamp', 1], ['side', -1.93, 0.94, 'red lamp', 1], ['side', 1.9, 0.5, 'body', 2], ['side', -1.9, 0.55, 'body', 2],
  // The front: the grille with a bright frame, a bar and the badge, the lamps with the indicator inside, the plate, the wide opening below it, and the fog lamps in their hollows
  ['front', 0.655, 0.683, 'head lamp', 2], ['front', 0.55, 0.66, 'head lamp', 1], ['front', 0.48, 0.655, 'amber', 1], ['front', 0.2, 0.65, 'black', 1], ['front', 0.2, 0.628, 'metal', 0], ['front', 0.1, 0.69, 'metal', 0],
  ['front', 0, 0.625, 'metal', 0], ['front', 0.39, 0.63, 'body', 1], ['front', 0, 0.455, 'plate', 1], ['front', 0.4, 0.5, 'body', 2], ['front', 0.2, 0.33, 'black', 1], ['front', 0.585, 0.338, 'head lamp', 1],
  ['front', 0.48, 0.33, 'black', 1], ['front', 0.36, 0.33, 'body', 1], ['front', 0, 0.235, 'body', 1],
  ['front', 0, 0.87, 'body', 2], ['front', 0, 1.2, 'window', 2], ['front', 0.45, 1.25, 'window', 1], ['front', 0.1, 1.45, 'body', 2], ['front', 0.885, 1.075, 'body', 1],
  // The back: the rear window, the boot lid with the badge and a bright strip, the third brake lamp, the lamps on both sides of the gap, the plate in the bumper and the dark lower edge
  ['back', 0, 1.27, 'window', 2], ['back', 0.45, 1.27, 'window', 1], ['back', 0, 1.45, 'body', 1], ['back', 0.35, 0.78, 'body', 2], ['back', 0.655, 0.945, 'red lamp', 1], ['back', 0.535, 0.932, 'red lamp', 1],
  ['back', 0.442, 0.918, 'metal', 0], ['back', 0.722, 0.94, 'amber', 1], ['back', 0, 0.915, 'metal', 0], ['back', 0.2, 0.641, 'metal', 0], ['back', 0.05, 1.041, 'red lamp', 0], ['back', 0, 0.405, 'plate', 1],
  ['back', 0.3, 0.42, 'black', 0], ['back', 0.45, 0.31, 'black', 1], ['back', 0.6, 0.318, 'red lamp', 0], ['back', 0.55, 0.45, 'body', 2],
  // From above
  ['top', 1.6, 0.2, 'body', 2], ['top', -0.6, 0, 'body', 2], ['top', -0.6, 0.4, 'body', 2], ['top', 0.7, 0, 'window', 2], ['top', 1.12, 0.2, 'black', 0], ['top', -1.45, 0, 'window', 2], ['top', -1.95, 0.2, 'body', 2],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('inspira', lod, PLACES));

test('alloy wheels with fourteen spokes and four bolts', () => {
  const shape = look('inspira', 0);
  for (const [side, s] of [['right', 1], ['left', -1]]) for (const axle of [FRONT, REAR]) for (const [r, many] of [[0.15, 14], [0.05, 4]]) {
    const ring = Array.from({ length: 360 }, (_, i) => sees(shape, side, axle + s * Math.cos((i / 180) * Math.PI) * r, RADIUS + Math.sin((i / 180) * Math.PI) * r) === 'black');
    assert.equal(ring.filter((dark, i) => dark && !ring.at(i - 1)).length, many, `${side}, ${r} from the hub`);
  }
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('inspira', 1.9));

test('both number plates are there, and nothing lies over them', () => platesFree('inspira', [0.443, 0.405]));

test('dark lines run around the doors, the bonnet and the boot lid, and between the bumpers and the wings', () => {
  const wrong = [], { on, crossed } = lines('inspira'), near = (side, x, y) => Array.from({ length: 25 }, (_, i) => on(side, x + (i - 12) * 0.001, y)).includes(true);
  const doors = [[0.812, 0.8], [0.82, 0.55], [0.815, 0.4], [-0.28, 0.87], [-0.277, 0.6], [-0.277, 0.42], [-0.29, 1.03], [-1.25, 0.96], [-1.16, 0.81], [-1.03, 0.65], [-0.915, 0.45], [-1.308, 1.115], [-1.11, 1.325]];
  const smooth = [['side', 0.3, 0.75], ['side', -0.6, 0.72], ['side', 1.2, 0.85], ['side', -1.35, 0.9], ['top', 1.6, 0], ['top', -0.6, 0.3], ['top', -1.95, 0], ['back', 0.35, 0.78]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!near(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (on(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    for (const x of [0.5, -0.5]) if (!crossed((d) => [side, x, 0.281 + d])) wrong.push(`no line above the sill at ${x}, ${side}`);
    for (const [x, z] of [[1.25, 0.728], [1.62, 0.718]]) if (!crossed((d) => ['top', x, s * (z + d)])) wrong.push(`no line beside the bonnet at ${x}, ${side}`);
    for (const [x, y] of [[1.65, 0.653]]) if (!crossed((d) => [side, x, y + d])) wrong.push(`no line between bumper and wing at ${x}, ${side}`);
    if (!crossed((d) => ['back', s * (0.555 + d), 0.8])) wrong.push(`no line beside the boot lid, ${side}`);
  }
  if (!crossed((d) => ['right', -1.8, 0.68 + d])) wrong.push('no line above the rear bumper');
  if (!crossed((d) => ['back', 0.1, 0.6 + d])) wrong.push('no line below the boot lid');
  assert.deepEqual(wrong, []);
});

test('there is a flap for the petrol on the left side only', () => {
  const { on } = lines('inspira'), steps = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.001), edges = [[-1.387, 0.945, 1, 0], [-1.533, 0.945, 1, 0], [-1.46, 0.87, 0, 1], [-1.46, 1.02, 0, 1]];
  const found = (side) => edges.filter(([x, y, a, b]) => steps.some((d) => on(side, x + a * d, y + b * d))).length;
  assert.deepEqual([found('right'), found('left')], [0, 4]);
});

test('the flap for the petrol lies on the paint', () => flapOnThePaint('inspira', [[-1.46, 0.946], [-1.41, 0.945], [-1.51, 0.945], [-1.46, 0.99], [-1.46, 0.9]]));

test('only the mirrors stand out at the sides, and their glass looks back', () => {
  for (const lod of [0, 1]) {
    const shape = look('inspira', lod), far = shape.points.filter((p) => Math.abs(p.at[2]) > SIZE.width / 2 + 0.02);
    assert.ok(far.length > 0, 'mirrors');
    for (const { at } of far) assert.ok(at[0] > 0.52 && at[0] < 0.73 && at[1] > 0.98 && at[1] < 1.16 && Math.abs(at[2]) < 0.99, `${at}`);
    if (!lod) for (const s of [-1, 1]) assert.equal(sees(shape, 'back', s * 0.885, 1.075), 'black');
  }
});

test('there are no dents in the doors', () => noDents('inspira', [-0.7, 0.75], [0.45, 0.8]));

test('two wipers lie on the windscreen', () => wipersOnTheGlass('inspira'));

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('inspira', [-0.7, 0.75]));

test('no streaks like dents above the rear wheels from the middle distance', () => noStreaks('inspira', [-1.3, -0.4, 0.8, 1.0]));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('inspira'));

test('the light runs on from the bonnet and the boot lid over the sides, without a crease', () => lightRunsOn('inspira', [0]));

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('inspira'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('inspira'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('inspira'));

test('the glass of every window touches its rubber all around', () => glassInItsRubber('inspira'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('inspira'));

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('inspira', 15));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('inspira'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('inspira'));
