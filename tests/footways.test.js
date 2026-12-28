// The ways in and out over the footbridges of the map (shared/footways.js). Run: node --test tests/footways.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { footwaysOf } from '../shared/footways.js';
import { toWorld } from '../shared/station.js';
import { lesson } from '../src/transit/lesson.js';
import { footways } from '../scripts/lib/footways.mjs';
import { buildBuildings } from '../src/world/buildings.js';
import { buildRoads } from '../src/world/roads.js';
import { tileAt } from './map.js';
import { by, network, planner, stations, terrain } from './place.js';
import { play } from './walker.js';

const beyond = ({ way }, metres) => { // a place in the street in front of the foot of the bridge
  const [a, b] = [way.at(-2), way.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { x: b[0] + ((b[0] - a[0]) / l) * metres, z: b[1] + ((b[1] - a[1]) / l) * metres, name: 'a shop' };
};
const wallsOf = (tx, tz) => {
  const walls = [];
  for (const build of [buildRoads, buildBuildings]) build(tileAt(tx, tz), terrain, 2, walls);
  return walls;
};
const some = network.stations.filter((st) => st.footways.length);

test('the list still fits the map: after a change of footbridges or doors run npm run data:footways', () => {
  assert.deepEqual(footways(), network.stations.flatMap(footwaysOf));
  assert.deepEqual(some.map((st) => st.name).sort(), ['Maharajalela', 'Pasar Seni', 'Sentul', 'Subang Jaya', 'Titiwangsa']);
});

test('to a shop at the foot of such a bridge the planner leads over it, in and out, and the lesson says so', () => {
  for (const st of some) {
    const far = by({ Maharajalela: 'MR6', Titiwangsa: 'MR8', 'Pasar Seni': 'KJ20' }[st.name] ?? 'KJ14').id;
    let over = 0;
    for (const f of st.footways) {
      const shop = beyond(f, 8), [out] = planner.routes({ station: far }, shop, { max: 1, trains: true }), [back] = planner.routes(shop, { station: far }, { max: 1, trains: true });
      const left = out.legs.find((g) => g.part === 'out').to, into = back.legs.find((g) => g.part === 'in').from;
      assert.equal(!!left.bridge, !!into.bridge, st.name);
      if (!left.bridge) continue;
      over++;
      assert.ok(left.exit >= st.exits.length && planner.exits[st.id][left.exit].way, st.name);
      const said = lesson(network, out).steps.at(-1), [first] = lesson(network, back).steps;
      assert.match(said.text.join(' '), left.through ? /Go to exit E .* go on over the footbridge/ : /Follow the sign Jejantas, that means footbridge/);
      assert.equal(said.exit, undefined);
      assert.match(first.text.join(' '), /Go in at (exit E and )?the footbridge/);
    }
    assert.ok(over, `${st.name}: never`);
  }
});

test('such a way leads from the street through its door and past the ticket machine to every platform', () => {
  for (const st of some) {
    const s = stations.list[st.id], y = st.y + s.L.hall.y;
    stations.need(s);
    for (const [k, f] of st.footways.entries()) {
      const i = s.exits.length + k, [x, z] = toWorld(st, f.u, f.side > 0 ? s.L.v1 : s.L.v0), last = f.way.length - 1;
      for (const platform of s.L.platforms.keys()) {
        const way = stations.way(s, i, platform), paid = stations.wayIn(s, i, platform), door = way[last];
        assert.ok(way[0].low && !way[1].low && Math.abs(way[0].y - terrain.at(way[0].x, way[0].z)) < 0.3, st.name);
        assert.ok(Math.hypot(door.x - x, door.z - z) < 0.5 && Math.abs(door.y - y) < 0.15, `${st.name}: ${door.y - y}`);
        assert.deepEqual(paid.flatMap((p, n) => (p.tickets ? [n] : [])), [last + 1]);
        assert.equal(way.at(-1).y > y, true);
      }
      const { x: a, y: b, z: c } = stations.approach(s, i)[1];
      assert.ok(stations.onFootway(s, a, b, c) >= s.exits.length && stations.onFootway(s, a, b, c, i) === i, st.name);
      assert.equal(stations.onFootway(s, a, b - 4, c), -1, `${st.name}: below it`);
    }
  }
});

test('who is on the bridge is led on to the door, also on a long low ramp, and not back to its foot', () => {
  for (const st of some) {
    const s = stations.list[st.id], mid = { x: st.x, z: st.z, name: st.name, station: st.id }, { line, d } = s.edges.find((e) => e.stops.length).stops[0], walk = { kind: 'walk', seconds: 60, metres: 60 };
    stations.need(s);
    for (const k of st.footways.keys()) {
      const from = planner.exitSpot(st, s.exits.length + k), way = stations.approach(s, from.exit), train = { line: line.index, d, towards: '' };
      const legs = [{ ...walk, part: 'in', from, to: mid }, { ...train, kind: 'wait', seconds: 60, station: st.id }, { ...train, kind: 'ride', seconds: 60, stations: [st.id, st.id] }];
      const game = play(way[0]), { guide, player } = game;
      guide.start({ from: mid, to: mid, end: mid, legs });
      assert.equal(guide.exitName(from), st.name === 'Pasar Seni' ? 'exit E and the footbridge' : 'the footbridge');
      for (let i = 1; i < way.length; i++) for (let t = 0.1; t < 1; t += 0.1) {
        const [a, b] = [way[i - 1], way[i]], x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, up = (p) => p.y - terrain.at(p.x, p.z);
        player.place(x, terrain.at(x, z) + up(a) + (up(b) - up(a)) * t, z, 0);
        guide.update(1 / 30);
        const { target } = guide, at = way.findIndex((p) => Math.hypot(p.x - target.x, p.z - target.z) < 0.01);
        assert.ok(at < 0 ? i === way.length - 1 : at >= i, `${st.name}, bridge ${k}: at piece ${i} back to ${at}`);
      }
    }
  }
});

test('no house and no rail stands across such a way, also where it leads through a building', () => {
  for (const st of network.stations) for (const { way } of st.footways) for (let i = 1; i < way.length; i++) {
    const [[ax, az, ah], [bx, bz, bh]] = [way[i - 1], way[i]], y = terrain.at((ax + bx) / 2, (az + bz) / 2) + (ah + bh) / 2;
    for (const tx of new Set([ax, bx].map((v) => Math.floor(v / 1000)))) for (const tz of new Set([az, bz].map((v) => Math.floor(v / 1000)))) {
      const walls = wallsOf(tx, tz);
      for (let k = 0; k < walls.length; k += 6) {
        const [px, pz, qx, qz] = [walls[k] + tx * 1000, walls[k + 1] + tz * 1000, walls[k + 2] + tx * 1000, walls[k + 3] + tz * 1000], half = Math.abs(terrain.at(ax, az) + ah - terrain.at(bx, bz) - bh) / 2;
        if (walls[k + 4] > y + half + 0.8 || walls[k + 5] < y + half + 0.5) continue;
        const turn = (x0, z0, x1, z1, x, z) => (x1 - x0) * (z - z0) - (z1 - z0) * (x - x0);
        const across = turn(ax, az, bx, bz, px, pz) * turn(ax, az, bx, bz, qx, qz) < 0 && turn(px, pz, qx, qz, ax, az) * turn(px, pz, qx, qz, bx, bz) < 0;
        assert.ok(!across, `${st.name}: a wall from ${px.toFixed(1)}, ${pz.toFixed(1)} to ${qx.toFixed(1)}, ${qz.toFixed(1)}`);
      }
    }
  }
});
