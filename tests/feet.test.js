// The shoes stand on what one sees: on the ground that streets, landmarks and entrances lay themselves (src/world/underfoot.js), and on a stair each foot on its
// own step (src/life/soles.js). Run: node --test tests/feet.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { LANDMARKS } from '../shared/landmarks.js';
import { SITES } from '../shared/stations.js';
import { whole } from '../src/core/chores.js';
import { DarkSpots } from '../src/life/darkspots.js';
import { touches } from '../src/life/gait.js';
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
  for (const [code, what] of [['KG12', 'a raised station'], ['KG17', 'the entrances of one below the ground'], ['KG18A', 'one where the stairs go on down to the hall'], ['KG16', 'a big hall'], ['MR4', 'the monorail'], ['AG7', 'an old station']]) {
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

// A stair of 14 m, or a ramp (high: 0), with level ground before and behind it, and somebody who walks on it. slope: of the floor, high: of a step, wide: to each side.
const LONG = 14, FROM = 6, FRAME = 1 / 60;
function stair(slope, high, wide = 3) {
  const b = new Build(), rise = LONG * slope, n = high ? Math.round(rise / high) : 0, floors = [];
  if (n) b.steps(FROM, FROM + LONG, 0, rise, -wide, wide, high);
  for (const [x0, y0, x1, y1] of [[-70, 0, FROM, 0], [FROM, 0, FROM + LONG, rise], [FROM + LONG, rise, 40, rise]]) floors.push(x0, -30, y0, x1, -30, y1, x1, 30, y1, x0, -30, y0, x1, 30, y1, x0, 30, y0);
  const mine = new Solids({ terrain: { at: () => -50 }, tiles: new Map(), near: [] });
  mine.add(10, 0, 90, [], floors, [], [], [], [], whole(underfoot(b, 0, 0, 0, { floors })).steps);
  Object.assign(mine, { push: (x, z) => ({ x, z, hit: false }), dry: () => 1, sinks: () => false, aloft: () => false, open: () => false });
  const seen = (x) => (x < FROM ? 0 : x >= FROM + LONG ? rise : n ? ((Math.floor(((x - FROM) / LONG) * n + 1e-9) + 1) * rise) / n : (x - FROM) * slope);
  return { solids: mine, seen };
}
// A pavement that lies so high over the road, from FROM on, 4 m wide
function pavement(high) {
  const floors = [[-60, -30, 0, 90, -30, 0, 90, 30, 0], [-60, -30, 0, 90, 30, 0, -60, 30, 0]].flat(), [a, b] = [FROM, FROM + 4];
  const mine = new Solids({ terrain: { at: () => 0 }, tiles: new Map(), near: [] });
  mine.add(10, 0, 90, [], floors, [], [], [], [[a, -30, high, a, 30, high, b, 30, high], [a, -30, high, b, 30, high, b, -30, high]].flat(), []);
  Object.assign(mine, { push: (x, z) => ({ x, z, hit: false }), dry: () => 1, sinks: () => false, aloft: () => false, open: () => false });
  return { solids: mine, seen: (x) => (x >= a && x < b ? high : 0) };
}
// How far a place of a shoe is over what is drawn there, or in it: then the shortest way out counts, up or to the side.
const over = (seen) => ([x, h]) => {
  if (h >= seen(x)) return h - seen(x);
  let d = 0.002;
  while (d < seen(x) - h && seen(x - d) > h && seen(x + d) > h) d += 0.002;
  return -d;
};
// What one sees at every picture: the heel, the ball and the tip of both shoes in the world, how high the hips are in the body, and whether a foot stands.
const PLACES = [['foot', -0.062], ['toe', 0.135], ['toe', 0.218]];
function play({ solids: mine }, input, { from = 0, z = 0, turn = 0, seconds = 8, feet = true } = {}) {
  const spots = new DarkSpots(new THREE.Scene()), player = new Player(new THREE.Scene(), peopleMaterials(), { shadows: false, spots }), { rig } = player.avatar, m = rig.matrices, out = [];
  player.place(from, mine.floor(from, z, 99, 0), z, turn);
  for (let k = 0; k < seconds / FRAME; k++) {
    const { y = 0, yaw = -Math.PI / 2, run = false } = input(k * FRAME);
    player.walk(FRAME, { x: 0, y }, yaw, { run, jump: false, solids: mine });
    if (!feet) player.solids = null;
    player.draw(FRAME);
    const shoes = ['L', 'R'].map((s) => PLACES.map(([bone, ahead]) => {
      const o = B[bone + s] * 12, side = s === 'L' ? -0.09 : 0.09;
      return [player.x + m[o] * ahead + m[o + 2] * side + m[o + 3], player.y + m[o + 4] * ahead + m[o + 6] * side + m[o + 7], player.z + m[o + 8] * ahead + m[o + 10] * side + m[o + 11]];
    }));
    const h = B.hips * 12, dark = [0, 1, 2].map((i) => [...spots.rows.array.subarray(i * 4, i * 4 + 4)].map((v, n) => v + (n < 3 ? [player.x, player.y, player.z][n] : 0)));
    out.push({ x: player.x, y: player.y, z: player.z, step: player.step, shoes, hips: m[h + 5] * 0.93 + m[h + 7], stands: rig.soles.feet.map((f) => f.air === 0), body: Float32Array.from(m), dark });
  }
  return out;
}
const west = (y, run) => () => ({ y, run, yaw: Math.PI / 2 }), east = (y, run) => () => ({ y, run });
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const STAIRS = [['a stair', 0.63, 0.17], ['an escalator', 0.577, 0.21], ['low steps', 0.3, 0.15]];

test('going up and down, no shoe goes into a step, and one foot stands on the stair', (t) => {
  for (const [name, slope, high] of STAIRS) for (const up of [true, false]) for (const [how, y] of [['walking', 0.5], ['running', 1]]) {
    const s = stair(slope, high), all = [0, 1, 2, 3].flatMap((i) => play(s, (up ? east : west)(y), { from: up ? 3.4 - i * 0.41 : FROM + LONG + 2.2 + i * 0.41, turn: up ? 0 : Math.PI, seconds: y < 1 ? 10 : 5.5 })).filter(({ x }) => x > FROM + 1.5 && x < FROM + LONG - 1.5);
    const lows = all.map(({ shoes }) => shoes.map((f) => Math.min(...f.map(over(s.seen))))), deep = lows.flat().map((v) => Math.max(0, -v)), most = Math.max(...deep), hovers = mean(lows.map((v) => Math.max(0, Math.min(...v)))), what = `${name} ${up ? 'up' : 'down'}, ${how}`;
    t.diagnostic(`${what}: in a step ${cm(mean(deep))}, at most ${cm(most)}; the lower shoe ${cm(hovers)} over it`);
    assert.ok(all.length > 400 && mean(deep) < 0.002 && most < 0.07, `${what}: ${cm(mean(deep))}, at most ${cm(most)}`);
    assert.ok(hovers < (y < 1 ? 0.01 : 0.03), `${what}: ${cm(hovers)} over the steps`);
  }
});

test('up a kerb and down from it, no shoe goes into the pavement, and the body goes softly', (t) => {
  const s = pavement(0.15);
  for (const [how, y] of [['walking', 0.5], ['running', 1]]) for (const edge of [FROM, FROM + 4]) {
    const runs = [0, 1, 2, 3, 4, 5].map((i) => play(s, east(y), { from: edge - 3 - i * 0.27, seconds: y < 1 ? 4 : 2.5 }).filter(({ x }) => Math.abs(x - edge) < 1.6));
    const lows = runs.flat().map(({ shoes }) => shoes.map((f) => Math.min(...f.map(over(s.seen))))), deep = lows.flat().map((v) => Math.max(0, -v)), jerk = Math.max(...runs.flatMap((all) => all.slice(2).map(({ y: h, hips }, k) => Math.abs(h + hips - 2 * (all[k + 1].y + all[k + 1].hips) + all[k].y + all[k].hips))));
    const what = `${how} ${edge === FROM ? 'up' : 'down'}`, most = Math.max(...deep), often = deep.filter((v) => v > 0.02).length / deep.length;
    t.diagnostic(`${what}: at most ${cm(most)} in it, more than 2 cm in ${(often * 100).toFixed(1)} % of the pictures, the hips ${cm(jerk)}`);
    assert.ok(most < 0.05 && often < 0.01 && jerk < 0.025, `${what}: ${cm(most)}, the hips ${cm(jerk)}`);
  }
});

test('whoever pushes against a wall walks on the spot, with the shoes before it', () => {
  const ground = stair(0, 0), WALL = 3, BODY = 0.32; // the body stops so far before a wall, see player.js
  ground.solids.push = (x, z) => ({ x: Math.min(x, WALL - BODY), z, hit: x > WALL - BODY });
  for (const [what, y, run] of [['walking', 0.5, false], ['running', 1, false], ['as fast as he can', 1, true]]) {
    const all = play(ground, east(y, run), { from: -1, seconds: 6 }).slice(-120), tip = Math.max(...all.flatMap(({ shoes }) => shoes.flat().map(([x]) => x)));
    assert.ok(tip < WALL, `${what}: a shoe is ${cm(tip - WALL)} in the wall`);
    assert.ok(new Set(all.map(({ stands }) => String(stands))).size > 1, `${what}: the feet still go up and down`);
  }
});

test('standing on a stair, both shoes lie on a step', () => {
  for (let i = 0; i < 12; i++) {
    const s = stair(0.63, 0.17), { shoes } = play(s, () => ({ yaw: 0 }), { from: 9 + i * 0.09, turn: i * 0.8, seconds: 0.7 }).at(-1);
    shoes.forEach((f, k) => {
      const [heel, , tip] = f.map(([x, y]) => y - s.seen(x));
      assert.ok(Math.min(heel, tip) > -0.012 && Math.min(heel, tip) < 0.012, `turned by ${(i * 0.8).toFixed(1)}, ${'LR'[k]}: heel ${cm(heel)}, tip ${cm(tip)}`);
    });
  }
});

// Everything that somebody does with a keyboard or a stick
const level = stair(0, 0), steps = stair(0.63, 0.17), WAYS = [
  ['walking', level, east(0.5), { from: -60 }], ['running', level, east(1), { from: -60 }], ['as fast as he can', level, east(1, true), { from: -66 }],
  ['walking, stopping', level, (t) => ({ y: t % 2.3 < 1.2 ? 0 : 0.5 }), { from: -60 }], ['running, stopping', level, (t) => ({ y: t % 2.3 < 1.2 ? 0 : 1 }), { from: -60 }],
  ['walking, turning', level, (t) => ({ y: 0.5, yaw: Math.floor(t / 0.83) * 1.9 }), { from: -20 }], ['running in a circle', level, (t) => ({ y: 1, yaw: t * 2.4 }), { from: -20 }],
  ['up a ramp', stair(0.12, 0), east(0.5), { from: 1 }], ['up a stair', steps, east(0.5), { from: 1, seconds: 14 }], ['down a stair', steps, west(0.5), { from: 24, turn: Math.PI, seconds: 14 }], ['stopping on a stair', steps, (t) => ({ y: t % 2.1 < 1 ? 0 : 0.5 }), { from: 4, seconds: 14 }],
];

// How far the shoes that stand move from picture to picture. They roll over the heel, the ball or the tip: one of these stays where it is.
const slid = (all) => all.slice(1).flatMap(({ stands, shoes }, k) => [0, 1].filter((i) => stands[i] && all[k].stands[i]).map((i) => Math.min(...PLACES.map((_, n) => Math.hypot(...[0, 1, 2].map((r) => shoes[i][n][r] - all[k].shoes[i][n][r]))))));
// How much the hips change their speed from picture to picture, in the world: so much further they are than they would be without that.
const jumps = (all) => all.slice(2).map(({ y, hips }, k) => Math.abs(y + hips - 2 * (all[k + 1].y + all[k + 1].hips) + all[k].y + all[k].hips));

test('a shoe that stands does not slide', (t) => {
  for (const [what, ground, input, more] of WAYS) {
    const all = play(ground, input, more), slides = slid(all).sort((a, b) => a - b);
    const most = slides.at(-1), nearly = slides[Math.floor(slides.length * 0.97)], none = all.filter(({ stands }) => !stands[0] && !stands[1]).length / all.length;
    t.diagnostic(`${what}: ${(mean(slides) * 1000).toFixed(2)} mm a picture, 97 of 100 under ${(nearly * 1000).toFixed(1)} mm, at most ${cm(most)}; no shoe on the ground ${(none * 100).toFixed(0)} % of the time`);
    assert.ok(mean(slides) < 0.0006 && nearly < 0.006 && most < 0.04, `${what}: ${cm(nearly)}, at most ${cm(most)}`);
    if (/walking|up a/.test(what)) assert.ok(none < 0.01, `${what}: whoever walks always has a foot on the ground`);
    if (/running in|as fast/.test(what)) assert.ok(none > 0.3 && none < 0.65, `${what}: whoever runs flies between two steps, for ${none.toFixed(2)} of the time`);
  }
});

test('and the body does not jerk', (t) => {
  for (const [what, ground, input, more] of WAYS) {
    const jerks = jumps(play(ground, input, more)), most = Math.max(...jerks), usual = Math.sqrt(mean(jerks.map((v) => v * v)));
    t.diagnostic(`${what}: the hips ${cm(usual)}, at most ${cm(most)}`);
    assert.ok(usual < 0.007 && most < 0.05, `${what}: ${cm(usual)}, at most ${cm(most)}`);
  }
});

// The legs know a stair before the body is on it. Until 29 December 2026 they did not: the hips sank by up to 34 cm before the first step down, and the shoes slid.
test('where a stair begins and where it ends, the hips stay up and go on softly, and no shoe slides', (t) => {
  for (const up of [true, false]) for (const [how, y, low, soft] of [['walking', 0.5, 0.56, 0.7], ['running', 1, 0.5, 1.4]]) for (const [where, x] of [['foot', FROM], ['head', FROM + LONG]]) {
    const far = y < 1 ? 3.2 : 5.5, runs = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => play(steps, (up ? east : west)(y), { from: x + (up ? -1 : 1) * (far + i * (y < 1 ? 0.17 : 0.34)), turn: up ? 0 : Math.PI, seconds: y < 1 ? 4.2 : 3 }));
    const near = runs.map((all) => all.filter((q, k) => k > 40 && Math.abs(q.x - x) < 1.4)), hips = Math.min(...near.flat().map((q) => q.hips)), jump = mean(near.map((all) => Math.max(...jumps(all)))) / FRAME, slides = Math.max(...near.flatMap(slid));
    const deep = Math.max(...near.flat().flatMap(({ shoes }) => shoes.map((f) => -Math.min(0, ...f.map(over(steps.seen)))))), what = `${how} ${up ? 'up' : 'down'}, at its ${where}`;
    t.diagnostic(`${what}: the hips never under ${cm(hips)}, their speed jumps by ${cm(jump)} a second; a shoe slides ${cm(slides)}, and is ${cm(deep)} in a step, at most`);
    assert.ok(hips > low && jump < soft && slides < 0.015 && deep < 0.08, what);
  }
});

// The stairs of the map are smooth, and some begin a high step below their footbridge. deep: that step. slant: the edge of the bridge lies so much further ahead for each
// metre to the right. ledge: just beside the way on the right it goes on for so many metres.
function below(deep, slant, ledge) {
  const floors = [], edge = (z) => FROM + slant * z + (z > 0.03 ? ledge : 0), sides = Array.from({ length: 41 }, (_, i) => i - 20).toSpliced(21, 0, 0.0299, 0.0301), end = FROM + LONG, foot = -deep - LONG * 0.62;
  const lay = (x0, y0, x1, y1, z0, z1, far0 = x1, far1 = x1) => floors.push(x0, z0, y0, far0, z0, y1, far1, z1, y1, x0, z0, y0, far1, z1, y1, x0, z1, y0);
  sides.slice(1).forEach((z, i) => lay(-60, 0, 0, 0, sides[i], z, edge(sides[i]), edge(z)));
  lay(FROM - 0.4, -deep + 0.4 * 0.62, end, foot, -20, 20); // it begins a little under the bridge
  lay(end, foot, 70, foot, -20, 20);
  const mine = new Solids({ terrain: { at: () => -50 }, tiles: new Map(), near: [] });
  mine.add(10, 0, 90, [], floors, [], [], [], [], []);
  return Object.assign(mine, { push: (x, z) => ({ x, z, hit: false }), dry: () => 1, sinks: () => false, aloft: () => false, open: () => false });
}

// Until 30 December 2026 the feet lost the floor there: the body went down the stair, and he stayed up in the air.
test('where a stair begins a high step below its bridge the feet go down with the body, also where the edge is not straight', (t) => {
  for (const [deep, slant, ledge, name] of [[0.3, 0, 0, ''], [0.45, 0, 0, ''], [0.6, 0, 0, ''], [0.6, 0.7, 0, ', a slanted edge'], [0.6, -1, 0, ', a slanted edge'], [0.02, 0, 0.8, ', a ledge beside it'], [0.02, 0, 1.6, ', a ledge beside it']]) for (const [how, y] of [['walking', 0.5], ['running', 1]]) {
    const solids = below(deep, slant, ledge), what = `${how}, ${cm(deep)}${name}`, all = [0, 1, 2, 3, 4, 5].map((i) => play({ solids }, east(y), { from: FROM - (y < 1 ? 2.2 : 4) - i * 0.13, seconds: y < 1 ? 7 : 4 }).slice(20));
    const wrong = all.map((run) => run.filter(({ x, y: h, hips }) => Math.abs(h + hips - solids.floor(x, 0, h, 0.1) - 0.7) > 0.4).length * FRAME), far = Math.min(...all.map((run) => run.at(-1).x));
    // On a slope he puts his shoes down as level as on a step, so one end of them is a little over it. And with one foot 80 cm lower the other leg is folded as far as it goes.
    const off = Math.max(...all.flat().flatMap(({ stands, shoes }) => [0, 1].filter((i) => stands[i]).map((i) => Math.min(...shoes[i].map(([x, h, z]) => Math.abs(h - solids.floor(x, z, h + 0.3, 0)))))));
    t.diagnostic(`${what}: the hips are where they cannot be for ${Math.max(...wrong).toFixed(2)} s at most, a shoe that stands is ${cm(off)} off the ground`);
    assert.ok(far > FROM + 5, `${what}: he only gets to ${far.toFixed(1)}`);
    assert.ok(Math.max(...wrong) < 0.35 && off < 0.3, `${what}: ${Math.max(...wrong).toFixed(2)} s, ${cm(off)}`);
  }
});

test('before the side of a ramp, whose low part is solid, he stays down on the ground', () => {
  const SIDE = 3, BODY = 0.32;
  for (const high of [0.7, 1.2, 1.9]) for (const y of [0.5, 1]) {
    const solids = new Solids({ terrain: { at: () => 0 }, tiles: new Map([[0, { ox: 0, oz: 0, lifts: Float32Array.of(SIDE + 2, -20, high, SIDE + 2, 20, high, 2, 0, 0) }]]), near: [] });
    Object.assign(solids, { push: (x, z) => ({ x: Math.min(x, SIDE - BODY), z, hit: x > SIDE - BODY }), dry: () => 1, sinks: () => false, aloft: () => false, open: () => false });
    assert.equal(solids.floor(SIDE + 0.1, 0, 0, 0.3), Math.fround(high), 'the ramp is there');
    const all = play({ solids }, east(y), { from: -2, seconds: 5 }).slice(20), top = Math.max(...all.flatMap(({ shoes }) => shoes.flat().map(([, h]) => h))), hips = all.map((q) => q.y + q.hips);
    assert.ok(top < 0.6 && Math.max(...hips) < 0.95 && Math.min(...hips) > 0.5, `${cm(high)}, ${y}: a shoe gets up to ${cm(top)}, the hips ${cm(Math.min(...hips))} to ${cm(Math.max(...hips))}`);
  }
});

// With real walls: a rail stands on the right of his way, that is level at first and then goes down as smoothly as a stair of the map, and he presses against it as he goes on.
test('what lies behind a rail is not for his feet: no deeper floor, no higher one, and no hole', (t) => {
  const RAIL = 1, foot = -LONG * 0.62, end = FROM + LONG, his = (x) => -0.62 * Math.min(LONG, Math.max(0, x - FROM));
  for (const [name, more] of [['a floor 60 cm lower', -0.6], ['a floor 50 cm higher', 0.5], ['a hole', null]]) for (const [how, y] of [['walking', 0.5], ['running', 1]]) for (const aside of [0.15, 0.4]) {
    const floors = [], lay = (z0, z1, up) => { for (const [x0, y0, x1, y1] of [[-60, 0, FROM, 0], [FROM, 0, end, foot], [end, foot, 70, foot]]) floors.push(x0, z0, y0 + up, x1, z0, y1 + up, x1, z1, y1 + up, x0, z0, y0 + up, x1, z1, y1 + up, x0, z1, y0 + up); };
    lay(-30, RAIL, 0);
    if (more !== null) lay(RAIL, 30, more);
    const solids = new Solids({ terrain: { at: () => -50 }, tiles: new Map(), near: [] });
    solids.add(10, 0, 90, [-60, RAIL, 70, RAIL, -30, 10], floors);
    Object.assign(solids, { dry: () => 1, sinks: () => false, aloft: () => false, open: () => false });
    // He comes along the rail, or he is on the stair already and goes to it from there.
    const what = `${name}, ${how}, turned by ${aside}`, starts = [0, 1, 2, 3].flatMap((i) => [[FROM - (y < 1 ? 3 : 6) - i * 0.17, 0, y < 1 ? 6 : 4], [FROM + 0.5 + i * 0.17, 0.3 - aside, y < 1 ? 5 : 2.5]]);
    const all = starts.flatMap(([from, z, seconds]) => play({ solids }, () => ({ y, yaw: -Math.PI / 2 - aside }), { from, z, seconds }).slice(20));
    const hips = all.map((q) => q.hips), off = Math.max(...all.flatMap(({ stands, shoes }) => [0, 1].filter((i) => stands[i]).map((i) => Math.min(...shoes[i].map(([x, h]) => Math.abs(h - his(x)))))));
    t.diagnostic(`${what}: the hips ${cm(Math.min(...hips))} to ${cm(Math.max(...hips))} high, a shoe that stands is ${cm(off)} off the ground`);
    assert.ok(all.at(-1).z > RAIL - 0.33 && all.at(-1).z < RAIL - 0.3, `${what}: he does not press against the rail, ${all.at(-1).z}`);
    assert.ok(Math.min(...hips) > 0.4 && Math.max(...hips) < 1 && off < 0.2, `${what}: the hips ${cm(Math.min(...hips))} to ${cm(Math.max(...hips))}, a shoe ${cm(off)}`);
  }
});

test('whoever turns on a stair, in any direction, does not squat, slide or step into it', (t) => {
  const wide = stair(0.63, 0.17, 25);
  for (const [how, y] of [['walking', 0.5], ['running', 1]]) {
    // At first in one of 12 directions, and every 1.3 s round, or by a right angle
    const all = Array.from({ length: 24 }, (_, i) => play(wide, (s) => ({ y, yaw: -(i * 0.5236 + Math.floor(s / 1.3) * (i < 12 ? Math.PI : Math.PI / 2)) - Math.PI / 2 }), { from: 12 + (i % 5) * 0.061, turn: i * 0.5236, seconds: 5.4 }).slice(30));
    const part = (list, p) => list.sort((a, b) => a - b)[Math.floor((list.length - 1) * p)], hips = all.flat().map((q) => q.hips), lowest = Math.min(...hips), low = part(hips, 0.01), slides = all.flatMap(slid), usual = mean(slides), nearly = part(slides, 0.97), jump = part(all.flatMap(jumps), 0.999);
    const deep = all.flat().flatMap(({ shoes }) => shoes.map((f) => -Math.min(0, ...f.map(over(wide.seen))))), often = deep.filter((v) => v > 0.03).length / deep.length;
    t.diagnostic(`${how}: the hips never under ${cm(lowest)}, 99 of 100 over ${cm(low)}, they jump by ${cm(jump)}; a shoe slides ${(usual * 1000).toFixed(2)} mm a picture, 97 of 100 under ${cm(nearly)}; more than 3 cm in a step in ${(often * 100).toFixed(1)} % of the pictures`);
    assert.ok(lowest > 0.38 && low > 0.55 && jump < 0.06 && usual < 0.0006 && nearly < 0.0055 && often < 0.018, how);
  }
});

// The prints: which foot landed at which picture, and where.
const prints = (all) => all.flatMap(({ stands, shoes }, k) => (k ? [0, 1].filter((i) => stands[i] && !all[k - 1].stands[i]).map((i) => ({ i, k, x: shoes[i][1][0], y: shoes[i][1][1] })) : []));

test('his steps are as long and as quick as those of people: walking, running, as fast as he can', (t) => {
  for (const [what, ground, input, more, long, often] of [[...WAYS[0], 0.72, 2.4], [...WAYS[1], 1.25, 2.95], [...WAYS[2], 1.73, 4.4]]) {
    const all = prints(play(ground, input, more)).slice(4), l = mean(all.slice(1).map(({ x }, n) => x - all[n].x)), f = (all.length - 1) / ((all.at(-1).k - all[0].k) * FRAME);
    t.diagnostic(`${what}: steps of ${cm(l)}, ${f.toFixed(2)} a second`);
    assert.ok(all.slice(1).every(({ i }, n) => i !== all[n].i), 'left and right in turn');
    assert.ok(Math.abs(l - long) < 0.06 && Math.abs(f - often) < 0.15, `${what}: ${l.toFixed(2)} m, ${f.toFixed(2)} a second`);
  }
});

test('on a stair every foot gets over the same number of steps', (t) => {
  for (const [name, slope, high] of STAIRS.slice(0, 2)) for (const up of [true, false]) for (const [how, y] of [['walking', 0.5], ['running', 1]]) {
    const rise = Math.round((LONG * slope) / high), all = prints(play(stair(slope, high), (up ? east : west)(y), { from: up ? 2 : FROM + LONG + 4, turn: up ? 0 : Math.PI, seconds: y < 1 ? 11 : 6 })).filter(({ x }) => x > FROM + 2.5 && x < FROM + LONG - 1.5);
    const many = all.slice(1).map((p, n) => Math.abs(Math.round(((p.y - all[n].y) * rise) / (LONG * slope)))), usual = many.toSorted((a, b) => a - b)[many.length >> 1];
    t.diagnostic(`${name} ${up ? 'up' : 'down'}, ${how}: ${many.join(' ')}`);
    assert.ok(many.length > 4 && many.filter((n) => n !== usual).length <= 1, `${name} ${up ? 'up' : 'down'}, ${how}: ${many.join(' ')}`);
  }
});

test('one hears a step when a shoe touches the ground', () => {
  for (const [what, ground, input, more] of WAYS.slice(0, 3)) {
    const all = play(ground, input, more), heard = all.flatMap(({ step }, k) => (k && touches(step) !== touches(all[k - 1].step) ? [k] : [])).slice(3), seen = prints(all).map(({ k }) => k).slice(3);
    assert.ok(heard.length > 10 && Math.abs(heard.length - seen.length) < 2);
    for (const k of heard.slice(1, -1)) assert.ok(seen.some((n) => Math.abs(n - k) < 2), `${what}: a sound at picture ${k}, but no shoe`);
  }
});

test('a dark spot lies under each shoe, dark when it stands; the wide one is not cut by the steps of a stair', () => {
  for (const [what, ground, input, more] of [WAYS[0], WAYS[8], WAYS[9]]) for (const { shoes, stands, dark, x } of play(ground, input, more).slice(60)) for (let i = 0; i < 2; i++) {
    const [px, py, pz, much] = dark[i + 1], [heel, , tip] = shoes[i], stairs = /stair/.test(what) && x > FROM + 1.5 && x < FROM + LONG - 1.5;
    assert.ok(Math.hypot(px - (heel[0] + tip[0]) / 2, pz - (heel[2] + tip[2]) / 2) < 0.12, `${what}: the spot is under the shoe`);
    if (stands[i]) assert.ok(much > 0.9 && Math.abs(py - Math.min(heel[1], tip[1])) < 0.03, `${what}: ${much.toFixed(2)}, ${cm(py - Math.min(heel[1], tip[1]))} from the sole`);
    if (stairs) assert.ok(dark[0][3] < 0.05, `${what}: no wide spot`);
    else if (!/stair/.test(what)) assert.ok(dark[0][3] > 0.95);
  }
});

test('in a train, where he feels no ground, he walks as he does on level ground', () => {
  for (const y of [0.5, 1]) {
    const [a, b] = [true, false].map((feet) => play(level, east(y), { from: -60, seconds: 5, feet })), joint = (m, bone, x, h, z) => [0, 4, 8].map((r) => m[B[bone] * 12 + r] * x + m[B[bone] * 12 + r + 1] * h + m[B[bone] * 12 + r + 2] * z + m[B[bone] * 12 + r + 3]);
    for (const [bone, x, h, z, near] of [['hips', 0, 0.93, 0, 0.03], ['shinL', 0, 0.49, -0.09, 0.08], ['shinR', 0, 0.49, 0.09, 0.08], ['footL', 0, 0.085, -0.09, 0.04], ['footR', 0, 0.085, 0.09, 0.04]]) {
      const most = Math.max(...a.slice(120).map(({ body }, k) => { const [p, q] = [body, b[k + 120].body].map((m) => joint(m, bone, x, h, z)); return Math.hypot(...p.map((v, n) => v - q[n])); }));
      assert.ok(most < near, `${y < 1 ? 'walking' : 'running'}, ${bone}: ${cm(most)}`);
    }
  }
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
