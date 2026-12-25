// The pieces that the lines share (src/stations/lines/parts.js): gates, ticket machines, counters, maps of the line, benches.
// Each kind is drawn alone, with a stand-in for the tools of a file, and then in a real station. Run: node --test tests/linesparts.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { Build } from '../src/world/build.js';
import { RAIL, THICK } from '../src/transit/turns.js';
import { bench, bin, counter, COUNTER, ends, gates, lineMap, machine, machines, MAP, roof, SIZE, stands } from '../src/stations/lines/parts.js';
import { FLOOR, STAIR } from '../shared/station.js';
import newLook from '../src/stations/lines/kelanajaya-new.js';
import oldLook from '../src/stations/lines/kelanajaya.js';
import { built } from './built.js';

const RED = 0xc81e28, GREEN = 0x1fa347, BLUE = 0x1f3fa8, GOLD = 0xe0a020, PINK = 0xd0338a;
const GATE = { wide: RAIL * 2, lanes: [-0.75, 0.75], from: 1.55, to: 3.05 };

// The tools of a file, as far as the pieces use them: two builds, what was made a stop for, the boards that were asked for.
function tools(plain = false) {
  const t = { b: new Build(), g: new Build(), plain, color: PINK, boxes: [], signs: [], hall: true };
  t.stand = (x0, x1, z0, z1, high = 1.1) => t.boxes.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), high]);
  t.sign = (...what) => t.signs.push(what);
  return t;
}
const points = (t) => [t.b, t.g].flatMap((q) => Array.from({ length: q.pos.length / 3 }, (_, i) => q.pos.slice(i * 3, i * 3 + 3)));
const triangles = (t) => (t.b.idx.length + t.g.idx.length) / 3;
const painted = (t, hex) => {
  const want = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255], c = t.b.paint;
  for (let i = 0; i < c.length; i += 4) if (want.every((v, k) => c[i + k] === v)) return true;
  return false;
};
// Draws with fresh tools: draw gets them and may return a generator, which is run to its end.
const run = (draw, plain = false) => {
  const t = tools(plain), done = draw(t);
  if (done?.next) for (const _ of done);
  return t;
};
// People may bump into what is between 0.3 and 1.6 m: it has to be inside something that stops them, or in the wall at z up to 0.12.
const loose = (t, near) => points(t).filter(([x, y, z]) => y > 0.3 && y < 1.6 && z > 0.12 + 1e-6 && !t.boxes.some(([x0, x1, z0, z1]) => x > x0 - 0.1 && x < x1 + 0.1 && z > z0 - 0.1 && z < z1 + 0.1) && !near?.(x, z));
const key = (t) => points(t).map((p) => p.map((v) => v.toFixed(3)).join()).sort().join(';');

// ---------- gates ----------

const KINDS = ['flap', 'glass', 'tripod'];
// What the game itself makes solid there: the three machines and the two rails.
const solid = (x, z) => [-1.5, 0, 1.5].some((m) => Math.abs(x - m) < THICK + 0.32 && z > GATE.from - 0.32 && z < GATE.to + 0.32) || Math.abs(Math.abs(x) - RAIL) < 0.32;

test('every kind of gate is drawn in the lanes of the game, and each has its own shape', () => {
  const seen = new Map();
  for (const kind of KINDS) {
    const a = tools(), plain = tools(true);
    for (const _ of gates(kind, { body: RED, top: BLUE, wing: GOLD })(a, GATE));
    for (const _ of gates(kind, { body: RED, top: BLUE, wing: GOLD })(plain, GATE));
    assert.ok(triangles(a) > 40 && triangles(a) < 900, `${kind}: ${triangles(a)} triangles`);
    assert.ok(triangles(plain) < triangles(a), `${kind}: weak devices get no simpler gate`);
    for (const hex of [RED, BLUE, GOLD]) assert.ok(painted(a, hex), `${kind}: no ${hex.toString(16)}`);
    const walk = loose(a, solid);
    assert.equal(walk.length, 0, `${kind}: people walk through ${walk[0]}`);
    // Nothing leaves the row: across, from the door wall to a little behind the machines.
    for (const [x, y, z] of points(a)) assert.ok(Math.abs(x) <= GATE.wide / 2 + 0.3 && z >= 0.1 && z <= GATE.to + 1.4 && y < 1.5, `${kind}: ${[x, y, z]} is out of the row`);
    seen.set(kind, key(a));
    console.log(`gates ${kind}: ${triangles(a)} triangles, ${triangles(plain)} on weak devices`);
  }
  assert.equal(new Set(seen.values()).size, KINDS.length, 'two kinds of gate look the same');
  assert.throws(() => gates('nothing')(tools(), GATE).next(), /no kind of gate/);
});

test('the sides of the row and the zebra crossing can be changed', () => {
  const kinds = ['glass', 'bars', 'none'].map((fence) => { const t = tools(); for (const _ of gates('flap', { fence })(t, GATE)); return triangles(t); });
  assert.ok(kinds[0] !== kinds[1] && kinds[2] < kinds[0] && kinds[2] < kinds[1], `fences: ${kinds}`);
  const plain = tools(), zebra = tools();
  for (const _ of gates('flap')(plain, GATE));
  for (const _ of gates('flap', { stripes: [0x111111, 0xeeeeee] })(zebra, GATE));
  assert.ok(triangles(zebra) > triangles(plain) && painted(zebra, 0x111111) && painted(zebra, 0xeeeeee));
});

// ---------- ticket machines ----------

test('every kind of ticket machine stays in its size, in its colours, and stops people', () => {
  const seen = new Set();
  for (const kind of Object.keys(SIZE)) {
    const t = tools(), [w, d, h] = machine(t, kind, 1, 0, { body: RED, trim: BLUE, header: GOLD }), plain = tools(true);
    machine(plain, kind, 1, 0, { body: RED, trim: BLUE, header: GOLD });
    t.stand(1 - w / 2, 1 + w / 2, 0, d + 0.1, h);
    assert.deepEqual([w, d, h], SIZE[kind], `${kind}: size`);
    for (const [x, y, z] of points(t)) assert.ok(Math.abs(x - 1) <= w / 2 + 1e-6 && z >= -1e-6 && z <= d + 0.08 && y <= h + 1e-6, `${kind}: ${[x, y, z]} is out of its size`);
    assert.ok(triangles(t) > 20 && triangles(t) < 200, `${kind}: ${triangles(t)} triangles`);
    assert.ok(triangles(plain) < triangles(t), `${kind}: weak devices get no simpler machine`);
    assert.ok(painted(t, RED), `${kind}: no body colour`);
    assert.equal(loose(t).length, 0);
    seen.add(key(t));
    console.log(`machine ${kind}: ${triangles(t)} triangles`);
  }
  assert.equal(seen.size, Object.keys(SIZE).length);
  assert.throws(() => machine(tools(), 'nothing', 0, 0), /no kind of machine|undefined/);
});

test('a row of machines has a stop around it and says where it ends', () => {
  for (const kind of Object.keys(SIZE)) {
    const t = tools(), x1 = machines(t, kind, -1, 3, {});
    assert.ok(Math.abs(x1 - (-1 + 3 * SIZE[kind][0] + 2 * 0.04)) < 1e-9, `${kind}: ${x1}`);
    assert.equal(t.boxes.length, 1);
    assert.equal(loose(t).length, 0);
  }
  assert.equal(machines(tools(), 'cabinet', 0, 0), 0);
});

// ---------- counters ----------

test('both kinds of counter fill their place, stop people, and carry a board', () => {
  const seen = new Set();
  for (const kind of ['booth', 'desk']) {
    const t = tools(), d = counter(t, kind, -1.8, 1.8, { fascia: RED, frame: BLUE, sign: 'office' }), plain = tools(true);
    counter(plain, kind, -1.8, 1.8, {});
    assert.ok(d > 1 && d < 2.6, `${kind}: ${d} deep`);
    assert.equal(t.signs.length, 1);
    assert.equal(t.signs[0][0], 'office');
    assert.equal(t.boxes.length, 1);
    assert.ok(Math.abs(t.boxes[0][3] - d) < 1e-6, 'the stop and the depth are not the same');
    assert.equal(loose(t).length, 0, `${kind}: ${loose(t)[0]}`);
    for (const [x, y, z] of points(t)) assert.ok(x >= -1.9 && x <= 1.9 && z >= -1e-6 && z <= d + 1e-6 && y <= 3.1, `${kind}: ${[x, y, z]}`);
    assert.ok(painted(t, RED) && painted(t, BLUE), `${kind}: colours`);
    assert.ok(triangles(plain) < triangles(t), `${kind}: weak devices get no simpler counter`);
    assert.ok(triangles(t) < 500, `${kind}: ${triangles(t)} triangles`);
    seen.add(key(t));
    console.log(`counter ${kind}: ${triangles(t)} triangles`);
  }
  assert.equal(seen.size, 2);
  assert.equal(run((t) => counter(t, 'booth', -1, 1)).signs.length, 0, 'a board without being asked for');
});

// ---------- maps of the line ----------

test('every kind of line map has a band in the colour of the line, stops people if it stands, and takes a board or draws the line', () => {
  const seen = new Set();
  for (const kind of Object.keys(MAP)) {
    const dots = tools(), board = tools(), [w, h] = lineMap(dots, kind, 0, kind === 'stand' ? 0.3 : 0.02, { band: RED });
    lineMap(board, kind, 0, kind === 'stand' ? 0.3 : 0.02, { board: 'map' });
    assert.deepEqual([w, h], MAP[kind]);
    assert.ok(painted(dots, RED) && painted(board, PINK), `${kind}: colour of the band`);
    assert.equal(board.signs.length, 1);
    assert.equal(dots.signs.length, 0);
    assert.equal(dots.boxes.length, kind === 'stand' ? 1 : 0);
    assert.equal(loose(dots).length, 0, `${kind}: ${loose(dots)[0]}`);
    assert.ok(triangles(dots) > triangles(board), `${kind}: the dots`);
    for (const [x, y, z] of points(dots)) assert.ok(Math.abs(x) <= w / 2 + 1e-6 && y <= h + 1.6 && z <= 0.45, `${kind}: ${[x, y, z]}`);
    seen.add(key(dots));
    console.log(`map ${kind}: ${triangles(dots)} triangles with the line drawn, ${triangles(board)} with a board`);
  }
  assert.equal(seen.size, 3);
  assert.throws(() => lineMap(tools(), 'nothing', 0, 0), /no kind of map/);
});

// ---------- the end walls and the platform ----------

const LOOK = { counter: { kind: 'booth', sign: 'office' }, machines: { kind: 'cabinet', sign: 'tickets' }, map: { kind: 'stand' }, steps: 'steps' };

test('the places at the end walls are filled from the left, in the order of the look, and nothing sticks out', () => {
  for (const [n, wide] of [[0, 12], [1, 4.6], [2, 2.4], [3, 1.2]]) {
    const t = run((q) => ends(LOOK)(q, { n, wide, deep: 3 })), none = run((q) => ends({})(q, { n, wide, deep: 3 }));
    for (const [x, y, z] of points(t)) assert.ok(Math.abs(x) <= wide / 2 + 0.2 && z < 3.1, `${n}: ${[x, y, z]} is out of its place`);
    assert.equal(loose(t).length, 0, `${n}: ${loose(t)[0]}`);
    const names = t.signs.map(([what]) => what);
    assert.equal(names.includes('office'), n === 0, `${n}: office ${names}`);
    // As many machines as fit, three at most; the board over them only where the row is wide enough to read it.
    const k = Math.min(3, Math.floor((wide - 0.3) / (SIZE.cabinet[0] + 0.04))), row = k ? k * SIZE.cabinet[0] + (k - 1) * 0.04 : 0;
    assert.equal(names.includes('tickets'), row > 0.9, `${n}: ${names}`);
    assert.equal(none.signs.filter(([what]) => typeof what !== 'number').length, 0);
    assert.equal(run((q) => ends({ ...LOOK, adverts: false })(q, { n, wide, deep: 3 })).signs.filter(([what]) => typeof what === 'number').length, 0);
  }
  const wide = run((q) => ends(LOOK)(q, { n: 0, wide: 12, deep: 3 })).signs.map(([what]) => what);
  assert.deepEqual(wide.slice(0, 2), ['office', 'tickets']);
  assert.ok(wide.some((what) => typeof what === 'number'), 'no adverts in a wide place');
  assert.ok(!run((q) => ends(LOOK)(q, { n: 0, wide: 12, deep: 2 })).signs.some(([what]) => what === 'office'), 'an office where there is no room');
  assert.ok(run((q) => ends(LOOK)(q, { n: 0, wide: 12, deep: 3 }, true)).boxes.length >= 3, 'office, machines and map stop people');
});

test('benches, a bin and the stands of a platform stop people, on both sides of an island', () => {
  for (const kind of ['plank', 'shell']) for (const facing of [1, -1]) {
    const t = tools(), w = bench(t, kind, 0, 0.2 * facing, 4, { seat: RED, frame: BLUE }, facing);
    assert.ok(Math.abs(w - 3.6) < 1e-9);
    assert.equal(loose(t).length, 0, `${kind} ${facing}`);
    assert.ok(painted(t, RED) && painted(t, BLUE));
    assert.ok(points(t).every(([, , z]) => (z - 0.2 * facing) * facing >= -1e-6), `${kind}: ${facing} looks the wrong way`);
    assert.ok(triangles(t) < 400, `${kind}: ${triangles(t)} triangles`);
    assert.ok(triangles(run((q) => bench(q, kind, 0, 0.2, 4), true)) < triangles(run((q) => bench(q, kind, 0, 0.2, 4))));
  }
  assert.notEqual(key(run((q) => bench(q, 'plank', 0, 0, 3))), key(run((q) => bench(q, 'shell', 0, 0, 3))));
  const b = run((q) => bin(q, 1, 1, {}));
  assert.equal(loose(b).length, 0);
  for (const island of [false, true]) for (const n of [0, 1, 2, 3]) {
    const t = run((q) => stands({ bench: { kind: 'shell' }, bin: true })(q, { n, wide: 5, deep: 2, island }));
    assert.equal(loose(t).length, 0, `${n} ${island}: ${loose(t)[0]}`);
    assert.ok(t.boxes.length > 0);
    assert.ok(n % 2 || t.boxes.length === (island ? 3 : 2), `${t.boxes.length} stops`);
  }
});

// ---------- in a real station ----------

const count = (s) => s.inner.objects.reduce((n, o) => n + o.geometry.index.count / 3, 0);

test('all pieces together build in a station above the ground, with the line drawn from its real stops', () => {
  const file = {
    lines: ['KJ'],
    boards: { office: { text: 'Customer Service', back: '#1d4f9e', w: 512, h: 96 }, tickets: { text: 'Tickets', back: '#1d4f9e', w: 512, h: 64 }, steps: { text: 'How', back: '#1d4f9e', w: 320, h: 144 }, map: { text: 'Kelana Jaya Line', back: '#f4f6f7', ink: '#15181d', w: 256, h: 512 } },
    inside: { gates: gates('glass', { stripes: [0x111111, 0xeeeeee] }), ends: ends({ counter: { kind: 'booth', sign: 'office' }, machines: { kind: 'kiosk', sign: 'tickets' }, map: { kind: 'stand' }, steps: 'steps' }) },
    platform: { stands: stands({ bench: { kind: 'shell' }, bin: true }) },
  };
  for (const code of ['KJ33', 'KJ4']) {
    const usual = count(built(code)), mine = count(built(code, undefined, file)), weak = count(built(code, undefined, file, { plain: true }));
    console.log(`${code}: ${mine} triangles with the pieces, ${weak} on weak devices, usually ${usual}`);
    assert.ok(mine > usual && mine < usual + 5000, `${code}: ${mine} against ${usual}`);
    assert.ok(weak < mine && weak < usual + 1500, `${code}: ${weak} on weak devices`);
  }
});

// ---------- roofs ----------

// A stand-in for what a file gets in shell.roof: the platforms with their edges, the stairs, and where the usual posts stand.
function over(platforms, stairs, posts, look, plain = false) {
  const t = { ...tools(plain), L: { platforms, stairs }, posts };
  for (const _ of roof('shed', look)(t));
  return t;
}
const SIDE = { a: () => 4.55, b: () => 9.8, edges: [1, -1] }, ISLAND = { a: () => -4.4, b: () => 4.4, edges: [0, 1] };
const STAIRS = [{ u0: 4, u1: 14.3, v: 0, platform: 0 }, { u0: -4, u1: -14.3, v: 0, platform: 0 }];

test('a roof stands over its platform, on posts where the usual ones stand, and over nothing else', () => {
  const posts = [-27, -18, -9, 0, 9, 18, 27];
  for (const [name, platform, v0, v1] of [['beside a track', SIDE, 3.3, 10.3], ['between two tracks', ISLAND, -5.5, 5.5]]) {
    const t = over([platform], [], posts, { round: name === 'beside a track' });
    assert.ok(triangles(t) > 100 && triangles(t) < 1500, `${name}: ${triangles(t)} triangles`);
    for (const [x, y, z] of points(t)) {
      assert.ok(x > -29.1 && x < 29.1, `${name}: ${x} is beyond the posts`);
      assert.ok(y > FLOOR - 1e-6 && y < FLOOR + 4.6, `${name}: ${y} is not between the platform and the roof`);
      assert.ok(z > v0 && z < v1, `${name}: ${z} is not over the platform`);
    }
    // Each post stands on the platform: something reaches down to its floor at the place of the post.
    for (const u of posts) assert.ok(points(t).some(([x, y]) => Math.abs(x - u) < 0.2 && y < FLOOR + 0.01), `${name}: no post at ${u}`);
    const weak = over([platform], [], posts, {}, true);
    assert.ok(triangles(weak) <= triangles(t), `${name}: weak devices get a heavier roof`);
    console.log(`roof ${name}: ${triangles(t)} triangles, ${triangles(weak)} on weak devices`);
  }
});

test('a roof between two tracks keeps its posts out of the way of the stairs', () => {
  const t = over([ISLAND], STAIRS, [-18, -9, 0, 9, 18]);
  for (const [x, y, z] of points(t)) if (y < FLOOR + 0.01 && Math.abs(Math.abs(x) - 9) < 5 && Math.abs(Math.abs(x) - 9) > 0.01) assert.ok(Math.abs(z) > STAIR / 2, `a post stands on the stairs at ${x}, ${z}`);
  // At the stairs there are two posts, one on each side; elsewhere one in the middle.
  const feet = (u) => new Set(points(t).filter(([x, y]) => Math.abs(x - u) < 0.2 && y < FLOOR + 0.01).map(([, , z]) => Math.round(z * 2) / 2));
  assert.ok(feet(9).size >= 2 && ![...feet(9)].some((z) => Math.abs(z) < STAIR / 2), 'no posts beside the stairs');
  assert.ok([...feet(0)].some((z) => Math.abs(z) < 0.2), 'no post in the middle');
});

test('where the ticket hall lies between two roofs, nothing hangs over it', () => {
  const t = over([SIDE], [], [-30, -21, -12, 12, 21, 30], {});
  for (const [x] of points(t)) assert.ok(Math.abs(x) > 12 - 2.2 - 1e-6, `something hangs over the hall at ${x}`);
});

test('a counter needs only the room it says: the file asks for it when the place is deep enough', () => {
  for (const kind of ['booth', 'desk']) {
    const t = tools();
    const d = counter(t, kind, 0, 3.6, {});
    assert.ok(d <= COUNTER[kind] + 0.4 && d >= COUNTER[kind], `${kind}: ${d} deep, ${COUNTER[kind]} said`);
    const [a, b2] = [tools(), tools()];
    for (const _ of ends({ counter: { kind } })(a, { n: 0, wide: 12, deep: COUNTER[kind] + 0.1 }));
    for (const _ of ends({ counter: { kind } })(b2, { n: 0, wide: 12, deep: COUNTER[kind] + 0.05 }));
    assert.ok(a.boxes.length > 0, `${kind}: not built in a place that is deep enough`);
    assert.equal(b2.boxes.length, 0, `${kind}: built in a place that is too shallow`);
  }
});

// The places of real halls are 2.4 m deep above the ground, not what a test would choose. A counter that asks for more than that never appears.
const COUNTERS = (s) => s.stands.filter(([x0, x1, z0, z1]) => Math.min(x1 - x0, z1 - z0) > 1.7 && Math.max(x1 - x0, z1 - z0) > 3.3);
test('at real stations, in the real places, the counter is built', () => {
  for (const [code, look] of [['KJ21', oldLook], ['KJ20', oldLook], ['KJ31', newLook], ['KJ33', newLook], ['KG05', null]]) {
    const usual = built(code, undefined, { inside: {} }), mine = look ? built(code, undefined, look) : null;
    assert.equal(COUNTERS(usual).length, 0, `${code}: the usual hall has a counter`);
    for (const kind of ['booth', 'desk']) {
      const s = built(code, undefined, { boards: { office: { text: 'Office' } }, inside: { ends: ends({ counter: { kind, sign: 'office' } }) } });
      assert.equal(COUNTERS(s).length, 1, `${code} ${kind}: ${COUNTERS(s).length} counters in a place of 2.4 m`);
    }
    if (mine) assert.equal(COUNTERS(mine).length, 1, `${code}: its own look has no counter`);
  }
});
