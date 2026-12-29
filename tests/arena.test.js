// The Proton Arena of 2002, the pick-up: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height and wheelbase are those of the data sheets. All other places were measured on a drawing, see docs/handover/arena.md.
// Run: node --test tests/arena.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DISTANCES, asBig, evenLines, first, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, look, noDents,
  noGaps, noHeavierThanOthers, noStreaks, plainOnWeakDevices, platesFree, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

const SIZE = { length: 4.455, width: 1.69, height: 1.42 };
const FRONT = 1.3845, REAR = -1.2155, RADIUS = 0.3015; // the axles, and 185/60 R15

// Near by the handles of the doors stand out by 6 mm on each side.
test('it is as long, wide and high as the real one', () => asBig('arena', { ...SIZE, strips: [0, 0.006, 0] }));

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('arena', { front: FRONT, rear: REAR, radius: RADIUS, out: [0.7125, 0.7125] }));

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // The windows: one in the door that goes down, and a narrow one behind it
  ['side', 0.3, 1.1, 'window', 2], ['side', 0.0, 1.2, 'window', 2], ['side', -0.29, 1.25, 'window', 1], ['side', 0.8, 0.94, 'black', 1], ['side', -0.2, 1.15, 'body', 1], ['side', -0.42, 1.15, 'body', 1],
  // The door, the wings, the long side of the bed and the sill
  ['side', 0.4, 0.75, 'body', 2], ['side', 0.4, 0.4, 'body', 2], ['side', -0.6, 0.75, 'body', 2], ['side', -1.6, 0.85, 'body', 2], ['side', 1.4, 0.76, 'body', 2], ['side', 0.4, 0.29, 'body', 1], ['side', 1.065, 0.76, 'amber', 0],
  ['side', -0.6, 1.1, 'nothing', 2], ['side', -1.4, 1.0, 'nothing', 2],
  ['side', FRONT, 0.05, 'tyre', 2], ['side', REAR, 0.05, 'tyre', 2], ['side', FRONT, 0.67, 'black', 1], ['side', REAR, 0.64, 'black', 1],
  // What goes round the corners: the lamps and both bumpers
  ['side', 1.95, 0.65, 'head lamp', 1], ['side', -2.11, 0.75, 'red lamp', 1], ['side', 1.9, 0.52, 'body', 2], ['side', -1.9, 0.5, 'body', 2],
  // The front: a grille with two bars between the lamps, a wide opening, a fog lamp at each side of it
  ['front', 0.6, 0.65, 'head lamp', 1], ['front', 0.55, 0.65, 'head lamp', 2], ['front', 0, 0.657, 'metal', 0], ['front', 0.2, 0.672, 'black', 1], ['front', 0.108, 0.645, 'body', 0], ['front', 0.41, 0.65, 'amber', 1],
  ['front', 0, 0.44, 'plate', 1], ['front', 0.45, 0.43, 'black', 2], ['front', 0.4, 0.55, 'body', 1], ['front', 0, 0.82, 'body', 2], ['front', 0, 1.15, 'window', 2], ['front', 0.2, 1.38, 'body', 1],
  // The back: over the tailgate one looks through the window of the cabin
  ['back', 0.3, 1.15, 'window', 2], ['back', 0, 1.373, 'red lamp', 0], ['back', 0, 0.475, 'plate', 1], ['back', 0, 0.875, 'black', 1], ['back', 0.35, 0.8, 'body', 2], ['back', 0.7, 0.66, 'red lamp', 1], ['back', 0.7, 0.75, 'red lamp', 2],
  ['back', 0.712, 0.842, 'amber', 1], ['back', 0.4, 0.4, 'body', 1],
  // From above
  ['top', 1.5, 0.3, 'body', 2], ['top', 0, 0, 'body', 2], ['top', 0.7, 0, 'window', 2], ['top', -1.5, 0.37, 'body', 2], ['top', -1.2, 0.72, 'body', 2],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('arena', lod, PLACES));

// Straight down into the bed: how high is what one sees there?
test('the bed is open and deep, with a box over each wheel', () => {
  for (const lod of [0, 1, 2]) {
    const shape = look('arena', lod), high = (x, z) => 3 - first(shape, [x, 3, z], [0, -1, 0]).away;
    for (const x of [-0.7, -1.2, -1.9]) for (const z of [-0.3, 0, 0.3]) assert.ok(Math.abs(high(x, z) - 0.59) < 0.01, `${DISTANCES[lod]}: ${high(x, z).toFixed(3)} m at ${x} ${z}`);
    for (const z of [-0.61, 0.61]) if (lod < 2) assert.ok(Math.abs(high(-1.2, z) - 0.7) < 0.01, `${DISTANCES[lod]}: a box over the wheel at ${z}`);
    for (const z of [-0.71, 0.71]) assert.ok(high(-1.2, z) > 0.94, `${DISTANCES[lod]}: the edge at ${z}`);
    assert.ok(high(-2.08, 0) > 0.9, `${DISTANCES[lod]}: the tailgate`);
  }
});

test('alloy wheels with six openings and four bolts', () => {
  const shape = look('arena', 0);
  for (const [side, s] of [['right', 1], ['left', -1]]) for (const axle of [FRONT, REAR]) for (const [r, many] of [[0.15, 6], [0.052, 4]]) {
    const ring = Array.from({ length: 360 }, (_, i) => sees(shape, side, axle + s * Math.cos((i / 180) * Math.PI) * r, RADIUS + Math.sin((i / 180) * Math.PI) * r) === 'black');
    assert.equal(ring.filter((dark, i) => dark && !ring.at(i - 1)).length, many, `${side}, ${r} from the hub`);
  }
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('arena', 1.2));

test('both number plates are there, and nothing lies over them', () => platesFree('arena', [0.44, 0.475]));

test('dark lines run around the doors, the bonnet and the tailgate, and between the bumpers and the wings', () => {
  const wrong = [], { on, crossed } = lines('arena'), near = (side, x, y) => Array.from({ length: 25 }, (_, i) => on(side, x + (i - 12) * 0.001, y)).includes(true);
  const doors = [[0.937, 0.79], [0.943, 0.6], [0.93, 0.37], [-0.165, 0.89], [-0.149, 0.7], [-0.155, 0.45], [-0.2, 1.1]];
  const smooth = [['side', 0.4, 0.8], ['side', -0.36, 0.7], ['side', -0.7, 0.8], ['side', -1.6, 0.85], ['side', 1.4, 0.8], ['top', 1.5, 0], ['top', 0, 0.3], ['back', 0.35, 0.8]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!near(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (on(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    for (const x of [0.5, 0]) if (!crossed((d) => [side, x, 0.335 + d])) wrong.push(`no line above the sill at ${x}, ${side}`);
    if (!crossed((d) => ['top', 1.43, s * (0.7 + d)])) wrong.push(`no line beside the bonnet, ${side}`);
    for (const x of [1.69, -1.6]) if (!crossed((d) => [side, x, 0.605 + d])) wrong.push(`no line between bumper and wing at ${x}, ${side}`);
    if (!crossed((d) => ['back', s * (0.645 + d), 0.8])) wrong.push(`no line beside the tailgate, ${side}`);
  }
  if (!crossed((d) => ['back', 0.1, 0.605 + d])) wrong.push('no line below the tailgate');
  assert.deepEqual(wrong, []);
});

test('there is a flap for the petrol on the right side only', () => {
  const { on } = lines('arena'), steps = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.001), edges = [[-1.67, 0.795, 1, 0], [-1.83, 0.795, 1, 0], [-1.75, 0.72, 0, 1], [-1.75, 0.87, 0, 1]];
  const found = (side) => edges.filter(([x, y, a, b]) => steps.some((d) => on(side, x + a * d, y + b * d))).length;
  assert.deepEqual([found('right'), found('left')], [4, 0]);
});

test('the flap for the petrol lies on the paint', () => flapOnThePaint('arena', [[-1.75, 0.795], [-1.69, 0.795], [-1.81, 0.795], [-1.75, 0.85], [-1.75, 0.74]], 'right'));

test('above the doors only the mirrors stand out at the sides, and their glass looks back', () => {
  for (const lod of [0, 1]) {
    const shape = look('arena', lod), far = shape.points.filter((p) => Math.abs(p.at[2]) > 0.8 && p.at[1] > 0.95);
    assert.ok(far.length > 0, 'mirrors');
    for (const { at } of far) assert.ok(at[0] > 0.55 && at[0] < 0.85 && at[1] < 1.1 && Math.abs(at[2]) < 0.92, `${at}`);
    if (!lod) for (const s of [-1, 1]) assert.equal(sees(shape, 'back', s * 0.8, 1.0), 'black');
  }
});

test('there are no dents in the doors', () => noDents('arena', [-0.1, 0.85], [0.5, 0.75]));

test('two wipers lie on the windscreen', () => wipersOnTheGlass('arena'));

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('arena', [-0.8, 0.9]));

test('no streaks like dents above the rear wheels from the middle distance', () => noStreaks('arena', [-1.4, -0.5, 0.72, 0.92]));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('arena'));

test('the light runs on from the bonnet and the tailgate over the sides, without a crease', () => lightRunsOn('arena', [0]));

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('arena'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('arena'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('arena'));

test('the glass of every window touches its rubber all around', () => glassInItsRubber('arena'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('arena'));

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('arena', 15));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('arena'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('arena'));
