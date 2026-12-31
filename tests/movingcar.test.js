// The cars whose parts move: src/life/carparts.js (the shape), carmoves.js (where the parts are) and carmotion.js (how they get there).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bonesOf, restPose } from '../src/life/carmoves.js';
import { CarMotion } from '../src/life/carmotion.js';
import { ALL, BONE, BONES, LOOSE, canMove, movingShape } from '../src/life/carparts.js';
import { MODELS, MODEL_IDS, SAGA_HANDLES, carShape } from '../src/life/carshapes.js';
import { NOTHING, dotAt, photo } from './carlook.js';

// Triangles. In the first Saga nothing is a box any more: see sagaengine.js for its engine, which can be taken apart into 25 things, and sagacabin.js for its seats, belts and linings. See sagaskin.js for its outside after photos.
// That takes 25 times as many as the simple form, and more than a weak phone draws of the whole city (85,000, a common one 365,000, see docs/handover/road-vehicles.md). It is for the page to check the cars, one at a time. No car in the city may ever get it.
const IDS = MODEL_IDS.filter(canMove), MOST = 10000, OWN = { saga: 450000 }; // 6,000 of them are its driver, see sagadriver.test.js, and 55,000 what one sees only with a door open: its ends, the frames of the windows, the openings
// What such a car has made anew also on its outside, a little rounder than the simple form and so a few millimetres away from it: the mirrors, the wipers, the handles and the locks. Where they are is checked in sagaparts.test.js.
const FRESH = [BONE.wiper, BONE.wiper + 1, BONE.blade, BONE.blade + 1, BONE.mirror, BONE.mirror + 1]; // wipers and mirrors of such a car lie elsewhere, as on its photos: see sagawipers.test.js and sagamirrors.test.js
const FOOT = [[0.64, 0.74], [0.84, 0.99], [0.7, 0.78]], atFoot = (...p) => p.every((v, k) => v === null || (Math.abs(v) > FOOT[k][0] && Math.abs(v) < FOOT[k][1])); // the foot of such a mirror stands on the door
// The lower hinges of its rear doors with their plates on the door. Its own outside bulges there and hides them, the simple form is flatter by 16 mm. That they stay behind its own is checked in sagahinges.test.js.
const atHinge = (part, x, y) => [BONE.body, BONE.door + 2, BONE.door + 3].includes(part) && Math.abs(x + 0.202) < 0.028 && Math.abs(y - 0.429) < 0.024;
const inGap = (part, x, y) => part === BONE.body && x > -1.495 && x < -1.46 && y > 0.988; // the seven screws in the gap between the rear window and the lid of the boot: the car of the city has its gap elsewhere
const atPost = (part, x, y) => part === BONE.body && x > -0.275 && x < -0.13 && y > 0.99 && y < 1.11; // the rubber beside the pillar between the doors: it fits the frames of its own doors, see sagaopen.test.js
const anew = (id, part, x, y) => id in OWN && (FRESH.includes(part) || atHinge(part, x, y) || inGap(part, x, y) || atPost(part, x, y) || ((part === BONE.door || part === BONE.door + 1) && atFoot(x, y, null)) || (part >= BONE.door && part < BONE.door + 4 && (SAGA_HANDLES.at.some(([a, b]) => x > a - 0.004 && x < a + 0.152 && y > b - 0.004 && y < b + 0.083) || Math.hypot(x - SAGA_HANDLES.lock[0], y - SAGA_HANDLES.lock[1]) < 0.014)));
const each = (make) => Object.fromEntries(IDS.map((id) => [id, make(id)]));
const shapes = each((id) => movingShape({ id })), stills = each((id) => carShape({ id, lod: 0 })); // stills: the simple form for the traffic, near by
const bare = each((id) => (id in OWN ? movingShape({ id, dressed: false }) : shapes[id])); // to compare with those: the Saga without its own outside, that is another car of the same model, see sagaparts.test.js
const partOf = (layer, i) => Math.floor(layer.more[i * 4 + 3] + 0.0005), boneOf = (layer, i) => { const part = partOf(layer, i); return part < BONES ? part : BONE.body; }; // what is only taken out moves with the body, see apart.test.js
const moved = (bones, bone, [x, y, z]) => [0, 1, 2].map((r) => bones[bone * 16 + r] * x + bones[bone * 16 + 4 + r] * y + bones[bone * 16 + 8 + r] * z + bones[bone * 16 + 12 + r]);
const place = (layer, i) => [...layer.pos.slice(i * 3, i * 3 + 3)];
// All points of some parts, in a pose
function points(shape, layer, bones, wanted) {
  const list = [];
  for (let i = 0; i < shape[layer].pos.length / 3; i++) { const b = boneOf(shape[layer], i); if (wanted(b)) list.push(moved(bones, b, place(shape[layer], i))); }
  return list;
}
const span = (list, k) => list.reduce(([low, high], p) => [Math.min(low, p[k]), Math.max(high, p[k])], [Infinity, -Infinity]);
const pose = (more) => ({ ...restPose(), ...more });
const close = (a, b, far, what) => assert.ok(Math.abs(a - b) <= far, `${what}: ${a.toFixed(3)} and ${b.toFixed(3)}`);

test('the real cars have moving parts, the others do not', () => {
  for (const id of ['kancil', 'saga', 'wira', 'myvi', 'bezza', 'axia', 'viva', 'savvy', 'gen2', 'waja', 'inspira', 'kenari', 'neo', 'rusa', 'arena']) assert.ok(IDS.includes(id), id);
  assert.ok(!canMove('hatch') && !canMove('bus') && !canMove('nothing'));
});

// Nothing else loads the file that puts them into the world, so without this nobody notices when it lost something that it needs.
test('the file that puts a moving car into the world can be loaded', async () => {
  const { MovingCar } = await import('../src/life/movingcar.js');
  assert.equal(typeof MovingCar, 'function');
});

// What is only made for open doors and lids has to stay inside while all is shut: looked at from all sides, both versions are equally far away.
test('a shut car with moving parts has the same body as the one without', () => {
  const step = 0.03, reach = 40, wrong = new Set();
  for (const id of IDS) {
    const bones = bonesOf(bare[id].joints, restPose());
    // axis: along which one looks, side: from which end. Gives the nearest place of the car on a grid.
    const seen = (corners, axis, side) => {
      const [u, v] = [0, 1, 2].filter((k) => k !== axis), grid = new Map();
      for (let i = 0; i < corners.length; i += 3) {
        const [a, b, c] = corners.slice(i, i + 3), size = (b[u] - a[u]) * (c[v] - a[v]) - (b[v] - a[v]) * (c[u] - a[u]);
        if (Math.abs(size) < 1e-9) continue;
        const from = (k) => Math.ceil(Math.min(a[k], b[k], c[k]) / step - 0.5), to = (k) => Math.floor(Math.max(a[k], b[k], c[k]) / step - 0.5);
        for (let m = from(u); m <= to(u); m++) for (let n = from(v); n <= to(v); n++) {
          const x = (m + 0.5) * step, y = (n + 0.5) * step;
          const s = ((x - a[u]) * (c[v] - a[v]) - (y - a[v]) * (c[u] - a[u])) / size, t = ((b[u] - a[u]) * (y - a[v]) - (b[v] - a[v]) * (x - a[u])) / size;
          if (s < 0 || t < 0 || s + t > 1) continue;
          const key = m * 1000 + n, far = side * (a[axis] + s * (b[axis] - a[axis]) + t * (c[axis] - a[axis]));
          if (far > (grid.get(key) ?? -reach)) grid.set(key, far);
        }
      }
      return grid;
    };
    const all = (shape, at, kept = () => true) => ['solid', 'glass'].flatMap((layer) => [...shape[layer].idx].filter((i) => kept(shape[layer], i)).map((i) => at(shape[layer], i)));
    const [now, before] = [all(bare[id], (layer, i) => moved(bones, boneOf(layer, i), place(layer, i)), (layer, i) => !(id in OWN && FRESH.includes(boneOf(layer, i)))), all(stills[id], place)];
    for (const [axis, side, what] of [[0, 1, 'front'], [0, -1, 'back'], [2, 1, 'right'], [2, -1, 'left'], [1, 1, 'above']]) {
      const [a, b] = [seen(now, axis, side), seen(before, axis, side)];
      for (const [key, far] of a) {
        const m = Math.round(key / 1000), p = (m + 0.5) * step, q = (key - m * 1000 + 0.5) * step;
        // Through a wheel arch one looks past the wheel at the wall of the engine bay
        if (axis === 2 && bare[id].joints.axles.some((x) => Math.hypot(p - x, q - bare[id].joints.radius) < bare[id].joints.radius + 0.12)) continue;
        if (id in OWN && atFoot(...[[null, p, q], [p, null, q], [p, q, null]][axis])) continue;
        // Where the body turns away from the eye the next place on the grid may be much nearer
        const out = far - Math.max(...[-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => b.get(key + i * 1000 + j) ?? -reach)));
        if (out > 0.008) wrong.add(`${id}, ${what}: ${p.toFixed(2)} ${q.toFixed(2)}, ${out.toFixed(3)} m`);
      }
    }
  }
  assert.deepEqual([...wrong], []);
});

// The walls of the engine bay, the linings and edges of the doors, the bowl of the flap for the petrol: a few millimetres too long, and one sees a dark crack.
test('what is only made for open doors and lids stays hidden while they are shut', () => {
  const INSIDE = 31, wrong = [];
  for (const id of IDS) {
    const { solid, glass, joints: { axles, radius } } = bare[id], was = stills[id], all = () => true;
    // Through a wheel arch one looks past the wheel at the wall of the engine bay
    const arch = (x, y) => axles.some((at) => Math.hypot(x - at, y - radius) < radius + 0.14);
    let dots = 0;
    for (const [degrees, up] of [[15, 0.12], [45, 0.35], [80, 0.12], [135, 0.35], [165, 0.12], [-30, 0.12], [-100, 0.12], [-150, 0.12]]) {
      const turn = (degrees * Math.PI) / 180, c = Math.cos(turn), s = Math.sin(turn), cu = Math.cos(up), su = Math.sin(up);
      const { near: now, who } = photo(solid, (i) => Math.round(boneOf(solid, i)) !== BONE.prop, turn, up), still = photo(was.solid, all, turn, up).near;
      const [pane, before] = [glass, was.glass].map((layer) => photo(layer, all, turn, up).near);
      for (let i = 0; i < now.length; i++) {
        if (now[i] - still[i] < 0.002 || pane[i] > now[i] || before[i] > still[i]) continue;
        // The flap for the petrol lies on the paint, so it may stand out where the body ends
        if (still[i] === NOTHING && solid.info[solid.idx[who[i]] * 4] !== INSIDE) continue;
        const [right, high] = dotAt(i), there = (near) => [right * s + (near * cu - high * su) * c, high * cu + near * su];
        if (anew(id, Math.round(boneOf(solid, solid.idx[who[i]])), ...there(now[i]))) continue;
        if (!arch(...there(now[i])) && !(still[i] !== NOTHING && arch(...there(still[i])))) dots++;
      }
    }
    if (dots > 6) wrong.push(`${id}: ${dots} dots`); // of 5 mm each, in eight photos
  }
  assert.deepEqual(wrong, []);
});

test('a moving car stays light, and every part has something to show', () => {
  for (const id of IDS) {
    const { solid, glass } = shapes[id], n = (solid.idx.length + glass.idx.length) / 3, most = OWN[id] ?? MOST;
    assert.ok(n <= most, `${id} has ${n} triangles, at most ${most}`);
    const seen = new Set();
    for (const layer of [solid, glass]) for (let i = 0; i < layer.pos.length / 3; i++) {
      const part = partOf(layer, i);
      assert.ok(Number.isInteger(part) && part >= 0 && part < ALL, `${id}: part ${part}`);
      assert.ok(place(layer, i).every(Number.isFinite), `${id}: a broken place`);
      seen.add(boneOf(layer, i));
    }
    // A car with three doors has none at the back. There and in doors that slide the windows are fixed.
    const { doors, glass: panes } = shapes[id].joints, none = [2, 3].flatMap((i) => [...(doors.length < 2 ? [BONE.door + i] : []), ...(panes.length < 2 ? [BONE.glass + i] : [])]).concat(id in OWN ? [] : [BONE.blade, BONE.blade + 1]); // only a car of its own has blades that turn on their arms
    for (let b = 0; b < BONES; b++) assert.equal(seen.has(b), !none.includes(b), `${id}: part ${b}`);
  }
});

test('shut, it has the size of the car in the traffic', () => {
  for (const id of IDS) {
    const bones = bonesOf(bare[id].joints, restPose()), now = points(bare[id], 'solid', bones, (b) => b !== BONE.prop), was = stills[id].solid, old = Array.from({ length: was.pos.length / 3 }, (_, i) => place(was, i));
    // Its mirrors are the widest part of a car: one that has mirrors of its own is not as wide
    for (const k of id in OWN ? [0, 1] : [0, 1, 2]) for (const e of [0, 1]) close(span(now, k)[e], span(old, k)[e], 0.004, `${id}, ${'xyz'[k]}`);
  }
});

test('left and right are alike', () => {
  for (const id of IDS) for (const layer of ['solid', 'glass']) {
    const count = (b) => { const l = shapes[id][layer]; let n = 0; for (const i of l.idx) if (boneOf(l, i) === b) n++; return n; };
    for (const b of [BONE.wheel, BONE.wheel + 2, BONE.door, BONE.door + 2, BONE.glass, BONE.glass + 2, BONE.mirror]) assert.equal(count(b), count(b + 1), `${id}, ${layer}, part ${b}`);
  }
});

test('doors open outwards and turn around their front edge, or slide back beside the car', () => {
  for (const id of IDS) for (let i = 0; i < shapes[id].joints.doors.length * 2; i++) {
    const s = i % 2 ? -1 : 1, open = [0, 0, 0, 0];
    open[i] = 1;
    const mine = (b) => b === BONE.door + i, shut = points(shapes[id], 'solid', bonesOf(shapes[id].joints, restPose()), mine), wide = points(shapes[id], 'solid', bonesOf(shapes[id].joints, pose({ doors: open })), mine);
    if (shapes[id].joints.doors[i >> 1].slide) {
      // It goes back by almost its own length, at one height, and clear of the rear wheel.
      const { axles, radius } = shapes[id].joints, wheel = Math.max(...points(shapes[id], 'solid', bonesOf(shapes[id].joints, restPose()), (b) => b === BONE.wheel + 2).map((p) => Math.abs(p[2])));
      assert.ok(wide.every((p, k) => p[0] < shut[k][0] - 0.8 && Math.abs(p[1] - shut[k][1]) < 1e-6), `${id}, door ${i} does not slide back`);
      assert.ok(wide.every((p) => p[2] * s > wheel || Math.hypot(p[0] - axles[1], p[1] - radius) > radius), `${id}, door ${i} goes through the wheel`);
      const half = bonesOf(shapes[id].joints, pose({ doors: open.map((v) => v * 0.15) }));
      assert.ok(points(shapes[id], 'solid', half, mine).every((p, k) => Math.abs(p[0] - shut[k][0]) < 1e-6 && (p[2] - shut[k][2]) * s > 0.1), `${id}, door ${i} does not come out first`);
      continue;
    }
    const front = shut.reduce((best, p, k) => (p[0] > shut[best][0] ? k : best), 0), back = shut.reduce((best, p, k) => (p[0] < shut[best][0] ? k : best), 0);
    assert.ok(Math.hypot(...[0, 1, 2].map((k) => wide[front][k] - shut[front][k])) < 0.12, `${id}, door ${i}: its hinge walks away`);
    assert.ok((wide[back][2] - shut[back][2]) * s > 0.5, `${id}, door ${i} opens the wrong way`);
    assert.ok(wide.every((p) => p[1] > 0.1), `${id}, door ${i} touches the ground`);
  }
});

test('windows go down into the door and stay inside it', () => {
  for (const id of IDS) for (let i = 0; i < shapes[id].joints.glass.length * 2; i++) {
    const { joints } = shapes[id], low = [0, 0, 0, 0], mine = (b) => b === BONE.glass + i;
    low[i] = 1;
    const up = points(shapes[id], 'glass', bonesOf(joints, restPose()), mine), down = points(shapes[id], 'glass', bonesOf(joints, pose({ windows: low })), mine);
    const door = points(shapes[id], 'solid', bonesOf(joints, restPose()), (b) => b === BONE.door + i);
    assert.ok(span(down, 1)[1] < span(up, 1)[1] - 0.2, `${id}, window ${i} hardly moves`);
    assert.ok(span(down, 1)[0] > span(door, 1)[0], `${id}, window ${i} comes out below`);
    const [far, near] = [span(door, 2), span(down, 2)];
    assert.ok(near[0] >= far[0] - 0.001 && near[1] <= far[1] + 0.001, `${id}, window ${i} comes out at the side`);
  }
});

test('bonnet and lid open, and the rod meets the bonnet', () => {
  for (const id of IDS) {
    const { joints } = shapes[id], rest = bonesOf(joints, restPose()), up = bonesOf(joints, pose({ bonnet: 1, lid: 1 }));
    const high = (bones, bone) => span(points(shapes[id], 'solid', bones, (b) => b === bone), 1)[1];
    for (const bone of joints.lid.side || joints.bed ? [BONE.bonnet] : [BONE.bonnet, BONE.lid]) {
      // The front and the back of a van stand upright, so that its lids do not go up over the roof. Their lower edges go up instead.
      const low = (bones) => span(points(shapes[id], 'solid', bones, (b) => b === bone), 1)[0];
      assert.ok(joints.small ? low(up) > low(rest) + (bone === BONE.lid ? 1 : 0.12) : high(up, bone) > high(rest, bone) + 0.25, `${id}, part ${bone}`);
    }
    if (joints.lid.side) {
      // It turns around its right edge: the left one swings out behind the car, and nothing goes up.
      const [shut, wide] = [rest, up].map((bones) => points(shapes[id], 'solid', bones, (b) => b === BONE.lid));
      const left = shut.reduce((best, p, i) => (p[2] < shut[best][2] ? i : best), 0);
      assert.ok(wide[left][0] < shut[left][0] - 0.9, `${id}: the tailgate does not swing out`);
      assert.ok(wide.every((p, i) => Math.abs(p[1] - shut[i][1]) < 1e-6), `${id}: the tailgate goes up`);
      assert.ok(Math.max(...wide.map((p) => p[0])) < joints.axles[1] - joints.radius + 0.1, `${id}: the tailgate goes into the car`);
    }
    if (joints.bed) {
      // The tailgate of a pick-up folds down around its lower edge until it lies flat behind the car, and it does not touch the bumper.
      const flat = points(shapes[id], 'solid', up, (b) => b === BONE.lid), [low, top] = span(flat, 1), end = span(points(shapes[id], 'solid', rest, (b) => b === BONE.lid), 0)[0];
      assert.ok(top - low < 0.13 && top < 0.76, `${id}: the tailgate ends between ${low.toFixed(2)} and ${top.toFixed(2)} m`);
      assert.ok(span(flat, 0)[0] < end - 0.25, `${id}: the tailgate does not fold back`);
      assert.ok(low > Math.max(...points(shapes[id], 'solid', rest, (b) => b === BONE.body).filter((p) => p[0] < end - 0.02).map((p) => p[1])) - 0.01, `${id}: the tailgate goes into the bumper`);
    }
    const rod = points(shapes[id], 'solid', up, (b) => b === BONE.prop), tip = rod.reduce((a, p) => (p[1] > a[1] ? p : a));
    const gap = Math.min(...points(shapes[id], 'solid', up, (b) => b === BONE.bonnet).map((p) => Math.abs(p[1] - tip[1]) + Math.abs(p[0] - tip[0])));
    assert.ok(gap < 0.35, `${id}: the rod ends ${gap.toFixed(2)} m from the bonnet`);
    // Lying down it is under the bonnet
    assert.ok(span(points(shapes[id], 'solid', rest, (b) => b === BONE.prop), 1)[1] < high(rest, BONE.bonnet), `${id}: the rod sticks out`);
  }
});

const run = (m, seconds, each = () => {}) => { for (let t = 0; t < seconds; t += 1 / 30) { m.update(1 / 30); each(); } };

test('with the bonnet open the painted edge below it is free: nothing of the openings in the front lies on it', () => {
  const TIMES = 3, wrong = []; // three times as big, so one dot of the photo is 1.7 mm wide
  for (const id of IDS) {
    const { pos, idx, info, uv, more } = shapes[id].solid, nose = MODELS[id].length / 2, large = { idx, pos: pos.map((v, i) => (v - [nose - 0.3, 0.69, 0][i % 3]) * TIMES) };
    const of = (i, kinds) => Math.floor(more[i * 4 + 3] + 0.0005) === BONE.body && pos[i * 3] > nose - 0.75 && kinds.includes(info[i * 4]);
    // From above, and from above in front. 38 and 39: the radiator, and what else lies in an opening. Paint with such a number is the edge along a gap. What is 3 cm before it is the edge of the opening.
    for (const [turn, up] of [[0, 90], [0, 65], [25, 65]]) {
      const [opening, edge] = [(i) => of(i, [38, 39]), (i) => of(i, [20]) && uv[i * 2] <= -19.9].map((wanted) => photo(large, wanted, (turn * Math.PI) / 180, (up * Math.PI) / 180).near);
      let looked = 0, on = 0;
      edge.forEach((y, i) => { if (y !== NOTHING) { looked++; if (opening[i] > y + 0.0002 * TIMES && opening[i] < y + 0.03 * TIMES) on++; } });
      if (looked < 3000 || on) wrong.push(`${id} from ${turn} and ${up} degrees: something lies on ${on} of ${looked} dots`);
    }
  }
  assert.deepEqual(wrong, []);
});

test('only what lies on the bonnet opens with it: the front below stays, with its panel and its badge', () => {
  // Surfaces by their numbers in carshapes.js: paint and the lining below it. The Saga has bare painted metal there instead of a lining. The Myvi has more on its bonnet: a wing of chrome and the upper half of the slim grille. On that of the Saga are the two black nozzles for the windscreen.
  const lining = { saga: '39 painted' }, more = { myvi: ['29', '30', '39', '39 painted'], saga: ['30'] };
  for (const id of IDS) {
    const { solid } = shapes[id], { info, idx } = solid, found = new Set([...idx].filter((i) => boneOf(solid, i) === BONE.bonnet).map((i) => `${info[i * 4]}${info[i * 4 + 3] ? ' painted' : ''}`));
    assert.deepEqual([...found].sort(), ['20 painted', lining[id] ?? '31', ...(more[id] ?? [])].sort(), id);
  }
});

test('what is wanted happens, and shuts again', () => {
  for (const id of IDS) {
    const m = new CarMotion(id), w = m.want, { pose: p } = m;
    w.doors.fill(1);
    w.windows.fill(1);
    w.bonnet = w.lid = w.flap = w.mirrors = 1;
    run(m, 6);
    for (const v of [...p.doors, ...p.windows, p.bonnet, p.lid, p.flap, p.mirrors]) close(v, 1, 0.02, id);
    w.windows.fill(0);
    assert.ok(!m.ready(), `${id} would drive with open doors`);
    run(m, 6);
    for (const v of [...p.doors, ...p.windows, p.bonnet, p.lid, p.flap, p.mirrors]) close(v, 0, 0.02, id);
    assert.ok(m.ready());
  }
});

test('the wipers always go back to rest', () => {
  const m = new CarMotion(IDS[0]);
  m.wiping = true;
  run(m, 1.9);
  m.wiping = false;
  run(m, 2);
  assert.equal(m.pose.wipe, 0);
});

test('it drives, turns to the right, brakes and stands still', () => {
  for (const id of IDS) {
    const m = new CarMotion(id);
    m.gas = 1;
    run(m, 3);
    assert.ok(m.x > 5 && Math.abs(m.z) < 0.01, `${id} is at ${m.x}, ${m.z}`);
    close(m.gone / MODELS[id].radius % (Math.PI * 2), m.pose.roll, 1e-6, `${id}, wheels`);
    m.steer = 1;
    run(m, 2, () => assert.ok(Math.abs(m.pose.lean) < 0.12 && Math.abs(m.pose.dip) < 0.08 && Math.abs(m.pose.lift) < 0.05, `${id} tips over`));
    assert.ok(m.turn > 0.3 && m.z > 0.5 && m.state.signal === 1, `${id} does not turn right`);
    m.gas = m.steer = 0;
    m.brake = 1;
    run(m, 4);
    assert.equal(m.speed, 0);
    assert.equal(m.state.brake, 1);
  }
});

// Full gas, then the wheel turned as far as it goes and the brake: there the body leans on the outer front wheel and dips on it, and the wheel is still turned.
test('no tyre comes through a wing, however hard somebody brakes in a bend', () => {
  for (const id of IDS) {
    const { solid: s, joints: { axles, track, radius, stance } } = shapes[id], out = new Float32Array(BONES * 16), states = [];
    for (const time of [0.8, 1.6, 3]) for (const wait of [0.3, 0.6]) {
      const m = new CarMotion(id, stance.room);
      let most = 0, worst = null;
      m.gas = 1;
      run(m, time);
      m.steer = 1; // the left wheel is outside
      run(m, wait);
      m.gas = 0;
      m.brake = 1;
      run(m, 1.5, () => { const down = axles[0] * m.pose.dip - track[0] * m.pose.lean - m.pose.lift; if (down > most) { most = down; worst = { ...m.pose }; } });
      states.push(worst);
    }
    // How far out the flank of the left front tyre is at a distance from its axle, and the paint around it that looks to the side
    const R = radius, flank = new Float32Array(200), skin = [], at = (i) => [s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]];
    for (let i = 0; i < s.pos.length / 3; i++) if (boneOf(s, i) === BONE.wheel + 1) { const [x, y, z] = at(i); for (let k = Math.min(199, Math.floor(Math.hypot(x - axles[0], y - R) * 500)); k >= 0 && flank[k] < -z - track[0]; k--) flank[k] = -z - track[0]; }
    for (let t = 0; t < s.idx.length; t += 3) {
      const [i, j, k] = s.idx.slice(t, t + 3), [a, b, c] = [i, j, k].map(at);
      if (s.info[i * 4] !== 20 || boneOf(s, i) !== BONE.body || a[2] > -0.5 || Math.hypot(a[0] - axles[0], a[1] - R) > R + 0.25) continue;
      const [u, v] = [b, c].map((q) => q.map((w, n) => w - a[n])), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (n[2] > -0.7 * Math.hypot(...n)) continue;
      const steps = Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...v)) / 0.015);
      for (let p = 0; p <= steps; p++) for (let q = 0; p + q <= steps; q++) skin.push(a.map((w, m) => w + (u[m] * p + v[m] * q) / steps));
    }
    assert.ok(skin.length > 100, id);
    for (const p of [pose({ steer: 0.58 }), pose({ steer: -0.58 }), ...states]) {
      const bones = bonesOf(shapes[id].joints, p, out), c = Math.cos(p.steer), d = Math.sin(p.steer);
      let through = 0;
      for (const q of skin) {
        const [x, y, z] = moved(bones, BONE.body, q), dx = x - axles[0], dz = z + track[0], far = Math.hypot(dx * c + dz * d, y - R + stance.flat);
        if (far < R - 0.012) through = Math.max(through, flank[Math.floor(far * 500)] - (dx * d - dz * c));
      }
      assert.ok(through < 0.002, `${id}: the tyre stands ${(through * 1000).toFixed(0)} mm out of the wing at ${JSON.stringify(p)}`);
    }
  }
});

test('the parts are worked out without new lists', () => {
  const { joints } = shapes[IDS[0]], out = new Float32Array(BONES * 16);
  assert.equal(bonesOf(joints, pose({ steer: 0.3, wipe: 0.4 }), out), out);
  assert.ok(out.every(Number.isFinite));
});

test('the covers of the lamps keep their reflectors', () => {
  const HEAD = 21, CLEAR = 37;
  for (const id of IDS) {
    const bowls = (l) => { const set = new Set(); for (let i = 0; i < l.pos.length / 3; i++) if ([HEAD, CLEAR].includes(l.info[i * 4]) && [BONE.body, LOOSE.lamps, LOOSE.tailLamps].includes(partOf(l, i))) set.add([...l.more.slice(i * 4, i * 4 + 3), ...l.uv.slice(i * 2, i * 2 + 2)].join()); return [...set].sort(); };
    const now = bowls(bare[id].solid), was = bowls(stills[id].solid);
    assert.ok(was.length > 1, id);
    assert.deepEqual(now, was, id);
  }
});

test('behind an open tailgate the car is open: no piece of it stays behind', () => {
  // Looking in from behind: the first thing must be deep inside the car.
  for (const id of IDS.filter((name) => shapes[name].joints.hatch)) {
    const { solid: { pos, idx }, joints } = shapes[id], bones = bonesOf(joints, pose({ lid: 1 })), at = Array.from({ length: pos.length / 3 }, (_, i) => moved(bones, boneOf(shapes[id].solid, i), place(shapes[id].solid, i)));
    const lid = points(shapes[id], 'solid', bonesOf(joints, restPose()), (b) => b === BONE.lid), [low, high] = span(lid, 1), end = span(lid, 0)[0], wrong = [];
    for (const z of [-0.4, -0.25, 0.25, 0.4]) for (const share of [0.3, 0.45, 0.6, 0.9]) {
      const y = low + (high - low) * share;
      let first = Infinity;
      for (let i = 0; i < idx.length; i += 3) {
        if (boneOf(shapes[id].solid, idx[i]) === BONE.lid) continue;
        const [a, b, c] = [0, 1, 2].map((k) => at[idx[i + k]]), area = (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]);
        const u = ((y - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (z - a[2])) / area, v = ((b[1] - a[1]) * (z - a[2]) - (y - a[1]) * (b[2] - a[2])) / area;
        if (Math.abs(area) > 1e-9 && u >= 0 && v >= 0 && u + v <= 1) first = Math.min(first, a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]));
      }
      if (first < end + (share > 0.8 ? 0.42 : 0.2)) wrong.push(`${z} ${share}: ${(first - end).toFixed(2)}`);
    }
    assert.deepEqual(wrong, [], id);
  }
});
