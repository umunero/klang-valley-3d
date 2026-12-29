// The Proton Waja, in the form that was sold as Impian in Britain: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height, wheelbase and tyres are those of the data sheets. All other places were measured on a drawing, see docs/handover/waja.md.
// Run: node --test tests/waja.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DISTANCES, asBig, evenLines, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, look, noDents,
  noGaps, noHeavierThanOthers, noStreaks, plainOnWeakDevices, platesFree, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

const SIZE = { length: 4.465, width: 1.74, height: 1.42 };
const FRONT = 1.378, REAR = -1.222, RADIUS = 0.298; // the axles, and 195/55 R15

test('it is as long, wide and high as the real one', () => asBig('waja', SIZE));

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('waja', { front: FRONT, rear: REAR, radius: RADIUS, out: [0.745, 0.745] }));

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // The windows of the doors, the pillar between them, the dark corner that carries the mirror, and the fixed pane behind the rear door
  ['side', 0.1, 1.15, 'window', 1], ['side', 0.4, 1.07, 'window', 1], ['side', -0.17, 1.25, 'window', 1], ['side', -0.6, 1.15, 'window', 2], ['side', -1.0, 1.04, 'window', 1],
  ['side', 0.72, 0.97, 'black', 0], ['side', -0.222, 1.1, 'body', 0], ['side', -0.55, 1.375, 'body', 1], ['side', -1.4, 0.95, 'body', 2], ['side', -1.17, 1.05, 'window', 1], ['side', -1.06, 1.17, 'window', 1],
  // Doors, sills and wings, and the mouldings
  ['side', 0.4, 0.75, 'body', 2], ['side', -0.6, 0.75, 'body', 2], ['side', 1.2, 0.8, 'body', 2], ['side', -1.7, 0.8, 'body', 2], ['side', 0.2, 0.3, 'body', 1], ['side', 1.013, 0.611, 'amber', 0], ['side', 0.4, 0.615, 'body', 0],
  // The handles: a flap in a dark bowl
  ['side', -0.018, 0.845, 'black', 0], ['side', -0.018, 0.883, 'body', 0], ['side', -0.96, 0.872, 'black', 0], ['side', -0.96, 0.91, 'body', 0],
  ['side', FRONT, 0.05, 'tyre', 2], ['side', REAR, 0.05, 'tyre', 2], ['side', FRONT, 0.665, 'black', 1], ['side', REAR, 0.655, 'black', 1],
  // What goes round the corners: the lamps and both bumpers
  ['side', 2.03, 0.7, 'head lamp', 1], ['side', -2.08, 0.73, 'red lamp', 1], ['side', 1.9, 0.5, 'body', 2], ['side', -1.9, 0.55, 'body', 2],
  // The front: the grille with a V in the colour of the car and the badge in it, the lamps, the plate, the wide opening below it, and the indicators over the fog lamps
  ['front', 0.55, 0.7, 'head lamp', 2], ['front', 0.25, 0.69, 'black', 1], ['front', 0.25, 0.6785, 'metal', 0], ['front', 0, 0.735, 'metal', 0], ['front', 0.085, 0.76, 'body', 0], ['front', 0.63, 0.475, 'amber', 1],
  ['front', 0, 0.522, 'plate', 1], ['front', 0.4, 0.55, 'body', 2], ['front', 0.2, 0.4, 'black', 1], ['front', 0.585, 0.409, 'head lamp', 0], ['front', 0.65, 0.43, 'black', 0], ['front', 0.78, 0.4, 'body', 1],
  ['front', 0, 0.87, 'body', 2], ['front', 0, 1.15, 'window', 2], ['front', 0.45, 1.15, 'window', 1], ['front', 0.1, 1.39, 'body', 2], ['front', 0.845, 1.035, 'body', 1],
  // The back: the rear window, the boot lid with the plate and a bright strip, the third brake lamp, and the lamps
  ['back', 0, 1.2, 'window', 2], ['back', 0.45, 1.2, 'window', 1], ['back', 0, 1.39, 'body', 1], ['back', 0.35, 0.98, 'body', 2], ['back', 0.5, 0.74, 'red lamp', 1], ['back', 0.69, 0.8, 'amber', 1], ['back', 0.62, 0.79, 'metal', 0],
  ['back', 0.15, 0.915, 'metal', 0], ['back', 0, 0.825, 'plate', 1], ['back', 0, 0.55, 'body', 2],
  // From above
  ['top', 1.6, 0.2, 'body', 2], ['top', -0.6, 0, 'body', 2], ['top', -0.6, 0.4, 'body', 2], ['top', 0.7, 0, 'window', 2], ['top', 1.05, 0.2, 'black', 0], ['top', -1.4, 0, 'window', 2], ['top', -1.9, 0.2, 'body', 2],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('waja', lod, PLACES));

test('alloy wheels with six openings and four bolts', () => {
  const shape = look('waja', 0);
  for (const [side, s] of [['right', 1], ['left', -1]]) for (const axle of [FRONT, REAR]) for (const [r, many] of [[0.13, 6], [0.044, 4]]) {
    const ring = Array.from({ length: 360 }, (_, i) => sees(shape, side, axle + s * Math.cos((i / 180) * Math.PI) * r, RADIUS + Math.sin((i / 180) * Math.PI) * r) === 'black');
    assert.equal(ring.filter((dark, i) => dark && !ring.at(i - 1)).length, many, `${side}, ${r} from the hub`);
  }
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('waja', 1.9));

test('both number plates are there, and nothing lies over them', () => platesFree('waja', [0.522, 0.825]));

test('dark lines run around the doors, the bonnet and the boot lid, and between the bumpers and the wings', () => {
  const wrong = [], { on, crossed } = lines('waja'), near = (side, x, y) => Array.from({ length: 25 }, (_, i) => on(side, x + (i - 12) * 0.001, y)).includes(true);
  const doors = [[0.928, 0.8], [0.926, 0.5], [0.918, 0.4], [-0.177, 0.87], [-0.172, 0.55], [-0.172, 0.42], [-0.222, 1.15], [-1.15, 0.85], [-1.052, 0.695], [-0.852, 0.53], [-1.052, 1.08], [-0.952, 1.222]];
  const smooth = [['side', 0.3, 0.75], ['side', -0.6, 0.72], ['side', 1.2, 0.8], ['side', -1.3, 0.93], ['top', 1.6, 0], ['top', -0.6, 0.3], ['top', -1.9, 0], ['back', 0.35, 0.8]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!near(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (on(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    for (const x of [0.5, -0.5]) if (!crossed((d) => [side, x, 0.355 + d])) wrong.push(`no line above the sill at ${x}, ${side}`);
    for (const [x, z] of [[1.29, 0.66], [1.6, 0.65]]) if (!crossed((d) => ['top', x, s * (z + d)])) wrong.push(`no line beside the bonnet at ${x}, ${side}`);
    for (const [x, y] of [[1.6, 0.6]]) if (!crossed((d) => [side, x + d, y])) wrong.push(`no line between bumper and wing at ${x}, ${side}`);
    if (!crossed((d) => ['back', s * (0.4 + d), 0.8])) wrong.push(`no line beside the boot lid, ${side}`);
  }
  for (const y of [0.63, 0.64]) if (!crossed((d) => ['right', -1.7, y + d])) wrong.push('no line above the rear bumper');
  if (!crossed((d) => ['back', 0.1, 0.66 + d])) wrong.push('no line below the boot lid');
  assert.deepEqual(wrong, []);
});

test('there is a flap for the petrol on the left side only', () => {
  const { on } = lines('waja'), steps = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.001), edges = [[-1.342, 0.835, 1, 0], [-1.512, 0.835, 1, 0], [-1.427, 0.757, 0, 1], [-1.427, 0.912, 0, 1]];
  const found = (side) => edges.filter(([x, y, a, b]) => steps.some((d) => on(side, x + a * d, y + b * d))).length;
  assert.deepEqual([found('right'), found('left')], [0, 4]);
});

test('the flap for the petrol lies on the paint', () => flapOnThePaint('waja', [[-1.427, 0.836], [-1.36, 0.835], [-1.49, 0.835], [-1.427, 0.89], [-1.427, 0.78]]));

test('only the mirrors stand out at the sides, and their glass looks back', () => {
  for (const lod of [0, 1]) {
    const shape = look('waja', lod), far = shape.points.filter((p) => Math.abs(p.at[2]) > SIZE.width / 2 + 0.02);
    assert.ok(far.length > 0, 'mirrors');
    for (const { at } of far) assert.ok(at[0] > 0.47 && at[0] < 0.65 && at[1] > 0.96 && at[1] < 1.1 && Math.abs(at[2]) < 0.96, `${at}`);
    if (!lod) for (const s of [-1, 1]) assert.equal(sees(shape, 'back', s * 0.845, 1.035), 'black');
  }
});

test('there are no dents in the doors', () => noDents('waja', [-0.7, 0.8], [0.68, 0.8]));

test('two wipers lie on the windscreen', () => wipersOnTheGlass('waja'));

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('waja', [-0.7, 0.8]));

test('no streaks like dents above the rear wheels from the middle distance', () => noStreaks('waja', [-1.3, -0.4, 0.75, 0.95]));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('waja'));

test('the light runs on from the bonnet and the boot lid over the sides, without a crease', () => lightRunsOn('waja', [0]));

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('waja'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('waja'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('waja'));

test('the glass of every window touches its rubber all around', () => glassInItsRubber('waja'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('waja'));

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('waja', 15));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('waja'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('waja'));
