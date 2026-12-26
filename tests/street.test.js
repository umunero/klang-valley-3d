// What the camera behind the player sees on the way from the street to the platform and back, at one station of every kind above the
// ground: over the covered stairs and the walkway, through the hall, up or down to the trains. That it moves evenly there, and that
// nobody has to walk through a roof.
// Run: node --test tests/street.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { toWorld } from '../shared/station.js';
import { RATIO, TALL } from '../src/life/avatar-dress.js';
import { Follow } from '../src/life/player.js';
import { painted } from './built.js';
import { drawn } from './drawn.js';
import { by, stations, terrain, world } from './jamek.js';
import { play } from './walker.js';

const { solids } = world;
const STEP = 0.3, BLINK = 2; // metres. So many steps the edge of something may be in the way when the camera passes it
const RADIUS = 0.32; // of the player, as in src/life/player.js

// Somebody walks from point to point, or a little to the right of that, and looks a little aside. see(camera, player, follow) is asked
// at every step. dt: seconds from step to step, soft: how fast they turn at the corners.
function walk(way, { beside = 0, aside = 0, pitch = -0.12 }, see, dt = STEP / 1.4, soft = 0.2) {
  const game = play(way[0]), { player, travel } = game, follow = new Follow(new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 100));
  world.underground = false;
  let { y } = way[0], yaw = Math.atan2(way[0].x - way[1].x, way[0].z - way[1].z);
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], dx = b.x - a.x, dz = b.z - a.z, long = Math.hypot(dx, dz), steps = Math.ceil(long / (1.4 * dt)), turn = Math.atan2(-dx, -dz);
    for (let k = 0; k < steps; k++) {
      const t = k / steps, p = solids.push(a.x + dx * t - (dz / long) * beside, a.z + dz * t + (dx / long) * beside, RADIUS, y + 0.45, y + TALL);
      y = solids.floor(p.x, p.z, y + 0.35, 0.6);
      yaw += Math.atan2(Math.sin(turn - yaw), Math.cos(turn - yaw)) * soft;
      player.place(p.x, y, p.z);
      game.hints.length = 0;
      travel.update(dt);
      Object.assign(follow, { yaw: yaw + aside, pitch });
      follow.update(dt, p.x, y, p.z, { solids, ...game.view });
      stations.aside(dt, follow.camera.position, player);
      see(follow.camera.position, player, follow, yaw);
    }
  }
}

// From 5 metres before the stairs to the platform.
function wayIn(s, exit, platform) {
  const way = stations.way(s, exit, platform), [a, b] = way, l = Math.hypot(b.x - a.x, b.z - a.z), x = a.x + ((a.x - b.x) / l) * 5, z = a.z + ((a.z - b.z) / l) * 5;
  return [{ x, y: terrain.at(x, z), z }, ...way];
}

// The exits with the platforms they lead to. At Masjid Jamek the hall has two halves, and nobody gets from one to the other.
const waysOf = (s) => s.exits.flatMap((_, exit) => s.L.platforms.map((_, platform) => [exit, platform])).filter(([exit, platform]) => !s.passage || exit !== platform);

const HOW = { 'on the line of the guide': {}, 'to the right of it': { beside: 0.35 }, 'to the left of it': { beside: -0.35 }, 'looking a little to the right': { aside: -0.14 }, 'looking a little to the left': { aside: 0.14 }, 'looking down': { pitch: -0.35 }, 'looking far down': { pitch: -0.7 } };

for (const [code, what] of [['AG7', 'raised, with stairs along the platforms and straight on'], ['MR1', 'raised, with one track'], ['AG11', 'on the ground'], ['AG9', 'half below the ground']]) {
  const st = by(code), { around, seen } = drawn(st), s = stations.list[st.id];
  for (const back of [false, true]) {
    test(`nothing comes between the camera and somebody who walks ${back ? 'from the platform to the street' : 'from the street to the platform'}: ${code}, ${what}`, () => {
      const bad = new Map();
      let steps = 0;
      for (const [exit, platform] of waysOf(s)) {
        const way = back ? wayIn(s, exit, platform).reverse() : wayIn(s, exit, platform);
        for (const [how, look] of Object.entries(HOW)) {
          let long = 0;
          walk(way, look, (eye, { x, y, z }) => {
            around(eye, 5);
            const hides = (up) => seen(eye.x, eye.y, eye.z, x, y + up, z)?.at < 0.95;
            long = hides(1.6) && hides(1.2) ? long + 1 : 0;
            steps++;
            if (long <= BLINK) return;
            const where = `${how}, exit ${s.exits[exit].name}, ${s.rooms.part(x, y, z)?.id ?? 'outside'}, ${(y - st.y).toFixed(0)} m from the rails up`;
            bad.set(where, (bad.get(where) ?? 0) + 1);
          });
        }
      }
      const all = [...bad.values()].reduce((a, n) => a + n, 0);
      assert.equal(all, 0, `${all} of ${steps} steps: ${[...bad].slice(0, 6).map(([where, n]) => `${where} (${n})`).join(' | ')}`);
    });
  }

  test(`somebody who walks from the street to the platform stays well inside of the picture: ${code}`, () => {
    const bad = [], head = new THREE.Vector3();
    for (const [exit, platform] of waysOf(s)) {
      let steps = 0;
      walk(wayIn(s, exit, platform), {}, (eye, { x, y, z }, { camera }) => {
        camera.updateMatrixWorld();
        head.set(x, y + TALL / RATIO, z).project(camera); // 1 is the upper edge
        if (++steps > 5 && head.y > 0.8) bad.push(`${head.y.toFixed(2)}, ${s.rooms.part(x, y, z)?.id ?? 'outside'}, ${(y - st.y).toFixed(1)} m from the rails up`);
      });
    }
    assert.equal(bad.length, 0, `the head is too near the edge at ${bad.length} steps, such as ${bad.slice(0, 5).join(' | ')}`);
  });

  test(`the camera moves evenly on the way from the street to the platform and back: ${code}`, () => {
    const bad = [], dt = 1 / 60;
    for (const [exit, platform] of waysOf(s)) {
      for (const pitch of [-0.35, -0.12, 0.05]) {
        for (const back of [false, true]) {
          let last = null, was = false, n = 0;
          walk(back ? wayIn(s, exit, platform).reverse() : wayIn(s, exit, platform), { pitch }, (eye, { x, y, z }, { now, want }, yaw) => {
            // How far it moves from one picture to the next, seen from the player and from where they look. Walls it has to come round are not its fault.
            const c = Math.cos(yaw), q = Math.sin(yaw), at = [(eye.x - x) * c - (eye.z - z) * q, eye.y - y, (eye.x - x) * q + (eye.z - z) * c], free = now > want - 0.05;
            const d = last ? Math.hypot(...at.map((v, k) => v - last[k])) : 0;
            if (++n > 60 && d > (free && was ? 0.15 : 2)) bad.push(`${d.toFixed(2)} m, ${s.rooms.part(x, y, z)?.id ?? 'outside'}, ${(y - st.y).toFixed(1)} m from the rails up, exit ${exit}, ${back ? 'out' : 'in'}, looking ${pitch}`);
            [last, was] = [at, free];
          }, dt, 1 - Math.exp(-3 * dt));
        }
      }
    }
    assert.equal(bad.length, 0, `${bad.length} jumps, such as ${bad.slice(0, 5).join(' | ')}`);
  });
}

for (const [code, what] of [['KJ16', 'raised'], ['KJ36', 'raised, one platform in the middle'], ['MR1', 'raised, with one track'], ['AG11', 'on the ground'], ['SP15', 'on the ground, one platform in the middle'], ['AG9', 'half below the ground'], ['PY15', 'half below the ground, one platform in the middle']]) {
  test(`nobody walks through a roof, a wall or a sign between the street and the platform: ${code}, ${what}`, () => {
    const st = by(code), { around, seen } = drawn(st), s = stations.list[st.id], bad = [];
    for (const [exit, platform] of waysOf(s)) {
      walk(wayIn(s, exit, platform), {}, (eye, { x, y, z }, follow, yaw) => {
        around({ x, y: y + 1, z }, 2);
        const [dx, dz] = [Math.cos(yaw) * 0.25, -Math.sin(yaw) * 0.25];
        const hit = seen(x, y + 0.5, z, x, y + 2.1, z, true) ?? seen(x - dx, y + 1.5, z - dz, x + dx, y + 1.5, z + dz, true);
        if (hit) bad.push(`${hit.what}, ${s.rooms.part(x, y, z)?.id ?? 'outside'}, ${(y - st.y).toFixed(1)} m from the rails up, exit ${s.exits[exit].name}`);
      });
    }
    assert.equal(bad.length, 0, `${bad.length} steps, such as ${bad.slice(0, 5).join(' | ')}`);
  });
}

test('the yellow line on the pavement at Masjid Jamek ends before the house over the stairs, and slabs lead around the house', () => {
  // The pavement of the map lies at 8.67 to 11.09 across the station, its line at 9.69 to 9.99. It goes on into the house, which begins at -34.85.
  const s = stations.list[by('AG7').id];
  stations.need(s);
  const ends = (list, k) => [Math.min(...list.map((p) => p[k])), Math.max(...list.map((p) => p[k]))];
  const above = ([u, y, v]) => { const [x, z] = toWorld(s.st, u, v); return s.st.y + y - terrain.at(x, z); };
  const slabs = painted(s, 0xa9a299, 'outer'), on = slabs.filter((p) => p[2] < 11.1), [u0, u1] = ends(on, 0), [v0, v1] = ends(on, 2);
  assert.ok(u1 >= -34.86 && u0 < -36.8 && v0 < 9 && v1 > 10.8, `slabs from ${u0} to ${u1}, across from ${v0} to ${v1}`);
  for (const p of on) assert.ok(Math.abs(above(p) - 0.15) < 0.01, `${above(p).toFixed(3)} m above the ground: the pavement is drawn at 0.15`);
  assert.ok(slabs.some((p) => p[2] > 12.5) && slabs.filter((p) => p[2] > 11.2).every((p) => above(p) < 0.08), 'around the corner they lie on the ground');
  const dots = painted(s, 0xe9b220, 'outer').filter((p) => Math.abs(p[2] - 9.84) < 1 && p[0] < -34 && p[0] > -40);
  assert.ok(dots.length === 4 && Math.abs(ends(dots, 0)[0] - u0) < 0.05 && ends(dots, 2)[0] < 9.69 && ends(dots, 2)[1] > 9.99, 'the dots at the end of the line');
});
