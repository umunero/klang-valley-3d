// The first Proton Wira, the saloon of 1993: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height, wheelbase and tyres are those of the catalogues. All other places were measured on photos of real cars, see docs/handover/wira.md.
// Run: node --test tests/wira.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DISTANCES, asBig, close, dot, evenLines, first, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, lit, look, noDents,
  noGaps, noHeavierThanOthers, plainOnWeakDevices, platesFree, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

const SIZE = { length: 4.36, width: 1.69, height: 1.385, strips: [0, 0, 0.0125] }; // the strips on the doors have the colour of the car
const FRONT = 1.37, REAR = -1.13, RADIUS = 0.288; // the axles, and 185/60 R14

test('it is as long, wide and high as the real one', () => asBig('wira', SIZE));

test('the strips on the doors have the colour of the car and are the widest place, apart from the mirrors', () => {
  for (const lod of [0, 1]) {
    const out = (x, y) => {
      const hit = first(look('wira', lod), [x, y, 6], [0, 0, -1]);
      return hit?.what === 'body' ? 6 - hit.away : NaN;
    };
    for (const [x, y] of [[0.4, 0.5035], [0.1, 0.5035], [-0.4, 0.511], [-0.6, 0.511]]) { // the rear doors are a little narrower
      close(out(x, y) * 2, SIZE.width, x > 0 ? 0.01 : 0.015, `${DISTANCES[lod]}: over the strips at ${x}`);
      for (const beside of [y - 0.02, y + 0.02]) close(out(x, y) - out(x, beside), 0.0125, 0.004, `${DISTANCES[lod]}: how far the strip stands out at ${x} ${beside}`);
    }
  }
});

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('wira', { front: FRONT, rear: REAR, radius: RADIUS, out: [0.725, 0.73] }));

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // The windows of the doors: everything between them is black, the frames, the pillar and the strip below
  ['side', 0.35, 1.05, 'window', 2], ['side', 0.1, 1.2, 'window', 1], ['side', -0.1, 0.95, 'window', 1], ['side', -0.5, 1.1, 'window', 2], ['side', -0.92, 1, 'window', 1],
  ['side', -0.811, 1.05, 'black', 0], ['side', -0.2, 1.1, 'black', 1], ['side', -0.235, 1.1, 'black', 1], ['side', 0.2, 0.9, 'black', 1], ['side', -0.6, 0.92, 'black', 1], ['side', -0.4, 1.305, 'black', 1],
  ['side', -0.3, 1.342, 'body', 1], ['side', -1.12, 1.1, 'body', 2], ['side', 0.655, 1.06, 'body', 1],
  // Doors, sills and wings
  ['side', -0.5, 0.75, 'body', 2], ['side', 0.4, 0.7, 'body', 2], ['side', 1.1, 0.75, 'body', 2], ['side', -1.6, 0.8, 'body', 2], ['side', -0.5, 0.4, 'body', 2], ['side', -0.1, 0.268, 'body', 1],
  ['side', -0.02, 0.772, 'black', 0], ['side', -0.02, 0.812, 'body', 0], ['side', -0.91, 0.786, 'black', 0], ['side', -0.91, 0.826, 'body', 0], // the handles are ovals: a bowl below, a grip above
  ['side', 1.048, 0.66, 'amber', 0],
  ['side', FRONT, 0.05, 'tyre', 2], ['side', REAR, 0.05, 'tyre', 2], ['side', FRONT, 0.62, 'black', 1], ['side', REAR, 0.6, 'black', 1],
  // What goes round the corners: the lamps, which are clear at their tip and amber before it, those at the back, and both bumpers
  ['side', 1.81, 0.605, 'head lamp', 1], ['side', 1.89, 0.62, 'amber', 1], ['side', -2.03, 0.77, 'amber', 1], ['side', -2.03, 0.69, 'red lamp', 1],
  ['side', 1.85, 0.45, 'body', 2], ['side', 1.8, 0.35, 'body', 1], ['side', -1.85, 0.5, 'body', 2], ['side', -1.7, 0.4, 'body', 1],
  // The front: wide slim lamps, between them two slots on each side of the badge
  ['front', 0.5, 0.615, 'head lamp', 2], ['front', 0.6, 0.615, 'head lamp', 1], ['front', 0.71, 0.62, 'amber', 1],
  ['front', 0.2, 0.616, 'black', 1], ['front', 0.2, 0.577, 'black', 1], ['front', 0.2, 0.597, 'body', 0], ['front', 0, 0.6, 'paint', 0], ['front', 0, 0.638, 'metal', 0],
  // The bumper has the colour of the car. In its opening are the plate and two bars on each side, then a panel with small holes, and a small clear lamp at the corner
  ['front', 0.2, 0.535, 'body', 1], ['front', 0.3, 0.495, 'body', 2], ['front', 0, 0.4, 'plate', 1], ['front', 0.4, 0.398, 'black', 1], ['front', 0.4, 0.44, 'black', 0], ['front', 0.4, 0.355, 'black', 1],
  ['front', 0.38, 0.418, 'body', 0], ['front', 0.38, 0.376, 'body', 0], ['front', 0.302, 0.4, 'body', 0], ['front', 0.625, 0.4, 'body', 0], ['front', 0.727, 0.405, 'head lamp', 1], ['front', 0, 0.28, 'body', 1],
  ['front', 0, 0.8, 'body', 2], ['front', 0, 1.1, 'window', 2], ['front', 0.5, 1, 'window', 1], ['front', 0.65, 1.07, 'body', 1], ['front', 0, 1.345, 'body', 2], ['front', 0.87, 0.97, 'body', 1],
  // The back: amber lamps above red ones, with a small clear one at the inner end, and the plate deep between them
  ['back', 0, 1.15, 'window', 2], ['back', 0.45, 1.05, 'window', 1], ['back', 0.638, 1.05, 'body', 1], ['back', 0.3, 0.88, 'body', 2], ['back', 0, 0.876, 'metal', 0],
  ['back', 0.5, 0.79, 'amber', 1], ['back', 0.69, 0.785, 'amber', 1], ['back', 0.55, 0.68, 'red lamp', 2], ['back', 0.35, 0.684, 'metal', 0],
  ['back', 0.624, 0.79, 'black', 0], ['back', 0.4865, 0.68, 'black', 0], // the gap of the boot lid goes through the lamps
  ['back', 0, 0.71, 'plate', 1], ['back', 0.312, 0.72, 'body', 0], ['back', 0.25, 0.617, 'body', 1], ['back', 0, 0.54, 'body', 2], ['back', 0.5, 0.42, 'body', 1],
  // The pads on the bumpers have the colour of the car and a dark line around them: a small one near each corner, and a long one across the back
  ['front', 0.66, 0.4905, 'black', 0], ['front', 0.66, 0.51, 'body', 0], ['front', 0.66, 0.5285, 'black', 0], ['back', 0.737, 0.4907, 'black', 0], ['back', 0.737, 0.508, 'body', 0], ['back', 0.737, 0.5253, 'black', 0],
  ['back', 0.3, 0.4848, 'black', 0], ['back', 0.3, 0.5025, 'body', 0], ['back', 0.3, 0.5203, 'black', 0],
  // From above
  ['top', 1.5, 0.3, 'body', 2], ['top', -0.4, 0, 'body', 2], ['top', -0.4, 0.4, 'body', 2], ['top', -1.85, 0, 'body', 2], ['top', 0.7, 0, 'window', 2], ['top', -1.4, 0, 'window', 2],
  ['top', 1.12, 0.2, 'black', 1], ['top', 2.12, 0.3, 'body', 1], ['top', -2.14, 0.3, 'body', 1],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('wira', lod, PLACES));

test('alloy wheels with five holes near the rim and four bolts', () => {
  const shape = look('wira', 0), runs = (list, what) => list.filter((w, i) => w === what && list.at(i - 1) !== what).length;
  for (const side of ['right', 'left']) {
    for (const axle of [FRONT, REAR]) {
      const round = (r) => Array.from({ length: 90 }, (_, i) => sees(shape, side, axle + Math.cos((i / 45) * Math.PI) * r, RADIUS + Math.sin((i / 45) * Math.PI) * r));
      for (const r of [0.03, 0.09, 0.185]) assert.ok(round(r).every((w) => w === 'metal'), `${r}: ${round(r)}`);
      const holes = round(0.155), bolts = round(0.054);
      assert.ok([...holes, ...bolts].every((w) => w === 'black' || w === 'metal'), `${holes} ${bolts}`);
      assert.deepEqual([runs(holes, 'black'), runs(bolts, 'black')], [5, 4], 'holes and bolts');
      const open = holes.filter((w) => w === 'black').length / holes.length;
      assert.ok(open > 0.3 && open < 0.55, `${open} of the ring is open`);
    }
  }
});

test('a panel with small holes beside the slots of the bumper', () => {
  const shape = look('wira', 0);
  for (const s of [-1, 1]) {
    let holes = 0, last = 'body';
    for (let y = 0.35; y < 0.45; y += 0.004) {
      for (let z = 0.53; z < 0.625; z += 0.002) {
        const is = sees(shape, 'front', s * z, y);
        assert.ok(is === 'body' || is === 'black', `${is} at ${z} ${y}`);
        if (is === 'black' && last === 'body') holes++;
        last = is;
      }
    }
    assert.ok(holes > 25, `${holes} times a hole on the way over the panel`);
  }
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('wira', 1.5));

test('both number plates are there, and nothing lies over them', () => platesFree('wira', [0.405, 0.71]));

test('the plates are as wide as those of the first car', () => {
  for (const lod of [0, 1]) {
    for (const [side, y] of [['front', 0.405], ['back', 0.71]]) {
      for (const [z, plate] of [[0.28, true], [-0.28, true], [0.3, false], [-0.3, false]]) assert.equal(sees(look('wira', lod), side, z, y) === 'plate', plate, `${DISTANCES[lod]}, ${side} at ${z}`);
    }
  }
});

test('dark lines run around the doors, the bonnet and the boot lid', () => {
  const wrong = [], { on, crossed } = lines('wira'), near = (side, x, y) => Array.from({ length: 25 }, (_, i) => on(side, x + (i - 12) * 0.001, y)).includes(true);
  // In front of the front door, between the doors, and behind the rear door
  const doors = [[0.917, 0.813], [0.926, 0.746], [0.924, 0.575], [0.912, 0.396], [-0.169, 0.8], [-0.162, 0.66], [-0.168, 0.4], [-1.11, 0.8], [-1.047, 0.686], [-0.862, 0.557], [-0.783, 0.428]];
  const smooth = [['side', 0.3, 0.72], ['side', -0.6, 0.72], ['side', 1.15, 0.75], ['side', -1.6, 0.8], ['side', 0.2, 0.27], ['top', 1.5, 0], ['back', 0.3, 0.88], ['side', -1.12, 1.1]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!near(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (on(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    for (const x of [0.4, -0.5]) if (!crossed((d) => [side, x, 0.22 + d])) wrong.push(`no line above the sill at ${x}, ${side}`);
    for (const x of [1.2, 1.5, 1.7, 1.85]) if (!crossed((d) => [side, x, 0.72 + d])) wrong.push(`no line beside the bonnet at ${x}, ${side}`);
    if (!crossed((d) => ['back', s * (0.55 + d), 0.88])) wrong.push(`no line beside the boot lid, ${side}`);
    if (!crossed((d) => ['top', -1.7, s * (0.55 + d)])) wrong.push(`no line on top beside the boot lid, ${side}`);
  }
  if (!crossed((d) => ['front', 0.2, 0.6 + d])) wrong.push('no line in front of the bonnet');
  assert.deepEqual(wrong, []);
});

test('the badge has a field of one colour, without a dark line in it', () => {
  for (const id of ['wira', 'saga']) for (const z of [-0.002, 0, 0.002]) {
    const hit = first(look(id, 0), [6, id === 'wira' ? 0.6 : 0.688, z], [-1, 0, 0]);
    assert.equal(hit.what, 'paint', id);
    assert.ok(hit.u > 0.0035, `${id}: a line at ${z}`);
  }
});

test('there is a flap for the petrol on the right side only', () => {
  const { on } = lines('wira'), steps = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.001), edges = [[-1.437, 0.795, 1, 0], [-1.262, 0.795, 1, 0], [-1.35, 0.719, 0, 1], [-1.35, 0.872, 0, 1]];
  const found = (side) => edges.filter(([x, y, a, b]) => steps.some((d) => on(side, x + a * d, y + b * d))).length;
  assert.deepEqual([found('right'), found('left')], [4, 0]);
});

test('one exhaust, low on the left: a pipe with a dark hole in a dark cut-out of the bumper', () => {
  const shape = look('wira', 0), hole = first(shape, [-6, 0.305, -0.5366], [1, 0, 0]), pipe = first(shape, [-2.115, 0.305, -6], [0, 0, 1]);
  assert.equal(pipe?.what, 'metal');
  close(6 - pipe.away, 0.5366, 0.035, 'how far to the left the pipe is');
  assert.equal(hole.what, 'black');
  close(6 - hole.away, 2.127, 0.004, 'where the pipe ends');
  for (const z of [-0.59, -0.47]) assert.equal(sees(shape, 'back', z, 0.31), 'black', `the cut-out at ${z}`);
  assert.equal(sees(shape, 'back', 0.54, 0.31), 'body', 'nothing on the right');
});

test('only the mirrors stand out at the sides. They have the colour of the car, and their glass looks back', () => {
  for (const lod of [0, 1]) {
    const shape = look('wira', lod), out = shape.points.filter((p) => Math.abs(p.at[2]) > SIZE.width / 2 + 0.01);
    assert.ok(out.length > 0, 'mirrors');
    for (const { at } of out) assert.ok(at[0] > 0.5 && at[0] < 0.8 && at[1] > 0.88 && at[1] < 1.06 && Math.abs(at[2]) < 0.99, `${at}`);
    for (const z of [0.87, -0.87]) {
      assert.equal(sees(shape, 'front', z, 0.97), 'body');
      assert.equal(sees(shape, 'back', z, 0.97), lod ? 'body' : 'black');
    }
  }
});

test('there are no dents in the sides', () => noDents('wira', [-1.75, 1], [0.64, 0.74]));

test('the wings are round at the top: a place further up never stands further out', () => {
  for (const lod of [0, 1, 2]) {
    const wrong = [];
    for (const [from, to] of [[-1.97, -1.15], [0.95, 1.7]]) for (let x = from; x < to; x += 0.03) {
      let below = Infinity;
      for (let y = 0.7; y < 0.93; y += 0.005) {
        const hit = first(look('wira', lod), [x, y, -6], [0, 0, 1]), out = hit?.what === 'body' ? 6 - hit.away : -Infinity; // the left side, without the flap for the petrol
        if (out > below + 0.001) wrong.push(`${((out - below) * 1000).toFixed(0)} mm at ${x.toFixed(2)} ${y.toFixed(3)}`);
        below = out > 0 ? out : Infinity;
      }
    }
    assert.deepEqual(wrong, [], DISTANCES[lod]);
  }
});

test('two wipers lie on the windscreen', () => wipersOnTheGlass('wira'));

test('the flap for the petrol lies on the paint', () => flapOnThePaint('wira', [[-1.35, 0.795], [-1.29, 0.795], [-1.41, 0.795], [-1.35, 0.85], [-1.35, 0.74]], 'right'));

test('the light runs on from the paint over the flap for the petrol: it is lit like the wing around it', () => {
  const shape = look('wira', 0), own = (t) => t.what === 'body' && t.corners.every((c) => Math.abs(c.uv[1] - 0.8) < 1e-6), unlike = [];
  for (let x = -1.42; x < -1.27; x += 0.01) for (let y = 0.735; y < 0.86; y += 0.01) {
    const [flap, wing] = [undefined, (t) => !own(t)].map((all) => lit(first(shape, [x, y, 6], [0, 0, -1], all))), off = (Math.acos(Math.min(1, flap.reduce((sum, v, i) => sum + v * wing[i], 0))) * 180) / Math.PI;
    if (off > 6) unlike.push(`${off.toFixed(0)} degrees at ${x.toFixed(2)} ${y.toFixed(3)}`);
  }
  assert.deepEqual(unlike, []);
});

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('wira', [-0.7, 0.85], [0.485, 0.53]));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('wira'));

test('the light runs on from the bonnet and the boot over the sides, without a crease', () => lightRunsOn('wira'));

test('the light changes evenly along the wings, without a step or a wedge above the wheels', () => {
  const steps = [];
  // Which way the paint looks there
  const way = (x, y) => {
    const hit = first(look('wira', 0), [x, y, 6], [0, 0, -1]);
    return hit?.what === 'body' ? lit(hit) : null;
  };
  for (const [wing, from, to, low, high] of [['front', 0.95, 1.5, 0.66, 0.745], ['rear', -1.8, -1.3, 0.6, 0.86]]) {
    let looked = 0;
    for (let y = low; y < high; y += 0.01) for (let x = from; x < to; x += 0.01) {
      const [a, b] = [way(x, y), way(x + 0.05, y)];
      if (!a || !b) continue;
      looked++;
      const turn = (Math.acos(Math.min(1, dot(a, b))) * 180) / Math.PI;
      if (turn > 6.5) steps.push(`${wing}: ${turn.toFixed(1)} degrees on 5 cm at ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
    assert.ok(looked > 400, `${wing}: ${looked} places`);
  }
  assert.deepEqual(steps, []);
});

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('wira'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('wira'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('wira'));

test('the glass of every window touches its rubber all around', () => glassInItsRubber('wira'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('wira'));

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('wira', 15));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('wira'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('wira'));
