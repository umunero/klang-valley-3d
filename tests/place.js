// Two stations and the way on foot between them, built as in the game but without pictures: for the tests of these ways and of
// their signs. joined('KJ13', 'AG7') builds those of Masjid Jamek, the lower one comes first.

import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { familyOf } from '../src/transit/cars.js';
import { Network } from '../src/transit/network.js';
import { PLACES, waysOneByOne } from '../src/transit/passage.js';
import { Planner } from '../src/transit/planner.js';
import { Signs } from '../src/transit/signs.js';
import { Stations } from '../src/transit/stations.js';
import { Solids } from '../src/world/solids.js';
import { extra } from './extra.js';

globalThis.document ??= { createElement: () => createCanvas(8, 8) };

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packed = zlib.gunzipSync(data('ground.bin'));
export const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
export const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));
if (extra.length) for (const _ of waysOneByOne(network.stations, [...PLACES, ...extra]));
export const planner = new Planner(network);
for (const l of network.lines) l.family = familyOf(l.id);
export const by = (code) => network.stations.find((st) => Object.values(st.codes).includes(code));
export const line = (id) => network.lines.find((l) => l.id === id);
export const stop = (id, d, st) => line(id).stops[d].find((q) => q.station === st);

// Just enough of a city to build the stations in.
export const world = { terrain, tiles: new Map(), holes: new Map(), cuts: new Map(), bare: new Map(), under: new Map(), surface: new THREE.Group(), group: new THREE.Group(), keepClear() {}, finished() {}, underground: false, chores: {
  add(work, { done }) { for (const _ of work); done(); return { over: true, done }; }, finish(job) { job.done(); }, cancel() {} } };
world.solids = new Solids(world);
export const stations = new Stations(network, world, { keepClear() {} }, { shadows: false, shells: 100, halls: 100 });

export function joined(lower, upper) {
  const low = by(lower), high = by(upper), passage = stations.passages.get(low.id);

  // Nothing between two places: no wall and no floor.
  const sight = (...ray) => world.solids.clear(...ray) === 1 && world.solids.between(...ray, 0) === 1 && !ceiling(...ray);

  // The ceiling of a raised hall is only drawn. It is open where the stairs come up.
  const ceiling = (...ray) => passage.stations.slice(1).some((st) => over(st, ...ray));
  function over(st, x0, y0, z0, x1, y1, z1) {
    const t = (st.y - 2.05 - y0) / (y1 - y0), { hall, v0, v1, stairs } = stations.list[st.id].L;
    if (!(t > 0 && t < 1)) return false;
    const dx = x0 + (x1 - x0) * t - st.x, dz = z0 + (z1 - z0) * t - st.z, u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx;
    return Math.abs(u) < hall.u && v > v0 && v < v1 && !stairs.some((q) => (u - q.u0) * (u - q.u1) < 0 && Math.abs(v - q.v) < 1.3);
  }

  // Everything with a text or a picture on it, as four corners in the world: bottom left, bottom right, top right, top left.
  const boards = [], { add } = Signs.prototype;
  for (const st of passage.stations) {
    Signs.prototype.add = function (points, part) {
      boards.push(points.map(([x, y, z]) => [st.x + x, st.y + y, st.z + z]));
      return add.call(this, points, part);
    };
    stations.need(stations.list[st.id]);
  }
  Signs.prototype.add = add;

  // The rooms somebody can look into from a part of the way: up or down the stairs that begin there, and to the next room.
  const beside = (p) => passage.parts.filter((q) => q === p || q.at.some((id) => p.at.includes(id)));
  const views = new Map(passage.parts.map((p) => [p, new Set(beside(p).flatMap(beside).map((q) => q.id))]));
  return { low, high, passage, boards, sight, looksInto: (from, id) => views.get(from).has(id) };
}
