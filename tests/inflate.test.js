// Unpacking files by hand must give the same as the browser does.

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import { tilesOf } from '../shared/pack.js';
import { gunzip } from '../src/core/inflate.js';

const same = (packed, name) => assert.equal(Buffer.compare(Buffer.from(gunzip(new Uint8Array(packed))), gunzipSync(packed)), 0, name);

test('the files of the game', () => {
  const dir = 'public/data/';
  const files = readdirSync(dir).filter((f) => f.endsWith('.bin'));
  const tiles = readdirSync(`${dir}t`).filter((_, i) => i % 9 === 0).flatMap((f) => tilesOf(readFileSync(`${dir}t/${f}`)));
  assert.ok(files.length > 2 && tiles.length > 50);
  for (const f of files) same(readFileSync(dir + f), f);
  for (const { tx, tz, bytes } of tiles) same(bytes, `tile ${tx} ${tz}`);
});

test('all ways to pack, and odd contents', () => {
  const text = Buffer.from('KL Sentral, Pasar Seni, Masjid Jamek, KLCC. '.repeat(900));
  let seed = 5;
  const noise = Buffer.from(Array.from({ length: 70000 }, () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) >> 16 & 255));
  for (const level of [0, 1, 6, 9]) {
    for (const strategy of [0, 2, 3, 4]) { // 2: only codes, 3: only runs, 4: the usual table
      for (const [name, data] of Object.entries({ text, noise, nothing: Buffer.alloc(0), one: Buffer.from('a'), zeros: Buffer.alloc(100000), mixed: Buffer.concat([noise, text, noise]) })) {
        same(gzipSync(data, { level, strategy }), `${name} ${level} ${strategy}`);
      }
    }
  }
});

test('a damaged file does not hang', () => {
  assert.throws(() => gunzip(Uint8Array.of(1, 2, 3)));
  const packed = new Uint8Array(gzipSync(Buffer.from('Bukit Bintang '.repeat(300))));
  for (let i = 12; i < packed.length - 8; i++) {
    const bad = packed.slice();
    bad[i] ^= 0x55;
    try {
      gunzip(bad);
    } catch {
      // an error is fine, waiting for ever is not
    }
  }
});
