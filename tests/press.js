// The real player walks against edges, corners and doors, with speed, and this tells where somebody falls. walk() in rails.js is simpler: there nobody ever is in the air, and
// so nobody flies over the rail of a lower flight. For corners.test.js, road-rails.test.js and bridge-doors.test.js.

import { Player } from '../src/life/player.js';
import { buildBuildings } from '../src/world/buildings.js';
import { buildRoads } from '../src/world/roads.js';
import { shoresOf } from '../src/world/shores.js';
import { Solids } from '../src/world/solids.js';
import { indexShores, indexWalls } from '../src/world/walls.js';
import { cityTile, terrain } from './streets.js';

// Metres: if the floor under the feet is suddenly so much lower, that is a fall. Less may be the way on to the next flight of stairs: DOWN in roads.js lets people step down
// 1.2 m there, and one step more on the stairs.
export const DEEP = 1.35;

// Goes from place to place, [x, z], for so many seconds to each at most. y: the height of the floor at the first one. how: { run: as fast as they can, dt: seconds from one picture
// to the next, in the city never more than 0.05, up: so many metres above the floor they begin, in the air }. Returns { x, y, z, fall, far }, fall: null or { x, z, deep }, the last place before it and how deep it is, far: how close they
// came to the last place, in metres.
export function go(solids, y, places, seconds = 4, { run = false, dt = 1 / 30, up = 0 } = {}) {
  const [[x, z], ...rest] = places, [ex, ez] = places.at(-1), p = Object.assign(Object.create(Player.prototype), { step: 0, stride: 0, sit: 0, air: 0, high: 0, held: false });
  p.place(x, solids.floor(x, z, y, 0.55), z, 0);
  let under = p.y, fall = null, far = Infinity;
  if (up) Object.assign(p, { y: p.y + up, ground: false });
  const step = (want, yaw) => {
    const { x, z } = p;
    p.walk(dt, want, yaw, { run, solids });
    const floor = p.ground ? p.y : solids.floor(p.x, p.z, p.y, 0.3);
    if (under - floor > DEEP) fall = { x, z, deep: under - floor };
    under = floor;
    far = Math.min(far, Math.hypot(ex - p.x, ez - p.z));
  };
  for (const [tx, tz] of rest) for (let t = 0; !fall && t < seconds && Math.hypot(tx - p.x, tz - p.z) > 0.15; t += dt) step({ x: 0, y: 1 }, Math.atan2(p.x - tx, p.z - tz));
  for (let t = 0; !fall && t < 1 && !p.ground; t += dt) step({ x: 0, y: 0 }, 0);
  return { x: p.x, y: p.y, z: p.z, fall, far };
}

// Presses from a place in so many directions, `far` metres. Returns the falls.
export function press(solids, y, [x, z], turns = 24, far = 5, how = {}) {
  const falls = [];
  for (let i = 0; i < turns; i++) {
    const a = ((i + 0.5) / turns) * 2 * Math.PI, { fall } = go(solids, y, [[x, z], [x + Math.cos(a) * far, z + Math.sin(a) * far]], far / 2.5, how);
    if (fall) falls.push(fall);
  }
  return falls;
}

// What one stands on and bumps into in a tile: its roads, and what more(walls) adds.
export function solidsOf(tile, land, more = () => {}) {
  const walls = [], { mesh, lifts, tops } = buildRoads(tile, land, 2, walls);
  more(walls);
  return { mesh, tile: { ox: tile.ox, oz: tile.oz, lifts, tops, walls: indexWalls(walls), shores: indexShores(shoresOf(tile)) } };
}
export const world = (land, ...tiles) => new Solids({ terrain: land, underground: false, tiles: new Map(tiles.map((t, i) => [i, t])) });

// Only the floors within r metres of a place: to find a floor is much quicker then.
export function around(t, x, z, r = 9) {
  const some = (list, near) => {
    const out = [];
    for (let i = 0; i < list.length; i += 9) if (near(list.subarray(i, i + 9))) out.push(...list.subarray(i, i + 9));
    return list.constructor.from(out);
  };
  return {
    ...t,
    lifts: some(t.lifts, ([ax, az, , bx, bz, , w]) => Math.max(ax, bx) > x - w - r && Math.min(ax, bx) < x + w + r && Math.max(az, bz) > z - w - r && Math.min(az, bz) < z + w + r),
    tops: some(t.tops, ([ax, az, , bx, bz, , cx, cz]) => Math.max(ax, bx, cx) > x - r && Math.min(ax, bx, cx) < x + r && Math.max(az, bz, cz) > z - r && Math.min(az, bz, cz) < z + r),
  };
}

const tiles = new Map();
// The tile of the real city at a place, as somebody walks there: its floors and walls, with the houses, and what more(tile) finds out about it.
export async function tileOver(x, z, more) {
  const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), key = `${tx},${tz}`;
  if (!tiles.has(key)) {
    const t = await cityTile(tx, tz), { tile } = solidsOf(t, terrain, (walls) => buildBuildings({ ...t, all: t.buildings }, terrain, 2, walls));
    tiles.set(key, { ...tile, ...more(t) });
  }
  return tiles.get(key);
}
