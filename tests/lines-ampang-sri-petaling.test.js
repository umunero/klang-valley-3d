// The looks of the Ampang and Sri Petaling Lines, src/stations/lines/ampang.js (old stations) and sripetaling.js (newer ones), and the small
// files for the stations that look different (ampang-pudu.js, ampang-bukitjalil.js, sripetaling-ioi.js, sripetaling-tamanperindustrian.js,
// sripetaling-puchongperdana.js): which station gets which look, that they keep to their budget, and that the roofs stay above people.
// The general rules for every look are in lines.test.js.
// Run: node --test tests/lines-ampang-sri-petaling.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, toWorld } from '../shared/station.js';
import { knowLine } from '../src/stations/index.js';
import ampang from '../src/stations/lines/ampang.js';
import sripetaling from '../src/stations/lines/sripetaling.js';
import pudu from '../src/stations/lines/ampang-pudu.js';
import bukitjalil from '../src/stations/lines/ampang-bukitjalil.js';
import louvres from '../src/stations/lines/ampang-louvres.js';
import pandanjaya from '../src/stations/lines/ampang-pandanjaya.js';
import petaling from '../src/stations/lines/ampang-sripetaling.js';
import ioi from '../src/stations/lines/sripetaling-ioi.js';
import tamanperindustrian from '../src/stations/lines/sripetaling-tamanperindustrian.js';
import puchongperdana from '../src/stations/lines/sripetaling-puchongperdana.js';
import { built, painted } from './built.js';
import { mapIn, tileAt } from './map.js';

const triangles = (s, part) => s[part].objects.reduce((n, o) => n + o.geometry.index.count / 3, 0);
// Raised with two side platforms, on the ground with side platforms, on the ground with one island platform; raised with side platforms,
// raised with an island, raised with one platform at the end of the line.
const OLD = ['AG13', 'AG15', 'SP15'], NEW = ['SP20', 'SP27', 'SP31'];
// The stations with a roof or a hall of their own, and the file of each.
const OWN = { SP18: petaling, AG12: louvres, AG14: pandanjaya, AG10: pudu, SP10: pudu, SP17: bukitjalil, SP24: ioi, SP26: tamanperindustrian, SP28: puchongperdana };
const NEWER = [sripetaling, ioi, tamanperindustrian, puchongperdana], NEWER_CODES = NEWER.flatMap((f) => f.codes);

// What the usual stations have, before the looks are known.
const usual = Object.fromEntries([...OLD, ...NEW, ...Object.keys(OWN)].flatMap((code) => [false, true].map((plain) => {
  const s = built(code, undefined, null, { plain });
  return [`${code} ${plain}`, { inner: triangles(s, 'inner'), outer: triangles(s, 'outer') }];
})));
for (const file of [pudu, bukitjalil, louvres, pandanjaya, petaling, ioi, tamanperindustrian, puchongperdana, ampang, sripetaling]) knowLine(file);
const { network: { stations } } = built('SP20').all;
const number = (st) => Math.max(...Object.values(st.codes).filter((c) => c.startsWith('SP')).map((c) => +c.slice(2)), 0);

test('the newer look is for every station of the Sri Petaling Line from Awan Besar on, and for no other', () => {
  const from = Math.min(...NEWER_CODES.map((c) => +c.slice(2)));
  assert.equal(from, 19, 'Awan Besar is the first');
  for (const st of stations) {
    const mine = Object.values(st.codes).some((c) => NEWER_CODES.includes(c));
    assert.equal(mine, number(st) >= from, `${st.name}: ${Object.values(st.codes).join(' ')}`);
  }
  for (const code of NEWER_CODES) assert.ok(stations.some((st) => Object.values(st.codes).includes(code)), `${code} is no station`);
  assert.equal(new Set(NEWER_CODES).size, NEWER_CODES.length, 'no station has two looks');
});

test('a station gets the old look, the newer look, or none, as its line says', () => {
  for (const code of OLD) assert.equal(built(code).own.file, ampang, code);
  for (const code of NEW) assert.equal(built(code).own.file, sripetaling, code);
  for (const [code, file] of Object.entries(OWN)) assert.equal(built(code).own.file, file, `${code} has a file of its own`);
  assert.equal(built('KJ33').own, null, 'other lines keep the usual look');
});

test('the looks add little: at most 3,500 triangles inside and 2,500 outside, and on weak devices nothing outside and 1,000 inside', () => {
  for (const code of [...OLD, ...NEW, ...Object.keys(OWN)]) {
    for (const plain of [false, true]) {
      const s = built(code, undefined, null, { plain }), was = usual[`${code} ${plain}`];
      const more = { inner: triangles(s, 'inner') - was.inner, outer: triangles(s, 'outer') - was.outer };
      assert.ok(more.inner <= (plain ? 1000 : 3500) && more.outer <= (plain ? 0 : 2500) && more.inner + more.outer <= (plain ? 1500 : 5000), `${code}${plain ? ' on weak devices' : ''}: ${more.inner} inside, ${more.outer} outside`);
    }
  }
});

test('the old stations have blue columns, the newer ones a maroon band, and each has its own colours inside', () => {
  const BLUE = 0x1d4e9f, MAROON = 0x8e2434, INLAY = 0x7d8791, SLAT = 0x80868c;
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

test('the old halls have round columns, big fans and the yellow path for blind people, Pudu has orange columns, the newer halls only the path', () => {
  const PATH = 0xf2c200, FAN = 0x2b2f33, ORANGE = 0xe39a4e;
  for (const code of [...OLD, 'SP17']) {
    for (const plain of [false, true]) {
      const s = built(code, undefined, null, { plain }), at = `${code}${plain ? ' on weak devices' : ''}`;
      assert.ok(painted(s, PATH, 'inner').length > 0, `${at}: the yellow path`);
      assert.ok(painted(s, FAN, 'inner').length > 0, `${at}: fans`);
      assert.equal(painted(s, ORANGE, 'inner').length, 0, `${at}: blue columns`);
    }
  }
  for (const code of ['AG10', 'SP10']) assert.ok(painted(built(code), ORANGE, 'inner').length > 0, `${code}: orange columns`);
  for (const code of NEW) {
    const s = built(code);
    assert.ok(painted(s, PATH, 'inner').length > 0, `${code}: the yellow path`);
    assert.equal(painted(s, FAN, 'inner').length, 0, `${code}: no fans`);
  }
});

test('the roofs over the platforms are high enough to walk under', () => {
  for (const [code, hex] of [['AG13', 0xa3abaf], ['AG12', 0xa3abaf], ['SP15', 0xa3abaf], ['SP20', 0x80868c], ['SP27', 0x80868c], ['SP31', 0x80868c],
    ['SP17', 0xf8f6ef], ['SP24', 0x80868c], ['SP26', 0x6e747a], ['SP28', 0xb9bec2]]) {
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
  assert.ok(painted(weak, 0x80868c, 'outer').length > 0, 'the vault is there');
});

test('the vault of every newer station stands on pale columns that reach from the platform to the sheet, also on weak devices', () => {
  const COLUMN = 0xc8ccce;
  for (const code of ['SP19', 'SP20', 'SP24', 'SP26', 'SP28', 'SP31']) {
    for (const plain of [false, true]) {
      const corners = painted(built(code, undefined, null, { plain }), COLUMN, 'outer'), at = `${code}${plain ? ' on weak devices' : ''}`;
      assert.ok(corners.length >= 16, `${at}: ${corners.length} corners of columns`);
      assert.ok(Math.min(...corners.map((c) => c[1])) <= FLOOR + 0.01, `${at}: the columns stand on the platform`);
      assert.ok(Math.max(...corners.map((c) => c[1])) >= FLOOR + 3.3, `${at}: the columns reach the sheet`);
    }
  }
});

test('Sri Petaling has a pale pink hall floor with dark brown squares, the other old halls a grey one', () => {
  const PINK = 0xcdb4a8, BROWN = 0x94695c;
  const sp = built('SP18');
  assert.ok(painted(sp, PINK, 'inner').length > 0 && painted(sp, BROWN, 'inner').length > 0, 'pink tiles and brown squares');
  assert.equal(painted(sp, 0x7d8791, 'inner').length, 0, 'no grey diamonds');
  for (const code of ['AG13', 'AG15', 'SP15']) assert.equal(painted(built(code), PINK, 'inner').length, 0, `${code}: grey floor`);
});

test('Miharja and Pandan Jaya have louvres in their windows, the other old halls clear glass', () => {
  const LOUVRE = 0xd3d8da;
  for (const code of ['AG12', 'AG14']) assert.ok(painted(built(code), LOUVRE, 'inner').length >= 16, `${code}: louvres in the windows`);
  for (const code of ['AG13', 'AG15', 'SP15', 'SP20']) assert.equal(painted(built(code), LOUVRE, 'inner').length, 0, `${code}: no louvres`);
});

test('the newer halls have tall round columns of steel, also on weak devices', () => {
  const STEEL = 0xc1c8cc;
  for (const code of ['SP19', 'SP20', 'SP27', 'SP31']) for (const plain of [false, true]) assert.ok(painted(built(code, undefined, null, { plain }), STEEL, 'inner').length > 0, `${code}${plain ? ' on weak devices' : ''}: steel columns in the hall`);
  assert.equal(painted(built('AG13'), STEEL, 'inner').length, 0, 'the old halls have blue columns');
});

test('Pudu has a hall with an orange ceiling, Bukit Jalil orange-red arches over a roof of white cloth', () => {
  const ORANGE_CEILING = 0x8f3d2f, STEEL = 0xd9542d, CLOTH = 0xf8f6ef;
  for (const code of ['AG10', 'SP10']) assert.ok(painted(built(code), ORANGE_CEILING, 'inner').length > 0, `${code}: orange ceiling`);
  assert.equal(painted(built('AG15'), ORANGE_CEILING, 'inner').length, 0, 'the other stations keep the grey ceiling');
  const s = built('SP17');
  assert.ok(painted(s, STEEL, 'outer').length > 0, 'orange-red arches');
  assert.ok(painted(s, CLOTH, 'outer').length > 0, 'a white roof');
  assert.equal(painted(s, 0x2f8f5b, 'outer').length, 0, 'no green arches');
});

test('IOI Puchong Jaya has red and white louvres, Taman Perindustrian Puchong silver arches and a red slot, Puchong Perdana a roof like a wing', () => {
  const RED = 0xb8404a, WHITE = 0xeceeee, SLOT = 0xff2a1f, ARCH = 0xf2f4f5, WING = 0xf2f3f3;
  for (const plain of [false, true]) {
    const s = built('SP24', undefined, null, { plain });
    assert.ok(painted(s, RED, 'outer').length > 0 && painted(s, WHITE, 'outer').length > 0, `SP24${plain ? ' on weak devices' : ''}: red and white louvres`);
  }
  const arches = built('SP26');
  assert.ok(painted(arches, ARCH, 'outer').length > 0 && painted(arches, SLOT, 'outer').length > 0, 'SP26: arches and a slot of light');
  const weak = built('SP26', undefined, null, { plain: true });
  assert.equal(painted(weak, ARCH, 'outer').length + painted(weak, SLOT, 'outer').length, 0, 'SP26: neither on weak devices');
  const wing = built('SP28'), top = painted(wing, WING, 'outer').reduce((a, c) => (c[1] > a[1] ? c : a));
  assert.ok(Math.abs(top[2] - (wing.L.v0 + wing.L.v1) / 2) > 2, `SP28: the top of the roof is ${top[2].toFixed(1)} m across, not in the middle`);
  const vault = built('SP20'), crest = painted(vault, 0xe6e9ea, 'outer').reduce((a, c) => (c[1] > a[1] ? c : a));
  assert.ok(Math.abs(crest[2] - (vault.L.v0 + vault.L.v1) / 2) < 2, 'SP20: the top of the usual vault is in the middle');
});

// What the two long buildings and their walks bring to the ground: their white and blue corners below head height, beside the station.
function onTheGround(code, colors) {
  const s = built(code), { st, L } = s;
  return colors.flatMap((c) => painted(s, c, 'outer')).filter(([, y, v]) => v < L.v0 - 0.55 && y < 1.5)
    .map(([u, y, v]) => [st.x + st.tx * u - st.tz * v, st.y + y, st.z + st.tz * u + st.tx * v]);
}

test('Miharja and Pandan Jaya have their long building and walk on no road, path, river or house of the map', () => {
  for (const [code, colors] of [['AG12', [0xe9e7e0]], ['AG14', [0xe9e7e0, 0x1d4e9f]]]) {
    const points = onTheGround(code, colors);
    assert.ok(points.length > 100, `${code}: there is something on the ground`);
    const xs = points.map((p) => p[0]), zs = points.map((p) => p[2]);
    const taken = mapIn(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
    for (const [x, y, z] of points) {
      const house = taken(x, z, y - 0.2, y + 2);
      assert.ok(!house || house === 'a track', `${code}: ${house} at ${x.toFixed(0)}, ${z.toFixed(0)}`);
      const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), t = tileAt(tx, tz);
      for (const { pts, width } of [...t.roads.filter((e) => !e.lift), ...t.rivers]) {
        for (let i = 2; i < pts.length; i += 2) {
          const ax = pts[i - 2] + t.ox, az = pts[i - 1] + t.oz, dx = pts[i] + t.ox - ax, dz = pts[i + 1] + t.oz - az;
          const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
          assert.ok(Math.hypot(x - ax - dx * k, z - az - dz * k) > width / 2 - 0.05, `${code}: on a way or a river at ${x.toFixed(1)}, ${z.toFixed(1)}`);
        }
      }
    }
  }
});

test('Sri Petaling has an open hall: a brown sheet over white trusses', () => {
  const BROWN = 0x8a6042, TRUSS = 0xf4f3ee;
  for (const plain of [false, true]) {
    const s = built('SP18', undefined, null, { plain });
    assert.ok(painted(s, BROWN, 'outer').length > 0 && painted(s, TRUSS, 'outer').length > 0, `SP18${plain ? ' on weak devices' : ''}`);
  }
  assert.equal(painted(built('SP15'), BROWN, 'outer').length, 0);
});

test('no tree of the map grows into the long buildings and the covered walks', () => {
  for (const [code, file] of [['AG12', louvres], ['AG14', pandanjaya]]) {
    const { all, st } = built(code), strips = [];
    all.tracks.keepClear = (...strip) => strips.push(strip);
    all.prepare(st);
    assert.ok(file.shell.bare.length > 1, code);
    for (const [u0, v0, u1, v1, wide] of file.shell.bare) {
      const want = [...toWorld(st, u0, v0), ...toWorld(st, u1, v1), wide];
      assert.ok(strips.some((got) => got.every((q, i) => Math.abs(q - want[i]) < 1e-9)), `${code}: ${u0}, ${v0} to ${u1}, ${v1}`);
    }
  }
});

test('the name of Miharja and Pandan Jaya hangs over the door of the tall box, turned as the station is', () => {
  for (const [code, file] of [['AG12', louvres], ['AG14', pandanjaya]]) {
    const s = built(code), { tx, tz } = s.st, boards = s.outer.objects.filter((o) => o.material === s.own.material), [{ geometry }] = boards;
    const p = geometry.attributes.position, [, middle, , , wide] = file.shell.bare[0], front = middle - (wide - 8) / 2;
    assert.ok(boards.length === 1 && p.count === 4, `${code}: one board`);
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * tx + p.getZ(i) * tz, v = p.getZ(i) * tx - p.getX(i) * tz;
      assert.ok(u > -26.2 && u < -21.9 && v < front - 0.55 && v > front - 0.65, `${code}: a corner at ${u.toFixed(1)}, ${v.toFixed(1)}, the front is at ${front}`);
    }
  }
});
