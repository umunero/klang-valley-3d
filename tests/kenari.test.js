// The Perodua Kenari as it was from 2003 on: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height and wheelbase are those of the data sheets. All other places were measured on a drawing, see docs/handover/kenari.md.
// Run: node --test tests/kenari.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DISTANCES, asBig, evenLines, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, look, noDents,
  noGaps, noHeavierThanOthers, noStreaks, plainOnWeakDevices, platesFree, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

const SIZE = { length: 3.46, width: 1.475, height: 1.66 };
const FRONT = 1.133, REAR = -1.227, RADIUS = 0.2686; // the axles, and 165/55 R14

// Near by the handles of the doors stand out by 6 mm on each side, as on the drawing.
test('it is as long, wide and high as the real one', () => asBig('kenari', { ...SIZE, strips: [0, 0, 0] }));

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('kenari', { front: FRONT, rear: REAR, radius: RADIUS, out: [0.65, 0.65] }));

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // The windows: two that go down and a small one behind the rear door. Between them the pillars have the colour of the car.
  ['side', 0.1, 1.2, 'window', 2], ['side', 0.4, 1.1, 'window', 1], ['side', -0.1, 1.48, 'window', 1], ['side', -0.6, 1.2, 'window', 2], ['side', -0.6, 1.48, 'window', 1], ['side', -1.2, 1.3, 'window', 1],
  ['side', 0.74, 1.02, 'black', 1], ['side', -0.25, 1.2, 'body', 1], ['side', -1.03, 1.3, 'body', 1], ['side', -0.6, 1.57, 'body', 1],
  // Doors with a black strip from bumper to bumper, sills and wings
  ['side', 0.3, 0.8, 'body', 2], ['side', -0.6, 0.8, 'body', 2], ['side', 0.3, 0.585, 'black', 1], ['side', -0.6, 0.59, 'black', 1], ['side', 0.3, 0.4, 'body', 2], ['side', 1.05, 0.85, 'body', 2], ['side', -1.4, 1.0, 'body', 2],
  ['side', 0.2, 0.25, 'body', 1], ['side', 0.888, 0.772, 'amber', 0],
  // The handles: a flap in a dark bowl
  ['side', -0.07, 0.868, 'black', 0], ['side', -0.07, 0.905, 'body', 0], ['side', -0.89, 0.903, 'black', 0], ['side', -0.89, 0.94, 'body', 0],
  ['side', FRONT, 0.05, 'tyre', 2], ['side', REAR, 0.05, 'tyre', 2], ['side', FRONT, 0.61, 'black', 1], ['side', REAR, 0.57, 'black', 1],
  // What goes round the corners: the lamps and both bumpers with their black band
  ['side', 1.56, 0.72, 'head lamp', 1], ['side', -1.55, 1.1, 'red lamp', 1], ['side', 1.55, 0.4, 'body', 2], ['side', -1.6, 0.4, 'body', 2], ['side', 1.5, 0.57, 'black', 1], ['side', -1.52, 0.56, 'black', 1],
  // The front: the grille with two slats and the badge, two round reflectors in each lamp, and the bumper with a wide opening
  ['front', 0.57, 0.72, 'head lamp', 2], ['front', 0.41, 0.71, 'head lamp', 1], ['front', 0.2, 0.7, 'black', 2], ['front', 0.2, 0.728, 'metal', 0], ['front', 0, 0.74, 'metal', 0],
  ['front', 0.55, 0.49, 'amber', 1], ['front', 0.5, 0.42, 'black', 1], ['front', 0, 0.468, 'plate', 1], ['front', 0.33, 0.5, 'black', 1], ['front', 0.3, 0.404, 'metal', 0], ['front', 0.41, 0.45, 'body', 1], ['front', 0.3, 0.57, 'black', 1], ['front', 0.3, 0.3, 'body', 1],
  ['front', 0, 0.9, 'body', 2], ['front', 0, 1.3, 'window', 2], ['front', 0.45, 1.2, 'window', 1], ['front', 0.1, 1.6, 'body', 2], ['front', 0.8, 1.1, 'body', 1],
  // The back: a wide window under the spoiler, high and narrow lamps beside it, the handle on the left, and the plate in the bumper
  ['back', 0, 1.3, 'window', 2], ['back', 0.35, 1.25, 'window', 1], ['back', 0, 0.85, 'body', 2], ['back', 0.57, 1.25, 'red lamp', 1], ['back', 0.61, 1.08, 'red lamp', 1], ['back', 0.6, 1.02, 'amber', 1], ['back', 0.61, 0.93, 'metal', 0],
  ['back', 0, 0.46, 'plate', 1], ['back', 0.29, 0.5, 'black', 1], ['back', 0.5, 0.47, 'red lamp', 0], ['back', 0.3, 0.585, 'black', 1], ['back', 0.3, 0.32, 'body', 2], ['back', 0, 1.605, 'black', 1],
  // From above
  ['top', 1.35, 0.3, 'body', 2], ['top', -0.6, 0, 'body', 2], ['top', -0.6, 0.4, 'body', 2], ['top', 0.7, 0, 'window', 2], ['top', 1.0, 0.2, 'black', 0], ['top', -1.5, 0.2, 'body', 1],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('kenari', lod, PLACES));

test('alloy wheels with six openings and four bolts', () => {
  const shape = look('kenari', 0);
  for (const [side, s] of [['right', 1], ['left', -1]]) for (const axle of [FRONT, REAR]) for (const [r, many] of [[0.13, 6], [0.043, 4]]) {
    const ring = Array.from({ length: 360 }, (_, i) => sees(shape, side, axle + s * Math.cos((i / 180) * Math.PI) * r, RADIUS + Math.sin((i / 180) * Math.PI) * r) === 'black');
    assert.equal(ring.filter((dark, i) => dark && !ring.at(i - 1)).length, many, `${side}, ${r} from the hub`);
  }
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('kenari', 1.4));

test('both number plates are there, and nothing lies over them', () => platesFree('kenari', [0.468, 0.46]));

test('dark lines run around the doors, the bonnet and the tailgate, and between the bumpers and the wings', () => {
  const wrong = [], { on, crossed } = lines('kenari'), near = (side, x, y) => Array.from({ length: 25 }, (_, i) => on(side, x + (i - 12) * 0.001, y)).includes(true);
  const doors = [[0.715, 0.8], [0.715, 0.68], [0.7, 0.36], [-0.234, 0.88], [-0.232, 0.7], [-0.25, 0.35], [-0.255, 1.2], [-0.262, 1.4], [-1.058, 0.9], [-1.06, 0.74], [-0.98, 0.59], [-0.875, 0.46], [-1.022, 1.2], [-1.0, 1.42]];
  const smooth = [['side', 0.3, 0.72], ['side', -0.6, 0.75], ['side', 1.05, 0.85], ['side', -1.35, 1.0], ['top', 1.35, 0], ['top', -0.6, 0.3], ['back', 0.25, 0.8]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!near(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (on(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    for (const x of [0.5, -0.5]) if (!crossed((d) => [side, x, 0.228 + d])) wrong.push(`no line above the sill at ${x}, ${side}`);
    for (const x of [1.2, 1.35]) if (!crossed((d) => ['top', x, s * (0.6 + d)])) wrong.push(`no line beside the bonnet at ${x}, ${side}`);
    for (const [x, y] of [[1.43, 0.608]]) if (!crossed((d) => [side, x + d, y])) wrong.push(`no line between bumper and wing at ${x}, ${side}`);
    if (!crossed((d) => ['back', s * (0.56 + d), 0.8])) wrong.push(`no line beside the tailgate, ${side}`);
  }
  if (!crossed((d) => ['back', 0.1, 0.645 + d])) wrong.push('no line below the tailgate');
  assert.deepEqual(wrong, []);
});

test('there is a flap for the petrol on the left side only', () => {
  const { on } = lines('kenari'), steps = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.001), edges = [[-1.24, 0.795, 1, 0], [-1.415, 0.795, 1, 0], [-1.33, 0.72, 0, 1], [-1.33, 0.87, 0, 1]];
  const found = (side) => edges.filter(([x, y, a, b]) => steps.some((d) => on(side, x + a * d, y + b * d))).length;
  assert.deepEqual([found('right'), found('left')], [0, 4]);
});

test('the flap for the petrol lies on the paint', () => flapOnThePaint('kenari', [[-1.33, 0.795], [-1.26, 0.795], [-1.4, 0.795], [-1.33, 0.85], [-1.33, 0.74]]));

test('the handle of the tailgate is on the left only, because it turns around its right edge', () => {
  const shape = look('kenari', 0);
  assert.deepEqual([-0.42, 0.42].map((z) => sees(shape, 'back', z, 0.885)), ['black', 'body']);
});

test('only the mirrors stand out at the sides, and their glass looks back', () => {
  for (const lod of [0, 1]) {
    const shape = look('kenari', lod), far = shape.points.filter((p) => Math.abs(p.at[2]) > SIZE.width / 2 + 0.02);
    assert.ok(far.length > 0, 'mirrors');
    for (const { at } of far) assert.ok(at[0] > 0.42 && at[0] < 0.65 && at[1] > 1.0 && at[1] < 1.2 && Math.abs(at[2]) < 0.92, `${at}`);
    if (!lod) for (const s of [-1, 1]) assert.equal(sees(shape, 'back', s * 0.79, 1.095), 'black');
  }
});

test('there are no dents in the doors', () => noDents('kenari', [-0.75, 0.55], [0.64, 0.8]));

test('two wipers lie on the windscreen', () => wipersOnTheGlass('kenari'));

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('kenari', [-0.8, 0.6]));

test('no streaks like dents above the rear wheels from the middle distance', () => noStreaks('kenari', [-1.3, -0.4, 0.68, 0.95]));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('kenari'));

test('the light runs on from the bonnet and the tailgate over the sides, without a crease', () => lightRunsOn('kenari', [0]));

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('kenari'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('kenari'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('kenari'));

test('the glass of every window touches its rubber all around', () => glassInItsRubber('kenari'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('kenari'));

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('kenari', 15));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('kenari'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('kenari'));
