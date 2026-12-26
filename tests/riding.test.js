// Inside the trains: where the seats are, sitting down, and what happens at the end of a line.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { Follow, Player } from '../src/life/player.js';
import { DECK, LOOKS, RAIL, buildCar, familyOf, holdsOf, layoutOf, seatsOf } from '../src/transit/cars.js';
import { Guide } from '../src/transit/guide.js';
import { DOORWAYS, Network } from '../src/transit/network.js';
import { Planner } from '../src/transit/planner.js';
import { Trains } from '../src/transit/trains.js';
import { Ride, Travel } from '../src/transit/travel.js';

const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url)))));
for (const line of network.lines) line.family = familyOf(line.id);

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

test('every seat is between two doors', (t) => {
  for (const line of network.lines) {
    for (const end of [false, true]) {
      const seats = seatsOf(line, end), { doors, cuts } = layoutOf(line, end);
      t.diagnostic(`${line.id}${end ? ' at the end' : ''}: ${seats.length * 2} seats, ${doors.length} doors on each side`);
      assert.ok(seats.length >= 10);
      seats.forEach((x, i) => {
        assert.ok(x > cuts[0] + 0.3 && x < cuts.at(-1) - 0.3, 'inside the car');
        assert.ok(doors.every((d) => Math.abs(d - x) > 1), 'not in a doorway');
        if (i) assert.ok(x - seats[i - 1] > 0.44, 'room for one person');
      });
    }
  }
});

test('the player sits down on a seat, wherever that is offered', () => {
  for (const line of network.lines) {
    for (const car of new Set([0, Math.floor(line.cars / 2), line.cars - 1])) {
      const first = car === 0, end = first || car === line.cars - 1;
      const real = seatsOf(line, end).map((x) => (first ? -x : x)); // the first car has its nose the other way
      let offered = 0;
      for (let x = -line.carLen / 2; x <= line.carLen / 2; x += 0.13) {
        for (const z of [-0.7, 0.1, 0.5]) {
          const seat = ride(line, car, x, z).seat();
          if (z === 0.1) assert.equal(seat, null, 'nothing in the middle of the car');
          if (!seat) continue;
          offered++;
          assert.ok(real.some((s) => Math.abs(s - seat.x) < 1e-9), 'on a seat');
          assert.ok(Math.abs(seat.x - x) < 0.45, `beside the player, not ${Math.abs(seat.x - x).toFixed(2)} m away`);
          assert.equal(Math.sign(seat.z), Math.sign(z), 'on this side');
        }
      }
      assert.ok(offered > 40, `${line.id}, car ${car}: ${offered}`);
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
  const { x, z } = r.sitting;
  r.x = 0; // the seat stays where it is
  r.seat();
  assert.deepEqual(r.sitting, { x, z });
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

test('whoever sits is seen from inside the same car', () => {
  for (const line of network.lines) {
    const half = line.carLen / 2;
    for (const car of [0, 1, line.cars - 1]) {
      for (let x = -half; x < half; x += 0.3) {
        for (const z of [-0.5, 0.5]) {
          for (const yaw of [0, 1.6, 3.1, 4.7]) {
            const r = ride(line, car, x, z), seat = r.seat();
            if (!seat) continue;
            r.game.follow.yaw = yaw;
            r.sit(seat);
            const eye = r.sitting.x - Math.cos(r.aim) * 2.3; // the camera is behind the player
            assert.ok(Math.abs(eye) < half - 0.3, `${line.id}, car ${car}: seat at ${seat.x.toFixed(1)}, seen from ${eye.toFixed(1)} of ${half.toFixed(1)}`);
          }
        }
      }
    }
  }
});

test('the player gets all the way to the seat, and back to the aisle', () => {
  for (const line of network.lines) {
    for (const rate of [60, 20]) {
      const go = (r, seconds) => {
        for (let i = 0; i < seconds * rate; i++) {
          network.clock += 1 / rate;
          r.update(1 / rate);
        }
      };
      for (const z of [0.5, -0.5]) {
        const r = ride(line, 1, 0, z);
        while (!r.seat()) r.x += 0.1;
        r.sit(r.seat());
        const seat = { ...r.sitting };
        go(r, 1.5);
        assert.ok(Math.abs(r.z - seat.z) < 0.02 && Math.abs(r.x - seat.x) < 0.02, `${line.id}: ${(r.z - seat.z).toFixed(2)} m beside the seat`);
        r.sitting = null;
        go(r, 1);
        assert.ok(Math.abs(r.z) <= r.room(r.x, r.z) + 0.01, `${line.id}: stands in the aisle`);
      }
    }
  }
});

test('the straps and poles that a hand goes for are where the car has them', () => {
  for (const line of network.lines) {
    for (const end of [false, true]) {
      const { pos } = buildCar({ len: line.carLen, width: line.width, doors: DOORWAYS[line.id], look: LOOKS[line.family], end }).solid, { straps, high, poles } = holdsOf(line, end), where = `${line.id}, ${end ? 'end' : 'middle'}`;
      const near = (x, y, z, r, up) => { for (let i = 0; i < pos.length; i += 3) if (Math.hypot(pos[i] - x, pos[i + 2] - z) < r && Math.abs(pos[i + 1] - y) < up) return true; return false; };
      assert.equal(straps.length > 0, LOOKS[line.family].strap !== 'none', where);
      for (const x of straps) for (const z of [-RAIL, RAIL]) assert.ok(near(x, DECK + high, z, 0.07, 0.016) && !near(x, DECK + high - 0.06, z, 0.07, 0.04), `${where}: the lower end of a strap at ${x.toFixed(2)}, ${z}`);
      for (let i = 0; i < poles.length; i += 2) assert.ok(near(poles[i], DECK, poles[i + 1], 0.07, 0.01), `${where}: a pole at ${poles[i].toFixed(2)}, ${poles[i + 1].toFixed(2)}`);
      assert.ok(poles.length >= DOORWAYS[line.id] * 8, where);
    }
  }
});

test('the avatar is told where the nearest strap and the nearest pole are, seen from the body', () => {
  for (const line of network.lines) {
    for (const car of [0, 1, line.cars - 1]) {
      const { straps, high, poles } = holdsOf(line, car !== 1), at = straps.map((x) => (car ? x : -x)); // the first car has its nose the other way
      for (const [x, z, face] of [[0.3, 0.2, 0], [1.1, -0.3, 1.3], [-2.2, 0.4, 3], [2.7, -0.1, -2]]) {
        const r = ride(line, car, x, z), { player } = r.game, c = Math.cos(face), s = Math.sin(face), back = (ahead, right) => [x + ahead * c - right * s, z + ahead * s + right * c];
        r.face = face;
        r.reach(player);
        const rail = back(player.railX, player.railZ), pole = back(player.poleX, player.poleZ), where = `${line.id}, car ${car}, at ${x}, ${z}`;
        assert.ok(Math.hypot(rail[0] - x, rail[1] - (z < 0 ? -RAIL : RAIL)) < 1e-9, where);
        assert.ok(poles.some((p, i) => i % 2 === 0 && Math.hypot(p - pole[0], poles[i + 1] - pole[1]) < 1e-9), `${where}: no pole at ${pole}`);
        if (!straps.length) continue;
        const strap = back(player.strapX, player.strapZ), least = Math.min(...at.map((q) => Math.abs(q - x)));
        assert.ok(Math.abs(Math.abs(strap[0] - x) - least) < 1e-9 && at.some((q) => Math.abs(q - strap[0]) < 1e-9) && Math.abs(strap[1] - rail[1]) < 1e-9 && player.strapY === high, `${where}: no strap at ${strap}`);
      }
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
    let turned = 0, was = null, moved = 0;
    for (let i = 0; i < 60000 && turned < 60; i++) {
      network.clock += 0.05;
      const d = r.now.d, { car } = r;
      r.update(0.05);
      if (r.now.d !== d) {
        turned = 1;
        assert.equal(r.car, line.cars - 1 - car);
      } else if (turned) turned++;
      if (turned) moved = Math.max(moved, Math.hypot(player.x - was[0], player.z - was[1]));
      else was = [player.x, player.z];
    }
    assert.equal(turned, 60, `${line.id} turned round`);
    assert.ok(moved < 0.05, `${line.id}: the player moved ${moved.toFixed(2)} m on the seat`);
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
