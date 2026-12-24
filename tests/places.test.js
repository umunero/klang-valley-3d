// Jumping to a place: it stays dark until the streets are there, but nobody waits for details that a device never gets.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { TILE, inWorld, tileKey } from '../shared/geo.js';
import { LANDMARKS } from '../shared/landmarks.js';
import { lighten, workSteps } from '../src/core/looks.js';
import { LEVELS } from '../src/core/settings.js';
import { Places } from '../src/places.js';
import { detailAt } from '../src/world/detail.js';

const transit = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url))));
const spots = [
  ...transit.stations.flatMap((s) => (s.exits.length ? s.exits : [s]).map((e) => ({ name: `${s.name} ${e.name ?? ''}`, x: e.x, z: e.z }))),
  ...LANDMARKS.map((l) => ({ name: l.name, x: l.stand?.[0] ?? l.x, z: l.stand?.[1] ?? l.z })),
];

// A city that has loaded all that the level asks for, except what "less" makes simpler.
function city(quality, x, z, less = (tx, tz, detail) => detail) {
  const tiles = new Map(), cx = Math.floor(x / TILE), cz = Math.floor(z / TILE);
  for (let tx = cx - 4; tx <= cx + 4; tx++) for (let tz = cz - 4; tz <= cz + 4; tz++) {
    const detail = inWorld(tx, tz) ? less(tx, tz, detailAt(quality, tx, tz, x, z)) : -1;
    if (detail >= 0) tiles.set(tileKey(tx, tz), { detail });
  }
  return { quality, tiles, failed: new Map() };
}
const loaded = (world, x, z) => Places.prototype.loaded.call({ game: { world } }, x, z);

test('at every exit and every sight the light goes on, on weak devices too', () => {
  assert.ok(spots.length > 300);
  for (const [level, all] of Object.entries(LEVELS)) for (let step = 0; step <= workSteps; step++) {
    const quality = { ...all, ...lighten(all, step) };
    const dark = spots.filter(({ x, z }) => !loaded(city(quality, x, z), x, z)).map((s) => s.name);
    assert.deepEqual(dark, [], `${level}, ${step} steps left out`);
  }
});

test('but not before the streets under the feet are there', () => {
  for (const quality of Object.values(LEVELS)) for (const { x, z } of spots) {
    const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE);
    if (!inWorld(tx, tz)) continue;
    const here = (detail) => city(quality, x, z, (a, b, d) => (a === tx && b === tz ? detail : d));
    assert.equal(loaded(here(2), x, z), true);
    assert.equal(loaded(here(1), x, z), false, 'only simple');
    assert.equal(loaded(here(-1), x, z), false, 'nothing');
  }
});
