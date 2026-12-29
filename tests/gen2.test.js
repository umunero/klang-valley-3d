// The first Proton Gen-2, from 2004 on: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height, wheelbase and tyres are those of the data sheets. All other places were measured on two drawings, see docs/handover/gen2.md.
// Run: node --test tests/gen2.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DISTANCES, asBig, evenLines, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, look, noDents,
  noGaps, noHeavierThanOthers, noStreaks, plainOnWeakDevices, platesFree, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

const SIZE = { length: 4.31, width: 1.725, height: 1.435 };
const FRONT = 1.285, REAR = -1.315, RADIUS = 0.298; // the axles, and 195/55 R15

test('it is as long, wide and high as the real one', () => asBig('gen2', SIZE));

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('gen2', { front: FRONT, rear: REAR, radius: RADIUS, out: [0.735, 0.735] }));

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // The windows of the doors, the pillar between them, and the dark corner that carries the mirror
  ['side', 0.1, 1.1, 'window', 1], ['side', 0.35, 1.05, 'window', 1], ['side', -0.12, 1.2, 'window', 1], ['side', -0.6, 1.15, 'window', 2], ['side', -1.15, 1.08, 'window', 1],
  ['side', 0.68, 0.92, 'black', 0], ['side', -0.3, 1.1, 'body', 0], ['side', -0.6, 1.37, 'body', 1], ['side', -1.35, 1.05, 'body', 2],
  // Doors, sills and wings
  ['side', 0.4, 0.7, 'body', 2], ['side', -0.6, 0.7, 'body', 2], ['side', 1.2, 0.76, 'body', 2], ['side', -1.45, 0.95, 'body', 2], ['side', 0.2, 0.25, 'body', 1], ['side', 0.93, 0.7, 'amber', 0],
  // The handles: a flap in a dark bowl
  ['side', -0.1, 0.823, 'black', 0], ['side', -0.1, 0.86, 'body', 0], ['side', -1.02, 0.843, 'black', 0], ['side', -1.02, 0.88, 'body', 0],
  ['side', FRONT, 0.05, 'tyre', 2], ['side', REAR, 0.05, 'tyre', 2], ['side', FRONT, 0.635, 'black', 1], ['side', REAR, 0.635, 'black', 1],
  // What goes round the corners: the lamps, which reach far back, and both bumpers
  ['side', 1.95, 0.64, 'head lamp', 1], ['side', 1.82, 0.71, 'head lamp', 1], ['side', -1.76, 0.88, 'red lamp', 1], ['side', -1.9, 0.82, 'red lamp', 1], ['side', 1.85, 0.5, 'body', 2], ['side', -1.9, 0.55, 'body', 2],
  // The front: the grille with the badge, the lamps with two round reflectors, the plate, and below it the wide opening between two round fog lamps
  ['front', 0.5, 0.645, 'head lamp', 2], ['front', 0.625, 0.65, 'head lamp', 1], ['front', 0.4, 0.607, 'amber', 1], ['front', 0.1, 0.6, 'black', 1], ['front', 0.12, 0.654, 'metal', 0], ['front', 0, 0.634, 'metal', 0],
  ['front', 0, 0.46, 'plate', 1], ['front', 0.4, 0.48, 'body', 2], ['front', 0.2, 0.31, 'black', 1], ['front', 0.6, 0.34, 'head lamp', 1], ['front', 0.52, 0.265, 'black', 0], ['front', 0.75, 0.35, 'body', 1],
  ['front', 0, 0.85, 'body', 2], ['front', 0, 1.15, 'window', 2], ['front', 0.45, 1.05, 'window', 1], ['front', 0.1, 1.39, 'body', 2], ['front', 0.83, 0.985, 'body', 1],
  // The back: the flat rear window, the lip of the tailgate, the lamps and the plate between them
  ['back', 0, 1.2, 'window', 2], ['back', 0.35, 1.2, 'window', 1], ['back', 0, 1.39, 'body', 1], ['back', 0, 1.03, 'body', 2], ['back', 0.56, 0.84, 'red lamp', 1], ['back', 0.62, 0.9, 'amber', 1], ['back', 0.62, 0.815, 'metal', 0],
  ['back', 0, 0.954, 'metal', 0], ['back', 0, 0.8, 'plate', 1], ['back', 0.4, 0.9, 'body', 2], ['back', 0, 0.6, 'body', 2], ['back', 0.2, 0.31, 'black', 0],
  // From above
  ['top', 1.5, 0.2, 'body', 2], ['top', -0.6, 0, 'body', 2], ['top', -0.6, 0.4, 'body', 2], ['top', 0.65, 0, 'window', 2], ['top', 0.98, 0.2, 'black', 0], ['top', -1.5, 0, 'window', 2],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('gen2', lod, PLACES));

test('alloy wheels with five openings and four bolts', () => {
  const shape = look('gen2', 0);
  for (const [side, s] of [['right', 1], ['left', -1]]) for (const axle of [FRONT, REAR]) for (const [r, many] of [[0.13, 5], [0.044, 4]]) {
    const ring = Array.from({ length: 360 }, (_, i) => sees(shape, side, axle + s * Math.cos((i / 180) * Math.PI) * r, RADIUS + Math.sin((i / 180) * Math.PI) * r) === 'black');
    assert.equal(ring.filter((dark, i) => dark && !ring.at(i - 1)).length, many, `${side}, ${r} from the hub`);
  }
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('gen2', 1.6));

test('both number plates are there, and nothing lies over them', () => platesFree('gen2', [0.46, 0.8]));

test('dark lines run around the doors, the bonnet and the tailgate, and between the bumpers and the wings', () => {
  const wrong = [], { on, crossed } = lines('gen2'), near = (side, x, y) => Array.from({ length: 25 }, (_, i) => on(side, x + (i - 12) * 0.001, y)).includes(true);
  const doors = [[0.84, 0.75], [0.838, 0.5], [0.83, 0.4], [-0.245, 0.85], [-0.243, 0.55], [-0.243, 0.42], [-0.28, 1.15], [-0.303, 1.345], [-1.185, 0.9], [-1.085, 0.75], [-0.915, 0.52], [-1.235, 1.14], [-1.275, 1.085]];
  const smooth = [['side', 0.3, 0.72], ['side', -0.6, 0.65], ['side', 1.2, 0.76], ['side', -1.45, 1], ['top', 1.5, 0], ['top', -0.6, 0.3], ['back', 0.35, 0.85]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!near(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (on(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    for (const x of [0.5, -0.5]) if (!crossed((d) => [side, x, 0.324 + d])) wrong.push(`no line above the sill at ${x}, ${side}`);
    for (const [x, z] of [[1.25, 0.55], [1.47, 0.49]]) if (!crossed((d) => ['top', x, s * (z + d)])) wrong.push(`no line beside the bonnet at ${x}, ${side}`);
    for (const [x, y] of [[1.56, 0.573], [-1.77, 0.74]]) if (!crossed((d) => [side, x + d, y])) wrong.push(`no line between bumper and wing at ${x}, ${side}`);
    if (!crossed((d) => ['back', s * (0.49 + d), 0.82])) wrong.push(`no line beside the tailgate, ${side}`);
  }
  if (!crossed((d) => ['back', 0.1, 0.702 + d])) wrong.push('no line below the tailgate');
  assert.deepEqual(wrong, []);
});

test('there is a flap for the petrol on the left side only', () => {
  const { on } = lines('gen2'), steps = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.001), edges = [[-1.36, 0.89, 1, 0], [-1.53, 0.89, 1, 0], [-1.445, 0.82, 0, 1], [-1.445, 0.96, 0, 1]];
  const found = (side) => edges.filter(([x, y, a, b]) => steps.some((d) => on(side, x + a * d, y + b * d))).length;
  assert.deepEqual([found('right'), found('left')], [0, 4]);
});

test('the flap for the petrol lies on the paint', () => flapOnThePaint('gen2', [[-1.445, 0.891], [-1.38, 0.89], [-1.51, 0.89], [-1.445, 0.94], [-1.445, 0.84]]));

test('only the mirrors stand out at the sides, and their glass looks back', () => {
  for (const lod of [0, 1]) {
    const shape = look('gen2', lod), far = shape.points.filter((p) => Math.abs(p.at[2]) > SIZE.width / 2 + 0.02);
    assert.ok(far.length > 0, 'mirrors');
    for (const { at } of far) assert.ok(at[0] > 0.38 && at[0] < 0.56 && at[1] > 0.92 && at[1] < 1.05 && Math.abs(at[2]) < 0.94, `${at}`);
    if (!lod) for (const s of [-1, 1]) assert.equal(sees(shape, 'back', s * 0.83, 0.985), 'black');
  }
});

test('there are no dents in the doors', () => noDents('gen2', [-0.7, 0.7], [0.5, 0.74]));

test('two wipers lie on the windscreen', () => wipersOnTheGlass('gen2'));

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('gen2', [-0.7, 0.7]));

test('no streaks like dents above the rear wheels from the middle distance', () => noStreaks('gen2', [-1.3, -0.4, 0.72, 0.95]));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('gen2'));

test('the light runs on from the bonnet and the tailgate over the sides, without a crease', () => lightRunsOn('gen2', [0]));

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('gen2'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('gen2'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('gen2'));

test('the glass of every window touches its rubber all around', () => glassInItsRubber('gen2'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('gen2'));

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('gen2', 15));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('gen2'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('gen2'));
