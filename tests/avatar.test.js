// The avatar: the person you control. One skinned body, a skeleton and its movement (src/life/avatar*.js, src/life/rig.js).
// The size, the weight, the feet on the ground and the hands where they should be are checked here, without a graphics chip.

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { Avatar } from '../src/life/avatar.js';
import { LOOKS, SIZE, TALL, buildShape } from '../src/life/avatar-dress.js';
import { COLLAR, FINE, PLAIN, SLEEVE, faceX } from '../src/life/avatar-shape.js';
import { batikPixels } from '../src/life/batik.js';
import { peopleMaterials } from '../src/life/people.js';
import { B, COUNT, JOINT, PARENT, Rig, STRAP } from '../src/life/rig.js';

const FRAME = 0.016;
const looks = Object.entries(LOOKS);

// Where a point of the standing body (x, y, z) is in the pose of a bone now.
const at = (rig, bone, x, y, z) => {
  const m = rig.matrices, o = B[bone] * 12;
  return [m[o] * x + m[o + 1] * y + m[o + 2] * z + m[o + 3], m[o + 4] * x + m[o + 5] * y + m[o + 6] * z + m[o + 7], m[o + 8] * x + m[o + 9] * y + m[o + 10] * z + m[o + 11]];
};
const joint = (rig, bone) => at(rig, bone, JOINT[B[bone] * 3], JOINT[B[bone] * 3 + 1], JOINT[B[bone] * 3 + 2]);
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// The lowest point of the soles: heel and tip of both feet
const lowest = (rig) => Math.min(...['L', 'R'].flatMap((k) => [at(rig, `foot${k}`, -0.062, 0, k === 'L' ? -0.09 : 0.09)[1], at(rig, `toe${k}`, 0.218, 0, k === 'L' ? -0.09 : 0.09)[1]]));
const state = (more = {}) => ({ x: 0, y: 0, z: 0, turn: 0, step: 0, stride: 0, sit: 0, air: 0, speed: 0, vy: 0, high: 0, ...more });
// Plays a state for some seconds; tick may move the player, as a train does. size: 1 for the man of 1.77 m that all is made for, SIZE for the avatar
function play(seconds, set, tick, size = 1) {
  const rig = new Rig(1, size), p = state(set);
  for (let i = 0; i < seconds / FRAME; i++) {
    tick?.(p, i);
    rig.update(FRAME, p);
  }
  return { rig, p };
}
const finite = (list) => list.every(Number.isFinite);

test('the skeleton is a tree, and fits the shader', () => {
  assert.equal(PARENT.length, COUNT);
  PARENT.forEach((p, i) => assert.ok(p < i, `bone ${i} comes after its parent`));
  assert.ok(COUNT * 3 <= 96, 'three rows for every bone, in the uniforms of a weak graphics chip');
});

for (const [name, look] of looks) {
  for (const [level, limit] of [[FINE, 6000], [PLAIN, 3000]]) {
    test(`${name}, ${level === FINE ? 'fine' : 'plain'}: size, weight and skin`, () => {
      const shape = buildShape(look, level);
      assert.ok(shape.triangles > 500 && shape.triangles <= limit, `${shape.triangles} triangles, at most ${limit}`);
      assert.equal(shape.idx.length / 3, shape.triangles);
      assert.ok(finite(shape.pos), 'every number of a position is a number');
      let top = 0, wide = 0;
      for (let i = 0; i < shape.pos.length; i += 3) {
        top = Math.max(top, shape.pos[i + 1]);
        wide = Math.max(wide, Math.hypot(shape.pos[i], shape.pos[i + 2]));
        assert.ok(shape.pos[i + 1] > -0.01, 'nothing under the ground');
      }
      assert.ok(top > 1.72 && top < 1.78, `${top.toFixed(3)} m tall`);
      assert.ok(wide <= 0.32, `${wide.toFixed(3)} m from the middle, at most 0.32`);
      for (let i = 0; i < shape.skin.length; i += 4) {
        assert.ok(shape.skin[i] < COUNT && shape.skin[i + 1] < COUNT, 'a bone that is there');
        // the slot, and the part that the print goes round (0 the body, 1 a sleeve, 2 the collar): the shader takes them apart the same way
        const frame = Math.floor((shape.skin[i + 3] + 0.5) / 12), slot = shape.skin[i + 3] - 12 * frame;
        assert.ok(frame <= 2 && slot >= 0 && slot < 12, `a colour that is there (${slot}), and a part of the print (${frame})`);
      }
      for (const index of shape.idx) assert.ok(index < shape.pos.length / 3);
    });
  }
}

test('plain bodies are made of fewer, simpler shapes', () => {
  for (const [, look] of looks) assert.ok(buildShape(look, PLAIN).triangles < buildShape(look, FINE).triangles * 0.6);
});

test('one mesh, one draw call; the shadow is made by the same skin', () => {
  const scene = new THREE.Scene(), light = peopleMaterials().light;
  const avatar = new Avatar(scene, light, { look: LOOKS.traveller, shadows: true });
  assert.equal(scene.children.length, 1);
  assert.equal(avatar.mesh.isMesh, true);
  assert.ok(avatar.mesh.customDepthMaterial, 'shadows use their own depth material');
  assert.equal(avatar.bones.value, avatar.rig.matrices, 'the shader reads the matrices of the rig');
  assert.ok(avatar.triangles <= 6000);
  const plain = new Avatar(new THREE.Scene(), light, { look: LOOKS.traveller, shadows: false, plain: true });
  assert.ok(plain.triangles <= 3000, `${plain.triangles} triangles for weak devices`);
});

test('the crowd makes its materials only when somebody asks, then keeps them', () => {
  const m = peopleMaterials();
  assert.equal(typeof m.light.value, 'number');
  assert.ok(m.body.isMaterial && m.shadow.isMaterial);
  assert.equal(m.body, m.body);
  assert.equal(m.shadow, m.shadow);
});

test('the avatar is as tall as an ordinary man in Malaysia, and every part of him is that much smaller', () => {
  const avatar = new Avatar(new THREE.Scene(), peopleMaterials().light), shape = buildShape(LOOKS.traveller, FINE), { matrices: m } = avatar.rig, { skin, pos } = shape;
  for (let i = 0; i < 60; i++) avatar.draw(state(), FRAME);
  // As the program for the graphics chip does it: a point follows two bones
  const by = (i, bone, row) => m[bone * 12 + row * 4] * pos[i * 3] + m[bone * 12 + row * 4 + 1] * pos[i * 3 + 1] + m[bone * 12 + row * 4 + 2] * pos[i * 3 + 2] + m[bone * 12 + row * 4 + 3];
  const box = [0, 1, 2].map(() => [Infinity, -Infinity]);
  for (let i = 0; i < pos.length / 3; i++) for (let row = 0; row < 3; row++) {
    const w = skin[i * 4 + 2] / 255, v = by(i, skin[i * 4], row) * (1 - w) + by(i, skin[i * 4 + 1], row) * w;
    box[row] = [Math.min(box[row][0], v), Math.max(box[row][1], v)];
  }
  assert.equal(TALL, 1.69);
  assert.ok(Math.abs(box[1][1] - TALL) < 0.01, `the top of the hair is ${box[1][1].toFixed(3)} m up`);
  assert.ok(box[1][0] > -0.012 && box[1][0] < 0.005, `the soles are ${box[1][0].toFixed(3)} m up`);
  assert.ok(box[2][1] - box[2][0] < 0.52, `${(box[2][1] - box[2][0]).toFixed(2)} m wide`);
});

for (const size of [1, SIZE]) test(`the feet stand on the ground: standing, walking, running, sitting (${(size * 1.77).toFixed(2)} m tall)`, () => {
  for (const [what, set, after] of [
    ['standing', {}, 0],
    ['walking', { stride: 1, step: 0.3, speed: 1.7 }, 0],
    ['walking, another step', { stride: 1, step: 2.1, speed: 1.7 }, 0],
    ['running, a foot on the ground', { stride: 2, step: 2.2, speed: 6 }, 0],
    ['running, both in the air', { stride: 2, step: 1.1, speed: 6 }, 0.08],
    ['sitting', { sit: 1 }, 0],
  ]) {
    const { rig } = play(1.5, set, undefined, size);
    const low = lowest(rig);
    assert.ok(low > -0.002 - after * 0 && low < 0.002 + after, `${what}: the lowest sole is ${low.toFixed(4)} m above the floor`);
  }
});

test('somebody who stands for a long time keeps both feet flat on the floor, a little apart, and changes the leg that carries the weight', () => {
  const rig = new Rig(), p = state();
  const sole = (k) => [at(rig, `foot${k}`, -0.062, 0, k === 'L' ? -0.09 : 0.09)[1], at(rig, `toe${k}`, 0.218, 0, k === 'L' ? -0.09 : 0.09)[1]];
  let worst = 0, apart = [9, -9], hips = 0, left = 0, right = 0, changes = 0, last = 0;
  for (let i = 0; i < 60 / FRAME; i++) {
    rig.update(FRAME, p);
    const [l, r] = [sole('L'), sole('R')];
    worst = Math.max(worst, ...l.map(Math.abs), ...r.map(Math.abs));
    const gapZ = at(rig, 'footR', 0, 0, 0.09)[2] - at(rig, 'footL', 0, 0, -0.09)[2];
    apart = [Math.min(apart[0], gapZ), Math.max(apart[1], gapZ)];
    hips = Math.max(hips, Math.abs(joint(rig, 'hips')[2]));
    if (rig.sway > 0.9) left++;
    if (rig.sway < -0.9) right++;
    const now = rig.sway > 0.9 ? 1 : rig.sway < -0.9 ? -1 : last;
    if (now !== last) changes++;
    last = now;
  }
  assert.ok(worst < 0.006, `both soles stay within 6 mm of the floor: ${worst.toFixed(4)} m`);
  assert.ok(apart[0] > 0.2 && apart[1] < 0.31, `the feet are a little apart: ${apart[0].toFixed(3)} to ${apart[1].toFixed(3)} m`);
  assert.ok(hips < 0.04, `the hips move over the leg by ${hips.toFixed(3)} m`);
  assert.ok(left > 0 && right > 0 && changes >= 1, `the weight is on the left leg ${left} frames, on the right ${right}, changes ${changes}`);
});

test('standing, the arms hang close to the body, with the elbows a little bent and the palms inwards', () => {
  const { rig } = play(2, {});
  for (const k of ['L', 'R']) {
    const sh = joint(rig, `uarm${k}`), el = joint(rig, `farm${k}`), wr = joint(rig, `hand${k}`);
    assert.ok(Math.abs(wr[2] - sh[2]) < 0.045 && Math.abs(el[2] - sh[2]) < 0.045, `${k}: the arm hangs ${(Math.abs(wr[2] - sh[2]) * 100).toFixed(1)} cm out from under the shoulder`);
    const up = [el[0] - sh[0], el[1] - sh[1], el[2] - sh[2]], low = [wr[0] - el[0], wr[1] - el[1], wr[2] - el[2]];
    const bend = Math.acos((up[0] * low[0] + up[1] * low[1] + up[2] * low[2]) / (Math.hypot(...up) * Math.hypot(...low)));
    assert.ok(bend > 0.15 && bend < 0.6, `${k}: the elbow is bent ${bend.toFixed(2)} rad`);
    assert.ok(wr[0] > sh[0] + 0.05, `${k}: the hand is in front of the shoulder line`);
    assert.ok(rig.matrices[B[`hand${k}`] * 12 + 10] > 0.9, `${k}: the palm looks at the thigh`); // the sideways part of the direction of the hand to the body
  }
});

test('the lips lie on the face and stand out 4 mm at most (more, and they look like a shelf in the sun)', () => {
  for (const [name, look] of looks) for (const level of [FINE, PLAIN]) {
    const shape = buildShape(look, level);
    let out = -1;
    for (let i = 0; i < shape.pos.length / 3; i++) {
      const x = shape.pos[i * 3], y = shape.pos[i * 3 + 1], z = shape.pos[i * 3 + 2];
      if (shape.skin[i * 4 + 3] !== 0 || x < 0.07 || y < 1.553 || y > 1.579 || Math.abs(z) > 0.028) continue;
      out = Math.max(out, x - faceX(y, z, look.face?.jaw ?? 1));
    }
    assert.ok(out > 0.0015 && out < 0.0045, `${name}, ${level ? 'plain' : 'fine'}: the lips stand out ${(out * 1000).toFixed(1)} mm`);
  }
});

test('the traveller wears the shirt outside the trousers: no belt shows, and a moustache lies on the lip (not on the weak level, where it is only painted)', () => {
  for (const level of [FINE, PLAIN]) {
    const shape = buildShape(LOOKS.traveller, level);
    let belt = 0, hair = 0, out = -1;
    for (let i = 0; i < shape.pos.length / 3; i++) {
      const x = shape.pos[i * 3], y = shape.pos[i * 3 + 1], z = shape.pos[i * 3 + 2], slot = shape.skin[i * 4 + 3];
      if (slot === 8 && y > 0.9 && y < 1.15) belt++;
      if (slot === 1 && x > 0.07 && y > 1.568 && y < 1.592 && Math.abs(z) < 0.04) {
        hair++;
        out = Math.max(out, x - faceX(y, z, LOOKS.traveller.face.jaw));
      }
    }
    assert.equal(belt, 0, 'no belt over the shirt');
    if (level === PLAIN) assert.equal(hair, 0, 'weak level: painted only');
    else assert.ok(hair > 20 && out > 0.002 && out < 0.0065, `the moustache has ${hair} corners and stands out ${(out * 1000).toFixed(1)} mm`);
  }
});

test('running, the hands are loose fists; walking, they are only a little curled', () => {
  const walk = play(3, { stride: 1, step: 1, speed: 1.4 }).rig, run = play(3, { stride: 2, step: 0.6, speed: 5 }).rig;
  const bend = (rig) => Math.abs(rig.angle[B.fingR * 3]);
  assert.ok(bend(run) > bend(walk) + 0.4, `fingers: ${bend(walk).toFixed(2)} walking, ${bend(run).toFixed(2)} running`);
});

test('every corner has a direction to shade by, also where the hem of the shirt is pulled up onto a line', () => {
  for (const level of [FINE, PLAIN]) {
    const shape = buildShape(LOOKS.traveller, level);
    for (let i = 0; i < shape.nor.length; i += 4) assert.ok(Math.hypot(shape.nor[i], shape.nor[i + 1], shape.nor[i + 2]) > 100, 'a direction of full length (127 is one)');
  }
});

test('the hem of the shirt is higher at the sides than in front and behind, and the print goes round the sleeves and the collar on its own', () => {
  const shape = buildShape(LOOKS.traveller, FINE), slots = new Set();
  let front = 9, side = 9;
  for (let i = 0; i < shape.skin.length / 4; i++) {
    const slot = shape.skin[i * 4 + 3], x = shape.pos[i * 3], y = shape.pos[i * 3 + 1], z = shape.pos[i * 3 + 2];
    slots.add(slot);
    if (slot !== 2 || y > 1.0) continue; // the shirt itself, near its hem
    if (Math.abs(z) < 0.04 && Math.abs(x) > 0.1) front = Math.min(front, y);
    if (Math.abs(x) < 0.04 && Math.abs(z) > 0.12) side = Math.min(side, y);
  }
  assert.ok(side > front + 0.05, `the hem is ${front.toFixed(3)} m high in front and ${side.toFixed(3)} m at the sides: a shirt tail`);
  assert.ok(slots.has(2 + SLEEVE) && slots.has(2 + COLLAR), 'sleeves and collar have their own cells');
});

test('going down a stair, the steps are shorter than on the flat', () => {
  const reach = (descend) => {
    const rig = new Rig(), p = state({ stride: 1, speed: 1.7 });
    let hip = -9;
    for (let i = 0; i < 500; i++) {
      p.step += FRAME * 5.5;
      if (descend) p.y -= 0.96 * FRAME;
      rig.update(FRAME, p);
      if (i > 250) hip = Math.max(hip, rig.angle[B.thighL * 3 + 2], rig.angle[B.thighR * 3 + 2]);
    }
    return hip;
  };
  const flat = reach(false), down = reach(true);
  assert.ok(down < flat - 0.03, `the thigh goes ${flat.toFixed(2)} rad forward on the flat and ${down.toFixed(2)} rad down a stair`);
});

test('somebody who sits sinks into the seat', () => {
  const stand = play(1, {}).rig, sit = play(1, { sit: 1 }).rig;
  const drop = joint(stand, 'hips')[1] - joint(sit, 'hips')[1];
  assert.ok(drop > 0.38 && drop < 0.42, `the hips sink ${drop.toFixed(3)} m, the seats are 0.43 m high`);
  // The avatar sits on the same seat: 0.1 m of the body are below the hip joint. Shorter legs hang down straighter.
  const small = play(1, { sit: 1 }, undefined, SIZE).rig, under = (rig, size) => joint(rig, 'thighL')[1] - 0.1 * size, knee = (rig, size) => (joint(rig, 'footL')[0] - joint(rig, 'shinL')[0]) / size;
  assert.ok(Math.abs(under(small, SIZE) - under(sit, 1)) < 0.003, `${under(small, SIZE).toFixed(3)} and ${under(sit, 1).toFixed(3)} m`);
  assert.ok(knee(small, SIZE) < knee(sit, 1) && knee(small, SIZE) > -0.02, 'the feet are before the knees, or right below them');
});

test('every angle stays a number, in a long game of stopping, running, jumping and landing', () => {
  const rig = new Rig(), p = state();
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 4000; i++) {
    if (i % 90 === 0) Object.assign(p, { stride: [0, 1, 2, 0.4][Math.floor(random() * 4)], sit: random() < 0.2 ? 1 : 0, air: random() < 0.15 ? 1 : 0, vy: random() * 6 - 3, high: random() * 0.5 });
    p.step += 0.1;
    p.x += (random() - 0.5) * 0.3;
    p.z += random() * 0.2;
    if (i === 2000) p.x += 500; // put somewhere else
    rig.update(FRAME * (0.5 + random() * 2), p);
    assert.ok(finite(rig.matrices), `matrices at picture ${i}`);
  }
  assert.ok(Math.abs(rig.sq) < 1 && Math.abs(rig.sqv) < 100);
});

test('in a train that moves, one hand holds on above and the body leans into the speed', () => {
  // 20 m/s along x, braking at 1.2 m/s² after four seconds
  let v = 20;
  const { rig } = play(7, {}, (p, i) => {
    if (i * FRAME > 4) v -= 1.2 * FRAME;
    p.x += v * FRAME;
  });
  assert.ok(rig.grip > 0.95, `the hand holds on (${rig.grip.toFixed(2)})`);
  assert.ok(rig.pushF < -0.05, `braking pushes the body forward, so it leans back (${rig.pushF.toFixed(3)})`);
  const wrist = joint(rig, 'handR'), elbow = joint(rig, 'farmR');
  const along = [(wrist[0] - elbow[0]) / 0.25, (wrist[1] - elbow[1]) / 0.25, (wrist[2] - elbow[2]) / 0.25];
  const grip = [wrist[0] + along[0] * 0.06, wrist[1] + along[1] * 0.06, wrist[2] + along[2] * 0.06];
  // the body has leaned a little: the hand is where the strap is, near the target
  assert.ok(Math.abs(grip[1] - STRAP[1]) < 0.04, `the grip is at ${grip[1].toFixed(3)} m, the strap at ${STRAP[1]} m`);
  assert.ok(Math.hypot(grip[0] - STRAP[0], grip[2] - STRAP[2]) < 0.1);
  assert.ok(Math.abs(gap(joint(rig, 'uarmR'), elbow) - 0.29) < 0.005, 'the bones of the arm keep their length');
  assert.ok(Math.abs(gap(elbow, wrist) - 0.25) < 0.005);
  assert.ok(lowest(rig) > -0.002 && lowest(rig) < 0.002, 'the feet stay on the floor, wide apart');
  // the train stops: the hand lets go
  const stopped = play(9, {}, (p, i) => {
    const t = i * FRAME;
    p.x += Math.max(0, 20 - Math.max(0, t - 3) * 5) * FRAME;
  }).rig;
  assert.ok(stopped.grip < 0.02, `the hand has let go (${stopped.grip.toFixed(3)})`);
});

// The middle of a closed hand: 6 cm beyond the wrist, in the line of the forearm. For somebody of that size.
const gripOf = (rig, side, size = 1) => {
  const wrist = joint(rig, `hand${side}`), elbow = joint(rig, `farm${side}`);
  return wrist.map((v, i) => v + ((v - elbow[i]) / 0.25) * 0.06);
};
const train = (p) => (p.x += 20 * FRAME);

test('when the train code tells where the rail is, the hand on that side holds it', () => {
  for (const [side, z] of [['L', -0.52], ['L', -0.45], ['R', 0.4], ['R', 0.52]]) { // 0.52: from the middle of the aisle
    const { rig } = play(5, { railX: 0.1, railZ: z }, train);
    const [on, off] = side === 'L' ? [rig.gripL, rig.gripR] : [rig.gripR, rig.gripL];
    assert.ok(on > 0.95 && off < 0.02, `the ${side} hand holds (${on.toFixed(2)}), the other not (${off.toFixed(2)})`);
    const grip = gripOf(rig, side);
    assert.ok(Math.abs(grip[1] - 1.84) < 0.04, `the grip is ${grip[1].toFixed(3)} m high, the rail 1.84 m`);
    assert.ok(Math.abs(grip[2] - z) < 0.07, `the grip is at ${grip[2].toFixed(3)} sideways, the rail at ${z}`);
  }
});

// The trains are as big as in real life, the avatar is smaller: he does not get to the rail.
const HOLDS = { railX: 0, railZ: 0.3, strapX: 0.7, strapY: 1.614, strapZ: 0.3, poleX: 1.5, poleZ: 0 }; // all of it too far away

test('whoever is too small for the rail holds the strap that hangs from it, if that is near', () => {
  for (const [side, x, z] of [['R', 0.05, 0.22], ['L', 0.1, -0.2], ['R', 0, 0.05], ['L', -0.08, -0.25]]) {
    const { rig } = play(5, { ...HOLDS, railZ: z, strapX: x, strapZ: z }, train, SIZE), grip = gripOf(rig, side, SIZE);
    assert.ok((side === 'L' ? rig.gripL : rig.gripR) > 0.95 && (side === 'L' ? rig.gripR : rig.gripL) < 0.02, `the ${side} hand holds: ${rig.gripL.toFixed(2)} ${rig.gripR.toFixed(2)}`);
    assert.ok(Math.hypot(grip[0] - x, grip[1] - 1.614, grip[2] - z) < 0.03, `the grip is at ${grip.map((v) => v.toFixed(3))}, the strap at ${x}, 1.614, ${z}`);
    assert.ok(Math.abs(lowest(rig)) < 0.002, 'the feet stay on the floor');
  }
});

test('or a pole, if that is near and not behind them', () => {
  for (const [side, x, z] of [['R', 0.35, 0.15], ['L', 0.3, -0.25], ['R', 0.1, 0.4], ['L', 0.35, -0.02]]) {
    const { rig } = play(5, { ...HOLDS, poleX: x, poleZ: z }, train, SIZE), grip = gripOf(rig, side, SIZE);
    assert.ok((side === 'L' ? rig.gripL : rig.gripR) > 0.95 && (side === 'L' ? rig.gripR : rig.gripL) < 0.02, `the ${side} hand holds: ${rig.gripL.toFixed(2)} ${rig.gripR.toFixed(2)}`);
    assert.ok(Math.hypot(grip[0] - x, grip[2] - z) < 0.03 && grip[1] > 0.9 && grip[1] < 1.15, `the grip is at ${grip.map((v) => v.toFixed(3))}, the pole at ${x}, ${z}`);
    // The hand closes about the pole: the line through a fist, from the little finger to the thumb, stands upright.
    const o = B[`hand${side}`] * 12, m = rig.matrices, up = m[o + 4] / Math.hypot(m[o], m[o + 4], m[o + 8]);
    assert.ok(up > 0.8, `the ${side} fist stands upright, its thumb up (${up.toFixed(2)})`);
    assert.ok(Math.abs(rig.angle[B[`farm${side}`] * 3 + 1]) <= Math.PI);
  }
});

test('is nothing near, they stand with their legs apart and their hands down, and nobody grabs for straps while they walk', () => {
  for (const more of [{}, { strapX: 0.05, strapZ: 0.22, stride: 1, speed: 1.4 }, { poleX: -0.3, poleZ: 0.1 }]) {
    const { rig } = play(5, { ...HOLDS, ...more }, train, SIZE);
    assert.ok(rig.grip < 0.02 && rig.wide > 0.95, `${JSON.stringify(more)}: a hand holds ${rig.grip.toFixed(2)}, the legs ${rig.wide.toFixed(2)}`);
    for (const side of ['L', 'R']) assert.ok(joint(rig, `hand${side}`)[1] < 0.95, 'the hands are down');
  }
  const apart = (rig) => joint(rig, 'footR')[2] - joint(rig, 'footL')[2];
  assert.ok(apart(play(5, HOLDS, train, SIZE).rig) > apart(play(5, {}, undefined, SIZE).rig) + 0.06, 'wider than on a platform');
});

test('the hand goes from one strap to the next without a jump', () => {
  const rig = new Rig(1, SIZE), p = state({ ...HOLDS, strapX: 0.1, strapZ: 0.22 });
  let last = null, most = 0;
  for (let i = 0; i < 600; i++) {
    p.x += 20 * FRAME;
    if (i === 200) p.strapX = -0.1;
    if (i === 300) Object.assign(p, { strapX: 0.7, poleX: 0.3, poleZ: 0.2 });
    if (i === 400) Object.assign(p, { poleX: 0.3, poleZ: -0.2 });
    if (i === 500) p.poleX = 2;
    rig.update(FRAME, p);
    const now = ['handR', 'handL'].map((bone) => joint(rig, bone));
    if (i > 60) most = Math.max(most, gap(now[0], last[0]), gap(now[1], last[1]));
    last = now;
  }
  assert.ok(most < 0.05, `${most.toFixed(3)} m from one picture to the next`);
});

test('when a hand takes hold of the rail, the forearm turns the short way, whichever way the body faces', () => {
  for (let k = 0; k < 24; k++) {
    for (const z of [-0.9, -0.45, -0.2, 0.2, 0.4, 0.9]) {
      const face = (k / 24) * Math.PI * 2, rail = (z < 0 ? -0.52 : 0.52) - z; // as the train code tells it
      const rig = new Rig(), p = state({ turn: face, railX: rail * Math.sin(face), railZ: rail * Math.cos(face) });
      let most = 0;
      for (let i = 0; i < 240; i++) {
        p.x += 20 * FRAME;
        rig.update(FRAME, p);
        most = Math.max(most, Math.abs(rig.angle[B.farmL * 3 + 1]), Math.abs(rig.angle[B.farmR * 3 + 1]));
      }
      assert.ok(most <= Math.PI + 1e-9, `the forearm turns ${most.toFixed(2)} rad (facing ${face.toFixed(2)}, ${z} m from the middle of the car)`);
    }
  }
});

test('a train that climbs a slope is not a stair: nobody leans forward for it', () => {
  const lean = (grade) => {
    const rig = new Rig(), p = state();
    for (let i = 0; i < 400; i++) {
      p.x += 20 * FRAME;
      p.y += 20 * grade * FRAME;
      rig.update(FRAME, p);
    }
    return rig.angle[B.chest * 3 + 2];
  };
  assert.ok(Math.abs(lean(0.05) - lean(0)) < 0.004, `${lean(0).toFixed(3)} rad on the level, ${lean(0.05).toFixed(3)} rad on a slope of 5 in 100`);
});

test('in a train at a steady speed the body does not tremble, when the avatar is told the step of the game', () => {
  const scene = new THREE.Scene(), light = peopleMaterials().light;
  let seed = 3;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // Pictures of 14 to 20 ms, a train at 20 m/s. The game moves the player by its step. The avatar is told that step, or one that is up to 1 ms
  // off, as a clock gives it when the game needed a different time before the call.
  const lean = (told) => {
    const avatar = new Avatar(scene, light, { look: LOOKS.traveller, shadows: true }), p = state();
    avatar.reset();
    let most = 0;
    for (let i = 0; i < 900; i++) {
      const dt = 0.014 + random() * 0.006;
      p.x += 20 * dt;
      avatar.draw(p, told ? dt : dt + (random() - 0.5) * 0.002);
      if (i > 120) most = Math.max(most, Math.abs(avatar.rig.pushF), Math.abs(avatar.rig.pushS));
    }
    return most;
  };
  const told = lean(true), off = lean(false);
  assert.ok(told < 0.005, `told the step of the game, the lean is at most ${told.toFixed(4)} rad`);
  assert.ok(off > 0.02, `a step that is 1 ms off makes the body lean ${off.toFixed(3)} rad, so this test can see the fault`);
});

test('a step from the platform into a car, 0.6 m in one picture, is not a train: the hand does not go for the rail', () => {
  for (const when of [[30], [30, 31], [3]]) {
    const rig = new Rig(), p = state();
    let grip = 0;
    for (let i = 0; i < 240; i++) {
      if (when.includes(i)) p.x += 0.6;
      rig.update(FRAME, p);
      grip = Math.max(grip, rig.grip);
    }
    assert.ok(grip < 0.02 && rig.hold === 0, `the grip went up to ${grip.toFixed(2)} after steps in pictures ${when}`);
  }
});

test('somebody who walks on a train does not hold on as if it were a train', () => {
  // walking at 1.7 m/s on the ground: the floor itself does not move
  const { rig } = play(4, { stride: 1, speed: 1.7 }, (p) => {
    p.x += 1.7 * FRAME * Math.cos(0.7);
    p.z += 1.7 * FRAME * Math.sin(0.7);
    p.step += 0.09;
  });
  assert.ok(rig.grip < 0.02, `${rig.grip.toFixed(3)}`);
});

test('after five seconds of standing the phone comes out, and goes away again', () => {
  const early = play(3, {}).rig, out = play(9, {}).rig, away = play(21, {}).rig, again = play(30, {}).rig;
  assert.ok(early.phone < 0.01 && out.phone > 0.95 && away.phone < 0.05 && again.phone > 0.9, [early.phone, out.phone, away.phone, again.phone].map((x) => x.toFixed(2)).join(' '));
  const { rig } = play(9, {});
  const wrist = joint(rig, 'handR');
  assert.ok(wrist[0] > 0.2 && wrist[1] > 1.1 && wrist[1] < 1.3, `the phone is in front of the chest (${wrist.map((x) => x.toFixed(2))})`);
  // not while somebody walks
  assert.ok(play(9, { stride: 1, speed: 1.7 }).rig.phone < 0.01);
});

test('sitting, the hands lie on the thighs', () => {
  const { rig } = play(2, { sit: 1 });
  for (const k of ['L', 'R']) {
    const wrist = joint(rig, `hand${k}`);
    assert.ok(wrist[1] > 0.5 && wrist[1] < 0.7, `the ${k} hand is ${wrist[1].toFixed(2)} m above the floor, the thighs ${0.43 + 0.1} m`);
    assert.ok(wrist[0] > 0.08 && wrist[0] < 0.3, 'in front of the hips, on the thighs');
  }
});

test('while nobody sees the body it rests, and when it comes back it stands as if it had been seen all the time', () => {
  // Walking, standing with the phone, running, landing after a jump, and in a train that moves.
  const kinds = [{ stride: 1, speed: 1.7 }, { stride: 0 }, { stride: 2, speed: 7.6 }, { stride: 1, air: 0.6, vy: -3, high: 0.4 }, { stride: 0, go: 14 }, { sit: 1 }];
  for (const [n, { go = 0, ...kind }] of kinds.entries()) {
    const seen = new Rig(), rests = new Rig();
    const p = state(), step = (i, visible) => {
      Object.assign(p, kind, { x: p.x + ((kind.speed ?? 0) + go) * FRAME, step: p.step + (kind.speed ?? 0) * FRAME * 4, high: i % 90 < 80 ? (kind.high ?? 0) : 0 });
      seen.update(FRAME, p);
      rests.update(FRAME, { ...p, visible });
    };
    for (let i = 0; i < 100; i++) step(i, true);
    const before = Array.from(rests.matrices);
    for (let i = 100; i < 700; i++) step(i, false);
    assert.deepEqual(Array.from(rests.matrices), before, `kind ${n}: nothing is worked out for the picture`);
    assert.notDeepEqual(Array.from(seen.matrices), before, `kind ${n}: the other one has moved`);
    step(700, true);
    assert.deepEqual(Array.from(rests.matrices), Array.from(seen.matrices), `kind ${n}: the same pose`);
  }
});

test('a person put in a new place has forgotten the old one', () => {
  const { rig } = play(9, {});
  assert.ok(rig.phone > 0.9);
  rig.reset();
  assert.equal(rig.phone, 0);
  assert.equal(rig.idle, 0);
  rig.update(FRAME, state({ x: 1000 }));
  assert.ok(finite(rig.matrices));
});

test('the batik is the same every time, has all its colours, and nothing in it stands in rows', () => {
  const w = 256, h = 192, a = batikPixels(w, h), share = [0, 0, 0, 0];
  assert.deepEqual(batikPixels(w, h), a);
  for (let i = 0; i < a.length; i++) share[i % 4] += a[i] / 255 / (w * h);
  share.forEach((s, c) => assert.ok(s > 0.01 && s < 0.5, `colour ${c} covers ${(s * 100).toFixed(1)}%`));
  // Moved by any number of eighths across and fifths down, the gold must not fall onto itself, as it would with flowers in a grid
  for (let sx = 0; sx < 8; sx++) for (let sy = 0; sy < 5; sy++) {
    if (!sx && !sy) continue;
    let both = 0, one = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = a[(y * w + x) * 4] > 127, q = a[(((y + Math.round((sy * h) / 5)) % h) * w + ((x + (sx * w) / 8) % w)) * 4] > 127;
      if (p && q) both++;
      if (p) one++;
    }
    assert.ok(both < one * 0.5, `moved by ${sx}/8 and ${sy}/5, ${Math.round((both / one) * 100)}% of the gold falls onto gold`);
  }
});

test('buttons sit on the cloth in front of the shirt, only on strong devices', () => {
  const buttons = (level) => {
    const shape = buildShape(LOOKS.traveller, level);
    let n = 0;
    for (let i = 0; i < shape.pos.length / 3; i++) if (shape.skin[i * 4 + 3] === 6 && shape.pos[i * 3 + 1] > 0.8) n++;
    return n;
  };
  assert.ok(buttons(FINE) >= 6 * 12, `${buttons(FINE)} corners`);
  assert.equal(buttons(PLAIN), 0, 'painted only');
});
