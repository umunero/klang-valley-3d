// Jalan Sultan: what its file builds, what shared/stations.js changes in the map and what stands in the street belong together. The numbers were measured in photos, see
// docs/places/jalansultan.md.

import assert from 'node:assert/strict';
import test from 'node:test';
import { flicker } from '../scripts/stations/faces.js';
import { ZEBRA } from '../shared/kinds.js';
import { SITES } from '../shared/stations.js';
import jalansultan from '../src/stations/jalansultan.js';
import pasarseni from '../src/stations/pasarseni.js';
import panggong from '../src/stations/panggong.js';
import { BACK, FRONTS, place } from '../src/stations/jalansultan/plan.js';
import { ALONG, BOLLARDS, BOXES, CORNER, CORNER_EDGE, EDGE, KERBS, LAMPS, LIGHTS, LINE, PAIR, PAIR_EDGE, ROW_EDGE, SETTS } from '../src/stations/jalansultan/street.js';
import { EAST, POSTS, ROOF, ROW, SQUARE } from '../src/stations/jalansultan/walkway.js';
import { buildRoads } from '../src/world/roads.js';
import { against, before, beside, bodies, build, covered, cutBoards, faces, holes, land, lineOf, over, painted, road, stands, terrain, tile } from './shapes.js';
import { above } from './streets.js';

const site = SITES.find((s) => s.id === 'jalansultan'), row = (front, from, to, step, out) => Array.from({ length: Math.floor((to - from) / step + 1.001) }, (_, i) => before(front, from + i * step, out));
// Places every half metre along a line.
const along = (line) => line.slice(1).flatMap(([bx, bz], i) => { const [ax, az] = line[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5); return Array.from({ length: n + 1 }, (_, k) => [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]); });

test('the bodies of the houses stand back as far as their fronts say', () => {
  for (const [n, want] of [[1, BACK.corner], [2, BACK.pair], [3, BACK.pair], [8, BACK.row]]) {
    for (const [i, end] of FRONTS[n].entries()) {
      const long = n === 8 && i ? 6.2 : 0.55; // house 8 is longer than on the map
      const [, to] = site.corners.find(([from]) => Math.hypot(from[0] - end[0], from[1] - end[1]) < long) ?? [];
      assert.ok(to, `house ${n}: the corner ${end} is not in SITES`);
      const place = against(FRONTS[n], ...to), own = against(FRONTS[n], ...end).along;
      assert.ok(Math.abs(place.back - want) < 0.05, `house ${n}: ${place.back.toFixed(2)} m back, not ${want}`);
      // The sides of the first two houses stand back as well.
      assert.ok(Math.abs(place.along - own) < (i ? 0.35 : { 1: 1.6, 2: 1.1 }[n] ?? 0.35), `house ${n}: ${(place.along - own).toFixed(2)} along`);
      if (n === 8 && i) assert.ok(place.along < own - 0.1, 'the body of house 8 comes through its end wall');
    }
  }
});

// The pavements: their line, from where to where along it, and how far out they go.
const PAVEMENTS = [
  ['house 1', FRONTS[1], 1, 23, EDGE], ['house 2 to the fence', PAIR, 1, ALONG.pair[1] - 1, PAIR_EDGE], ['the gap to the gate', FRONTS[8], ALONG.row[0] + 1, ALONG.row[1], ROW_EDGE],
  ['the corner of Jalan Panggong', CORNER, 0, 36, CORNER_EDGE], ['the square', SQUARE, 1, 17, () => 0],
  ['the square at Jalan Panggong', [before(SQUARE, ...EAST[1]), before(SQUARE, ...EAST[2])], 0, 9, () => 0],
];

test('the pavements end at the kerb, 0.33 m from the road', () => {
  for (const [name, front, from, to, edge] of PAVEMENTS) for (let x = from; x <= to; x += 1) {
    const gap = road(...before(front, x, edge(x)));
    assert.ok(gap > 0.23 && gap < 0.4, `${name}, ${x.toFixed(0)} m along: the pavement ends ${gap.toFixed(2)} m from the road`);
  }
  for (const ring of site.floors) for (const [x, z] of ring) assert.ok(road(x, z) > -0.6, `the floor at ${x}, ${z}: ${road(x, z).toFixed(2)}`);
});

test('no bare ground shows between the pavements and the road', () => {
  for (const plain of [false, true]) {
    const city = above([buildRoads(tile, terrain, 2, null, plain).mesh, tile.ox, tile.oz]), ours = faces(jalansultan, plain).filter((t) => t.n[1] > 0.95);
    for (const [name, front, from, to, edge] of PAVEMENTS) for (let x = from; x <= to; x += 0.5) for (const out of [0.03, 0.12, 0.21]) {
      const [px, pz] = before(front, x, edge(x) + out), [u, v] = [px - jalansultan.x, pz - jalansultan.z], high = (t) => (t.far - t.n[0] * u - t.n[2] * v) / t.n[1] - land(px, pz);
      assert.ok(city(px, pz).length || ours.some((t) => over(t, u, v) && high(t) < 0.3), `${name}, ${x.toFixed(1)} m along, ${out} m past the pavement${plain ? ' on weak devices' : ''}`);
    }
  }
});

test('crossings of stone, painted kerbs and yellow paint lie where the road is', () => {
  for (const [from, to] of SETTS) {
    for (const end of [from, to]) assert.ok(Math.abs(road(...end)) < 0.12, `the stones end ${road(...end).toFixed(2)} m from the edge of the road at ${end}`);
    const middle = [0, 1].map((k) => (from[k] + to[k]) / 2), way = tile.roads.find((e) => e.flags & ZEBRA && !e.lift && beside(lineOf(e), ...middle) < 0.4);
    assert.ok(way && road(...middle) < -3, `no crossing of the map leads over the stones at ${middle}`);
    // The stripes of the city are hidden below the stones.
    assert.ok(way.width < 5, `${way.width}`);
  }
  // The blocks are painted on the kerb stones, whose edge is that of the road.
  for (const [x, z] of KERBS.flatMap(along)) assert.ok(Math.abs(road(x, z)) < 0.1, `the painted kerb at ${x.toFixed(1)}, ${z.toFixed(1)}: ${road(x, z).toFixed(2)} m from the road`);
  for (const [x, z] of along(LINE)) assert.ok(road(x, z) > -0.45 && road(x, z) < -0.15, `the yellow line at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  for (const [x, z] of BOXES.flat()) assert.ok(road(x, z) < -0.2, `the yellow box at ${x}, ${z}: ${road(x, z).toFixed(2)}`);
});

test('the lamps that the photos do not show are gone, and the light at night falls where ours stand', () => {
  const lamps = () => { const { lamps: l } = buildRoads(tile, terrain, 2, null); return Array.from({ length: l.length / 4 }, (_, i) => [l[i * 4] + tile.ox, l[i * 4 + 2] + tile.oz]); }, { unlit } = tile;
  const near = (list, [x, z, r]) => list.filter(([a, c]) => Math.hypot(a - x, c - z) < r).length, now = lamps();
  for (const ring of site.unlit) assert.equal(near(now, ring), 0, `a lamp still stands at ${ring}`);
  tile.unlit = undefined;
  const all = lamps();
  tile.unlit = unlit;
  for (const ring of site.unlit) assert.equal(near(all, ring), 1, `the map has no lamp at ${ring}`);
  assert.equal(all.length - now.length, SITES.flatMap((s) => s.unlit ?? []).filter((ring) => near(all, ring)).length); // all streets of this tile together
  const ours = LAMPS.map(([front, x, z]) => place(front, x, z));
  assert.equal(site.lit.length, ours.length);
  for (const [i, [x, z]] of ours.entries()) assert.ok(Math.hypot(site.lit[i][0] - x, site.lit[i][1] - z) < 0.12, `lamp ${i} stands at ${x.toFixed(1)}, ${z.toFixed(1)}, its light falls at ${site.lit[i]}`);
});

test('nothing on the pavements stands on the road, and between the posts there is room for a person', () => {
  const posts = [...BOLLARDS, ...LAMPS.map(([front, x, z]) => place(front, x, z)), ...LIGHTS.map(([x, z]) => [x, z])];
  for (const [i, [x, z]] of posts.entries()) {
    assert.ok(road(x, z) > 0.3, `the post at ${x.toFixed(1)}, ${z.toFixed(1)} stands ${road(x, z).toFixed(2)} m from the road`);
    for (const [a, c] of posts.slice(i + 1)) assert.ok(Math.hypot(a - x, c - z) > 0.85, `the posts at ${x.toFixed(1)}, ${z.toFixed(1)} and ${a.toFixed(1)}, ${c.toFixed(1)} are ${Math.hypot(a - x, c - z).toFixed(2)} m apart`);
  }
});

// What stands in the way: the walls of the street, of the station and of Jalan Panggong, as [x0, z0, x1, z1], where they are higher than a step and begin below the head.
const walls = [jalansultan, pasarseni, panggong].flatMap((file) => ['far', 'near'].flatMap((make) => {
  const found = [], wall = (x0, z0, x1, z1, lo, hi) => { const low = land((x0 + x1) / 2, (z0 + z1) / 2); if (lo < low + 1.7 && hi > low + 0.35) found.push([x0, z0, x1, z1]); };
  build(file, make, false, { wall, signs: { add() {} } });
  return found;
}));

test('one walks from the MRT station to the gate of Petaling Street without going around anything', () => {
  // Out of Entrance A, below the roof, over the stones, along the pavement, over the next crossing and through the gate. The other way: along the houses from Jalan Tun H.S. Lee on.
  const ways = {
    'station to gate': [[-1633.4, 1701.6], [-1619, 1703.6], [-1606.6, 1705], [-1603.5, 1704.3], [-1586, 1704.6]],
    'along the houses': [before(FRONTS[1], 2.6, 2.15), before(FRONTS[1], 8, 2.1), before(FRONTS[1], 11, 0.9), before(FRONTS[1], 23, 0.9), [-1637, 1685], [-1612, 1688.2], [-1597, 1690.2], [-1586.5, 1692.2], [-1579.5, 1693.4], [-1567, 1694.4], [-1531, 1697], [-1526, 1697.5], [-1526.6, 1690]],
  };
  for (const [name, line] of Object.entries(ways)) for (const [x, z] of along(line)) {
    const [least, wall] = walls.reduce((best, w) => { const d = beside([[w[0], w[1]], [w[2], w[3]]], x, z); return d < best[0] ? [d, w] : best; }, [Infinity]);
    assert.ok(least > 0.36, `${name}: at ${x.toFixed(1)}, ${z.toFixed(1)} a wall is ${least.toFixed(2)} m away: ${wall?.map((v) => v.toFixed(1))}`);
  }
});

test('the posts of the covered walkway stand beside the ways of the map', () => {
  for (const x of POSTS) {
    const post = before(SQUARE, x, ROW);
    for (const e of tile.roads) if (!e.lift) assert.ok(beside(lineOf(e), ...post) > e.width / 2 - 0.35 || beside(lineOf(e), ...post) > 1, `the post at ${post.map((v) => v.toFixed(1))} stands on a way`);
  }
  // Under its roof one stands dry from the stair to the crossing.
  assert.ok(ROOF[0] < 2 && EAST[0][0] - ROOF[1] < 2.6);
});

test('whoever walks in the street stands on its ground, not in it', () => {
  const solids = stands(jalansultan, [
    ...row(FRONTS[1], 2, 22, 4, 1.5), ...row(FRONTS[1], 3, 21, 6, -1.2), ...row(PAIR, 2, 50, 4, 2.2), ...row(FRONTS[8], -11, 36, 4, 1.3), ...row(SQUARE, 1, 17, 4, 2), ...row(SQUARE, 3, 15, 4, 4.6), ...row(SQUARE, 1, 17, 4, 9), before(SQUARE, 19, 4),
    ...row(CORNER, 1, 36, 5, 0.6), ...row(CORNER, 1, 36, 5, 2.2),
  ]);
  assert.equal(solids.kerb(-1600, 1696, land(-1600, 1696)), 0, 'not on the road');
});

test('no two surfaces lie in one place, or they flicker when somebody walks past', () => {
  for (const plain of [false, true]) {
    const all = faces(jalansultan, plain);
    assert.ok(all.length > 5000);
    assert.deepEqual(flicker(all, false, 0.002).map(({ what, size, at }) => `${what}, ${size.toFixed(2)} m² at ${(at[0] + jalansultan.x).toFixed(1)}, ${at[1].toFixed(1)}, ${(at[2] + jalansultan.z).toFixed(1)}`), []);
  }
});

test('nothing cuts through a sign', () => {
  const { found, boards } = cutBoards(jalansultan);
  assert.ok(boards > 100);
  found.delete('mural at -1596, 1685'); // it stands in an arch, its upper corners lie in the wall
  assert.deepEqual([...found], []);
});

test('no window and no board lies behind the wall that it belongs to', () => {
  const { all: city } = bodies(jalansultan, site);
  for (const plain of [false, true]) {
    const { found, seen } = painted(jalansultan, { city, plain });
    assert.ok(seen > 150);
    assert.deepEqual(found, []);
  }
});

test('nobody looks into a wall through its back, and no wall of the city comes through one of the street', () => {
  // From the pavements, the walkway of house 1, the road, the covered walkway of the station and the way into Petaling Street.
  const eyes = [
    ...row(FRONTS[1], 1, 23, 3.6, 1.6), ...row(FRONTS[1], 2, 22, 5, -1.2), ...row(FRONTS[1], 0, 24, 5, 9), ...row(PAIR, 1, 50, 3.5, 1.6), ...row(PAIR, 2, 50, 6, 8), ...row(FRONTS[8], -11, 37, 3.2, 1.3), ...row(FRONTS[8], -8, 37, 5, 8),
    ...row(SQUARE, 2, 16, 4.6, 4), [-1673, 1675], [-1674.5, 1669], [-1639.5, 1681], [-1639, 1672], [-1527, 1699], [-1526, 1692], [-1527, 1686], [-1522, 1701], [-1514, 1700],
  ];
  const { all: city, houses } = bodies(jalansultan, site);
  assert.equal(houses, site.tall.length);
  for (const plain of [false, true]) {
    assert.deepEqual(holes(jalansultan, { city, fronts: FRONTS, eyes, plain }), []);
    assert.deepEqual(covered(jalansultan, { city, eyes, plain }), []);
  }
});
