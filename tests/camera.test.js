// The camera behind the player: it never stands in or behind a wall, and never so near to one that the picture begins
// behind it and shows what is on the other side. Run: node --test tests/camera.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { Follow } from '../src/life/player.js';
import { Solids } from '../src/world/solids.js';

// Where the picture begins in front of the camera (see city.js), and how far away its corners are there on a wide screen.
const NEAR = 0.12, half = Math.tan(Math.PI / 6), CORNER = NEAR * Math.hypot(1, half, (half * 21) / 9);
const BODY = 0.32; // so near a player can come to a wall

// The player stands at 0, 0. walls: x0, z0, x1, z1.
function room(...walls) {
  const world = { tiles: new Map(), underground: true }, solids = (world.solids = new Solids(world));
  solids.add(0, 0, 50, walls.flatMap((w) => [...w, -1, 6]));
  return solids;
}

const farFrom = ([ax, az, bx, bz], x, z) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};

const PLACES = {
  'beside a long wall': [[BODY, -30, BODY, 30]],
  'in a corner': [[BODY, -30, BODY, BODY], [-30, BODY, BODY, BODY]],
  'in a narrow corridor': [[0.5, -30, 0.5, 30], [-0.5, -30, -0.5, 30]],
  'at the end of a wall': [[BODY, -30, BODY, 0]],
  'at the corner of a house': [[BODY, -30, BODY, 0.2], [BODY, 0.2, 30, 0.2]],
};

for (const [name, walls] of Object.entries(PLACES)) {
  test(`the camera does not look through a wall ${name}`, () => {
    const solids = room(...walls), camera = new THREE.PerspectiveCamera(), bad = [];
    for (const far of [4.6, 2.2]) {
      for (const pitch of [-0.6, -0.1, 0.3]) {
        for (let a = 0; a < 360; a += 3) {
          const follow = new Follow(camera);
          Object.assign(follow, { yaw: (a * Math.PI) / 180, pitch, far, now: far });
          follow.update(1 / 60, 0, 0, 0, { solids, roof: 2.8 });
          const { x, y, z } = camera.position;
          if (solids.clear(0, 1.6, 0, x, y, z) < 1) bad.push(`${far} m, ${a} degrees, ${pitch}: behind the wall`);
          else {
            const d = Math.min(...walls.map((w) => farFrom(w, x, z)));
            if (d < CORNER) bad.push(`${far} m, ${a} degrees, ${pitch}: ${d.toFixed(2)} m from the wall`);
          }
        }
      }
    }
    assert.equal(bad.length, 0, `${bad.length} of 720 directions, such as ${bad.slice(0, 3).join(' | ')}`);
  });
}

test('in the open the camera stands where it always did', () => {
  const solids = room([60, 60, 61, 61]), camera = new THREE.PerspectiveCamera(), follow = new Follow(camera);
  Object.assign(follow, { yaw: 0, pitch: 0, far: 4.6, now: 4.6 });
  follow.update(1 / 60, 0, 0, 0, { solids });
  // 4.6 m behind, a little to the right and a little higher the further away it is
  assert.deepEqual(camera.position.toArray().map((v) => +v.toFixed(3)), [0.311, 1.78, 4.6]);
});
