// Inside the trains: where the seats are, sitting down, walking round the poles, and what happens at the end of a line.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { turnTo } from '../src/core/math.js';
import { Follow, Player } from '../src/life/player.js';
import { DECK, LOOKS, buildCar, familyOf, holdsOf, kindsOf, layoutOf, seatsOf, waysOf } from '../src/transit/cars.js';
import { Guide } from '../src/transit/guide.js';
import { DOORWAYS, Network } from '../src/transit/network.js';
import { Planner } from '../src/transit/planner.js';
import { Trains } from '../src/transit/trains.js';
import { Ride, Travel } from '../src/transit/travel.js';

const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url)))));
for (const line of network.lines) line.family = familyOf(line.id);
// Every line with every kind of train it has: k is the number of the first train of this kind.
const trains = network.lines.flatMap((line) => kindsOf(line.family).map((kind, k) => ({ line, k, look: LOOKS[kind], name: k ? `${line.id}, newer train` : line.id })));

// The player in a car of a train, without anything to draw.
function ride(line, car, x, z, k = 0) {
  const game = {
    network, trains: { car: Trains.prototype.car }, hints: [], world: { underground: false }, camera: { position: { x: 0, y: 0, z: 0 } },
    player: { turn: 0, sit: 0, stride: 0, step: 0, gait: Player.prototype.gait }, follow: { first: false, yaw: 0, now: 2, update() {}, sees: Follow.prototype.sees },
    input: { look: { x: 0, y: 0 }, move: () => ({ x: 0, y: 0 }), holds: () => false, hit: () => false },
    hint(key, text, run) { this.hints.push({ key, text, run }); },
  };
  const r = new Ride((game.travel = { game, inside: 0 }), line, k, 0, 0);
  Object.assign(r, { car, x, z });
  return r;
}

test('every seat is between two doors, and there is room for one person on it', (t) => {
  for (const { line, look, name } of trains) {
    for (const end of [false, true]) {
      const seats = seatsOf(line, end, look), { doors, cuts } = layoutOf(line, end);
      t.diagnostic(`${name}${end ? ' at the end' : ''}: ${seats.length} seats, ${doors.length} doors on each side`);
      assert.ok(seats.length >= 20);
      for (const { x, z } of seats) {
        assert.ok(x > cuts[0] + 0.3 && x < cuts.at(-1) - 0.3, 'inside the car');
        assert.ok(Math.abs(z) < line.width / 2 - 0.36 && Math.abs(z) > 0.5, 'between the wall and the aisle');
        assert.ok(doors.every((d) => Math.abs(d - x) > 1), 'not in a doorway');
        assert.ok(seats.every((o) => (o.x === x && o.z === z) || Math.hypot(o.x - x, o.z - z) > 0.44), 'room for one person');
        assert.ok(seats.some((o) => Math.abs(o.x - x) < 1e-9 && Math.abs(o.z + z) < 1e-9), 'both sides are alike');
      }
    }
  }
});

test('the seats along the walls look across the car, those of KLIA Transit along it', () => {
  for (const { line, look, name } of trains) {
    for (const { x, z, face } of [...seatsOf(line, false, look), ...seatsOf(line, true, look)]) {
      if (line.family === 'KT') assert.ok(Math.abs(Math.abs(Math.cos(face)) - 1) < 1e-9, name);
      else assert.ok(Math.abs(Math.sin(face) + Math.sign(z)) < 1e-9, `${name}: the seat at ${x.toFixed(1)}, ${z.toFixed(1)} looks away from the wall`);
    }
  }
});

test('the player sits down on a seat, wherever that is offered', () => {
  for (const { line, k, look, name } of trains) {
    for (const car of new Set([0, Math.floor(line.cars / 2), line.cars - 1])) {
      const first = car === 0, end = first || car === line.cars - 1, turn = first ? -1 : 1;
      const real = seatsOf(line, end, look).map((s) => ({ x: s.x * turn, z: s.z * turn, face: s.face + (first ? Math.PI : 0) })); // the first car has its nose the other way
      let offered = 0;
      for (let x = -line.carLen / 2; x <= line.carLen / 2; x += 0.13) {
        // Beside the aisle on the side where they stand, in the middle of it on the side where they look to.
        for (const [z, face, side] of [[-0.7, 0, -1], [0.5, 0, 1], [0.5, -1.5, 1], [0.1, 0, 0], [0.1, 3, 0], [0.1, 1.4, 1], [0.1, -1.7, -1]]) {
          const r = ride(line, car, x, z, k);
          r.face = face;
          const seat = r.seat();
          if (!side) assert.equal(seat, null, 'nothing in the middle of the car for somebody who looks along it');
          if (!seat) continue;
          offered++;
          assert.ok(real.some((s) => Math.hypot(s.x - seat.x, s.z - seat.z) < 1e-9 && Math.abs(turnTo(s.face, seat.face)) < 1e-9), `${name}: on a seat, and the way it looks`);
          assert.ok(Math.abs(seat.x - x) < 0.54, `${name}: beside the player, not ${Math.abs(seat.x - x).toFixed(2)} m away`);
          assert.equal(Math.sign(seat.z), side, 'on this side');
        }
      }
      assert.ok(offered > 100, `${name}, car ${car}: ${offered}`);
    }
  }
});

test('sitting down and standing up again', () => {
  const line = network.lines.find((l) => l.id === 'KJ');
  const r = ride(line, 1, 2.4, 0.4), { game } = r;
  const press = () => {
    game.hints.length = 0;
    r.hints({ stop: null, left: 5, next: line.stops[0][3] });
    game.hints[0].run();
    return game.hints[0].text;
  };
  assert.equal(press(), 'Sit down');
  const { x, z, face } = r.sitting;
  r.x = 0; // the seat stays where it is
  r.seat();
  assert.deepEqual(r.sitting, { x, z, face });
  assert.equal(press(), 'Stand up');
  assert.equal(r.sitting, null);
});

test('with the guide on, getting off is offered as too early at every stop before the right one, also right after getting on', () => {
  const planner = new Planner(network), id = (name) => network.stations.find((st) => st.codes.KJ && st.name === name).id;
  const [route] = planner.routes({ station: id('Masjid Jamek') }, { station: id('Bangsar') }), k = route.legs.findIndex((g) => g.kind === 'ride');
  const { line: index, d, stations } = route.legs[k], line = network.lines[index], r = ride(line, 1, 0, 0), { game } = r, guide = (game.guide = new Guide(game, planner));
  Object.assign(game.player, { x: 0, y: 0, z: 0 });
  const offers = () => line.stops[d].filter((q) => stations.includes(q.station.id)).map((stop) => {
    game.hints.length = 0;
    r.hints({ stop, d, left: 5, doors: 1 });
    return game.hints[0].text;
  });
  const names = stations.map((i) => network.stations[i].name);
  assert.deepEqual([names.length, names[0], names.at(-1)], [4, 'Masjid Jamek', 'Bangsar']);
  assert.deepEqual(offers(), names.map((name) => `Get off at ${name}`), 'without a trip');
  guide.start(route);
  // In the first picture after getting on, the guide still says to wait.
  for (const i of [k - 1, k]) {
    guide.index = i;
    assert.deepEqual(offers(), names.map((name) => (name === 'Bangsar' ? 'Get off at Bangsar' : `Get off too early, at ${name}`)), route.legs[i].kind);
  }
  guide.arrive();
  assert.deepEqual(offers(), names.map((name) => `Get off at ${name}`), 'the trip is over, and they ride on');
});

test('whoever sits is seen from inside the same car, or from the way into the next one', () => {
  for (const { line, k, name } of trains) {
    const half = line.carLen / 2;
    for (const car of [0, 1, line.cars - 1]) {
      for (let x = -half; x < half; x += 0.3) {
        for (const z of [-0.5, 0.5]) {
          for (const yaw of [0, 1.6, 3.1, 4.7]) {
            const r = ride(line, car, x, z, k), seat = r.seat();
            if (!seat) continue;
            r.game.follow.yaw = yaw;
            r.sit(seat);
            const eye = r.sitting.x - Math.cos(r.aim) * 2.3; // the camera is behind the player
            // Two seats side by side at the end of a car look to the next one. see() keeps the camera in the middle there, where the way is.
            const next = eye > 0 ? car < line.cars - 1 : car > 0, limit = line.family === 'KT' && next ? half + 0.75 : half - 0.3;
            assert.ok(Math.abs(eye) < limit, `${name}, car ${car}: seat at ${seat.x.toFixed(1)}, seen from ${eye.toFixed(1)} of ${half.toFixed(1)}`);
          }
        }
      }
    }
  }
});

test('the player gets all the way to the seat, turns to where it looks, and gets back to the aisle', () => {
  for (const { line, k, name } of trains) {
    for (const rate of [60, 20]) {
      const go = (r, seconds) => {
        for (let i = 0; i < seconds * rate; i++) {
          network.clock += 1 / rate;
          r.update(1 / rate);
        }
      };
      for (const z of [0.5, -0.5]) {
        const r = ride(line, 1, 0, z, k);
        while (!r.seat()) r.x += 0.1;
        r.sit(r.seat());
        const seat = { ...r.sitting };
        go(r, 1.5);
        assert.ok(Math.abs(r.z - seat.z) < 0.02 && Math.abs(r.x - seat.x) < 0.02, `${name}: ${(r.z - seat.z).toFixed(2)} m beside the seat`);
        assert.ok(Math.abs(turnTo(r.face, seat.face)) < 0.02, `${name}: looks where the seat looks`);
        r.sitting = null;
        go(r, 1);
        assert.ok(Math.abs(r.z) <= r.room(r.x, r.z) + 0.01, `${name}: stands in the aisle`);
      }
    }
  }
});

// Where something solid of a car is cut at a height: the points at which the edges of its triangles go through it, [x, z, x, z, ...].
function cut({ pos, idx }, y) {
  const at = [];
  for (let t = 0; t < idx.length; t += 3) {
    for (let e = 0; e < 3; e++) {
      const i = idx[t + e] * 3, j = idx[t + ((e + 1) % 3)] * 3, p = pos[i + 1] - y, q = pos[j + 1] - y;
      if (p > 0 !== q > 0) at.push(pos[i] + ((pos[j] - pos[i]) * p) / (p - q), pos[i + 2] + ((pos[j + 2] - pos[i + 2]) * p) / (p - q));
    }
  }
  return at;
}

test('the straps and poles that a hand goes for are where the car has them', () => {
  for (const { line, look, name } of trains) {
    for (const end of [false, true]) {
      const { solid } = buildCar({ len: line.carLen, width: line.width, doors: DOORWAYS[line.id], look, end }), { pos } = solid, { straps, high, poles, middle, rail } = holdsOf(line, end, look), where = `${name}, ${end ? 'end' : 'middle'}`;
      const near = (x, y, z, r, up) => { for (let i = 0; i < pos.length; i += 3) if (Math.hypot(pos[i] - x, pos[i + 2] - z) < r && Math.abs(pos[i + 1] - y) < up) return true; return false; };
      assert.equal(straps.length > 0, look.room.strap !== 'none', where);
      for (const x of straps) for (const z of [-rail, rail]) assert.ok(near(x, DECK + high, z, 0.07, 0.016) && !near(x, DECK + high - 0.06, z, 0.07, 0.04), `${where}: the lower end of a strap at ${x.toFixed(2)}, ${z.toFixed(2)}`);
      // At the height of a hand there is a round tube, all round the place.
      const at = cut(solid, DECK + 1.3);
      for (let i = 0; i < poles.length; i += 2) {
        const reach = middle.includes(poles[i]) && !poles[i + 1] ? 0.2 : 0.045, ways = new Set(); // the poles in the aisle have several bars
        for (let n = 0; n < at.length; n += 2) { const dx = at[n] - poles[i], dz = at[n + 1] - poles[i + 1]; if (Math.hypot(dx, dz) < reach) ways.add(Math.floor((Math.atan2(dz, dx) / Math.PI) * 2 + 2)); }
        assert.ok(ways.size >= 4, `${where}: a pole at ${poles[i].toFixed(2)}, ${poles[i + 1].toFixed(2)}`);
      }
      assert.ok(poles.length >= DOORWAYS[line.id] * 8, where);
    }
  }
});

test('the avatar is told where the nearest strap and the nearest pole are, seen from the body', () => {
  for (const { line, k, look, name } of trains) {
    for (const car of [0, 1, line.cars - 1]) {
      const { straps, high, poles, rail: far } = holdsOf(line, car !== 1, look), at = straps.map((x) => (car ? x : -x)); // the first car has its nose the other way
      for (const [x, z, face] of [[0.3, 0.2, 0], [1.1, -0.3, 1.3], [-2.2, 0.4, 3], [2.7, -0.1, -2]]) {
        const r = ride(line, car, x, z, k), { player } = r.game, c = Math.cos(face), s = Math.sin(face), back = (ahead, right) => [x + ahead * c - right * s, z + ahead * s + right * c];
        r.face = face;
        r.reach(player);
        const rail = back(player.railX, player.railZ), pole = back(player.poleX, player.poleZ), where = `${name}, car ${car}, at ${x}, ${z}`;
        assert.ok(Math.hypot(rail[0] - x, rail[1] - (z < 0 ? -far : far)) < 1e-9, where);
        assert.equal(look.room.rail ? far < line.width / 2 : far > 50, true, `${where}: a car without rails has none in reach`);
        const turn = car ? 1 : -1;
        assert.ok(poles.some((p, i) => i % 2 === 0 && Math.hypot(p * turn - pole[0], poles[i + 1] * turn - pole[1]) < 1e-9), `${where}: no pole at ${pole}`);
        if (!straps.length) continue;
        const strap = back(player.strapX, player.strapZ), least = Math.min(...at.map((q) => Math.abs(q - x)));
        assert.ok(Math.abs(Math.abs(strap[0] - x) - least) < 1e-9 && at.some((q) => Math.abs(q - strap[0]) < 1e-9) && Math.abs(strap[1] - rail[1]) < 1e-9 && player.strapY === high, `${where}: no strap at ${strap}`);
      }
    }
  }
});

test('whoever walks straight along the aisle goes round the poles in it, and so does the camera behind', (t) => {
  for (const { line, k, look, name } of trains) {
    for (const [rate, run, car] of [[60, false, 1], [20, false, 1], [60, true, 1], [20, true, 1], [30, false, 0], [30, false, line.cars - 1]]) {
      const end = car !== 1, last = car === line.cars - 1, half = line.carLen / 2, r = ride(line, car, last ? -half + 0.4 : half - 0.4, 0, k), { game } = r, { follow, input } = game, eye = game.camera.position;
      const poles = waysOf(line, end, look).poles.map((x) => (car ? x : -x)), way = last ? 1 : -1; // along the car, away from the next one in the last car
      if (!end) r.x = half - 0.4;
      r.aim = null;
      input.move = () => ({ x: 0, y: 1 });
      input.holds = (key) => run && key === 'run';
      follow.update = (dt, x, y, z) => { eye.x = x + Math.sin(follow.yaw) * 2.3; eye.z = z + Math.cos(follow.yaw) * 2.3; };
      const aim = () => { const { c, s } = game.trains.car(line, r.now, r.car, {}); follow.yaw = Math.atan2(-c * way, -s * way); };
      let [least, seen, time] = [Infinity, Infinity, 0];
      const goal = end ? half - look.nose - 0.6 : half - 0.4; // before the desk of the end car, or at the other end of a middle one
      for (; time < 40 && r.x * way < goal && r.car === car; time += 1 / rate) {
        aim();
        r.update(1 / rate);
        const q = game.trains.car(line, r.now, r.car, {}), dx = eye.x - q.x, dz = eye.z - q.z, [ex, ez] = [dx * q.c + dz * q.s, dz * q.c - dx * q.s];
        for (const p of poles) { least = Math.min(least, Math.hypot(r.x - p, r.z)); if (time > 0.5) seen = Math.min(seen, Math.hypot(ex - p, ez)); }
        assert.ok(Math.abs(r.z) <= r.room(r.x, r.z) + 0.03, `${name}: ${r.z.toFixed(2)} beside the aisle at ${r.x.toFixed(2)}`);
      }
      const where = `${name}, car ${car}, ${rate} pictures a second${run ? ', running' : ''}`, straight = (line.carLen - (end ? look.nose + 0.2 : 0)) / (run ? 3.4 : 1.7);
      assert.ok(time < straight * 1.35 + 0.6, `${where}: ${time.toFixed(1)} s for the car, ${straight.toFixed(1)} s without poles`);
      if (!poles.length) continue;
      assert.ok(least > 0.18, `${where}: ${least.toFixed(2)} m beside a pole`);
      assert.ok(seen > 0.2, `${where}: the camera is ${seen.toFixed(2)} m beside a pole`);
      if (rate === 60 && !run) t.diagnostic(`${name}: a person ${least.toFixed(2)} m and the camera ${seen.toFixed(2)} m beside the poles, ${time.toFixed(1)} s instead of ${straight.toFixed(1)}`);
    }
  }
});

test('whoever stays seated at the end of the line stays there when the train goes back', () => {
  for (const line of network.lines) {
    network.clock = 20000;
    // The train that gets to its last stop next.
    const left = (k) => { const t = network.train(line, k, {}), stops = line.stops[t.d]; return stops.length - (t.stop ?? t.next).i; };
    const k = Array.from({ length: line.count }, (_, i) => i).sort((a, b) => left(a) - left(b))[0];
    const r = ride(line, 1, 0, 0.5, k), { player } = r.game;
    while (!r.seat()) r.x += 0.1;
    r.sit(r.seat());
    let turned = 0, was = null, moved = 0, spun = 0;
    for (let i = 0; i < 60000 && turned < 60; i++) {
      network.clock += 0.05;
      const d = r.now.d, { car } = r;
      r.update(0.05);
      if (r.now.d !== d) {
        turned = 1;
        assert.equal(r.car, line.cars - 1 - car);
      } else if (turned) turned++;
      if (turned) [moved, spun] = [Math.max(moved, Math.hypot(player.x - was[0], player.z - was[1])), Math.max(spun, Math.abs(turnTo(player.turn, was[2])))];
      else was = [player.x, player.z, player.turn];
    }
    assert.equal(turned, 60, `${line.id} turned round`);
    assert.ok(moved < 0.05, `${line.id}: the player moved ${moved.toFixed(2)} m on the seat`);
    assert.ok(spun < 0.05, `${line.id}: the player turned round on the seat`);
  }
});

test('at the end of a line', () => {
  const { bound } = Travel.prototype;
  for (const line of network.lines) {
    for (const d of [0, 1]) {
      const stops = line.stops[d], path = line.paths[d];
      assert.equal(bound({ line, stop: stops[1] }), line.ends[d], 'on the way: to the end');
      assert.equal(bound({ line, stop: stops.at(-1) }), line.ends[1 - d], 'at the end: back to the other one');
      // A train that stands there is longer than the way in front of it. It is in the tunnel as a whole, or not at all.
      for (const [at, out] of [[0, -60], [path.length, path.length + 60]]) assert.equal(path.isDeep(out), path.isDeep(at), `${line.id}`);
    }
  }
});
