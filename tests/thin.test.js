// Posts of the roofs and the handrails in the middle of wide stairs: nobody walks through them, the camera looks past them, and the
// guide leads along the side of a handrail on which somebody walks. Run: node --test tests/thin.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { FLOOR, toWorld } from '../shared/station.js';
import { Follow, Player } from '../src/life/player.js';
import { Solids } from '../src/world/solids.js';

await import('./looks.js');
const { stations, world } = await import('./place.js');
const { play } = await import('./walker.js');
const DT = 1 / 30;

const only = (s) => { for (const o of stations.list) o.away = Infinity; stations.need(s); };

// Upright pieces of a roof that stand on a platform, one place for each post, as [along it, across it].
function postsOf(s) {
  const { st: { tx, tz }, L } = s, found = [];
  for (const { geometry: { attributes: { position: p }, index } } of s.outer.objects) for (let i = 0; index && i + 2 < index.count; i += 3) {
    const c = [0, 1, 2].map((k) => index.getX(i + k)).map((k) => [p.getX(k) * tx + p.getZ(k) * tz, p.getY(k) - FLOOR, p.getZ(k) * tx - p.getX(k) * tz]);
    const [lo, hi] = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => f(...c.map((q) => q[k]))));
    if (Math.abs(lo[1]) > 0.03 || hi[1] < 1.7 || hi[0] - lo[0] > 0.4 || hi[2] - lo[2] > 0.4) continue;
    const u = (lo[0] + hi[0]) / 2, v = (lo[2] + hi[2]) / 2;
    if (Math.abs(u) > L.long - 1 || !L.platforms.some((q) => v > q.a(u) && v < q.b(u))) continue;
    const near = found.find((q) => Math.hypot(q.u - u, q.v - v) < 0.45);
    if (near) for (const k of [0, 1]) [near.lo[k], near.hi[k]] = [Math.min(near.lo[k], lo[k * 2]), Math.max(near.hi[k], hi[k * 2])];
    else found.push({ u, v, lo: [lo[0], lo[2]], hi: [hi[0], hi[2]] });
  }
  return found.map(({ lo, hi }) => [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2]);
}

test('nobody walks through a post of a roof, at any station with one on its platforms', () => {
  const open = [];
  let posts = 0;
  for (const s of stations.list) {
    if (s.kind === 'under' || s.vault) continue; // a vault stands beside the platforms
    only(s);
    for (const [u, v] of postsOf(s)) {
      posts++;
      const [x, z] = toWorld(s.st, u, v), y = s.st.y + FLOOR;
      if (!world.solids.push(x, z, 0.2, y + 0.45, y + 1.5).hit) open.push(`${Object.values(s.st.codes)[0]} at ${u.toFixed(1)}, ${v.toFixed(1)}`);
    }
    for (const part of ['inner', 'outer']) stations.drop(s, part);
  }
  assert.ok(posts > 700, `only ${posts} posts looked at`);
  assert.equal(open.length, 0, `${open.length} of ${posts}: ${open.slice(0, 9).join(' | ')}`);
});

test('what is thin stops people, but does not move the camera', () => {
  const seen = [[], [[-0.15, 1, 0.15, 1, -1, 3], [0, 0.85, 0, 1.15, -1, 3]].flat()].map((thin) => {
    const w = { tiles: new Map(), underground: true }, solids = (w.solids = new Solids(w)), camera = new THREE.PerspectiveCamera(), follow = new Follow(camera), at = [];
    solids.add(0, 0, 9, [], [], [], [], thin);
    assert.equal(solids.push(0.1, 1, 0.32, 0.45, 1.5).hit, thin.length > 0);
    assert.equal(solids.sweep(0, 0.6, 3, 0, 0.6, -1, 0.3) < 1, thin.length > 0);
    assert.equal(solids.clear(0, 0.6, 3, 0.01, 0.6, -1) < 1, thin.length > 0);
    // Somebody walks past it, and it comes between them and the camera.
    for (let x = -3; x < 3; x += 0.05) {
      follow.update(1 / 60, x, 0, 0, { solids });
      at.push(camera.position.toArray());
    }
    return at;
  });
  assert.deepEqual(seen[1], seen[0]);
});

// Every flight with a handrail in the middle.
const passages = new Set(stations.list.map((s) => s.passage).filter(Boolean));
const flights = [...passages].flatMap((passage) => passage.parts.filter((p) => p.split).map((part) => ({ passage, part })));

// A place on a flight: s metres from its foot, aside metres from the handrail.
function on({ passage, part }, s, aside) {
  const st = passage.frames[part.f], k = Math.sign(part.head - part.foot), m = part.along === 'v' ? (part.u0 + part.u1) / 2 : (part.v0 + part.v1) / 2, a = part.foot + k * s;
  const [x, z] = part.along === 'v' ? toWorld(st, m + aside, a) : toWorld(st, a, m + aside);
  return { x, y: passage.floor(part, x, z), z };
}
const near = (passage) => { for (const o of stations.list) o.away = Infinity; for (const st of passage.stations) if (st) stations.need(stations.list[st.id]); };
const below = (part, y) => { world.underground = y < (part.top ?? (part.deep ? Infinity : -Infinity)); };

test('nobody walks through the handrail in the middle of wide stairs', () => {
  assert.equal(flights.length, 10);
  for (const flight of flights) {
    const { passage, part } = flight, long = Math.abs(part.head - part.foot);
    near(passage);
    for (let s = 0.5; s < long - 0.4; s += 0.7) for (const side of [-1, 1]) {
      const from = on(flight, s, side * 0.7), to = on(flight, s, -side * 3), player = Object.create(Player.prototype);
      below(part, from.y);
      Object.assign(player, { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });
      player.place(from.x, from.y, from.z);
      for (let n = 0; n < 30; n++) player.walk(DT, { x: 0, y: 1 }, Math.atan2(player.x - to.x, player.z - to.z), { solids: world.solids });
      const m = on(flight, s, 0), left = ((player.x - m.x) * (from.x - m.x) + (player.z - m.z) * (from.z - m.z)) / 0.7;
      assert.ok(left > 0.25, `${passage.stations[0].name}, ${part.id}: through it ${s.toFixed(1)} m from its foot (${left.toFixed(2)})`);
    }
  }
});

test('on both sides of the handrail the guide leads on, up and down, and never across', () => {
  const bad = [];
  let walks = 0;
  for (const flight of flights) {
    const { passage, part } = flight, long = Math.abs(part.head - part.foot), name = `${passage.stations[0].name}, ${part.id}`;
    near(passage);
    // For every way that leads up or down these stairs
    for (const goal of Object.keys(passage.plan.goals)) {
      const { next } = passage.to(goal), ends = part.points.filter((p) => part.points.some((q) => next[p.i] === q.i));
      if (!ends.length) continue;
      const [a] = ends, b = passage.points[next[a.i]], up = b.y > a.y;
      for (const side of [-0.7, 0.7]) for (const s of [0.8, long / 2, long - 0.8]) {
        const at = on(flight, s, side), game = play(at), { player, guide, travel } = game, end = up ? long : 0;
        walks++;
        let gone = false, last = null, turns = 0;
        const [from, to] = [0, 1].map((k) => ({ station: passage.stations[k]?.id ?? passage.stations[0].id }));
        Object.assign(guide, { route: { legs: [{ kind: 'change', part: 'in', from, to }] }, index: 0, path: null, look: 0 });
        for (let n = 0; n < 1500 && !gone; n++) {
          below(part, player.y);
          const here = passage.part(player.x, player.y, player.z);
          if (here && here !== part) { gone = true; break; }
          travel.update(DT);
          guide.look -= DT;
          const p = guide.walkOn({ passage, part: here ?? part, station: passage.stations[0].id }, goal);
          const foot = on(flight, 0, 0), head = on(flight, long, 0), ahead = ((p.x - player.x) * (head.x - foot.x) + (p.z - player.z) * (head.z - foot.z)) / long;
          if (last !== null && Math.sign(ahead) !== last) turns++;
          last = Math.sign(ahead);
          player.walk(DT, { x: 0, y: 0.5 }, Math.atan2(player.x - p.x, player.z - p.z), { solids: world.solids });
        }
        const here = on(flight, end, 0);
        if (!gone || turns || Math.abs(player.y - here.y) > 0.6) bad.push(`${name} to ${goal}, ${side} m beside it from ${s.toFixed(1)} m: ${gone ? `out at the wrong end or back (${turns})` : 'stuck'}`);
      }
    }
  }
  assert.ok(walks > 100, `${walks} walks`);
  assert.equal(bad.length, 0, `${bad.length} of ${walks}: ${bad.slice(0, 9).join(' | ')}`);
});
