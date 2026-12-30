// From the street one walks down into the MRT station Bukit Bintang without a dark moment. The street and the rooms below are both drawn only where one can see
// from the one into the other: SEEN and NEAR in src/transit/walks/bukitbintang.js, and above() in src/transit/passage.js for a camera high over the street. Here
// somebody stands at many places where only one of them is drawn, with the real camera, and may not look through an opening into the other. And where both are
// there one of them is still left out of a picture that shows nothing of it: src/transit/inview.js. Nothing that one sees may be missing then either.
// Run: node --test tests/bukitbintang-see.test.js

import './looks.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { toWorld } from '../shared/station.js';
import { Follow } from '../src/life/player.js';
import { CLIMBS, FLOORS } from '../src/stations/bukitbintang/plan.js';
import { openingsOf } from '../src/stations/hall/climb.js';
import { spread } from './spread.js';

const { by, network, planner, stations, terrain, world } = await import('./place.js'), { look } = await import('./drawn.js'), { play } = await import('./walker.js'); // only now, when the looks of the stations are known
const st = by('KG18A'), s = stations.list[st.id], { around, seen } = look([st]), { passage } = s, { solids } = world, F = st.ys[0] + FLOORS.hall;
const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 400), on = new THREE.Vector3(), city = { world, terrain, stations, network, planner };
around({ x: st.x, y: st.y + 25, z: st.z }, 400);

const spot = (way, a, q) => toWorld(st, ...way.spot(a, q));

// Cameras: how far up or down they look, how far behind the player they are, and those with 0 look through their eyes.
const LOW = [[0.25, 4.6], [0.6, 26], [0.4, 0], [-0.05, 8]], HIGH = [[-0.3, 0], [-0.05, 8], [-0.4, 8], [-0.45, 26], [-0.7, 26], [-0.95, 26]];

// How many of the targets somebody at x, y, z sees who looks towards x1, z1. free(eye, target): is nothing in between? drawn(camera): or is the other place drawn for it?
function count(x, y, z, x1, z1, cameras, targets, free, drawn = () => false) {
  const game = play({ x, y, z }, [], city);
  game.travel.room = world.underground ? s : null;
  game.travel.update(1 / 30);
  let most = 0;
  for (const [pitch, far] of cameras) {
    const follow = Object.assign(new Follow(camera), { pitch, far, first: !far, yaw: Math.atan2(x - x1, z - z1) });
    for (let k = 0; k < 2; k++) follow.update(1, x, y, z, { solids, ...game.view }); // it goes back slowly
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    if (drawn(camera)) continue;
    let n = 0;
    for (const p of targets) {
      on.set(...p).project(camera);
      if (Math.abs(on.x) < 1 && Math.abs(on.y) < 1 && on.z < 1 && free(camera.position, p)) n++;
    }
    most = Math.max(most, n);
  }
  return most;
}

// Of the street one sees most over the openings in the ground, from the knees to the roof of the glass house, and of the hall what lies before the mouth of the stairs.
const daylight = (way) => openingsOf(way).flatMap(({ x0, x1, z0, z1 }) => [0.1, 0.35, 0.6, 0.85].flatMap((k) => [0.1, 0.5, 0.9].flatMap((m) => {
  const [x, z] = spot(way, ...way.from(x0 + (x1 - x0) * k, z0 + (z1 - z0) * m));
  return [0.3, 1.4, 2.6].map((high) => [x, st.ys[0] + way.street + high, z]);
})));
const rooms = (way) => [-0.6, -2, -4, -7, -10].flatMap((a) => [-2, 0, 2].flatMap((q) => { const [x, z] = spot(way, a, q); return [0.02, 1, 2, 3].map((high) => [x, F + high, z]); }));

// Is nothing in between on the way up from the rooms, or on the way down to them? The ground is whole but for the openings in it.
const up = (c, p) => { const hit = seen(c.x, c.y, c.z, ...p); return !hit || !(hit.below || hit.ways); };
const down = (c, [x, y, z]) => {
  let from = 0, to = 1;
  for (let n = 0; n < 16; n++) {
    const m = (from + to) / 2;
    if (c.y + (y - c.y) * m > terrain.at(c.x + (x - c.x) * m, c.z + (z - c.z) * m)) from = m; else to = m;
  }
  if (!solids.open(c.x + (x - c.x) * to, c.z + (z - c.z) * to, true)) return false;
  const hit = seen(c.x, c.y, c.z, x, y, z);
  return !hit || hit.below;
};

test('where the street is not drawn nobody in the hall sees the daylight at the end of a way up', () => {
  world.underground = true;
  const stands = spread({ st, solids }, [0, 0], F); // not in a wall, nor behind the desks
  for (const way of CLIMBS) {
    const targets = daylight(way), mouth = toWorld(st, ...way.at), bad = [];
    let places = 0, near = 0;
    for (let a = -1; a >= -18; a -= 1) for (let q = -15; q <= 15; q += 1.5) {
      const [u, v] = way.spot(a, q), [x, z] = toWorld(st, u, v), part = stands([u, v]) && passage.part(x, F, z);
      if (!part || part.y2 !== undefined) continue; // on stairs
      if (passage.look(part, x, z).open) { near++; continue; }
      places++;
      const n = count(x, F, z, ...mouth, LOW, targets, up);
      if (n) bad.push(`${Math.hypot(a, q).toFixed(1)} m from the mouth, at ${u.toFixed(1)}, ${v.toFixed(1)}: ${n} of ${targets.length}`);
    }
    assert.ok(places > 15 && near > 10, `Pintu ${way.name}, ${way.lanes}: ${places} places without the street, ${near} with it`);
    assert.deepEqual(bad, [], `Pintu ${way.name}, ${way.lanes}`);
  }
});

test('where the rooms below are not drawn nobody in the street sees down into them', () => {
  world.underground = false;
  for (const way of CLIMBS) {
    if (way.door === undefined) continue; // the second way of Pintu C ends in the house of the first one
    const targets = rooms(way), e = s.exits.find(({ name }) => name === way.name);
    const [c, k] = [Math.cos(e.a), Math.sin(e.a)], bad = [];
    let places = 0, near = 0;
    for (let a = -36; a <= 15; a += 1.5) for (let b = -15; b <= 15; b += 1.5) {
      const x = e.x + c * a - k * b, z = e.z + k * a + c * b, ground = terrain.at(x, z), y = solids.floor(x, z, ground + 0.8);
      if (Math.abs(y - ground) > 1 || passage.part(x, y, z)) continue;
      if (passage.peek(x, y, z)) { near++; continue; }
      places++;
      const n = count(x, y, z, e.x + c * 2, e.z + k * 2, HIGH, targets, down, (from) => passage.above(from.position));
      if (n) bad.push(`${Math.hypot(e.sx - x, e.sz - z).toFixed(1)} m from the door: ${n} of ${targets.length}`);
    }
    assert.ok(places > 200 && near > 40, `Pintu ${way.name}: ${places} places without the rooms, ${near} with them`);
    assert.deepEqual(bad, [], `Pintu ${way.name}`);
  }
});

// All around, from the hall before a way over every step up to the street before its door.
test('where both are there, a picture without one of them shows nothing that is missing', () => {
  const { inView } = s, stands = spread({ st, solids }, [0, 0], F), saved = { street: 0, hall: 0, all: 0 };
  for (const way of CLIMBS) {
    const light = daylight(way), hall = rooms(way), bad = [], e = s.exits.find(({ name }) => name === way.name), [c, k] = [Math.cos(e.a), Math.sin(e.a)], places = [];
    for (let a = -6; a < 0; a += 1.5) for (const q of [-3, 0, 3]) { const [u, v] = way.spot(a, q); if (stands([u, v])) places.push(['in the hall', ...toWorld(st, u, v), F]); }
    for (const f of way.flights) for (let a = Math.max(0.5, f.from - 1); a < f.head; a += 1.5) places.push([`on the ${f.kind === 'stairs' ? 'stairs' : 'escalator'}, ${a.toFixed(1)} m up`, ...spot(way, a, f.q), st.ys[0] + f.at(a)]);
    if (way.door !== undefined) for (const a of [-1.5, -4, -7, -10]) for (const b of [-3, 0, 3]) { const x = e.x + c * (way.door + a) - k * b, z = e.z + k * (way.door + a) + c * b; if (passage.peek(x, terrain.at(x, z), z)) places.push(['in the street', x, z, terrain.at(x, z)]); }
    for (const [where, x, z, y] of places) {
      world.underground = where !== 'in the street';
      for (let turn = 0; turn < 8; turn++) {
        const to = [x + Math.sin((turn * Math.PI) / 4), z + Math.cos((turn * Math.PI) / 4)];
        for (const [what, targets, free] of [['street', light, up], ['hall', hall, down]]) {
          // In the street one sees that itself, and in the hall this.
          if ((what === 'street' && where === 'in the street') || (what === 'hall' && where === 'in the hall')) continue;
          const n = count(x, y, z, ...to, [[-0.5, 4.6], [-0.12, 4.6], [0.35, 4.6], [-0.3, 0], [0.4, 0]], targets, what === 'street' ? free : (eye, p) => (eye.y > st.ys[0] + way.ceiling(way.tail) ? free(eye, p) : !seen(eye.x, eye.y, eye.z, ...p)), (from) => {
            inView.look(from);
            saved.all++;
            if (!inView[what]) saved[what]++;
            return inView[what];
          });
          if (n) bad.push(`${where}, turn ${turn}: ${n} of ${targets.length} places of the ${what}`);
        }
      }
    }
    assert.ok(places.length > 12, `Pintu ${way.name}, ${way.lanes}: ${places.length} places`);
    assert.deepEqual(bad, [], `Pintu ${way.name}, ${way.lanes}`);
  }
  assert.ok(saved.street > saved.all / 4 && saved.hall > saved.all / 4, `of ${saved.all} pictures ${saved.street} are without the street and ${saved.hall} without the hall`);
});
