// What the garage tells about the real cars, and from where it shows them, see dev/carfacts.js and dev/places.js. Run: node --test tests/carfacts.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALWAYS, CARS, MADE, allPhotos, guesses, paints, photoLink, sizeOf } from '../dev/carfacts.js';
import { OPENS, PLACES, TILT, fit, outline, outside } from '../dev/places.js';
import { PACE } from '../src/life/carhands.js';
import { LIMITS } from '../src/life/carmotion.js';
import { BONE, canMove, movingShape } from '../src/life/carparts.js';
import { MODELS, MODEL_IDS } from '../src/life/carshapes.js';
import { TYRE } from '../src/life/outsidepaint.js';

const ids = Object.keys(CARS), shapes = new Map(ids.map((id) => [id, movingShape({ id })]));

test('the page has every real car, and nothing else', () => assert.deepEqual([...ids].sort(), MODEL_IDS.filter(canMove).sort()));

test('each car is as big as the real one, within 3 cm', () => {
  for (const id of ids) {
    const built = sizeOf(shapes.get(id));
    CARS[id].size.forEach((real, i) => assert.ok(Math.abs(built[i] - real) < 0.03, `${id}, ${['length', 'width', 'height', 'axles'][i]}: ${built[i].toFixed(3)} and ${real}`));
  }
});

test('every colour has a name, and the first one is there', () => {
  for (const id of ids) {
    const { colors, first } = CARS[id];
    assert.equal(colors.length, MODELS[id].colors.length, id);
    const all = paints(id);
    for (const k of [0, 1]) assert.equal(new Set(all.map((paint) => paint[k])).size, all.length, id);
    assert.ok(all[first] && all.every(([name, hex]) => name && Number.isInteger(hex)), id);
  }
});

test('every line leads to a place that this car has', () => {
  for (const id of ids) {
    const { guess, meant, kind, made, photos } = CARS[id], { joints } = shapes.get(id);
    assert.ok(guess.length && meant.length && kind && MADE[made[0]] && photos.length, id);
    for (const [text, place] of guesses(id)) {
      assert.ok(text && !/[.]$/.test(text), `${id}: ${text}`);
      const at = PLACES[place]?.(MODELS[id], joints);
      assert.ok(at && [at.turn, at.up, ...(at.at ?? [])].every(Number.isFinite), `${id}: ${place}`);
      if (at.at) assert.equal(at.at.length, 3, `${id}: ${place}`);
    }
  }
  for (const [text, , ...not] of ALWAYS.guess) for (const id of not) assert.ok(CARS[id] && !guesses(id).some(([other]) => other === text), id);
});

test('what the web says about the real car has its source, and the model keeps to it', () => {
  for (const id of ids) {
    const { real, found, tyres } = CARS[id];
    if (!real) continue;
    assert.match(found, /^\d{1,2} [A-Z][a-z]+ \d{4}$/, id);
    assert.equal(new Set(real.map(([what]) => what)).size, real.length, id);
    for (const [what, says, ...pages] of real) {
      assert.ok(what && says && !/[.]$/.test(says) && pages.length, `${id}: ${what}`);
      for (const [name, to] of pages) assert.ok(name && /^https:\/\/[^ ]+$/.test(to) && new URL(to), `${id}: ${what}, ${to}`);
    }
    assert.ok(tyres, id);
  }
  // The Saga of the photos: 175 mm wide tyres, and as fast as the lists say
  const { solid: s, joints } = shapes.get('saga'), far = [Infinity, -Infinity], says = (what) => CARS.saga.real.find(([name]) => name === what)[1];
  for (let i = 0; i < s.pos.length / 3; i++) if (s.info[i * 4] === TYRE.kind && Math.floor(s.more[i * 4 + 3] + 5e-4) === BONE.wheel) { const z = s.pos[i * 3 + 2]; far[0] = Math.min(far[0], z); far[1] = Math.max(far[1], z); }
  assert.ok(Math.abs(far[1] - far[0] - 0.175) < 0.004 && CARS.saga.tyres.startsWith('175/70 R13'), `the tyre is ${((far[1] - far[0]) * 1000).toFixed(0)} mm wide`);
  assert.ok(joints.track[0] > joints.track[1], 'the wheels in front stand further apart than those behind');
  assert.equal(parseInt(says('Top speed'), 10), Math.round(LIMITS.saga.top * 3.6));
  assert.equal(PACE.length - 1, parseInt(says('Gearbox'), 10));
});

test('the links are links', () => {
  for (const id of ids) for (const url of [...CARS[id].photos.map(([, file]) => photoLink(file)), allPhotos(CARS[id]), ...CARS[id].from.map(([, to]) => to), ...(CARS[id].like?.slice(1) ?? [])]) {
    assert.ok(/^https?:\/\/[^ ]+$/.test(url) && new URL(url), `${id}: ${url}`);
  }
  for (const id of ids) for (const [, file] of CARS[id].photos) assert.match(file, /\.jpe?g$/i, id);
});

// How much of the picture the points fill, 1: up to its edge.
function filled(points, eye, wide, high) {
  const c = Math.cos(eye.turn), s = Math.sin(eye.turn), cu = Math.cos(eye.up), su = Math.sin(eye.up);
  const at = [eye.along + c * cu * eye.far, eye.aim + su * eye.far, eye.out + s * cu * eye.far];
  let most = 0;
  for (let i = 0; i < points.length; i += 3) {
    const [x, y, z] = [points[i] - at[0], points[i + 1] - at[1], points[i + 2] - at[2]], deep = -(x * c * cu + y * su + z * s * cu);
    assert.ok(deep > 0, 'a point behind the eye');
    most = Math.max(most, Math.abs(x * s - z * c) / deep / wide, Math.abs(y * cu - (x * c + z * s) * su) / deep / high);
  }
  return most;
}
const tall = Math.tan((19 * Math.PI) / 180);

test('the whole car is in the picture from every side, and fills it', () => {
  for (const id of ids) {
    const shape = shapes.get(id), edge = outline(shape), points = outline(shape, null, 1500); // so many directions find every point that sticks out
    for (const ratio of [0.8, 1.2, 2.2]) for (const up of [TILT[0], 0.05, 0.2, 0.45, 0.8, 1.2, TILT[1]]) for (let turn = 0; turn < 6.3; turn += 0.2) {
      const much = filled(points, fit([edge, null], tall * ratio, tall, { turn, up }), tall * ratio, tall);
      assert.ok(much < 1 && much > 0.92, `${id}, turned ${turn.toFixed(1)}, up ${up}, ${ratio}: ${much.toFixed(3)}`);
    }
  }
});

test('open doors and lids stay in the picture too', () => {
  for (const id of ids) {
    const shape = shapes.get(id), shut = outline(shape), open = Object.keys(OPENS).map((part) => outline(shape, part));
    assert.ok(open.every((o) => o.length >= 12 && o.every(Number.isFinite)), id);
    const across = (list) => { let most = 0; for (let i = 2; i < list.length; i += 3) most = Math.max(most, Math.abs(list[i])); return most; };
    assert.ok(across(open[0]) > across(shut) + (id === 'rusa' ? 0.2 : 0.3), `${id}: doors reach ${across(open[0]).toFixed(2)} m`);
    const eye = { turn: 0.62, up: 0.2 };
    fit([shut, ...open], tall * 1.2, tall, eye);
    for (const list of [shut, ...open]) assert.ok(filled(list, eye, tall * 1.2, tall) < 0.94, id);
  }
});

test('the eye never gets into the car', () => {
  for (const id of ids) {
    const m = MODELS[id];
    for (let turn = 0; turn < 6.3; turn += 0.45) for (const up of [TILT[0], 0, 0.3, TILT[1]]) for (const [along, aim, out] of [[0, 0.7, 0], [m.length / 2, 0.4, m.width / 2], [-m.length / 2, m.height, -m.width / 2]]) {
      const far = outside(m, { turn, up, along, aim, out }, 0.29), x = along + Math.cos(turn) * Math.cos(up) * far, y = aim + Math.sin(up) * far, z = out + Math.sin(turn) * Math.cos(up) * far;
      assert.ok(Math.abs(x) > m.length / 2 + 0.28 || Math.abs(z) > m.width / 2 + 0.28 || y > m.height + 0.28, `${id} ${turn} ${up}`);
    }
  }
});

test('one can look at an open door from near, and does not get into the car there either', () => {
  const m = MODELS.saga, [along, aim, out] = [0.45, 0.6, 1.6];
  let stayed = 0;
  for (let turn = 0; turn < 6.3; turn += 0.15) for (const up of [TILT[0], 0, 0.3, 1]) for (const wish of [0.3, 0.5, 1.2, 3, 8]) {
    const far = Math.max(wish, outside(m, { turn, up, along, aim, out, far: wish }, 0.29)), x = along + Math.cos(turn) * Math.cos(up) * far, y = aim + Math.sin(up) * far, z = out + Math.sin(turn) * Math.cos(up) * far;
    assert.ok(Math.abs(x) > m.length / 2 + 0.28 || Math.abs(z) > m.width / 2 + 0.28 || y > m.height + 0.28, `${turn} ${up} ${wish}`);
    if (Math.sin(turn) > 0 || wish < 0.4) { assert.equal(far, wish, `${turn} ${up} ${wish}`); stayed++; }
  }
  assert.ok(stayed > 400);
});

test('the buttons for the hooks of the doors lead to them', () => {
  assert.deepEqual(ids.filter((id) => shapes.get(id).joints.hooks), ['saga']);
  const { joints } = shapes.get('saga'), m = MODELS.saga;
  const views = ['hook', 'rearhook', 'lock'].map((name) => PLACES[name](m, joints));
  assert.deepEqual(views.map((v) => v.open), [0, 2, 0]); // the door that has to be open for it
  for (const { turn, up, at: [x, y, z], near } of views) {
    const eye = [x + Math.cos(turn) * Math.cos(up) * near, y + Math.sin(up) * near, z + Math.sin(turn) * Math.cos(up) * near];
    assert.ok(near <= 0.5 && eye[2] > m.width / 2 + 0.1, `the eye at ${eye}`);
  }
  // The hooks stand a little lower than in the shape, as the whole car does. The lock is as high as its hook, and as far from the hinge
  const [hook, rear, lock] = views.map((v) => v.at), { x, z } = joints.doors[0], from = (p) => Math.hypot(p[0] - x, p[2] - z);
  for (const [i, p] of [hook, rear].entries()) assert.ok(Math.hypot(...p.map((v, k) => v - joints.hooks[i][k])) < 0.06, `${p}`);
  assert.ok(lock[2] > hook[2] + 0.7 && Math.abs(from(lock) - from(hook)) < 0.02 && Math.abs(lock[1] - hook[1]) < 0.02, `${lock}`);
});
