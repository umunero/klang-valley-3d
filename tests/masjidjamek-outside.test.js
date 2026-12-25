// Masjid Jamek from outside (src/stations/masjidjamek.js): the made-up house of shops that the map has north of the mosque is gone, and the
// long white building with the arches that really stands there takes its place, closed on every side, with no path going through it.
// Run: node --test tests/masjidjamek-outside.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { ROAD } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { SITES, mend, siteOf } from '../shared/stations.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Network } from '../src/transit/network.js';
import { Build } from '../src/world/build.js';
import { decode } from '../src/world/tile.js';
import file from '../src/stations/masjidjamek.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packs = new Set(grid.files);
const heights = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(heights.buffer, heights.byteOffset, heights.length / 2), grid.cols));
const transit = JSON.parse(zlib.gunzipSync(data('transit.bin')));
const network = new Network(transit);

// decode() mends with SITES. Emptied, so that the tile is as the map has it; the site of the file is mended by hand.
const [site] = SITES.splice(0).filter((s) => s.id === 'masjidjamek');
const load = () => decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(-2, 0, packs)}.bin`), -2, 0))), -2, 0);

// The middle of the corners of every building in a tile, as the game finds it.
const middles = (tile) => tile.buildings.map((b) => {
  const [ring] = b.rings;
  let x = 0, z = 0;
  for (let i = 0; i < ring.length; i += 2) { x += (ring[i] * 2) / ring.length; z += (ring[i + 1] * 2) / ring.length; }
  return { b, at: [tile.ox + x, tile.oz + z] };
});
const near = (list, [x, z], r) => list.filter(({ at }) => Math.hypot(at[0] - x, at[1] - z) < r);

test('the stations of Masjid Jamek have the site, and its file', () => {
  assert.ok(site, 'the site is in SITES');
  for (const code of ['KJ13', 'AG7', 'SP7']) {
    const st = network.stations.find((s) => Object.values(s.codes).includes(code));
    assert.ok(st, code);
    SITES.push(site);
    assert.equal(siteOf(st), site, code);
    SITES.pop();
  }
  assert.equal(file.id, site.id);
});

test('the house of shops of the map is hidden, and nothing else around it', () => {
  const before = load(), [fake] = near(middles(before), [-1752.2, 937.8], 3);
  assert.ok(fake, 'the map has a building there');
  assert.ok(fake.b.h >= 12, 'it is the tall one with shops, not a low one');
  const after = mend(load(), [site]);
  assert.equal(near(middles(after), [-1752.2, 937.8], 3).length, 0);
  assert.equal(after.buildings.length, before.buildings.length - 1, 'only that one');
});

// What the file builds, with the walls it makes.
function made(plain) {
  const b = new Build(), g = new Build(), signs = { add() {} }, walls = [];
  const t = { b, g, signs, plain, move: (x, y, z) => [x, y, z], part: () => [0, 0, 1, 1, 0], ground: (x, z) => terrain.at(x, z), wall: (...w) => walls.push(w) };
  b.move = g.move = t.move;
  for (const part of ['far', 'near']) for (const _ of file[part](t));
  assert.ok(b.pos.every(Number.isFinite) && b.dir.every(Number.isFinite));
  return { b, walls };
}

const side = (ax, az, bx, bz, x, z) => (bx - ax) * (z - az) - (bz - az) * (x - ax);
const meet = ([ax, az, bx, bz], [cx, cz, dx, dz]) => side(ax, az, bx, bz, cx, cz) > 0 !== side(ax, az, bx, bz, dx, dz) > 0 && side(cx, cz, dx, dz, ax, az) > 0 !== side(cx, cz, dx, dz, bx, bz) > 0;

test('the building is a closed box on the place of the one in OpenStreetMap, and no path goes through it', () => {
  for (const plain of [false, true]) {
    const { walls } = made(plain);
    assert.equal(walls.length, 4);
    const xs = walls.flatMap((w) => [w[0], w[2]]), zs = walls.flatMap((w) => [w[1], w[3]]);
    // The corners of OpenStreetMap's building 581467276 (the notch at the north-west corner left out).
    for (const [x, z] of [[-1766.4, 941.9], [-1732.9, 952], [-1729, 938.9]]) {
      assert.ok(walls.some((w) => Math.hypot(w[0] - x, w[1] - z) < 0.2 || Math.hypot(w[2] - x, w[3] - z) < 0.2), `a corner at ${x}, ${z}`);
    }
    assert.ok(Math.min(...xs) > -1767 && Math.max(...xs) < -1728 && Math.min(...zs) > 927 && Math.max(...zs) < 953);
    // Every wall is as high as the building and goes down into the ground.
    for (const w of walls) assert.ok(w[5] - w[4] > 9 && w[4] < terrain.at(-1750, 940));
    // No footpath or road of the map lies across a wall, or ends inside.
    const tile = mend(load(), [site]), inside = (x, z) => walls.every((w) => side(w[0], w[1], w[2], w[3], x, z) * side(w[0], w[1], w[2], w[3], -1747.7, 940.9) > 0);
    for (const e of tile.roads) {
      if (e.lift && Math.max(...e.lift) > 2.5) continue;
      for (let i = 0; i < e.n; i++) {
        const [x, z] = [tile.ox + e.pts[i * 2], tile.oz + e.pts[i * 2 + 1]];
        assert.ok(!inside(x, z), `a road ends inside the building at ${x.toFixed(1)}, ${z.toFixed(1)}`);
        if (i) for (const w of walls) assert.ok(!meet([tile.ox + e.pts[i * 2 - 2], tile.oz + e.pts[i * 2 - 1], x, z], w), `a ${e.cls <= ROAD.service ? 'road' : 'path'} goes through the building at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      }
    }
  }
});

test('the brick ground lies on the ground, a little above it', () => {
  const { b, walls } = made(false);
  // How far inside the building a place is, in metres: below -0.6 it is on the paving.
  const deep = (x, z) => Math.min(...walls.map((w) => (side(w[0], w[1], w[2], w[3], x, z) * Math.sign(side(w[0], w[1], w[2], w[3], -1747.7, 940.9))) / Math.hypot(w[2] - w[0], w[3] - w[1])));
  // The paving is made of flat pieces that look up, outside the building: each corner lies 8 to 11 cm above the ground (the footpaths of the map are pulled towards the camera and would show through lower paving).
  let corners = 0;
  for (let i = 0; i < b.pos.length / 3; i++) {
    const [x, y, z] = [b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]], over = y - terrain.at(x, z);
    if (b.dir[i * 4 + 1] < 120 || deep(x, z) > -0.6 || over >= 0.2) continue;
    corners++;
    assert.ok(over > 0.07 && over < 0.12, `${over.toFixed(3)} m above the ground at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  assert.ok(corners > 400, `${corners} corners of paving`);
});
