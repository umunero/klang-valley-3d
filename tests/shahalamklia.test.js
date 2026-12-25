// The looks of the Shah Alam Line (src/stations/lines/shahalam.js) and of KLIA Transit (klia.js, with kliabts.js for Bandar Tasik Selatan): what
// they draw at the stations of their line, and what they cost with the roof and the shell counted in. lines.test.js tries every file for walking, bumping and its
// weight in the hall; here are the parts that belong to these two lines. Run: node --test tests/shahalamklia.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { fileOf, takeTile } from '../shared/pack.js';
import { FLOOR, STAIR, toWorld } from '../shared/station.js';
import { SITES } from '../shared/stations.js';
import { decode } from '../src/world/tile.js';
import shahalam, { EAVE } from '../src/stations/lines/shahalam.js';
import klia from '../src/stations/lines/klia.js';
import bts from '../src/stations/lines/kliabts.js';
import salak from '../src/stations/lines/kliasalak.js';
import { built, painted } from './built.js';
import { walked } from './walker.js';

const triangles = (s, part) => s[part].objects.reduce((n, o) => n + o.geometry.index.count / 3, 0);
const all = (s) => triangles(s, 'inner') + triangles(s, 'outer');

// One station of each kind of the Shah Alam Line: the end of the line with one platform, two platforms beside the tracks, one between them.
const SA = { SA1: 'single platform', SA15: 'two platforms', SA17: 'island' };

for (const [code, name] of Object.entries(SA)) {
  test(`Shah Alam, ${code} (${name}): hall, platform and roof together stay within 5,000 triangles more than the usual station, 1,500 on weak devices`, () => {
    for (const [plain, room] of [[false, 5000], [true, 1500]]) {
      const usual = built(code, undefined, null, { plain }), mine = built(code, undefined, shahalam, { plain });
      assert.ok(all(mine) < all(usual) + room, `${code}${plain ? ' (weak)' : ''}: ${all(mine)} triangles, the usual station has ${all(usual)}`);
    }
    const weak = built(code, undefined, shahalam, { plain: true }), normal = built(code, undefined, shahalam);
    assert.ok(all(weak) <= all(normal), `${code}: weak devices get more than the others`);
  });
}

test('Shah Alam: the hall has gates with red flaps, a red booth for customer service and blue machines, the platform a dark roof', () => {
  for (const code of Object.keys(SA)) {
    const s = built(code, undefined, shahalam);
    assert.ok(painted(s, 0xd2312b).length >= 4 * 3, `${code}: the flaps of the gates`);
    assert.ok(painted(s, 0xb4232a).length > 0, `${code}: the booth is not there`);
    assert.ok(painted(s, 0x1a8fc9).length > 0, `${code}: the front of the machines`);
    assert.ok(painted(s, 0x3b4046, 'outer').length > 0, `${code}: the roof`);
  }
});

test('Shah Alam: the roof is high over the platform, with trusses under it, and nothing hangs low enough to bump into', () => {
  for (const code of Object.keys(SA)) {
    const s = built(code, undefined, shahalam), sheet = painted(s, 0x3b4046, 'outer');
    // The lowest corner of a sheet is its eave, 3.7 m over the platform (and 0.18 more for the thickness).
    const low = Math.min(...sheet.map(([, y]) => y));
    assert.ok(Math.abs(low - (FLOOR + EAVE + 0.18)) < 0.05, `${code}: the eave is at ${(low - FLOOR).toFixed(2)} m over the platform`);
    // The trusses: dark beams, about every 9 m, all of them over the heads of the people (and of the camera, 3.35 m high at most).
    const steel = painted(s, 0x2a2f34, 'outer'), places = [...new Set(steel.map(([u]) => Math.round(u * 2) / 2))].sort((p, q) => p - q);
    const frames = places.filter((u, i) => i === 0 || u - places[i - 1] > 2);
    assert.ok(frames.length >= 8, `${code}: ${frames.length} trusses along the roof`);
    const hang = Math.min(...steel.map(([, y]) => y));
    assert.ok(hang > FLOOR + 3.3, `${code}: a truss comes down to ${(hang - FLOOR).toFixed(2)} m over the platform`);
  }
});

test('Shah Alam: along the outside of the tracks stand screens of louvres up to the roof, drawn by the roof or by the wall of the platform', () => {
  const white = (s, part, v, wide = 0.3) => painted(s, 0xeceeee, part).filter(([, y, z]) => Math.abs(z - v) < wide && y > FLOOR - 0.2 && y < FLOOR + EAVE + 0.1);
  const island = built('SA17', undefined, shahalam), { v0, v1 } = island.L;
  for (const v of [v0, v1]) assert.ok(white(island, 'outer', v).length >= 8, `island: no screen at ${v.toFixed(1)}`);
  // Beside the street the platform has its own wall, so the roof leaves it alone.
  const side = built('SA15', undefined, shahalam), [a, b] = [side.L.v0, side.L.v1];
  for (const v of [a, b]) {
    assert.ok(white(side, 'inner', v, 0.5).length >= 8, `two platforms: no wall at ${v.toFixed(1)}`);
    assert.equal(white(side, 'outer', v, 0.3).length, 0, `two platforms: the roof draws a second screen at ${v.toFixed(1)}`);
  }
});

test('Shah Alam: the hall has a cream floor with a guide strip, and a ceiling that stays open for the stairs', () => {
  const s = built('SA17', undefined, shahalam);
  const strip = painted(s, 0x3b4045).filter(([, y]) => y < s.L.hall.y + 0.05);
  assert.ok(strip.length >= 8, 'the guide strip');
  assert.ok(painted(s, 0xf6e0c8).length > 0, 'the floor is cream');
  // Over the stairs there is no ceiling: no lamp and no panel at the height of the ceiling inside their openings.
  const top = s.L.hall.y + 3.35, panels = painted(s, 0xf4f4f2).filter(([, y]) => Math.abs(y - top) < 0.02);
  assert.ok(panels.length > 0, 'a ceiling');
  for (const q of s.L.stairs) {
    const [x0, x1] = [Math.min(q.u0, q.u1) + 0.05, Math.max(q.u0, q.u1) - 0.05];
    const inside = panels.filter(([u, , v]) => u > x0 && u < x1 && Math.abs(v - q.v) < 1.2);
    assert.equal(inside.length, 0, `the ceiling closes the stairs at ${q.u0}`);
  }
});

test('Shah Alam: the dark strip on a platform runs along each track, just inside the yellow dots, and stops before the stairs', () => {
  for (const code of ['SA17', 'SA15']) {
    const s = built(code, undefined, shahalam), strip = painted(s, 0x3b4045).filter(([, y]) => Math.abs(y - FLOOR - 0.012) < 0.003);
    assert.ok(strip.length >= 16, `${code}: ${strip.length} corners of the strip`);
    for (const p of s.L.platforms) {
      const mine = strip.filter(([u, , v]) => v > Math.min(p.a(u), p.b(u)) - 0.1 && v < Math.max(p.a(u), p.b(u)) + 0.1);
      for (const [u, , v] of mine) {
        const edges = [p.edges[0] >= 0 ? Math.abs(v - p.a(u)) : Infinity, p.edges[1] >= 0 ? Math.abs(v - p.b(u)) : Infinity], d = Math.min(...edges);
        assert.ok(d > 0.95 && d < 1.45, `${code}: a corner of the strip is ${d.toFixed(2)} m from the edge of the platform`);
      }
    }
    for (const q of s.L.stairs) {
      const [a, c] = [Math.min(q.u0, q.u1), Math.max(q.u0, q.u1)];
      assert.equal(strip.filter(([u, , v]) => u > a + 0.1 && u < c - 0.1 && Math.abs(v - q.v) < STAIR / 2).length, 0, `${code}: the strip runs into the stairs at ${q.u0}`);
    }
  }
});

// ---------- KLIA Transit ----------

// Five stations on the ground: two with a platform each side (Putrajaya & Cyberjaya, Salak Tinggi), one of them with its own roof
// (Bandar Tasik Selatan), one with a wave of grey sheet (Salak Tinggi), two with an island (the airport).
const KT = { KT3: [klia, 'two platforms'], KT4: [salak, 'two platforms, wave roof'], KT5: [klia, 'island, airport'], KT6: [klia, 'island, airport'], KT2: [bts, 'two platforms, white canopy'] };

for (const [code, [file, name]] of Object.entries(KT)) {
  test(`KLIA Transit, ${code} (${name}): hall, platform and roof together stay within 5,000 triangles more than the usual station, 1,500 on weak devices`, () => {
    for (const [plain, room] of [[false, 5000], [true, 1500]]) {
      const usual = built(code, undefined, null, { plain }), mine = built(code, undefined, file, { plain });
      assert.ok(all(mine) < all(usual) + room, `${code}${plain ? ' (weak)' : ''}: ${all(mine)} triangles, the usual station has ${all(usual)}`);
    }
    assert.ok(all(built(code, undefined, file, { plain: true })) <= all(built(code, undefined, file)), `${code}: weak devices get more than the others`);
  });
}

test('KLIA Transit: the boards are magenta, the hall has a window under a magenta band, kiosks with a magenta head and gates with red flaps', () => {
  for (const code of Object.keys(KT)) {
    const s = built(code, undefined, KT[code][0]);
    assert.ok(painted(s, 0xa3147a).length >= 16, `${code}: the magenta of the counter and the kiosks`);
    assert.ok(painted(s, 0xd2312b).length >= 4 * 3, `${code}: the flaps of the gates`);
  }
});

test('KLIA Transit: the airport has a dark bronze ceiling and dark triangles in the floor, the other stations a grey ceiling and a plain floor', () => {
  for (const [code, airport] of [['KT5', true], ['KT6', true], ['KT3', false], ['KT4', false]]) {
    const s = built(code, undefined, klia);
    assert.equal(painted(s, 0x8c806e).length > 0, airport, `${code}: the bronze slats`);
    assert.equal(painted(s, 0xc4cacf).length > 0, !airport, `${code}: the grey slats`);
    assert.equal(painted(s, 0x474c50).length >= 4 * 3, airport, `${code}: the dark triangles`);
  }
});

test('KLIA Transit: the deck lies over the people, its columns stand where the usual posts do, and the seats keep clear of them', () => {
  for (const code of ['KT3', 'KT5', 'KT6']) {
    let told = null;
    const s = built(code, undefined, { ...klia, shell: { *roof(t) { told = t.posts; yield* klia.shell.roof(t); } } });
    const deck = painted(s, 0xd3d5d4, 'outer');
    assert.ok(deck.length > 0, `${code}: no deck`);
    const low = Math.min(...deck.map(([, y]) => y));
    assert.ok(low > FLOOR + 3.3, `${code}: the deck comes down to ${(low - FLOOR).toFixed(2)} m over the platform`);
    const feet = painted(s, 0xeceeee, 'outer').filter(([, y]) => Math.abs(y - FLOOR) < 0.01);
    assert.ok(told.length >= 4, `${code}: ${told.length} places for columns`);
    for (const u of told) assert.ok(feet.some(([x]) => Math.abs(x - u) < 0.4), `${code}: no column at ${u}`);
    const seats = painted(s, 0xa7adb1).filter(([, y]) => y > FLOOR + 0.3 && y < FLOOR + 0.6);
    for (const [pu, , pv] of feet) {
      const hit = seats.find(([u, , v]) => Math.abs(u - pu) < 0.3 && Math.abs(v - pv) < 1);
      assert.ok(!hit, `${code}: a seat at ${hit?.map((n) => n.toFixed(1))} is on the column at ${pu.toFixed(1)}, ${pv.toFixed(1)}`);
    }
  }
});

test('KLIA Transit: Bandar Tasik Selatan has the white canopy and not the deck, and takes the codes of its own station only', () => {
  assert.deepEqual(bts.codes, ['KT2']);
  assert.deepEqual(bts.lines, ['KT']);
  const s = built('KT2', undefined, bts);
  assert.ok(painted(s, 0xdde0e2, 'outer').length > 0, 'the pale ribbed sheet of the canopy');
  assert.equal(painted(s, 0xd3d5d4, 'outer').length, 0, 'the concrete deck of the other stations');
  assert.ok(painted(s, 0xa3147a).length > 0, 'the magenta of the line');
});

test('KLIA Transit: the hall of the airport has white round columns with a steel ring in two rows, beside the way to the stairs, and people walk around them', () => {
  for (const [code, columns] of [['KT5', true], ['KT6', true], ['KT3', false], ['KT4', false]]) {
    const s = built(code, undefined, klia), { st, L } = s, ring = painted(s, 0xaeb4b8).filter(([, y]) => y > L.hall.y - 0.01 && y < L.hall.y + 0.2);
    assert.equal(ring.length > 0, columns, `${code}: the steel rings`);
    if (!columns) continue;
    assert.ok(ring.length >= 4 * 14, `${code}: ${ring.length} corners of rings`);
    for (const [u, , v] of ring) {
      assert.ok(Math.abs(u) > 2.3 && Math.abs(u) < 3.5, `${code}: a ring at ${u.toFixed(1)} along the hall`);
      for (const q of L.stairs) assert.ok(Math.abs(q.v - v) > STAIR / 2 + 1.1, `${code}: a ring only ${Math.abs(q.v - v).toFixed(1)} m beside the stairs`);
    }
    // One column where the rings are: they cannot be walked through, and the pillars are as high as the hall.
    const vs = [...new Set(ring.map(([, , v]) => Math.round(v * 20) / 20))].sort((a, b) => a - b), spots = [];
    for (const v of vs) { const last = spots.at(-1); if (last && v - last.max < 0.6) last.max = v; else spots.push({ min: v, max: v }); }
    assert.ok(spots.length >= 2, `${code}: ${spots.length} places for columns`);
    // (A stand is four walls round its box: somebody with a radius of 0.32 m who comes within that of a side is stopped.)
    for (const { min, max } of spots) for (const u of [-2.9, 2.9]) {
      const v = (min + max) / 2;
      assert.ok(s.solids.push(...toWorld(st, u, v - 0.3), 0.32, st.y + L.hall.y + 0.45, st.y + L.hall.y + 1.75).hit, `${code}: a column at ${u}, ${v.toFixed(1)} can be walked through`);
    }
    const white = painted(s, 0xeceeee).filter(([u, y]) => Math.abs(Math.abs(u) - 2.9) < 0.6 && y > L.hall.y + 2.5);
    assert.ok(white.length > 0, `${code}: the columns do not reach the ceiling`);
    walked(s, `${code}, the columns of the airport hall`);
  }
});

test('the walls around the stairs have the colour that the file gives them, not the usual grey', () => {
  const usual = (code) => painted(built(code), 0xe8e9e7, 'outer').length + painted(built(code), 0xe6e9ea, 'outer').length;
  for (const [code, file, hex] of [['SA17', shahalam, 0xe8e9e7], ['SA15', shahalam, 0xe8e9e7], ['KT3', klia, 0xe6e9ea], ['KT5', klia, 0xe6e9ea]]) {
    assert.equal(usual(code), 0, `${code}: the usual station has these colours already`);
    assert.ok(painted(built(code, undefined, file), hex, 'outer').length >= 8, `${code}: the walls of the stairs`);
  }
});

// The map has a canopy at KLIA T1 (style 7, 113 corners, 4.2 to 4.9 m above its own ground) that lies as a big white slab at waist height beside the
// stairs of exit A, where the street is higher. shared/stations.js hides it.
test('KLIA T1 (KT5): the canopy of the map that ends up as a white slab beside exit A is hidden', () => {
  const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
  const packs = new Set(JSON.parse(data('ground.json')).files);
  const raw = JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(-1, 44, packs)}.bin`), -1, 44)));
  const slabs = (tile) => tile.buildings.filter((b) => b.style === 7 && b.min === 4.2 && b.h === 4.9 && b.rings[0].length > 100).length;
  const kept = SITES.splice(0);
  let before;
  try { before = slabs(decode(structuredClone(raw), -1, 44)); } finally { SITES.push(...kept); }
  assert.equal(before, 1, 'the map has the canopy');
  assert.equal(slabs(decode(structuredClone(raw), -1, 44)), 0, 'and it is hidden');
});

// ---------- Round 3: the shape of the roofs ----------

test('Shah Alam: the two ends of the roof are not alike: the high end has a prow that reaches beyond the end wall, the low end a slope', () => {
  for (const code of ['SA1', 'SA15', 'SA17']) {
    const s = built(code, undefined, shahalam), us = painted(s, 0x3b4046, 'outer').map((c) => c[0]);
    assert.ok(us.length > 0, `${code}: the roof`);
    // The roof reaches 2.4 m further at the +u end than at the other one: its middle lies beyond the middle of the station.
    assert.ok((Math.max(...us) + Math.min(...us)) / 2 > 0.9, `${code}: the roof reaches from ${Math.min(...us).toFixed(1)} to ${Math.max(...us).toFixed(1)}`);
  }
});

test('Salak Tinggi: the roof is a wave of grey sheet, a crest at each end of the shell and a trough between, and the columns reach up to it', () => {
  const s = built('KT4', undefined, salak), sheet = painted(s, 0x79838a, 'outer');
  assert.ok(sheet.length >= 400, `the sheet is drawn (${sheet.length} corners)`);
  const ys = sheet.map((c) => c[1]), high = Math.max(...ys), low = Math.min(...ys);
  assert.ok(high - low > 2, `the crests stand ${(high - low).toFixed(1)} m over the edges`);
  // Along one platform, over its middle line: more than one crest.
  const line = sheet.filter(([, , v]) => Math.abs(v - (s.L.platforms[0].a(0) + s.L.platforms[0].b(0)) / 2) < 1.2).sort((a, b) => a[0] - b[0]);
  let crests = 0;
  for (let i = 1; i < line.length - 1; i++) if (line[i][1] > line[i - 1][1] + 0.05 && line[i][1] >= line[i + 1][1] && line[i][1] > low + 1.8) crests++;
  assert.ok(crests >= 2, `${crests} crests along a platform`);
  // The heads of the columns (white round tubes) lie under the sheet: nothing stands higher than the shell over it.
  const white = painted(s, 0xeceeee, 'outer').filter(([, y]) => y > low - 0.6);
  assert.ok(white.length > 0, 'columns');
  for (const [u, y, v] of white) {
    const over = sheet.filter(([a, , z]) => Math.abs(a - u) < 2.2 && Math.abs(z - v) < 3.5).map((c) => c[1]);
    assert.ok(over.length === 0 || y <= Math.max(...over) + 0.01, `a column head at ${u.toFixed(1)}, ${y.toFixed(1)} sticks out above the roof`);
  }
});
