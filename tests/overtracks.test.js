// Streets and footpaths over tracks in an open cutting (shared/overtracks.js), the ground that is open over such tracks, and how light it is in a train there. At Pasar
// Seni somebody walks over the tunnel. Run: node --test tests/overtracks.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { DOMMatrix } from '@napi-rs/canvas';
import { TILE } from '../shared/geo.js';
import { COVERS, topAt } from '../shared/overtracks.js';
import { SITES } from '../shared/stations.js';
import { dig } from '../src/transit/cover.js';
import { Network } from '../src/transit/network.js';
import { Tracks } from '../src/transit/track.js';
import { makeTile } from '../src/world/make.js';
import { groundMesh } from '../src/world/paint.js';
import { Solids } from '../src/world/solids.js';
import { walk } from './rails.js';
import { above, cityTile, terrain } from './streets.js';

globalThis.DOMMatrix ??= DOMMatrix;

const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url)))));
const tiles = new Map(), world = { surface: new THREE.Group(), group: new THREE.Group(), terrain, keepClear() {}, finished() {}, rails: new Map(), under: new Map(), tiles, near: [], underground: false };
const solids = (world.solids = new Solids(world)), tracks = new Tracks(network, world, { shadows: false, view: 4300, lines: 1 });
const keyOf = (x, z) => `${Math.floor(x / TILE)}_${Math.floor(z / TILE)}`;

// The stretches of a track from one point to the next, with what is over it: kind and part as in lay() in src/transit/track.js. at(f, v, y): a place there, f from 0 to 1.
const stretches = tracks.tracks.filter((t) => t.l !== tracks.beam).flatMap((t) => Array.from({ length: t.s.length - 1 }, (_, i) => {
  const mix = (list, f) => list[i] + (list[i + 1] - list[i]) * f;
  return {
    t, i, kind: Math.max(t.kind[i], t.kind[i + 1]), part: t.part[i], long: t.s[i + 1] - t.s[i], line: network.lines[t.l].id, roof: t.part[i] === 1 ? tracks.roofAt(t, i) : null,
    at: (f, v = 0, y = 0) => [mix(t.x, f) - mix(t.dz, f) * v, mix(t.y, f) + y, mix(t.z, f) + mix(t.dx, f) * v],
  };
}));
const where = ({ line, at }) => `${line} at ${at(0.5).filter((_, k) => k !== 1).map(Math.round).join(', ')}`;
const cuttings = stretches.filter((q) => q.kind === 1 && !q.part), roofs = stretches.filter((q) => q.roof);

test('a street or a path on the ground crosses an open cutting on a roof', async () => {
  const found = new Set(), byTile = Map.groupBy(cuttings.flatMap((q) => [...new Set([keyOf(...plan(q.at(0))), keyOf(...plan(q.at(1)))])].map((key) => ({ q, key }))), ({ key }) => key);
  for (const [key, list] of byTile) {
    const { roads, ox, oz } = await cityTile(...key.split('_').map(Number));
    for (const { pts, n, lift } of roads) for (let i = 1; i < n; i++) {
      if (lift && Math.max(lift[i - 1], lift[i]) > 0.5) continue;
      const ax = pts[i * 2 - 2] + ox, az = pts[i * 2 - 1] + oz, ex = pts[i * 2] + ox - ax, ez = pts[i * 2 + 1] + oz - az;
      for (const { q } of list) {
        const [cx, , cz] = q.at(0), [dx, dz] = plan(q.at(1)).map((v, k) => v - [cx, cz][k]), det = ex * dz - ez * dx, u = ((cx - ax) * dz - (cz - az) * dx) / det, v = ((cx - ax) * ez - (cz - az) * ex) / det;
        if (u >= 0 && u <= 1 && v >= 0 && v <= 1) found.add(where(q));
      }
    }
  }
  assert.ok(byTile.size > 40, `${byTile.size} tiles`);
  assert.deepEqual([...found].sort(), ['KT at -4896, 26314', 'KT at -4900, 26312']); // a footpath beside Putrajaya Sentral: the map has no bridge there. It ends at the walls
});

test('over a cutting the ground is open from wall to wall, and over a street it is whole', () => {
  const grounds = new Map(), ground = (x, z) => {
    const key = keyOf(x, z);
    if (!grounds.has(key)) {
      const [ox, oz] = key.split('_').map((v) => v * TILE), mesh = groundMesh({ ox, oz }, terrain, world.rails.get(key) ?? [], world.under.get(key) ?? []);
      grounds.set(key, above([{ ...mesh, a: new Uint32Array((mesh.pos.length / 3) * 4) }, ox, oz]));
    }
    return grounds.get(key)(x, z).length > 0;
  };
  const closed = new Set(), open = new Set();
  for (const q of [...cuttings, ...roofs]) for (let f = 0.5 / Math.ceil(q.long); f < 1; f += 1 / Math.ceil(q.long)) for (const v of [-2.4, -1.2, 0, 1.2, 2.4]) {
    const nb = q.t.nb[q.i], beside = nb && Math.abs(nb) < 7 && v * Math.sign(nb) > Math.abs(nb) / 2; // there the other track counts
    if (beside || (q.roof?.roof && topAt(q.roof, ...plan(q.at(f))) - terrain.at(...plan(q.at(f))) < 0.15)) continue; // and where a roof only just comes out of the ground, that goes on for a bit
    const is = ground(...plan(q.at(f, v)));
    if (is && (!q.part || q.roof?.roof)) closed.add(where(q));
    if (!is && q.roof && !q.roof.roof) open.add(where(q));
  }
  assert.deepEqual([...closed], [], 'grass or paving over the rails');
  assert.deepEqual([...open], [], 'a hole in a street');
});

const plan = ([x, , z]) => [x, z];

test('a train has room below every roof, and nothing of the roof shines through the ground', () => {
  const names = new Set(), shine = new Set();
  for (const q of roofs) {
    names.add(q.roof.name);
    for (const k of [q.i, q.i + 1]) {
      const { top, under } = tracks.slab(q.t, k, q.roof);
      assert.ok(under > 3.84 && top - under >= 0.09, `${where(q)}: ${under.toFixed(2)} m over the rails, ${(top - under).toFixed(2)} m thick`);
    }
  }
  assert.deepEqual([...names].sort(), COVERS.map((c) => c.name).sort());
  // The ground is drawn up to 0.2 m farther away than it is (uPush in src/world/materials.js): what lies closer below it would be seen through it.
  for (const piece of tracks.pieces.filter((p) => roofs.some((q) => q.t === p.t && q.i >= p.from && q.i < p.to && !q.roof.roof))) {
    for (const _ of tracks.build(piece));
    for (const { parent, geometry: g, position: o } of piece.built) {
      if (parent === tracks.deep) continue;
      const pos = g.attributes.position, idx = g.index.array;
      for (let i = 0; i < idx.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(pos, idx[i + k]).add(o)), up = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
        if (up.y < -0.7 * up.length() || !up.length()) continue; // it looks down
        for (const p of [a, b, c, a.clone().add(b).add(c).divideScalar(3)]) {
          const s = roofs.find((q) => q.t === piece.t && !q.roof.roof && Math.hypot(...plan(q.at(0.5)).map((v, k) => v - (k ? p.z : p.x))) < q.long / 2 - 1);
          const deep = terrain.at(p.x, p.z) - p.y;
          if (s && deep > 0.001 && deep < 0.165) shine.add(`${where(s)}: ${deep.toFixed(2)} m`);
        }
      }
    }
    tracks.drop(piece);
  }
  assert.deepEqual([...shine], []);
});

test('two halves of a wall across two tracks stand in one line', () => {
  const walls = [], own = tracks.across;
  tracks.across = (...how) => walls.push(how);
  try {
    for (const piece of tracks.pieces) for (const _ of tracks.build(piece));
  } finally {
    delete tracks.across;
    for (const piece of tracks.pieces) tracks.drop(piece);
  }
  assert.equal(tracks.across, own);
  const ends = walls.map(([, t, k, into]) => ({ t, into, nb: t.nb[k], x: t.x[k] - (t.dz[k] * t.nb[k]) / 2, z: t.z[k] + (t.dx[k] * t.nb[k]) / 2, dx: t.dx[k], dz: t.dz[k] })).filter(({ nb }) => nb && Math.abs(nb) < 7);
  for (const { t, into, x, z, dx, dz } of ends) {
    const o = ends.filter((q) => q.t !== t && (q.dx * dx + q.dz * dz) * q.into * into > 0).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0], along = (o.x - x) * dx + (o.z - z) * dz, side = (o.z - z) * dx - (o.x - x) * dz;
    assert.ok(Math.abs(along) < 0.01 && Math.abs(side) < 0.09, `${network.lines[t.l].id} at ${x.toFixed(0)}, ${z.toFixed(0)}: ${along.toFixed(3)} m along, ${side.toFixed(3)} m to the side`);
  }
  assert.ok(ends.length > 24, `${ends.length} halves`);
});

test('in a train it is dark in a tunnel and below a roof, and light in an open cutting', () => {
  dig(network.paths, terrain, tracks.cuts);
  // The two mouths beside each other stand in one line, half way between the places where each would begin (sideBySide() in src/transit/track.js): so far the light may be off.
  const NEAR = 6, wrong = new Set(), cells = Map.groupBy(stretches.flatMap((q) => (q.kind ? [...new Set([0, 1].map((f) => plan(q.at(f)).map((v) => Math.floor(v / 100)).join()))].map((cell) => ({ q, cell })) : [])), ({ cell }) => cell);
  let dark = 0, light = 0;
  for (const path of network.paths) {
    const { id } = network.lines[path.line];
    for (let s = 1; s < path.length; s += 2) {
      const [x, y, z] = path.at(s, []);
      for (const { q } of cells.get([x, z].map((v) => Math.floor(v / 100)).join()) ?? []) {
        const [ax, , az] = q.at(0), dx = q.at(1)[0] - ax, dz = q.at(1)[2] - az, f = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), edge = 1 / q.long;
        if (f < edge || f > 1 - edge || Math.abs(q.at(f)[1] - y) > 0.3 || Math.hypot(q.at(f)[0] - x, q.at(f)[2] - z) > 0.3) continue;
        const is = q.kind === 2 || q.part === 1 || q.part === 3;
        if (path.dark.some(([a, b]) => s > a && s < b) !== is && !path.dark.some((way) => way.some((end) => Math.abs(end - s) < NEAR))) wrong.add(`${id} ${path.dir}, ${where(q)}: ${is ? 'light in a tunnel' : 'dark outside'}`);
        if (is) dark++;
        else light++;
        break;
      }
    }
  }
  assert.ok(dark > 20000 && light > 3000, `${dark} places in tunnels, ${light} outside`);
  assert.deepEqual([...wrong], []);
});

test('Pasar Seni: the ways on the roof of the tunnel lie on it, and lead through its doors', () => {
  const cover = COVERS.find((c) => c.name === 'Pasar Seni, the ramp'), { links } = SITES.find((s) => s.id === 'pasarseni'), [ramp, across, west, east] = links.slice(-10);
  for (const [x, z, h] of [...ramp, ...across]) assert.ok(Math.abs(terrain.at(x, z) + h - topAt(cover, x, z)) < 0.05, `${x}, ${z}: ${(terrain.at(x, z) + h - topAt(cover, x, z)).toFixed(3)} m over the roof`);
  for (const [k, line] of [west, east].entries()) {
    const [dx, dz, half] = cover.doors[k], near = Math.min(...line.map(([x, z]) => Math.hypot(x - dx, z - dz)));
    assert.ok(near < 0.1 && line.width <= half * 2 + 0.01, `${near.toFixed(2)} m from the middle of its door`);
  }
});

test('Pasar Seni: one walks over the tunnel to the bridge and down all stairs, and nobody falls on the rails', async () => {
  const [tx, tz] = [-2, 1], key = `${tx}_${tz}`, tile = await cityTile(tx, tz), job = { detail: 2, plain: false, paint: 64, trees: 1, rails: world.rails.get(key), under: world.under.get(key) };
  const steps = makeTile(tile, job, terrain);
  let made = steps.next();
  while (!made.done) made = steps.next();
  const { ox, oz } = tile, { lifts, tops, walls, shores, pavements } = made.value;
  tiles.set(key, { ox, oz, lifts, tops, walls, shores, pavements });
  for (const p of tracks.pieces) if (Math.hypot(p.x + 1848, p.z - 1400) < p.r + 120) for (const _ of tracks.build(p));
  const place = [-1848.5, 1408.2], go = (from, h, ...ways) => walk(solids, terrain, [from, ...ways], h), high = terrain.at(...place);
  const to = (what, [x, z], from, h, ...ways) => {
    const end = go(from, h, ...ways, [x, z]);
    assert.ok(Math.hypot(end.x - x, end.z - z) < 0.1, `${what}: only to ${end.x.toFixed(1)}, ${end.z.toFixed(1)}, ${end.up.toFixed(2)} m high`);
    return end.up;
  };
  const lift = topAt(COVERS.find((c) => c.roof), ...place) - high, on = (up, h, what) => assert.ok(Math.abs(up - h) < 0.12, `${what}: ${up.toFixed(2)} m high`);
  on(to('up the ramp', place, [-1842.6, 1373], 0, [-1844.4, 1382], [-1847.6, 1401]), lift, 'at the top');
  on(to('down the ramp', [-1842.6, 1373], place, lift, [-1847.6, 1401], [-1844.4, 1382]), 0, 'at the foot of the ramp');
  const west = [[-1853.1, 1407.9], [-1854.9, 1407.5]], bridge = [[-1867.1, 1407.2], [-1880, 1406.2], [-1892.9, 1405.2]];
  on(to('over the bridge', [-1904, 1403.1], place, lift, ...west, ...bridge), 2.65, 'at Dayabumi');
  on(to('back', place, [-1904, 1403.1], 2.65, ...bridge.reverse(), ...west.toReversed()), lift, 'back');
  const stairs = { west: [...west, [-1854.7, 1404.3], [-1853.97, 1398.57], [-1853.8, 1397.2]], east: [[-1843.86, 1408.9], [-1841.8, 1408.6], [-1841.39, 1404.1], [-1840.8, 1399.6], [-1840.6, 1398.2]], south: [[-1843.86, 1408.9], [-1841.8, 1409.3], [-1841.7, 1410.9], [-1841.8, 1416.4], [-1841.8, 1418]] };
  for (const [name, way] of Object.entries(stairs)) {
    on(to(`down the stairs in the ${name}`, way.at(-1), place, lift, ...way.slice(0, -1)), 0, name);
    on(to(`up the stairs in the ${name}`, place, way.at(-1), 0, ...way.slice(0, -1).reverse()), lift, name);
  }
  // The low walls hold: at the end over the rails, and on both sides
  for (const [x, z] of [[-1850, 1420], [-1847, 1420], [-1860, 1403], [-1836, 1402]]) {
    const end = go(place, lift, [-1848, 1404], [x, z]);
    assert.ok(end.up > 1.5 && Math.hypot(end.x - x, end.z - z) > 4, `off the roof: at ${end.x.toFixed(1)}, ${end.z.toFixed(1)}, ${end.up.toFixed(2)} m high`);
  }
  // The path along the river goes on below the bridge
  on(to('along the river', [-1858.07, 1412], [-1856.96, 1397], 0, [-1856.96, 1399.53]), 0, 'below the bridge');
});
