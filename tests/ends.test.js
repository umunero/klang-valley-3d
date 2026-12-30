// No footbridge near a station ends in the air. Run: node --test tests/ends.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { ROAD } from '../shared/kinds.js';
import { EXIT, stationLayout } from '../shared/station.js';
import { SITES } from '../shared/stations.js';
import { tileAt } from './map.js';
import { network, terrain } from './place.js';

const pairs = (list, ox, oz) => Array.from({ length: list.length / 2 }, (_, i) => [list[i * 2] + ox, list[i * 2 + 1] + oz]);
const beside = ([x, z], a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return { far: Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz), high: a[2] + t * (b[2] - a[2]) };
};
const within = (ring, [x, z]) => ring.reduce((odd, [bx, bz], i) => {
  const [ax, az] = ring.at(i - 1);
  return bz > z !== az > z && x < ((ax - bx) * (z - bz)) / (az - bz) + bx ? !odd : odd;
}, false);

const tiles = new Map();
function read(i, j) {
  const key = `${i} ${j}`;
  if (!tiles.has(key)) {
    const { ox, oz, roads, buildings } = tileAt(i, j);
    tiles.set(key, {
      ways: roads.filter((e) => e.lift).map((e) => ({ cls: e.cls, half: e.width / 2, p: pairs(e.pts, ox, oz).map((q, k) => [...q, e.lift[k]]) })),
      houses: buildings.map((b) => ({ h: b.h, bridge: b.bridge, ring: pairs(b.rings[0], ox, oz) })),
    });
  }
  return tiles.get(key);
}

const closed = [], through = new Set(), holes = [];
test('near a station a footbridge reaches a hall, a platform, a building or another way, or it comes down', () => {
  const loose = new Set(), own = new Set(), fine = new Set(), same = (a, b) => Math.abs(a - b) < 1.5;
  const touches = (p, a, b, room) => { const { far, high } = beside(p, a, b); return far < room && same(high, p[2]); };
  let ends = 0;
  for (const st of network.stations) {
    const approved = SITES.some((s) => s.codes.some((c) => Object.values(st.codes).includes(c))); // with parts of their own
    const near = [], reach = (v, d) => Math.floor((v + d) / 1000);
    for (let i = reach(st.x, -230); i <= reach(st.x, 230); i++) for (let j = reach(st.z, -230); j <= reach(st.z, 230); j++) near.push(read(i, j));
    const ways = near.flatMap((t) => t.ways), houses = near.flatMap((t) => t.houses), { hall, long, v0, v1 } = stationLayout(st);
    for (const way of ways) for (const p of way.cls >= ROAD.path ? [way.p[0], way.p.at(-1)] : []) {
      if (p[2] < 1.5 || Math.hypot(p[0] - st.x, p[1] - st.z) > 200) continue;
      ends++;
      if (ways.some((w) => w !== way && w.p.some((q, k) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.6 && same(q[2], p[2])) || (k && touches(p, w.p[k - 1], q, w.half + 0.6))))) continue;
      if (houses.some((b) => (b.h > p[2] + 0.5 || b.bridge) && (within(b.ring, p) || b.ring.some((q, k) => beside(p, b.ring.at(k - 1), q).far < 2.5)))) continue;
      const dx = p[0] - st.x, dz = p[1] - st.z, u = dx * st.tx + dz * st.tz, v = dz * st.tx - dx * st.tz, y = terrain.at(p[0], p[1]) + p[2] - st.y;
      const on = (end, high) => st.kind === 'high' && Math.abs(u) < end + 0.3 && v > v0 - 0.3 && v < v1 + 0.3 && Math.abs(y - high) < 0.5;
      if (!approved && on(hall.u1, hall.y)) { // a door is there, as wide as the bridge
        const door = st.doors.find((d) => Math.abs(d.u - u) < 0.3 && d.side === Math.sign(v - (v0 + v1) / 2));
        if (door && Math.abs(door.u - u) + way.half <= (door.wide ?? EXIT) / 2 + 0.12) through.add(`${Object.values(st.codes)[0]} ${door.u}`);
        else closed.push(`${st.name}: ${u.toFixed(1)}, ${v.toFixed(1)}, ${way.half * 2} m wide`);
      }
      if (!approved && on(long, 0)) { // both corners of its end reach the platforms too, or one falls beside it
        const [qx, qz] = way.p.at(way.p[0] === p ? 1 : -2), l = Math.hypot(p[0] - qx, p[1] - qz) || 1;
        for (const side of [-way.half, way.half]) {
          const cx = dx - ((p[1] - qz) / l) * side, cz = dz + ((p[0] - qx) / l) * side, cu = cx * st.tx + cz * st.tz, cv = cz * st.tx - cx * st.tz, far = Math.hypot(Math.max(0, Math.abs(cu) - long), Math.max(0, v0 - cv, cv - v1));
          if (far > 0.35) holes.push(`${st.name}: ${p[0].toFixed(1)}, ${p[1].toFixed(1)}, ${far.toFixed(2)} m`);
        }
      }
      (on(hall.u1, hall.y) || on(long, 0) ? fine : approved ? own : loose).add(`${p[0].toFixed(1)},${p[1].toFixed(1)}`);
    }
  }
  assert.ok(ends > 500, `${ends}`);
  // What the files of the approved stations build: seen in pictures, 28 December 2026.
  assert.deepEqual([...own].filter((p) => !fine.has(p)).sort(), [
    '-1825.5,1705.4', // Pasar Seni: the landing of exit E
    '-25.2,1323.7', '-29.1,1361.9', // Bukit Bintang: the lift, the low ramp
    '-4298.7,4281.8', // Abdullah Hukum: the top of exit B
    '-529.0,1921.8', // Hang Tuah: the house at the end of the glazed bridge
    '-67.1,1650.8', // Imbi: the wall of Berjaya Times Square
  ]);
  // Steps up to the end of the platform at Titiwangsa, as they are on the map.
  assert.deepEqual([...loose].filter((p) => !fine.has(p) && !own.has(p)), ['-1800.3,-1669.5']);
});

test('a footbridge that reaches the platforms leaves no hole beside its end', () => assert.deepEqual(holes, []));

test('where a footbridge of the map reaches a raised hall there is a door, and behind every such door a bridge', () => {
  assert.deepEqual(closed, []);
  const doors = network.stations.flatMap((st) => st.doors.map((d) => `${Object.values(st.codes)[0]} ${d.u}`));
  assert.equal(doors.length, 9);
  for (const door of doors) assert.ok(through.has(door), `${door}: no bridge`);
  for (const st of network.stations) if (st.doors.length) assert.ok(st.exits.length < 4, `${st.name}: its sign for the bridge has the place of a fourth exit`);
});
