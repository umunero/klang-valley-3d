// One station with everything in it, in just enough of a city: for own.test.js and exits.test.js.

import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { know } from '../src/stations/index.js';
import { Network, Path } from '../src/transit/network.js';
import { Stations } from '../src/transit/stations.js';
import { Solids } from '../src/world/solids.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packed = zlib.gunzipSync(data('ground.bin'));
// The rails and how the trains run on them are the same for every station made here: that is worked out once. Each of the rails belongs to one
// line and one direction, so there is only one answer to how fast the trains are on it.
class Rails extends Path {
  known = new Map();
  speeds(...how) { return (this.limits ??= super.speeds(...how)); }
  run(limits, from, to, ...how) {
    const key = `${from} ${to}`;
    if (!this.known.has(key)) this.known.set(key, super.run(limits, from, to, ...how));
    return this.known.get(key);
  }
}
const { paths, tracks, switches, ...transit } = JSON.parse(zlib.gunzipSync(data('transit.bin'))), rails = { paths: paths.map((p) => new Rails(p)), tracks, switches }, others = JSON.stringify(transit);
for (const t of [...tracks, ...switches]) Object.values(Object.freeze(t)).forEach(Object.freeze); // who wants to change them needs their own
export const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));

// change: what is different about the station, before anything of it is made. It gets the network too. file: what it brings of its own.
// options: what the stations are told to do, like { plain: true }.
let files = 0;
export function built(code, change = () => {}, file = null, options = {}) {
  const network = new Network({ ...JSON.parse(others), ...rails }), st = network.stations.find((s) => Object.values(s.codes).includes(code));
  change(st, network);
  if (file) {
    const own = `own${files++}`;
    st.codes = { ...st.codes, own };
    know({ id: own, x: 0, z: 0, r: 1, ...file }, { codes: [own] });
  }
  const world = { terrain, tiles: new Map(), holes: new Map(), cuts: new Map(), bare: new Map(), under: new Map(), surface: new THREE.Group(), group: new THREE.Group(), keepClear() {}, finished() {}, chores: {
    add(work, { done }) { for (const _ of work); done(); return { over: true }; }, finish() {}, cancel() {} } };
  world.solids = new Solids(world);
  const stations = new Stations(network, world, { keepClear() {} }, { plain: false, shadows: false, shells: 100, halls: 100, ...options });
  const s = stations.list[st.id];
  for (const other of stations.list) other.away = Infinity; // there is only this one
  stations.need(s);
  return Object.assign(s, { all: stations, world, solids: world.solids });
}
built.network = () => ({ ...JSON.parse(others), ...rails }); // what a Network is made of

// The corners of all boards of one kind, four for each, as [along the platform, up, across].
export function hung(s, material) {
  const { tx, tz } = s.st, p = s.inner.objects.find((o) => o.material === material)?.geometry.attributes.position, out = [];
  for (let i = 0; p && i + 3 < p.count; i += 4) out.push([0, 1, 2, 3].map((k) => [p.getX(i + k) * tx + p.getZ(i + k) * tz, p.getY(i + k), p.getZ(i + k) * tx - p.getX(i + k) * tz]));
  return out;
}

// All corners in one colour, as [along the platform, up from the rails, across it].
export function painted(s, hex, part = 'inner') {
  const want = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255], { tx, tz } = s.st, out = [];
  for (const { geometry: { attributes: { position: p, aPaint: c } } } of s[part].objects) {
    for (let i = 0; c && i < c.count; i++) {
      if (want.some((v, k) => c.array[i * c.itemSize + k] !== v)) continue;
      const x = p.getX(i), z = p.getZ(i);
      out.push([x * tx + z * tz, p.getY(i), z * tx - x * tz]);
    }
  }
  return out;
}
