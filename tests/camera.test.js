// The camera behind the player: it never stands in or behind a wall, and never so near to one that the picture begins
// behind it and shows what is on the other side. Run: node --test tests/camera.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { RATIO, SIZE } from '../src/life/avatar-dress.js';
import { Follow } from '../src/life/player.js';
import { Solids } from '../src/world/solids.js';

// Where the picture begins in front of the camera (see city.js), and how far away its corners are there on a wide screen.
const NEAR = 0.12, half = Math.tan(Math.PI / 6), CORNER = NEAR * Math.hypot(1, half, (half * 21) / 9);
const BODY = 0.32; // so near a player can come to a wall
// Heights and distances of the camera are written as for real life. It is RATIO times as low and as close.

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

test('on the stairs behind a door the camera sees through below the wall above it, and does not come closer', () => {
  const HIGH = 2.95, bad = [];
  for (let z = 0.2; z < 3.6; z += 0.1) {
    // The player is on their way up, the door is z metres behind them.
    const world = { tiles: new Map(), underground: true }, solids = (world.solids = new Solids(world)), y = z / RUN;
    solids.add(0, 0, 50, [], [], [-2, z, 2, z, HIGH]);
    const camera = new THREE.PerspectiveCamera(), follow = new Follow(camera), at = camera.position;
    Object.assign(follow, { yaw: 0, pitch: -0.2, now: 3.4 / RATIO });
    follow.update(1 / 60, 0, y, 0, { solids, roof: y + 2.75, max: 3.4 });
    const head = 1.6 / RATIO, there = y + head + ((at.y - y - head) * z) / at.z; // how high one looks through the door at the head of the player
    if (at.z < 3.2 / RATIO) bad.push(`${z.toFixed(1)} m: only ${at.z.toFixed(2)} m away`);
    if (z < at.z && there > HIGH - 0.1) bad.push(`${z.toFixed(1)} m: at ${there.toFixed(2)} m through the door`);
  }
  assert.equal(bad.length, 0, `${bad.length} places, such as ${bad.slice(0, 3).join(' | ')}`);
});

test('in a jump the camera stays calm, also when there is a door behind the player', () => {
  for (const [name, walls, over] of [['in the open', [60, 60, 61, 61, 0, 1], []], ['before a door', [-2, 1, 2, 1, 2.55, 3.3], [-2, 1, 2, 1, 2.55]]]) {
    const world = { tiles: new Map(), underground: true }, solids = (world.solids = new Solids(world)), camera = new THREE.PerspectiveCamera(), follow = new Follow(camera), at = camera.position;
    solids.add(0, 0, 50, walls, [], over);
    Object.assign(follow, { yaw: 0, pitch: -0.12 });
    const next = (high) => follow.update(1 / 60, 0, high, 0, { solids, roof: 3.05, max: 3.2, high });
    for (let i = 0; i < 60; i++) next(0);
    const from = at.clone();
    let last = at.y;
    for (let t = 0; t < 1.5; t += 1 / 60) {
      next(Math.max(0, 5.1 * t - 6.75 * t * t)); // as in Player.walk()
      assert.ok(Math.abs(at.y - last) < 0.07, `${name}: ${(at.y - last).toFixed(2)} m up in one picture, ${t.toFixed(2)} s after the jump`);
      assert.ok(at.distanceTo(from) < 0.45, `${name}: ${at.distanceTo(from).toFixed(2)} m from where it was, ${t.toFixed(2)} s after the jump`);
      last = at.y;
    }
    assert.ok(at.distanceTo(from) < 0.01, name);
  }
});

test('beside a wall the camera does not come close only because the player looks a little away from it', () => {
  const solids = room([0.6, -30, 0.6, 30]), camera = new THREE.PerspectiveCamera();
  for (let a = 0; a <= 5; a++) {
    const follow = new Follow(camera);
    Object.assign(follow, { yaw: (a * Math.PI) / 180, pitch: 0 });
    follow.update(1 / 60, 0, 0, 0, { solids });
    assert.ok(camera.position.z > 2.2, `${a} degrees: ${camera.position.z.toFixed(2)} m away`);
  }
});

// On the steps before Pintu D of Bukit Bintang the camera went into the head of the avatar: the edge of the floor beside them reaches up to their knees,
// and the way to the camera ran along it. Far beyond the camera, but only there, that line would have come down to it.
test('a wall that lies lower than all of the way to the camera does not move it, also where that runs along the wall', () => {
  const at = (yaw, pitch, side, wall) => {
    const world = { tiles: new Map(), underground: true }, solids = (world.solids = new Solids(world)), follow = new Follow(new THREE.PerspectiveCamera());
    solids.add(0, 0, 50, wall);
    Object.assign(follow, { yaw, pitch, side });
    follow.update(1 / 60, 0, 0, 0, { solids });
    return follow.camera.position;
  };
  const moved = [];
  for (const side of [0, 0.35]) for (const away of [0.18, 0.4]) for (let a = 0; a < 360; a++) { // straight behind them, as on narrow stairs, and past their shoulder
    const [there, none] = [[away, -30, away, 30, -1, 0.5], []].map((wall) => at((a * Math.PI) / 180, 0.15, side, wall));
    if (there.distanceTo(none) > 0.001) moved.push(`${away} m beside them, ${a} degrees: ${there.distanceTo(none).toFixed(2)} m`);
  }
  assert.deepEqual(moved, []);
  assert.ok(at(Math.PI / 2, 0.6, 0, [2, -30, 2, 30, -1, 0.5]).x < 1.8, 'one that it would go through still stops it');
});

// Behind the player, from z = 2 on, the ceiling is lower than above them, as on the way up from a low room.
const low = { place: (x, z) => ({ ceiling: z > 2 ? 2.2 : 5, rail: false }) };

test('the camera stays below the ceiling over its own place', () => {
  const solids = room([60, 60, 61, 61]), camera = new THREE.PerspectiveCamera();
  for (const pitch of [-0.6, -0.35, -0.12]) {
    const follow = new Follow(camera);
    Object.assign(follow, { yaw: 0, pitch });
    follow.update(1 / 60, 0, 0, 0, { solids, roof: 4.65, rooms: low });
    assert.ok(camera.position.z > 2 && camera.position.y < 2.2 - CORNER, `looking ${pitch}: ${camera.position.y.toFixed(2)} m high`);
  }
});

test('a ceiling behind a wall does not count, such as that of the stairs down beside the stairs up', () => {
  const solids = room([1, -30, 1, 30]), camera = new THREE.PerspectiveCamera(), beside = { place: (x) => ({ ceiling: x > 1 ? 0.2 : 3, rail: false }) };
  for (let a = 10; a <= 80; a += 10) {
    const follow = new Follow(camera);
    Object.assign(follow, { yaw: (a * Math.PI) / 180, pitch: -0.12 });
    follow.update(1 / 60, 0, 0, 0, { solids, roof: 2.65, max: 3.4, rooms: beside });
    assert.ok(camera.position.x < 1 && camera.position.y > 1.7 / RATIO, `${a} degrees: ${camera.position.y.toFixed(2)} m high`);
  }
});

test('the camera comes up softly from under a low ceiling', () => {
  const solids = room([60, 60, 61, 61]), camera = new THREE.PerspectiveCamera(), follow = new Follow(camera);
  Object.assign(follow, { yaw: 0, pitch: -0.35 });
  let last = null;
  for (let z = 0; z > -4; z -= 1.7 / 60) {
    follow.update(1 / 60, 0, 0, z, { solids, roof: 4.65, rooms: low });
    if (last !== null) assert.ok(Math.abs(camera.position.y - last) < 0.1, `${(camera.position.y - last).toFixed(2)} m at once`);
    last = camera.position.y;
  }
  assert.ok(last > 3 / RATIO, `it stays at ${last.toFixed(2)} m`);
});

test('where a handrail leads down the middle of the stairs the camera looks along it, not across', () => {
  const solids = room([60, 60, 61, 61]), camera = new THREE.PerspectiveCamera(), follow = new Follow(camera);
  Object.assign(follow, { yaw: 0, pitch: 0 });
  for (let i = 0; i < 120; i++) follow.update(1 / 60, 0, 0, 0, { solids, roof: 4.65, rooms: { place: () => ({ ceiling: 5, rail: true }) } });
  assert.ok(Math.abs(camera.position.x) < 0.01);
});

test('where it may not be as far away as outside, such as in the hall of a station, the camera comes closer softly', () => {
  const solids = room(), camera = new THREE.PerspectiveCamera(), follow = new Follow(camera), z = () => camera.position.z;
  Object.assign(follow, { yaw: 0, pitch: 0 });
  follow.update(1 / 60, 0, 0, 0, { solids });
  let last = z();
  for (let i = 0; i < 90; i++) {
    follow.update(1 / 60, 0, 0, 0, { solids, max: 3.2, roof: 2.8 });
    assert.ok(last - z() < 0.15, `${(last - z()).toFixed(2)} m in one picture`);
    last = z();
  }
  assert.ok(last < 3.25 / RATIO, `${last.toFixed(2)} m away`);
  // But it is inside a train at once.
  follow.update(1 / 60, 0, 0, 0, { max: 2.3, side: 0.25, roof: 2 });
  assert.ok(z() < 2.31 / RATIO, `${z().toFixed(2)} m away in a train`);
  // And after the train nothing is left of the low roof there.
  follow.update(1 / 60, 0, 0, 0, { solids, max: 3.2, roof: 2.8 });
  assert.equal(follow.room, 2.8);
});

test('the camera rises over a ticket machine that comes between it and the player, softly and before it is there', () => {
  for (const pitch of [-0.35, -0.12, 0.05]) {
    // It stands 1.5 m behind the player. The camera swings over it from the side.
    const TOP = 1.8, world = { tiles: new Map(), underground: true }, solids = (world.solids = new Solids(world)), camera = new THREE.PerspectiveCamera(), follow = new Follow(camera), at = camera.position;
    const box = [[-0.6, 1.5, 0.6, 1.5], [0.6, 1.5, 0.6, 2.1], [0.6, 2.1, -0.6, 2.1], [-0.6, 2.1, -0.6, 1.5]];
    solids.add(0, 0, 50, box.flatMap((w) => [...w, -0.2, TOP]), [], [], box.flatMap((w) => [...w, TOP]));
    Object.assign(follow, { yaw: -2.6, pitch });
    const step = () => follow.update(1 / 60, 0, 0, 0, { solids, max: 3.2, roof: 2.9 });
    for (let i = 0; i < 90; i++) step();
    const free = at.y;
    let last = at.clone(), most = 0;
    for (; follow.yaw < 2.6; follow.yaw += 1.6 / 60) {
      step();
      assert.ok(follow.now > 3.15 / RATIO, `looking ${pitch}, ${follow.yaw.toFixed(2)}: only ${follow.now.toFixed(2)} m away`);
      assert.ok(Math.abs(at.y - last.y) < 0.05, `looking ${pitch}, ${follow.yaw.toFixed(2)}: ${(at.y - last.y).toFixed(2)} m up or down at once`);
      // It is right between the two: is the head to be seen over it? Not when one looks up, from further below.
      if (pitch < 0 && Math.abs(follow.yaw) < 0.15) {
        const head = 1.55 / RATIO, there = head + ((at.y - head) * 1.5) / at.z;
        assert.ok(there > TOP, `looking ${pitch}, ${follow.yaw.toFixed(2)}: one looks at ${there.toFixed(2)} m over a machine of ${TOP} m`);
      }
      most = Math.max(most, at.y - free);
      last = at.clone();
    }
    assert.ok(Math.abs(at.y - free) < 0.01, 'and after that it comes down again');
    assert.ok(most < 0.65, `looking ${pitch}: ${most.toFixed(2)} m up`);
  }
});

// Stairs down from a floor, as triangles: x, z, y. Its edge is at z = 0, the stairs lead towards -z.
const RUN = 1.6, TOP = 5, tri = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d];
const stairs = [
  ...tri([-9, 0, TOP], [9, 0, TOP], [9, 30, TOP], [-9, 30, TOP]),
  ...tri([-9, 0, TOP], [9, 0, TOP], [9, -TOP * RUN, 0], [-9, -TOP * RUN, 0]),
  ...tri([-9, -TOP * RUN, 0], [9, -TOP * RUN, 0], [9, -40, 0], [-9, -40, 0]),
];

for (const pitch of [-0.4, -0.12, 0, 0.05, 0.1, 0.3]) {
  test(`on the way down some stairs the camera never jumps to the player, and stays above the steps, looking ${pitch}`, () => {
    const world = { tiles: new Map(), underground: true }, solids = (world.solids = new Solids(world)), camera = new THREE.PerspectiveCamera(), follow = new Follow(camera), at = camera.position;
    solids.add(0, 0, 50, [], stairs);
    Object.assign(follow, { yaw: 0, pitch, now: 3.4 / RATIO });
    const height = (z) => Math.max(0, Math.min(TOP, TOP + z / RUN));
    let last = null;
    for (let z = 5; z > -14; z -= 1.7 / 60) {
      follow.update(1 / 60, 0, height(z), z, { solids, max: 3.4 });
      const place = `${z.toFixed(2)}: ${follow.now.toFixed(2)} m away`, over = at.y - height(at.z);
      assert.ok(over > 0.1, `${place}, ${over.toFixed(2)} m above the floor`);
      assert.ok(follow.now > 1.2, place);
      if (last !== null) assert.ok(follow.now - last > -0.35, `${place} instead of ${last.toFixed(2)} m`);
      last = follow.now;
    }
  });
}

test('stairs somewhere else are not in the way because the head of the player is as high as they would be here', () => {
  // They begin 2 m behind the player. Continued to them, they would pass 4 cm below their eyes.
  const world = { tiles: new Map(), underground: true }, solids = (world.solids = new Solids(world)), height = (z) => 1.74 - (z * 1.6) / 2.6;
  solids.add(0, 0, 50, [], tri([-9, 2, height(2)], [9, 2, height(2)], [9, 2.6, height(2.6)], [-9, 2.6, height(2.6)]));
  for (const z of [1.9, 2.01, 2.3, 2.6]) {
    const t = solids.between(0, 1.78, 0, 0, height(z) + 0.02, z);
    if (z < 2) assert.equal(t, 1);
    else assert.ok(t * z > 1.6 && t * z < 2.01, `on the way ${z} m back it gets ${(t * z).toFixed(2)} m far`);
  }
  // And what is right in front of it still stops it, a little before.
  assert.ok(Math.abs(solids.between(0, 3, 2.3, 0, 0, 2.3) * 3 - (3 - height(2.3) - 0.25 / Math.cos(Math.atan(1.6 / 2.6)))) < 0.01);
});

// Behind the player: a gallery, and stairs to it that cross the way of the camera.
const OVERHEAD = {
  'a low gallery': tri([-9, 1, 2.3], [9, 1, 2.3], [9, 9, 2.3], [-9, 9, 2.3]),
  'stairs that lead across': tri([-9, 1.5, 6.5], [-9, 9, 6.5], [9, 9, -4.75], [9, 1.5, -4.75]),
};
for (const [name, floors] of Object.entries(OVERHEAD)) {
  test(`${name} never lies between the camera and the player`, () => {
    const world = { tiles: new Map(), underground: true }, solids = (world.solids = new Solids(world)), camera = new THREE.PerspectiveCamera(), at = camera.position;
    solids.add(0, 0, 50, [], [...tri([-9, -9, 0], [9, -9, 0], [9, 9, 0], [-9, 9, 0]), ...floors]);
    const above = (x) => (name === 'a low gallery' ? 2.3 : 6.5 - (x + 9) / RUN), edge = name === 'a low gallery' ? 1 : 1.5;
    for (let x = -6; x < 5.4; x += 0.1) {
      for (const pitch of [-0.35, -0.12, 0, 0.2]) {
        const follow = new Follow(camera);
        Object.assign(follow, { yaw: 0, pitch, now: 3.4 / RATIO });
        follow.update(1 / 60, x, 0, 0, { solids, max: 3.4 });
        // From the camera to the shoulder, or to the head when it comes round something: all of it below, or over the lower steps.
        const sx = follow.lean ? at.x : x, sides = new Set();
        for (let t = edge / at.z; t <= 1; t += 0.01) sides.add(1.72 / RATIO + (at.y - 1.72 / RATIO) * t < above(sx + (at.x - sx) * t));
        assert.ok(sides.size < 2, `${x.toFixed(1)}, looking ${pitch}: at ${at.y.toFixed(2)} m, ${at.z.toFixed(2)} m away, ${name} at ${above(at.x).toFixed(2)} m`);
      }
    }
  });
}

test('through the eyes of the avatar one sees from where his eyes are', () => {
  const camera = new THREE.PerspectiveCamera(), follow = new Follow(camera);
  follow.first = true;
  follow.update(1 / 60, 0, 10, 0);
  assert.ok(Math.abs(camera.position.y - 10 - 1.6335 * SIZE) < 0.01, `${(camera.position.y - 10).toFixed(3)} m`); // 1.6335: where faceOf() in avatar.js paints them
});

test('in the open the camera stands where it always did', () => {
  const solids = room([60, 60, 61, 61]), camera = new THREE.PerspectiveCamera(), follow = new Follow(camera);
  Object.assign(follow, { yaw: 0, pitch: 0, far: 4.6, now: 4.6 });
  follow.update(1 / 60, 0, 0, 0, { solids });
  // 4.6 m behind, a little to the right and a little higher the further away it is
  assert.deepEqual(camera.position.toArray().map((v) => +(v * RATIO).toFixed(3)), [0.311, 1.78, 4.6]);
});
