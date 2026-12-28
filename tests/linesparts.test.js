// The pieces that the lines share (src/stations/lines/parts.js): gates, ticket machines, counters, maps of the line, benches.
// Each kind is drawn alone, with a stand-in for the tools of a file, and then in a real station. Run: node --test tests/linesparts.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { Build } from '../src/world/build.js';
import * as turns from '../src/transit/turns.js';
import * as parts from '../src/stations/lines/parts.js';
import { FLOOR, STAIR } from '../shared/station.js';
import newLook from '../src/stations/lines/kelanajaya-new.js';
import oldLook from '../src/stations/lines/kelanajaya.js';
import archLook from '../src/stations/lines/kelanajaya-wawasan.js';
import { built, hung, painted as cornersOf } from './built.js';

const { beams, bench, bin, blocks, columns, COLUMNS, columnSpots, counter, COUNTER, diamonds, ends, fan, free, gates, guide, guidePaths, inlays, lamps, lineMap, machine, machines, MAP, mapFace, room, roof, SIZE, stands, tickets, together, wind } = parts;
const { gatesOf, RAIL, THICK, ticketsOf } = turns;
const RED = 0xc81e28, GREEN = 0x1fa347, BLUE = 0x1f3fa8, GOLD = 0xe0a020, PINK = 0xd0338a;
const GATE = { wide: RAIL * 2, lanes: [-0.75, 0.75], from: 1.55, to: 3.05 };

// The tools of a file, as far as the pieces use them: two builds, what was made a stop for, the boards that were asked for.
function tools(plain = false) {
  const t = { b: new Build(), g: new Build(), plain, color: PINK, boxes: [], signs: [], hung: [], hall: true };
  t.stand = (x0, x1, z0, z1, high = 1.1) => t.boxes.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), high]);
  t.sign = (...what) => t.signs.push(what);
  t.hang = (...what) => t.hung.push(what);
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

const KINDS = ['flap', 'glass', 'tripod', 'cabinet'];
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

test('a sign can hang over the gates, and nothing changes without one', () => {
  const none = run((t) => gates('flap')(t, GATE)), one = run((t) => gates('cabinet', { sign: 'led' })(t, GATE)), weak = run((t) => gates('flap', { sign: 'led' })(t, GATE), true);
  assert.equal(none.hung.length, 0);
  for (const t of [one, weak]) {
    assert.equal(t.hung.length, 1);
    const [what, x, y, z, wide, high] = t.hung[0];
    assert.ok(what === 'led' && x === 0 && y > 2.5 && y + high < 3.25 && z === GATE.to && wide <= GATE.wide, `the sign: ${t.hung[0]}`);
  }
  assert.deepEqual(run((t) => gates('glass', { sign: 'led', signY: 2.5, signSize: [1.2, 0.3] })(t, GATE)).hung[0].slice(2), [2.5, GATE.to, 1.2, 0.3]);
  // In a real station the board hangs, and people pass under it.
  const s = built('KJ33', undefined, { boards: { led: { text: 'Masuk', back: '#111111', w: 512, h: 64 } }, inside: { gates: gates('cabinet', { sign: 'led' }) } });
  assert.ok(s.inner.objects.length > 0);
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

// What a hall has for them at each door, before the gates.
const PLACE = { wide: 1.28, deep: 0.57 };

test('before the gates there are two machines in a row, or one and one for the card: closed at their backs, not too high to look over, with their board above', () => {
  for (const kind of ['cabinet', 'kiosk']) for (const reload of [false, true]) {
    const name = `${kind}${reload ? ' and one for the card' : ''}`, draw = (q) => tickets({ kind, reload, sign: 'tickets', body: RED, back: BLUE, band: GOLD })(q, PLACE), t = run(draw), weak = run(draw, true);
    for (const [x, y, z] of points(t)) assert.ok(Math.abs(x) <= PLACE.wide / 2 + 1e-6 && z >= -1e-6 && z <= PLACE.deep + 0.08 && y < 1.8 + 1e-6, `${name}: ${[x, y, z]} is out of its place`);
    for (const hex of [RED, BLUE, GOLD]) assert.ok(painted(t, hex), `${name}: no ${hex.toString(16)}`);
    assert.equal(painted(t, 0x2f9e4f), reload, `${name}: the green one for the card`);
    const screens = points(t).filter((_, i) => i < t.b.pos.length / 3 && [0x9f, 0xd8, 0xff].every((v, k) => t.b.paint[i * 4 + k] === v)).map(([x]) => Math.sign(x) * (Math.abs(x) > 0.05));
    assert.deepEqual([screens.filter((k) => k < 0).length, screens.filter((k) => k > 0).length], [4, 4], `${name}: one screen on each side`);
    // From the hall one sees a wall there, not into the machines: one face over the whole row and as high as they are.
    const back = points(t).filter(([, , z]) => z < 1e-6), [xs, ys] = [0, 1].map((k) => back.map((p) => p[k]));
    assert.ok(Math.max(...xs) - Math.min(...xs) > 1.2 && Math.min(...ys) < 0.01 && Math.max(...ys) > SIZE[kind][2], `${name}: open at its back`);
    assert.deepEqual([t.signs.length, t.hung.length], [0, 1], `${name}: the board has to hang freely`);
    const [what, x, y, z, wide, high] = t.hung[0];
    assert.ok(what === 'tickets' && Math.abs(x) + wide / 2 <= PLACE.wide / 2 && Math.abs(wide / high - 8) < 1e-6 && y > 2 && y + high < 2.35 && z > 0 && z < PLACE.deep, `${name}: the board ${t.hung[0]}`);
    assert.ok(triangles(t) < 330 && triangles(weak) < triangles(t), `${name}: ${triangles(t)} triangles, ${triangles(weak)} on weak devices`);
    console.log(`before the gates, ${name}: ${triangles(t)} triangles, ${triangles(weak)} on weak devices`);
  }
  // The board with the three steps hangs over the other one, not in front of it, and below the ceiling.
  const { hung: [[, , low, z1, , high], [what, x, y, z2, wide, tall]] } = run((q) => tickets({ kind: 'kiosk', sign: 'tickets', steps: 'steps' })(q, PLACE));
  assert.ok(what === 'steps' && Math.abs(x) + wide / 2 <= PLACE.wide / 2 && Math.abs(wide / tall - 320 / 144) < 0.01 && y >= low + high + 0.06 && y + tall < 3 && z1 === z2, `the steps: ${[what, x, y, z2, wide, tall]}`);
  assert.ok(painted(run((q) => tickets({ kind: 'kiosk' })(q, PLACE)), PINK), 'the band has the colour of the line');
  assert.equal(run((q) => tickets({ kind: 'kiosk' })(q, PLACE)).hung.length, 0, 'a board without being asked for');
  assert.throws(() => run((q) => tickets({ kind: 'nothing' })(q, PLACE)), /no kind of machine/);
});

// ---------- counters ----------

test('every kind of counter fills its place, stops people, and carries a board', () => {
  const seen = new Set();
  for (const kind of ['booth', 'desk', 'window']) {
    const t = tools(), d = counter(t, kind, -1.8, 1.8, { fascia: RED, frame: BLUE, sign: 'office' }), plain = tools(true);
    counter(plain, kind, -1.8, 1.8, {});
    assert.ok(d > 0.5 && d < 2.6 && (kind !== 'window' || d <= 1), `${kind}: ${d} deep`);
    assert.equal(d, room(kind));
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
  assert.equal(seen.size, 3);
  assert.equal(run((t) => counter(t, 'booth', -1, 1)).signs.length, 0, 'a board without being asked for');
  assert.throws(() => counter(tools(), 'nothing', 0, 3), /no kind of counter/);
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

test('a map draws its line thick and its dots large, in rows that share the stops, and marks the station of the hall', () => {
  // The first maps had a line of 2.4 cm and dots of 2.8 cm: a hair with specks.
  for (const kind of Object.keys(MAP)) {
    const [fw, fh] = mapFace(kind);
    for (const n of [2, 5, 12, 25, 37, 60]) {
      const { counts, dot, thick, at } = wind(n, fw, fh);
      assert.equal(at.length, n);
      assert.equal(counts.reduce((a, c) => a + c, 0), n);
      assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, `${kind} ${n}: ${counts}`);
      assert.ok(dot > thick, 'the dots are wider than the line');
      for (const [x, y] of at) assert.ok(Math.abs(x) + dot / 2 <= fw / 2 + 1e-9 && Math.abs(y) + dot / 2 <= fh / 2 + 1e-9, `${kind} ${n}: a dot is out of the face`);
      const near = Math.min(Infinity, ...at.slice(1).map(([x, y], i) => Math.hypot(x - at[i][0], y - at[i][1])).filter((d) => d > 1e-9));
      assert.ok(near >= dot * 1.3 - 1e-9, `${kind} ${n}: dots too close, ${near} for ${dot}`);
      if (n <= 37) assert.ok(thick >= 0.055 && dot >= 0.085, `${kind} ${n}: line ${thick}, dots ${dot}`);
    }
  }
  assert.ok(wind(37, ...mapFace('stand')).thick >= 0.065, 'the line of a standing map is three times as thick as the first one');
  // A line of 37 stops with an interchange, and the hall at the twelfth.
  const vertices = (t, hex) => {
    const want = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255], c = t.b.paint;
    let n = 0;
    for (let i = 0; i < c.length; i += 4) if (want.every((v, k) => c[i + k] === v)) n++;
    return n;
  };
  const stops = Array.from({ length: 37 }, (_, i) => ({ station: { codes: { KJ: `KJ${i}` }, stops: [{ l: 0 }] } }));
  const make = (swap) => {
    const list = stops.map((q, i) => (swap && i === 30 ? { station: { ...q.station, codes: { KJ: 'KJ31', AG: 'AG12' } } } : q));
    return { st: stops[12].station, lines: [{ id: 'KJ', stops: [list] }] };
  };
  for (const kind of Object.keys(MAP)) {
    const draw = (s, plain = false) => {
      const t = tools(plain);
      t.s = s;
      lineMap(t, kind, 0, kind === 'stand' ? 0.3 : 0.02, { band: RED });
      return t;
    };
    const [flat, cross, weak] = [draw(make(false)), draw(make(true)), draw(make(false), true)], ink = 0x23272b;
    assert.equal(vertices(flat, 0xffc928), 12, `${kind}: one halo round the station of the hall`);
    assert.equal(vertices(weak, 0xffc928), 4);
    assert.equal(vertices(flat, 0xffffff), 37 * 8, `${kind}: a white dot for each stop`);
    assert.equal(vertices(cross, ink) - vertices(flat, ink), 8, `${kind}: the interchange is marked`);
    assert.ok(vertices(weak, 0xffffff) > 0 && vertices(weak, 0xffffff) < vertices(flat, 0xffffff) / 2, `${kind}: weak devices draw every second dot`);
    assert.ok(triangles(weak) < triangles(flat));
    assert.equal(loose(flat).length, 0, `${kind}: ${loose(flat)[0]}`);
    console.log(`map ${kind}, 37 stops: ${triangles(flat)} triangles, ${triangles(weak)} on weak devices`);
  }
  // A board of the file fills the whole face, and the face tells how large that is.
  for (const kind of Object.keys(MAP)) {
    const t = run((q) => lineMap(q, kind, 0, 0.1, { board: 'map', w: MAP[kind][0] + 0.4, h: MAP[kind][1] + 0.2 })), [fw, fh] = mapFace(kind, { w: MAP[kind][0] + 0.4, h: MAP[kind][1] + 0.2 });
    assert.equal(t.signs.length, 1);
    assert.ok(Math.abs(t.signs[0][4] - fw) < 1e-9 && Math.abs(t.signs[0][5] - fh) < 1e-9, `${kind}: the board is not the shape of the face`);
    assert.ok(fw > mapFace(kind)[0] && fh > mapFace(kind)[1], 'a larger map has a larger face');
  }
  assert.throws(() => mapFace('nothing'), /no kind of map/);
});

// ---------- the end walls and the platform ----------

const LOOK = { counter: { kind: 'booth', sign: 'office' }, map: { kind: 'stand' } };

test('the places at the end walls are filled from the left, in the order of the look, and nothing sticks out', () => {
  for (const [n, wide] of [[0, 12], [1, 4.6], [2, 2.4], [3, 1.2]]) {
    const t = run((q) => ends(LOOK)(q, { n, wide, deep: 3 })), none = run((q) => ends({})(q, { n, wide, deep: 3 }));
    for (const [x, y, z] of points(t)) assert.ok(Math.abs(x) <= wide / 2 + 0.2 && z < 3.1, `${n}: ${[x, y, z]} is out of its place`);
    assert.equal(loose(t).length, 0, `${n}: ${loose(t)[0]}`);
    const names = t.signs.map(([what]) => what);
    assert.equal(names.includes('office'), n === 0, `${n}: office ${names}`);
    assert.equal(none.signs.filter(([what]) => typeof what !== 'number').length, 0);
    assert.equal(run((q) => ends({ ...LOOK, adverts: false })(q, { n, wide, deep: 3 })).signs.filter(([what]) => typeof what === 'number').length, 0);
  }
  const wide = run((q) => ends(LOOK)(q, { n: 0, wide: 12, deep: 3 })).signs.map(([what]) => what);
  assert.equal(wide[0], 'office');
  assert.ok(wide.some((what) => typeof what === 'number'), 'no adverts in a wide place');
  assert.ok(!run((q) => ends(LOOK)(q, { n: 0, wide: 12, deep: 0.9 })).signs.some(([what]) => what === 'office'), 'an office where there is no room');
  assert.equal(run((q) => ends(LOOK)(q, { n: 0, wide: 12, deep: 3 }, true)).boxes.length, 2, 'office and map stop people');
  // The end walls are behind the gates: whoever stands there has a ticket already.
  for (const late of [{ machines: { kind: 'cabinet' } }, { steps: 'steps' }]) assert.throws(() => run((q) => ends({ ...LOOK, ...late })(q, { n: 1, wide: 6, deep: 3 })), /before the gates/);
});

test('adverts are few and large: four in a place at the most, with room between them, and no two places begin with the same one', () => {
  const posters = (n, wide, plain = false, look = {}) => run((q) => ends(look)(q, { n, wide, deep: 2.4 }), plain).signs.filter(([what]) => typeof what === 'number');
  const first = [];
  for (const [n, wide] of [[0, 18], [1, 14], [2, 2.4], [3, 1.2], [0, 30]]) {
    const list = posters(n, wide);
    assert.ok(list.length <= 4, `${n}: ${list.length} adverts`);
    assert.equal(new Set(list.map(([what]) => what % 8)).size, list.length, `${n}: an advert twice`);
    for (let i = 1; i < list.length; i++) assert.ok(list[i][1] - list[i - 1][1] - list[i][4] >= 1.2 - 1e-9, `${n}: the adverts are too close`);
    for (const [, x, y, , w, h] of list) {
      assert.ok(Math.abs(x) + w / 2 <= wide / 2 + 1e-9, `${n}: an advert outside its place`);
      assert.ok(w >= 1 && h >= 2 && y + h < 2.9, `${n}: an advert of ${w} by ${h} at ${y}`);
    }
    assert.ok(posters(n, wide, true).length <= 2, 'weak devices get at most two');
    if (n < 2 && wide < 20) first.push(list[0][0] % 8);
  }
  assert.equal(posters(0, 30).length, 4, 'a wide place gets four');
  assert.equal(posters(2, 2.4).length, 1, 'one large advert in a place of 2.4 m');
  assert.equal(posters(3, 1.2).length, 0, 'a place of 1.2 m is too narrow for a large advert');
  assert.equal(new Set(first).size, first.length, `two walls begin with the same advert: ${first}`);
  assert.equal(posters(0, 18, false, { adverts: false }).length, 0);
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
    if (!island && n === 3) { // the name of the station on the wall: one board, nothing to bump into, and not wider than the room between two posts
      assert.equal(t.boxes.length, 0);
      assert.equal(t.signs.length, 1);
      const [what, x, y, z, wide, high] = t.signs[0];
      assert.equal(what, 'name');
      assert.ok(x === 0 && y >= 1.1 && z > 0.1 && z < 0.2 && wide <= 5 - 0.3 && high >= 0.4, `the name board is at ${[x, y, z, wide, high]}`);
      continue;
    }
    assert.ok(t.boxes.length > 0);
    assert.ok(n % 2 || t.boxes.length === (island ? 3 : 2), `${t.boxes.length} stops`);
  }
  // On a platform with a wall, every fourth place has the name of the station; on an island there is none.
  const names = (island) => [0, 1, 2, 3, 4, 5, 6, 7].filter((n) => run((q) => stands({ bench: { kind: 'shell' } })(q, { n, wide: 4, deep: 2, island })).signs.some(([what]) => what === 'name'));
  assert.deepEqual(names(false), [3, 7]);
  assert.deepEqual(names(true), []);
});

test('between two tracks the advert board of the stands has an advert on both sides, beside a wall on one', () => {
  const boards = (island) => run((q) => stands({ bench: { kind: 'shell' } })(q, { n: 1, wide: 4, deep: 1.2, island })).signs;
  assert.equal(boards(false).length, 1);
  const [front, back] = boards(true);
  assert.equal(boards(true).length, 2);
  // [what, x, y, z, wide, high]: the one at the back is turned round (a width below zero) and on the other side of the frame.
  assert.ok(front[3] > 0.04 && back[3] < -0.04 && front[4] > 0 && back[4] === -front[4] && front[2] === back[2] && front[5] === back[5], `${front} and ${back}`);
  assert.notEqual(front[0] % 8, back[0] % 8, 'the same advert on both sides');
});

// ---------- in a real station ----------

const count = (s) => s.inner.objects.reduce((n, o) => n + o.geometry.index.count / 3, 0);

test('all pieces together build in a station above the ground, with the line drawn from its real stops', () => {
  const file = {
    lines: ['KJ'],
    boards: { office: { text: 'Customer Service', back: '#1d4f9e', w: 512, h: 96 }, tickets: { text: 'Tickets', back: '#1d4f9e', w: 512, h: 64 }, steps: { text: 'How', back: '#1d4f9e', w: 320, h: 144 }, map: { text: 'Kelana Jaya Line', back: '#f4f6f7', ink: '#15181d', w: 256, h: 512 } },
    inside: { gates: gates('glass', { stripes: [0x111111, 0xeeeeee] }), tickets: tickets({ kind: 'kiosk', sign: 'tickets', steps: 'steps' }), ends: ends({ counter: { kind: 'booth', sign: 'office' }, map: { kind: 'stand' } }) },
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
function over(platforms, stairs, posts, look, plain = false, kind = 'shed') {
  const t = { ...tools(plain), L: { platforms, stairs }, posts, post() {} };
  for (const _ of roof(kind, look)(t));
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

test('a truss roof arches over its platform on posts, with a strip of glass; weak devices get a simpler one', () => {
  const posts = [-27, -18, -9, 0, 9, 18, 27], look = { truss: 0x0b0c0d, sheet: 0x0b0c0e };
  for (const [name, platform, v0, v1] of [['beside a track', SIDE, 3.3, 10.9], ['between two tracks', ISLAND, -4.8, 4.8], ['beside the other track', { ...SIDE, a: () => -9.8, b: () => -4.55, edges: [-1, 1] }, -10.9, -3.3]]) {
    const t = over([platform], [], posts, look, false, 'truss'), weak = over([platform], [], posts, look, true, 'truss');
    for (const [x, y, z] of points(t)) assert.ok(x > -29.1 && x < 29.1 && y > FLOOR - 1e-6 && y < FLOOR + 4.75 && z > v0 && z < v1, `${name}: ${[x, y, z]} is out of the roof`);
    for (const u of posts) assert.ok(points(t).some(([x, y]) => Math.abs(x - u) < 0.2 && y < FLOOR + 0.01), `${name}: no post at ${u}`);
    // The trusses are above the heads, under the sheet, and highest in between the eaves.
    const truss = points(t).filter((_, i) => i < t.b.pos.length / 3 && t.b.paint[i * 4] === 0x0b && t.b.paint[i * 4 + 1] === 0x0c && t.b.paint[i * 4 + 2] === 0x0d);
    assert.ok(truss.length > 0 && truss.every(([, y]) => y > FLOOR + 2.5 && y < FLOOR + 4.6), `${name}: the truss`);
    assert.ok(t.g.idx.length > 0 && weak.g.idx.length === 0, `${name}: glass`);
    assert.equal(over([platform], [], posts, { glass: 0 }, false, 'truss').g.idx.length, 0, `${name}: glass without being asked for`);
    assert.ok(triangles(weak) < triangles(t) / 2 && triangles(t) < 3500, `${name}: ${triangles(t)} triangles, ${triangles(weak)} on weak devices`);
    console.log(`truss roof ${name}: ${triangles(t)} triangles, ${triangles(weak)} on weak devices`);
  }
  // At the stairs there are two posts, one on each side.
  const t = over([ISLAND], STAIRS, [-18, -9, 0, 9, 18], {}, false, 'truss');
  for (const [x, y, z] of points(t)) if (y < FLOOR + 0.01 && Math.abs(Math.abs(x) - 9) < 5 && Math.abs(Math.abs(x) - 9) > 0.01) assert.ok(Math.abs(z) > STAIR / 2, `a post stands on the stairs at ${x}, ${z}`);
  assert.throws(() => roof('nothing')(t).next(), /no kind of roof/);
});

test('at real stations a truss roof fits in the budget', () => {
  for (const code of ['KJ33', 'AG12', 'AG7']) {
    const file = { shell: { roof: roof('truss') } };
    const all = (s) => s.outer.objects.reduce((n, o) => n + o.geometry.index.count / 3, 0);
    const usual = all(built(code, undefined, { inside: {} })), mine = all(built(code, undefined, file));
    const usualWeak = all(built(code, undefined, { inside: {} }, { plain: true })), weak = all(built(code, undefined, file, { plain: true }));
    console.log(`${code}: ${mine - usual} more triangles with a truss roof, ${weak - usualWeak} on weak devices`);
    assert.ok(mine !== usual && mine - usual < 5000 && weak - usualWeak < 1500, `${code}: ${mine - usual}, ${weak - usualWeak}`);
  }
});

test('a counter needs only the room it says; where the place is not deep enough a flatter kind is built, or none', () => {
  const stops = (kind, deep, wide = 12) => {
    const t = tools();
    for (const _ of ends({ counter: { kind } })(t, { n: 0, wide, deep })) { /* run it */ }
    return t.boxes.filter(([x0, x1, , z1]) => x1 - x0 > 2 && z1 > 0.5);
  };
  for (const kind of ['booth', 'desk', 'window']) {
    const t = tools(), d = counter(t, kind, 0, 3.6, {});
    assert.ok(d <= COUNTER[kind] + 0.4 && d >= COUNTER[kind], `${kind}: ${d} deep, ${COUNTER[kind]} said`);
    const [here] = stops(kind, room(kind) + 0.1);
    assert.ok(here && Math.abs(here[3] - room(kind)) < 1e-9, `${kind}: not built in a place that is deep enough`);
  }
  // The same file in places of 2.4 m (above the ground), 1.2 m (on the ground), and 0.9 m.
  const depth = (deep) => stops('booth', deep)[0]?.[3];
  assert.ok(Math.abs(depth(2.4) - room('booth')) < 1e-9, 'a booth in 2.4 m');
  assert.ok(Math.abs(depth(2) - room('desk')) < 1e-9, 'a desk where the booth does not fit');
  assert.ok(Math.abs(depth(1.2) - room('window')) < 1e-9, 'a window on the ground');
  assert.equal(depth(0.9), undefined, 'something in a place that is too shallow');
  for (const deep of [2.4, 2, 1.2, 0.95]) assert.ok(stops('booth', deep)[0][3] <= deep, `sticks out of ${deep} m`);
  // The widest place only, and wide enough: 2.4 m for a window, with the machines beside it.
  assert.equal(stops('window', 1.2, 6).length, 0, 'a window in a place that is too narrow');
  assert.equal(stops('window', 1.2, 7.5).length, 1);
  assert.throws(() => stops('nothing', 2.4), /no kind of counter/);
});

test('at real stations, a hall on the ground gets a flat counter by itself, and still has room for a map and adverts', () => {
  const look = { counter: { kind: 'booth', sign: 'office' }, map: { kind: 'stand' } }, boards = { office: { text: 'Office' } };
  for (const code of ['KJ4', 'AG12']) {
    const s = built(code, undefined, { boards, inside: { ends: ends(look) } }), flat = s.stands.filter(([x0, x1, z0, z1]) => x1 - x0 > 0.7 && x1 - x0 < 1.1 && z1 - z0 > 2.3);
    assert.equal(flat.length, 1, `${code}: ${flat.length} flat counters, stands ${JSON.stringify(s.stands.map((a) => a.map((v) => +v.toFixed(1))))}`);
    assert.ok(s.stands.length > 1, `${code}: no map beside it`);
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

// ---------- the guide path, columns, fans and beams ----------

// Old and new Kelana Jaya, an MRT hall with one gate and one with two, the monorail, and two halls on the ground.
const HALLS = ['KJ21', 'KJ33', 'KG05', 'PY05', 'MR3', 'KJ4', 'AG12'];
const GUIDE = { color: 0x01c2f2, rib: 0x02c2f2, dot: 0x03c2f2 }, COLUMN = { color: 0x0a0b0c, foot: 0x0a0b0d, rows: [0.3, 0.7] };
// A hall with the columns and the guide path in it (and what else is asked): the station, the facts of the hall, and the stops of the columns.
function furnished(code, { columns: c, guide: g, ceiling, boards, plain = false } = {}) {
  const got = {}, more = together(columns({ ...COLUMN, ...c }), guide({ ...GUIDE, ...g }));
  const file = { ...(boards ? { boards } : {}), inside: { *more(t, room) { got.room = room; got.before = t.s.stands.length; yield* more(t, room); got.after = t.s.stands.length; }, ...(ceiling ? { ceiling } : {}) } };
  const s = built(code, undefined, file, { plain });
  return { s, room: got.room, posts: s.stands.slice(got.before, got.after) };
}
const near = (p, q, d = 0.02) => Math.abs(p[0] - q[0]) < d && Math.abs(p[1] - q[1]) < d;
const overlap = ([a0, a1, c0, c1], [b0, b1, d0, d1]) => a0 < b1 - 1e-6 && a1 > b0 + 1e-6 && c0 < d1 - 1e-6 && c1 > d0 + 1e-6;
// The bodies of the stairs in the hall, where there are any (above the ground the stairs begin in the hall).
const bodies = (s) => (s.L.raised ? s.L.stairs.map(({ u0, u1, v }) => [Math.min(u0, u1), Math.max(u0, u1), v - STAIR / 2, v + STAIR / 2]) : []);

// Runs a piece that is cut into pieces to its end and gives its value.
const finish = (g) => { let r = g.next(); while (!r.done) r = g.next(); return r.value; };

test('columns and the guide path know that ticket machines stand before the gates', () => {
  for (const code of HALLS) {
    const { s, room } = furnished(code), solid = blocks(s, room);
    for (const { box } of ticketsOf(s)) assert.ok(solid.some((q) => q.every((n, i) => Math.abs(n - box[i]) < 1e-6)), `${code}: nothing at ${box.map((n) => n.toFixed(1))}`);
  }
});

test('guidePaths works in pieces: it yields after every gate, and the result comes at the end', () => {
  const { s, room } = furnished('KJ33'), g = guidePaths(s, room, GUIDE);
  let steps = 0, r = g.next();
  while (!r.done) { steps++; r = g.next(); }
  assert.ok(steps >= 1, 'no break between two gates');
  assert.ok(r.value.ways.length > 0 && r.value.lines.u.length + r.value.lines.v.length > 0, 'the result is at the end');
});

test('the guide path leads from every gate to the foot of every stair, straight, in right angles, and never through what stops people', () => {
  for (const code of HALLS) {
    const { s, room } = furnished(code), { ways, goals, lines } = finish(guidePaths(s, room, GUIDE)), solid = [...blocks(s, room, { stairs: false }), ...bodies(s)];
    assert.ok(goals.length > 0 && goals.length === s.L.stairs.length, `${code}: ${goals.length} goals for ${s.L.stairs.length} stairs`);
    for (const [i, goal] of goals.entries()) assert.ok(ways.some((w) => near(w.at(-1), goal.end)), `${code}: no path to stair ${i} at ${goal.end}`);
    // Each way starts where a lane comes out of the gates, and every gate has one.
    const lanes = gatesOf(s).map(({ at }) => [-0.75, 0.75].map((a) => at(a, 2.3 + 0.75 + 0.05)));
    for (const w of ways) assert.ok(lanes.flat().some((p) => near(w[0], p)), `${code}: a path starts at ${w[0]}, not at a lane`);
    lanes.forEach((pair, i) => assert.ok(ways.some((w) => pair.some((p) => near(w[0], p))), `${code}: no path from gate ${i}`));
    // Straight, in right angles, inside the hall.
    for (const w of ways) {
      w.forEach((p, i) => {
        assert.ok(p[0] >= room.x0 && p[0] <= room.x1 && p[1] >= room.z0 && p[1] <= room.z1, `${code}: ${p} is outside the hall`);
        if (i) assert.ok((Math.abs(p[0] - w[i - 1][0]) < 1e-6) !== (Math.abs(p[1] - w[i - 1][1]) < 1e-6), `${code}: ${w[i - 1]} to ${p} is not straight`);
      });
    }
    // The strip of 0.4 m does not touch a stop, a gate, a machine or a stair, anywhere.
    const strips = [...lines.u.map(([v, a, c]) => [a - 0.2, c + 0.2, v - 0.2, v + 0.2]), ...lines.v.map(([u, a, c]) => [u - 0.2, u + 0.2, a - 0.2, c + 0.2])];
    for (const strip of strips) assert.equal(solid.find((q) => overlap(strip, q)), undefined, `${code}: the path goes through ${solid.find((q) => overlap(strip, q))}`);
    // What is drawn is that: its corners stay in the hall, above the floor and below the knees.
    const drawn = cornersOf(s, GUIDE.color);
    assert.ok(drawn.length >= strips.length * 4, `${code}: ${drawn.length} corners for ${strips.length} strips`);
    for (const [u, y, v] of drawn) assert.ok(u >= room.x0 && u <= room.x1 && v >= room.z0 && v <= room.z1 && y - s.L.hall.y > 0.005 && y - s.L.hall.y < 0.05, `${code}: a corner at ${[u, y - s.L.hall.y, v]}`);
    console.log(`guide ${code}: ${ways.length} ways, ${strips.length} strips, ${goals.length} stairs`);
  }
});

test('the guide has ribs or dots, warns where it turns and ends, and gets flat on weak devices', () => {
  const sets = {}, usual = count(built('KG05', undefined, { inside: {} })), usualWeak = count(built('KG05', undefined, { inside: {} }, { plain: true }));
  for (const pattern of ['ribs', 'dots', 'plain']) {
    const a = furnished('KG05', { columns: { rows: [] }, guide: { pattern } }), weak = furnished('KG05', { columns: { rows: [] }, guide: { pattern }, plain: true });
    sets[pattern] = [count(a.s) - usual, count(weak.s) - usualWeak, cornersOf(a.s, GUIDE.rib).length, cornersOf(a.s, GUIDE.dot).length, cornersOf(weak.s, GUIDE.rib).length];
  }
  const none = furnished('KG05', { guide: { pattern: 'plain', warning: false } });
  assert.ok(sets.ribs[2] > 0 && sets.ribs[0] > sets.plain[0], 'ribs: nothing drawn');
  assert.ok(sets.dots[3] > sets.plain[3] && sets.dots[0] > sets.ribs[0], 'dots: nothing drawn');
  assert.equal(sets.plain[2], 0, 'plain draws ribs');
  assert.ok(sets.plain[3] > 0, 'no dots where it turns or ends');
  assert.equal(cornersOf(none.s, GUIDE.dot).length, 0, 'the warning cannot be turned off');
  for (const pattern of ['ribs', 'dots']) assert.ok(sets[pattern][1] < sets[pattern][0] / 2, `${pattern}: ${sets[pattern][1]} more triangles on weak devices against ${sets[pattern][0]}`);
  assert.equal(sets.ribs[4], 0, 'weak devices get ribs');
  console.log(`guide at KG05, more triangles: ribs ${sets.ribs[0]}, dots ${sets.dots[0]}, plain ${sets.plain[0]}; on weak devices ${sets.ribs[1]}, ${sets.dots[1]}, ${sets.plain[1]}`);
});

test('with slant the guide path cuts corners at a slant and still goes through nothing', () => {
  let slanted = 0;
  for (const code of HALLS) {
    const { s, room } = furnished(code), straight = finish(guidePaths(s, room, GUIDE)), { ways, slants, goals } = finish(guidePaths(s, room, { ...GUIDE, slant: true }));
    assert.equal(straight.slants.length, 0, `${code}: a slant without being asked for`);
    slanted += slants.length;
    const length = (list) => list.reduce((sum, w) => sum + w.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - w[i][0], p[1] - w[i][1]), 0), 0);
    assert.equal(ways.length, straight.ways.length);
    assert.ok(length(ways) <= length(straight.ways) + 1e-6, `${code}: the slant is longer`);
    for (const goal of goals) assert.ok(ways.some((w) => near(w.at(-1), goal.end)), `${code}: no path to ${goal.end}`);
    // Points along each leg: the 0.4 m strip keeps out of everything that stops people.
    const solid = [...blocks(s, room, { stairs: false }), ...bodies(s)];
    for (const w of ways) {
      for (let i = 1; i < w.length; i++) {
        for (let k = 0; k <= 200; k++) {
          const [u, v] = [0, 1].map((j) => w[i - 1][j] + ((w[i][j] - w[i - 1][j]) * k) / 200);
          assert.ok(!solid.some(([a, c, d, e]) => u > a - 0.2 && u < c + 0.2 && v > d - 0.2 && v < e + 0.2), `${code}: the slant goes through something at ${[u, v]}`);
        }
      }
    }
  }
  assert.ok(slanted > 0, 'nothing runs at a slant anywhere');
  for (const pattern of ['ribs', 'dots']) {
    const a = furnished('KG05', { guide: { pattern, slant: true } }), weak = furnished('KG05', { guide: { pattern, slant: true }, plain: true });
    assert.ok(count(a.s) > count(weak.s), pattern);
    for (const [u, y, v] of cornersOf(a.s, GUIDE.color)) assert.ok(u >= a.room.x0 && u <= a.room.x1 && v >= a.room.z0 && v <= a.room.z1 && y - a.s.L.hall.y > 0.005 && y - a.s.L.hall.y < 0.05);
  }
});

test('a floor with inlays has squares or diamonds in a grid, inside the hall, and weak devices get fewer', () => {
  const FACTS = { x0: -21, x1: 21, z0: -9, z1: 9 }, look = { color: 0x0a1b2c, inlay: 0x0a1b2d };
  const marks = (t) => { const c = t.b.paint; let n = 0; for (let i = 0; i < c.length; i += 4) if (c[i] === 0x0a && c[i + 1] === 0x1b && c[i + 2] === 0x2d) n++; return n / 4; };
  for (const shape of ['diamond', 'square']) {
    const t = run((q) => inlays({ ...look, shape })(q, FACTS)), weak = run((q) => inlays({ ...look, shape })(q, FACTS), true);
    assert.ok(painted(t, 0x0a1b2c) && marks(t) === 17 * 7, `${shape}: ${marks(t)} inlays`);
    assert.ok(marks(weak) > 0 && marks(weak) < marks(t) / 2, `${shape}: ${marks(weak)} on weak devices`);
    for (const [x, y, z] of points(t)) assert.ok(x >= -21 && x <= 21 && z >= -9 && z <= 9 && y >= -0.02 - 1e-9 && y <= 0.015, `${shape}: ${[x, y, z]}`);
  }
  assert.notEqual(key(run((q) => inlays(look)(q, FACTS))), key(run((q) => inlays({ ...look, shape: 'square' })(q, FACTS))));
  assert.ok(marks(run((q) => inlays({ ...look, every: 4.8 })(q, FACTS))) < 17 * 7);
  assert.throws(() => run((q) => inlays({ shape: 'nothing' })(q, FACTS)), /no kind of inlay/);
  const usual = count(built('KG05', undefined, { inside: {} })), mine = count(built('KG05', undefined, { inside: { floor: inlays() } }));
  assert.ok(mine > usual && mine < usual + 1000, `${mine} against ${usual}`);
});

test('columns stand in the hall where nothing is in the way, each stops people, and 1.3 m stay free to pass', () => {
  for (const code of HALLS) {
    for (const kind of ['round', 'square', 'tulip']) {
      const { s, room, posts } = furnished(code, { columns: { kind } }), rest = blocks(s, room).filter((q) => !posts.some((p) => p.slice(0, 4).every((v, i) => v === q[i])));
      assert.ok(posts.length > 0, `${code} ${kind}: no column`);
      for (const [u0, u1, v0, v1] of posts) {
        for (const [a0, a1, c0, c1] of rest) assert.ok(Math.max(a0 - u1, u0 - a1, c0 - v1, v0 - c1) >= 1.3 - 1e-6, `${code} ${kind}: a column at ${[u0, v0]} is too near ${[a0, a1, c0, c1]}`);
        assert.ok(u0 >= room.x0 + 1.3 - 1e-6 && u1 <= room.x1 - 1.3 + 1e-6 && v0 >= room.z0 + 1.3 - 1e-6 && v1 <= room.z1 - 1.3 + 1e-6, `${code} ${kind}: a column at ${[u0, v0]} is near a wall`);
      }
      // What people could bump into (between 0.3 and 1.6 m) is inside a stop.
      for (const [u, y, v] of cornersOf(s, COLUMN.color).concat(cornersOf(s, COLUMN.foot))) {
        if (y > 0.3 && y < 1.6) assert.ok(posts.some(([a0, a1, c0, c1]) => u > a0 - 0.1 && u < a1 + 0.1 && v > c0 - 0.1 && v < c1 + 0.1), `${code} ${kind}: loose at ${[u, y, v]}`);
      }
    }
  }
});

test('the three kinds of column look different, a tulip opens at the top, and weak devices get fewer sides', () => {
  const made = {};
  for (const kind of ['round', 'square', 'tulip']) {
    const a = furnished('KG05', { columns: { kind, band: true, plate: 'name' } }), weak = furnished('KG05', { columns: { kind }, plain: true });
    // How far the corners at the top of the first column are from its middle.
    const [u0, u1, v0, v1] = a.posts[0], top = a.s.L.hall.y + a.room.high - 0.01;
    made[kind] = { tri: count(a.s), weak: count(weak.s), reach: Math.max(...cornersOf(a.s, COLUMN.color).filter(([u, y, v]) => y > top && Math.abs(u - (u0 + u1) / 2) < 1 && Math.abs(v - (v0 + v1) / 2) < 1).map(([u, , v]) => Math.hypot(u - (u0 + u1) / 2, v - (v0 + v1) / 2))) };
    assert.ok(made[kind].weak < made[kind].tri, `${kind}: ${made[kind].weak} on weak devices against ${made[kind].tri}`);
  }
  assert.equal(new Set(Object.values(made).map((m) => m.tri)).size, 3, 'two kinds of column look the same');
  assert.ok(made.round.reach > 0.2 && made.tulip.reach > made.round.reach * 1.5, `a tulip does not open: ${made.tulip.reach} against ${made.round.reach}`);
  assert.throws(() => columns({ kind: 'nothing' })({ s: {}, b: new Build() }, {}).next(), /no kind of column/);
});

test('a column can have a top in a second colour, a board on the faces along the hall, and rows in metres', () => {
  const TOP = 0x0a0b0e, boards = { exit: { text: 'Keluar', back: '#1d9a4c', w: 256, h: 136 } };
  for (const kind of ['round', 'square', 'tulip']) {
    const usual = furnished('KG05', { columns: { kind } }), two = furnished('KG05', { columns: { kind, top: TOP, topAt: 0.7 } });
    const floor = two.s.L.hall.y, high = two.room.high, [top, low] = [TOP, COLUMN.color].map((hex) => cornersOf(two.s, hex).map(([, y]) => y - floor));
    assert.equal(cornersOf(usual.s, TOP).length, 0, `${kind}: a top without being asked for`);
    assert.ok(Math.abs(Math.min(...top) - high * 0.7) < 1e-4 && Math.abs(Math.max(...top) - high) < 1e-4, `${kind}: the top is from ${Math.min(...top)} to ${Math.max(...top)}`);
    assert.ok(Math.max(...low) <= high * 0.7 + 1e-4, `${kind}: the first colour goes above the cut`);
    // A board on both faces of each column, clear of the shaft.
    const signed = furnished('KG05', { columns: { kind, sign: 'exit' }, boards });
    const list = hung(signed.s, signed.s.own.material);
    assert.equal(list.length, signed.posts.length * 2, `${kind}: ${list.length} boards for ${signed.posts.length} columns`);
    for (const quad of list) {
      const [u, , v] = quad[0], [u0, u1, v0, v1] = signed.posts.find((p) => v > p[2] - 0.3 && v < p[3] + 0.3 && Math.abs(u - (p[0] + p[1]) / 2) < 1);
      assert.ok(quad.every((p) => Math.abs(p[0] - u) < 1e-4), `${kind}: the board does not look along the hall`);
      assert.ok(Math.abs(u - (u0 + u1) / 2) >= COLUMNS.wide / 2 + 0.01 - 1e-4, `${kind}: the board is in the column`);
    }
  }
  const { s, room } = furnished('KG05', { columns: { rows: [] } }), mid = (room.z0 + room.z1) / 2;
  const spots = columnSpots(s, room, { rowsAt: [-5, 5] });
  assert.ok(spots.length > 0 && spots.every(([, v]) => Math.abs(Math.abs(v - mid) - 5) < 1e-9), `rows in metres: ${spots.map(([, v]) => v - mid)}`);
  assert.deepEqual(columnSpots(s, room, { rowsAt: null }), columnSpots(s, room), 'rows changed');
});

test('a fan hangs from the ceiling and stays in its span, beams leave the openings of the stairs free, and weak devices get less', () => {
  const look = { high: 4 }, a = run((t) => fan(t, 5, 2, look)), weak = run((t) => fan(t, 5, 2, look), true);
  assert.ok(triangles(a) > 60 && triangles(a) < 140 && triangles(weak) < triangles(a), `fan: ${triangles(a)} triangles, ${triangles(weak)} on weak devices`);
  for (const [x, y, z] of points(a)) assert.ok(Math.hypot(x - 5, z - 2) <= 1.3 && y >= 3.4 && y <= 4 + 1e-6, `fan: ${[x, y, z]} is out of its place`);
  assert.notEqual(key(a), key(run((t) => fan(t, 5, 2, { ...look, turn: 1 }))), 'a fan cannot be turned');
  // Beams: the stretches that clear() gives, and nothing in the opening between them.
  const clear = () => [[0, 7], [11, 20]], facts = { x0: 0, x1: 20, z0: -4, z1: 4, high: 5, clear }, b = run((t) => beams()(t, facts)), flat = run((t) => beams()(t, facts), true);
  assert.ok(triangles(b) > 100 && triangles(flat) < triangles(b), `beams: ${triangles(b)} triangles, ${triangles(flat)} on weak devices`);
  for (const [x, y] of points(b)) assert.ok(!(x > 7 + 1e-6 && x < 11 - 1e-6) && y > 4.5 && y <= 5 + 1e-6, `beams: ${[x, y]} hangs in the opening or too low`);
  assert.equal(points(run((t) => beams()(t, { ...facts, clear: () => [] }))).length, 0, 'beams over a hole');
});

test('columns, the guide, beams and fans fit in the budget at real stations, and a weak device gets a lot less', () => {
  for (const code of HALLS) {
    const usual = count(built(code, undefined, { inside: {} })), file = (more) => ({ inside: { ceiling: beams(), more } });
    const all = together(columns(COLUMN), guide(GUIDE), function* (t, { x0, x1, z0, z1, high, clear }) {
      const zc = (z0 + z1) / 2;
      for (const x of [x0 + (x1 - x0) / 4, x0 + (x1 - x0) / 2, x0 + ((x1 - x0) * 3) / 4]) if (clear(zc - 1.4, zc + 1.4).some(([a, c]) => x - 1.4 > a && x + 1.4 < c)) fan(t, x, zc, { high });
    });
    const mine = count(built(code, undefined, file(all))), weak = count(built(code, undefined, file(all), { plain: true }));
    console.log(`${code}: ${mine} triangles with all pieces, ${weak} on weak devices, usually ${usual}`);
    assert.ok(mine > usual && mine < usual + 5000, `${code}: ${mine} against ${usual}`);
    assert.ok(weak < mine && weak < usual + 1500, `${code}: ${weak} on weak devices against ${usual}`);
  }
});

// ---------- the dark ceiling with lamps, the niche, tree posts, a see-through roof and diamonds in the floor ----------

test('a dark ceiling with round lamps leaves the openings of the stairs free, and weak devices get fewer and square lamps', () => {
  const holes = [[4, 14.3, -1.3, 1.3], [-14.3, -4, -1.3, 1.3]], facts = { x0: -21, x1: 21, z0: -9, z1: 9, high: 3.3, holes };
  const spots = free(facts);
  assert.equal(spots.reduce((sum, [a, c, d, e]) => sum + (c - a) * (e - d), 0).toFixed(3), (42 * 18 - 2 * 10.3 * 2.6).toFixed(3), 'the free parts are not the ceiling less the openings');
  const a = run((t) => lamps({ lamp: 0x0f1e2d })(t, facts)), weak = run((t) => lamps({ lamp: 0x0f1e2d })(t, facts), true);
  for (const t of [a, weak]) {
    for (const [x, y, z] of points(t)) assert.ok(y > 3.2 && y <= 3.3 + 1e-6 && !holes.some(([x0, x1, z0, z1]) => x > x0 + 1e-6 && x < x1 - 1e-6 && z > z0 + 1e-6 && z < z1 - 1e-6), `a ceiling piece hangs in an opening or too low: ${[x, y, z]}`);
    assert.ok(painted(t, 0x0f1e2d), 'no lamps');
  }
  assert.ok(triangles(a) > 200 && triangles(a) < 900 && triangles(weak) < triangles(a) / 2, `lamps: ${triangles(a)} triangles, ${triangles(weak)} on weak devices`);
  console.log(`lamps in a hall of 42 x 18 m: ${triangles(a)} triangles, ${triangles(weak)} on weak devices`);
});

// A stand-in for a station that has only what the pieces of a platform ask for.
const standIn = (platforms, stairs, plain = false) => ({ ...tools(plain), s: { L: { platforms, stairs } } });

test('diamonds lie in rows along the floor of a platform, away from the stairs and the edge to the track', () => {
  const SIDE2 = { ...SIDE, edges: [1, -1] }, ISLAND2 = { ...ISLAND, edges: [0, 1] };
  for (const [name, p, stairs, rows] of [['beside a track', SIDE2, [], 1], ['between two tracks', ISLAND2, STAIRS, 2]]) {
    const t = standIn([p], stairs), weak = standIn([p], stairs, true);
    for (const _ of diamonds({ color: 0x0b1c2d, inner: 0x0b1c2e })({ ...t }, { p, end: 39 }));
    for (const _ of diamonds({ color: 0x0b1c2d, inner: 0x0b1c2e })({ ...weak }, { p, end: 39 }));
    const got = (q, hex) => { const c = q.b.paint; let n = 0; for (let i = 0; i < c.length; i += 4) if (c[i] === ((hex >> 16) & 255) && c[i + 1] === ((hex >> 8) & 255) && c[i + 2] === (hex & 255)) n++; return n / 4; };
    const outer = got(t, 0x0b1c2d), inner = got(t, 0x0b1c2e);
    assert.ok(outer > 10 && inner === outer, `${name}: ${outer} diamonds with ${inner} inside`);
    assert.equal(got(weak, 0x0b1c2e), 0, `${name}: weak devices get an inner diamond`);
    assert.ok(got(weak, 0x0b1c2d) > 0 && got(weak, 0x0b1c2d) <= outer / (rows === 2 ? 2 : 1) + 1, `${name}: weak devices get ${got(weak, 0x0b1c2d)}`);
    const vs = new Set(points(t).map(([, , z]) => Math.round(z * 2)));
    assert.ok(vs.size >= rows * 3, `${name}: ${vs.size} different places across`);
    for (const [x, y, z] of points(t)) {
      assert.ok(y > 0.005 && y < 0.02 && x > -39 && x < 39, `${name}: a diamond at ${[x, y, z]} is not in the floor`);
      assert.ok(z > p.a(x) + (p.edges[0] >= 0 ? 0.85 : 0) - 1e-6 && z < p.b(x) - (p.edges[1] >= 0 ? 0.85 : 0) + 1e-6, `${name}: ${z} is in the edge to the track`);
      for (const q of stairs) assert.ok(!(Math.abs(z - q.v) < STAIR / 2 + 0.3 && x > Math.min(q.u0, q.u1) - 0.3 && x < Math.max(q.u0, q.u1) + 0.3), `${name}: a diamond on the stairs at ${[x, z]}`);
    }
    console.log(`diamonds ${name}: ${outer} of them, ${triangles(t)} triangles, ${triangles(weak)} on weak devices`);
  }
});

test('a roof can stand on posts that fork like trees, with a pale sheet that lets the light through; weak devices get plain posts and an opaque sheet', () => {
  const posts = [-27, -18, -9, 0, 9, 18, 27], look = { sheet: 0x0e1f2a, tree: true, glass: 0.5, bars: 0x0e1f2b, round: true };
  for (const [name, platform, v0, v1] of [['beside a track', SIDE, 3.3, 10.3], ['between two tracks', ISLAND, -5.5, 5.5]]) {
    const plainRoof = over([platform], [], posts, { round: true }), t = over([platform], [], posts, look), weak = over([platform], [], posts, look, true);
    assert.ok(t.g.idx.length > 0 && painted(t, 0x0e1f2a) === false, `${name}: the sheet is not in the glass`);
    assert.equal(weak.g.idx.length, 0, `${name}: weak devices get a see-through sheet`);
    assert.ok(painted(weak, 0x0e1f2a), `${name}: weak devices get no sheet`);
    assert.ok(triangles(t) > triangles(plainRoof) && triangles(t) < 3500 && triangles(weak) < triangles(t), `${name}: ${triangles(t)} triangles, ${triangles(weak)} on weak devices, ${triangles(plainRoof)} without trees`);
    for (const [x, y, z] of points(t)) {
      assert.ok(x > -29.1 && x < 29.1 && y > FLOOR - 1e-6 && y < FLOOR + 4.6 && z > v0 && z < v1, `${name}: ${[x, y, z]} is out of the roof`);
    }
    for (const u of posts) {
      assert.ok(points(t).some(([x, y]) => Math.abs(x - u) < 0.2 && y < FLOOR + 0.01), `${name}: no post at ${u}`);
      // The branches go to the roof from a fork at the top of the post: in both directions along the platform.
      for (const d of [-1.9, 1.9]) assert.ok(points(t).some(([x, y]) => Math.abs(x - (u + d)) < 0.05 && y > FLOOR + 3), `${name}: no branch from ${u} towards ${u + d}`);
    }
    console.log(`roof with trees ${name}: ${triangles(t)} triangles, ${triangles(weak)} on weak devices, ${triangles(plainRoof)} without`);
  }
});

test('at real stations the new Kelana Jaya platforms have tree posts, a see-through roof and diamonds, in the budget', () => {
  for (const code of ['KJ31', 'KJ33', 'KJ36']) {
    const usual = count(built(code, undefined, { inside: {} })), mine = built(code, undefined, newLook), weak = built(code, undefined, newLook, { plain: true });
    const extra = (s) => count(s) - usual;
    assert.ok(extra(mine) < 5000 && count(weak) - count(built(code, undefined, { inside: {} }, { plain: true })) < 1500, `${code}: ${extra(mine)} more triangles`);
    assert.ok(mine.outer.objects.some((o) => o.material.transparent), `${code}: no see-through roof`);
    assert.ok(!weak.outer.objects.some((o) => o.material.transparent && o.geometry.index.count > 600), `${code}: weak devices get a large see-through surface`);
  }
});

test('Ara Damansara and Wawasan have a curved canopy: an arc with a crown, over an island and over a kerbside platform, in the budget, and the rest of the newer stations keep the flat roof', () => {
  assert.deepEqual(archLook.codes, ['KJ26', 'KJ33']);
  assert.ok(!newLook.codes.includes('KJ26') && !newLook.codes.includes('KJ33'), 'two looks for one station');
  const BARS = 0xe3e7e9, WHITE_BARS = 0xdfe3e5; // the bars under the see-through roof, in the colour of each look
  const rise = (s, hex) => { const up = cornersOf(s, hex, 'outer').map(([, y]) => y); return Math.max(...up) - Math.min(...up); };
  for (const code of ['KJ26', 'KJ33']) {
    const flat = built(code, undefined, newLook), arch = built(code, undefined, archLook), weak = built(code, undefined, archLook, { plain: true }), usual = count(built(code, undefined, { inside: {} }));
    const [flatRise, archRise] = [rise(flat, WHITE_BARS), rise(arch, BARS)];
    assert.ok(archRise > flatRise + 1.2, `${code}: the canopy rises ${archRise} m, the flat roof ${flatRise} m`);
    assert.ok(count(arch) - usual < 5000, `${code}: ${count(arch) - usual} more triangles`);
    assert.ok(count(weak) < count(arch), `${code}: weak devices get no simpler roof`);
    assert.ok(arch.outer.objects.some((o) => o.material.transparent), `${code}: no see-through canopy`);
  }
  // At the other newer stations nothing changed: the roof is a slope and its bars rise less than a metre and a half.
  assert.ok(rise(built('KJ31', undefined, newLook), WHITE_BARS) < 1.5, 'the flat roof of KJ31 changed');
});
