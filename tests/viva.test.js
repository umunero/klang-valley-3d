// The first Perodua Viva of 2007: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height and wheelbase are those of the data sheets. All other places were measured on a drawing, see docs/handover/viva.md.
// Run: node --test tests/viva.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DISTANCES, asBig, evenLines, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, look, noDents,
  noGaps, noHeavierThanOthers, noStreaks, plainOnWeakDevices, platesFree, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

const SIZE = { length: 3.575, width: 1.475, height: 1.513 };
const FRONT = 1.127, REAR = -1.263, RADIUS = 0.2686; // the axles, and 165/55 R14

// Near by the handles of the doors stand out by 6 mm on each side, as on the drawing.
test('it is as long, wide and high as the real one', () => asBig('viva', { ...SIZE, strips: [-0.006, 0, 0] }));

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('viva', { front: FRONT, rear: REAR, radius: RADIUS, out: [0.6475, 0.6425] }));

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // The windows of the doors, the pillar between them, which has the colour of the car, and the dark corner that carries the mirror
  ['side', 0.1, 1.15, 'window', 1], ['side', 0.4, 1.05, 'window', 1], ['side', -0.2, 1.38, 'window', 1], ['side', -0.6, 1.2, 'window', 2], ['side', -1.1, 1.2, 'window', 1], ['side', -0.88, 1.2, 'black', 0],
  ['side', 0.75, 0.94, 'black', 1], ['side', -0.27, 1.2, 'body', 1], ['side', -0.33, 1.2, 'body', 1], ['side', -0.6, 1.455, 'body', 1], ['side', -1.3, 1.2, 'body', 2],
  // Doors, sills and wings
  ['side', 0.3, 0.7, 'body', 2], ['side', -0.6, 0.7, 'body', 2], ['side', 1.05, 0.78, 'body', 2], ['side', -1.4, 0.9, 'body', 2], ['side', 0.2, 0.25, 'body', 1], ['side', 0.845, 0.758, 'amber', 0],
  // The handles: a flap in a dark bowl
  ['side', -0.097, 0.778, 'black', 0], ['side', -0.097, 0.815, 'body', 0], ['side', -1.043, 0.816, 'black', 0], ['side', -1.043, 0.853, 'body', 0],
  ['side', FRONT, 0.05, 'tyre', 2], ['side', REAR, 0.05, 'tyre', 2], ['side', FRONT, 0.58, 'black', 1], ['side', REAR, 0.57, 'black', 1],
  // What goes round the corners: the lamps and both bumpers
  ['side', 1.55, 0.73, 'head lamp', 1], ['side', 1.45, 0.8, 'head lamp', 1], ['side', -1.45, 1.23, 'red lamp', 1], ['side', -1.53, 0.85, 'red lamp', 1], ['side', 1.6, 0.58, 'body', 2], ['side', -1.65, 0.5, 'body', 2],
  // The front: the grille with the badge, the lamps beside it, the plate, a wide opening and a dark hollow at each side of it
  ['front', 0.5, 0.75, 'head lamp', 2], ['front', 0.62, 0.8, 'head lamp', 1], ['front', 0.25, 0.655, 'black', 1], ['front', 0.2, 0.675, 'metal', 0], ['front', 0, 0.722, 'metal', 0], ['front', 0.2, 0.74, 'body', 0], ['front', 0.44, 0.71, 'amber', 1],
  ['front', 0, 0.512, 'plate', 1], ['front', 0.35, 0.52, 'body', 2], ['front', 0.3, 0.42, 'black', 1], ['front', 0.2, 0.386, 'shaded', 0], ['front', 0.57, 0.37, 'black', 1], ['front', 0.5, 0.26, 'body', 1],
  ['front', 0, 0.85, 'body', 2], ['front', 0, 1.25, 'window', 2], ['front', 0.45, 1.15, 'window', 1], ['front', 0.1, 1.46, 'body', 2], ['front', 0.8, 1.06, 'body', 1],
  // The back: the glass with a frame in the colour of the car below a spoiler, high lamps beside it, and the plate in a hollow of the tailgate
  ['back', 0, 1.2, 'window', 2], ['back', 0.4, 1.2, 'window', 1], ['back', 0.5, 1.2, 'body', 1], ['back', 0, 1.46, 'body', 1], ['back', 0, 1.42, 'black', 1], ['back', 0.575, 1.2, 'red lamp', 1], ['back', 0.66, 0.97, 'red lamp', 1],
  ['back', 0.6, 0.99, 'amber', 1], ['back', 0.61, 0.86, 'metal', 0], ['back', 0, 0.955, 'metal', 0], ['back', 0.29, 0.75, 'black', 1], ['back', 0, 0.75, 'plate', 1], ['back', 0.45, 0.8, 'body', 2], ['back', 0, 0.62, 'body', 1], ['back', 0.4, 0.45, 'body', 2],
  // From above
  ['top', 1.3, 0.3, 'body', 2], ['top', -0.6, 0, 'body', 2], ['top', -0.6, 0.4, 'body', 2], ['top', 0.65, 0, 'window', 2], ['top', 1.04, 0.2, 'black', 0], ['top', -1.5, 0.2, 'body', 1],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('viva', lod, PLACES));

test('alloy wheels with seven openings and four bolts', () => {
  const shape = look('viva', 0);
  for (const [side, s] of [['right', 1], ['left', -1]]) for (const axle of [FRONT, REAR]) for (const [r, many] of [[0.13, 7], [0.043, 4]]) {
    const ring = Array.from({ length: 360 }, (_, i) => sees(shape, side, axle + s * Math.cos((i / 180) * Math.PI) * r, RADIUS + Math.sin((i / 180) * Math.PI) * r) === 'black');
    assert.equal(ring.filter((dark, i) => dark && !ring.at(i - 1)).length, many, `${side}, ${r} from the hub`);
  }
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('viva', 1.4));

test('both number plates are there, and nothing lies over them', () => platesFree('viva', [0.512, 0.75]));

test('dark lines run around the doors, the bonnet and the tailgate, and between the bumpers and the wings', () => {
  const wrong = [], { on, crossed } = lines('viva'), near = (side, x, y) => Array.from({ length: 25 }, (_, i) => on(side, x + (i - 12) * 0.001, y)).includes(true);
  const doors = [[0.755, 0.75], [0.747, 0.58], [0.72, 0.38], [-0.27, 0.88], [-0.263, 0.6], [-0.275, 0.36], [-0.3, 1.2], [-0.322, 1.4], [-1.222, 0.95], [-1.195, 0.76], [-1.14, 0.635], [-0.937, 0.42], [-1.215, 1.2], [-1.19, 1.31]];
  const smooth = [['side', 0.3, 0.72], ['side', -0.6, 0.65], ['side', 1.05, 0.8], ['side', -1.4, 0.95], ['top', 1.35, 0], ['top', -0.6, 0.3], ['back', 0.45, 0.8]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!near(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (on(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    for (const x of [0.5, -0.5]) if (!crossed((d) => [side, x, 0.22 + d])) wrong.push(`no line above the sill at ${x}, ${side}`);
    for (const x of [1.1, 1.2]) if (!crossed((d) => ['top', x, s * (0.6 + d)])) wrong.push(`no line beside the bonnet at ${x}, ${side}`);
    for (const [x, y] of [[1.41, 0.622]]) if (!crossed((d) => [side, x + d, y])) wrong.push(`no line between bumper and wing at ${x}, ${side}`);
    if (!crossed((d) => ['back', s * (0.55 + d), 0.8])) wrong.push(`no line beside the tailgate, ${side}`);
  }
  if (!crossed((d) => ['back', 0.1, 0.578 + d])) wrong.push('no line below the tailgate');
  assert.deepEqual(wrong, []);
});

test('there is a flap for the petrol on the left side only', () => {
  const { on } = lines('viva'), steps = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.001), edges = [[-1.27, 0.78, 1, 0], [-1.43, 0.78, 1, 0], [-1.35, 0.71, 0, 1], [-1.35, 0.86, 0, 1]];
  const found = (side) => edges.filter(([x, y, a, b]) => steps.some((d) => on(side, x + a * d, y + b * d))).length;
  assert.deepEqual([found('right'), found('left')], [0, 4]);
});

test('the flap for the petrol lies on the paint', () => flapOnThePaint('viva', [[-1.35, 0.785], [-1.29, 0.785], [-1.41, 0.785], [-1.35, 0.84], [-1.35, 0.73]]));

test('an aerial stands on the roof above the windscreen and leans back, and nothing else', () => {
  const high = look('viva', 0).points.filter((p) => p.at[1] > SIZE.height + 0.002);
  assert.ok(high.length > 0 && high.every((p) => p.what === 'black' && Math.abs(p.at[2]) < 0.02 && p.at[0] < 0.2 && p.at[0] > -0.1 && p.at[1] < 1.64));
});

test('only the mirrors stand out at the sides, and their glass looks back', () => {
  for (const lod of [0, 1]) {
    const shape = look('viva', lod), far = shape.points.filter((p) => Math.abs(p.at[2]) > SIZE.width / 2 + 0.02);
    assert.ok(far.length > 0, 'mirrors');
    for (const { at } of far) assert.ok(at[0] > 0.58 && at[0] < 0.8 && at[1] > 0.93 && at[1] < 1.12 && Math.abs(at[2]) < 0.92, `${at}`);
    if (!lod) for (const s of [-1, 1]) assert.equal(sees(shape, 'back', s * 0.8, 1.035), 'black');
  }
});

test('there are no dents in the doors', () => noDents('viva', [-0.75, 0.55], [0.5, 0.74]));

test('two wipers lie on the windscreen', () => wipersOnTheGlass('viva'));

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('viva', [-0.8, 0.6]));

test('no streaks like dents above the rear wheels from the middle distance', () => noStreaks('viva', [-1.3, -0.4, 0.66, 0.95]));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('viva'));

test('the light runs on from the bonnet and the tailgate over the sides, without a crease', () => lightRunsOn('viva', [0]));

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('viva'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('viva'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('viva'));

test('the glass of every window touches its rubber all around', () => glassInItsRubber('viva'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('viva'));

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('viva', 15));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('viva'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('viva'));
