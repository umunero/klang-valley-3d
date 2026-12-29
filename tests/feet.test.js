// The shoes stand on what one sees: on the ground that streets, landmarks and entrances lay themselves (src/world/underfoot.js), and on a stair each foot on its
// own step (src/life/soles.js). Run: node --test tests/feet.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { LANDMARKS } from '../shared/landmarks.js';
import { SITES } from '../shared/stations.js';
import { whole } from '../src/core/chores.js';
import { SIZE } from '../src/life/avatar-dress.js';
import { Marker } from '../src/life/marker.js';
import { peopleMaterials } from '../src/life/people.js';
import { Player } from '../src/life/player.js';
import { B } from '../src/life/rig.js';
import { Build } from '../src/world/build.js';
import { Solids, highest } from '../src/world/solids.js';
import { underfoot } from '../src/world/underfoot.js';

await import('./looks.js');
const { by, stations, terrain, world } = await import('./place.js'), { look } = await import('./drawn.js');
const { solids } = world, land = (x, z) => terrain.at(x, z), NEAR = 0.025; // metres: so exactly the shoes stand on it
const cm = (v) => `${(v * 100).toFixed(1)} cm`;

// All that looks up of some meshes or Builds, as triangles for highest(): x, z, y three times.
function tops(shapes) {
  const out = [];
  for (const { pos, idx, x, y, z } of shapes) {
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], ux = pos[b] - pos[a], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vz = pos[c + 2] - pos[a + 2];
      if (uz * vx - ux * vz > 1e-4) for (const k of [a, b, c]) out.push(x + pos[k], z + pos[k + 2], y + pos[k + 1]);
    }
  }
  return out;
}
const meshes = (objects) => objects.filter(({ geometry: { index, attributes }, material }) => index && attributes.position && !material.transparent && !attributes.aGone)
  .map(({ geometry: { index, attributes }, position: { x, y, z } }) => ({ pos: attributes.position.array, idx: index.array, x, y, z }));

// Of all that is drawn a little over the land, how many square metres are not where the shoes are? What is too small to stand on is left out, what lies under
// something else, what the opening over some stairs cuts away, and shut(x, z): where nobody gets to.
function apart(shapes, ground, shut = () => false) {
  const list = Float64Array.from(tops(shapes)), drawn = { x: 0, z: 0, r: 1e9, raised: list }, wrong = new Map();
  let all = 0, off = 0;
  for (let i = 0; i < list.length; i += 9) {
    const x = (list[i] + list[i + 3] + list[i + 6]) / 3, z = (list[i + 1] + list[i + 4] + list[i + 7]) / 3, y = (list[i + 2] + list[i + 5] + list[i + 8]) / 3, over = y - land(x, z);
    const area = Math.abs((list[i + 3] - list[i]) * (list[i + 7] - list[i + 1]) - (list[i + 4] - list[i + 1]) * (list[i + 6] - list[i])) / 2;
    if (over < 0.01 || over > 0.3 || area < 0.3 || ground.open(x, z) || shut(x, z) || highest(drawn, 'raised', x, z, y + 1.5) > y + 0.005) continue;
    all += area;
    const floor = ground.floor(x, z, y, 0.1), feet = floor + ground.tread(x, z, floor);
    if (Math.abs(feet - y) < NEAR) continue;
    off += area;
    wrong.set(`${x.toFixed(1)}, ${z.toFixed(1)}: ${cm(y - feet)}`, area);
  }
  return { all, off, worst: [...wrong].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} (${v.toFixed(1)} m2)`).join('; ') };
}

test('in the streets around the stations the shoes stand on the paving that is drawn there', (t) => {
  const { streets } = stations, stands = (x, z) => Math.hypot(x + 1190, z - 2030) < 125; // of Stadium Merdeka: there is a wall all round
  for (const s of streets.list) {
    streets.update(s.x, s.z); // the last one goes when somebody is at the next
    const { all, off, worst } = apart(meshes([...(s.far?.objects ?? []), ...(s.near?.objects ?? [])]), solids, stands);
    t.diagnostic(`${s.own.file.id}: ${all.toFixed(0)} m2 of paving, ${off.toFixed(1)} not under the shoes ${worst}`);
    assert.ok(off <= 0.02 * all + 1, `${s.own.file.id}: ${off.toFixed(1)} of ${all.toFixed(0)} m2, ${worst}`);
  }
});

test('and on the bridges and stairs that a street draws itself: at Bukit Bintang to Lot 10 and Sungei Wang', (t) => {
  const { streets } = stations, s = streets.list.find(({ own }) => own.file.id === 'bukitbintang'), wrong = [];
  streets.update(s.x, s.z);
  const drawn = { x: 0, z: 0, r: 1e9, raised: Float64Array.from(tops(meshes([...s.far.objects, ...s.near.objects]))) };
  let spots = 0, stairs = 0;
  for (const line of SITES.find(({ id }) => id === 'bukitbintang').links) for (let i = 1; i < line.length; i++) {
    const [[ax, az, ah], [bx, bz, bh]] = [line[i - 1], line[i]], l = Math.hypot(bx - ax, bz - az), ya = land(ax, az) + ah, yb = land(bx, bz) + bh;
    for (let d = 0.1; d < l; d += 0.1) for (const o of [-0.8, 0, 0.8]) {
      const x = ax + ((bx - ax) * d - (bz - az) * o) / l, z = az + ((bz - az) * d + (bx - ax) * o) / l, floor = solids.floor(x, z, ya + ((yb - ya) * d) / l + 0.1, 0.3);
      const feet = floor + solids.tread(x, z, floor), seen = highest(drawn, 'raised', x, z, floor + 0.45);
      spots++;
      if (line.steps) stairs++;
      if (Math.abs(feet - seen) > NEAR) wrong.push(`${x.toFixed(1)}, ${z.toFixed(1)}: ${cm(seen - feet)}`);
    }
  }
  t.diagnostic(`${spots} spots, ${stairs} of them on stairs: the shoes are wrong at ${wrong.length}`);
  assert.ok(stairs > 400);
  assert.ok(wrong.length < spots * 0.005, wrong.slice(0, 20).join('; '));
});

test('and so at the landmarks', async (t) => {
  const shut = {
    batucaves: (x, z, y) => land(x, z) > y + 8, // here the rock comes out of the land
    theanhou: (x, z) => Math.hypot(x + 2688, z - 4005) < 12, // the storeys under the terrace, behind their walls
    negara: (x, z) => Math.hypot(x + 2323, z - 1760) < 20 || Math.hypot(x + 2168, z - 1802) < 18, // the water round the mausoleum, and the pool in the south-east
  };
  for (const { id, x, y: own, z } of LANDMARKS) {
    const model = (await import(`../src/landmarks/${id}.js`)).default, y = own ?? land(x, z), b = new Build(), ground = (u, v) => land(x + u, z + v) - y, floors = [];
    (model.near ?? model.far).call(model, b, { ground, glass: new Build() });
    model.solids?.({ ground, wall() {}, floor: (all) => { for (let i = 2; i < all.length; i++) for (const p of [all[0], all[i - 1], all[i]]) floors.push(x + p[0], z + p[2], y + p[1]); } });
    const mine = new Solids({ terrain, tiles: new Map(), near: [] });
    const { raised, steps } = whole(underfoot(b, x, y, z, { land, floors }));
    mine.add(x, z, 10, [], floors, [], [], [], raised, steps);
    const { all, off, worst } = apart([{ ...b, x, y, z }], mine, (u, v) => shut[id]?.(u, v, y));
    t.diagnostic(`${id}: ${all.toFixed(0)} m2 of paving, ${off.toFixed(1)} not under the shoes ${worst}`);
    assert.ok(off <= 0.02 * all + 3, `${id}: ${off.toFixed(1)} of ${all.toFixed(0)} m2, ${worst}`);
  }
});

// On the stairs of a station: what is drawn there, and where a foot goes.
test('on all kinds of stairs a foot finds the steps that are drawn', (t) => {
  for (const [code, what] of [['KG12', 'a raised station'], ['KG17', 'the entrances of one below the ground'], ['KG16', 'a big hall'], ['MR4', 'the monorail'], ['AG7', 'an old station']]) {
    const st = by(code), s = stations.list[st.id], { around, seen } = look([st]);
    let many = 0, good = 0, most = 0;
    for (const { floors: f } of s.inner.entries) for (let i = 0; i < f.length; i += 9) {
      const ux = f[i + 3] - f[i], uz = f[i + 4] - f[i + 1], uy = f[i + 5] - f[i + 2], vx = f[i + 6] - f[i], vz = f[i + 7] - f[i + 1], vy = f[i + 8] - f[i + 2];
      const flat = Math.abs(ux * vz - uz * vx), level = flat / Math.hypot(uy * vz - uz * vy, flat, ux * vy - uy * vx);
      if (!(level < 0.97 && level > 0.5)) continue;
      const drawn = (x, y, z) => { const hit = seen(x, y + 0.45, z, x, y - 0.45, z); return hit && hit.what !== 'a sign' ? y + 0.45 - 0.9 * hit.at : NaN; };
      for (let a = 0.05; a < 1; a += 0.09) for (let b = 0.05; b < 1 - a; b += 0.13) {
        const x = f[i] + ux * a + vx * b, z = f[i + 1] + uz * a + vz * b, y = f[i + 2] + uy * a + vy * b;
        around({ x, y, z }, 0.9);
        // A step is level. The rest is the roof of a stair below, and the metal beside an escalator.
        const top = drawn(x, y, z);
        if (![[0.03, 0], [-0.03, 0], [0, 0.03], [0, -0.03]].every(([p, q]) => Math.abs(drawn(x + p, y, z + q) - top) < 0.002)) continue;
        many++;
        const away = Math.abs(y + solids.tread(x, z, y) - top);
        if (away < NEAR) good++;
        else most = Math.max(most, away);
      }
    }
    t.diagnostic(`${code}, ${what}: ${good} of ${many} places on a step, the worst of the others ${cm(most)} away`);
    assert.ok(many > 100 && good / many > 0.97, `${code}: ${good} of ${many}`);
  }
});

test('where the lowest steps of a stair lie under the land, the shoes stand on the land', () => {
  const b = new Build(), floors = [[0, -3, -1, 10, -3, 5, 10, 3, 5], [0, -3, -1, 10, 3, 5, 0, 3, -1]].flat(), level = { at: () => 0 };
  b.steps(0, 10, -1, 5, -3, 3, 0.2);
  const mine = new Solids({ terrain: level, tiles: new Map(), near: [] });
  mine.add(5, 0, 20, [], floors, [], [], [], [], whole(underfoot(b, 0, 0, 0, { floors })).steps);
  for (let x = 0.05; x < 9.9; x += 0.1371) {
    const y = mine.floor(x, 0, 99, 0), shoe = y + mine.tread(x, 0, y), step = -1 + (Math.floor((x / 10) * 30) + 1) * 0.2;
    assert.ok(Math.abs(shoe - Math.max(0, step)) < 1e-6, `${x.toFixed(2)}: ${shoe.toFixed(2)}, the step is at ${step.toFixed(2)}`);
  }
});

// A stair of 14 m and somebody who walks on it. slope: of the floor, high: of a step.
const LONG = 14, FROM = 6;
function stair(slope, high) {
  const b = new Build(), rise = LONG * slope, n = Math.round(rise / high), floors = [];
  if (n) b.steps(FROM, FROM + LONG, 0, rise, -3, 3, high);
  for (const [x0, y0, x1, y1] of [[-10, 0, FROM, 0], [FROM, 0, FROM + LONG, rise], [FROM + LONG, rise, 40, rise]]) floors.push(x0, -3, y0, x1, -3, y1, x1, 3, y1, x0, -3, y0, x1, 3, y1, x0, 3, y0);
  const mine = new Solids({ terrain: { at: () => -50 }, tiles: new Map(), near: [] });
  mine.add(10, 0, 40, [], floors, [], [], [], [], whole(underfoot(b, 0, 0, 0, { floors })).steps);
  Object.assign(mine, { push: (x, z) => ({ x, z, hit: false }), dry: () => 1, sinks: () => false, aloft: () => false, open: () => false });
  const seen = (x) => (x < FROM ? 0 : x >= FROM + LONG ? rise : n ? ((Math.floor(((x - FROM) / LONG) * n + 1e-9) + 1) * rise) / n : (x - FROM) * slope);
  return { solids: mine, seen };
}
function walk({ solids: mine, seen }, up, input, { feet = true, seconds = 8 } = {}) {
  const player = new Player(new THREE.Scene(), peopleMaterials(), { shadows: false }), m = player.avatar.rig.matrices, from = up ? 3.4 : FROM + LONG + 2.2, dt = 1 / 60, out = [];
  player.place(from, mine.floor(from, 0, 99, 0), 0, up ? 0 : Math.PI);
  for (let k = 0; k < seconds / dt; k++) {
    player.walk(dt, { x: 0, y: input }, up ? -Math.PI / 2 : Math.PI / 2, { run: false, jump: false, solids: mine });
    if (!feet) player.solids = null;
    player.draw(dt);
    // How high heel and tip of both shoes are over what is drawn there
    const over = ['L', 'R'].map((s) => Math.min(...[[`foot${s}`, -0.062], [`toe${s}`, 0.218]].map(([bone, ahead]) => {
      const o = B[bone] * 12, z = s === 'L' ? -0.09 : 0.09;
      return player.y + m[o + 4] * ahead + m[o + 6] * z + m[o + 7] - seen(player.x + m[o] * ahead + m[o + 2] * z + m[o + 3]);
    })));
    if (player.x > FROM + 1.5 && player.x < FROM + LONG - 1.5) out.push({ over, body: Float32Array.from(m) });
  }
  return out;
}

test('going up and down, no shoe goes into a step, and one foot stands on the stair', (t) => {
  for (const [name, slope, high] of [['a stair', 0.63, 0.17], ['an escalator', 0.577, 0.21], ['low steps', 0.3, 0.15]]) for (const up of [true, false]) for (const [how, input] of [['walking', 0.5], ['running', 1]]) {
    const all = walk(stair(slope, high), up, input), deep = all.flatMap(({ over }) => over.map((v) => Math.max(0, -v))), mean = deep.reduce((a, b) => a + b, 0) / deep.length, most = Math.max(...deep);
    const high1 = all.map(({ over }) => Math.max(0, Math.min(...over))), hovers = high1.reduce((a, b) => a + b, 0) / high1.length, what = `${name} ${up ? 'up' : 'down'}, ${how}`;
    t.diagnostic(`${what}: in a step ${cm(mean)}, at most ${cm(most)}; the lower shoe ${cm(hovers)} over it`);
    assert.ok(all.length > 100 && mean < 0.006 && most < 0.12, `${what}: ${cm(mean)}, at most ${cm(most)}`);
    assert.ok(hovers < 0.055, `${what}: ${cm(hovers)} over the steps`);
  }
});

test('standing on a stair, both shoes lie on a step', () => {
  for (let i = 0; i < 12; i++) {
    const s = stair(0.63, 0.17), player = new Player(new THREE.Scene(), peopleMaterials(), { shadows: false }), m = player.avatar.rig.matrices, x = 9 + i * 0.09, turn = i * 0.8;
    player.place(x, s.solids.floor(x, 0, 99, 0), 0, turn);
    for (let k = 0; k < 40; k++) {
      player.walk(1 / 60, { x: 0, y: 0 }, 0, { run: false, jump: false, solids: s.solids });
      player.draw(1 / 60);
    }
    for (const side of ['L', 'R']) {
      const [heel, tip] = [[`foot${side}`, -0.062], [`toe${side}`, 0.218]].map(([bone, ahead]) => { const o = B[bone] * 12, z = side === 'L' ? -0.09 : 0.09; return player.y + m[o + 4] * ahead + m[o + 6] * z + m[o + 7] - s.seen(player.x + m[o] * ahead + m[o + 2] * z + m[o + 3]); });
      assert.ok(Math.min(heel, tip) > -0.012 && Math.min(heel, tip) < 0.012, `turned by ${turn.toFixed(1)}, ${side}: heel ${cm(heel)}, tip ${cm(tip)}`);
    }
  }
});

test('on level ground nothing changes: the body moves as if it felt no ground', () => {
  const s = stair(0, 1), [a, b] = [true, false].map((feet) => walk(s, true, 0.5, { feet, seconds: 6 }));
  a.forEach(({ body }, i) => body.forEach((v, k) => assert.ok(Math.abs(v - b[i].body[k]) < 1e-5, `picture ${i}`)));
  assert.ok(SIZE < 1 && a.length > 100);
});

test('the arrows of the guide and its ring lie over the paving, however high it is', () => {
  const guide = { goal: {}, way: { real: true, off: 0, left: 60, i: 1, points: [{ x: 0, y: 5, z: 0, left: 60 }, { x: 60, y: 5, z: 0, left: 0 }] }, ground: (x, z) => ({ x, z, y: 5 }), game: { world: { solids: { kerb: (x) => (x > 30 ? 0.33 : 0) } } } };
  const marker = new Marker(new THREE.Scene()), at = new THREE.Vector3(), m = new THREE.Matrix4();
  marker.lay(guide, 0);
  assert.ok(marker.steps.count > 8);
  for (let i = 0; i < marker.steps.count; i++) {
    marker.steps.getMatrixAt(i, m);
    at.setFromMatrixPosition(m);
    assert.ok(Math.abs(at.y - (at.x > 30 ? 5.41 : 5.24)) < 1e-4, `${at.x.toFixed(1)}: ${at.y.toFixed(2)}`);
  }
  marker.update(0.1, { ...guide, target: { x: 60, y: 5, z: 0 } }, { position: new THREE.Vector3() }, 0);
  assert.ok(Math.abs(marker.at.y + marker.rings.position.y - 5.39) < 1e-6);
});
