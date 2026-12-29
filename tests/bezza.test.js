// The first Perodua Bezza, the 1.3 of 2016 to 2019: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height, wheelbase and tyres are those of the data sheets. All other places were measured on a drawing, see docs/handover/bezza.md.
// Run: node --test tests/bezza.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DISTANCES, asBig, evenLines, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, look, noDents,
  noGaps, noHeavierThanOthers, noStreaks, plainOnWeakDevices, platesFree, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

const SIZE = { length: 4.17, width: 1.62, height: 1.525 };
const FRONT = 1.335, REAR = -1.12, RADIUS = 0.2915; // the axles, and 175/65 R14

// Near by the handles of the doors stand out by 8 mm on each side, as on the drawing.
test('it is as long, wide and high as the real one', () => asBig('bezza', { ...SIZE, strips: [-0.008, 0, 0] }));

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('bezza', { front: FRONT, rear: REAR, radius: RADIUS, out: [0.7125, 0.7] }));

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // The windows of the doors, and the pillar between them, which has the colour of the car
  ['side', 0.2, 1.2, 'window', 1], ['side', 0.5, 1.1, 'window', 1], ['side', 0, 1.36, 'window', 1], ['side', -0.4, 1.2, 'window', 2], ['side', -0.95, 1.17, 'window', 1], ['side', -0.767, 1.2, 'black', 0],
  ['side', 0.98, 0.96, 'black', 1], ['side', -0.12, 1.2, 'body', 1], ['side', -0.19, 1.2, 'body', 1], ['side', -0.5, 1.45, 'body', 1], ['side', -1.25, 1.18, 'body', 2],
  // Doors, sills and wings
  ['side', 0.3, 0.7, 'body', 2], ['side', -0.5, 0.7, 'body', 2], ['side', 1.2, 0.78, 'body', 2], ['side', -1.5, 0.85, 'body', 2], ['side', 0.2, 0.26, 'body', 1],
  ['side', FRONT, 0.05, 'tyre', 2], ['side', REAR, 0.05, 'tyre', 2], ['side', FRONT, 0.62, 'black', 1], ['side', REAR, 0.62, 'black', 1],
  // What goes round the corners: the lamps and both bumpers
  ['side', 1.8, 0.76, 'head lamp', 1], ['side', 1.67, 0.81, 'head lamp', 1], ['side', -1.75, 0.95, 'red lamp', 1], ['side', -1.87, 0.9, 'red lamp', 1], ['side', 1.85, 0.55, 'body', 2], ['side', -1.8, 0.6, 'body', 2],
  // The front: the grille with the badge, the lamps beside it, the plate, and a wide opening with a fog lamp at each end
  ['front', 0.55, 0.73, 'head lamp', 2], ['front', 0.68, 0.77, 'head lamp', 1], ['front', 0.2, 0.69, 'black', 1], ['front', 0.2, 0.714, 'metal', 0], ['front', 0, 0.683, 'metal', 0],
  ['front', 0, 0.505, 'plate', 1], ['front', 0.35, 0.55, 'body', 2], ['front', 0.2, 0.375, 'black', 1], ['front', 0.607, 0.41, 'head lamp', 1], ['front', 0.685, 0.46, 'black', 0], ['front', 0.55, 0.265, 'body', 1],
  ['front', 0, 0.85, 'body', 2], ['front', 0, 1.25, 'window', 2], ['front', 0.45, 1.2, 'window', 1], ['front', 0, 1.47, 'body', 2], ['front', 0.87, 1.09, 'body', 1],
  // The back: a strip from lamp to lamp, clear behind their glass, the plate below it, and red reflectors in the dark field of the bumper
  ['back', 0, 1.3, 'window', 2], ['back', 0.4, 1.3, 'window', 1], ['back', 0, 1.12, 'body', 2], ['back', 0.3, 1.01, 'metal', 0], ['back', 0.6, 1, 'metal', 0], ['back', 0.68, 1.01, 'amber', 0], ['front', 0.452, 0.705, 'amber', 1], ['back', 0.62, 0.9, 'red lamp', 1], ['back', 0.6, 1.055, 'red lamp', 1],
  ['back', 0, 0.86, 'plate', 1], ['back', 0.36, 0.86, 'body', 2], ['back', 0.2, 0.72, 'body', 2], ['back', 0.3, 0.55, 'body', 2], ['back', 0.45, 0.455, 'reflector', 0], ['back', 0.2, 0.42, 'black', 1],
  // From above
  ['top', 1.6, 0.3, 'body', 2], ['top', -0.3, 0, 'body', 2], ['top', -0.3, 0.4, 'body', 2], ['top', 0.8, 0, 'window', 2], ['top', 1.17, 0.2, 'black', 1], ['top', -1.3, 0, 'window', 2], ['top', -1.85, 0.3, 'body', 2],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('bezza', lod, PLACES));

test('alloy wheels with ten openings, five of them wide and five narrow', () => {
  const shape = look('bezza', 0);
  for (const [side, s] of [['right', 1], ['left', -1]]) for (const axle of [FRONT, REAR]) {
    const ring = Array.from({ length: 360 }, (_, i) => sees(shape, side, axle + s * Math.cos((i / 180) * Math.PI) * 0.165, RADIUS + Math.sin((i / 180) * Math.PI) * 0.165) === 'black');
    const wide = ring.flatMap((open, i) => (open && !ring.at(i - 1) ? [Array.from({ length: 360 }, (_, n) => n).find((n) => !ring[(i + n) % 360])] : []));
    assert.equal(wide.length, 10, `${side}: ${wide}`);
    const [even, odd] = [0, 1].map((k) => wide.filter((_, i) => i % 2 === k)), [big, small] = even[0] > odd[0] ? [even, odd] : [odd, even];
    assert.ok(Math.min(...big) > Math.max(...small), `wide and narrow by turns: ${wide}`);
  }
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('bezza', 1.4));

test('both number plates are there, and nothing lies over them', () => platesFree('bezza', [0.505, 0.86]));

test('dark lines run around the doors, the bonnet and the boot lid, and between the bumpers and the wings', () => {
  const wrong = [], { on, crossed } = lines('bezza'), near = (side, x, y) => Array.from({ length: 25 }, (_, i) => on(side, x + (i - 12) * 0.001, y)).includes(true);
  const doors = [[0.945, 0.85], [0.946, 0.7], [0.937, 0.5], [-0.128, 0.9], [-0.125, 0.7], [-0.128, 0.5], [-0.15, 1.2], [-0.168, 1.4], [-1.1, 1], [-1.055, 0.9], [-0.95, 0.738], [-0.8, 0.55], [-1.13, 1.2], [-1, 1.315]];
  const smooth = [['side', 0.3, 0.72], ['side', -0.5, 0.65], ['side', 1.2, 0.8], ['side', -1.4, 0.8], ['top', 1.5, 0], ['top', -0.3, 0.3], ['back', 0.2, 0.75]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!near(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (on(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    for (const x of [0.5, -0.4]) if (!crossed((d) => [side, x, 0.22 + d])) wrong.push(`no line above the sill at ${x}, ${side}`);
    for (const x of [1.35, 1.5]) if (!crossed((d) => ['top', x, s * (0.6 + d)])) wrong.push(`no line beside the bonnet at ${x}, ${side}`);
    for (const [x, y] of [[1.64, 0.655], [-1.667, 0.74]]) if (!crossed((d) => [side, x - 0.075 + d, y])) wrong.push(`no line between bumper and wing at ${x}, ${side}`);
    if (!crossed((d) => ['back', s * (0.4 + d), 0.8])) wrong.push(`no line beside the boot lid, ${side}`);
  }
  if (!crossed((d) => ['back', 0.1, 0.6 + d])) wrong.push('no line below the boot lid');
  assert.deepEqual(wrong, []);
});

test('there is a flap for the petrol on the left side only', () => {
  const { on } = lines('bezza'), steps = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.001), edges = [[-1.135, 0.85, 1, 0], [-1.358, 0.85, 1, 0], [-1.25, 0.758, 0, 1], [-1.25, 0.937, 0, 1]];
  const found = (side) => edges.filter(([x, y, a, b]) => steps.some((d) => on(side, x + a * d, y + b * d))).length;
  assert.deepEqual([found('right'), found('left')], [0, 4]);
});

test('the flap for the petrol lies on the paint', () => flapOnThePaint('bezza', [[-1.2465, 0.8475], [-1.17, 0.8475], [-1.32, 0.8475], [-1.2465, 0.91], [-1.2465, 0.785]]));

test('a fin stands on the roof in the middle of its rear edge, and nothing else', () => {
  const high = look('bezza', 0).points.filter((p) => p.at[1] > SIZE.height + 0.002);
  assert.ok(high.length > 0 && high.every((p) => p.what === 'black' && Math.abs(p.at[2]) < 0.04 && p.at[0] < -0.75 && p.at[0] > -1 && p.at[1] < 1.56));
});

test('only the mirrors stand out at the sides, and their glass looks back', () => {
  for (const lod of [0, 1]) {
    const shape = look('bezza', lod), far = shape.points.filter((p) => Math.abs(p.at[2]) > SIZE.width / 2 + 0.02);
    assert.ok(far.length > 0, 'mirrors');
    for (const { at } of far) assert.ok(at[0] > 0.7 && at[0] < 0.96 && at[1] > 0.93 && at[1] < 1.15 && Math.abs(at[2]) < 1, `${at}`);
    if (!lod) for (const s of [-1, 1]) assert.equal(sees(shape, 'back', s * 0.87, 1.05), 'black');
  }
});

test('there are no dents in the doors', () => noDents('bezza', [-0.55, 0.75], [0.5, 0.78]));

test('two wipers lie on the windscreen', () => wipersOnTheGlass('bezza'));

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('bezza', [-0.6, 0.8]));

test('no streaks like dents above the rear wheels from the middle distance, only the line along the shoulder', () => noStreaks('bezza', [-1.3, -0.4, 0.66, 0.95], 6));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('bezza'));

test('the light runs on from the bonnet and the boot over the sides, without a crease', () => lightRunsOn('bezza'));

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('bezza'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('bezza'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('bezza'));

test('the glass of every window touches its rubber all around', () => glassInItsRubber('bezza'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('bezza'));

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('bezza', 15));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('bezza'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('bezza'));
