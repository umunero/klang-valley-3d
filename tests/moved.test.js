// What a site of mend() in shared/stations.js can say about roads for cars, columns of tracks and corners of houses: a road is
// one-way, a point of it is somewhere else, a column or a corner moves or goes. And the real case: Jalan Sultan Ismail under the
// monorail at Bukit Bintang. Run: node --test tests/moved.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { TILE } from '../shared/geo.js';
import { BRIDGE, LINK, ONEWAY, ROAD } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { stationLayout, toWorld } from '../shared/station.js';
import { SITES, mend, siteOf } from '../shared/stations.js';
import { Network } from '../src/transit/network.js';
import { columnSpots } from '../src/world/roads.js';
import { decode } from '../src/world/tile.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const packs = new Set(JSON.parse(data('ground.json')).files);
const packed = [[-1, 1], [0, 1]].map(([x, z]) => [zlib.gunzipSync(takeTile(data(`t/${fileOf(x, z, packs)}.bin`), x, z)), x, z]);

// decode() mends with SITES. Emptied, so that the tiles are as the map has them, also when the list below is in SITES.
SITES.splice(0);

// The two tiles at Bukit Bintang, west and east of x = 0, unpacked anew each time: mend() changes them.
const load = () => packed.map(([bytes, x, z]) => decode(JSON.parse(bytes), x, z));
const put = (tiles, site) => tiles.forEach((tile) => mend(tile, [site]));
const mended = (site) => {
  const tiles = load();
  put(tiles, site);
  return tiles;
};

const round = (v) => Math.round(v * 10) / 10;
const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.12;
// The points of a road and the columns of a tile, in the world.
const points = ({ ox, oz }, { pts, n }) => Array.from({ length: n }, (_, i) => [round(ox + pts[i * 2]), round(oz + pts[i * 2 + 1])]);
const columns = ({ ox, oz, columns: c }) => Array.from({ length: c.length / 6 }, (_, i) => {
  const [x, z, h, angle, width, legs] = c.slice(i * 6, i * 6 + 6);
  return { at: [round(ox + x / 10), round(oz + z / 10)], h, angle, width, legs: legs / 10 };
});
// All roads for cars, each with its tile.
const cars = (tiles) => tiles.flatMap((t) => t.roads.filter((e) => e.cls <= ROAD.service).map((e) => ({ t, e })));
// Those with a point at a place.
const through = (tiles, place) => cars(tiles).filter(({ t, e }) => points(t, e).some((p) => near(p, place)));

// The one road for cars that has these two points, one after the other.
function piece(tiles, [p, q]) {
  const found = cars(tiles).filter(({ t, e }) => points(t, e).some((a, i, all) => i + 1 < all.length && near(a, p) && near(all[i + 1], q)));
  assert.equal(found.length, 1, `a road from ${p} to ${q}`);
  return found[0];
}

// A road made up for a test.
const made = ({ ox, oz }, cls, places, more) => ({ cls, flags: 0, n: places.length, pts: Float32Array.from(places.flatMap(([x, z]) => [x - ox, z - oz])), lift: null, ...more });

test('a point of a road moves in both tiles, with every road for cars there; footpaths and flyovers stay', () => {
  const tiles = load(), [west] = tiles;
  // Where the two tiles meet, where a slip road leaves, and where a service road does.
  const moves = [[[0, 1348.9], [0, 1329]], [[-34.5, 1266.4], [-32.5, 1266.4]], [[-11.2, 1347.4], [-7.4, 1347.4]]];
  const there = moves.map(([from]) => through(tiles, from));
  assert.deepEqual(there.map((roads) => roads.length), [2, 3, 3]);
  assert.notEqual(there[0][0].t, there[0][1].t);
  assert.ok(there[2].some(({ e }) => e.cls === ROAD.service));
  const way = [moves[1][0], [-30, 1270]];
  const path = made(west, ROAD.path, way), bridge = made(west, ROAD.primary, way, { lift: Float32Array.of(5, 5) });
  const stay = [path.pts.slice(), bridge.pts.slice()];
  west.roads.push(path, bridge);
  put(tiles, { roads: moves });
  moves.forEach(([, to], i) => assert.deepEqual(through(tiles, to).map((r) => r.e), there[i].map((r) => r.e)));
  assert.deepEqual([path.pts, bridge.pts], stay);
});

test('a place counts up to 0.12 m beside it, not farther', () => {
  const by = ([dx, dz]) => mended({
    oneway: [[-36 + dx, 1236.8 + dz, -32.6 + dx, 1245.8 + dz]],
    roads: [[[-34.5 + dx, 1266.4 + dz], [-32.5, 1266.4]]],
    columns: [[[5.3 + dx, 1360.6 + dz]]],
  });
  for (const miss of [[0.13, 0], [0, -0.13], [0.09, 0.09]]) assert.deepEqual(by(miss), load(), `${miss} m off`);
  for (const hit of [[0.11, 0], [0, -0.11], [0.08, 0.08]]) {
    const [west, east] = by(hit);
    assert.equal(through([west], [-32.5, 1266.4]).length, 3, `${hit} m off`);
    assert.ok(piece([west], [[-36, 1236.8], [-32.6, 1245.8]]).e.flags & ONEWAY, `${hit} m off`);
    assert.equal(columns(east).length, columns(load()[1]).length - 1, `${hit} m off`);
  }
});

test('each point moves once, from where the map has it', () => {
  const tiles = load(), way = [[-36, 1236.8], [-32.6, 1245.8]], { t, e } = piece(tiles, way);
  // The first point goes where the other one moves away from.
  put(tiles, { roads: [[way[1], way[0]], [way[0], [-30, 1232]]] });
  assert.deepEqual(points(t, e), [[-30, 1232], [-36, 1236.8]]);
});

test('oneway sets the flag on a road for cars, and changes nothing else', () => {
  const tiles = load(), way = [[15.7, 1398.6], [21.4, 1417.6]], { t, e } = piece(tiles, way), was = structuredClone(e);
  // A footpath over the same two points, a road that shares only the first one, and a service road of its own.
  const path = made(t, ROAD.path, way), other = made(t, ROAD.primary, [way[0], [100, 1400]]);
  const lane = made(t, ROAD.service, [[100, 1400], [100, 1420]]);
  t.roads.push(path, other, lane);
  put(tiles, { oneway: [way.flat(), [100, 1400, 100, 1420]] });
  assert.deepEqual(e, { ...was, flags: was.flags | ONEWAY });
  assert.deepEqual([path.flags, other.flags, lane.flags], [0, 0, ONEWAY]);
});

test('oneway turns a road round that the map has the other way', () => {
  const tiles = load(), [west] = tiles, { t, e } = piece(tiles, [[15.7, 1398.6], [21.4, 1417.6]]);
  const was = { ...e }, places = points(t, e), last = places.at(-1);
  const bridge = made(west, ROAD.primary, [[-500, 1500], [-500, 1510], [-500, 1530]], { flags: BRIDGE, lift: Float32Array.of(1, 2, 3), a: 1, b: 2, ta: 3, tb: 4 });
  west.roads.push(bridge);
  put(tiles, {
    oneway: [[...last, ...places.at(-2)], [-500, 1530, -500, 1510]],
    roads: [[last, [38.5, 1461.5]]], // the direction comes first, so the places of the map still hold
  });
  assert.deepEqual(points(t, e), [[38.5, 1461.5], ...places.slice(0, -1).reverse()]);
  assert.deepEqual([e.a, e.b, e.ta, e.tb, e.flags], [was.b, was.a, was.tb, was.ta, was.flags | ONEWAY]);
  assert.deepEqual(points(west, bridge), [[-500, 1530], [-500, 1510], [-500, 1500]]);
  assert.deepEqual([...bridge.lift], [3, 2, 1]);
  assert.deepEqual([bridge.a, bridge.b, bridge.ta, bridge.tb, bridge.flags], [2, 1, 4, 3, BRIDGE | ONEWAY]);
});

test('a column moves, changes its legs or goes away, and the others stay', () => {
  const tiles = load(), [west, east] = tiles, handed = east.columns, list = [...handed], before = columns(east), other = columns(west);
  put(tiles, { columns: [[[5.3, 1360.6], [3.9, 1359.6, 0]], [[14, 1389.4], [12, 1386]], [[25.6, 1427.7]]] });
  const want = before.flatMap((c) => {
    if (near(c.at, [5.3, 1360.6])) return [{ ...c, at: [3.9, 1359.6], legs: 0 }];
    if (near(c.at, [14, 1389.4])) return [{ ...c, at: [12, 1386] }];
    return near(c.at, [25.6, 1427.7]) ? [] : [c];
  });
  assert.equal(want.length, before.length - 1);
  assert.deepEqual(columns(east), want);
  assert.deepEqual(columns(west), other);
  assert.deepEqual(handed, list); // the list of the map is not changed
});

test('a column that goes over the border stays in the list of its own tile', () => {
  const [west, east] = mended({ columns: [[[5.3, 1360.6], [-2, 1360]]] }), [w, e] = load();
  assert.deepEqual(columns(west), columns(w));
  assert.equal(columns(east).length, columns(e).length);
  assert.ok(columns(east).some((c) => near(c.at, [-2, 1360])));
});

// The corners of all houses of a tile, in the world.
const corners = ({ ox, oz, buildings }) => buildings.map((b) => b.rings.map((r) => Array.from({ length: r.length / 2 }, (_, i) => [round(ox + r[i * 2]), round(oz + r[i * 2 + 1])])));

test('a corner of a house moves or goes away, and all others stay', () => {
  const [from, to, gone] = [[11.7, 1221], [13.8, 1223.8], [7.1, 1225]], [west, east] = load().map(corners);
  assert.equal(east.flat(2).filter((p) => near(p, from) || near(p, gone)).length, 2, 'the map has both');
  const want = east.map((rings) => rings.map((r) => r.flatMap((p) => (near(p, from) ? [to] : near(p, gone) ? [] : [p]))));
  const tiles = mended({ corners: [[from, to], [gone]] });
  assert.deepEqual(tiles.map(corners), [west, want]);
  // The house with the moved corner remembers the outline of the map: its height and its colours come from there.
  const known = tiles.flatMap((t) => t.buildings.filter((b) => b.whole).map((b) => corners({ ...t, buildings: [{ rings: [b.whole] }] })[0][0]));
  assert.deepEqual(known, [east.flat().find((r) => r.some((p) => near(p, from)))]);
  // Less than three corners are no house: such a one stays as it is.
  const small = east.flat().find((r) => r.length === 4);
  assert.deepEqual(mended({ corners: small.slice(0, 2).map((p) => [p]) }).map(corners)[1].flat().find((r) => near(r[0], small[0])), small);
});

test('floors go to the tiles that they touch, in metres of the tile', () => {
  const [west, east] = mended({ floors: [[[-4, 1200], [6, 1200], [6, 1210]], [[20, 1200], [30, 1200], [30, 1210]]] });
  assert.deepEqual(west.floors.map((r) => [...r]), [[996, 200, 1006, 200, 1006, 210]]);
  assert.deepEqual(east.floors.map((r) => [...r]), [[-4, 200, 6, 200, 6, 210], [20, 200, 30, 200, 30, 210]]);
});

test('a site without these fields leaves the tiles as they were', () => {
  assert.deepEqual(mended({ id: 'bare', codes: [] }), load());
});

// Ready to be copied into SITES for Bukit Bintang. Under the monorail, Jalan Sultan Ismail is two one-way roads with a
// planted strip between them, and the columns stand in the strip (Street View, ± 0.5 m).
// Not in here: the monorail station draws five columns of its own (transit.bin, 7 m east of the track), and they would
// then stand on the Lot 10 road.
const BUKITBINTANG = {
  // The road on the Lot 10 side runs south. The one on the Sungei Wang side is one-way in the map already.
  oneway: [[-36, 1236.8, -32.6, 1245.8], [-32.6, 1245.8, 0, 1348.9], [0, 1348.9, 15.7, 1398.6], [15.7, 1398.6, 21.4, 1417.6]],
  roads: [
    // Lot 10 side, from the crossing southwards. Behind the last column it runs into the map again.
    [[-36, 1236.8], [-29.7, 1232]], [[-32.6, 1245.8], [-25.3, 1246]], [[0, 1348.9], [0, 1329]], [[15.7, 1398.6], [21.6, 1398.6]],
    [[21.4, 1417.6], [27, 1417.6]], [[27.6, 1437.1], [33.5, 1437.1]], [[35.3, 1461.5], [38.5, 1461.5]],
    // Sungei Wang side.
    [[6.4, 1403.2], [10, 1403.2]], [[0, 1382.9], [0, 1371]], [[-10.6, 1349.3], [-6.8, 1349.3]], [[-11.2, 1347.4], [-7.4, 1347.4]],
    [[-19.1, 1322.3], [-15.2, 1322.3]], [[-34.5, 1266.4], [-32.5, 1266.4]], [[-37.4, 1258.1], [-35, 1258.1]], [[-39.9, 1250.2], [-38, 1250.2]],
    // The first place above, the corner of the crossing, slides along Jalan Bukit Bintang. These two points of that
    // street make room, so that it stays straight.
    [[-28.3, 1230.9], [-26, 1229.1]], [[-33, 1234.7], [-28, 1230.7]],
    // The lanes that leave this corner northwards go east with it, and so miss the column there.
    [[-36.5, 1234.7], [-30.2, 1229.9]], [[-37.6, 1230.4], [-31.3, 1225.6]], [[-39.4, 1223.2], [-33.1, 1218.4]],
  ],
  columns: [
    [[-41, 1217.5], [-40.8, 1213.8, 0]], [[-31.5, 1245.7], [-27.8, 1253.2, 0]], [[-21.8, 1274.1], [-20.3, 1278.9, 0]],
    [[5.3, 1360.6], [3.9, 1359.6, 0]], [[14, 1389.4], [12, 1386, 0]], [[25.6, 1427.7], [21.4, 1416.1, 0]], [[34.4, 1456.4], [30.5, 1444.8, 0]],
  ],
};

// The middle of each road in the street, x at these z.
const Z = [1264, 1293, 1328, 1362, 1400];
const REAL = { lot10: [-20.1, -11.1, -0.3, 10.3, 22], wang: [-33.2, -24.2, -13.4, -2.8, 9] };
// The pieces of both roads along there, each named by two points of the map in a row.
const ROADS = {
  lot10: [[[-36, 1236.8], [-32.6, 1245.8]], [[-32.6, 1245.8], [0, 1348.9]], [[0, 1348.9], [15.7, 1398.6]], [[15.7, 1398.6], [21.4, 1417.6]]],
  wang: [[[6.4, 1403.2], [0, 1382.9]], [[0, 1382.9], [-10.6, 1349.3]], [[-11.2, 1347.4], [-19.1, 1322.3]], [[-34.5, 1266.4], [-37.4, 1258.1]]],
};

// The tiles with the real places, and the pieces of the two roads in them: found before they move.
function real() {
  const tiles = load(), lot10 = ROADS.lot10.map((way) => piece(tiles, way)), wang = ROADS.wang.map((way) => piece(tiles, way));
  put(tiles, BUKITBINTANG);
  return { tiles, lot10, wang };
}

// Where a road is at z: x and the width there.
function at(road, z) {
  for (const { t, e } of road) {
    const p = points(t, e);
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1], [bx, bz] = p[i];
      if (az !== bz && z >= Math.min(az, bz) && z <= Math.max(az, bz)) return { x: ax + ((bx - ax) * (z - az)) / (bz - az), width: e.width };
    }
  }
  return assert.fail(`no road at z = ${z}`);
}

// From a place to the middle of a line.
function off([x, z], line) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az;
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * k, z - az - dz * k));
  }
  return best;
}

// How far a place is from the edge of the nearest road for cars.
const clear = (tiles, place) => Math.min(...cars(tiles).map(({ t, e }) => off(place, points(t, e)) - e.width / 2));

test('Bukit Bintang: both roads run where they do in the street', () => {
  const { lot10, wang } = real();
  for (const [i, z] of Z.entries()) {
    for (const [side, road] of [['lot10', lot10], ['wang', wang]]) {
      const { x } = at(road, z);
      assert.ok(Math.abs(x - REAL[side][i]) <= 0.5, `${side} at z = ${z}: x = ${x.toFixed(2)}`);
    }
  }
});

test('Bukit Bintang: the Lot 10 road is one-way to the south, the other one to the north', () => {
  const { lot10, wang } = real();
  for (const [road, south] of [[lot10, 1], [wang, -1]]) {
    for (const { t, e } of road) {
      assert.ok(e.flags & ONEWAY, `two-way at ${points(t, e)[0]}`);
      points(t, e).forEach((p, i, all) => assert.ok(!i || (p[1] - all[i - 1][1]) * south > 0, `the wrong way at ${p}`));
    }
  }
});

test('Bukit Bintang: at least 3 m stay free between the two roads', () => {
  const { lot10, wang } = real();
  for (const z of Z) {
    const a = at(lot10, z);
    const free = Math.min(...wang.map(({ t, e }) => off([a.x, z], points(t, e)) - e.width / 2)) - a.width / 2;
    assert.ok(free >= 3, `${free.toFixed(2)} m at z = ${z}`);
  }
});

// The feet of the columns: x, z and how far one reaches to each side.
const feet = (tiles) => tiles.flatMap((t) => {
  const s = columnSpots(t);
  return Array.from({ length: s.length / 3 }, (_, i) => [t.ox + s[i * 3], t.oz + s[i * 3 + 1], s[i * 3 + 2]]);
});

test('Bukit Bintang: the moved columns stand on no road, and no other column gets a road under it', () => {
  const { tiles } = real(), there = tiles.flatMap(columns), old = load(), now = feet(tiles);
  assert.equal(there.length, old.flatMap(columns).length);
  for (const [, [x, z]] of BUKITBINTANG.columns) {
    assert.ok(there.some((c) => near(c.at, [x, z]) && c.legs === 0), `no column at ${x}, ${z}`);
    // Not only its middle is off the road: the whole column is, which is more than 0.4 m.
    const [, , r] = now.find((p) => near(p, [x, z]));
    assert.ok(r > 0.4 && clear(tiles, [x, z]) > r, `the column at ${x}, ${z} stands on a road`);
  }
  // Every foot that was clear of the roads and has not moved is still clear of them.
  for (const p of feet(old)) {
    if (clear(old, p) > p[2] && now.some((q) => near(p, q))) assert.ok(clear(tiles, p) > p[2], `a road under the column at ${p}`);
  }
});

test('Bukit Bintang: the roads still end at the border of their tiles, and meet there', () => {
  const tiles = load(), edge = (v) => Math.abs(v) < 0.05 || Math.abs(v - TILE) < 0.05;
  // Each end of a road for cars on a border of its tile: which point of it, and which of x and z.
  const ends = cars(tiles).flatMap(({ t, e }) => [0, e.n - 1].flatMap((i) => [0, 1].filter((k) => edge(e.pts[i * 2 + k])).map((k) => ({ t, e, i, k }))));
  const place = ({ t, e, i }) => points(t, e)[i];
  const pairs = ends.flatMap((a) => ends.filter((b) => a.t === tiles[0] && b.t === tiles[1] && near(place(a), place(b))).map((b) => [a, b]));
  put(tiles, BUKITBINTANG);
  for (const end of ends) assert.ok(edge(end.e.pts[end.i * 2 + end.k]), `${place(end)} left the border`);
  for (const [a, b] of pairs) assert.ok(near(place(a), place(b)), `${place(a)} and ${place(b)} do not meet`);
  for (const p of [[0, 1329], [0, 1371]]) assert.ok(pairs.some(([a]) => near(place(a), p)), `no road crosses the border at ${p}`);
});

const BEND = 20; // degrees at most, where one straight stretch of a street goes into the next

test('Bukit Bintang: both streets run on into the map without a sharp bend', () => {
  const { tiles } = real(), moved = BUKITBINTANG.roads.map(([, to]) => to);
  const streets = ['Jalan Sultan Ismail', 'Jalan Bukit Bintang']; // the turn from one into the other is not counted
  const stretches = cars(tiles).filter(({ t, e }) => !(e.flags & LINK) && streets.includes(t.names[e.name]))
    .flatMap(({ t, e }) => points(t, e).slice(1).map((b, i) => ({ street: t.names[e.name], a: points(t, e)[i], b })));
  const heading = ({ a, b }) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  let seen = 0;
  for (const s of stretches) {
    for (const next of stretches) {
      if (s.street !== next.street || !near(s.b, next.a) || ![s.a, s.b, next.b].some((p) => moved.some((q) => near(p, q)))) continue;
      const turn = heading(next) - heading(s), bend = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * (180 / Math.PI);
      assert.ok(bend <= BEND, `${bend.toFixed(1)} degrees at ${s.b}`);
      seen++;
    }
  }
  assert.ok(seen >= 20, `only ${seen} bends looked at`);
});

test('columns of a station move and go like those of a track, and its exits know the new ones', () => {
  const raw = JSON.parse(zlib.gunzipSync(data('transit.bin'))), find = (code) => new Network(structuredClone(raw)).stations.find((s) => Object.values(s.codes).includes(code));
  // The site may have a list of its own by now: put it aside.
  const site = siteOf({ codes: { MR: 'MR6' } }), { columns: own } = site, now = find('MR6').columns;
  delete site.columns;
  const before = find('MR6'), other = find('KJ14').columns;
  // As in reality: three under the middle of the station. The map has five beside it, on the road of the other side.
  site.columns = [
    [[2.9, 1328.5], [-3.7, 1332.6]], [[-0.7, 1317], [-8.8, 1315.9]], [[-7.9, 1294.1], [-15, 1295.8]], [[-4.3, 1305.6]], [[-11.5, 1282.7]],
    [[-7.9, 1290], [0, 0]], // there is none
  ];
  try {
    const st = find('MR6'), at = st.columns.map(([u, v]) => toWorld(st, u, v).map(round));
    assert.equal(before.columns.length, 5);
    assert.deepEqual(at, [[-3.7, 1332.6], [-8.8, 1315.9], [-15, 1295.8]]);
    assert.equal(stationLayout(st).columns, st.columns);
    assert.deepEqual(find('KJ14').columns, other);
    assert.deepEqual(raw.stations.find((s) => s.codes.MR === 'MR6').columns, before.columns, 'the data of the map stay as they are');
  } finally {
    delete site.columns;
    if (own) site.columns = own;
  }
  assert.deepEqual(find('MR6').columns, now);
});
