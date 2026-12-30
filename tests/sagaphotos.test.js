// The outside of the first Proton Saga, compared with eight photos of a car of 1990. For each photo it was worked out where the camera stood, then the car was drawn through that camera,
// see docs/handover/saga.md. That is right to about a centimetre. Whether it looks like the photo no program can tell: this only says that what was compared stays where it is.
// Run: node --test tests/sagaphotos.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bonesOf, restPose } from '../src/life/carmoves.js';
import { BONE, LOOSE, movingShape } from '../src/life/carparts.js';
import { STRIP } from '../src/life/outsidepaint.js';
import { close, dot, first, lit, parts } from './carlook.js';

const PAINT = 20, HEAD = 21, TAIL = 22, AMBER = 25, PLATE = 26, CHROME = 29, CLEAR = 37, FINS = 38; // surfaces by their numbers in carshapes.js
const shape = movingShape({ id: 'saga' }), all = parts(shape).triangles.filter((t) => t.part !== BONE.driver), of = (wanted) => ({ triangles: all.filter(wanted) }), car = of(() => true);
// Straight at the car from one side: how high, and how far along. out: how far from the middle of the car the place is that was met
const FROM = { front: (y, z) => [[4, y, z], [-1, 0, 0]], back: (y, z) => [[-4, y, z], [1, 0, 0]], side: (y, x) => [[x, y, 3], [0, 0, -1]] };
const look = (side, y, along) => {
  const [from, way] = FROM[side](y, along), hit = first(car, from, way);
  return hit && { kind: hit.piece.corners[0].kind, part: hit.piece.part, out: Math.abs(from[side === 'side' ? 2 : 0]) - hit.away, light: lit(hit) };
};

test('in front and behind, one thing lies above the other as in the photos', () => {
  // How far to the right, then: what, from which height to which height, its surface, how far out its middle is
  const STACKS = {
    front: [
      [0, [['the plate', 0.375, 0.474, PLATE, 2.1]]],
      [0.3, [['the apron', 0.274, 0.326, PAINT, 1.911], ['the bumper', 0.415, 0.488, PAINT, 2.104], ['its strip', 0.4915, 0.5275, STRIP.kind, 2.121], ['the panel above the grille', 0.634, 0.723, PAINT, 1.994]]],
      [0.55, [['the indicator', 0.435, 0.479, AMBER, 2.058], ['the head lamp', 0.589, 0.708, HEAD, 1.964]]],
    ],
    back: [
      [0, [['the field for the plate', 0.706, 0.831, PLATE, 2.003]]],
      [0.4, [['the bumper below its strip', 0.484, 0.582, PAINT, 2.064], ['the bumper above it', 0.625, 0.66, PAINT, 2.109], ['the panel under the lamps', 0.673, 0.705, PAINT, 2.04], ['the clear lamp', 0.706, 0.831, CLEAR, 2.039], ['the lid', 0.844, 0.99, PAINT, 2.012]]],
      [0.55, [['the red lamp', 0.706, 0.831, TAIL, 2.032]]],
    ],
    side: [
      [-1.95, [['the amber lamp', 0.706, 0.8, AMBER, 0.733]]],
      [1.654, [['the small lamp in front', 0.559, 0.589, AMBER, 0.762]]],
      [1.72, [['the lowest rib beside it', 0.5525, 0.5605, PAINT, 0.746], ['the middle one', 0.5725, 0.5815, PAINT, 0.744], ['the upper one', 0.5882, 0.5943, PAINT, 0.742]]],
    ],
  };
  for (const [side, stacks] of Object.entries(STACKS)) for (const [along, list] of stacks) for (const [what, low, high, kind, out] of list) {
    for (const y of [low + 0.005, (low + high) / 2, high - 0.005]) assert.equal(look(side, y, along)?.kind, kind, `${side}: ${what} at the height ${y.toFixed(3)}`);
    for (const y of [low - 0.006, high + 0.006]) { const beside = look(side, y, along); assert.ok(beside?.kind !== kind || Math.abs(beside.out - out) > 0.004, `${side}: ${what} goes on at the height ${y.toFixed(3)}`); }
    close(look(side, (low + high) / 2, along).out, out, 0.006, `${side}: how far out ${what} is`);
  }
  // The strip at the back has a groove in the middle, the bars of the grille lie deep behind the panel
  assert.deepEqual([0.592, 0.612].map((y) => look('back', y, 0.4).kind), [STRIP.kind, STRIP.kind]);
  close(look('front', 0.58, 0.3).out, 1.968, 0.004, 'the bars of the grille');
  assert.equal(look('front', 0.58, 0.3).kind, FINS);
});

test('windows, pillars and handles are where the photo from the side shows them', () => {
  // At one height, from the back to the front: what, from where to where, which part of the car
  const ROWS = [
    [1.1, [['the small window of the rear door', -0.928, -0.678, 9, BONE.door + 2], ['the window of the rear door', -0.65, -0.268, 9, BONE.glass + 2], ['the pillar on the rear door', -0.242, -0.21, PAINT, BONE.door + 2], ['the pillar on the front door', -0.208, -0.18, PAINT, BONE.door], ['the window of the front door', -0.152, 0.46, 9, BONE.glass]]],
    [0.8, [['the frame of the rear handle', -0.996, -0.984, CHROME, BONE.door + 2], ['the other end of it', -0.86, -0.848, CHROME, BONE.door + 2], ['the frame of the front handle', -0.102, -0.09, CHROME, BONE.door], ['the other end of that', 0.034, 0.046, CHROME, BONE.door]]],
  ];
  for (const [y, list] of ROWS) for (const [what, from, to, kind, part] of list) {
    for (const x of [from + 0.003, (from + to) / 2, to - 0.003]) { const at = look('side', y, x); assert.deepEqual([at?.kind, at?.part], [kind, part], `${what} at ${x.toFixed(3)}`); }
    for (const x of [from - 0.004, to + 0.004]) { const at = look('side', y, x); assert.ok(at?.kind !== kind || at.part !== part, `${what} goes on at ${x.toFixed(3)}`); }
  }
});

test('along the sides runs a sharp fold, and above the belt they are bowed', () => {
  const doors = of((t) => t.part === BONE.door), out = (x, y) => 3 - first(doors, [x, y, 3], [0, 0, -1]).away, turn = (y) => { const [, up, away] = lit(first(doors, [-0.13, y, 3], [0, 0, -1])); return Math.atan2(up, away) * 57.3; };
  // Right in front of the gap between the doors: the height, and half the width
  for (const [y, z] of [[0.35, 0.76], [0.4, 0.779], [0.5, 0.799], [0.575, 0.802], [0.615, 0.809], [0.66, 0.805], [0.75, 0.79], [0.83, 0.7665]]) close(out(-0.13, y), z, 0.003, `the front door at the height ${y}`);
  assert.ok(turn(0.62) - turn(0.6) > 8, 'the light changes at the fold');
  // The upright beside the window, and how far it stands out from the straight line between its ends
  const post = [0.9, 1, 1.1, 1.2, 1.3].map((y) => out((0.872 - y) * 0.1375 - 0.1575, y));
  [0.735, 0.691, 0.6475, 0.593, 0.531].forEach((z, i) => close(post[i], z, 0.004, `the pillar at the height ${0.9 + i / 10}`));
  assert.ok(post[2] - (post[0] + post[4]) / 2 > 0.01, 'the pillar is straight');
});

test('over the front wheel the wing swells out softly, and nobody looks into the car past a wheel', () => {
  // From the edge of the arch straight away from the wheel, 2 mm at a time
  for (const [way, high, edge] of [[60, 0.635, 0.78], [90, 0.659, 0.793], [120, 0.649, 0.793]]) {
    const [u, v] = [Math.cos(way / 57.3), Math.sin(way / 57.3)], list = [];
    for (let r = 0.33; r < 0.53; r += 0.002) { const at = [1.29 + u * r, 0.289 + v * r, 3], hit = first(car, at, [0, 0, -1]); if (hit?.piece.corners[0].kind === PAINT) list.push([at[1], 3 - hit.away]); }
    close(list[0][0], high, 0.003, `how high the arch ends at ${way} degrees`);
    close(list[0][1], edge, 0.003, `how far out it ends at ${way} degrees`);
    for (let i = 1; i < list.length; i++) assert.ok(Math.abs(list[i][1] - list[i - 1][1]) < 0.0025, `a step at ${way} degrees, ${list[i][0].toFixed(3)} high: ${list[i - 1][1].toFixed(4)} and ${list[i][1].toFixed(4)}`);
  }
  // Seats, linings and carpets have the numbers 43 to 49
  for (const axle of shape.joints.axles) {
    const near = of((t) => t.corners.some(({ at: [x, y, z] }) => z > 0.4 && y < 0.75 && Math.abs(x - axle) < 0.6));
    for (const [a, b] of [[0, 0], [0.5, -0.1], [-0.5, -0.1], [0, 0.3]]) for (let way = -20; way < 200; way += 2) for (let r = 0.29; r < 0.385; r += 0.006) {
      const [x, y] = [axle + Math.cos(way / 57.3) * r, 0.289 + Math.sin(way / 57.3) * r], hit = first(near, [x + a * 0.2, y + b * 0.2, 1], [-a, -b, -1]), kind = hit?.piece.corners[0].kind;
      assert.ok(!(kind >= 43 && kind <= 49 && 1 - hit.away < 0.76), `the surface ${kind} is seen beside a wheel at ${x.toFixed(3)}, ${y.toFixed(3)}, from ${a}, ${b}`);
    }
  }
});

test('below the rear bumper one sees the whole end of the silencer, both mud flaps and the axle', () => {
  // From where the photo from behind was taken. The floor of the body is higher there than that of the car in the city, which hid all this
  const eye = [-7.4, 1.05, 0], to = (p) => { const d = p.map((v, i) => v - eye[i]), far = Math.hypot(...d), hit = first(car, eye, d.map((v) => v / far)); return hit && { x: eye[0] + (d[0] / far) * hit.away, kind: hit.piece.corners[0].kind }; };
  for (const [what, p, from, till] of [
    ['the end of the silencer, left', [-1.51, 0.3, 0.352], -1.56, -1.44], ['the end of the silencer, right', [-1.51, 0.33, 0.504], -1.56, -1.44], ['the end of the silencer, below', [-1.51, 0.275, 0.42], -1.56, -1.4],
    ['the left mud flap', [-1.43, 0.29, -0.66], -1.46, -1.4], ['the right mud flap', [-1.43, 0.29, 0.62], -1.46, -1.4], ['the axle', [-1.14, 0.255, -0.4], -1.19, -1.1], ['the stub in the middle', [-1.14, 0.2, -0.031], -1.17, -1.11],
  ]) { const hit = to(p); assert.ok(hit?.kind === 42 && hit.x > from && hit.x < till, `${what}: surface ${hit?.kind} at x ${hit?.x.toFixed(3)}`); }
  // The bumper ends in a round corner before the wheel, not in a point: its lowest place lies 2 cm further back
  const low = (x) => { for (let y = 0.25; y < 0.5; y += 0.001) { const hit = first(car, [x, y, 3], [0, 0, -1]); if (hit?.piece.corners[0].kind === PAINT) return y; } return null; };
  close(low(-1.495), 0.33, 0.004, 'its lower edge'); assert.ok(low(-1.462) > low(-1.495) + 0.012, `its corner is sharp: ${low(-1.462)}`);
});

test('sheets of metal have round edges, not sharp ones', () => {
  // Along a line over the edge, a millimetre at a time: how much the light turns from one place to the next, in degrees, and altogether
  const over = (list, middle, way, step) => {
    let was = null, begin = null, most = 0, end = null;
    for (let k = -40; k <= 40; k++) {
      const hit = first(list, middle.map((v, i) => v - way[i] + step[i] * k * 0.001), way);
      if (!hit || hit.piece.corners[0].kind !== PAINT) continue;
      const now = lit(hit);
      if (was) most = Math.max(most, Math.acos(Math.min(1, dot(was, now))) * 57.3);
      begin ??= now;
      was = end = now;
    }
    return { most, whole: Math.acos(Math.min(1, dot(begin, end))) * 57.3 };
  };
  const h = Math.SQRT1_2, lid = of((t) => t.part === BONE.lid), bumper = of((t) => t.part === BONE.body && t.corners.every(({ at }) => at[1] < 0.7 && Math.abs(at[0]) > 1.6));
  for (const z of [0, 0.3, 0.5]) { const { most, whole } = over(lid, [-1.972, 0.992, z], [h, -h, 0], [h, h, 0]); assert.ok(whole > 60 && most < 16, `the lid of the boot at ${z}: ${most.toFixed(0)} of ${whole.toFixed(0)} degrees at once`); }
  for (const [what, x, y] of [['in front', 1.99, 0.455], ['behind', -1.98, 0.53]]) { const s = Math.sign(x), { most, whole } = over(bumper, [x, y, 0.72], [-s * h, 0, -h], [-s * h, 0, h]); assert.ok(whole > 12 && most < 14, `the corner of the bumper ${what}: ${most.toFixed(0)} of ${whole.toFixed(0)} degrees at once`); }
});

test('the bonnet is raised in the middle, with a crease on each side', () => {
  const bonnet = of((t) => t.part === BONE.bonnet), at = (x, z) => { const hit = first(bonnet, [x, 2, z], [0, -1, 0]); return { y: 2 - hit.away, out: lit(hit)[2] }; };
  for (const [x, middle, side] of [[1.1, 0.918, 0.892], [1.4, 0.8763, 0.8507], [1.7, 0.8212, 0.8003]]) {
    close(at(x, 0).y, middle, 0.004, `the middle at ${x}`);
    for (const s of [1, -1]) close(at(x, 0.55 * s).y, side, 0.004, `the side at ${x}`);
  }
});

test('beside the rear lamps one does not look into the car, also not at a slant', () => {
  const tail = of((t) => t.corners.some(({ at }) => at[0] < -1.5));
  for (const s of [1, -1]) for (const turn of [-0.6, 0, 0.6]) for (const y of [0.716, 0.745, 0.77, 0.8, 0.822]) for (let z = 0.29; z < 0.372; z += 0.0008) {
    const hit = first(tail, [-2.03 - Math.cos(turn), y, (z - Math.sin(turn)) * s], [Math.cos(turn), 0, Math.sin(turn) * s]), deep = hit ? (hit.away - 1) * Math.cos(turn) : 1;
    assert.ok(deep < 0.04, `${hit ? `${(deep * 1000).toFixed(0)} mm deep` : 'right through'} at ${(z * s).toFixed(4)}, ${y}, from ${turn}`);
  }
});

test('it stands on its wheels as in the photos: lower than its table says, with flat places under the tyres', () => {
  const bones = bonesOf(shape.joints, restPose()), low = new Map();
  let roof = 0;
  for (const { part, corners } of all) for (const { at: [x, y, z] } of corners) {
    const b = part < LOOSE.block ? part * 16 : 0, h = bones[b + 1] * x + bones[b + 5] * y + bones[b + 9] * z + bones[b + 13];
    if (part >= BONE.wheel && part < BONE.wheel + 4) low.set(part, Math.min(low.get(part) ?? 1, h));
    if (part === BONE.body && Math.abs(x) < 0.4 && Math.abs(z) < 0.1) roof = Math.max(roof, h);
  }
  close(roof, 1.32, 0.012, 'the roof above the road');
  assert.equal(low.size, 4);
  for (const [part, h] of low) assert.ok(h < -0.015 && h > -0.04, `wheel ${part - BONE.wheel}: ${h}`); // the road hides so much of it
});

test('the round edge of the rear wing runs into the side of the car without a groove', () => {
  for (const s of [1, -1]) for (const x of [-1.74, -1.8, -1.86, -1.9]) {
    let before = 1;
    // Down over the edge the paint turns to the side, step by step, and never beyond the way the side looks
    for (let y = 0.984; y > 0.93; y -= 0.003) { const [, up] = lit(first(car, [x, y, 2 * s], [0, 0, -s])); assert.ok(up < before + 0.03 && up > 0.4, `${x}, ${y.toFixed(3)}, ${s}: ${before.toFixed(2)}, then ${up.toFixed(2)}`); before = up; }
  }
});
