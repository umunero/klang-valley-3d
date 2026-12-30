// The raised stations of Pasar Seni and Merdeka, walked with the real guide, from every exit to every platform and back:
// the LRT Pasar Seni (KJ14) with exits D and E, and the LRT Plaza Rakyat (AG8 and SP8, one station with two platforms) with exit A.
// The exits are those of `shared/stations.js`, not made-up ones: when one of them is moved to a place where a column or a wall of
// the station is in the way, nobody can leave or enter any more, and one of these walks gets stuck.
// The two stations of the MRT (KG16, KG17) have ticket halls and are walked the same way in pasarseni-hall.test.js and
// merdeka-hall.test.js: in by every exit to the platform of both directions, and up again by both lifts and out by every exit. Between their
// halls and the street the picture goes dark for a moment, and here is where the camera stands after that. (At Bukit Bintang one walks
// straight through, see bukitbintang-walk.test.js.)
// Run: node --test tests/ways-out.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { exitsOf } from '../shared/stations.js';
import { toWorld } from '../shared/station.js';
import { Follow } from '../src/life/player.js';
import { know } from '../src/stations/index.js';
import merdeka from '../src/stations/merdeka.js';
import pasarseni from '../src/stations/pasarseni.js';
import { Planner } from '../src/transit/planner.js';
import { built, terrain } from './built.js';
import { led, play } from './walker.js';

know(pasarseni);
know(merdeka);

// What each station is: one code of it, and a station on each side of it on the same line, so that the guide needs every platform.
const STATIONS = [
  ['KJ14', 'LRT Pasar Seni', ['KJ13', 'KJ15']],
  ['AG8', 'LRT Plaza Rakyat (AG8, SP8)', ['AG7', 'AG9']],
];

// A place in the street across from an exit: 6 m beyond the foot of its stairs and 30 m to the side away from the station, so that the
// guide's "arrived" comes when people stand on the ground, and no other exit is nearer.
const spot = (s, e) => {
  const x = e.sx + Math.cos(e.out) * 6 - s.st.tz * e.side * 30, z = e.sz + Math.sin(e.out) * 6 + s.st.tx * e.side * 30;
  return { x, y: terrain.at(x, z), z, name: 'a shop' };
};
const place = (s, u, v, y) => { const [x, z] = toWorld(s.st, u, v); return { x, y, z }; };

for (const [code, what, far] of STATIONS) {
  const s = built(code), { network } = s.all, planner = new Planner(network);
  const other = (c) => network.stations.find((q) => Object.values(q.codes).includes(c));

  test(`${what}: the exits are those of the list of places`, () => {
    assert.deepEqual(s.exits.map((e) => e.name), exitsOf(s.st).map((e) => e.name));
    for (const [i, e] of s.exits.entries()) {
      const p = planner.exits[s.id][i];
      assert.ok(Math.hypot(p.x - e.sx, p.z - e.sz) < 5, `${e.name}: the guide lets people out ${Math.hypot(p.x - e.sx, p.z - e.sz).toFixed(1)} m from the stairs`);
    }
  });

  test(`${what}: with the guide from every exit to every platform`, () => {
    const reached = new Set();
    for (const [i, e] of s.exits.entries()) {
      const shop = spot(s, e);
      for (const code of far) {
        const route = planner.routes(shop, { station: other(code).id }, { max: 1 })[0];
        assert.equal(route.legs[0].to.exit, i, `${e.name}: the guide takes somebody to the exit nearest to them`);
        const done = ({ guide, travel }) => {
          if (guide.leg.kind !== 'wait' || !travel.at?.on) return false;
          reached.add(travel.at.platform);
          return true;
        };
        assert.deepEqual(led(s, route, shop, done), { legs: 'street in', back: 0 }, `in by ${e.name} for the train to ${code}`);
      }
    }
    assert.deepEqual([...reached].sort(), [...s.L.platforms.keys()], 'every platform was reached');
  });

  test(`${what}: with the guide from every platform to every exit`, () => {
    for (const [i, e] of s.exits.entries()) {
      const shop = spot(s, e);
      for (const code of far) {
        const route = planner.routes({ station: other(code).id }, shop, { max: 1 })[0], last = route.legs.findIndex((g) => g.part === 'out');
        assert.equal(route.legs[last].to.exit, i, `${e.name}: the guide leads to the exit nearest to the place`);
        for (const platform of s.L.platforms.keys()) {
          const p = s.L.platforms[platform], from = place(s, -24, (p.a(-24) + p.b(-24)) / 2, s.st.y + 1.05);
          const arrived = ({ guide, player }) => guide.text === 'You have arrived at a shop' && Math.hypot(player.x - shop.x, player.z - shop.z) < 30 && Math.abs(player.y - terrain.at(player.x, player.z)) < 0.3;
          assert.deepEqual(led(s, { ...route, legs: route.legs.slice(last) }, from, arrived), { legs: 'out street', back: 0 }, `out by ${e.name} from platform ${platform}`);
        }
      }
    }
  });
}

test('whoever comes out of a station below ground into the street sees it from above at once, not from below the ground', () => {
  for (const code of ['KG16', 'KG17']) {
    const s = built(code), { passage, solids, world, st } = s;
    s.exits.forEach((e, i) => {
      const game = play(passage.points[0], [], { world, terrain, stations: s.all, network: s.all.network, planner: new Planner(s.all.network) }), { player, travel } = game;
      const { camera } = (game.follow = new Follow(new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 100)));
      const high = () => {
        travel.update(1 / 30);
        game.follow.update(1 / 30, player.x, player.y, player.z, { solids, ...game.view });
        return camera.position.y - terrain.at(camera.position.x, camera.position.z);
      };
      world.underground = true;
      travel.room = s;
      for (let n = 0; n < 30; n++) assert.ok(high() < -4, `${st.name} ${e.name}: not in the station`);
      game.busy = true; // the screen is dark, on a slow device for a second and more
      travel.goUp(s, i);
      for (let n = 0; n < 45; n++) {
        const now = high();
        assert.ok(now > 1, `${st.name} ${e.name}: the camera is ${now.toFixed(1)} m over the street after ${(n / 30).toFixed(1)} s`);
      }
    });
  }
});
