// The first Proton Saga, the saloon of 1985: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height, wheelbase and tyres are those of the catalogues. All other places were measured on photos of real cars, see docs/handover/saga.md.
// Run: node --test tests/saga.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DISTANCES, PLATE, asBig, close, evenLines, first, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, look, noDents, noGaps,
  noHeavierThanOthers, plainOnWeakDevices, platesFree, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

const SIZE = { length: 4.28, width: 1.635, height: 1.36, strips: 0.0125 };
const FRONT = 1.29, REAR = -1.09, RADIUS = 0.289; // the axles, and 155/80 R13

test('it is as long, wide and high as the real one', () => asBig('saga', SIZE));

test('the strips on the doors are the widest place, apart from the mirrors', () => {
  for (const lod of [0, 1]) {
    const out = look('saga', lod).points.filter((p) => p.what === 'black' && p.at[1] > 0.55 && p.at[1] < 0.7).map((p) => Math.abs(p.at[2]));
    close(Math.max(...out) * 2, SIZE.width, 0.008, `${DISTANCES[lod]}: over the strips`);
  }
});

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('saga', { front: FRONT, rear: REAR, radius: RADIUS, out: [0.695, 0.67] }));

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // The windows of the doors: black frames, a black strip below them, and between them pillars in the colour of the car
  ['side', 0.3, 1.02, 'window', 2], ['side', 0.55, 0.95, 'window', 1], ['side', 0, 0.94, 'window', 1], ['side', -0.5, 1.1, 'window', 2], ['side', -0.98, 0.97, 'window', 1],
  ['side', -0.654, 1.1, 'black', 0], ['side', 0.3, 0.866, 'black', 1], ['side', -0.7, 0.902, 'black', 1], ['side', 0.69, 0.89, 'black', 1],
  ['side', -0.187, 1.115, 'body', 1], ['side', -0.224, 1.115, 'body', 0], ['side', -0.915, 1.165, 'body', 0], ['side', 0.625, 1.02, 'body', 1], ['side', -1.15, 1.09, 'body', 2], ['side', -0.5, 1.332, 'body', 1],
  // Doors, sills and wings, with a black strip from wheel to wheel and on to the tail lamps
  ['side', -0.5, 0.8, 'body', 2], ['side', 0.5, 0.73, 'body', 2], ['side', 1.05, 0.78, 'body', 2], ['side', -1.6, 0.85, 'body', 2], ['side', -0.5, 0.45, 'body', 2], ['side', -0.1, 0.27, 'body', 1],
  ['side', 0.4, 0.613, 'black', 1], ['side', -0.6, 0.631, 'black', 1], ['side', -1.5, 0.66, 'black', 1], ['side', 0.95, 0.603, 'black', 0],
  ['side', -0.02, 0.805, 'black', 0], ['side', -0.91, 0.834, 'black', 0], ['side', -0.02, 0.77, 'body', 0], ['side', -0.91, 0.795, 'body', 0], // the handles: dark above, a bowl below
  ['side', FRONT, 0.05, 'tyre', 2], ['side', REAR, 0.05, 'tyre', 2], ['side', FRONT, 0.643, 'black', 1], ['side', REAR, 0.593, 'black', 1],
  // What goes round the corners: the clear lamps and the black strip in front, the amber lamps behind, and both bumpers
  ['side', 1.89, 0.665, 'head lamp', 1], ['side', 1.74, 0.57, 'black', 1], ['side', 1.62, 0.576, 'amber', 0], ['side', -1.96, 0.77, 'amber', 1],
  ['side', 1.8, 0.46, 'body', 2], ['side', -1.8, 0.53, 'body', 2], ['side', -1.7, 0.39, 'body', 1],
  // The front: a panel in the colour of the car between the lamps, with four slots and the badge, a black strip below, and the bumper with its lamps
  ['front', 0.5, 0.665, 'head lamp', 2], ['front', 0.69, 0.66, 'head lamp', 1], ['front', 0.2, 0.685, 'body', 1], ['front', 0.2, 0.642, 'black', 1], ['front', 0.2, 0.615, 'black', 1],
  ['front', 0, 0.688, 'paint', 0], ['front', 0, 0.615, 'metal', 0], ['front', 0.2, 0.565, 'black', 1], ['front', 0.6, 0.565, 'black', 1],
  ['front', 0.3, 0.52, 'body', 2], ['front', 0.53, 0.461, 'amber', 1], ['front', 0.36, 0.46, 'body', 0], ['front', 0, 0.425, 'plate', 1], ['front', 0.33, 0.4, 'black', 1], ['front', 0, 0.34, 'body', 1], ['front', 0.65, 0.47, 'body', 1],
  ['front', 0, 0.82, 'body', 2], ['front', 0, 1.115, 'window', 2], ['front', 0.5, 1, 'window', 1], ['front', 0.595, 1.1, 'body', 1], ['front', 0, 1.345, 'body', 2], ['front', 0.85, 0.93, 'black', 1],
  // The back: a black panel with the plate between the lamps, which are amber, red and clear from the outside in
  ['back', 0, 1.16, 'window', 2], ['back', 0.45, 1.06, 'window', 1], ['back', 0.3, 1.27, 'window', 0], ['back', 0.6, 1.1, 'body', 1], ['back', 0.3, 0.915, 'body', 2], ['back', 0, 0.898, 'metal', 0],
  ['back', 0.665, 0.775, 'amber', 1], ['back', 0.5, 0.775, 'red lamp', 2], ['back', 0.365, 0.775, 'metal', 0], ['back', 0.29, 0.775, 'black', 1], ['back', 0, 0.78, 'plate', 1],
  ['back', 0.3, 0.693, 'body', 1], ['back', 0, 0.62, 'body', 2], ['back', 0.5, 0.46, 'body', 1],
  // From above
  ['top', 1.4, 0.3, 'body', 2], ['top', -0.5, 0, 'body', 2], ['top', -0.5, 0.4, 'body', 2], ['top', -1.75, 0, 'body', 2], ['top', 0.6, 0, 'window', 2], ['top', -1.2, 0, 'window', 2],
  ['top', 0.97, 0.2, 'black', 1], ['top', 2.07, 0.3, 'body', 1], ['top', -2.1, 0.3, 'body', 1],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('saga', lod, PLACES));

test('steel wheels with eight slots, and caps in the colour of the car with a black middle', () => {
  const shape = look('saga', 0);
  for (const axle of [FRONT, REAR]) {
    const round = (r) => Array.from({ length: 48 }, (_, i) => sees(shape, 'right', axle + Math.cos((i / 48) * Math.PI * 2) * r, RADIUS + Math.sin((i / 48) * Math.PI * 2) * r));
    assert.ok(round(0.01).every((w) => w === 'black'), `middle: ${round(0.01)}`);
    assert.ok(round(0.07).every((w) => w === 'body'), `cap: ${round(0.07)}`);
    assert.ok(round(0.155).every((w) => w === 'metal'), `rim: ${round(0.155)}`);
    const slots = round(0.118);
    assert.ok(slots.every((w) => w === 'black' || w === 'metal'), `at the slots: ${slots}`);
    assert.equal(slots.filter((w, i) => w === 'black' && slots[(i + 47) % 48] === 'metal').length, 8, 'slots');
  }
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('saga', 1.5));

test('both number plates are there, and nothing lies over them', () => platesFree('saga', [0.425, 0.78]));

test('the front plate stands upright, the one at the back lies flat on its panel, and each is one sheet', () => {
  const shape = look('saga', 0), faces = (end) => shape.triangles.filter((t) => t.corners[0].kind === PLATE && t.n[0] * end > 0.9 * Math.hypot(...t.n) && t.a[0] * end > 0);
  for (const end of [1, -1]) assert.equal(faces(end).length, 2, `${end > 0 ? 'front' : 'back'}: more than one layer`);
  for (const { corners } of faces(1)) for (const { at } of corners) close(at[0], 2.146, 0.0005, 'the front plate leans');
  // Straight in from behind: the plate lies 4 mm on the black panel, below as above
  for (const z of [-0.2, 0, 0.2]) for (const y of [0.735, 0.78, 0.825]) {
    const [plate, panel] = [first(shape, [-6, y, z], [1, 0, 0]), first(shape, [-6, y, z], [1, 0, 0], (t) => t.corners[0].kind !== PLATE)];
    close(panel.away - plate.away, 0.004, 0.0015, `behind the plate at ${y}, ${z}`);
  }
});

test('the aerial stands on the roof', () => {
  // Its foot is the only thing of rubber there. Every corner of its lower edge has to lie in the roof: over it one would see the light between both.
  const shape = look('saga', 0), rubber = shape.points.filter((p) => p.what === 'black' && p.at[0] > 0.17 && p.at[0] < 0.23 && p.at[2] > 0.44 && p.at[2] < 0.48), low = Math.min(...rubber.map((p) => p.at[1]));
  const foot = rubber.filter((p) => p.at[1] < low + 0.008), roof = ([x, , z]) => 2 - first(shape, [x, 2, z], [0, -1, 0], (t) => t.what === 'body').away;
  assert.ok(foot.length >= 6, `${foot.length} corners`);
  for (const { at } of foot) assert.ok(roof(at) > at[1], `at ${[...at].map((v) => v.toFixed(3))} the foot hangs ${((at[1] - roof(at)) * 1000).toFixed(1)} mm over the roof`);
  assert.ok(Math.max(...rubber.map((p) => p.at[1] - roof(p.at))) > 0.01, 'nothing of the foot is above the roof');
});

test('dark lines run around the doors, the bonnet and the boot lid', () => {
  const wrong = [], { on, crossed } = lines('saga'), near = (side, x, y) => Array.from({ length: 25 }, (_, i) => on(side, x + (i - 12) * 0.001, y)).includes(true);
  // In front of the front door, between the doors, and behind the rear door
  const doors = [[0.85, 0.758], [0.859, 0.667], [0.858, 0.494], [0.826, 0.343], [-0.165, 0.769], [-0.16, 0.47], [-1.098, 0.787], [-1.071, 0.714], [-0.771, 0.512], [-0.72, 0.342], [-0.205, 1.115]];
  const smooth = [['side', 0.3, 0.75], ['side', -0.6, 0.75], ['side', 1.05, 0.75], ['side', -1.5, 0.8], ['side', 0.2, 0.26], ['top', 1.4, 0], ['back', 0.3, 0.92], ['side', -1.25, 1.1]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!near(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (on(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    for (const x of [0.4, -0.5]) if (!crossed((d) => [side, x, 0.22 + d])) wrong.push(`no line above the sill at ${x}, ${side}`);
    for (const x of [1.1, 1.4, 1.6, 1.75]) if (!crossed((d) => [side, x, 0.7 + d])) wrong.push(`no line beside the bonnet at ${x}, ${side}`);
    if (!crossed((d) => ['back', s * (0.55 + d), 0.91])) wrong.push(`no line beside the boot lid, ${side}`);
    if (!crossed((d) => ['top', -1.7, s * (0.55 + d)])) wrong.push(`no line on top beside the boot lid, ${side}`);
  }
  if (!crossed((d) => ['back', 0.3, 0.77 + d])) wrong.push('no line below the boot lid');
  assert.deepEqual(wrong, []);
});

test('there is a round flap for the petrol on the left side only', () => {
  const { on } = lines('saga'), round = (side) => Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return Array.from({ length: 20 }, (_, k) => 0.055 + k * 0.001).some((r) => on(side, -1.282 + Math.cos(a) * r, 0.816 + Math.sin(a) * r));
  }).filter(Boolean).length;
  assert.ok(round('left') >= 22, `${round('left')} of 24`);
  assert.equal(round('right'), 0);
});

test('only the mirrors stand out at the sides, and they are black', () => {
  for (const lod of [0, 1]) {
    const out = look('saga', lod).points.filter((p) => Math.abs(p.at[2]) > SIZE.width / 2 + 0.01);
    assert.ok(out.length > 0, 'mirrors');
    assert.deepEqual([...new Set(out.map((p) => p.what))], ['black']);
    for (const { at } of out) assert.ok(at[0] > 0.5 && at[0] < 0.75 && at[1] > 0.84 && at[1] < 1 && Math.abs(at[2]) < 0.96, `${at}`);
  }
});

test('there are no dents in the sides', () => noDents('saga', [-1.7, 1], [0.68, 0.84]));

test('two wipers lie on the windscreen', () => wipersOnTheGlass('saga'));

test('the flap for the petrol lies on the paint', () => flapOnThePaint('saga', [[-1.282, 0.816], [-1.242, 0.816], [-1.322, 0.816], [-1.282, 0.856], [-1.282, 0.776]]));

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('saga', [-0.7, 0.85]));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('saga'));

test('the light runs on from the bonnet and the boot over the sides, without a crease', () => lightRunsOn('saga'));

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('saga'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('saga'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('saga'));

test('the glass of every window touches its rubber all around', () => glassInItsRubber('saga'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('saga'));

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('saga', 18));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('saga'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('saga'));
