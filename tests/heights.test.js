// How high the buildings are: what scripts/measure-heights.mjs makes out of the pictures from satellites, and what stands in the map files since then.
// Run: node --test tests/heights.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { STYLE } from '../shared/kinds.js';
import { joinTiles, tilesOf } from '../shared/pack.js';
import { DRESSED } from '../scripts/lib/fixed-heights.mjs';
import { Heights, STEP, toUtm } from '../scripts/lib/heights.mjs';
import { buildingsOf, readMap, writeMap } from '../scripts/lib/mapfiles.mjs';
import { CELL, decide, look, real, suit } from '../scripts/lib/measure.mjs';
import { PUBLISHED, meant } from '../scripts/lib/published.mjs';
import { dome, under, walls } from '../scripts/lib/roofs.mjs';
import { Buckets, bounds, centroid, inRings, ringArea, united, wallsOf } from '../scripts/lib/shapes.mjs';
import { skylineOf } from '../scripts/lib/skyline.mjs';
import { terrain } from './place.js';

test('what is measured becomes what is real', () => {
  for (let m = STEP; m <= 100; m += STEP) assert.ok(real(m) >= real(m - STEP), `${m} m is lower than ${m - STEP} m`);
  for (let m = 6; m <= 15; m++) assert.ok(Math.abs(real(m) - m) < 1.6, `houses of ${m} m become ${real(m).toFixed(1)} m`);
  assert.ok(real(50) < 40 && real(80) < 60, 'towers are measured too high');
  assert.ok(real(99) > 110, 'nothing over 100 m is measured, but there are many such towers');
});

test('the pictures lie where the map lies', () => {
  // The same with another program (PROJ): the Petronas Towers and three corners of the map in UTM zone 47 north
  for (const [x, z, east, north] of [[0, 0, 801390.67, 349439.48], [-40000, -16000, 761330.26, 365349.63], [15000, 28000, 816476.11, 321455.35], [5000, 49000, 806515.35, 300414]]) {
    const [e, n] = toUtm(x, z);
    assert.ok(Math.hypot(e - east, n - north) < 0.05, `${x}, ${z}: ${e.toFixed(2)}, ${n.toFixed(2)}`);
  }
  // They were made a few metres too far west and north: a house at 0, 0 stands at -3.6, -4.2 in them.
  const wide = 100, dot = 0.5, [east, north] = toUtm(-3.6, -4.2), bytes = new Uint8Array(wide * wide), n = 40;
  for (let y = 40; y < 60; y++) bytes.fill(20, y * wide + 40, y * wide + 60);
  const seen = Heights.prototype.square.call({ list: [{ x0: east - 25, y0: north + 25, wide, high: wide, dot, bytes }] }, -20, -20, n, 1), cells = [...seen.keys()].filter((k) => seen[k]);
  for (const v of [cells.map((k) => (k % n) - 19.5), cells.map((k) => Math.floor(k / n) - 19.5)]) assert.ok(Math.abs(v.reduce((a, b) => a + b, 0) / cells.length) < 0.5, 'it does not stand at 0, 0');
});

// ---------- a small place that does not exist ----------

const box = (x0, z0, x1, z1) => Float64Array.of(x0, z0, x1, z0, x1, z1, x0, z1);
const building = (kind, ring, more = {}) => {
  const [cx, cz] = centroid(ring);
  return { tile: null, kind, pitched: false, known: false, h: 6.6, min: 0, rings: [ring], area: Math.abs(ringArea(ring)), cx, cz, box: bounds(ring), ...more };
};
// Measures these buildings where the pictures show the heights roof(x, z), and decides
function measure(buildings, roof, free) {
  const n = 128, x0 = -56, z0 = -56, heights = { square: (x0, z0, n, cell, out) => { for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) out[k] = Math.round(roof(x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell) / STEP); } };
  assert.equal(CELL * n, 256);
  look(heights, buildings, new Set(buildings), x0, z0, n, free);
  const towers = buildings.flatMap((b) => b.towers ?? []);
  decide([...buildings, ...towers]);
  return towers;
}
const uneven = (x, z) => Math.sin(x * 1.7) * Math.cos(z * 2.3); // -1 … 1 m, as in the pictures

test('houses of a row have the same height, also beside a tower', () => {
  const row = Array.from({ length: 12 }, (_, i) => building(STYLE.house, box(i * 6, 0, i * 6 + 6, 18), { h: i % 3 ? 6.6 : 9.7 })), tower = building(STYLE.flat, box(80, -10, 110, 20), { h: 15.9 });
  // The pictures are not sharp: the tower makes all higher that is closer than 20 m to it.
  measure([...row, tower], (x, z) => (x > 80 && x < 110 && z > -10 && z < 20 ? 76 : x > 60 && x < 80 ? 7 + (x - 60) * 3 : z > 0 && z < 18 && x > 0 && x < 60 ? 7.5 + uneven(x, z) : 0));
  assert.deepEqual([...new Set(row.map((b) => `${b.kind} ${b.to.toFixed(1)}`))], [`${STYLE.house} 6.6`]);
  assert.ok(tower.to > 45 && tower.to < 60, `the tower: ${tower.to} m`);
});

test('beside a tower a row looks higher towards its end, and stays a row', () => {
  // As at Bangsar: seven houses, and those beside the tower look like towers, too.
  const looks = [16, 22, 28, 40, 75, 83, 86], houses = looks.map((_, i) => building(STYLE.house, box(i * 7, 0, i * 7 + 7, 20))), tower = building(STYLE.condo, box(60, -10, 90, 40), { known: true, h: 178 });
  measure([...houses, tower], (x, z) => (x > 60 && x < 90 && z > -10 && z < 40 ? 100 : x > 0 && x < 49 && z > 0 && z < 20 ? looks[Math.floor(x / 7)] : 0));
  assert.ok(houses.every((b) => b.kind === STYLE.house && b.to < 13), houses.map((b) => b.to).join(', '));
  // As at Dang Wangi: the high one in a row of shops gives its height to none of them.
  for (const high of [45, 99]) {
    const shops = [box(0, 0, 12, 20), box(12, 0, 24, 20), box(24, 0, 41, 20)].map((ring) => building(STYLE.shop, ring));
    measure(shops, (x, z) => (x > 0 && x < 41 && z > 0 && z < 20 ? (x < 12 ? 9 : x < 24 ? 17 : high) : 0));
    assert.ok(shops[0].to < 20 && shops[1].to < 20 && shops[2].to > 27, shops.map((b) => b.to).join(', '));
  }
  // A narrow one between two high ones has at most one floor more than its lowest quarter shows.
  const between = [box(0, 0, 12, 24), box(12, 0, 20, 24), box(20, 0, 32, 24)].map((ring) => building(STYLE.shop, ring));
  measure(between, (x, z) => (x > 0 && x < 32 && z > 0 && z < 24 ? (x > 12 && x < 20 ? 9 : 45) : 0));
  assert.ok(between[1].to < 13 && between[0].to > 25, between.map((b) => b.to).join(', '));
  // A block of flats says nothing about the house that touches it.
  const house = building(STYLE.house, box(0, 0, 8, 20)), flats = building(STYLE.house, box(8, 0, 20, 20));
  measure([house, flats], (x, z) => (x > 0 && x < 20 && z > 0 && z < 20 ? (x < 8 ? 10 : 30) : 0));
  assert.ok(house.to < 13 && flats.kind === STYLE.flat && flats.to > 18, `${house.to} beside ${flats.to} m`);
});

test('a tower on a wide lower part becomes a building of its own', () => {
  const mall = () => building(STYLE.shop, box(0, 0, 100, 70), { h: 16 }), roof = (x, z) => (x > 20 && x < 52 && z > 20 && z < 50 ? 92 : x > 0 && x < 100 && z > 0 && z < 70 ? 21 + uneven(x, z) : 0);
  const b = mall(), towers = measure([b], roof);
  assert.equal(towers.length, 1);
  const [{ to, area, rings: [ring] }] = towers;
  assert.ok(to > 60 && to < 75, `the tower: ${to} m`);
  assert.ok(area > 700 && area < 1200, `${area.toFixed(0)} m² instead of 960`);
  for (let i = 0; i < ring.length; i += 2) assert.ok(inRings(b.rings, ring[i], ring[i + 1]), 'it stands on the lower part');
  assert.ok(b.to > 12 && b.to < 22, `the lower part: ${b.to} m`);
  assert.equal(measure([mall()], roof, () => false).length, 0, 'none where a track runs');
});

test('a tower that stands beside its outline in the pictures stays whole', () => {
  // A tall one leans to one side there: half of the outline looks low, and as much beside it looks high.
  const tower = building(STYLE.office, box(0, 0, 36, 40), { h: 20.4 });
  assert.equal(measure([tower], (x, z) => (x > 16 && x < 52 && z > 0 && z < 40 ? 90 : 0)).length, 0);
  assert.ok(tower.to > 55, `${tower.to} m`);
});

test('a car park below towers of the map is not as high as they are', () => {
  const park = building(STYLE.parking, box(0, 0, 60, 60), { h: 15.4 }), towers = [building(STYLE.flat, box(4, 4, 28, 56), { h: 24.4 }), building(STYLE.flat, box(32, 4, 56, 56), { h: 24.4 })];
  measure([park, ...towers], (x, z) => (x > 0 && x < 60 && z > 0 && z < 60 ? 85 : 0));
  assert.ok(towers.every((t) => t.to > 50), 'the towers are high');
  assert.ok(!park.to || park.to < 30, `the car park: ${park.to} m`);
  const tower = building(STYLE.office, box(0, 0, 40, 40), { h: 12.4 }), lift = building(STYLE.office, box(14, 14, 24, 24), { h: 12.4 });
  measure([tower, lift], (x, z) => (x > 0 && x < 40 && z > 0 && z < 40 ? 85 : 0));
  assert.ok(tower.to > 50, `the lift on a tower does not make a car park of it: ${tower.to} m`);
});

test('what is known stays, and nothing grows into the tracks', () => {
  const b = [building(STYLE.office, box(0, 0, 30, 30), { known: true, h: 44 }), building(STYLE.shop, box(40, 0, 60, 20), { keep: true, h: 8.2 }), building(STYLE.shop, box(80, 0, 100, 20), { most: 9.5, h: 8.2 }), building(STYLE.civic, box(120, 0, 150, 30), { least: 14, h: 15.2 })];
  measure(b, (x, z) => (z > 0 && z < 30 ? (x > 0 && x < 30 ? 60 : x > 120 && x < 150 ? 5 : x > 40 && x < 100 ? 18 : 0) : 0));
  assert.deepEqual(b.map((q) => q.to), [undefined, undefined, 9.5, 14]);
  const below = (h) => { const b = building(STYLE.office, box(0, 0, 30, 30), { bridge: 9.5, h: 8.4 }); measure([b], (x, z) => (x > 0 && x < 30 && z > 0 && z < 30 ? h : 0)); return b.to; };
  assert.equal(below(20), 9.5, 'a low building stays below a road');
  assert.ok(below(85) > 50, 'a road leads past a tower, or into it');
});

test('a mark that can only be that of the lower part goes, but not beside a larger known tower', () => {
  const high = (x, z) => (x > 0 && x < 70 && z > 0 && z < 40 ? 85 : 0), tower = () => building(STYLE.office, box(0, 0, 40, 40), { known: true, h: 120.4 }), low = (known) => building(STYLE.office, box(40, 0, 70, 40), { known, h: 4.4 });
  const alone = building(STYLE.office, box(0, 0, 40, 40), { known: true, h: 16.4 });
  measure([alone], (x, z) => (x > 0 && x < 40 && z > 0 && z < 40 ? 85 : 0));
  assert.ok(!alone.known && alone.to > 50, `four floors in the map, a tower in the pictures: ${alone.to} m`);
  const skirt = low(true);
  measure([tower(), skirt], high);
  assert.ok(skirt.known && !skirt.to, 'one floor beside a tower that leans over it');
});

test('a tower of which the map knows one piece is as high as that piece', () => {
  const piece = building(STYLE.office, box(0, 0, 16, 40), { known: true, h: 92.4 }), rest = building(STYLE.office, box(16, 0, 60, 40), { h: 12.4 });
  measure([piece, rest], (x, z) => (x > 0 && x < 60 && z > 0 && z < 40 ? 96 : 0));
  assert.equal(rest.to, 92.4);
  const strip = building(STYLE.office, box(16, 0, 44, 2), { known: true, h: 104.4 }), tower = building(STYLE.office, box(16, 0, 60, 40), { h: 12.4 });
  measure([strip, tower], (x, z) => (x > 0 && x < 60 && z > 0 && z < 40 ? 96 : 0));
  assert.ok(tower.to > 70 && tower.to < 95, `a strip of 56 m2 says nothing: ${tower.to} m`);
});

test('an outline that is in the map twice is one building', () => {
  const twice = (more) => [building(STYLE.flat, box(0, 0, 40, 30), { h: 84.1 }), building(STYLE.flat, box(0, 0, 40, 30), { h: 84.1, ...more })];
  const a = twice(), b = twice({ known: true, h: 28.3 });
  measure(a, (x, z) => (x > 0 && x < 40 && z > 0 && z < 30 ? 15 : 0));
  assert.ok(a[1].to > 8 && a[1].to < 23 && a[0].to === a[1].to, `${a[0].to} and ${a[1].to} m`);
  const c = twice();
  c[1].rings.push(box(12, 8, 28, 22)); // a courtyard, where the other one shows
  measure(c, (x, z) => (x > 0 && x < 40 && z > 0 && z < 30 && !(x > 12 && x < 28 && z > 8 && z < 22) ? 25 : 5));
  assert.ok(c[1].to > 15 && c[0].to === c[1].to, `with a courtyard: ${c[0].to} and ${c[1].to} m`);
  measure(b, () => 0);
  assert.equal(b[0].to, 28.3);
});

test('no house, car park or factory is as high as a tower', () => {
  const kind = (kind, h, at = [9000, 0]) => { const b = building(kind, box(at[0], at[1], at[0] + 30, at[1] + 30), { h }); suit(b); return b.kind; };
  assert.equal(kind(STYLE.house, 9.7), STYLE.house);
  assert.equal(kind(STYLE.house, 31), STYLE.flat);
  assert.equal(kind(STYLE.shop, 90), STYLE.office);
  assert.equal(kind(STYLE.parking, 24.4), STYLE.parking);
  assert.equal(kind(STYLE.parking, 90), STYLE.flat);
  assert.equal(kind(STYLE.factory, 90, [900, 0]), STYLE.office, 'offices in the middle of the city');
});

// ---------- buildings that the map calls a roof ----------

const square = (x0, z0, x1, z1) => [...box(x0, z0, x1, z1)], area = (rings) => rings.reduce((all, r) => all + ringArea(r), 0);
const hipped = (x, z, w, d) => [[x, z, x + w, z, x + w - d / 2, z + d / 2, x + d / 2, z + d / 2], [x + w, z, x + w, z + d, x + w - d / 2, z + d / 2], [x + w, z + d, x, z + d, x + d / 2, z + d / 2, x + w - d / 2, z + d / 2], [x, z + d, x, z, x + d / 2, z + d / 2]];

test('outlines that share walls become one', () => {
  const join = (...list) => { const { at, walls } = wallsOf(list); return united(at, walls); };
  const [one, ...none] = join(...hipped(0, 0, 40, 20).map((r) => [r]));
  assert.ok(none.length === 0 && one.length === 1 && one[0].length === 8 && area(one) === 800, 'the four sides of a hipped roof');
  const yard = join([square(0, 0, 30, 10)], [square(0, 20, 30, 30)], [square(0, 10, 10, 20)], [square(20, 10, 30, 20)]);
  assert.deepEqual(yard.map((rings) => rings.map((r) => ringArea(r))), [[900, -100]], 'four wings around a yard');
  assert.equal(area(join([square(0, 0, 10, 10)], [square(10.1, 3, 20, 7)])[0]).toFixed(0), '140', 'half a wall, and not quite there');
  assert.equal(join([square(0, 0, 10, 10)], [square(10, 10, 20, 20)]).length, 2, 'only a corner');
});

// What becomes of roofs where the pictures show the heights roof(x, z)
function roofs(list, roof, more = []) {
  const n = 128, x0 = -56, z0 = -56, all = [...list, ...more], buckets = new Buckets(60);
  for (const b of all) buckets.add(b, ...b.box);
  under({ square: (x0, z0, n, cell, out) => { for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) out[k] = Math.round(roof(x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell) / STEP); } }, all, new Set(all), x0, z0, n);
  return walls(list, buckets);
}
const canopy = (ring, more) => building(STYLE.canopy, Float64Array.from(ring), { h: 4.9, min: 4.2, ...more }), within = (x0, z0, x1, z1, h) => (x, z) => (x > x0 && x < x1 && z > z0 && z < z1 ? h : 0);

test('the sides of a hipped roof become a building with walls', () => {
  const sides = hipped(0, 0, 60, 30).map((r) => canopy(r)), porch = canopy(square(20, 30, 40, 34)), { made, gone, solid, lifted } = roofs([...sides, porch], within(0, 0, 60, 30, 12));
  assert.deepEqual([made.length, solid.length, lifted.length, new Set(gone).size], [1, 0, 0, 4]);
  assert.deepEqual([made[0].kind, made[0].min, area(made[0].rings), porch.kind], [STYLE.civic, 0, 1800, STYLE.canopy]);
});

test('a high roof is a tower, a large one a hall, and what is small, low or over a way stays', () => {
  const what = (ring, h, more, others) => {
    const b = canopy(ring, more), { solid, lifted } = roofs([b], within(...bounds(ring), h), others);
    return solid.includes(b) ? 'tower' : lifted.includes(b) ? `hall ${b.min.toFixed(0)}` : `${b.kind === STYLE.canopy ? 'roof' : 'wrong'} ${b.h}`;
  };
  assert.equal(what(square(0, 0, 25, 30), 70), 'tower');
  assert.equal(what(square(0, 0, 40, 50), 15), 'hall 15');
  assert.equal(what(square(0, 0, 40, 50), 15, { way: true }), 'roof 4.9');
  assert.equal(what(square(0, 0, 40, 50), 6), 'roof 4.9');
  assert.equal(what(square(0, 0, 12, 14), 70), 'roof 4.9');
  assert.equal(what(square(0, 0, 25, 30), 70, {}, [building(STYLE.office, box(25, 0, 60, 30), { known: true, h: 210 })]), 'roof 4.9', 'beside a known tower');
  assert.equal(what(square(0, 0, 25, 30), 70, { h: 45.4, min: 44.7 }), 'tower', 'ten floors in the map');
  const roof = canopy(square(0, 0, 15, 40)), strip = building(STYLE.shop, box(15, 0, 19, 40), { h: 4.3 });
  assert.ok(roofs([roof], within(0, 0, 19, 40, 70), [strip]).solid.includes(roof), 'a narrow strip beside it looks as high, but only because of it');
});

test('the dome of a mosque gets steps', () => {
  const b = building(STYLE.worship, Float64Array.from({ length: 48 }, (_, i) => (i % 2 ? Math.sin((i - 1) * Math.PI / 24) : Math.cos(i * Math.PI / 24)) * 20), { h: 60 });
  dome(b);
  const steps = [b, ...b.towers];
  assert.equal(steps.at(-1).h, 60);
  steps.slice(1).forEach((s, i) => assert.ok(s.h > steps[i].h && s.area < steps[i].area, `step ${i + 1}`));
});

test('the map files take changed, fewer and new buildings', () => {
  const folder = pathToFileURL(`${fs.mkdtempSync(`${os.tmpdir()}/map-`)}/`), house = (x, z) => [STYLE.house, 66, 0, 1, 4, x, z, 100, 0, 0, 80, -100, 0];
  try {
    fs.mkdirSync(new URL('t/', folder));
    fs.writeFileSync(new URL('ground.json', folder), JSON.stringify({ files: ['2_-1_0'] }));
    fs.writeFileSync(new URL('t/2_-1_0.bin', folder), joinTiles([{ tx: -1, tz: 0, bytes: gzipSync(JSON.stringify({ b: [...house(100, 100), ...house(300, 100), ...house(500, 100)] })) }]));
    const map = readMap(folder), [first, second, third] = map.tiles[0].buildings;
    Object.assign(third, { h: 12.4, kind: STYLE.flat });
    writeMap(folder, map, { changed: [third], gone: [second], added: [{ ...first, known: true, h: 31.5, min: 5.4, rings: [square(-900, 40, -870, 70), square(-890, 50, -890 + 10, 60)] }] });
    const now = readMap(folder).tiles[0].buildings;
    assert.deepEqual(now.map((b) => [b.kind, b.known, b.h, b.min, b.rings.length, b.cx, b.cz]), [[STYLE.house, false, 6.6, 0, 1, -985, 14], [STYLE.flat, false, 12.4, 0, 1, -945, 14], [STYLE.house, true, 31.5, 5.4, 2, -885, 55]]);
  } finally { fs.rmSync(folder, { recursive: true }); }
});

// ---------- the map of the game ----------

const read = (name) => fs.readFileSync(new URL(`../public/data/${name}`, import.meta.url)), grid = JSON.parse(read('ground.json'));
const total = (steps) => { let s = 0; return steps.map((v) => (s += v) / 100); };
const tracks = JSON.parse(gunzipSync(read('transit.bin'))).tracks.map((t) => ({ x: total(t.x), y: total(t.y), z: total(t.z) }));
const NAMES = [['Menara Raja Laut', -1682, -503, 80, 160], ['North Reservoir', -807, 495, 4, 12], ['South Reservoir', -777, 570, 4, 12], ['beside the MRT station Persiaran KLCC', 753, 69, 8, 30],
  ['Menara MBSB, a shop of three floors before', -5080, 552, 80, 135], ['Menara I&P', -5078, 594, 80, 135], ['Plaza Zurich', -5304, 774, 80, 135], ['Menara 3 Petronas', -30, 148, 266, 268],
  ['a tower that the map calls a roof, at Raja Uda', 10, -1159, 136, 136], ['another one at Ampang Park', 821, -391, 60, 130], ['the roof beside Menara Maxis', -63, 80, 4, 6], ['the roof over the footbridge at Kampung Selamat', -14839, -4465, 9, 10]]; // name, place, lowest, highest

// Goes through the 800,000 buildings once and keeps only those that the tests ask for: all of them are too much for the memory.
const count = { all: 0, known: 0, pairs: 0, same: 0 }, tall = [], buckets = new Buckets(60), CELL_OF = 64, cell = (x, z) => Math.floor(x / CELL_OF) * 1e4 + Math.floor(z / CELL_OF), asked = new Set();
for (const { x, z } of tracks) x.forEach((v, i) => asked.add(cell(v, z[i])));
for (const [x, z] of [...DRESSED, ...PUBLISHED.flatMap((t) => [-60, 0, 60].flatMap((i) => [-60, 0, 60].map((j) => [t.x + i, t.z + j]))), ...NAMES.map((n) => n.slice(1))]) asked.add(cell(x, z));
const wanted = ([x0, z0, x1, z1]) => {
  for (let x = x0 - 16; x < x1 + 16 + CELL_OF; x += CELL_OF) for (let z = z0 - 16; z < z1 + 16 + CELL_OF; z += CELL_OF) if (asked.has(cell(Math.min(x, x1 + 16), Math.min(z, z1 + 16)))) return true;
  return false;
};
for (const name of grid.files) {
  for (const { tx, tz, bytes } of tilesOf(new Uint8Array(read(`t/${name}.bin`)))) {
    const corners = new Map();
    for (const b of buildingsOf({ tx, tz, data: JSON.parse(gunzipSync(bytes)) })) {
      count.all++;
      count.known += b.known;
      if (b.h >= 40) tall.push(b);
      if (wanted(b.box)) buckets.add(b, ...b.box);
      if (b.kind !== STYLE.house || b.known || b.area > 900) continue;
      for (let i = 0, [r] = b.rings; i < r.length; i += 2) { // houses that share a corner
        const key = `${Math.round(r[i] * 10)} ${Math.round(r[i + 1] * 10)}`, other = corners.get(key);
        if (other === undefined) corners.set(key, b.h);
        else { count.pairs++; count.same += other === b.h; }
      }
    }
  }
}
const at = (x, z) => buckets.at(x, z).filter((b) => inRings(b.rings, x, z));

test('the buildings of the map have measured heights', () => {
  assert.equal(grid.heights, 2023);
  const known = count.known / count.all;
  assert.ok(known > 0.05 && known < 0.08, `OpenStreetMap knows ${(known * 100).toFixed(1)} of 100, these are marked`);
  // The guess was 9.7, 31.6, 23.8 and 96.5 m.
  for (const [name, x, z, low, high] of NAMES) {
    const h = Math.max(...at(x, z).map((b) => b.h));
    assert.ok(h >= low && h <= high, `${name}: ${h} m`);
  }
});

test('buildings with fronts made by hand are as high as these', () => {
  const middle = ({ rings: [r] }) => [0, 1].map((k) => r.reduce((s, v, i) => (i % 2 === k ? s + v : s), 0) / (r.length / 2));
  const there = ([x, z, h]) => buckets.at(x, z).some((b) => Math.abs(b.h - h) < 0.06 && Math.hypot(middle(b)[0] - x, middle(b)[1] - z) < 1.5);
  assert.deepEqual(DRESSED.filter((q) => !there(q)), []);
});

test('every published height has a source, and the map has it', () => {
  for (const { name, x, z, kind, floors, metres, source, ...more } of JSON.parse(fs.readFileSync(new URL('../scripts/heights/towers.json', import.meta.url)))) {
    assert.ok(name && Number.isFinite(x + z) && /^https:\/\/\S+$/.test(source) && !floors !== !metres && Object.keys(more).length === 0, `${name}, ${x}, ${z}`);
    assert.ok(['flat', 'office', 'civic', 'condo'].includes(kind), `${name}: ${kind}`);
  }
  for (const t of PUBLISHED) {
    const b = meant(t, buckets, true);
    assert.ok(b, `no building at ${t.x}, ${t.z} for ${t.name}`);
    assert.deepEqual([b.kind, b.known, b.h], [t.kind, true, t.h], `${t.name}: after a change run npm run data:heights`);
  }
});

test('no building stands in the way of a raised track', () => {
  const bad = new Set();
  let over = 0;
  for (const { x, y, z } of tracks) {
    for (let i = 1; i < x.length; i++) {
      const l = Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]) || 1;
      for (const v of [-1.5, 0, 1.5]) {
        for (const b of at(x[i] - ((z[i] - z[i - 1]) / l) * v, z[i] + ((x[i] - x[i - 1]) / l) * v)) {
          const land = Array.from({ length: b.rings[0].length / 2 }, (_, k) => terrain.at(b.rings[0][k * 2], b.rings[0][k * 2 + 1])), floor = (Math.min(...land) + Math.max(...land)) / 2;
          if (y[i] < floor - 2) continue; // in a tunnel
          over++;
          if (floor + b.h > y[i] - 0.5 && floor + b.min < y[i] + 4) bad.add(`${b.h} m at ${b.cx.toFixed(0)}, ${b.cz.toFixed(0)}, the rails run ${(y[i] - floor).toFixed(1)} m high`);
        }
      }
    }
  }
  assert.ok(over > 100, 'they do run over some');
  assert.deepEqual([...bad], []);
});

test('the far towers are the towers of the map', () => {
  const rows = (list) => Array.from({ length: list.length / 8 }, (_, i) => list.slice(i * 8, i * 8 + 8)), far = rows(JSON.parse(gunzipSync(read('skyline.bin')))), here = new Map();
  for (const row of rows(skylineOf(tall))) here.set(`${row[0]} ${row[1]}`, [...(here.get(`${row[0]} ${row[1]}`) ?? []), row]);
  // The map files round to 10 cm before they are looked at here, so a number can be one more or one less.
  const same = ([, , w, d, , h, min, kind], [, , wide, deep, , high, low, sort]) => Math.abs((w * d) / (wide * deep) - 1) < 0.05 && Math.abs(h - high) < 2 && Math.abs(min - low) < 2 && kind === sort;
  const missing = far.filter((row) => ![-1, 0, 1].some((i) => [-1, 0, 1].some((j) => here.get(`${row[0] + i} ${row[1] + j}`)?.some((q) => same(row, q)))));
  assert.ok(far.length > 5500 && Math.abs(far.length - tall.filter((b) => b.area >= 60).length) < 5, `${far.length} far towers`);
  assert.ok(missing.length < 20, `${missing.length} far towers that the map does not have, as ${missing.slice(0, 3).join(' | ')}`);
});

test('houses that touch each other are equally high', () => {
  assert.ok(count.pairs > 300000 && count.same / count.pairs > 0.99, `${count.same} of ${count.pairs}`);
});
