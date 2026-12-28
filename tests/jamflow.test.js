// The jams in the 3D city: which streets and lanes they are on, and how their cars drive. What the player sees of them: jam.test.js.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ROAD } from '../shared/kinds.js';
import { MODELS } from '../src/life/carshapes.js';
import { Flow, setPace } from '../src/life/jamflow.js';
import { ROADS } from '../src/roads/lists.js';
import { buildRoads } from '../src/world/roads.js';
import { keysAround, lanesOf, piecesOf, roadOf, stationOf, streets, terrain, tileOf } from './jams.js';

const KINDS = [['myvi', 14], ['axia', 12], ['bezza', 11], ['suv', 9], ['lorry', 3], ['bus', 2]], BIKES = [['bike', 7], ['delivery', 3]];

test('public/jams.txt was made for the map as it is now', () => {
  // Whoever changes the streets has to run npm run data:roads, or there are no cars on that tile.
  const wrong = [], roads = new Set();
  for (const [key, { count, ways }] of streets.tiles) {
    const tile = tileOf(key), n = tile.roads.filter((e) => e.cls <= ROAD.street).length;
    if (n !== count) wrong.push(`${key}: ${n} streets, made for ${count}`);
    else if (!piecesOf(key, tile)?.about.length) wrong.push(`${key}: no lanes`);
    for (let i = 2; i < ways.length; i += 4) roads.add(streets.roads[ways[i]].id);
  }
  assert.deepEqual(wrong, []);
  assert.deepEqual([...roads].sort(), ROADS.filter((r) => r.jams).map((r) => r.id).sort(), 'every jammed road has its streets');
});

test('every lane goes on where the one before it ends', () => {
  const { list } = lanesOf(streets.tiles.keys());
  let joints = 0, most = 0, high = 0;
  const wrong = [], a = {}, b = {};
  for (const p of list) {
    assert.ok(p.length > 0 && p.lanes > 0 && p.lane > 2, `a piece at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
    // Where two roads become one, the first of them leads the lanes on.
    for (const [to, skip] of [[p.next, p.skip], [p.other, p.spare]]) {
      if (!to || to.back[0] !== p) continue;
      for (let k = 0; k < p.lanes; k++) {
        if (k - skip < 0 || k - skip >= to.lanes) continue;
        p.at(p.length, p.mid(k, p.length), a);
        to.at(0, to.mid(k - skip, 0), b);
        const gap = Math.hypot(a.x - b.x, a.z - b.z);
        joints++;
        most = Math.max(most, gap);
        high = Math.max(high, Math.abs(a.y - b.y));
        if (gap > 0.35) wrong.push(`${gap.toFixed(2)} m at ${a.x.toFixed(0)}, ${a.z.toFixed(0)}`);
      }
    }
  }
  assert.ok(list.length > 12000 && joints > 20000, `${list.length} pieces, ${joints} joints`);
  assert.ok(wrong.length < joints / 500, `${wrong.length} of ${joints} lanes jump, by up to ${most.toFixed(2)} m: ${wrong.slice(0, 5)}`);
  assert.ok(high < 1.6, `a step of ${high.toFixed(2)} m`);
});

test('the lanes lie on the roads that are drawn', () => {
  // Jalan Ipoh with the DUKE highway 11 m above it, and Ampang Park with its underpass.
  for (const key of ['-4_-4', '0_-1']) {
    const tile = tileOf(key), { mesh: { pos, idx, dir } } = buildRoads(tile, terrain, 2, []), own = dir.length / (pos.length / 3), CELL = 8, cells = new Map(), found = [];
    for (let i = 0; i < idx.length; i += 3) {
      const t = [idx[i], idx[i + 1], idx[i + 2]], x = t.map((v) => pos[v * 3]), z = t.map((v) => pos[v * 3 + 2]);
      if (t.some((v) => dir[v * own + 1] < 100)) continue; // not the sides
      for (let a = Math.floor(Math.min(...x) / CELL); a <= Math.floor(Math.max(...x) / CELL); a++) {
        for (let b = Math.floor(Math.min(...z) / CELL); b <= Math.floor(Math.max(...z) / CELL); b++) (cells.get(a * 1000 + b) ?? cells.set(a * 1000 + b, []).get(a * 1000 + b)).push(i);
      }
    }
    // How far above or below the nearest thing that is drawn there.
    const off = (x, z, y) => {
      let least = Infinity;
      for (const i of cells.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)) ?? []) {
        const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], ux = pos[b] - pos[a], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vz = pos[c + 2] - pos[a + 2], d = ux * vz - uz * vx;
        const p = ((x - pos[a]) * vz - (z - pos[a + 2]) * vx) / d, q = (ux * (z - pos[a + 2]) - uz * (x - pos[a])) / d;
        if (p < -0.001 || q < -0.001 || p + q > 1.001) continue;
        least = Math.min(least, Math.abs(pos[a + 1] + (pos[b + 1] - pos[a + 1]) * p + (pos[c + 1] - pos[a + 1]) * q - y));
      }
      return least;
    };
    const at = {};
    for (const p of lanesOf([key]).list) {
      for (let s = 1; s < p.length; s += 4) for (let k = 0; k < p.lanes; k++) {
        if (Flow.deep(p, s) > 0) continue; // on its way into the ground
        p.at(s, p.mid(k, s), at);
        found.push([off(at.x - tile.ox, at.z - tile.oz, at.y), at.x, at.z, k]);
      }
    }
    const bad = found.filter(([y]) => y > 0.25);
    assert.ok(found.length > 1000, `${found.length} places on ${key}`);
    assert.ok(bad.length < found.length / 100, `${bad.length} of ${found.length} places on ${key}: ${bad.slice(0, 8).map(([y, x, z, k]) => `lane ${k} at ${x.toFixed(0)}, ${z.toFixed(0)} is ${y.toFixed(1)} m off`).join('; ')}`);
  }
});

test('drivers know the road ahead in whatever order the map arrives', () => {
  const say = (lanes) => new Map(lanes.list.map((p) => [`${p.key} ${p.p[0]} ${p.p[2]} ${p.road} ${p.length.toFixed(2)}`, [[...p.goes], [...p.side], p.shut, p.start.off.toFixed(3), p.meet.off.toFixed(3), p.light, p.back.length].join()]));
  for (const code of ['KJ9', 'PY17']) {
    const keys = keysAround(stationOf(code), 900), [first, ...others] = [keys, [...keys].reverse(), [...keys].sort((a, b) => a.slice(-2).localeCompare(b.slice(-2)))].map((k) => say(lanesOf(k)));
    assert.ok(first.size > 200, `${first.size} pieces around ${code}`);
    for (const other of others) assert.deepEqual([...first].filter(([k, v]) => other.get(k) !== v), []);
    // And after somebody was away and came back.
    const lanes = lanesOf(keys);
    for (const key of keys.slice(0, 3)) {
      lanes.remove(key);
      lanes.add(key, piecesOf(key));
    }
    const back = say(lanes);
    assert.deepEqual([...first].filter(([k, v]) => back.get(k) !== v), []);
  }
});

// ---------- how they drive ----------

test('a bus gets out of a lane that ends, although a motorbike waits right behind it', () => {
  const lanes = roadOf({ x: [0, 120], lanes: 2, lane: 2.6, edge: -2.6, next: 1 }, { x: [120, 400], lane: 2.6, edge: -2.6 }), flow = new Flow(lanes, { kinds: [['myvi', 1]] }), [a, b] = lanes.list;
  for (const p of lanes.list) setPace(p, 2.4);
  flow.most = 0;
  flow.wake(() => true);
  const bus = flow.put(a, MODELS.bus, 1, 105, 0), bike = flow.put(a, MODELS.bike, 0, 105 - MODELS.bus.length - 1.1, 0);
  bus.aside = -0.2; // it stands so far to the right that the motorbike has no room beside it
  bike.aside = 0;
  for (const c of [bus, bike]) c.off = c.end = flow.goal(a, c);
  for (let n = 0; n < 40 * 20; n++) flow.step(0.05);
  assert.ok(bus.lane === 0 && [bus, bike].every((c) => c.piece === b), 'both got through');
});

test('a motorbike rides past a bus without touching it, or waits behind it', () => {
  // Beside a bus in the middle of its lane there is room, beside one that stands 40 cm further right there is not.
  for (const [aside, passes] of [[0, true], [-0.4, false]]) {
    const lanes = roadOf({ x: [0, 200], lanes: 2, lane: 2.6 }), flow = new Flow(lanes, { kinds: [['myvi', 1]] }), [p] = lanes.list;
    setPace(p, 2);
    flow.most = 0;
    flow.wake(() => true);
    p.rest = 0;
    p.body = 121; // somebody stands in front of the bus
    p.bodyOff = p.mid(1, 0);
    const bus = flow.put(p, MODELS.bus, 1, 120, 0), bike = flow.put(p, MODELS.bike, 0, 80, 4);
    bus.aside = aside;
    bus.off = bus.end = flow.goal(p, bus);
    let least = Infinity;
    for (let n = 0; n < 15 * 20; n++) {
      flow.step(0.05);
      if (bike.s > bus.s - bus.kind.length && bike.s - bike.kind.length < bus.s) least = Math.min(least, Math.abs(bus.off - bike.off) - (bus.kind.width + bike.kind.width) / 2);
    }
    assert.ok(least > -0.03, `it comes as near as ${least.toFixed(2)} m`);
    assert.equal(bike.s > bus.s, passes);
  }
});

test('where two roads become one the cars take turns', () => {
  // Both have one lane, and so has the road behind it.
  const lanes = roadOf({ x: [0, 120], z: [40, 0], next: 2 }, { x: [0, 120], z: [-40, 0], next: 2 }, { x: [120, 300], z: [0, 0] }), [a, b, c] = lanes.list, flow = new Flow(lanes, { kinds: [['myvi', 1]], seed: 4 }), from = [];
  for (const p of lanes.list) setPace(p, 1.8);
  flow.wake(() => true);
  let was = c.cars[c.cars.length - 1], nearest = Infinity;
  const left = (o) => (o.piece === c ? -o.s : o.piece.length - o.s); // metres to the place where they meet
  for (let n = 0; n < 200 * 20; n++) {
    flow.step(0.05);
    const last = c.cars[c.cars.length - 1];
    if (last !== was && last) from.push(last.prev);
    was = last;
    // Close to it, and as long as they are not past it, they have to be one behind the other.
    const all = [...a.cars, ...b.cars, ...c.cars].filter((o) => left(o) < 4 && left(o) + o.kind.length > 0).sort((o, q) => left(o) - left(q));
    for (let i = 1; i < all.length; i++) nearest = Math.min(nearest, left(all[i]) - left(all[i - 1]) - all[i - 1].kind.length);
  }
  const first = from.filter((p) => p === a).length, second = from.filter((p) => p === b).length;
  assert.ok(first > 15 && second > 15 && Math.abs(first - second) < 8, `${first} from one side, ${second} from the other`);
  assert.ok(nearest > 0.3, `they come as near as ${nearest.toFixed(1)} m`);
});

test('nobody stops on a crossing because the road behind it is full', () => {
  for (const seed of [1, 2, 3]) {
    // Somebody stands on the road, 38 m behind the end of the first piece. The crossing is over after 20 m.
    const lanes = roadOf({ x: [0, 100], next: 1, gate: 1, before: 8, after: 20 }, { x: [100, 200] }), flow = new Flow(lanes, { kinds: [['myvi', 3], ['lorry', 1]], seed }), [a, b] = lanes.list;
    for (const p of lanes.list) setPace(p, 1.3);
    b.body = 38;
    b.bodyOff = 0;
    flow.wake(() => true);
    for (let n = 0; n < 150 * 20; n++) flow.step(0.05);
    assert.ok(b.cars.length > 1 && b.cars.every((c) => c.v < 0.1 && c.s - c.kind.length > 13), `they stand behind it: ${b.cars.map((c) => (c.s - c.kind.length).toFixed(0))}`);
    assert.ok(a.cars.length > 5 && Math.abs(a.cars[0].s - 92) < 1.5, `the others wait before it: ${a.cars[0].s.toFixed(0)}`);
  }
});

// Two places in the worst jam: Ampang Park with its crossing, Chow Kit with its many forks.
for (const [code, seconds] of [['KJ9', 200], ['MR10', 200]]) test(`in the worst jam at ${stationOf(code).name} everybody gets on, and nobody drives through others`, () => {
  const st = stationOf(code), lanes = lanesOf(keysAround(st, 450)), flow = new Flow(lanes, { kinds: KINDS, bikes: BIKES, seed: 5 }), still = new Map();
  for (const p of lanes.list) setPace(p, p.beyond ? 1.7 : 2.4);
  flow.wake((p) => Math.hypot(p.x - st.x, p.z - st.z) - p.r < 330);
  const start = flow.count, dt = 1 / 20;
  let pairs = 0, deep = 0, stuck = 0, seen = 0, sum = 0, fastest = 0, bikes = 0, brushed = 0;
  for (let n = 0; n < seconds * 20; n++) {
    flow.step(dt);
    if (n % 10) continue;
    let cars = 0;
    for (const p of flow.order) {
      for (let i = 0; i < p.cars.length; i++) {
        const c = p.cars[i];
        cars++;
        assert.ok(Number.isFinite(c.s + c.v + c.off + c.end) && c.piece === p, 'no numbers get lost');
        const was = still.get(c.id) ?? 0, now = c.v < 0.1 ? was + 0.5 : 0;
        still.set(c.id, now);
        if (now === 130) stuck++;
        fastest = Math.max(fastest, c.v);
        if (c.kind.leans) bikes++;
        else {
          seen++;
          sum += c.v;
        }
        for (let j = i + 1; j < p.cars.length && p.cars[j].s > c.s - c.kind.length; j++) {
          const o = p.cars[j], long = o.s - (c.s - c.kind.length), side = (c.kind.width + o.kind.width) / 2 - Math.abs(c.off + c.end - o.off - o.end) / 2;
          if (long < 0.3 || side < 0.3) continue;
          if (c.kind.leans || o.kind.leans) {
            brushed++;
            continue;
          }
          pairs++;
          deep = Math.max(deep, Math.min(long, side));
        }
      }
    }
    assert.equal(cars, flow.count, 'all are counted');
  }
  assert.ok(start > 300, `${start} cars`);
  assert.equal(stuck, 0, `${stuck} cars stood for more than two minutes`);
  assert.ok(pairs < 4, `${pairs} times two cars were in the same place, up to ${deep.toFixed(2)} m`);
  assert.ok(brushed < bikes / 60, `${brushed} of ${bikes} times a motorbike was in the same place as another vehicle`);
  assert.ok(fastest < 12, `${(fastest * 3.6).toFixed(0)} km/h in a jam`);
  assert.ok((sum / seen) * 3.6 > 3 && (sum / seen) * 3.6 < 12, `${((sum / seen) * 3.6).toFixed(1)} km/h on average`);
});
