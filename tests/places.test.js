// After a jump to a place the picture stays dark until the streets there are loaded. Weak devices show full
// detail only close by. Once they waited for more than that, and the picture stayed dark for 14 seconds.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TILE, tileKey } from '../shared/geo.js';
import { LEVELS } from '../src/core/settings.js';
import { Places } from '../src/places.js';
import { detailOf } from '../src/world/detail.js';

// All that a level shows around a place in the tile 0_0.
function shown(quality, x, z) {
  const tiles = new Map();
  for (let tx = -1; tx <= 1; tx++) {
    for (let tz = -1; tz <= 1; tz++) {
      const detail = detailOf(quality, tx, tz, x, z);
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
