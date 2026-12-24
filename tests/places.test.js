// After a jump to a place the picture stays dark until the streets there are loaded. Weak devices show full detail only
// close by. Once they waited for more than that, and the picture stayed dark for 14 seconds.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { TILE, inWorld, tileKey } from '../shared/geo.js';
import { LANDMARKS } from '../shared/landmarks.js';
import { lighten, workSteps } from '../src/core/looks.js';
import { LEVELS } from '../src/core/settings.js';
import { Places } from '../src/places.js';
import { detailOf } from '../src/world/detail.js';

const transit = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url))));
const spots = [
  ...transit.stations.flatMap((s) => (s.exits.length ? s.exits : [s]).map((e) => ({ name: `${s.name} ${e.name ?? ''}`, x: e.x, z: e.z }))),
  ...LANDMARKS.map((l) => ({ name: l.name, x: l.stand?.[0] ?? l.x, z: l.stand?.[1] ?? l.z })),
];

// All that a level shows close to a place.
function shown(quality, x, z) {
  const tiles = new Map(), cx = Math.floor(x / TILE), cz = Math.floor(z / TILE);
  for (let tx = cx - 1; tx <= cx + 1; tx++) {
    for (let tz = cz - 1; tz <= cz + 1; tz++) {
      const detail = inWorld(tx, tz) ? detailOf(quality, tx, tz, x, z) : -1;
      if (detail >= 0) tiles.set(tileKey(tx, tz), { detail });
    }
  }
  return { quality, tiles, failed: new Map() };
}

const loaded = (world, x, z) => Places.prototype.loaded.call({ game: { world } }, x, z);

for (const [level, quality] of Object.entries(LEVELS)) {
  test(`${level}: the picture comes back as soon as everything is there, wherever the player arrives`, () => {
    for (let x = 5; x < TILE; x += 10) {
      for (let z = 5; z < TILE; z += 10) assert.ok(loaded(shown(quality, x, z), x, z), `${x}, ${z}`);
    }
  });

  test(`${level}: also at every exit and every sight, with every step of less work`, () => {
    assert.ok(spots.length > 300);
    for (let step = 0; step <= workSteps; step++) {
      const less = { ...quality, ...lighten(quality, step) };
      assert.deepEqual(spots.filter(({ x, z }) => !loaded(shown(less, x, z), x, z)).map((s) => s.name), [], `${step} steps of less`);
    }
  });

  test(`${level}: it does not come back before the streets around the player are there`, () => {
    for (const [x, z, tile] of [[500, 500, '0_0'], [20, 500, '0_0'], [20, 500, '-1_0'], [980, 500, '1_0'], [500, 15, '0_-1'], [970, 975, '1_1']]) {
      const world = shown(quality, x, z);
      assert.equal(world.tiles.get(tile).detail, 2);
      world.tiles.get(tile).detail = 1;
      assert.ok(!loaded(world, x, z), `${tile} is not ready at ${x}, ${z}`);
      world.tiles.delete(tile);
      assert.ok(!loaded(world, x, z), `${tile} is missing at ${x}, ${z}`);
    }
  });
}
