// The first Perodua Myvi, the 1.3 of 2005: is it as big as the real one, and does one see the right thing at the right place?
// Length, width, height, wheelbase, track and tyres are those of Perodua. All other places were measured on photos of real cars, see docs/handover/myvi.md.
// Run: node --test tests/myvi.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BONE, movingShape } from '../src/life/carparts.js';
import {
  DISTANCES, NOTHING, asBig, close, dot, evenLines, first, flapOnThePaint, glassInItsRubber, indicatorsOnTheirSide, insideStaysInside, lightRunsOn, linedInside, lines, lit, look, noDents,
  noGaps, noHeavierThanOthers, photo, plainOnWeakDevices, platesFree, sees, seesAll, smoothSides, sound, steeringWheelFree, wheelsOf, wipersOnTheGlass,
} from './carlook.js';

const SIZE = { length: 3.72, width: 1.665, height: 1.55 };
const FRONT = 1.145, REAR = -1.295, RADIUS = 0.2915; // the axles, and 175/65 R14

// The paint at a place on the right side: how far it is from the middle of the car, and which way it looks
const paint = (lod, x, y) => {
  const hit = first(look('myvi', lod), [x, y, 6], [0, 0, -1]);
  return hit?.what === 'body' ? hit : null;
};
const out = (lod, x, y) => 6 - (paint(lod, x, y)?.away ?? NaN);

test('it is as long, wide and high as the real one', () => asBig('myvi', SIZE));

test('its wheels are as big and as far apart as the real ones, and stand on the road', () => wheelsOf('myvi', { front: FRONT, rear: REAR, radius: RADIUS, out: [0.7275, 0.7325] }));

// Where one looks from, the place, what is there, and the last distance at which it is still drawn, see seesAll().
const PLACES = [
  // The windows of the doors. Their frames and the pillar between them have the colour of the car. In the rear door a dark upright and a small fixed pane
  ['side', 0.025, 1.21, 'window', 2], ['side', 0.425, 1.11, 'window', 1], ['side', -0.175, 1.06, 'window', 1], ['side', -0.775, 1.21, 'window', 2], ['side', -1.145, 1.21, 'window', 0],
  ['side', -1.061, 1.21, 'black', 0], ['side', 0.685, 1.01, 'black', 1], // the corner that carries the mirror
  ['side', -0.31, 1.21, 'body', 1], ['side', -0.385, 1.21, 'body', 1], ['side', -0.675, 1.482, 'body', 1], ['side', -1.425, 1.11, 'body', 2], ['side', 0.725, 1.145, 'body', 1],
  // Doors, sills and wings
  ['side', 0.225, 0.706, 'body', 2], ['side', -0.675, 0.706, 'body', 2], ['side', 1.075, 0.827, 'body', 2], ['side', -1.525, 1.008, 'body', 2], ['side', -0.075, 0.262, 'body', 1],
  ['side', FRONT, 0.05, 'tyre', 2], ['side', REAR, 0.05, 'tyre', 2], ['side', FRONT, 0.63, 'black', 1], ['side', REAR, 0.62, 'black', 1],
  // What goes round the corners: the lamps, at the back red above and clear below, and both bumpers
  ['side', 1.425, 0.867, 'head lamp', 1], ['side', 1.575, 0.797, 'head lamp', 1], ['side', -1.625, 1.089, 'red lamp', 1], ['side', -1.615, 0.9, 'metal', 1],
  ['side', 1.675, 0.504, 'body', 2], ['side', 1.525, 0.656, 'body', 1], ['side', -1.675, 0.605, 'body', 2], ['side', -1.575, 1.48, 'body', 0],
  // The front: big lamps with a round indicator at their lower inner corner. On the edge of the bonnet a chrome wing with the badge, below it a slim grille with a bar
  ['front', 0.53, 0.8, 'head lamp', 2], ['front', 0.619, 0.833, 'head lamp', 0], ['front', 0.7, 0.8, 'head lamp', 1], ['front', 0.475, 0.727, 'amber', 1],
  ['front', 0, 0.745, 'metal', 0], ['front', 0.1, 0.753, 'metal', 0], ['front', 0.25, 0.753, 'body', 0],
  ['front', 0.2, 0.637, 'black', 1], ['front', 0.2, 0.664, 'metal', 0], ['front', 0.2, 0.69, 'black', 0], ['front', 0.46, 0.63, 'body', 1],
  // The bumper: the plate, below it a wide opening with bars, a fog lamp at each end of it, and a lip in the colour of the car
  ['front', 0.3, 0.585, 'body', 2], ['front', 0.6, 0.555, 'body', 2], ['front', 0, 0.502, 'plate', 1], ['front', 0.2, 0.378, 'black', 1], ['front', 0.546, 0.368, 'head lamp', 1],
  ['front', 0.492, 0.33, 'black', 0], ['front', 0, 0.282, 'body', 1],
  ['front', 0, 0.857, 'body', 2], ['front', 0, 1.261, 'window', 2], ['front', 0.45, 1.16, 'window', 1], ['front', 0.68, 1.147, 'body', 1], ['front', 0, 1.513, 'body', 2], ['front', 0.815, 1.079, 'body', 1],
  // The back: high lamps. The rear window has a broad black edge
  ['back', 0, 1.21, 'window', 2], ['back', 0.4, 1.21, 'window', 1], ['back', 0.5, 1.21, 'black', 0], ['back', 0.3, 1.049, 'black', 0], ['back', 0.3, 1.415, 'black', 0], ['back', 0.6, 1.311, 'body', 1],
  ['back', 0.6, 1.109, 'red lamp', 2], ['back', 0.64, 0.965, 'amber', 1], ['back', 0.644, 0.862, 'metal', 0], ['back', 0.69, 0.908, 'metal', 0],
  ['back', 0.45, 0.908, 'body', 2], ['back', 0.45, 0.69, 'body', 1], ['back', 0, 0.829, 'plate', 1], ['back', 0, 0.98, 'metal', 0],
  ['back', 0.3, 0.504, 'body', 2], ['back', 0.2, 0.303, 'body', 1], ['back', 0.57, 0.363, 'reflector', 1], ['back', 0, 1.48, 'body', 1],
  // From above
  ['top', 1.425, 0.3, 'body', 2], ['top', -0.575, 0, 'body', 2], ['top', -0.575, 0.4, 'body', 2], ['top', 0.825, 0, 'window', 2], ['top', 1.125, 0.2, 'black', 1], ['top', 1.225, 0.4, 'body', 2],
  ['top', -1.605, 0, 'body', 1], ['top', -1.835, 0.3, 'body', 0], ['top', -1.8, 0.3, 'body', 1], ['top', -1.735, 0, 'window', 1],
];

for (const lod of [0, 1, 2]) test(`what one sees at which place, ${DISTANCES[lod]}`, () => seesAll('myvi', lod, PLACES));

test('alloy wheels with five openings that lean, and four bolts', () => {
  const shape = look('myvi', 0);
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const axle of [FRONT, REAR]) {
      // Seen from outside, counter-clockwise: the rims of both sides are the same part
      const round = (r) => Array.from({ length: 120 }, (_, i) => sees(shape, side, axle + s * Math.cos((i / 60) * Math.PI) * r, RADIUS + Math.sin((i / 60) * Math.PI) * r));
      const runs = (list) => list.flatMap((w, i) => (w === 'black' && list.at(i - 1) !== 'black' ? [[i, Array.from({ length: 120 }, (_, n) => n).find((n) => list[(i + n) % 120] !== 'black')]] : []));
      for (const r of [0.025, 0.194]) assert.ok(round(r).every((w) => w === 'metal'), `${r}: ${round(r)}`);
      const [low, high, bolts] = [0.11, 0.15, 0.05].map(round);
      assert.ok([...low, ...high, ...bolts].every((w) => w === 'black' || w === 'metal'), `${low} ${high} ${bolts}`);
      assert.deepEqual([low, high, bolts].map((list) => runs(list).length), [5, 5, 4], 'openings near the middle and near the rim, and bolts');
      const open = high.filter((w) => w === 'black').length / 120, middle = (list) => runs(list).reduce((sum, [from, long]) => sum + ((from + long / 2 - 0.5) * 3) % 72, 0) / 5;
      assert.ok(open > 0.25 && open < 0.5, `${open} of the ring is open`);
      const lean = middle(high) - middle(low);
      assert.ok(lean > 4 && lean < 14, `the openings lean by ${lean.toFixed(1)} degrees`);
    }
  }
});

test('the wheel arches stand out from the wings and from the rear door', () => {
  // How many millimetres the paint 41 cm from the hub stands further out than 56 cm from it, by the angle from the side of the doors over the wheel. In front of
  // the front door hardly, further on more and more. All measured on photos.
  const ARCHES = [['front', FRONT, -1, { 35: 13, 55: 22, 75: 44, 95: 57 }], ['rear', REAR, 1, { 35: 32, 55: 42, 75: 50, 95: 60 }]], wrong = [];
  for (const lod of [0, 1]) for (const [name, axle, s, steps] of ARCHES) for (const [turn, step] of Object.entries(steps)) {
    const at = (r) => out(lod, axle + s * Math.cos((turn / 180) * Math.PI) * r, RADIUS + Math.sin((turn / 180) * Math.PI) * r), arch = at(0.41), is = (arch - at(0.56)) * 1000, where = `${DISTANCES[lod]}, ${name}, ${turn} degrees`;
    if (!(Math.abs(arch - 0.828) < (lod ? 0.02 : 0.01))) wrong.push(`${where}: the arch is at ${arch.toFixed(3)}`);
    if (!(Math.abs(is - step) < (lod ? 20 : 10))) wrong.push(`${where}: it stands out ${is.toFixed(0)} mm, not ${step}`);
  }
  assert.deepEqual(wrong, []);
});

test('the handles are bars over a round bowl. All has the colour of the car, but the upper half of the bowl looks down and the lower half looks up', () => {
  const shape = look('myvi', 0), wrong = [];
  for (const [x, y] of [[-0.144, 0.88], [-1.068, 0.904]]) {
    const [above, below] = [0.04, -0.04].map((d) => lit(paint(0, x, y + d))[1]), far = out(0, x, y + 0.004) - (out(0, x - 0.135, y) + out(0, x + 0.135, y)) / 2;
    if (!(above < -0.35 && below > 0.35)) wrong.push(`the bowl at ${x} looks ${above.toFixed(2)} above and ${below.toFixed(2)} below`);
    if (!(far > 0.015 && far < 0.035)) wrong.push(`the bar at ${x} stands out ${(far * 1000).toFixed(0)} mm`);
    for (const end of [-0.123, 0.1]) if (!Array.from({ length: 12 }, (_, i) => sees(shape, 'right', x + end + (i - 6) * 0.002, y + 0.004)).includes('black')) wrong.push(`no dark line at the end of the bar, at ${(x + end).toFixed(2)}`);
  }
  assert.deepEqual(wrong, []);
});

test('a groove runs along both doors, near their lower edge: first the paint looks down, then it looks up', () => {
  const wrong = [];
  for (const x of [0.5, 0.2, -0.1, -0.4, -0.65]) {
    const middle = 0.399 - 0.018 * x, places = Array.from({ length: 56 }, (_, i) => middle + 0.03 - i * 0.0015), high = places.map((y) => lit(paint(0, x, y))[1]);
    const down = high.indexOf(Math.min(...high)), up = high.indexOf(Math.max(...high)), [a, b] = [out(0, x, middle + 0.02), out(0, x, middle - 0.058)];
    const deep = Math.max(...places.map((y) => b + ((a - b) * (y - middle + 0.058)) / 0.078 - out(0, x, y)));
    if (!(high[down] < -0.3 && high[up] > 0.12 && down < up)) wrong.push(`${x}: from ${high[down].toFixed(2)} to ${high[up].toFixed(2)}`);
    if (Math.abs(places[down] - middle) > 0.012) wrong.push(`${x}: the dark line is at ${places[down].toFixed(3)}, not at ${middle.toFixed(3)}`);
    if (!(deep > 0.006 && deep < 0.014)) wrong.push(`${x}: ${(deep * 1000).toFixed(1)} mm deep`);
  }
  // It ends before the wings
  for (const x of [0.8, -0.93]) for (let y = 0.36; y < 0.44; y += 0.004) if (Math.abs(lit(paint(0, x, y))[1]) > 0.3) wrong.push(`something at ${x} ${y.toFixed(3)}`);
  assert.deepEqual(wrong, []);
});

test('each indicator is on its own side', () => indicatorsOnTheirSide('myvi', 1.4));

test('both number plates are there, and nothing lies over them', () => platesFree('myvi', [0.502, 0.829]));

test('the front plate reaches down to the opening below it: no thin strip of paint is left, of which one would only see single dots', () => {
  for (const lod of [0, 1]) {
    const seen = [];
    for (let z = -0.24; z < 0.245; z += 0.04) for (let y = 0.435; y < 0.46; y += 0.0005) if (sees(look('myvi', lod), 'front', z, y) === 'body') seen.push(`${z.toFixed(2)} ${y.toFixed(4)}`);
    assert.deepEqual(seen, [], DISTANCES[lod]);
  }
});

test('the name of the car stands on the right of the tailgate only', () => {
  const letters = (s) => Array.from({ length: 80 }, (_, i) => 0.32 + i * 0.003).filter((z) => Array.from({ length: 12 }, (_, i) => 0.728 + i * 0.004).some((y) => sees(look('myvi', 0), 'back', s * z, y) === 'metal'));
  const name = letters(1);
  close(name[0], 0.346, 0.008, 'where it begins');
  close(name.at(-1), 0.526, 0.008, 'where it ends');
  assert.ok(name.length > 45, `${name.length} of 60 places`);
  assert.deepEqual(letters(-1), []);
});

test('the round things in the lamps are round', () => {
  // So far from their middle one sees the same all around. With six or eight corners it would not be so.
  for (const [side, z, y, r, what] of [['front', 0.475, 0.727, 0.0255, 'amber'], ['back', 0.64, 0.965, 0.0255, 'amber']]) {
    const seen = Array.from({ length: 72 }, (_, i) => (i / 36) * Math.PI).filter((t) => sees(look('myvi', 0), side, z + Math.cos(t) * r, y + Math.sin(t) * r) === what).length;
    assert.equal(seen, 72, `${side} ${z} ${y}: ${what} on ${seen} of 72 places`);
  }
});

test('two dark bars lie in the wide opening of the front bumper', () => {
  const wrong = [], from = (z, y) => first(look('myvi', 0), [6, y, z], [-1, 0, 0]);
  for (const z of [-0.46, -0.42, -0.2, 0.05, 0.3, 0.46]) for (const y of [0.358, 0.398]) {
    // In front of the back of the opening, and behind the paint above it
    const bar = from(z, y), [behind, paint] = [Math.min(from(z, y - 0.015).away, from(z, y + 0.015).away), from(z, 0.455).away].map((v) => (v - bar.away) * 1000);
    if (!(bar.what === 'black' && behind > 20 && paint < -5)) wrong.push(`${z} ${y}: ${bar.what}, ${behind.toFixed(0)} mm in front of the back, ${paint.toFixed(0)} mm in front of the paint`);
  }
  assert.deepEqual(wrong, []);
});

// Near by what used to be flat in front goes in or stands out, see myviGrille() and myviOpening(). x: how far ahead the first piece lies, in metres.
const ahead = (z, y) => { const hit = first(look('myvi', 0), [6, y, z], [-1, 0, 0]); return { ...hit, x: 6 - hit.away, up: hit.piece.n[1] / Math.hypot(...hit.piece.n) }; };

test('the openings in front go in, and the paint turns into them', () => {
  const wrong = [];
  // A place in the opening, one on the paint beside it, and how many millimetres lie between them at least
  for (const [what, z, y, beside, least] of [['the slot', 0.2, 0.64, 0.612, 40], ['the slot', 0.3, 0.655, 0.62, 30], ['above the bars', 0.3, 0.42, 0.46, 60], ['below the bars', 0.2, 0.34, 0.31, 60], ['the fog lamp', 0.52, 0.38, 0.445, 10]]) {
    const deep = (ahead(z, beside).x - ahead(z, y).x) * 1000;
    if (ahead(z, beside).what !== 'body' || deep < least) wrong.push(`${what}: ${deep.toFixed(0)} mm behind the paint`);
  }
  // Below an opening the edge of the paint is round and looks up, or it would be a sheet of paper. It is paint without its shine: on a strip of 4 mm the sun would be a row of white dots
  for (const [z, edge] of [[0.2, 0.6221], [0.29, 0.6303], [0.1, 0.3278], [0.4, 0.3278], [0.56, 0.3107]]) {
    const [round, flat] = [edge + 0.0015, edge - 0.012].map((y) => ahead(z, y));
    if (round.what !== 'shaded' || flat.what !== 'body' || round.up < flat.up + 0.3) wrong.push(`the edge at ${z} ${edge}: ${round.what} ${round.up.toFixed(2)}, below it ${flat.what} ${flat.up.toFixed(2)}`);
  }
  assert.deepEqual(wrong, []);
});

test('between the bars and the fog lamp there is only black plastic', () => {
  for (const s of [-1, 1]) for (const y of [0.336, 0.36, 0.4, 0.43]) for (let z = 0.4; z < 0.52; z += 0.001) assert.ok(['black', 'head lamp'].includes(ahead(s * z, y).what), `${ahead(s * z, y).what} at ${(s * z).toFixed(3)} ${y}`);
});

test('a lip runs along the lower edge of the front bumper', () => {
  for (const z of [0, 0.2, 0.4, 0.55]) {
    // How far it stands out: the paint 4 mm below and above a place, where the difference is largest
    const step = Math.max(...Array.from({ length: 60 }, (_, i) => 0.235 + i * 0.001).map((y) => ahead(z, y - 0.004).x - ahead(z, y + 0.004).x)) * 1000;
    assert.ok(step > 5 && step < 20, `at ${z}: ${step.toFixed(1)} mm`);
  }
});

test('the lip is black where it looks down: as paint its lower edge was a row of light dots', () => {
  for (const z of [-0.6, -0.4, -0.2, 0, 0.1, 0.3, 0.5, 0.65]) {
    const wrong = [], met = new Set();
    for (let x = 1.55; x < 1.88; x += 0.002) { // from the road straight up
      const hit = first(look('myvi', 0), [x, 0.01, z], [0, 1, 0]);
      if (!hit) continue;
      met.add(hit.what);
      if (hit.what === 'body' && hit.piece.n[1] / Math.hypot(...hit.piece.n) < -0.7) wrong.push(x.toFixed(3));
    }
    assert.ok(met.has('body') && met.has('black'), `at ${z} one sees ${[...met]}`);
    assert.deepEqual(wrong, [], `at ${z}`);
  }
});

test('the badge is a round ring of chrome that stands out', () => {
  const wing = ahead(0.045, 0.7485).x;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, [ring, inner] = [0.86, 0.7].map((r) => ahead(0.031 * r * Math.cos(a), 0.7458 + 0.0153 * r * Math.sin(a)));
    assert.deepEqual([ring.what, inner.what], ['metal', 'metal'], `at ${(a * 180) / Math.PI} degrees`);
    if (Math.abs(Math.cos(a)) > 0.8) assert.ok(ring.x - wing > 0.003 && ring.x - inner.x > 0.0015, `${((ring.x - wing) * 1000).toFixed(1)} mm before the wing, ${((ring.x - inner.x) * 1000).toFixed(1)} mm before its middle`);
  }
});

// Where two pieces do not meet, one looks past an edge into the car or through it. Seen from in front, from the sides, from above and from below. Four times as big, so a dot of the photo is 1.25 mm wide.
test('in the openings in front one sees their back, and never past an edge', () => {
  const near = look('myvi', 0), simple = look('myvi', 1), IN_OPENINGS = ['black', 'head lamp', 'metal'], wrong = [];
  const large = ({ triangles }) => ({ idx: Uint32Array.from({ length: triangles.length * 3 }, (_, i) => i), pos: Float32Array.from(triangles.flatMap(({ corners }) => corners.flatMap(({ at }) => Array.from(at, (v, k) => (v - [1.78, 0.5, 0.3][k]) * 4)))) });
  const [own, other] = [near, simple].map(large), ofFront = simple.triangles.map(({ what, corners }) => IN_OPENINGS.includes(what) && corners.every(({ at }) => at[0] > 1.62 && at[1] > 0.3 && at[1] < 0.72));
  let looked = 0;
  for (const turn of [-50, -20, 0, 20, 50]) for (const up of [-10, 10, 30, 55]) {
    const [a, b] = [own, other].map((shape) => photo(shape, () => true, (turn * Math.PI) / 180, (up * Math.PI) / 180));
    let dots = 0;
    b.who.forEach((t, i) => { if (t >= 0 && ofFront[t / 3]) { looked++; if (b.near[i] - a.near[i] > 0.3 * 4) dots++; } });
    if (dots) wrong.push(`from ${turn} and ${up} degrees: ${dots} dots`);
  }
  assert.ok(looked > 200000, `${looked} dots`);
  assert.deepEqual(wrong, []);
});

// Only strong devices draw a soft shade in corners. On all others an opening would look like a grey strip, so its pieces are painted darker the deeper they lie.
test('the deeper a piece lies in an opening, the darker it is', () => {
  const DEEP = 39, wrong = [], shades = [];
  for (const { corners } of look('myvi', 0).triangles.filter((t) => t.corners[0].kind === DEEP)) {
    const [low, , high] = [...corners].sort((a, b) => a.at[0] - b.at[0]), place = Array.from(low.at, (v) => v.toFixed(3)).join(' ');
    shades.push(...corners.map(({ uv }) => uv[0]));
    if (high.at[0] - low.at[0] > 0.005 && low.uv[0] < high.uv[0] - 0.01) wrong.push(`${place}: lighter than what lies ${((high.at[0] - low.at[0]) * 1000).toFixed(0)} mm before it`);
    if (low.at[0] < 1.75 && low.at[1] < 0.5 && Math.abs(low.at[2]) < 0.46 && low.uv[0] < 0.85) wrong.push(`${place}: only ${low.uv[0].toFixed(2)}`);
  }
  assert.ok(Math.min(...shades) >= 0 && Math.max(...shades) <= 1 && shades.length > 500, `${shades.length} corners from ${Math.min(...shades)} to ${Math.max(...shades)}`);
  assert.deepEqual(wrong, []);
});

test('with the bonnet open the painted edge below it is free: the slot stays under it', () => {
  const { solid: { pos, idx, info, uv, more } } = movingShape({ id: 'myvi' }), large = { idx, pos: pos.map((v, i) => (v - [1.76, 0.69, 0][i % 3]) * 4) }, of = (i, kinds) => more[i * 4 + 3] === BONE.body && kinds.includes(info[i * 4]);
  const [slot, edge] = [(i) => of(i, [38, 39]), (i) => of(i, [20]) && uv[i * 2] <= -19.9].map((wanted) => photo(large, wanted, 0, Math.PI / 2).near); // from above. Paint with such a number is the edge along a gap
  let looked = 0, on = 0;
  edge.forEach((y, i) => { if (y !== NOTHING) { looked++; if (slot[i] > y + 0.0002 * 4) on++; } });
  assert.ok(looked > 10000, `${looked} dots`);
  assert.equal(on, 0, `${on} dots of the slot lie on the edge`);
});

test('the strokes of the letter M meet in its name', () => {
  // From the end of its third stroke to the fourth one, just below their upper ends
  for (let z = 0.408; z < 0.4205; z += 0.001) assert.equal(sees(look('myvi', 0), 'back', z, 0.757), 'metal', `a gap at ${z.toFixed(3)}`);
});

test('the grille hides the lower line of the bonnet', () => {
  const { on } = lines('myvi'), seen = [];
  for (let z = -0.38; z < 0.385; z += 0.02) for (let y = 0.68; y < 0.72; y += 0.001) if (on('front', z, y)) seen.push(`${z.toFixed(2)} ${y.toFixed(3)}`);
  assert.deepEqual(seen, []);
});

test('under the tailgate the bumper is a ledge that looks up', () => {
  const { on } = lines('myvi'), wrong = [], from = (lod, z, y) => first(look('myvi', lod), [-6, y, z], [1, 0, 0]);
  // The lower edge of the tailgate, and how far the bumper stands out behind it. All measured on photos.
  for (const [z, edge, far] of [[0.02, 0.629, 0.05], [0.25, 0.63, 0.045], [0.45, 0.635, 0.027]]) {
    if (!Array.from({ length: 13 }, (_, i) => on('back', z, edge + (i - 6) * 0.001)).includes(true)) wrong.push(`no line at ${z} ${edge}`);
    for (const lod of [0, 1]) {
      const [above, ledge, below] = [edge + 0.02, edge - 0.012, 0.56].map((y) => from(lod, z, y)), is = above.away - below.away, where = `${DISTANCES[lod]}, ${z}`;
      if (!(Math.abs(is - far) < (lod ? 0.02 : 0.01))) wrong.push(`${where}: it stands out ${(is * 1000).toFixed(0)} mm, not ${far * 1000}`);
      if (!(lit(ledge)[1] > 0.6 && lit(below)[1] < 0.3)) wrong.push(`${where}: the ledge looks ${lit(ledge)[1].toFixed(2)} up, the bumper below it ${lit(below)[1].toFixed(2)}`);
    }
  }
  // The light on it changes evenly: no step where one of its pieces ends and the next one begins
  for (const lod of [0, 1]) for (let z = -0.47; z < 0.465; z += 0.01) {
    const [a, b] = [z, z + 0.01].map((v) => lit(from(lod, v, 0.62))), turn = (Math.acos(Math.min(1, dot(a, b))) * 180) / Math.PI;
    if (turn > 1.5) wrong.push(`${DISTANCES[lod]}: the light on the ledge turns by ${turn.toFixed(1)} degrees at ${z.toFixed(2)}`);
  }
  // Its corners are cut off at an angle
  for (const s of [-1, 1]) for (const [z, edge] of [[0.503, 0.637], [0.543, 0.704]]) if (!Array.from({ length: 21 }, (_, i) => on('back', s * z, edge + (i - 10) * 0.001)).includes(true)) wrong.push(`no line at the corner ${s * z} ${edge}`);
  assert.deepEqual(wrong, []);
});

test('dark lines run around the doors, the bonnet and the tailgate, and between the bumpers and the wings', () => {
  const wrong = [], { on, crossed } = lines('myvi'), near = (side, x, y) => Array.from({ length: 25 }, (_, i) => on(side, x + (i - 12) * 0.001, y)).includes(true);
  // In front of the front door, between the doors, and behind the rear door
  const doors = [[0.741, 0.906], [0.76, 0.756], [0.758, 0.657], [0.747, 0.556], [0.729, 0.455], [0.71, 0.354], [-0.29, 0.907], [-0.273, 0.807], [-0.261, 0.656], [-0.267, 0.504], [-0.281, 0.312],
    [-0.345, 1.129], [-0.37, 1.295], [-1.258, 0.981], [-1.242, 0.904], [-1.223, 0.803], [-1.193, 0.705], [-1.281, 1.108], [-1.316, 1.307]];
  const smooth = [['side', 0.3, 0.72], ['side', -0.7, 0.72], ['side', 1.05, 0.85], ['side', -1.525, 0.95], ['side', 0.2, 0.26], ['top', 1.4, 0], ['top', -0.6, 0.3], ['back', 0.45, 0.88], ['side', -1.45, 1.25]];
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    for (const [x, y] of doors) if (!near(side, x, y)) wrong.push(`no line at ${x} ${y}, ${side}`);
    for (const [from, a, b] of smooth) if (on(from === 'side' ? side : from, a, b)) wrong.push(`a line at ${a} ${b}, ${from} ${side}`);
    for (const x of [0.45, -0.5]) if (!crossed((d) => [side, x, 0.22 + d])) wrong.push(`no line above the sill at ${x}, ${side}`);
    for (const x of [1.05, 1.15, 1.25]) if (!crossed((d) => ['top', x, s * (0.6 + d)])) wrong.push(`no line beside the bonnet at ${x}, ${side}`);
    for (const [x, y] of [[1.403, 0.689], [-1.588, 0.727]]) if (!crossed((d) => [side, x - 0.075 + d, y])) wrong.push(`no line between bumper and wing at ${x}, ${side}`);
    if (!crossed((d) => ['back', s * (0.48 + d), 0.95])) wrong.push(`no line beside the tailgate, ${side}`);
  }
  if (!crossed((d) => ['back', 0.3, 0.56 + d])) wrong.push('no line below the tailgate');
  if (!crossed((d) => ['top', -1.46 + d, 0.2])) wrong.push('no line between roof and tailgate');
  assert.deepEqual(wrong, []);
});

test('the dark lines are as wide on one side of a gap as on the other', () => evenLines('myvi', 18));

test('there is a round flap for the petrol on the left side only', () => {
  const { on } = lines('myvi'), steps = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.001), edges = [[-1.479, 0.893, 1, 0], [-1.329, 0.899, 1, 0], [-1.407, 0.817, 0, 1], [-1.405, 0.965, 0, 1]];
  const found = (side) => edges.filter(([x, y, a, b]) => steps.some((d) => on(side, x + a * d, y + b * d))).length;
  assert.deepEqual([found('right'), found('left')], [0, 4]);
  // Round: no line where a square one would have its corners
  for (const [x, y] of [[-1.347, 0.952], [-1.347, 0.834], [-1.463, 0.952], [-1.463, 0.834]]) assert.ok(!on('left', x, y), `a corner at ${x} ${y}`);
});

test('the flap for the petrol lies on the paint', () => flapOnThePaint('myvi', [[-1.405, 0.891], [-1.36, 0.891], [-1.45, 0.891], [-1.405, 0.94], [-1.405, 0.845]]));

test('a round cover for the tow hook: in front on the right, at the back on the left', () => {
  const { on } = lines('myvi'), steps = Array.from({ length: 13 }, (_, i) => (i - 6) * 0.001);
  const found = (side, z, y, r) => [[-r, 0], [r, 0], [0, -r], [0, r]].filter(([a, b]) => steps.some((d) => on(side, z + a * (1 + d / r), y + b * (1 + d / r)))).length;
  assert.deepEqual([found('front', 0.42, 0.521, 0.024), found('front', -0.42, 0.521, 0.024)], [4, 0], 'in front');
  assert.deepEqual([found('back', -0.48, 0.538, 0.0275), found('back', 0.48, 0.538, 0.0275)], [4, 0], 'at the back');
});

test('a spoiler carries the roof on over the rear window, which is bent. Its lower side is dark', () => {
  for (const lod of [0, 1]) {
    const shape = look('myvi', lod), roof = first(shape, [-1.6, 6, 0], [0, -1, 0]), high = 6 - roof.away;
    assert.equal(roof.what, 'body');
    close(high, 1.488, 0.012, 'how high its rear edge is');
    for (const z of [0, 0.2, -0.4]) assert.equal(first(shape, [-1.6, high - 0.06, z], [0, 1, 0])?.what, 'black', `${DISTANCES[lod]}: its lower side at ${z}`);
    for (const z of [0, 0.3]) {
      const [top, middle, foot] = [1.38, 1.23, 1.08].map((y) => first(shape, [-6, y, z], [1, 0, 0], (t) => t.what === 'window').away), bulge = (top + foot) / 2 - middle;
      assert.ok(bulge > 0.012 && bulge < 0.035, `${DISTANCES[lod]}: the window bulges ${(bulge * 1000).toFixed(0)} mm at ${z}`);
    }
  }
});

test('a wiper on the rear window, and a short aerial on the roof, in the middle of its rear edge', () => {
  const shape = look('myvi', 0), wiper = [];
  for (let z = -0.28; z < 0.1; z += 0.02) for (let y = 1.05; y < 1.12; y += 0.003) if (sees(shape, 'back', z, y) === 'black' && first(shape, [-6, y, z], [1, 0, 0], (t) => t.what === 'window')) wiper.push(z.toFixed(2));
  assert.ok(new Set(wiper).size > 15, `the wiper is seen at ${new Set(wiper).size} of 19 places`);
  const high = shape.points.filter((p) => p.at[1] > SIZE.height + 0.02);
  assert.ok(high.length > 0 && high.every((p) => p.what === 'black' && Math.abs(p.at[2]) < 0.03 && p.at[0] < -1 && p.at[0] > -1.6 && p.at[1] < 1.8), 'an aerial, and nothing else above the roof');
});

test('only the mirrors stand out at the sides. They have the colour of the car and a clear strip, and their glass looks back', () => {
  for (const lod of [0, 1]) {
    const shape = look('myvi', lod), far = shape.points.filter((p) => Math.abs(p.at[2]) > SIZE.width / 2 + 0.01);
    assert.ok(far.length > 0, 'mirrors');
    for (const { at } of far) assert.ok(at[0] > 0.38 && at[0] < 0.72 && at[1] > 0.96 && at[1] < 1.19 && Math.abs(at[2]) < 0.94, `${at}`);
    for (const s of [-1, 1]) {
      assert.equal(sees(shape, 'front', s * 0.83, 1.13), 'body');
      assert.equal(sees(shape, 'back', s * 0.83, 1.08), lod ? 'body' : 'black');
      if (!lod) assert.equal(sees(shape, 'front', s * 0.86, 1.08), 'metal', 'the strip');
    }
  }
});

test('in the simpler shapes no paint comes through the windows of the doors', () => {
  const wrong = [], kept = new Map(), glass = (i, j) => {
    const key = `${i} ${j}`;
    if (!kept.has(key)) kept.set(key, sees(look('myvi', 0), 'right', i * 0.02, j * 0.02) === 'window');
    return kept.get(key);
  };
  let looked = 0;
  // Where one looks through glass near by, also 2 cm around
  for (let i = -65; i < 30; i++) for (let j = 48; j < 74; j++) {
    if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => glass(i + a, j + b))) continue;
    looked++;
    for (const side of ['right', 'left']) if (sees(look('myvi', 1), side, i * 0.02, j * 0.02) !== 'window') wrong.push(`${side} ${(i * 0.02).toFixed(2)} ${(j * 0.02).toFixed(2)}`);
  }
  assert.ok(looked > 700, `${looked} places`);
  assert.deepEqual(wrong, []);
});

// Between the flares of the wheels, the groove and the handles
test('there are no dents in the doors', () => noDents('myvi', [-0.55, 0.5], [0.54, 0.77]));

test('the wings are round at the top: a place further up never stands further out', () => {
  for (const lod of [0, 1, 2]) {
    const wrong = [];
    for (const [from, to, low, high] of [[-1.55, -1.3, 0.8, 1.1], [0.85, 1.2, 0.8, 0.95]]) for (let x = from; x < to; x += 0.03) {
      let below = Infinity;
      for (let y = low; y < high; y += 0.005) {
        const is = out(lod, x, y);
        if (is > below + 0.001) wrong.push(`${((is - below) * 1000).toFixed(0)} mm at ${x.toFixed(2)} ${y.toFixed(3)}`);
        below = is > 0 ? is : Infinity;
      }
    }
    assert.deepEqual(wrong, [], DISTANCES[lod]);
  }
});

test('two wipers lie on the windscreen', () => wipersOnTheGlass('myvi'));

test('the sides are smooth between the wheels, also in the simpler shapes', () => smoothSides('myvi', [-0.6, 0.65]));

test('the shape is sound: no broken numbers, and every triangle looks where its corners say', () => sound('myvi'));

test('the light runs on from the bonnet and the tailgate over the sides, without a crease', () => lightRunsOn('myvi'));

// How many degrees the light on the right side turns from one place to another one
const turn = (lod, x, y, dx, dy) => {
  const [a, b] = [paint(lod, x, y), paint(lod, x + dx, y + dy)];
  return a && b ? (Math.acos(Math.min(1, dot(lit(a), lit(b)))) * 180) / Math.PI : NaN;
};

test('the light changes evenly along the wings above the arches, without a step or a wedge', () => {
  const steps = [];
  for (const [wing, from, to, low, high] of [['front', 0.85, 1.15, 0.83, 0.92], ['rear', -1.6, -1.27, 0.87, 1.05]]) {
    let looked = 0;
    for (let y = low; y < high; y += 0.01) for (let x = from; x < to - 0.05; x += 0.01) {
      const is = turn(0, x, y, 0.05, 0);
      if (is >= 0) looked++;
      if (is > 8) steps.push(`${wing}: ${is.toFixed(1)} degrees on 5 cm at ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
    assert.ok(looked > 150, `${wing}: ${looked} places`);
  }
  assert.deepEqual(steps, []);
});

// Weak devices draw this shape from 7 metres on.
test('in the middle shape the doors run on into the wings, without a ledge that catches the light', () => {
  const steps = [], wing = (x, y) => [FRONT, REAR].some((axle) => Math.hypot(x - axle, y - RADIUS) < 0.46); // the arches themselves
  let looked = 0;
  for (let x = -1.3; x < 0.6; x += 0.03) for (let y = 0.45; y < 0.86; y += 0.02) for (const [dx, dy] of [[0.04, 0], [0, 0.04]]) {
    const is = wing(x, y) ? NaN : turn(1, x, y, dx, dy);
    if (is >= 0) looked++;
    if (is > 8) steps.push(`${is.toFixed(1)} degrees on 4 cm at ${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  assert.ok(looked > 2000, `${looked} places`);
  assert.deepEqual(steps, []);
});

test('it has no gaps: from outside one never looks at the inner side of a wall', () => noGaps('myvi'));

test('from the seat of the driver there is a lining or a window all around', () => linedInside('myvi'));

test('nothing of the inside sticks out of the car', () => insideStaysInside('myvi'));

test('the glass of every window touches its rubber or its black edge all around', () => glassInItsRubber('myvi'));

test('the steering wheel stands free in front of the dashboard', () => steeringWheelFree('myvi'));

test('it takes no more triangles than the other cars', () => noHeavierThanOthers('myvi'));

test('a weak device draws it like the other cars from far away, others draw its own shape', () => plainOnWeakDevices('myvi'));
