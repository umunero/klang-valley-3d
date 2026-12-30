// An empty world for a piece of a station: what it draws, what people stand on there and what holds them back. For flights.test.js and
// open.test.js. Station and world coordinates are the same: u is x, v is z.

import assert from 'node:assert/strict';
import { Player } from '../src/life/player.js';
import { Build } from '../src/world/build.js';
import { Solids } from '../src/world/solids.js';

// make(t) draws, as the files of the stations do. more: what is different about t.
export function stage(make, more = {}) {
  const walls = [], floors = [], boards = [], b = new Build(), g = new Build(), s = { r: 10, x: 0, z: 0 };
  const t = {
    b, g, s, st: { x: 0, y: 0, z: 0, tx: 1, tz: 0 }, plain: false, move: (x, y, z) => [x, y, z], part: (name) => name, signs: { add: (corners, name) => boards.push({ corners, name }) },
    wall: (x0, z0, x1, z1, lo, hi) => walls.push(x0, z0, x1, z1, lo, hi), lintel() {},
    floor: (p) => { const q = p.map(([x, y, z]) => [x, z, y]); for (let i = 2; i < q.length; i++) floors.push(...q[0], ...q[i - 1], ...q[i]); }, ...more,
  };
  b.move = g.move = t.move;
  for (const _ of make(t) ?? []) void _;
  const solids = new Solids({ terrain: { at: () => 200 }, tiles: new Map(), underground: true });
  solids.add(0, 0, 200, walls, floors);
  return { t, s, b, g, boards, walls, solids, faces: faces(b) };
}

// Every triangle: its corners and the way it looks.
const faces = ({ pos, dir, idx }) => Array.from({ length: idx.length / 3 }, (_, i) => {
  const c = [0, 1, 2].map((k) => idx[i * 3 + k]);
  return { p: c.map((n) => [pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]]), n: [0, 1, 2].map((k) => dir[c[0] * 4 + k] / 127) };
});

// The heights of all that is drawn over or below a place and looks up (to: 1) or down (-1). least: so much of that way it has to look, 1 is level.
export function heights(list, x, z, to, least = 0.5) {
  const out = [];
  for (const { p: [a, b, c], n } of list) {
    if (n[1] * to < least) continue;
    const d = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]), q = ((x - a[0]) * (c[2] - a[2]) - (z - a[2]) * (c[0] - a[0])) / d, r = ((b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0])) / d;
    if (q >= 0 && r >= 0 && q + r <= 1) out.push(a[1] + q * (b[1] - a[1]) + r * (c[1] - a[1]));
  }
  return out.sort((p, q) => p - q);
}

// Somebody who walks from place to place, [x, z], and pushes a little to a side with `aside`. Every step can be looked at.
export function walk(solids, places, y, { aside = 0, look = () => {}, most = 9000 } = {}) {
  const player = Object.create(Player.prototype), [[x, z]] = places;
  Object.assign(player, { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });
  player.place(x, y, z);
  for (let i = 1; i < places.length; i++) {
    const [px, pz] = places[i - 1], [tx, tz] = places[i], l = Math.hypot(tx - px, tz - pz), way = [(tx - px) / l, (tz - pz) / l];
    for (let n = 0; ; n++) {
      const left = (tx - player.x) * way[0] + (tz - player.z) * way[1];
      if (left < 0.1) break;
      assert.ok(n < most, `stuck at ${player.x.toFixed(1)}, ${player.z.toFixed(1)}, ${left.toFixed(1)} m before ${places[i]}`);
      const before = player.y;
      player.walk(1 / 30, { x: 0, y: 0.5 }, Math.atan2(-(way[0] - way[1] * aside), -(way[1] + way[0] * aside)), { solids });
      assert.ok(player.ground, `falls at ${player.x.toFixed(1)}, ${player.z.toFixed(1)}`);
      look(player, player.y - before);
    }
  }
  return player;
}
