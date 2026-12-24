// The guide leads through the stations that stand on the ground or above it: from anywhere on a platform to every exit, in from
// the street, and from one platform to the other. Somebody who walks straight to each point it shows has to get there.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toWorld } from '../shared/station.js';
import { built, terrain } from './built.js';
import { led } from './walker.js';
import { Guide } from '../src/transit/guide.js';

// One station of each kind: one platform, between the tracks, beside them (with the exits at the ends, in the middle, only one), on
// the ground, and half below it.
const KINDS = ['KJ37', 'KJ31', 'KJ33', 'KJ22', 'KJ18', 'AG18', 'KT5', 'AG12', 'KJ4', 'MR7'];
const stationOf = (code) => (stationOf[code] ??= built(code));

// The parts of a route that lead out of a station, or in to a train at one of its platforms.
function legsOf(s, exit, platform, out) {
  const { st } = s, e = s.exits[exit], stop = s.edges.find((q) => q.platform === platform && q.stops.length)?.stops[0];
  const mid = { x: st.x, z: st.z, name: st.name, station: st.id }, spot = { ...mid, x: e.sx, z: e.sz, exit };
  const shop = { x: e.sx + Math.cos(e.out) * 40, z: e.sz + Math.sin(e.out) * 40, name: 'a shop' }, walk = { kind: 'walk', seconds: 60, metres: 60 };
  if (out) return { from: mid, to: shop, end: shop, legs: [{ ...walk, part: 'out', from: mid, to: spot }, { ...walk, part: 'street', from: spot, to: shop }] };
  const train = { line: stop.line.index, d: stop.d, towards: '' };
  return { from: shop, to: mid, end: mid, legs: [{ ...walk, part: 'in', from: spot, to: mid }, { ...train, kind: 'wait', seconds: 60, station: st.id }, { ...train, kind: 'ride', seconds: 60, stations: [st.id, st.id] }] };
}

// Where people stand on a platform: beside each track, before, between and behind the stairs, and in the middle between the stairs.
function places({ st, L }, platform) {
  const p = L.platforms[platform], stairs = L.stairs.filter((q) => q.platform === platform), y = (st.stacked ? st.ys[platform] : st.y) + 1.05;
  const at = (u, v) => { const [x, z] = toWorld(st, u, v); return { x, y, z, name: `${u}, ${v.toFixed(1)}` }; };
  const beside = p.edges.flatMap((e, i) => (e < 0 ? [] : [-22, -1, 22].map((u) => at(u, i ? p.b(u) - 1.2 : p.a(u) + 1.2))));
  return [...beside, at(0.5, stairs[0].v)];
}

test('the guide leads out of the train to every exit, without going back and forth', () => {
  for (const code of KINDS) {
    const s = stationOf(code);
    for (const [exit, e] of s.exits.entries()) {
      const outside = ({ player }) => Math.hypot(player.x - e.sx, player.z - e.sz) < 3 && Math.abs(player.y - terrain.at(player.x, player.z)) < 0.3;
      for (const platform of s.L.platforms.keys()) {
        for (const from of places(s, platform)) {
          const name = `${code}, exit ${exit}, from ${from.name} on platform ${platform}`;
          try {
            assert.deepEqual(led(s, legsOf(s, exit, platform, true), from, (game) => game.guide.leg.part === 'street' && outside(game)), { legs: 'out street', back: 0 });
          } catch (e) {
            assert.fail(`${name}: ${e.message}`);
          }
        }
      }
    }
  }
});

test('the guide leads in from the street to every platform, without going back and forth', () => {
  for (const code of KINDS) {
    const s = stationOf(code);
    for (const [exit, e] of s.exits.entries()) {
      for (const platform of s.L.platforms.keys()) {
        // Straight towards the stairs, and from both sides, as far as there is a street.
        for (const turn of [0, 1.2, -1.2]) {
          const x = e.sx + Math.cos(e.out + turn) * 5, z = e.sz + Math.sin(e.out + turn) * 5, v = (z - s.st.z) * s.st.tx - (x - s.st.x) * s.st.tz;
          if (v > s.L.v0 - 1 && v < s.L.v1 + 1) continue;
          try {
            assert.deepEqual(led(s, legsOf(s, exit, platform, false), { x, y: terrain.at(x, z), z }, ({ travel }) => travel.at?.on && travel.at.platform === platform), { legs: 'in', back: 0 });
          } catch (error) {
            assert.fail(`${code}, exit ${exit}, to platform ${platform}, turned ${turn}: ${error.message}`);
          }
        }
      }
    }
  }
});

test('on the stairs between platform and hall people are still in the station', () => {
  for (const code of KINDS) {
    const s = stationOf(code), { st, L } = s;
    for (const q of L.stairs) {
      for (let t = 0; t <= 1; t += 0.05) {
        const [x, z] = toWorld(st, q.u0 + (q.u1 - q.u0) * t, q.v - 0.5), floor = (st.stacked ? st.ys[q.platform] : st.y) + 1.05, y = st.y + L.hall.y + (floor - st.y - L.hall.y) * t;
        assert.ok(s.all.locate(x, y, z)?.s === s, `${code}: ${t.toFixed(2)} of the way up the stairs at ${q.u0}`);
      }
    }
  }
});

test('the guide leads from the wrong platform to the right one', () => {
  for (const code of ['KJ33', 'KJ18', 'AG12', 'KJ4']) {
    const s = stationOf(code);
    for (const platform of [0, 1]) {
      const { legs, ...route } = legsOf(s, 0, 1 - platform, false);
      for (const from of places(s, platform)) {
        try {
          assert.deepEqual(led(s, { ...route, legs: legs.slice(1) }, from, ({ travel }) => travel.at?.on && travel.at.platform === 1 - platform), { legs: 'wait', back: 0 });
        } catch (error) {
          assert.fail(`${code}, from ${from.name} on platform ${platform}: ${error.message}`);
        }
      }
    }
  }
});

test('where no way leads to an entrance the arrow does not swing back and forth', () => {
  // A wall stands between the end of the way and the entrance. The way ends 15 m before it.
  const player = { x: 0, y: 0, z: 0 }, goal = { x: 40, y: 0, z: 0 }, end = { x: 25, y: 0, z: 0, near: 3.5, left: 0 };
  const guide = new Guide({ player, world: { findWay: () => new Promise(() => {}), solids: { version: 1 } } }, null), seen = [];
  guide.way = { goal, station: 7, points: [{ x: 0, y: 0, z: 0, left: 25 }, end], i: 1, off: 0, left: 25, real: true, open: false, version: 1 };
  for (; player.x < 38; player.x += 0.5) {
    const to = guide.along(goal, 7);
    if (seen.at(-1) !== to) seen.push(to);
  }
  assert.deepEqual(seen.map((p) => p.x), [25, 40], 'first to the end of the way, then to the entrance');
});
