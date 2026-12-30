// Where people cross a street nothing is in their way: no kerb lies in the middle of a zebra crossing, and the strip between the two halves of a street has a
// thin kerb around its end and no pavement. The stripes lie on the street only, there on top of everything. Nothing grows on streets and paths with a roof.
// See docs/handover/pavements.md. Run: npm test -- tests/crossings.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { BACK, BUKITBINTANG, LOW, PALE, RED, onCrossing, onRaised } from '../shared/crossing.js';
import { AREA, COVERED, ONEWAY, ROAD, ZEBRA } from '../shared/kinds.js';
import { further, kerbLine } from '../src/world/crossing.js';
import { plantTrees } from '../src/world/plants.js';
import { SURFACE, buildRoads } from '../src/world/roads.js';
import { KERB } from '../src/world/walls.js';
import { ASPHALT, above, cityTile, crossings, flat, lifted, piece, terrain, tileOf } from './streets.js';

const STONE = new Set([SURFACE.pavement, SURFACE.kerb]), X = 500, Z = 500;
const asphalt = (kinds) => kinds.some((k) => k === SURFACE.road || k === SURFACE.junction);
const draw = (roads, plain = false, more) => above([buildRoads(tileOf(roads, more), flat, 2, null, plain).mesh, 0, 0]);
// What lies on top at a place: 'road', 'stripes', 'path', 'pavement', 'kerb' or 'ground'
const NAMES = { [SURFACE.zebra]: 'stripes', [SURFACE.path]: 'path', [SURFACE.pavement]: 'pavement', [SURFACE.kerb]: 'kerb' };
const top = (at, x, z) => {
  const [found] = at(x, z);
  if (!found) return 'ground';
  if (STONE.has(found[1])) assert.ok(Math.abs(found[0] - KERB) < 0.02, `a kerb at ${x.toFixed(1)}, ${z.toFixed(1)} is ${found[0].toFixed(2)} m high`);
  return NAMES[found[1]] ?? (ASPHALT.has(found[1]) ? 'road' : 'ground');
};

// A street with two halves goes from north to south, with a strip of 5 m in between, and another one crosses it. swap: the halves drive the other way,
// so the strip is on their left: then these are two streets with houses between them. zebras: where people cross, as z
function crossing({ swap = false, zebras = [], plain = false }) {
  const HALF = { cls: ROAD.secondary, flags: ONEWAY, width: 7.4 }, WIDE = { cls: ROAD.secondary, width: 10.6 }, west = X - 6.2, east = X + 6.2;
  const down = (a, b, x, from, to, more) => (swap ? piece(b, a, [x, to, x, from], { ...HALF, ta: more.tb ?? 0, tb: more.ta ?? 0 }) : piece(a, b, [x, from, x, to], { ...HALF, ...more }));
  const roads = [
    down(10, 1, west, Z + 60, Z, { tb: 5.3 }), down(1, 11, west, Z, Z - 60, { ta: 5.3 }), down(12, 2, east, Z - 60, Z, { tb: 5.3 }), down(2, 13, east, Z, Z + 60, { ta: 5.3 }),
    piece(14, 1, [west - 60, Z, west, Z], { ...WIDE, tb: 3.7 }), piece(1, 2, [west, Z, east, Z], { ...WIDE, ta: 3.7, tb: 3.7 }), piece(2, 15, [east, Z, east + 60, Z], { ...WIDE, ta: 3.7 }),
  ];
  // As on the map: one crossing is made of two pieces that meet in the middle, and it ends on the pavement
  for (const z of zebras) for (const [from, to] of [[X - 11, X], [X, X + 11]]) roads.push(piece(-1, -1, [from, z, to, z], { cls: ROAD.path, flags: ZEBRA, width: 4.2 }));
  return draw(roads, plain);
}

test('the strip between the two halves of a street has a kerb around it and no pavement', () => {
  for (const plain of [false, true]) {
    const at = crossing({ plain }), kerb = plain ? 'ground' : 'kerb';
    for (const side of [-1, 1]) {
      for (let d = 8; d < 55; d += 1) for (const half of [-1, 1]) assert.equal(top(at, X + half * 2.3, Z + side * d), kerb, `beside the strip, ${side * d} m from the crossing`);
      for (let x = -1.8; x <= 1.8; x += 0.2) assert.equal(top(at, X + x, Z + side * 5.5), kerb, `at the end of the strip, ${x.toFixed(1)} m from its middle`);
      for (let x = -1.8; x <= 1.8; x += 0.2) for (const d of [6.2, 7, 7.6]) assert.equal(top(at, X + x, Z + side * d), 'ground', `in the strip, ${side * d} m from the crossing`);
      for (let d = 8; d < 55; d += 1) for (const half of [-1, 1]) assert.equal(top(at, X + half * 11, Z + side * d), 'pavement', 'at the outer side of both halves');
    }
  }
  // Between two streets that only run side by side it is a pavement like everywhere
  const at = crossing({ swap: true });
  for (const side of [-1, 1]) for (let x = -1.8; x <= 1.8; x += 0.2) assert.equal(top(at, X + x, Z + side * 6.5), 'pavement');
});

test('no kerb lies where people cross in the middle of a street, but the pavements at both ends stay', () => {
  for (const z of [Z - 20, Z - 8, Z + 8, Z + 33]) {
    const at = crossing({ zebras: [z] }), bare = crossing({});
    for (let x = -9.63; x <= 9.6; x += 0.1) for (const d of [-1.9, -1, 0, 1, 1.9]) assert.equal(top(at, X + x, z + d), Math.abs(x) < 2.5 ? 'path' : 'stripes', `on the crossing at ${z}, ${x.toFixed(1)} m from its middle`);
    for (const half of [-1, 1]) for (let d = -2; d <= 2; d += 0.5) assert.equal(top(at, X + half * 10.8, z + d), 'pavement', 'where the crossing ends');
    // Beside it the kerb goes on, and it does not look hollow there: it ends with a step
    for (const half of [-1, 1]) for (const d of [-2.6, 2.6]) if (top(bare, X + half * 2.3, z + d) === 'kerb' && Math.abs(z + d - Z) > 8) assert.equal(top(at, X + half * 2.3, z + d), 'kerb', `beside the crossing at ${z}`);
    const { idx, pos, dir } = buildRoads(tileOf([piece(1, 2, [X, Z + 60, X, Z - 60], { cls: ROAD.secondary, flags: ONEWAY, width: 7.4 }), piece(-1, -1, [X - 6, Z, X + 20, Z], { cls: ROAD.path, flags: ZEBRA, width: 4.2 })]), flat, 2, null).mesh;
    let ends = 0;
    for (let i = 0; i < idx.length; i += 3) {
      const v = [0, 1, 2].map((k) => idx[i + k]);
      if (v.every((c) => Math.abs(Math.abs(pos[c * 3 + 2] - Z) - 2.1) < 0.3 && pos[c * 3] > X + 3.5 && pos[c * 3] < X + 4.3) && Math.abs(dir[v[0] * 4 + 2]) > 90) ends++;
    }
    assert.equal(ends, 4, 'two triangles at each of its two ends');
  }
});

test('the stripes lie on the street only, up to its edge, and the footpath leads there', () => {
  // A street of 10 m from north to south, and people cross it straight or slanted. Two metres behind its pavement their way begins
  for (const cls of [ROAD.secondary, ROAD.service]) for (const plain of [false, true]) for (const yellow of [false, true]) for (const angle of [0, 20, 45, -45, 55]) {
    const c = Math.cos(angle / 57.29578), s = Math.sin(angle / 57.29578), long = 9.4 / c, half = 2.1, what = `at ${angle}°, class ${cls}${plain ? ', weak devices' : ''}${yellow ? ', yellow' : ''}`;
    const way = piece(-1, -1, [X - c * long, Z - s * long, X + c * long, Z + s * long], { cls: ROAD.path, flags: ZEBRA | (yellow ? ONEWAY : 0), laid: yellow, width: half * 2 }), street = piece(1, 2, [X, Z - 60, X, Z + 60], { cls, width: 10 });
    const at = draw([way, street], plain), bare = draw([street], plain);
    for (let d = 0.13 - long; d < long; d += 0.17) for (const o of [-1.95, -1, 0, 1, 1.95]) {
      const x = c * d - s * o, z = s * d + c * o, beside = Math.abs(x) - 5, there = top(bare, X + x, Z + z);
      if (Math.abs(beside) < 0.06 || (beside > 0 && there !== 'ground')) continue; // right at the edge, or a pavement or a kerb lies there
      if (beside > 0 && !yellow && Math.abs(d) > long - 0.1) continue;
      assert.equal(top(at, X + x, Z + z), beside < 0 ? 'stripes' : yellow ? 'ground' : 'path', `${what}: ${d.toFixed(2)} m from the middle, ${o} m to the side, ${beside.toFixed(2)} m from the street`);
    }
  }
});

test('a crossing that the map makes of two pieces has no gap where they meet, whichever way it turns there', () => {
  const street = piece(1, 2, [X, Z - 60, X, Z + 60], { cls: ROAD.secondary, width: 30 }), way = (...pts) => piece(-1, -1, pts, { cls: ROAD.path, flags: ZEBRA, width: 4.2 });
  for (const plain of [false, true]) for (const angle of [0, 5, -5, 20, -20, 40, -40]) for (const turned of [0, 1, 2, 3]) {
    const [c, s] = [Math.cos(angle / 57.29578), Math.sin(angle / 57.29578)], ends = [[X - 12, Z, X - 3, Z + 0.1, X, Z], [X, Z, X + 12 * c, Z + 12 * s]]; // weak devices leave out the point in the middle of the first one
    const back = (pts) => pts.map((_, k) => pts[pts.length - 2 - k + (k % 2) * 2]), both = ends.map((pts, i) => way(...((turned >> i) & 1 ? back(pts) : pts))), on = crossings([tileOf(both)], -0.06);
    const found = above([buildRoads(tileOf([both[0], street, both[1]]), flat, 2, null, plain).mesh, 0, 0]), [nx, nz] = [Math.sin(angle / 114.59156), -Math.cos(angle / 114.59156)];
    for (let o = -1.97; o < 2; o += 0.07) for (let d = -1.205; d < 1.2; d += Math.abs(d) < 0.1 ? 0.01 : 0.05) { // along the line on which both end, and beside it
      const x = X + nx * o - nz * d, z = Z + nz * o + nx * d;
      if (Math.hypot(x - X, z - Z) > 1.98 && !on(x, z)) continue; // the tip of the bend itself
      const kinds = found(x, z).filter(([, k]) => k === SURFACE.zebra).filter(([y], i, all) => !all.slice(0, i).some(([v]) => Math.abs(v - y) < 1e-5));
      assert.ok(kinds.length === 1 || (kinds.length === 2 && Math.abs(d) < 0.06), `${kinds.length} on each other at ${angle}°, turned ${turned}${plain ? ', weak devices' : ''}: ${o.toFixed(2)} m to the side, ${d.toFixed(2)} m behind the place where they meet`);
    }
  }
});

test('in the middle of a junction the stripes lie on top of its surface, and where two crossings lie on each other only one has stripes', () => {
  const [JUNCTION, STRIPES] = [lifted(SURFACE.junction, 0), lifted(SURFACE.zebra, 0)];
  const arms = [0, 90, 180, 270].map((a, i) => piece(1, 2 + i, [X, Z, X + 60 * Math.cos(a / 57.29578), Z + 60 * Math.sin(a / 57.29578)], { cls: ROAD.secondary, width: 10, ta: 9 }));
  const zebra = (...pts) => piece(-1, -1, pts, { cls: ROAD.path, flags: ZEBRA | ONEWAY, laid: true, width: 4.2 });
  const both = [zebra(X - 8.6, Z - 8.6, X + 8.6, Z + 8.6), zebra(X + 8.6, Z - 8.6, X - 8.6, Z + 8.6)], on = crossings([tileOf(both)], -0.05);
  // The ground has its folds where that of the city has them: along x = 500, along z = 500, and slanted between the two
  const folds = [(x) => x - X, (x, z) => z - Z, (x, z) => x + z - X - Z];
  for (const plain of [false, true]) for (const steep of [-0.1, 0.004, 0.02]) for (const fold of folds) for (const roads of [[...arms, ...both], [...both, ...arms]]) {
    const at = above([buildRoads(tileOf(roads), { at: (x, z) => Math.abs(fold(x, z)) * steep + z * 0.01 }, 2, null, plain).mesh, 0, 0]);
    let many = 0;
    for (let x = -4.93; x < 5; x += 0.21) for (let z = -4.93; z < 5; z += 0.21) {
      if (!on(X + x, Z + z)) continue;
      const found = at(X + x, Z + z), stripes = found.filter(([, k]) => k === SURFACE.zebra).filter(([y], i, all) => !all.slice(0, i).some(([v]) => Math.abs(v - y) < 1e-5)), junction = found.filter(([, k]) => k === SURFACE.junction), where = `at ${x.toFixed(2)}, ${z.toFixed(2)}, slope ${steep}${plain ? ', weak devices' : ''}`;
      assert.equal(stripes.length, 1, where);
      assert.ok(junction.length, `no junction ${where}`);
      const up = stripes[0][0] + STRIPES - junction[0][0] - JUNCTION;
      assert.ok(up > 0.0015 && up < 0.015, `${where} they lie ${(up * 1000).toFixed(1)} mm above it`);
      many++;
    }
    assert.ok(many > 1000, `${many} places`);
  }
});

test('nothing grows on streets and paths with a roof, and all other trees stay where they are', () => {
  const wood = [{ kind: AREA.forest, rings: [Float32Array.from([1, 1, 999, 1, 999, 999, 1, 999])] }];
  const roofs = [piece(1, 2, [100, 200, 500, 260, 900, 200], { cls: ROAD.service, flags: COVERED, width: 6 }), piece(3, 4, [300, 400, 700, 800], { cls: ROAD.path, flags: COVERED, width: 3 })];
  const far = (x, z) => Math.min(...roofs.map(({ pts, width }) => {
    let d = Infinity;
    for (let i = 2; i < pts.length; i += 2) {
      const dx = pts[i] - pts[i - 2], dz = pts[i + 1] - pts[i - 1], t = Math.max(0, Math.min(1, ((x - pts[i - 2]) * dx + (z - pts[i - 1]) * dz) / (dx * dx + dz * dz)));
      d = Math.min(d, Math.hypot(pts[i - 2] + dx * t - x, pts[i - 1] + dz * t - z) - width / 2);
    }
    return d;
  }));
  const share = {}, [without, now] = [[], roofs].map((roads) => plantTrees(tileOf(roads, { areas: wood }), flat, 2, 1, null, share).slice(0, 2).flatMap((kind) => {
    const list = [];
    for (let i = 0; i < kind.length; i += 6) list.push([kind[i], kind[i + 2]]);
    return list;
  }));
  assert.ok(now.length > 5000 && now.length < without.length - 100, `${without.length} trees, ${now.length} with the roofs`);
  for (const [x, z] of now) assert.ok(far(x, z) > 0, `a tree at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  const all = new Set(now.map(String));
  for (const [x, z] of without) if (far(x, z) > 4) assert.ok(all.has(String([x, z])), `the tree at ${x.toFixed(1)}, ${z.toFixed(1)} is gone`);
  for (let z = 1; z < 1000; z += 2) for (let x = 1; x < 1000; x += 2) if (far(x, z) < 0) assert.equal(share.free[(((z - 1) / 2) * 500 + (x - 1) / 2) * 4 + 2], 0, `grass at ${x}, ${z}`);
});

// ---------- the city ----------

// The crossing in front of McDonald's at Bukit Bintang is not made from the map: it was measured, see shared/crossing.js
const edges = BUKITBINTANG.raised.flatMap(({ ring }) => ring.map(([x, z, side], i) => ({ side, from: [x, z], to: ring[(i + 1) % ring.length] })));
const beside = (x, z, { from: [ax, az], to: [bx, bz] }) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
};
const kerbs = edges.filter(({ side }) => side !== BACK), closest = (x, z, list) => list.reduce((best, e) => { const d = beside(x, z, e); return d < best[0] ? [d, e.side] : best; }, [Infinity, 0]);

test('at Bukit Bintang no island and no pavement of the crossing goes over its own edge', () => {
  const turn = ([ax, az], [bx, bz], [x, z]) => Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax)), cross = (a, b, c, d) => turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
  for (const { ring } of BUKITBINTANG.raised) {
    const line = kerbLine(ring, () => []); // the edge that was measured, and where the pavement begins behind the kerb: up to 0.7 m further in
    for (const all of [ring, further(line, () => 0.17), further(line, (high) => (high < KERB ? 0.7 : 0.17))]) {
      for (let i = 0; i < all.length; i++) for (let k = i + 2; k < all.length; k++) assert.ok(!cross(all[i], all[i + 1], all[k], all[(k + 1) % all.length]), `near ${all[i].slice(0, 2)} and ${all[k].slice(0, 2)}`);
    }
  }
});

test('at Bukit Bintang nothing of the map comes through the crossing that was measured, and its stripes lead from one low kerb to the next', async () => {
  const tiles = [await cityTile(-1, 1), await cityTile(0, 1)], { around: [cx, cz, r], stripes } = BUKITBINTANG, count = { street: 0, raised: 0 };
  for (const plain of [false, true]) {
    const seen = above(...tiles.map((tile) => [buildRoads(tile, terrain, 2, null, plain).mesh, tile.ox, tile.oz])), more = plain ? ', weak devices' : '';
    // What one sees at a place: its height above the ground, the surface and its colour
    const on = (x, z) => seen(x, z).map(([y, kind, cls]) => [y - terrain.at(x, z), kind, cls]).reduce((p, q) => (q[0] + lifted(q[1], q[2]) > p[0] + lifted(p[1], p[2]) ? q : p), [-1, -1, 0]);
    for (let x = cx - r - 10; x < cx + r; x += 0.37) for (let z = cz - r - 15; z < cz + r; z += 0.37) {
      if (!onCrossing(BUKITBINTANG, x, z) || closest(x, z, edges)[0] < 0.08) continue;
      const [high, kind] = on(x, z), up = onRaised(BUKITBINTANG, x, z), what = `at ${x.toFixed(2)}, ${z.toFixed(2)}${more}: ${high.toFixed(3)} m high, surface ${kind}`;
      if (up) assert.ok((kind === SURFACE.made || kind === SURFACE.kerb) && high < KERB + 0.02 && high > (closest(x, z, kerbs.filter(({ side }) => side === LOW))[0] < 1 ? 0 : KERB - 0.02), `raised ${what}`);
      else assert.ok((kind === SURFACE.made || kind === SURFACE.zebra) && Math.abs(high) < 0.03, `the street ${what}`);
      count[up ? 'raised' : 'street']++;
    }
    for (const { from: [x, z], step: [dx, dz], half: [hx, hz], n, red = [0, 0] } of stripes) {
      const at = (t, side) => [x + dx * t + hx * side, z + dz * t + hz * side], long = Math.hypot(dx, dz), half = Math.hypot(hx, hz);
      for (let i = 0; i < n; i++) for (const side of [-0.95, -0.5, 0, 0.5, 0.95]) {
        const place = at(i, side), [, kind, cls] = on(...place), where = `bar ${i} from ${x}, ${z}, at ${side} of its half${more}`, end = i ? (i === n - 1 ? red[1] : 0) : red[0];
        assert.ok(!onRaised(BUKITBINTANG, ...place), `${where}: under a kerb`);
        if (kind === SURFACE.made && Math.hypot(place[0] + 35.9, place[1] - 1234.1) < 4.5) continue; // in the middle the grey field lies on some of them, and a lid
        assert.deepEqual([kind, kind === SURFACE.made ? cls : 0], side * end > 1 - 0.85 / half ? [SURFACE.made, RED] : [SURFACE.zebra, 0], where);
      }
      // Whoever goes on along the middle of a row comes to a low kerb, or to the next bars
      for (const [t, way] of [[-0.26, -1], [n - 0.74, 1]]) {
        const [ax, az] = at(t, 0);
        let s = 0.05, place;
        while (s < 1.3 && !onRaised(BUKITBINTANG, ...(place = [ax + (dx / long) * way * s, az + (dz / long) * way * s])) && on(...place)[1] !== SURFACE.zebra && on(...place)[2] !== PALE) s += 0.05;
        assert.ok(s < 1.3 && (!onRaised(BUKITBINTANG, ...place) || closest(...place, kerbs)[1] === LOW), `${s.toFixed(2)} m behind the ${way < 0 ? 'first' : 'last'} bar from ${x}, ${z}`);
      }
    }
    // The ways on foot of the map lead over the stripes, and never far beside them
    const ways = { on: 0, beside: 0, far: 0 }, rows = stripes.flatMap(({ from: [x, z], step: [dx, dz], half: [hx, hz], n }) => {
      const ring = [[-0.26, -1], [n - 0.74, -1], [n - 0.74, 1], [-0.26, 1]].map(([t, side]) => [x + dx * t + hx * side, z + dz * t + hz * side]);
      return ring.map((from, i) => ({ from, to: ring[(i + 1) % 4] }));
    });
    for (const { measured, pts, n } of tiles[0].roads) for (let i = 1; i < n && measured; i++) {
      const [ax, az, bx, bz] = [-2, -1, 0, 1].map((k) => pts[i * 2 + k] + (k % 2 ? tiles[0].oz : tiles[0].ox)), l = Math.hypot(bx - ax, bz - az);
      for (let d = 0.05; d < l; d += 0.1) {
        const [x, z] = [ax + ((bx - ax) * d) / l, az + ((bz - az) * d) / l];
        if (!onCrossing(BUKITBINTANG, x, z) || onRaised(BUKITBINTANG, x, z)) continue;
        const [, kind, cls] = on(x, z), off = kind === SURFACE.zebra || cls === PALE || cls === RED ? 0 : closest(x, z, rows)[0];
        ways[off ? 'beside' : 'on']++;
        ways.far = Math.max(ways.far, off);
      }
    }
    assert.ok(ways.on > 1000 && ways.beside < ways.on * 0.2 && ways.far < 1.3, JSON.stringify(ways));
  }
  assert.ok(count.street > 25000 && count.raised > 10000, JSON.stringify(count));
});

test('in the city there are no stripes beside the street, and none are hidden in a junction', async () => {
  const kinds = { stripes: 0, beside: 0, hidden: 0 };
  for (const [tx, tz] of [[-1, 0], [0, 0], [-1, 1]]) {
    const tile = await cityTile(tx, tz), at = above([buildRoads(tile, terrain, 2, null).mesh, tile.ox, tile.oz]);
    for (const { flags, lift, pts, n, measured } of tile.roads) for (let i = 1; i < n && flags & ZEBRA && !lift && !measured; i++) {
      const [ax, az, bx, bz] = [-2, -1, 0, 1].map((k) => pts[i * 2 + k] + (k % 2 ? tile.oz : tile.ox)), long = Math.hypot(bx - ax, bz - az);
      for (let d = 0.1; d < long; d += 0.25) {
        const x = ax + ((bx - ax) * d) / long, z = az + ((bz - az) * d) / long, found = at(x, z).filter(([y]) => Math.abs(y - terrain.at(x, z)) < 0.2).map(([, kind]) => kind), street = asphalt(found);
        if (found[0] === SURFACE.zebra) kinds[street ? 'stripes' : 'beside']++;
        else if (street && !STONE.has(found[0])) kinds.hidden++;
      }
    }
  }
  assert.ok(kinds.stripes > 6000 && kinds.beside < 60 && kinds.hidden < 120, JSON.stringify(kinds));
});
