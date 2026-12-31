// Jalan Hang Lekir: what its file builds, what shared/stations.js changes in the map and what stands in the street belong together. The numbers were measured in photos, see
// docs/places/jalanhanglekir.md.

import assert from 'node:assert/strict';
import test from 'node:test';
import { flicker } from '../scripts/stations/faces.js';
import { ZEBRA } from '../shared/kinds.js';
import { SITES } from '../shared/stations.js';
import jalanhanglekir from '../src/stations/jalanhanglekir.js';
import { BACK, BEND, EAST, FRONTS, OVER, WEST, level } from '../src/stations/jalanhanglekir/plan.js';
import { ALONG, BOLLARDS, CROSSING, DASHES, EAST_EDGE, EDGE, GREY, HALF, LAMPS, LINE, SIDE_EDGE, SIGNAL, SQUARE, TOWER_EDGE, YELLOWS } from '../src/stations/jalanhanglekir/street.js';
import { place } from '../src/stations/kit/shapes.js';
import { SURFACE, buildRoads } from '../src/world/roads.js';
import { against, before, beside, bodies, build, covered, cutBoards, faces, holes, land, lineOf, over, painted, road, stands, terrain, tile } from './shapes.js';
import { above } from './streets.js';

const site = SITES.find((s) => s.id === 'jalanhanglekir'), [TOWER, SIDE] = [FRONTS[8], FRONTS[9]], tower = [-1742.3, 1508.6, 2];
// The houses behind and beside those of the street, which close the view as well.
const behind = [[-1682, 1459.9, 1], [-1679.3, 1466.3, 1], [-1679.3, 1471.2, 1], [-1687.2, 1475.8, 1], [-1687.2, 1480.2, 1], [-1695.7, 1471.1, 1], [-1695.7, 1466.3, 1], [-1698.4, 1459.8, 1], [-1740.5, 1524.8, 1]];
const long = ([[ax, az], [bx, bz]]) => Math.hypot(bx - ax, bz - az), row = (front, from, to, step, out) => Array.from({ length: Math.floor((to - from) / step + 1.001) }, (_, i) => before(front, from + i * step, out));
// Places every half metre along a line.
const along = (line) => line.slice(1).flatMap(([bx, bz], i) => { const [ax, az] = line[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5); return Array.from({ length: n + 1 }, (_, k) => [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]); });

test('the ground is flat, as in the street', () => {
  const at = [...row(WEST, 0, 36, 6, 1), ...row(EAST, 0, 36, 6, 1), ...row(TOWER, 0, 31, 6, 5)].map(([x, z]) => land(x, z));
  assert.ok(Math.max(...at) - Math.min(...at) < 0.6, `from ${Math.min(...at).toFixed(2)} to ${Math.max(...at).toFixed(2)} m`);
});

test('the bodies of the houses stand back behind the open shops', () => {
  for (let n = 1; n <= 7; n++) {
    const own = site.corners.map(([, to]) => against(FRONTS[n], ...to)).filter((p) => p.along > -0.6 && p.along < long(FRONTS[n]) + 0.6 && p.back > 0 && p.back < 4.5);
    assert.ok(own.length >= 2, `house ${n}: ${own.length} of its corners are in SITES`);
    for (const { back, along: at } of own) assert.ok(Math.abs(back - BACK) < 0.12, `house ${n}, ${at.toFixed(1)} m along: ${back.toFixed(2)} m back, not ${BACK}`);
  }
});

test('the upper floors of the tower begin where the slanting edge of the file ends', () => {
  const own = site.corners.map(([, to]) => to), gap = (p) => Math.min(...own.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])));
  for (const p of [...OVER.north, OVER.west[1]]) assert.ok(gap(p) < 0.02, `the corner ${p} is ${gap(p).toFixed(2)} m from the one in SITES`);
  for (const [, , , , , , roof] of site.through.slice(0, 2)) assert.ok(Math.abs(level(land) + BEND - roof) < 0.03, `the file ends at ${(level(land) + BEND).toFixed(2)} m, the city begins at ${roof} m`);
  // Nothing of the city hangs in the open space below, nor stands there.
  const { all } = bodies(jalanhanglekir, { tall: [] }, [tower]), low = all.filter((t) => t.low[1] < 47.3);
  assert.ok(all.length > low.length && low.length > 4);
  for (const t of low) for (const [x, , z] of t.pts) for (const front of [TOWER, SIDE]) { const p = against(front, x + jalanhanglekir.x, z + jalanhanglekir.z); assert.ok(p.back > 0.2 || p.along < 0.05 || p.along > long(front) - 0.05, `a wall at ${(x + jalanhanglekir.x).toFixed(1)}, ${(z + jalanhanglekir.z).toFixed(1)}`); }
});

test('the tower looks like concrete with bands of windows, and nowhere the city makes up shops across the street', () => {
  const at = ([x, z]) => tile.buildings.filter((b) => { const ring = b.whole ?? b.rings[0], n = ring.length / 2; return Math.hypot(ring.reduce((v, p, i) => v + (i % 2 ? 0 : p), 0) / n + tile.ox - x, ring.reduce((v, p, i) => v + (i % 2 ? p : 0), 0) / n + tile.oz - z) < 2; });
  for (const [x, z, , style, seed] of site.style) { const found = at([x, z]); assert.ok(found.length); for (const b of found) assert.deepEqual([b.style, b.seed], [style, seed]); }
  assert.equal(site.style.find(([x, z]) => Math.hypot(x - tower[0], z - tower[1]) < 1)[4], 0.69);
  for (const [x, z] of site.hide) assert.equal(at([x, z]).length, 0);
});

// The pavements: their line, from where to where along it, and how far out they go.
const PAVEMENTS = [
  ['houses 1 to 5', WEST, 0, 41, EDGE], ['houses 6 and 7', EAST, 0, 40, EAST_EDGE], ['the tower', TOWER, 0.5, 31, TOWER_EDGE], ['the side of the tower', SIDE, 0, 17, SIDE_EDGE],
];

test('the pavements end at the kerb, 0.33 m from the road', () => {
  // Jalan Hang Kasturi bends 9.7 m along the tower. From there on it is drawn up to 0.6 m wider than its line says: the next test looks at what is drawn.
  for (const [name, front, from, to, edge] of PAVEMENTS) for (let x = from; x <= (front === SIDE ? 9 : to); x += 1) {
    const gap = road(...before(front, x, edge(x)));
    assert.ok(gap > 0.2 && gap < 0.42, `${name}, ${x.toFixed(0)} m along: the pavement ends ${gap.toFixed(2)} m from the road`);
  }
  for (const ring of site.floors) for (const [x, z] of ring) assert.ok(road(x, z) > -0.3, `the floor at ${x}, ${z}: ${road(x, z).toFixed(2)}`);
  for (const { 0: name, 2: from, 3: to } of PAVEMENTS) { const end = { 'houses 1 to 5': ALONG.west, 'houses 6 and 7': ALONG.east, 'the tower': ALONG.tower, 'the side of the tower': ALONG.side }[name]; assert.ok(end[0] <= from && end[1] >= to, name); }
});

test('no bare ground shows between the pavements and the road', () => {
  for (const plain of [false, true]) {
    const city = above([buildRoads(tile, terrain, 2, null, plain).mesh, tile.ox, tile.oz]), ours = faces(jalanhanglekir, plain).filter((t) => t.n[1] > 0.95);
    for (const [name, front, from, to, edge] of PAVEMENTS) for (let x = from; x <= to; x += 0.5) for (const out of [0.03, 0.12, 0.21]) {
      const [px, pz] = before(front, x, edge(x) + out), [u, v] = [px - jalanhanglekir.x, pz - jalanhanglekir.z], high = (t) => (t.far - t.n[0] * u - t.n[2] * v) / t.n[1] - land(px, pz);
      assert.ok(city(px, pz).length || ours.some((t) => over(t, u, v) && high(t) < 0.4), `${name}, ${x.toFixed(1)} m along, ${out} m past the pavement${plain ? ' on weak devices' : ''}`);
    }
  }
});

test('the pale crossing and the paint lie where the road is', () => {
  for (const end of CROSSING) assert.ok(Math.abs(road(...end)) < 0.12, `the slab ends ${road(...end).toFixed(2)} m from the edge of the road at ${end}`);
  const middle = [0, 1].map((k) => (CROSSING[0][k] + CROSSING[1][k]) / 2), way = tile.roads.find((e) => e.flags & ZEBRA && !e.lift && beside(lineOf(e), ...middle) < 0.4);
  assert.ok(way && road(...middle) < -2.5, `no crossing of the map leads over the slab at ${middle}`);
  assert.ok(way.width <= HALF * 2 + 0.3, `${way.width}`);
  for (const line of YELLOWS) for (const [x, z] of along(line)) assert.ok(road(x, z) > -0.45 && road(x, z) < -0.1, `the yellow line at ${x.toFixed(1)}, ${z.toFixed(1)}: ${road(x, z).toFixed(2)}`);
  for (const line of DASHES) for (const [x, z] of along(line)) assert.ok(road(x, z) < -1.5, `the white dash at ${x.toFixed(1)}, ${z.toFixed(1)}: ${road(x, z).toFixed(2)}`);
});

test('the city paints no stripes where the crossing is a slab', () => {
  // From below one does not see them through the slab, but from a raised train: the road material pulls paint towards the eye.
  const [[x, from], [, to]] = CROSSING, places = Array.from({ length: 9 }, (_, i) => from + 0.3 + ((to - from - 0.6) * i) / 8);
  for (const plain of [false, true]) {
    const city = above([buildRoads(tile, terrain, 2, null, plain).mesh, tile.ox, tile.oz]), striped = (px, pz) => city(px, pz).some(([, kind]) => kind === SURFACE.zebra);
    for (const z of places) for (const side of [-2, -1, 0, 1, 2]) assert.ok(city(x + side, z).length && !striped(x + side, z), `stripes at ${x + side}, ${z.toFixed(1)}${plain ? ' on weak devices' : ''}`);
    assert.ok(striped(-1762, 1486.1), 'the crossing over Jalan Hang Kasturi keeps its stripes');
  }
});

const lights = [...LAMPS.map(([front, x, z]) => place(front, x, z)), GREY];

test('the lamps of the map are gone, and the light at night falls where ours stand', () => {
  const lamps = () => { const { lamps: l } = buildRoads(tile, terrain, 2, null); return Array.from({ length: l.length / 4 }, (_, i) => [l[i * 4] + tile.ox, l[i * 4 + 2] + tile.oz]); }, { unlit } = tile;
  const near = (list, [x, z, r]) => list.filter(([a, c]) => Math.hypot(a - x, c - z) < r).length, now = lamps();
  for (const ring of site.unlit) assert.equal(near(now, ring), 0, `a lamp still stands at ${ring}`);
  tile.unlit = undefined;
  const all = lamps();
  tile.unlit = unlit;
  for (const ring of site.unlit) assert.equal(near(all, ring), 1, `the map has no lamp at ${ring}`);
  assert.equal(site.lit.length, lights.length);
  for (const [i, [x, z]] of lights.entries()) assert.ok(Math.hypot(site.lit[i][0] - x, site.lit[i][1] - z) < 0.12, `lamp ${i} stands at ${x.toFixed(2)}, ${z.toFixed(2)}, its light falls at ${site.lit[i]}`);
});

test('nothing on the pavements stands on the road, and between the posts there is room for a person', () => {
  const posts = [...BOLLARDS, ...SQUARE, ...lights, SIGNAL];
  for (const [i, [x, z]] of posts.entries()) {
    assert.ok(road(x, z) > 0.25, `the post at ${x.toFixed(1)}, ${z.toFixed(1)} stands ${road(x, z).toFixed(2)} m from the road`);
    for (const [a, c] of posts.slice(i + 1)) assert.ok(Math.hypot(a - x, c - z) > 0.85, `the posts at ${x.toFixed(1)}, ${z.toFixed(1)} and ${a.toFixed(1)}, ${c.toFixed(1)} are ${Math.hypot(a - x, c - z).toFixed(2)} m apart`);
  }
});

// What stands in the way, as [x0, z0, x1, z1], where it is higher than a step and begins below the head.
const walls = ['far', 'near'].flatMap((make) => {
  const found = [], wall = (x0, z0, x1, z1, lo, hi) => { const low = land((x0 + x1) / 2, (z0 + z1) / 2); if (lo < low + 1.7 && hi > low + 0.35) found.push([x0, z0, x1, z1]); };
  build(jalanhanglekir, make, false, { wall, signs: { add() {} } });
  return found;
});

test('one walks from the LRT station towards Petaling Street without going around anything', () => {
  const ways = {
    'along the houses': [before(WEST, -2.4, 1.6), before(WEST, 1, 1.5), before(WEST, 36, 1.5), before(WEST, 41, 1.5), before(EAST, -0.6, 1.6), before(EAST, 2, 1.8), before(EAST, 40, 1.8)],
    'below the tower': [[-1757.2, 1499.4], [-1754.6, 1499.6], before(TOWER, 30.5, 2.4), before(TOWER, 1, 2.4)],
    'before the tower': [[-1757.2, 1498.6], before(TOWER, 31, 5.7), before(TOWER, 0.4, 5.7)],
    'over the crossing': [[-1753.85, 1498], [-1753.85, 1496], [-1753.85, 1490], [-1753.85, 1488.4]],
  };
  for (const [name, line] of Object.entries(ways)) for (const [x, z] of along(line)) {
    const [least, wall] = walls.reduce((best, w) => { const d = beside([[w[0], w[1]], [w[2], w[3]]], x, z); return d < best[0] ? [d, w] : best; }, [Infinity]);
    assert.ok(least > 0.36, `${name}: at ${x.toFixed(1)}, ${z.toFixed(1)} a wall is ${least.toFixed(2)} m away: ${wall?.map((v) => v.toFixed(1))}`);
  }
});

test('whoever walks in the street stands on its ground, not in it', () => {
  const solids = stands(jalanhanglekir, [
    ...row(WEST, 1, 35, 2, 1.6), ...row(WEST, 7, 35, 2, 0.35), ...row(WEST, 38, 41, 1, 1.4), ...row(EAST, 1, 40, 3, 1.7), ...row(EAST, 2, 29, 3, -1), ...row(TOWER, 1, 30, 3, 3.2), ...row(TOWER, 1, 30, 3, 5.8), ...row(SIDE, 1, 17, 2, 2), ...row(SIDE, 1, 17, 2, 5.4),
  ]);
  assert.equal(solids.kerb(-1735, 1493, land(-1735, 1493)), 0, 'not on the road');
});

test('the step to the tile floor below the tower is one that he takes', () => {
  const [a, c] = [place(TOWER, 15, 4.6), place(TOWER, 15, 5)], solids = stands(jalanhanglekir, [a, c]), high = (p) => land(...p) + solids.kerb(...p, land(...p));
  assert.ok(high(c) - high(a) > 0.1 && high(c) - high(a) < 0.3, `${(high(c) - high(a)).toFixed(2)} m`);
  for (const [x, z] of LINE.slice(0, 3)) assert.ok(road(x, z) > 1.2, `${x}, ${z}`); // its last end is at the lane
});

test('no two surfaces lie in one place, or they flicker when somebody walks past', () => {
  for (const plain of [false, true]) {
    const all = faces(jalanhanglekir, plain);
    assert.ok(all.length > 5000);
    assert.deepEqual(flicker(all, false, 0.002).map(({ what, size, at }) => `${what}, ${size.toFixed(2)} m² at ${(at[0] + jalanhanglekir.x).toFixed(1)}, ${at[1].toFixed(1)}, ${(at[2] + jalanhanglekir.z).toFixed(1)}`), []);
  }
});

test('nothing cuts through a sign', () => {
  const { found, boards } = cutBoards(jalanhanglekir);
  assert.ok(boards > 60);
  assert.deepEqual([...found], []);
});

test('no window and no board lies behind the wall that it belongs to', () => {
  const { all: city } = bodies(jalanhanglekir, site, [tower]);
  for (const plain of [false, true]) {
    const { found, seen } = painted(jalanhanglekir, { city, plain });
    assert.ok(seen > 100);
    assert.deepEqual(found, []);
  }
});

test('nobody looks into a wall through its back, and no wall of the city comes through one of the street', () => {
  // From both pavements, below the tower, the lane, both crossings and the way on to Petaling Street.
  const eyes = [
    ...row(WEST, 1, 40, 3.9, 1.6), ...row(WEST, 2, 36, 8, 8.6), ...row(EAST, 1, 40, 3.9, 1.8), ...row(EAST, 4, 40, 9, 8.8), ...row(TOWER, 1, 30, 4.2, 2.6), ...row(SIDE, 2, 17, 5, 2.2), [-1712.6, 1483], [-1712.6, 1474], [-1718.6, 1501], [-1718.6, 1512],
    [-1757, 1488.6], [-1757, 1498.4], [-1762, 1482], [-1766, 1507], [-1664.5, 1484], [-1660, 1490.5], [-1661, 1474], [-1650, 1490], [-1636, 1491],
  ];
  const { all: city, houses } = bodies(jalanhanglekir, site, [tower, ...behind]);
  assert.equal(houses, site.tall.length + 1 + behind.length);
  for (const plain of [false, true]) {
    assert.deepEqual(holes(jalanhanglekir, { city, fronts: FRONTS, eyes, plain }), []);
    assert.deepEqual(covered(jalanhanglekir, { city, eyes, plain }), []);
  }
});
