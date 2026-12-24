// What the camera behind the player sees on the way between the two stations of Masjid Jamek: it stays in the rooms, and
// nothing that is drawn there comes between it and the player. Run: node --test tests/view.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { toWorld } from '../shared/station.js';
import { Follow } from '../src/life/player.js';
import { Signs } from '../src/transit/signs.js';
import { around, seen } from './drawn.js';
import { passage, stations, world } from './jamek.js';
import { play } from './walker.js';

const CHEST = 1.2, HEAD = 1.6, STEP = 0.3;
const BLINK = 2; // so many steps the edge of a door or a handrail may be in the way, when the camera passes it

// Somebody walks from a point to a goal with the camera behind them. see(camera, player, part) is asked all the time.
export function walk(from, goal, pitch, see) {
  const way = passage.chain(from, goal), game = play(way[0]), { player, travel } = game;
  const follow = new Follow(new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 100)), eye = follow.camera.position;
  let { y } = way[0], yaw = Math.atan2(way[0].x - way[1].x, way[0].z - way[1].z);
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / STEP), turn = Math.atan2(a.x - b.x, a.z - b.z);
    for (let k = 0; k < steps; k++) {
      const x = a.x + ((b.x - a.x) * k) / steps, z = a.z + ((b.z - a.z) * k) / steps;
      y = world.solids.floor(x, z, y + 0.35, 0.6);
      yaw += Math.atan2(Math.sin(turn - yaw), Math.cos(turn - yaw)) * 0.2;
      player.place(x, y, z);
      game.hints.length = 0;
      travel.update(1 / 30);
      Object.assign(follow, { yaw, pitch });
      follow.update(STEP / 1.4, x, y, z, { solids: world.solids, ...game.view });
      stations.aside(STEP / 1.4, eye, player);
      around(eye, 5);
      see(eye, player, travel.foot.part?.id, follow);
    }
  }
}

for (const [from, goal] of [['w0', 'ampang'], ['e0', 'ampang'], ['w0', 'sentul'], ['e0', 'sentul'], ['aw', 'kelana'], ['ae', 'kelana'], ['bw', 'kelana'], ['be', 'kelana']]) {
  test(`nothing comes between the camera and somebody who walks from ${from} to ${goal}`, () => {
    const bad = [];
    for (const pitch of [-0.35, -0.12, 0.05]) {
      let long = 0;
      walk(from, goal, pitch, (eye, { x, y, z }, part) => {
        const hides = (up) => seen(eye.x, eye.y, eye.z, x, y + up, z), head = hides(HEAD);
        long = head?.at < 0.95 && hides(CHEST)?.at < 0.95 ? long + 1 : 0;
        if (long > BLINK) bad.push(`${head.what} at ${part}, ${y.toFixed(1)} m high, looking ${pitch}`);
      });
    }
    assert.equal(bad.length, 0, `${bad.length} places, such as ${bad.slice(0, 4).join(' | ')}`);
  });
}

// Walks a way at 60 pictures a second and turns at the corners as somebody would with a finger or the mouse. Told is how
// far the camera moves from one picture to the next, measured from the player and from where they look.
function evenly(from, goal, pitch, tell) {
  const way = passage.chain(from, goal), game = play(way[0]), { player, travel } = game, dt = 1 / 60;
  const follow = new Follow(new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 100)), eye = follow.camera.position;
  let { y } = way[0], yaw = Math.atan2(way[0].x - way[1].x, way[0].z - way[1].z), last = null, n = 0;
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (1.7 * dt)), turn = Math.atan2(a.x - b.x, a.z - b.z);
    for (let k = 0; k < steps; k++) {
      const x = a.x + ((b.x - a.x) * k) / steps, z = a.z + ((b.z - a.z) * k) / steps;
      y = world.solids.floor(x, z, y + 0.35, 0.6);
      yaw += Math.atan2(Math.sin(turn - yaw), Math.cos(turn - yaw)) * (1 - Math.exp(-3 * dt));
      player.place(x, y, z);
      game.hints.length = 0;
      travel.update(dt);
      Object.assign(follow, { yaw, pitch });
      follow.update(dt, x, y, z, { solids: world.solids, ...game.view });
      const right = (eye.x - x) * Math.cos(yaw) - (eye.z - z) * Math.sin(yaw), back = (eye.x - x) * Math.sin(yaw) + (eye.z - z) * Math.cos(yaw), now = [right, eye.y - y, back];
      if (last && ++n > 60) tell(Math.hypot(...now.map((q, j) => q - last[j])), travel.foot.part?.id, player, follow);
      last = now;
    }
  }
}

for (const [from, goal] of [['w0', 'ampang'], ['e0', 'ampang'], ['w0', 'sentul'], ['e0', 'sentul'], ['aw', 'kelana'], ['ae', 'kelana'], ['bw', 'kelana'], ['be', 'kelana']]) {
  test(`the camera moves evenly behind somebody who walks from ${from} to ${goal}`, () => {
    const bad = [];
    for (const pitch of [-0.35, -0.12, 0.05]) {
      let was = 0;
      evenly(from, goal, pitch, (d, part, { y }, { now, want }) => {
        // Walls it has to come round are not its fault, but even there it does not jump far.
        const free = now > want - 0.05;
        if (d > (free && was ? 0.15 : 1)) bad.push(`${d.toFixed(2)} m at ${part}, ${y.toFixed(1)} m high, looking ${pitch}, ${now.toFixed(2)} m away`);
        was = free;
      });
    }
    assert.equal(bad.length, 0, `${bad.length} jumps, such as ${bad.slice(0, 4).join(' | ')}`);
  });
}

test('nothing that cannot be seen hangs from the ceiling of the stairs', () => {
  const bad = [];
  for (const p of passage.parts) {
    if (p.y2 === undefined || p.shaft) continue;
    const st = passage.stations[p.f], middle = p.along === 'v' ? (p.u0 + p.u1) / 2 : (p.v0 + p.v1) / 2, half = p.along === 'v' ? (p.u1 - p.u0) / 2 : (p.v1 - p.v0) / 2;
    const on = (t, side, up) => {
      const at = p.foot + (p.head - p.foot) * t, [x, z] = p.along === 'v' ? toWorld(st, middle + side, at) : toWorld(st, at, middle + side);
      return [x, p.y + (p.y2 - p.y) * t + up, z];
    };
    for (const side of [-0.7, -0.4, 0.4, 0.7]) {
      for (let t = 0.05; t < 0.94; t += 0.02) {
        if (on(t + 0.02, 0, p.high)[1] > (p.cap ?? Infinity) - 0.4) break; // from here on it is open
        if (world.solids.clear(...on(t, side * half, p.high - 0.15), ...on(t + 0.02, side * half, p.high - 0.15)) < 1) bad.push(`${p.id}, ${on(t, 0, 0)[1].toFixed(1)} m high`);
      }
    }
  }
  assert.equal(bad.length, 0, `${bad.length} places, such as ${bad.slice(0, 4).join(' | ')}`);
});

for (const way of [1, -1]) {
  test(`a board over the way is gone while the camera goes ${way > 0 ? 'forwards' : 'backwards'} through it, and only then`, () => {
    const signs = new Signs(), dt = 1 / 60, pace = 1.7;
    signs.hang(() => {
      signs.add([[0.06, 2.3, 1], [0.06, 2.3, -1], [0.06, 2.8, -1], [0.06, 2.8, 1]], [0, 0, 1, 1]);
      signs.case((...p) => p, -0.05, 0.05, 2.27, 2.83, -1.03, 1.03, [0, 0]);
    });
    const { geometry, userData: { hanging } } = signs.mesh(new THREE.MeshBasicMaterial()), gone = geometry.attributes.aGone;
    for (let x = -6; x < 6; x += pace * dt) {
      const eye = x - 3.4;
      hanging.update(dt, true, eye * way, 2.4, 0.3, x * way, 0, 0);
      if (x < -0.1 || eye > 0.6) assert.equal(gone.getX(0), 0, `the player ${x.toFixed(2)} m behind it, the camera ${eye.toFixed(2)} m`);
      if (Math.abs(eye) < 0.2) assert.ok(gone.getX(0) > 0.9, `the camera ${eye.toFixed(2)} m behind it: ${gone.getX(0).toFixed(2)}`);
    }
  });
}
