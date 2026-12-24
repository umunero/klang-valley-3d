// Every map tile must be in exactly one file, and the game must find it there.

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { asText, fileOf, joinTiles, shareOut, takeTile, tilesOf } from '../shared/pack.js';

test('small tiles share a file, large ones do not', () => {
  const tiles = [];
  for (let tx = -8; tx < 8; tx++) for (let tz = -8; tz < 8; tz++) tiles.push({ tx, tz, bytes: new Uint8Array(tx >= 0 && tz >= 0 ? 90e3 : 1000).fill(tx & 255) });
  const files = shareOut(tiles), names = new Set(files.keys());
  assert.equal(files.size, 3 + 16);
  assert.equal(fileOf(-1, -8, names), '8_-1_-1');
  assert.equal(fileOf(3, 5, names), '2_1_2');
  assert.equal(fileOf(8, 0, names), null);
  for (const { tx, tz, bytes } of tiles) assert.deepEqual(takeTile(joinTiles(files.get(fileOf(tx, tz, names))), tx, tz), bytes);
  assert.equal(takeTile(joinTiles(files.get('2_1_2')), 9, 9), null);
  assert.throws(() => takeTile(new Uint8Array(40), 0, 0), /not a map file/);
});

test('the same as plain text', () => {
  const list = [[-4, 12, { n: ['Jalan [1], a'] }], [13, -7, { n: ['Kampung Baru \u00e9\u4e2d'], p: [1, -2.5] }], [0, 0, {}]];
  const text = asText(list.map(([tx, tz, tile]) => ({ tx, tz, json: JSON.stringify(tile) }))), bytes = new TextEncoder().encode(text);
  assert.deepEqual(JSON.parse(text), list);
  for (const [tx, tz, tile] of list) assert.deepEqual(JSON.parse(new TextDecoder().decode(takeTile(bytes, tx, tz))), tile);
  assert.equal(takeTile(bytes, 1, 1), null);
  assert.deepEqual(tilesOf(bytes).map((t) => [t.tx, t.tz]), list.map(([tx, tz]) => [tx, tz]));
});

test('the files of the game', () => {
  const dir = new URL('../public/data/', import.meta.url);
  const { files } = JSON.parse(readFileSync(new URL('ground.json', dir))), names = new Set(files), seen = new Set();
  assert.deepEqual(readdirSync(new URL('t/', dir)).sort(), files.map((name) => `${name}.bin`).sort());
  for (const name of files) {
    const tiles = tilesOf(readFileSync(new URL(`t/${name}.bin`, dir)));
    assert.ok(tiles.length > 0, name);
    for (const { tx, tz, bytes } of tiles) {
      assert.equal(fileOf(tx, tz, names), name);
      assert.ok(!seen.has(`${tx} ${tz}`) && bytes.length > 40, `${tx} ${tz}`);
      seen.add(`${tx} ${tz}`);
    }
  }
  assert.ok(seen.size > 2800);
});
