// The Perodua Rusa of 1996, the van: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height and wheelbase are those of the data sheets. All other places were measured on a drawing, see docs/handover/rusa.md.
// Run: node --test tests/rusa.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DISTANCES, asBig, evenLines, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, look, noDents,
  noGaps, noHeavierThanOthers, noStreaks, plainOnWeakDevices, platesFree, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

const SIZE = { length: 3.88, width: 1.56, height: 1.845 };
const FRONT = 0.845, REAR = -1.235, RADIUS = 0.3073; // the axles, and 185/70 R14

// Near by the black strips along the doors stand out by 6 mm on each side.
test('it is as long, wide and high as the real one', () => asBig('rusa', { ...SIZE, strips: [0, 0.006, 0] }));

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('rusa', { front: FRONT, rear: REAR, radius: RADIUS, out: [0.67, 0.665] }));

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // Three windows on each side
  ['side', 0.6, 1.4, 'window', 2], ['side', -0.2, 1.45, 'window', 2], ['side', -1.1, 1.4, 'window', 2], ['side', 1.0, 1.3, 'window', 1], ['side', -1.43, 1.3, 'window', 1],
  ['side', 0.3, 1.45, 'body', 2], ['side', -0.67, 1.45, 'body', 2], ['side', -1.6, 1.4, 'body', 1], ['side', -0.9, 1.72, 'body', 1],
  // The doors, the wings, the sill, the black strip along the doors and the rail of the sliding door
  ['side', 0.8, 0.9, 'body', 2], ['side', -0.2, 0.9, 'body', 2], ['side', -0.2, 0.5, 'body', 2], ['side', -1.2, 1.05, 'body', 2], ['side', 1.6, 0.95, 'body', 1], ['side', 0.0, 0.32, 'body', 1],
  ['side', 0.8, 0.735, 'black', 1], ['side', -0.2, 0.735, 'black', 1], ['side', -1.1, 0.89, 'black', 1],
  ['side', FRONT, 0.05, 'tyre', 2], ['side', REAR, 0.05, 'tyre', 2], ['side', FRONT, 0.635, 'black', 1], ['side', REAR, 0.635, 'black', 1],
  // What goes round the corners: the lamps and both bumpers
  ['side', 1.74, 0.78, 'head lamp', 1], ['side', -1.76, 0.95, 'red lamp', 1], ['side', 1.6, 0.45, 'body', 2], ['side', -1.75, 0.45, 'body', 2],
  // The front: no grille between the lamps, a wide opening in the bumper, and the bar in front of it
  ['front', 0.53, 0.8, 'head lamp', 1], ['front', 0.5, 0.76, 'head lamp', 2], ['front', 0, 0.768, 'metal', 0], ['front', 0.2, 0.78, 'body', 2], ['front', 0.5, 0.5, 'black', 2], ['front', 0.33, 0.55, 'metal', 0], ['front', 0.1, 0.715, 'metal', 0],
  ['front', 0.5, 0.625, 'amber', 1], ['front', 0, 0.37, 'plate', 1], ['front', 0.45, 0.36, 'body', 1], ['front', 0, 0.95, 'body', 2], ['front', 0, 1.4, 'window', 2], ['front', 0.2, 1.75, 'body', 1],
  // The back: the window under the spoiler, the plate in a hollow of the tailgate, lamps that go on over the tailgate
  ['back', 0, 1.45, 'window', 2], ['back', 0.4, 1.35, 'window', 2], ['back', 0, 0.862, 'plate', 1], ['back', 0.29, 0.86, 'black', 1], ['back', 0.38, 0.87, 'body', 2], ['back', 0.56, 0.9, 'red lamp', 2], ['back', 0.7, 0.95, 'red lamp', 1],
  ['back', 0.685, 0.82, 'amber', 1], ['back', 0.53, 0.795, 'metal', 0], ['back', 0, 0.65, 'body', 2], ['back', 0.4, 0.42, 'body', 2],
  // From above
  ['top', 1.74, 0.3, 'body', 1], ['top', 0, 0, 'body', 2], ['top', -0.6, 0.3, 'body', 2], ['top', 1.3, 0.2, 'window', 1],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('rusa', lod, PLACES));

test('wheels with five openings and four bolts', () => {
  const shape = look('rusa', 0);
  for (const [side, s] of [['right', 1], ['left', -1]]) for (const axle of [FRONT, REAR]) for (const [r, many] of [[0.13, 5], [0.05, 4]]) {
    const ring = Array.from({ length: 360 }, (_, i) => sees(shape, side, axle + s * Math.cos((i / 180) * Math.PI) * r, RADIUS + Math.sin((i / 180) * Math.PI) * r) === 'black');
    assert.equal(ring.filter((dark, i) => dark && !ring.at(i - 1)).length, many, `${side}, ${r} from the hub`);
  }
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('rusa', 1.2));

test('both number plates are there, and nothing lies over them', () => platesFree('rusa', [0.366, 0.862]));

test('dark lines run around the doors, the small lid in front and the tailgate, and between the bumpers and the wings', () => {
  const wrong = [], { on, crossed } = lines('rusa'), near = (side, x, y) => Array.from({ length: 25 }, (_, i) => on(side, x + (i - 12) * 0.001, y)).includes(true);
  // The front door ends above the wheel, the gap between the doors goes on down to the sill.
  const doors = [[1.433, 0.9], [1.43, 0.8], [0.3, 0.9], [0.3, 1.4], [0.3, 0.5], [-0.69, 0.8], [-0.69, 0.5], [-0.69, 1.4]];
  const smooth = [['side', 0.8, 0.85], ['side', 1.433, 0.55], ['side', -0.2, 0.85], ['side', -1.1, 1.0], ['side', -1.6, 1.3], ['top', 0, 0], ['top', -0.6, 0.3], ['back', 0.38, 0.7]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!near(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (on(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    for (const x of [1.1, 0.6]) if (!crossed((d) => [side, x, 0.695 + d])) wrong.push(`no line below the front door at ${x}, ${side}`);
    for (const x of [0.1, -0.5]) if (!crossed((d) => [side, x, 0.33 + d])) wrong.push(`no line below the sliding door at ${x}, ${side}`);
    if (!crossed((d) => ['front', s * (0.618 + d), 1.0])) wrong.push(`no line beside the small lid, ${side}`);
    if (!crossed((d) => ['back', s * (0.63 + d), 0.7])) wrong.push(`no line beside the tailgate, ${side}`);
  }
  if (!crossed((d) => ['front', 0.1, 0.86 + d])) wrong.push('no line below the small lid');
  if (!crossed((d) => ['front', 0.1, 1.045 + d])) wrong.push('no line above the small lid');
  assert.deepEqual(wrong, []);
});

test('there is a flap for the petrol on the right side only', () => {
  const { on } = lines('rusa'), steps = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.001), edges = [[-1.53, 1.025, 1, 0], [-1.66, 1.025, 1, 0], [-1.595, 0.96, 0, 1], [-1.595, 1.09, 0, 1]];
  const found = (side) => edges.filter(([x, y, a, b]) => steps.some((d) => on(side, x + a * d, y + b * d))).length;
  assert.deepEqual([found('right'), found('left')], [4, 0]);
});

test('the flap for the petrol lies on the paint', () => flapOnThePaint('rusa', [[-1.595, 1.025], [-1.54, 1.025], [-1.65, 1.025], [-1.595, 1.08], [-1.595, 0.97]], 'right'));

test('above the doors only the mirrors stand out at the sides, and their glass looks back', () => {
  for (const lod of [0, 1]) {
    const shape = look('rusa', lod), far = shape.points.filter((p) => Math.abs(p.at[2]) > 0.79 && p.at[1] > 0.95);
    assert.ok(far.length > 0, 'mirrors');
    for (const { at } of far) assert.ok(at[0] > 1.2 && at[0] < 1.45 && at[1] > 1.1 && at[1] < 1.32 && Math.abs(at[2]) < 0.97, `${at}`);
    if (!lod) for (const s of [-1, 1]) assert.equal(sees(shape, 'back', s * 0.85, 1.21), 'black');
  }
});

test('there are no dents in the doors', () => noDents('rusa', [-0.6, 1.3], [0.77, 0.94]));

test('two wipers lie on the windscreen', () => wipersOnTheGlass('rusa'));

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('rusa', [-0.86, 0.47], [0.7, 0.765]));

test('no streaks like dents above the rear wheels from the middle distance', () => noStreaks('rusa', [-1.4, -0.5, 0.94, 1.1]));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('rusa'));

test('the light runs on over the sides, without a crease', () => lightRunsOn('rusa', [0]));

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('rusa'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('rusa'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('rusa'));

test('the glass of every window touches its rubber all around', () => glassInItsRubber('rusa'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('rusa'));

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('rusa', 15));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('rusa'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('rusa'));
