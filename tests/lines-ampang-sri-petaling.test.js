// The looks of the Ampang and Sri Petaling Lines, src/stations/lines/ampang.js (old stations) and sripetaling.js (newer ones): which station
// gets which look, that they keep to their budget, and that the roofs stay above people. The general rules for every look are in lines.test.js.
// Run: node --test tests/lines-ampang-sri-petaling.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR } from '../shared/station.js';
import { knowLine } from '../src/stations/index.js';
import ampang from '../src/stations/lines/ampang.js';
import sripetaling from '../src/stations/lines/sripetaling.js';
import { built, painted } from './built.js';

const triangles = (s, part) => s[part].objects.reduce((n, o) => n + o.geometry.index.count / 3, 0);
// Raised with two side platforms, on the ground with side platforms, on the ground with one island platform; raised with side platforms,
// raised with an island, raised with one platform at the end of the line.
const OLD = ['AG10', 'AG12', 'SP15'], NEW = ['SP20', 'SP27', 'SP31'];

// What the usual stations have, before the looks are known.
const usual = Object.fromEntries([...OLD, ...NEW].flatMap((code) => [false, true].map((plain) => {
  const s = built(code, undefined, null, { plain });
  return [`${code} ${plain}`, { inner: triangles(s, 'inner'), outer: triangles(s, 'outer') }];
})));
knowLine(ampang);
knowLine(sripetaling);
const { network: { stations } } = built('SP20').all;
const number = (st) => Math.max(...Object.values(st.codes).filter((c) => c.startsWith('SP')).map((c) => +c.slice(2)), 0);

test('the newer look is for every station of the Sri Petaling Line from Awan Besar on, and for no other', () => {
  const from = Math.min(...sripetaling.codes.map((c) => +c.slice(2)));
  assert.equal(from, 19, 'Awan Besar is the first');
  for (const st of stations) {
    const mine = Object.values(st.codes).some((c) => sripetaling.codes.includes(c));
    assert.equal(mine, number(st) >= from, `${st.name}: ${Object.values(st.codes).join(' ')}`);
  }
  for (const code of sripetaling.codes) assert.ok(stations.some((st) => Object.values(st.codes).includes(code)), `${code} is no station`);
});

test('a station gets the old look, the newer look, or none, as its line says', () => {
  for (const code of OLD) assert.equal(built(code).own.file, ampang, code);
  for (const code of NEW) assert.equal(built(code).own.file, sripetaling, code);
  assert.equal(built('KJ33').own, null, 'other lines keep the usual look');
});

test('the looks add little: at most 3,000 triangles inside and 1,500 outside, and on weak devices nothing outside and 1,000 inside', () => {
  for (const code of [...OLD, ...NEW]) {
    for (const plain of [false, true]) {
      const s = built(code, undefined, null, { plain }), was = usual[`${code} ${plain}`];
      const more = { inner: triangles(s, 'inner') - was.inner, outer: triangles(s, 'outer') - was.outer };
      assert.ok(more.inner <= (plain ? 1000 : 3000) && more.outer <= (plain ? 0 : 1500) && more.inner + more.outer <= (plain ? 1500 : 5000), `${code}${plain ? ' on weak devices' : ''}: ${more.inner} inside, ${more.outer} outside`);
    }
  }
});

test('the old stations have blue columns, the newer ones a maroon band, and each has its own colours inside', () => {
  const BLUE = 0x1d4e9f, MAROON = 0x8e2434, INLAY = 0x36404c, SLAT = 0x555a61;
  for (const code of OLD) {
    const s = built(code);
    assert.ok(painted(s, BLUE, 'outer').length > 0, `${code}: blue columns`);
    assert.ok(painted(s, INLAY, 'inner').length > 0, `${code}: diamonds in the floor of the hall`);
    assert.equal(painted(s, SLAT, 'inner').length, 0, `${code}: no dark ceiling`);
  }
  for (const code of NEW) {
    const s = built(code);
    assert.ok(painted(s, MAROON, 'outer').length > 0, `${code}: maroon bands on the roof`);
    assert.ok(painted(s, SLAT, 'inner').length > 0, `${code}: a dark ceiling`);
    assert.equal(painted(s, INLAY, 'inner').length, 0, `${code}: no diamonds`);
  }
});

test('the roofs over the platforms are high enough to walk under', () => {
  for (const [code, hex] of [['AG10', 0xa3abaf], ['AG12', 0xa3abaf], ['SP15', 0xa3abaf], ['SP20', 0x555a61], ['SP27', 0x555a61], ['SP31', 0x555a61]]) {
    const corners = painted(built(code), hex, 'outer');
    assert.ok(corners.length > 0, `${code}: no roof of this colour`);
    for (const [, y] of corners) assert.ok(y >= FLOOR + 2.9, `${code}: a roof ${(y - FLOOR).toFixed(2)} m over the platform`);
  }
});

test('the vault of the newer stations has a strip of glass along the top, but not on weak devices', () => {
  const glass = (s) => s.outer.objects.filter((o) => o.material === s.all.glass).reduce((n, o) => n + o.geometry.index.count / 3, 0);
  assert.ok(glass(built('SP20')) > 0, 'glass');
  const weak = built('SP20', undefined, null, { plain: true });
  assert.equal(glass(weak), 0, 'no glass on weak devices');
  assert.ok(painted(weak, 0x555a61, 'outer').length > 0, 'the vault is there');
});
