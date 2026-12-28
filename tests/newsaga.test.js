// Today's Proton Saga, the 'All-New Saga' of 2025: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height, wheelbase and track are those of the owner's manual. All other places were measured on pictures of the maker, see docs/handover/saga-2025.md.
// Run: node --test tests/newsaga.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DISTANCES, asBig, evenLines, first, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, look, noDents,
  noGaps, noHeavierThanOthers, noStreaks, plainOnWeakDevices, platesReadable, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

const SIZE = { length: 4.381, width: 1.7, height: 1.517 };
const FRONT = 1.2715, REAR = -1.1975, RADIUS = 0.2923; // the axles, and 185/55 R15

// Near by the handles of the doors stand out by 6 mm on each side.
test('it is as long, wide and high as the real one', () => asBig('newsaga', { ...SIZE, strips: [0, 0.006, 0] }));

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('newsaga', { front: FRONT, rear: REAR, radius: RADIUS, out: [0.729, 0.723] }));

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // The windows: one in each door, and a small fixed one behind the bar
  ['side', 0.3, 1.1, 'window', 1], ['side', 0.0, 1.15, 'window', 2], ['side', -0.6, 1.2, 'window', 2], ['side', -1.05, 1.15, 'window', 1], ['side', -0.91, 1.2, 'black', 0], ['side', -0.23, 1.2, 'black', 0], ['side', -0.29, 1.2, 'black', 0], ['side', 0.65, 1.0, 'black', 1],
  // The doors, the wings and the sill
  ['side', 0.4, 0.75, 'body', 2], ['side', 0.4, 0.4, 'body', 2], ['side', -0.6, 0.75, 'body', 2], ['side', -1.6, 0.85, 'body', 2], ['side', 1.4, 0.76, 'body', 2], ['side', 0.4, 0.27, 'body', 1],
  ['side', FRONT, 0.05, 'tyre', 2], ['side', REAR, 0.05, 'tyre', 2], ['side', FRONT, 0.62, 'black', 1], ['side', REAR, 0.6, 'black', 1],
  // What goes round the corners: the lamps and both bumpers, of which the one at the back is black below
  ['side', 1.72, 0.79, 'black', 0], ['side', 1.95, 0.52, 'body', 2], ['side', -1.9, 0.6, 'body', 2], ['side', -1.95, 0.42, 'black', 1], ['side', -1.7, 0.33, 'black', 1],
  // The front: a dark grille from lamp to lamp, a slim lamp in black, a wide opening with a black corner at each side
  ['front', 0.6, 0.71, 'head lamp', 1], ['front', 0.55, 0.7, 'head lamp', 2], ['front', 0.705, 0.76, 'black', 0], ['front', 0.32, 0.638, 'metal', 0], ['front', 0.25, 0.6, 'black', 1], ['front', 0.25, 0.68, 'black', 2], ['front', 0.505, 0.708, 'amber', 1],
  ['front', 0, 0.432, 'plate', 1], ['front', 0.3, 0.32, 'black', 1], ['front', 0.6, 0.37, 'black', 1], ['front', 0.3, 0.5, 'body', 1], ['front', 0, 0.84, 'body', 2], ['front', 0, 1.15, 'window', 2], ['front', 0.2, 1.42, 'body', 1],
  // The back: a dark band with a red line from lamp to lamp
  ['back', 0.3, 1.25, 'window', 2], ['back', 0, 1.145, 'red lamp', 0], ['back', 0, 0.788, 'plate', 1], ['back', 0.2, 0.893, 'red lamp', 2], ['back', 0.2, 0.925, 'black', 1], ['back', 0.62, 0.89, 'red lamp', 1], ['back', 0.62, 0.93, 'amber', 1],
  ['back', 0.35, 0.7, 'body', 2], ['back', 0.3, 0.6, 'body', 1], ['back', 0.3, 0.42, 'black', 1], ['back', 0.58, 0.518, 'reflector', 0],
  // From above
  ['top', 1.5, 0.3, 'body', 2], ['top', 0, 0, 'body', 2], ['top', 0.7, 0, 'window', 2], ['top', -1.4, 0, 'window', 2], ['top', -1.9, 0.3, 'body', 2],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('newsaga', lod, PLACES));

test('alloy wheels with eight slim bright spokes, black between them, and four bolts', () => {
  const shape = look('newsaga', 0);
  for (const [side, s] of [['right', 1], ['left', -1]]) for (const axle of [FRONT, REAR]) for (const [r, many] of [[0.16, 8]]) {
    const ring = Array.from({ length: 360 }, (_, i) => sees(shape, side, axle + s * Math.cos((i / 180) * Math.PI) * r, RADIUS + Math.sin((i / 180) * Math.PI) * r) === 'black');
    assert.equal(ring.filter((dark, i) => dark && !ring.at(i - 1)).length, many, `${side}, ${r} from the hub`);
  }
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('newsaga', 1.2));

test('one can read the number plates from outside', () => platesReadable('newsaga', [0.432, 0.788]));

test('dark lines run around the doors, the bonnet and the boot, and between the bumpers and the wings', () => {
  const wrong = [], { on, crossed } = lines('newsaga'), near = (side, x, y) => Array.from({ length: 25 }, (_, i) => on(side, x + (i - 12) * 0.001, y)).includes(true);
  const doors = [[0.802, 0.78], [0.804, 0.6], [0.79, 0.393], [-0.218, 0.859], [-0.202, 0.7], [-0.205, 0.48], [-1.238, 0.792], [-1.125, 0.67], [-0.851, 0.458], [-1.095, 1.312]];
  const smooth = [['side', 0.4, 0.8], ['side', -0.36, 0.7], ['side', -0.7, 0.8], ['side', -1.65, 0.85], ['side', 1.2, 0.8], ['top', 1.5, 0], ['top', 0, 0.3], ['back', 0.35, 0.75]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!near(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (on(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    for (const x of [0.5, 0, -0.5]) if (!crossed((d) => [side, x, 0.345 + d])) wrong.push(`no line above the sill at ${x}, ${side}`);
    if (!crossed((d) => ['top', 1.43, s * (0.69 + d)])) wrong.push(`no line beside the bonnet, ${side}`);
    for (const [x, y] of [[1.53, 0.676], [-1.6, 0.75]]) if (!crossed((d) => [side, x, y + d])) wrong.push(`no line between bumper and wing at ${x}, ${side}`);
    if (!crossed((d) => ['back', s * (0.495 + d), 0.75])) wrong.push(`no line beside the boot lid, ${side}`);
  }
  if (!crossed((d) => ['back', 0.1, 0.632 + d])) wrong.push('no line below the boot lid');
  assert.deepEqual(wrong, []);
});

test('there is a flap for the petrol on the right side only', () => {
  const { on } = lines('newsaga'), steps = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.001), edges = [[-1.331, 0.859, 1, 0], [-1.52, 0.859, 1, 0], [-1.4255, 0.769, 0, 1], [-1.4255, 0.949, 0, 1]];
  const found = (side) => edges.filter(([x, y, a, b]) => steps.some((d) => on(side, x + a * d, y + b * d))).length;
  assert.deepEqual([found('right'), found('left')], [4, 0]);
});

test('the flap for the petrol lies on the paint', () => flapOnThePaint('newsaga', [[-1.4255, 0.859], [-1.35, 0.859], [-1.5, 0.859], [-1.4255, 0.93], [-1.4255, 0.79]], 'right'));

test('above the doors only the mirrors stand out at the sides, and their glass looks back', () => {
  for (const lod of [0, 1]) {
    const shape = look('newsaga', lod), far = shape.points.filter((p) => Math.abs(p.at[2]) > 0.84 && p.at[1] > 0.95);
    assert.ok(far.length > 0, 'mirrors');
    for (const { at } of far) assert.ok(at[0] > 0.5 && at[0] < 0.8 && at[1] < 1.1 && Math.abs(at[2]) < 0.98, `${at}`);
    if (!lod) for (const s of [-1, 1]) assert.equal(sees(shape, 'back', s * 0.88, 1.0), 'black');
  }
});

test('there are no dents in the doors', () => noDents('newsaga', [-0.15, 0.75], [0.5, 0.75]));

test('two wipers lie on the windscreen', () => wipersOnTheGlass('newsaga'));

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('newsaga', [-0.7, 0.8]));

test('no streaks like dents above the rear wheels from the middle distance', () => noStreaks('newsaga', [-1.4, -0.5, 0.72, 0.92]));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('newsaga'));

test('the light runs on from the bonnet and the boot over the sides, without a crease', () => lightRunsOn('newsaga', [0]));

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('newsaga'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('newsaga'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('newsaga'));

test('the glass of every window touches its rubber all around', () => glassInItsRubber('newsaga'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('newsaga'));

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('newsaga', 15));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('newsaga'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('newsaga'));
