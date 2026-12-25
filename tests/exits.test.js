// Exits of raised stations that are farther from the middle than the ticket hall reaches: a gallery below the platforms leads
// there from a door in the end wall of the hall. Run: node --test tests/exits.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { EXIT, exitShape, passedGates, stationLayout, toWorld } from '../shared/station.js';
import { SITES } from '../shared/stations.js';
import { Player } from '../src/life/player.js';
import { Planner } from '../src/transit/planner.js';
import { built, hung, terrain } from './built.js';
import { led, walked } from './walker.js';

const HALL = 21, COLUMN = 0.72;
const PLACES = [
  ['beside the usual one', 'KJ19', [{ name: 'D', u: 27, side: -1, out: 1.5, dir: 1 }, { name: 'E', u: 0, side: -1, out: 1.5, dir: 1 }]],
  ['beyond the end of the platform', 'KJ19', [{ name: 'D', u: 59, side: -1, out: 1.5, dir: 1 }]],
  ['as the only one, where a column would stand on its bridge', 'AG8', [{ name: 'A', u: -48, side: 1, out: 6.5, dir: -1 }]],
  ['where all columns stand in the middle', 'SP22', [{ name: 'A', u: 40, side: 1, out: 3, dir: -1 }, { name: 'B', u: -37, side: -1, out: 3, dir: 1 }]],
  ['on both sides of one end', 'KJ27', [{ name: 'A', u: 30, side: 1, out: 2, dir: 1 }, { name: 'B', u: 30, side: -1, out: 2, dir: 1 }]],
  ['one behind the other, and straight on', 'KJ19', [{ name: 'A', u: -30, side: 1, out: 2, dir: 0 }, { name: 'B', u: -42, side: 1, out: 4, dir: -1 }]],
  ['with stairs that lead back towards the middle', 'MR9', [{ name: 'A', u: 45, side: 1, out: 1.5, dir: -1 }, { name: 'B', u: -56, side: -1, out: 1.5, dir: 1 }]],
  ['close to the end of the hall', 'KJ19', [{ name: 'A', u: 20.4, side: 1, out: 2, dir: 1 }, { name: 'B', u: -21.9, side: -1, out: 2, dir: -1 }]],
];
const made = new Map();
const station = (code, exits) => {
  const key = code + JSON.stringify(exits);
  if (!made.has(key)) made.set(key, built(code, (st) => (st.exits = exits)));
  return made.get(key);
};
const local = ({ st }, { x, z }) => [(x - st.x) * st.tx + (z - st.z) * st.tz, (z - st.z) * st.tx - (x - st.x) * st.tz];
const place = ({ st, L }, u, v, y = st.y + L.hall.y) => { const [x, z] = toWorld(st, u, v); return { x, y, z }; };

// Somebody walks from point to point. Null if they get there, or what happened.
function walk(s, [from, ...way]) {
  const one = Object.assign(Object.create(Player.prototype), { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });
  one.place(from.x, from.y, from.z);
  for (const [i, p] of way.entries()) {
    for (let best = Infinity, still = 0; ;) {
      const d = Math.hypot(p.x - one.x, p.z - one.z), where = `${local(s, one).map((n) => n.toFixed(1))}, on the way to point ${i + 1}`;
      if (d < 0.45) break;
      if (d < best - 0.02) [best, still] = [d, 0];
      else if (++still > 45) return `stuck at ${where}`;
      one.walk(1 / 30, { x: 0, y: 0.5 }, Math.atan2(one.x - p.x, one.z - p.z), { solids: s.solids });
      if (!one.ground) return `falls at ${where}`;
    }
  }
  return null;
}

// The way of the guide, with a few steps in the street before it.
function ways(s, exit, platform) {
  const way = s.all.way(s, exit, platform), [a, b] = way, l = Math.hypot(b.x - a.x, b.z - a.z), x = a.x + ((a.x - b.x) / l) * 3, z = a.z + ((a.z - b.z) / l) * 3;
  return [{ x, y: terrain.at(x, z), z }, ...way];
}

for (const [what, code, exits] of PLACES) {
  test(`people can walk through an exit far from the hall: ${what}`, () => {
    const s = station(code, exits);
    for (const [i, e] of exits.entries()) {
      for (const platform of s.L.platforms.keys()) {
        const way = ways(s, i, platform);
        assert.equal(walk(s, way), null, `in through ${e.name} to platform ${platform}`);
        assert.equal(walk(s, [...way].reverse()), null, `out through ${e.name} from platform ${platform}`);
      }
      // It is where the list of places says, as far as the columns and the hall let it.
      const [u, v] = local(s, { x: s.exits[i].sx, z: s.exits[i].sz }), shape = exitShape({ ...s.L, columns: [] }, { ...e, u: 0 }, s.exits[i].drop);
      assert.ok(Math.abs(u - shape.foot[0] - shape.step[0] * 1.5 - e.u) < 3 && Math.abs(v - shape.foot[1] - shape.step[1] * 1.5) < 0.01, `${e.name} comes down at ${u.toFixed(1)}, ${v.toFixed(1)}`);
    }
  });
}

// With a platform on each side the stairs to them lead along both side walls: a door there would open behind them.
for (const code of ['MR6', 'KG04']) {
  test(`at ${code} no door opens behind the stairs to a platform: it moves to the closest free place`, () => {
    for (const [u, to] of [[0, 0], [-0.5, -0.5], [3, 0.9], [7, 0.9], [-7, -0.9], [12, 16.05], [-15.4, -16.05], [17.5, 17.5]]) {
      for (const side of [1, -1]) {
        const s = station(code, [{ name: 'A', u, side, out: 3, dir: 1 }]);
        assert.ok(Math.abs(s.exits[0].u - to) < 0.02, `${u} becomes ${s.exits[0].u}`);
        for (const platform of s.L.platforms.keys()) {
          const way = ways(s, 0, platform);
          assert.equal(walk(s, way), null, `in through a door at ${u} to platform ${platform}`);
          assert.equal(walk(s, [...way].reverse()), null, `out through a door at ${u} from platform ${platform}`);
        }
      }
    }
  });
}

test('behind a door right beside the stairs the arrow leads around the railing of the gates, not back into it', () => {
  // There the foot of the stairs is only a step farther on than the railing. People may turn before they are quite at a corner.
  for (const code of ['MR6', 'KG04']) for (const u of [3, -7]) for (const side of [1, -1]) walked(station(code, [{ name: 'A', u, side, out: 3, dir: 1 }]), `${code}, a door at ${u}`);
});

test('with one platform in the middle a door can be anywhere in the side walls', () => {
  for (const u of [3, -7, 12]) assert.equal(station('KJ19', [{ name: 'A', u, side: 1, out: 3, dir: 1 }]).exits[0].u, u);
});

test('no column stands in a gallery or on the bridge behind it', () => {
  for (const [what, code, exits] of PLACES) {
    const s = station(code, exits), hall = s.st.y + s.L.hall.y, columns = s.st.columns.filter(([u]) => Math.abs(u) > HALL);
    assert.ok(columns.length > 1, code);
    for (const i of exits.keys()) {
      const way = s.all.way(s, i, 0).slice(1).filter((p) => p.y === hall).map((p) => local(s, p)).filter(([u]) => Math.abs(u) > HALL - 2);
      if (way.length < 2) continue; // the usual one in the middle
      for (let k = 1; k < way.length; k++) {
        const [a, b] = [way[k - 1], way[k]];
        for (let t = 0; t <= 1; t += 0.02) {
          const u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t;
          for (const c of columns) assert.ok(Math.hypot(c[0] - u, c[1] - v) > COLUMN + 0.8, `${what}: a column at ${c}, somebody at ${u.toFixed(1)}, ${v.toFixed(1)}`);
        }
      }
    }
  }
});

test('the beams between the columns stay above the ceiling of a gallery', () => {
  const ray = new THREE.Raycaster(), up = new THREE.Vector3(0, 1, 0);
  for (const [what, code, exits] of PLACES) {
    const s = station(code, exits), objects = [...s.outer.objects, ...s.inner.objects];
    for (const o of objects) o.updateMatrixWorld(true);
    for (const { u0, u1, v } of s.galleries) {
      for (let d = 0.25; d < Math.abs(u1 - u0); d += 0.5) {
        const { x, y, z } = place(s, u0 + Math.sign(u0) * d, v + 0.3);
        ray.set(new THREE.Vector3(x, y + 1.6, z), up);
        const high = 1.6 + (ray.intersectObjects(objects, false)[0]?.distance ?? 0); // a lamp is 7 cm thick
        assert.ok(high > 2.65 && high < 2.76, `${what}: ${high.toFixed(2)} m above the floor, ${d.toFixed(1)} m behind the door`);
      }
    }
  }
});

test('a gallery is closed at its sides and at its end, and the other end of the hall stays shut', () => {
  const s = station('AG8', PLACES[2][2]), [e] = s.exits, v = local(s, s.all.way(s, 0, 0)[4])[1];
  const stopped = (from, to, at = s) => assert.match(walk(at, [place(at, ...from), place(at, ...to)]) ?? 'gets through', /^stuck/, `from ${from} to ${to}`);
  for (const u of [-23, -30, -38, e.u + EXIT / 2 + 0.6]) for (const k of [-1, 1]) stopped([u, v], [u, v + k * 4]);
  stopped([e.u, v], [e.u, v - 4]); // opposite the bridge
  stopped([e.u, v], [e.u - 5, v]);
  // Not at Plaza Rakyat: at the other end of its hall the way on foot to Merdeka begins.
  const other = station('KJ19', PLACES[1][2]), w = local(other, other.all.way(other, 0, 0)[4])[1];
  stopped([4 - HALL, w], [-4 - HALL, w], other);
});

// Otherwise the guide sends somebody who stands there to the foot of the stairs, straight through the railing.
test('every place on the galleries and bridges belongs to an exit', () => {
  for (const [what, code, exits] of PLACES) {
    const s = station(code, exits), { L } = s, y = s.st.y + L.hall.y, missed = [];
    const floor = (u, v) => { const { x, z } = place(s, u, v); return Math.abs(s.solids.floor(x, z, y, 0.1) - y) < 0.03; };
    for (let u = -80.03; u < 80; u += 0.4) {
      for (let v = L.v0 - 20.03; v < L.v1 + 20; v += 0.4) {
        if (Math.abs(u) < HALL + 0.2 && v > L.v0 - 0.2 && v < L.v1 + 0.2) continue; // in the hall
        const { x, z } = place(s, u, v), level = floor(u, v) && floor(u - 0.1, v) && floor(u + 0.1, v) && floor(u, v - 0.1) && floor(u, v + 0.1);
        if (level && !s.all.descent(x, y, z, 0)) missed.push(`${u.toFixed(1)} ${v.toFixed(1)}`); // not level: the roof over the stairs
      }
    }
    assert.deepEqual(missed, [], what);
  }
});

test('the camera knows the ceiling of a gallery', () => {
  for (const [code, exits, u] of [['AG8', PLACES[2][2], -35], ['KJ19', PLACES[1][2], 50]]) {
    const s = station(code, exits), v = local(s, s.all.way(s, 0, 0)[4])[1], { x, y, z } = place(s, u, v);
    const roof = s.all.view(x, y, z)?.roof;
    assert.ok(roof > y + 2.2 && roof < y + 2.65, `${code}: ${roof - y}`);
    assert.equal(s.rooms.place(x, z, y).outside, false);
  }
});

test('the guide leads through a far exit, from the train to a shop in the street and back', () => {
  for (const [code, exits, far] of [['AG8', PLACES[2][2], 'AG12'], ['KJ19', PLACES[0][2], 'KJ20'], ['KJ19', PLACES[1][2], 'KJ20']]) {
    const s = station(code, exits), [e] = s.exits, { network } = s.all, planner = new Planner(network), other = network.stations.find((q) => Object.values(q.codes).includes(far));
    // On the side of the street away from the station: straight on, the stairs of another station can open in the ground.
    const { tx, tz } = s.st, x = e.sx + Math.cos(e.out) * 6 - tz * e.side * 30, z = e.sz + Math.sin(e.out) * 6 + tx * e.side * 30, shop = { x, z, name: 'a shop' };
    const [here] = planner.routes({ station: other.id }, shop, { max: 1 }), [back] = planner.routes(shop, { station: other.id }, { max: 1 });
    const last = here.legs.findIndex((g) => g.part === 'out');
    assert.equal(here.legs[last].to.exit, 0, code);
    for (const platform of s.L.platforms.keys()) {
      const p = s.L.platforms[platform], from = place(s, -24, (p.a(-24) + p.b(-24)) / 2, s.st.y + 1.05);
      const arrived = ({ guide, player }) => guide.text === 'You have arrived at a shop' && Math.hypot(player.x - x, player.z - z) < 30 && Math.abs(player.y - terrain.at(player.x, player.z)) < 0.3;
      assert.deepEqual(led(s, { ...here, legs: here.legs.slice(last) }, from, arrived), { legs: 'out street', back: 0 }, code);
    }
    assert.deepEqual(led(s, back, { x, y: terrain.at(x, z), z }, ({ guide, travel }) => guide.leg.kind === 'wait' && travel.at?.on), { legs: 'street in', back: 0 }, code);
  }
});

test('where two exits share a gallery the guide leads out by the one of the route', () => {
  const [, code, exits] = PLACES[5], s = station(code, exits), { st, L } = s, mid = { x: st.x, z: st.z, name: st.name, station: st.id }, walk = { kind: 'walk', seconds: 60, metres: 60 };
  for (const [exit, e] of s.exits.entries()) {
    const foot = { ...mid, x: e.sx, z: e.sz, exit }, shop = { x: e.sx + Math.cos(e.out) * 40, z: e.sz + Math.sin(e.out) * 40, name: 'a shop' };
    const legs = [{ ...walk, part: 'out', from: mid, to: foot }, { ...walk, part: 'street', from: foot, to: shop }];
    // From a platform, and from the hall behind the gates.
    for (const from of [place(s, 22, (L.platforms[0].a(22) + L.platforms[0].b(22)) / 2, st.y + 1.05), place(s, -16.5, (L.v0 + L.v1) / 2)]) {
      let away = Infinity;
      const { back } = led(s, { from: mid, to: shop, end: shop, legs }, from, ({ guide, player }) => {
        away = Math.hypot(player.x - e.sx, player.z - e.sz);
        return guide.leg.part === 'street';
      });
      assert.ok(away < 3, `${e.name}: comes down ${away.toFixed(1)} m from its stairs`);
      assert.equal(back, 0, e.name);
    }
  }
});

// Where the middle of each board is that hangs in the hall: along the platform, up from the floor, across, and how wide it is.
const boards = (s, material) => hung(s, material).map((q) => {
  const [us, ys, vs] = [0, 1, 2].map((k) => q.map((p) => p[k])), mid = (l) => (Math.min(...l) + Math.max(...l)) / 2;
  return { u: mid(us), up: mid(ys) - s.L.hall.y, v: mid(vs), wide: Math.max(...vs) - Math.min(...vs) };
});

test('the sign of a far exit hangs behind the door of its gallery', () => {
  const [, code, exits] = PLACES[0], file = { boards: { D: { text: 'Exit D', back: '#111', w: 512, h: 96 } } };
  const own = built(code, (st) => (st.exits = exits.map((e) => (e.name === 'D' ? { ...e, board: 'D' } : e))), file), usual = station(code, exits);
  for (const [s, material] of [[usual, usual.inner.material], [own, own.own.material]]) {
    const v = local(s, s.all.way(s, 0, 0)[4])[1], all = boards(s, material).filter((q) => q.up > 2.2 && q.up < 3.3);
    for (const k of [-1, 1]) assert.ok(all.some((q) => Math.abs(q.u - HALL + 0.6 - k * 0.058) < 0.001 && Math.abs(q.v - v) < 0.1 && q.wide > 1.4), 'to be read from both sides');
    // None before the wall where the exit would be if the hall were longer.
    assert.ok(!all.some((q) => q.u > HALL), 'a sign outside the hall');
  }
});

test('two exits behind one door share its width for their signs', () => {
  const [, code, exits] = PLACES[5], s = station(code, exits), all = boards(s, s.inner.material).filter((q) => q.up > 2.2 && q.up < 3.3 && Math.abs(q.u + HALL - 0.6) < 0.06 && q.wide > 1);
  const at = [...new Set(all.map((q) => q.v.toFixed(2)))].map(Number).sort((a, b) => a - b), wide = Math.max(...all.map((q) => q.wide));
  assert.equal(at.length, 2, `signs at ${at}`);
  assert.ok(at[1] - at[0] >= wide && at[1] - at[0] + wide < EXIT + 0.2, `${at}, ${wide} wide`);
});

test('the ticket gates before a gallery beep like the others', () => {
  const s = station(...PLACES[0].slice(1)), v = local(s, s.all.way(s, 0, 0)[4])[1];
  assert.ok(passedGates(s, 18.6, v, 18.8, v) && passedGates(s, 18.8, v + 1, 18.6, v + 1));
  assert.ok(!passedGates(s, 18.6, v + 4, 18.8, v + 4) && !passedGates(s, 17, v, 17.4, v));
  // The usual exit E in the middle, on the side of lower numbers.
  const line = s.L.v0 + 2.3;
  assert.ok(passedGates(s, 0.5, line - 0.1, 0.5, line + 0.1) && !passedGates(s, 4, line - 0.1, 4, line + 0.1));
});

test('the planner lets people out where the stairs of a far exit really end', () => {
  for (const [, code, exits] of PLACES) {
    const s = station(code, exits), planner = new Planner(s.all.network);
    for (const [i, e] of s.exits.entries()) {
      const p = planner.exits[s.id][i];
      assert.ok(Math.hypot(p.x - e.sx, p.z - e.sz) < 5, `${code} ${e.name}: ${Math.hypot(p.x - e.sx, p.z - e.sz).toFixed(1)} m apart`);
    }
  }
});

// Those of one station that leave on the same side as another one, and what stops people on the way in or out by them.
function blocked(s) {
  const out = [];
  for (const [i, e] of s.exits.entries()) {
    if (!s.exits.some((other) => other !== e && other.side === e.side)) continue;
    const way = ways(s, i, 0), why = walk(s, way) ?? walk(s, [...way].reverse());
    if (why) out.push(`${e.name}: ${why}`);
  }
  return out;
}

test('where two exits leave on one side of a station, neither is in the way of the other', () => {
  for (const { kind, codes, exits = [] } of built('KJ35').all.network.stations) {
    if (kind !== 'under' && exits.some((a) => exits.some((b) => a !== b && a.side === b.side))) assert.deepEqual(blocked(built(Object.values(codes)[0])), [], Object.keys(codes).join());
  }
  // This is how it looks when they are too close: the railing of one bridge stands across the other.
  assert.notEqual(blocked(station('KJ19', [{ name: 'A', u: 17.5, side: 1, out: 3, dir: -1 }, { name: 'B', u: 21, side: 1, out: 3, dir: 1 }])).length, 0);
  assert.equal(blocked(station('KJ19', [{ name: 'A', u: 14, side: -1, out: 3, dir: -1 }, { name: 'B', u: 17.4, side: -1, out: 3, dir: 1 }])).length, 0);
});

test('where shared/stations.js says where the exits are, the arrow leads in and out by each of them', () => {
  for (const code of SITES.flatMap(({ exits = {} }) => Object.keys(exits))) {
    const s = built(code);
    if (s.kind !== 'under' && !s.passage) walked(s, code);
  }
});

test('the exits of the map stay where they are, at raised stations and on the ground', () => {
  for (const code of ['KJ35', 'AG12', 'KJ4']) {
    const s = built(code), L = stationLayout(s.st);
    assert.ok(s.exits.length > 0);
    for (const [i, e] of s.exits.entries()) {
      assert.equal(e.u, s.st.exits[i].u);
      assert.deepEqual(e.shape.start, [e.u, e.side > 0 ? L.v1 : L.v0], code);
    }
  }
});
