// The stairs of all stations below ground are open: no path, pavement or street of the map lies over them, and beside
// them nothing is missing. The ground itself is cut exactly there.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { DOMMatrix, createCanvas } from '@napi-rs/canvas';
import { fileOf, takeTile } from '../shared/pack.js';
import { toWorld } from '../shared/station.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Network } from '../src/transit/network.js';
import { Stations } from '../src/transit/stations.js';
import { cutOut } from '../src/world/cut.js';
import { makeTile } from '../src/world/make.js';
import { groundMesh } from '../src/world/paint.js';
import { buildRoads } from '../src/world/roads.js';
import { beyond, decode } from '../src/world/tile.js';
import { CEILINGS, FLOORS, HALL } from '../src/stations/bukitbintang/plan.js';
import { tunnelOf } from '../src/stations/hall/climb.js';
import { around, inside } from './entrances.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };
globalThis.DOMMatrix ??= DOMMatrix;

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packs = new Set(grid.files), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));

// The openings as the game makes them.
function openings(plain) {
  const world = { terrain, tiles: new Map(), holes: new Map(), cuts: new Map(), bare: new Map(), under: new Map(), surface: new THREE.Group(), group: new THREE.Group(), keepClear() {}, solids: { pits: [], add: () => ({}) } };
  const stations = new Stations(network, world, { keepClear() {} }, { plain, shadows: false, shells: 100, halls: 100 });
  return { holes: world.holes, cuts: world.cuts, bare: world.bare, under: world.under, exits: stations.list.filter((s) => s.st.kind === 'under').flatMap((s) => s.exits.map((e) => ({ ...e, station: s.name }))) };
}

const flatParts = ({ pos, idx, high = 0 }) => {
  const out = [];
  for (let i = high; i < idx.length; i += 3) out.push([0, 1, 2].map((k) => [pos[idx[i + k] * 3], pos[idx[i + k] * 3 + 2], pos[idx[i + k] * 3 + 1]]));
  return out;
};
// edge: how far outside its edges still counts as over it, in square metres. The seams of the cut count as closed.
const over = (x, z, [a, b, c], edge = -1e-3) => {
  const side = (p, q) => (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]), u = side(a, b), v = side(b, c), w = side(c, a);
  return (u > -edge && v > -edge && w > -edge) || (u < edge && v < edge && w < edge);
};
const area = (parts) => parts.reduce((sum, [a, b, c]) => sum + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2, 0);

for (const plain of [false, true]) {
  test(`nothing lies over the stairs of any station below ground${plain ? ', on weak devices too' : ''}`, () => {
    const { holes, exits } = openings(plain);
    let covered = 0;
    for (const [key, rings] of holes) {
      const [tx, tz] = key.split('_').map(Number);
      const tile = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, packs)}.bin`), tx, tz))), tx, tz);
      const { mesh } = buildRoads(tile, terrain, 2, null, plain), before = flatParts(mesh), tall = mesh.idx.slice(0, mesh.high);
      cutOut(mesh, rings);
      const after = flatParts(mesh), corners = mesh.pos.length / 3;
      // Only the numbers count: with more than 65,535 corners cutOut() takes a list of a larger kind.
      assert.deepEqual([...mesh.idx.subarray(0, mesh.high)], [...tall], 'raised roads stay as they are');
      assert.ok(mesh.pos.every(Number.isFinite) && mesh.idx.every((i) => i < corners) && mesh.dir.length === corners * 4 && mesh.a.length === corners * 4);
      assert.ok(area(after) <= area(before) + 0.01 && area(before) - area(after) < rings.length * 80, `${key}: ${area(before) - area(after)} m2 are gone`);
      for (const e of exits) {
        const c = Math.cos(e.a), s = Math.sin(e.a), at = (x, z) => [e.x + c * x - s * z - tile.ox, e.z + s * x + c * z - tile.oz];
        const near = (parts) => parts.filter((t) => t.some(([x, z]) => Math.hypot(x - (e.x - tile.ox), z - (e.z - tile.oz)) < 200));
        const [x0, z0] = at(0, 0);
        if (x0 < -10 || z0 < -10 || x0 > 1010 || z0 > 1010) continue;
        const [was, is] = [near(before), near(after)];
        let hit = false;
        for (const [x, z] of inside(e)) {
          const p = at(x, z);
          hit ||= was.some((t) => over(...p, t));
          assert.ok(!is.some((t) => over(...p, t)), `something lies over the stairs of ${e.station} ${e.name}`);
        }
        if (hit) covered++;
        // Beside the walls everything is as it was.
        const { x0: from, x1: to, z0: left, z1: right } = around(e);
        for (let x = from - 3.8; x <= to + 3.2; x += 0.7) {
          for (const z of e.ways ? [left - 0.4, right + 0.4] : [-2.6, 2.6]) {
            const p = at(x, z), h = (parts, edge) => parts.some((t) => area([t]) > 1e-3 && over(...p, t, edge));
            assert.ok(!h(was) || h(is, 1e-3), `a gap beside the stairs of ${e.station} ${e.name}`);
          }
        }
      }
    }
    console.log(`${exits.length} exits, ${covered} had something over the stairs`);
    assert.ok(covered > 20);
  });
}

// Is a point in an opening, at least `far` metres from its edges? Openings have four corners, and right angles.
const within = ([ax, az, bx, bz, , , dx, dz], x, z, far = 0) => [[bx - ax, bz - az], [dx - ax, dz - az]].every(([p, q]) => {
  const l = Math.hypot(p, q), along = ((x - ax) * p + (z - az) * q) / l;
  return along > far && along < l - far;
});
// The square metres of an opening that lie in its tile.
const inTile = (ring) => {
  let list = [0, 1, 2, 3].map((i) => [ring[i * 2], ring[i * 2 + 1]]);
  for (const room of [(p) => p[0], (p) => 1000 - p[0], (p) => p[1], (p) => 1000 - p[1]]) {
    list = list.flatMap((p, i) => {
      const q = list[(i + 1) % list.length], a = room(p), b = room(q), t = a / (a - b);
      return [...(a >= 0 ? [p] : []), ...(a * b < 0 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : [])];
    });
  }
  return Math.abs(list.reduce((sum, p, i) => sum + p[0] * list[(i + 1) % list.length][1] - list[(i + 1) % list.length][0] * p[1], 0)) / 2;
};

test('the ground is cut exactly where stairs lead down, on every device', () => {
  const { cuts, holes, exits } = openings(false), keys = new Set([...holes.keys(), ...cuts.keys()]);
  assert.ok(cuts.size && holes.size > 10 && exits.length > 60, 'there are such stairs');
  assert.deepEqual(openings(true).holes, holes, 'weak devices have the same');
  let border = 0; // places where the edge of a tile goes through an opening
  for (const key of keys) {
    const rings = [...(holes.get(key) ?? []), ...(cuts.get(key) ?? [])];
    const [tx, tz] = key.split('_').map(Number), tile = { ox: tx * 1000, oz: tz * 1000 };
    const whole = flatParts(groundMesh(tile, terrain)), mesh = groundMesh(tile, terrain, rings), left = flatParts(mesh), corners = mesh.pos.length / 3;
    assert.ok(mesh.pos.every(Number.isFinite) && mesh.idx.every((i) => i < corners) && mesh.dir.length === corners * 4);
    const at = (parts, x, z, edge) => parts.filter((t) => over(x, z, t, edge)).map(([a, b, c]) => {
      const n = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), u = ((x - a[0]) * (c[1] - a[1]) - (z - a[1]) * (c[0] - a[0])) / n, v = ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / n;
      return a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
    });
    // The curtain at the edge of the tile, as pieces from x, z to x, z
    const curtain = Array.from({ length: mesh.high / 3 }, (_, i) => [0, 1, 2].map((k) => mesh.idx[i * 3 + k] * 3)).map((t) => [0, 2].flatMap((n) => [Math.min(...t.map((v) => mesh.pos[v + n])), Math.max(...t.map((v) => mesh.pos[v + n]))]));
    const hangs = (x, z) => curtain.some(([x0, x1, z0, z1]) => x > x0 - 1e-3 && x < x1 + 1e-3 && z > z0 - 1e-3 && z < z1 + 1e-3);
    for (const ring of rings) {
      const c = [0, 1, 2, 3].map((i) => [ring[i * 2], ring[i * 2 + 1]]), [o, p, , q] = c, l = Math.hypot(p[0] - o[0], p[1] - o[1]), w = Math.hypot(q[0] - o[0], q[1] - o[1]);
      const near = (t) => [0, 1].every((n) => Math.min(...t.map((r) => r[n])) < Math.max(...c.map((r) => r[n])) + 4 && Math.max(...t.map((r) => r[n])) > Math.min(...c.map((r) => r[n])) - 4);
      const was = whole.filter(near), is = left.filter(near), round = rings.filter((r) => near([0, 1, 2, 3].map((i) => [r[i * 2], r[i * 2 + 1]])));
      for (let a = -3; a <= l + 3; a += 0.31) {
        for (let b = -3; b <= w + 3; b += 0.29) {
          const x = o[0] + ((p[0] - o[0]) * a) / l + ((q[0] - o[0]) * b) / w, z = o[1] + ((p[1] - o[1]) * a) / l + ((q[1] - o[1]) * b) / w;
          if (Math.min(x, z, 1000 - x, 1000 - z) < 0) continue; // the next tile has its own ground
          if (round.some((r) => within(r, x, z, 0.005))) assert.ok(!is.some((t) => over(x, z, t)), 'the ground sticks into the stairs');
          else if (!round.some((r) => within(r, x, z, -0.005))) {
            const [high] = at(was, x, z, 1e-3), now = at(is, x, z, 1e-3);
            assert.ok(now.length && now.every((h) => Math.abs(h - high) < 0.01), `the ground is missing beside the stairs at ${x.toFixed(2)}, ${z.toFixed(2)}`);
          }
        }
      }
      if (c.every((r) => r.every((n) => n > 1 && n < 999))) continue;
      for (let k = 0; k <= 1000; k += 0.05) {
        for (const [x, z] of [[0, k], [1000, k], [k, 0], [k, 1000]]) {
          if (within(ring, x, z, 0.005)) border++, assert.ok(!hangs(x, z), `the edge of the tile hangs in the stairs at ${x}, ${z}`);
          else if (within(ring, x, z, -1) && !round.some((r) => within(r, x, z, -0.005))) assert.ok(hangs(x, z), `the edge of the tile is missing beside the stairs at ${x}, ${z}`);
        }
      }
    }
    const gone = rings.reduce((sum, r) => sum + inTile(r), 0);
    assert.ok(Math.abs(area(whole) - area(left) - gone) < 0.1, `${(area(whole) - area(left)).toFixed(2)} m2 are gone, not ${gone.toFixed(2)}`);
    // No corner lies on the edge of another triangle, or the sky shines through there in single dots.
    const all = [...new Set(mesh.idx.subarray(mesh.high))].map((v) => [mesh.pos[v * 3], mesh.pos[v * 3 + 2]]);
    for (const t of left) {
      for (let k = 0; k < 3; k++) {
        const [a, b] = [t[k], t[(k + 1) % 3]], dx = b[0] - a[0], dz = b[1] - a[1], long = Math.hypot(dx, dz);
        for (const p of all) {
          const s = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / long, off = Math.abs((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / long;
          assert.ok(s < 0.002 || s > long - 0.002 || off > 5e-4, `a corner at ${p.map((n) => n.toFixed(2))} on the edge of another triangle`);
        }
      }
    }
  }
  assert.ok(border > 10, 'at Bukit Bintang there is such a place');
});

// At its edge the ground of a tile hangs down like a curtain. The one at x = 0 hung in the escalator of Pintu D, between the hall and the opening, and closed the end of the hall like a wall.
test('the edge of a tile does not hang into a way that leads down close below the ground, nor into its hall', () => {
  const { holes, cuts, under, exits } = openings(false), st = network.stations.find((q) => q.codes.KG === 'KG18A'), top = st.ys[0] + FLOORS.hall + CEILINGS.hall;
  let crossed = 0, inHall = 0;
  for (const [key, rings] of under) {
    const [tx, tz] = key.split('_').map(Number), tile = { ox: tx * 1000, oz: tz * 1000 }, { pos, idx, high } = groundMesh(tile, terrain, [...(holes.get(key) ?? []), ...(cuts.get(key) ?? [])], rings);
    const hung = Array.from({ length: high / 3 }, (_, i) => [0, 1, 2].map((k) => { const v = idx[i * 3 + k] * 3; return [pos[v] + tile.ox, pos[v + 1], pos[v + 2] + tile.oz]; }));
    // How far down it hangs at a place on the edge of the tile.
    const down = (x, z) => Math.min(...hung.map((t) => {
      const n = Math.abs(x - tile.ox) < 1e-6 || Math.abs(x - tile.ox - 1000) < 1e-6 ? 2 : 0, at = n ? z : x;
      if (t.some((p) => Math.abs(p[2 - n] - (n ? x : z)) > 1e-3)) return Infinity;
      return Math.min(...t.flatMap((p, i) => { const q = t[(i + 1) % 3], k = (at - p[n]) / (q[n] - p[n]); return k >= 0 && k <= 1 ? [p[1] + (q[1] - p[1]) * k] : []; }));
    }));
    for (let k = 0; k <= 1000; k += 0.05) for (const [x, z] of [[tile.ox, tile.oz + k], [tile.ox + 1000, tile.oz + k], [tile.ox + k, tile.oz], [tile.ox + k, tile.oz + 1000]]) {
      const dx = x - st.x, dz = z - st.z, u = dx * st.tx + dz * st.tz, v = dz * st.tx - dx * st.tz;
      if (!HALL.reduce((odd, [a, b], i) => { const [c, d] = HALL[(i + 1) % HALL.length]; return b > v !== d > v && u < a + ((c - a) * (v - b)) / (d - b) ? !odd : odd; }, false)) continue;
      if ((holes.get(key) ?? []).some((ring) => within(ring, x - tile.ox, z - tile.oz, -0.05))) continue; // over the stairs of Pintu D, which begin in the hall, there is no ground
      inHall++;
      const ground = terrain.at(x, z);
      assert.ok(down(x, z) > top + 1 && down(x, z) < ground, `the edge of the tile hangs ${(ground - down(x, z)).toFixed(2)} m down over the hall at ${u.toFixed(1)}, ${v.toFixed(1)}: its ceiling is ${(ground - top).toFixed(2)} m below the ground`);
    }
    for (const e of exits.filter((q) => q.ways)) for (const way of e.ways) {
      const c = Math.cos(e.a), s = Math.sin(e.a), { x0, x1, z0, z1 } = tunnelOf(way);
      for (let k = 0; k <= 1000; k += 0.05) for (const [x, z] of [[tile.ox, tile.oz + k], [tile.ox + 1000, tile.oz + k], [tile.ox + k, tile.oz], [tile.ox + k, tile.oz + 1000]]) {
        const dx = x - e.x, dz = z - e.z, a = c * dx + s * dz, b = c * dz - s * dx;
        if (a < x0 || a > x1 || b < z0 || b > z1) continue;
        crossed++;
        const over = down(x, z) - (e.y - way.street + way.ceiling(way.from(a, b)[0]));
        assert.ok(over > 0, `${e.name}: the edge of the tile hangs ${(-over).toFixed(2)} m below the ceiling at ${a.toFixed(1)}, ${b.toFixed(1)}`);
      }
    }
  }
  assert.ok(crossed > 40 && inHall > 400, `${crossed} places on the ways, ${inHall} over the hall`);
});

test('where a station paves the street itself, the pavement of the map is gone and the ground stays', () => {
  // At Masjid Jamek the pavement goes on into the house over the stairs, which begins at -34.85.
  const { bare } = openings(false), st = network.stations.find((q) => q.codes.AG === 'AG7'), key = [st.x, st.z].map((v) => Math.floor(v / 1000)).join('_'), [tx, tz] = key.split('_').map(Number);
  const made = (more) => {
    const tile = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, packs)}.bin`), tx, tz))), tx, tz);
    const steps = makeTile(Object.assign(tile, { beyond: beyond([], tile) }), { detail: 2, paint: 64, trees: 0.2, plain: false, ...more }, terrain);
    let at;
    do at = steps.next(); while (!at.done);
    return { roads: flatParts(at.value.roads), ground: flatParts(at.value.ground) };
  };
  const was = made({}), is = made({ bare: bare.get(key) }), at = (u, v) => { const [x, z] = toWorld(st, u, v); return [x - tx * 1000, z - tz * 1000]; }, lies = (parts, u, v) => parts.some((t) => over(...at(u, v), t));
  for (let u = -37.7; u < -34.6; u += 0.3) {
    for (let v = 8.75; v < 11.05; v += 0.25) assert.ok(lies(was.roads, u, v) && !lies(is.roads, u, v) && lies(is.ground, u, v), `${u.toFixed(1)}, ${v.toFixed(1)}`);
  }
  for (const [u, v] of [[-38.5, 9.8], [-36, 8], [-42, 11]]) assert.ok(!lies(was.roads, u, v) || lies(is.roads, u, v), `something is missing at ${u}, ${v}`);
  const gone = area(was.roads) - area(is.roads);
  assert.ok(gone > 7.5 && gone < 16, `${gone.toFixed(1)} m2 are gone: the opening has 7.9, and a footpath lies under a part of the pavement`);
});
