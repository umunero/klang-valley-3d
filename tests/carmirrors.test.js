// What the mirrors of a car show, see src/life/carmirrors.js.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { BEHIND, HEAD } from '../src/life/cabinpaint.js';
import { Behind, CarMirrors } from '../src/life/carmirrors.js';
import { CarMotion } from '../src/life/carmotion.js';
import { bonesOf } from '../src/life/carmoves.js';
import { ALL, BONE, BONES, movingShape } from '../src/life/carparts.js';

const { solid, joints } = movingShape({ id: 'saga' }), v = (list) => new THREE.Vector3(...list);
const glass = (g) => ({ ...g, at: v(g.at), out: v(g.out), up: v(g.up), right: v(g.right) }), GLASSES = joints.mirrors.map(glass), [RIGHT, LEFT, CABIN] = GLASSES;
const near = (a, b, most, text) => assert.ok(Math.abs(a - b) <= most, `${text}: ${a.toFixed(4)}, not ${b.toFixed(4)}`);
// Where on the picture, 0 to 1 from the left and from below, is a place of the world?
const seen = (view, p) => { const q = p.clone().project(view); return [q.x / 2 + 0.5, q.y / 2 + 0.5]; };
// The same place on the glass by the law of mirrors: where the line from the eye to the mirrored place goes through it
const thrown = (eye, g, p) => {
  const back = p.clone().addScaledVector(g.out, -2 * p.clone().sub(g.at).dot(g.out)), way = back.clone().sub(eye), t = g.at.clone().sub(eye).dot(g.out) / way.dot(g.out), at = eye.clone().addScaledVector(way, t).sub(g.at);
  return [(at.dot(g.right) - g.box[0]) / (g.box[1] - g.box[0]), (at.dot(g.up) - g.box[2]) / (g.box[3] - g.box[2])];
};

test('the Saga has a mirror on each side and one in the cabin', () => {
  assert.deepEqual(joints.mirrors.map((g) => g.bone), [BONE.mirror, BONE.mirror + 1, 0]);
  assert.ok(RIGHT.at.z > 0.7 && LEFT.at.z < -0.7 && Math.abs(CABIN.at.z) < 0.01);
  for (const g of GLASSES) {
    near(g.right.dot(g.up), 0, 1e-6, 'right and up'); near(g.out.dot(g.up), 0, 1e-6, 'out and up'); near(g.right.length(), 1, 1e-6, 'right');
    assert.ok(g.out.clone().cross(g.up).distanceTo(g.right) < 1e-6, 'it is seen from behind the glass');
    assert.ok(g.out.x < -0.8, 'it looks back');
  }
  assert.ok(RIGHT.bent > 1 && LEFT.bent > 1 && CABIN.bent === 0, 'only those at the doors are bent');
});

test('a flat mirror shows every thing where the law of mirrors puts it', () => {
  const eye = v(HEAD.at), view = new Behind();
  view.stand(eye, CABIN, 100);
  // Things that the driver sees at some places of the glass, near by and far away
  for (const [x, y, far] of [[0, 0, 1.5], [-0.09, 0.02, 0.6], [0.1, -0.02, 4], [0.05, 0.015, 40]]) {
    const at = CABIN.at.clone().addScaledVector(CABIN.right, x).addScaledVector(CABIN.up, y), p = at.clone().sub(eye).normalize().reflect(CABIN.out).multiplyScalar(far).add(at);
    const [a, b] = seen(view, p), [c, d] = thrown(eye, CABIN, p);
    near(a, c, 1e-5, 'to the right'); near(b, d, 1e-5, 'up');
    near(a, (x - CABIN.box[0]) / (CABIN.box[1] - CABIN.box[0]), 1e-5, 'at its place'); near(b, (y - CABIN.box[2]) / (CABIN.box[3] - CABIN.box[2]), 1e-5, 'at its height');
    assert.ok(p.x < 0.2, 'it is behind the driver, or beside');
  }
});

test('a bent mirror shows the same in its middle and more around it', () => {
  const eye = v(HEAD.at), flat = new Behind(), bent = new Behind();
  for (const [g, way] of [[RIGHT, BEHIND.right], [LEFT, BEHIND.left]]) {
    flat.stand(eye, { ...g, bent: 0 }, 100);
    bent.stand(eye, g, 100);
    // What the driver sees in the middle of the glass
    const p = g.at.clone().sub(eye).normalize().reflect(g.out).multiplyScalar(20).add(g.at);
    for (const view of [flat, bent]) seen(view, p).forEach((q, i) => near(q, 0.5, 0.02, `${view === flat ? 'flat' : 'bent'} ${i}`));
    assert.ok(p.sub(g.at).normalize().dot(v(way).normalize()) > 0.997, 'it looks where the driver wants to look');
    // Something 2 m beside it stands nearer to the middle when the glass is bent
    const beside = g.at.clone().addScaledVector(v(way), 20).add(v([0, 0, 2 * Math.sign(g.at.z)]));
    const [a] = seen(flat, beside), [b] = seen(bent, beside);
    assert.ok(Math.abs(b - 0.5) < Math.abs(a - 0.5) * 0.85, `${a} flat, ${b} bent`);
  }
});

// A car, a picture and a graphics chip that only write down what they are asked to do
function yard(kind = {}, boost = 1) {
  const drawn = [], target = { now: null }, group = new THREE.Group(), geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(solid.pos, 3));
  geometry.setIndex(new THREE.BufferAttribute(solid.idx, 1));
  const body = new THREE.Mesh(geometry), apart = new Float32Array(ALL * 4).fill(1), motion = new CarMotion('saga', joints.stance.room);
  for (let i = 0; i < apart.length; i++) if (i % 4 < 3) apart[i] = 0;
  group.add(body);
  const uniforms = { uMirrors: { value: null }, uMirrorGain: { value: 0 }, uMirrorAt: { value: [0, 1, 2].map(() => new THREE.Vector4(9, 9, 9, 9)) }, uGlass: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) } };
  const car = { group, body, apart, uniforms, joints, bones: bonesOf(joints, motion.pose, new Float32Array(BONES * 16)) };
  const renderer = { shadowMap: { autoUpdate: true }, setRenderTarget: (t) => (target.now = t), render: (scene, view) => drawn.push({ to: target.now, whole: body.visible, rest: mirrors.rest.visible, shadows: renderer.shadowMap.autoUpdate, read: uniforms.uMirrors.value, cells: uniforms.uMirrorAt.value.map((c) => c.z), where: target.now.viewport.clone(), view }) };
  const mirrors = new CarMirrors({ renderer, kind, boost, h: 900 }, car), camera = new THREE.PerspectiveCamera(100, 1.5, 0.05, 1000);
  const look = (from, to) => { drawn.length = 0; camera.position.set(...from); camera.lookAt(...to); mirrors.draw(new THREE.Scene(), camera); return drawn; };
  return { car, mirrors, renderer, uniforms, target, motion, look };
}

test('only the mirrors that somebody sees are drawn, and all is put back', () => {
  const { car, mirrors, renderer, uniforms, target, look } = yard();
  assert.equal(look([8, 1.5, 3], [0, 0.7, 0]).length, 0, 'from in front nobody sees a glass');
  assert.ok(uniforms.uMirrorAt.value.every((c) => c.z === 0));
  const drawn = look(HEAD.at, [0.66, 0.95, 0]);
  assert.equal(drawn.length, 3, 'the driver sees all three');
  for (const d of drawn) {
    assert.ok(!d.whole && d.rest && !d.shadows, 'the car without its front, and no new shadows');
    assert.ok(d.read !== mirrors.target.texture && d.cells.every((z) => z === 0), 'nobody reads the pictures while they are drawn');
    assert.equal(d.to, mirrors.target);
  }
  // They do not lie on top of each other
  for (const [i, a] of drawn.entries()) for (const b of drawn.slice(i + 1)) assert.ok(a.where.x + a.where.z <= b.where.x || b.where.x + b.where.z <= a.where.x || a.where.y + a.where.w <= b.where.y || b.where.y + b.where.w <= a.where.y);
  assert.ok(uniforms.uMirrorAt.value.every((c) => c.z > 0) && uniforms.uMirrors.value === mirrors.target.texture);
  assert.ok(car.body.visible && !mirrors.rest.visible && renderer.shadowMap.autoUpdate && target.now === null);
  assert.ok(look([-2, 1.2, 1.6], [0.64, 0.9, 0.8]).length > 0 && uniforms.uMirrorAt.value[0].z > 0, 'from behind on the right one sees the right one');
  mirrors.dispose();
  assert.ok(uniforms.uMirrorAt.value.every((c) => c.z === 0) && uniforms.uMirrors.value !== mirrors.target.texture && !car.group.children.includes(mirrors.rest));
});

test('a glass goes with its door, and a part that is taken off shows nothing', () => {
  const { car, mirrors, motion, look } = yard();
  look(HEAD.at, [0.66, 0.95, 0]);
  const shut = mirrors.glasses[0].now.at.clone();
  motion.pose.doors[0] = 1;
  bonesOf(joints, motion.pose, car.bones);
  look(HEAD.at, [0.66, 0.95, 0]);
  assert.ok(mirrors.glasses[0].now.at.distanceTo(shut) > 0.1);
  car.apart[RIGHT.part * 4 + 3] = 0;
  look(HEAD.at, [0.66, 0.95, 0]);
  assert.equal(car.uniforms.uMirrorAt.value[0].z, 0);
});

test('its pictures are as light as the one they stand in, also where that is drawn darker', () => {
  assert.equal(yard({ type: THREE.UnsignedByteType }, 4).uniforms.uMirrorGain.value, 4);
  const { uniforms, mirrors } = yard();
  assert.equal(uniforms.uMirrorGain.value, 1);
  // The corners of each glass are the corners of its picture
  mirrors.glasses.forEach(({ at, right, up, box: [l, r, b, t] }, i) => {
    for (const [x, y, a, c] of [[l, b, 0, 0], [r, b, 1, 0], [l, t, 0, 1], [r, t, 1, 1]]) {
      const p = at.clone().addScaledVector(right, x).addScaledVector(up, y), q = new THREE.Vector4(p.x, p.y, p.z, 1);
      near(uniforms.uGlass.value[i * 2].dot(q), a, 1e-5, 'across'); near(uniforms.uGlass.value[i * 2 + 1].dot(q), c, 1e-5, 'up');
    }
  });
});
