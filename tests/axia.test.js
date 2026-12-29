// The first Perodua Axia, the Standard G of 2014: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height, wheelbase and tyres are those of the data sheets. All other places were measured on a drawing, see docs/handover/axia.md.
// Run: node --test tests/axia.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DISTANCES, asBig, evenLines, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, look, noDents,
  noGaps, noHeavierThanOthers, noStreaks, plainOnWeakDevices, platesFree, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

const SIZE = { length: 3.64, width: 1.62, height: 1.51 };
const FRONT = 1.153, REAR = -1.302, RADIUS = 0.2915; // the axles, and 175/65 R14

// Near by the handles of the doors stand out by 8 mm on each side, as on the drawing.
test('it is as long, wide and high as the real one', () => asBig('axia', { ...SIZE, strips: [-0.008, 0, 0] }));

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('axia', { front: FRONT, rear: REAR, radius: RADIUS, out: [0.7125, 0.7075] }));

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // The windows of the doors, the pillar between them, which has the colour of the car, and the dark corner that carries the mirror and goes on over the wing
  ['side', 0.1, 1.2, 'window', 1], ['side', 0.4, 1.1, 'window', 1], ['side', -0.2, 1.34, 'window', 1], ['side', -0.6, 1.2, 'window', 2], ['side', -1.1, 1.2, 'window', 1], ['side', -0.982, 1.2, 'black', 0],
  ['side', 0.728, 1, 'black', 1], ['side', 0.83, 0.95, 'black', 0], ['side', -0.315, 1.2, 'body', 1], ['side', -0.375, 1.2, 'body', 1], ['side', -0.6, 1.41, 'body', 1], ['side', -1.33, 1.2, 'body', 2],
  // Doors, sills and wings
  ['side', 0.3, 0.7, 'body', 2], ['side', -0.6, 0.7, 'body', 2], ['side', 1.05, 0.78, 'body', 2], ['side', -1.45, 0.95, 'body', 2], ['side', 0.2, 0.25, 'body', 1], ['side', 0.822, 0.747, 'amber', 0],
  ['side', FRONT, 0.05, 'tyre', 2], ['side', REAR, 0.05, 'tyre', 2], ['side', FRONT, 0.62, 'black', 1], ['side', REAR, 0.6, 'black', 1],
  // What goes round the corners: the lamps and both bumpers
  ['side', 1.55, 0.78, 'head lamp', 1], ['side', 1.43, 0.89, 'head lamp', 1], ['side', -1.63, 0.95, 'red lamp', 1], ['side', -1.7, 0.8, 'red lamp', 1], ['side', 1.55, 0.6, 'body', 2], ['side', -1.65, 0.62, 'body', 2],
  // The front: the grille with the badge, the lamps beside it, the plate, a wide opening and a dark hollow at each side of it
  ['front', 0.6, 0.78, 'head lamp', 2], ['front', 0.71, 0.77, 'head lamp', 1], ['front', 0.2, 0.71, 'black', 1], ['front', 0.2, 0.687, 'metal', 0], ['front', 0, 0.702, 'metal', 0], ['front', 0.655, 0.862, 'amber', 1],
  ['front', 0, 0.54, 'plate', 1], ['front', 0.35, 0.56, 'body', 2], ['front', 0.2, 0.38, 'black', 1], ['front', 0.2, 0.351, 'metal', 0], ['front', 0.65, 0.41, 'black', 1], ['front', 0.55, 0.275, 'body', 1],
  ['front', 0, 0.85, 'body', 2], ['front', 0, 1.25, 'window', 2], ['front', 0.45, 1.2, 'window', 1], ['front', 0, 1.46, 'body', 2], ['front', 0.88, 1.09, 'body', 1],
  // The back: the glass with a frame in the colour of the car, high lamps with a clear field, the badge, and in the bumper the plate and two reflectors
  ['back', 0, 1.2, 'window', 2], ['back', 0.4, 1.2, 'window', 1], ['back', 0.62, 1.1, 'body', 1], ['back', 0, 1.44, 'body', 1], ['back', 0.69, 0.9, 'red lamp', 1], ['back', 0.6, 0.77, 'red lamp', 1],
  ['back', 0.62, 0.93, 'amber', 1], ['back', 0.62, 0.85, 'metal', 0], ['back', 0, 0.925, 'metal', 0], ['back', 0.05, 1.331, 'reflector', 0], ['back', 0.3, 0.8, 'body', 2], ['back', 0, 0.44, 'plate', 1], ['back', 0.4, 0.55, 'body', 2], ['back', 0.64, 0.42, 'reflector', 1],
  // From above
  ['top', 1.35, 0.3, 'body', 2], ['top', -0.6, 0, 'body', 2], ['top', -0.6, 0.4, 'body', 2], ['top', 0.65, 0, 'window', 2], ['top', 1, 0.2, 'black', 0], ['top', -1.6, 0, 'window', 2],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('axia', lod, PLACES));

test('alloy wheels with eight openings and four bolts', () => {
  const shape = look('axia', 0);
  for (const [side, s] of [['right', 1], ['left', -1]]) for (const axle of [FRONT, REAR]) for (const [r, many] of [[0.15, 8], [0.054, 4]]) {
    const ring = Array.from({ length: 360 }, (_, i) => sees(shape, side, axle + s * Math.cos((i / 180) * Math.PI) * r, RADIUS + Math.sin((i / 180) * Math.PI) * r) === 'black');
    assert.equal(ring.filter((dark, i) => dark && !ring.at(i - 1)).length, many, `${side}, ${r} from the hub`);
  }
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('axia', 1.4));

test('both number plates are there, and nothing lies over them', () => platesFree('axia', [0.528, 0.44]));

test('dark lines run around the doors, the bonnet and the tailgate, and between the bumpers and the wings', () => {
  const wrong = [], { on, crossed } = lines('axia'), near = (side, x, y) => Array.from({ length: 25 }, (_, i) => on(side, x + (i - 12) * 0.001, y)).includes(true);
  const doors = [[0.75, 0.8], [0.755, 0.6], [0.749, 0.4], [-0.318, 0.9], [-0.31, 0.6], [-0.32, 0.42], [-0.346, 1.2], [-0.365, 1.38], [-1.315, 1], [-1.25, 0.87], [-1.15, 0.71], [-0.95, 0.487], [-1.294, 1.19], [-1.235, 1.325]];
  const smooth = [['side', 0.3, 0.72], ['side', -0.6, 0.65], ['side', 1.05, 0.8], ['side', -1.45, 0.98], ['top', 1.35, 0], ['top', -0.6, 0.3], ['back', 0.3, 0.75]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!near(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (on(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    for (const x of [0.5, -0.5]) if (!crossed((d) => [side, x, 0.22 + d])) wrong.push(`no line above the sill at ${x}, ${side}`);
    for (const x of [1.15, 1.25]) if (!crossed((d) => ['top', x, s * (0.62 + d)])) wrong.push(`no line beside the bonnet at ${x}, ${side}`);
    for (const [x, y] of [[1.43, 0.682], [-1.6, 0.685]]) if (!crossed((d) => [side, x - 0.075 + d, y])) wrong.push(`no line between bumper and wing at ${x}, ${side}`);
    if (!crossed((d) => ['back', s * (0.47 + d), 0.8])) wrong.push(`no line beside the tailgate, ${side}`);
  }
  if (!crossed((d) => ['back', 0.1, 0.56 + d])) wrong.push('no line below the tailgate');
  assert.deepEqual(wrong, []);
});

test('there is a flap for the petrol on the left side only', () => {
  const { on } = lines('axia'), steps = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.001), edges = [[-1.33, 0.8, 1, 0], [-1.537, 0.8, 1, 0], [-1.43, 0.73, 0, 1], [-1.43, 0.883, 0, 1]];
  const found = (side) => edges.filter(([x, y, a, b]) => steps.some((d) => on(side, x + a * d, y + b * d))).length;
  assert.deepEqual([found('right'), found('left')], [0, 4]);
});

test('the flap for the petrol lies on the paint', () => flapOnThePaint('axia', [[-1.4335, 0.8065], [-1.36, 0.8065], [-1.51, 0.8065], [-1.4335, 0.86], [-1.4335, 0.755]]));

test('an aerial stands on the roof in the middle of its rear edge and leans back, and nothing else', () => {
  const high = look('axia', 0).points.filter((p) => p.at[1] > SIZE.height + 0.002);
  assert.ok(high.length > 0 && high.every((p) => p.what === 'black' && Math.abs(p.at[2]) < 0.02 && p.at[0] < -1.1 && p.at[0] > -1.25 && p.at[1] < 1.64));
});

test('only the mirrors stand out at the sides, and their glass looks back', () => {
  for (const lod of [0, 1]) {
    const shape = look('axia', lod), far = shape.points.filter((p) => Math.abs(p.at[2]) > SIZE.width / 2 + 0.02);
    assert.ok(far.length > 0, 'mirrors');
    for (const { at } of far) assert.ok(at[0] > 0.5 && at[0] < 0.72 && at[1] > 0.93 && at[1] < 1.15 && Math.abs(at[2]) < 1.01, `${at}`);
    if (!lod) for (const s of [-1, 1]) assert.equal(sees(shape, 'back', s * 0.885, 1.05), 'black');
  }
});

test('there are no dents in the doors', () => noDents('axia', [-0.75, 0.55], [0.5, 0.78]));

test('two wipers lie on the windscreen', () => wipersOnTheGlass('axia'));

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('axia', [-0.8, 0.6]));

test('no streaks like dents above the rear wheels from the middle distance', () => noStreaks('axia', [-1.3, -0.4, 0.66, 0.95]));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('axia'));

test('the light runs on from the bonnet and the tailgate over the sides, without a crease', () => lightRunsOn('axia'));

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('axia'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('axia'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('axia'));

test('the glass of every window touches its rubber all around', () => glassInItsRubber('axia'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('axia'));

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('axia', 15));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('axia'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('axia'));
