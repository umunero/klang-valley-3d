// How long each step of building KG18A takes, cold: node bukitbintang/steps.mjs [plain]
import '../../../tests/looks.js';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { Build } from '../../../src/world/build.js';
globalThis.document ??= { createElement: () => createCanvas(1, 1) };
const { Terrain, unpackHeights } = await import('../../../shared/terrain.js'), { Network } = await import('../../../src/transit/network.js'), { Stations } = await import('../../../src/transit/stations.js'), { Solids } = await import('../../../src/world/solids.js');
const data = (path) => fs.readFileSync(new URL(`../../../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin')))), st = network.stations.find((s) => Object.values(s.codes).includes('KG18A'));
const steps = []; let faces = 0;
const make = Build.prototype.face; Build.prototype.face = function (...a) { faces++; return make.apply(this, a); };
const world = { terrain, tiles: new Map(), holes: new Map(), cuts: new Map(), surface: new THREE.Group(), group: new THREE.Group(), keepClear() {}, finished() {}, chores: {
  add(work, { done }) { for (;;) { const f = faces, t = performance.now(), { done: over } = work.next(); steps.push({ ms: performance.now() - t, faces: faces - f, n: steps.length }); if (over) break; } done(); return { over: true }; }, finish() {}, cancel() {} } };
world.solids = new Solids(world);
const stations = new Stations(network, world, { keepClear() {} }, { plain: process.argv[2] === 'plain', shadows: false, shells: 100, halls: 100 }), s = stations.list[st.id];
for (const other of stations.list) other.away = Infinity;
stations.need(s);
console.log(steps.length, 'steps', steps.reduce((m, q) => m + q.ms, 0).toFixed(0), 'ms,', faces, 'faces');
console.log(steps.sort((p, q) => q.ms - p.ms).slice(0, 22).map((q) => `#${q.n} ${q.ms.toFixed(1)} ms ${q.faces}`).join('\n'));
