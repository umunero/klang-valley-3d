// The map divides every street into pieces. Where one of them goes on as the next, at an angle or with another width, no ground shows in the
// road, and the kerbs, rails and floors go on too. Here most of the streets are made up, with all kinds of turns; bends.test.js looks at nine tiles
// of the city. See docs/handover/bends.md and joints() in src/world/roads.js. Run: npm test -- tests/turns.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { TILE } from '../shared/geo.js';
import { AREA, ROAD } from '../shared/kinds.js';
import { plantTrees } from '../src/world/plants.js';
import { NARROWS, SURFACE, buildRoads, joints } from '../src/world/roads.js';
import { Solids } from '../src/world/solids.js';
import { beyond, rimOf } from '../src/world/tile.js';
import { indexWalls } from '../src/world/walls.js';
import { ASPHALT, above, cityTile, flat, piece, terrain, tileOf } from './streets.js';

const LONG = 30, HIGH = 6;
const X = 502, Z = 499; // here two pieces meet, close to a crease of the ground: there the roads get extra points

const raised = (more) => ({ ...more, lift: new Float32Array([HIGH, HIGH]) });

// Two pieces that meet at X, Z in node 1. turn: by so many degrees the street turns there. how: 0 to 3, which of their ends meet there.
// ways: the directions in which they lead away. gap: metres between the two, for a stub.
function bend(turn, how = 0, first = {}, second = {}, gap = [0, 0]) {
  const from = 0.4 + turn, ways = [from, from + Math.PI + turn / 57.29578].map((a) => [Math.cos(a), Math.sin(a)]);
  const roads = [first, second].map((more, k) => {
    const { long = LONG, ...rest } = more, [x, z] = k ? [X + gap[0], Z + gap[1]] : [X, Z], far = [x + ways[k][0] * long, z + ways[k][1] * long], node = k && Math.hypot(...gap) ? 4 : 1;
    return how >> k & 1 ? piece(k + 2, node, [...far, x, z], rest) : piece(node, k + 2, [x, z, ...far], rest);
  });
  return { roads, ways };
}

const along = ([wx, wz], x, z) => x * wx + z * wz, beside = ([wx, wz], x, z) => Math.abs(x * wz - z * wx);
// Calls each(x, z) for places around the joint, x and z from there, that lie in the road: in one of the two pieces on its side of the line
// between them, or in the corner at the outside of the bend. halves: half the widths of the pieces. A street that turns back has a round corner.
function inRoad([u, v], halves, each, { miss = 0.06, far = 5, step = 0.31 } = {}) {
  const least = Math.min(...halves) - miss, round = Math.acos(Math.max(-1, -along(u, ...v))) > 1.95;
  for (let x = -far; x <= far; x += step) for (let z = -far; z <= far; z += step) {
    const own = along(u, x, z) > along(v, x, z) ? 0 : 1, way = own ? v : u, before = along(way, x, z);
    if (before > 0 ? beside(way, x, z) < halves[own] - miss : beside(u, x, z) < least && beside(v, x, z) < least && (!round || Math.hypot(x, z) < least * 0.9)) each(x, z, own);
  }
}

const TURNS = [0, 4, 20, 45, 75, 90, 110, 118, 150, 178].flatMap((t) => (t ? [t, -t] : [t]));
const name = (turn, how, more = '') => `a turn of ${turn}°, ends ${how}${more}`;

test('no ground shows in the road where two pieces meet, whichever of their ends meet, also on weak devices', () => {
  for (const turn of TURNS) for (const how of [0, 1, 2, 3]) for (const widths of [[7, 7], [10.2, 7], [3.4, 13.4]]) for (const plain of [false, true]) {
    const { roads, ways } = bend(turn, how, { width: widths[0] }, { width: widths[1] }), at = above([buildRoads(tileOf(roads), flat, 2, [], plain).mesh, -X, -Z]);
    let seen = 0;
    inRoad(ways, widths.map((w) => w / 2), (x, z) => {
      const [top] = at(x, z), what = `${name(turn, how, `, ${widths.join(' and ')} m wide${plain ? ', weak' : ''}`)}: at ${x.toFixed(1)}, ${z.toFixed(1)} from the middle`;
      seen++;
      assert.ok(top, `${what} there is only the ground`);
      if (Math.abs(turn) < 113) assert.ok(ASPHALT.has(top[1]), `${what} something lies on the road`);
    });
    assert.ok(seen > 100);
  }
});

test('the ground does not come through a bend where its slope changes', () => {
  // It is folded along x, along z and slanted. All three folds go through this bend, a little beside its middle.
  const FOLDS = [(x) => x, (x, z) => z, (x, z) => (x + z) * 0.7].map((far) => ({ at: (x, z) => Math.abs(far(x - 500, z - 500)) * 0.1 }));
  for (const turn of TURNS) for (const how of [0, 1, 2, 3]) for (const [k, ground] of FOLDS.entries()) {
    const { roads, ways } = bend(turn, how, { width: 10.2 }), at = above([buildRoads(tileOf(roads), ground, 2, []).mesh, -X, -Z]);
    inRoad(ways, [5.1, 3.5], (x, z) => {
      const [top] = at(x, z), what = `${name(turn, how, `, fold ${k}`)}: at ${x.toFixed(1)}, ${z.toFixed(1)} from the middle`, high = top?.[0] - ground.at(X + x, Z + z);
      assert.ok(top, `${what} there is only the ground`);
      if (Math.abs(turn) < 113) assert.ok(ASPHALT.has(top[1]), `${what} something lies on the road`);
      if (ASPHALT.has(top[1])) assert.ok(Math.abs(high) < 0.02, `${what} the road is ${(high * 100).toFixed(1)} cm above the ground`);
    });
  }
});

test('the pavements at both sides go around the bend, without a gap', () => {
  for (const turn of TURNS) for (const how of [0, 1, 2, 3]) {
    if (Math.abs(turn) > 113) continue;
    const { roads, ways } = bend(turn, how), at = above([buildRoads(tileOf(roads), flat, 2, []).mesh, -X, -Z]), kinds = new Set();
    // The street with its pavements, 7 + 2 x 2.4 m wide, without the 7 m in the middle
    inRoad(ways, [5.9, 5.9], (x, z, own) => {
      const [u, v] = ways, out = along(u, x, z) < 0 && along(v, x, z) < 0 ? Math.max(beside(u, x, z), beside(v, x, z)) : beside(ways[own], x, z);
      if (Math.abs(out - 3.5) < 0.08) return;
      const [top] = at(x, z);
      kinds.add(top?.[1]);
      assert.equal(top?.[1], out < 3.5 ? SURFACE.road : SURFACE.pavement, `${name(turn, how)}: at ${x.toFixed(1)}, ${z.toFixed(1)} from the middle, ${out.toFixed(1)} m beside the line in it`);
    }, { far: 8 });
    assert.equal(kinds.size, 2);
  }
});

test('where a street gets narrow its edge and its pavement run over from one width to the other', () => {
  const wide = { width: 10.2 }, edges = (roads, side, plain) => { // for places along the narrow piece: where the asphalt ends, and what comes behind it
    const [, [wx, wz]] = bend(0).ways, at = above([buildRoads(tileOf(roads), flat, 2, [], plain).mesh, -X, -Z]);
    return [0.2, 1.2, 2.4, 3.6, 4.7, 6].map((s) => {
      let d = 3;
      const kind = () => at(wx * s - wz * d * side, wz * s + wx * d * side)[0]?.[1];
      while (ASPHALT.has(kind())) d += 0.02;
      const edge = d;
      d += 0.1;
      const behind = kind();
      d += 2.1;
      return [edge, behind === SURFACE.pavement && kind() === SURFACE.pavement];
    });
  };
  // By 1.6 m on each side, 3 m along the road for each of them
  for (const how of [0, 1, 2, 3]) for (const side of [-1, 1]) for (const plain of [false, true]) {
    edges(bend(0, how, wide).roads, side, plain).forEach(([edge, paved], i) => {
      const want = 3.5 + 1.6 * Math.max(0, 1 - [0.2, 1.2, 2.4, 3.6, 4.7, 6][i] / 4.8);
      assert.ok(Math.abs(edge - want) < 0.05 && paved, `${name(0, how)}, side ${side}: the edge is at ${edge.toFixed(2)} m and not at ${want.toFixed(2)}${paved ? '' : ', without a pavement'}`);
    });
  }
  // Much wider: not longer than NARROWS. Too short for that: the corner of the map stays, and the ends still meet
  assert.ok(edges(bend(0, 0, { width: 20 }).roads, 1).at(-1)[0] < 3.55 && NARROWS === 6);
  assert.ok(edges(bend(0, 0, wide, { long: 2 }).roads, 1)[0][0] < 3.55);
  // Another road close to one side: there the corner stays, on the other side it gets narrow
  const [, [wx, wz]] = bend(0).ways, line = [-6, 25].flatMap((s) => [X + wx * s - wz * 8.2, Z + wz * s + wx * 8.2]), roads = [...bend(0, 0, wide).roads, piece(8, 9, line, { width: 9 })];
  assert.ok(Math.abs(edges(roads, -1)[1][0] - 4.7) < 0.05, 'the free side gets narrow');
  const at = above([buildRoads(tileOf(roads.slice(0, 2)), flat, 2, []).mesh, -X, -Z]), both = above([buildRoads(tileOf(roads), flat, 2, []).mesh, -X, -Z]), spot = [wx * 0.4 - wz * 3.62, wz * 0.4 + wx * 3.62];
  assert.ok(at(...spot)[0][1] === SURFACE.road && both(...spot)[0][1] === SURFACE.junction, 'beside the other road the corner of the map stays, and asphalt fills the gap between the two');
});

test('a raised road has a floor and rails around the bend, and no hole in it from far away either', () => {
  for (const turn of TURNS) for (const how of [0, 1, 2, 3]) for (const widths of [[7, 7], [10.2, 7]]) {
    if (Math.abs(turn) > 113) continue;
    const { roads, ways } = bend(turn, how, raised({ width: widths[0] }), raised({ width: widths[1] })), halves = widths.map((w) => w / 2);
    for (const [detail, plain] of [[2, false], [2, true], [1, false], [0, false]]) {
      const walls = [], { mesh, lifts, tops } = buildRoads(tileOf(roads), flat, detail, detail === 2 ? walls : null, plain), at = above([mesh, -X, -Z]);
      const solids = new Solids({ terrain: flat, underground: false, tiles: new Map([[0, { ox: 0, oz: 0, lifts, tops, walls: indexWalls(walls) }]]) }), what = (x, z) => `${name(turn, how)}, detail ${detail}: at ${x.toFixed(1)}, ${z.toFixed(1)} from the middle`;
      inRoad(ways, halves, (x, z) => {
        assert.ok(at(x, z).some(([y, kind]) => kind === SURFACE.road && Math.abs(y - HIGH) < 0.1), `${what(x, z)} there is a hole`);
        if (detail === 2) assert.ok(Math.abs(solids.floor(X + x, Z + z, HIGH + 0.3) - HIGH) < 0.01, `${what(x, z)} there is no floor`);
      });
      if (detail < 2) continue;
      inRoad(ways, halves, (x, z) => assert.ok(!solids.push(X + x, Z + z, 0.32, HIGH + 0.45, HIGH + 1.75).hit, `${what(x, z)} a rail stands in the way`), { miss: 0.55 });
      // Who walks out over the edge at the outside of the bend is stopped by a rail, there and at both sides of it
      const [u, v] = ways, out = Math.sign(u[0] * v[1] - u[1] * v[0]) || 1;
      if (widths[0] === widths[1]) for (const [k, [wx, wz]] of ways.entries()) for (let s = -3.5 * Math.tan(Math.abs(turn) / 114.59156) + 0.05; s < 4; s += 0.2) {
        const side = k ? -out : out, d = 3.5 + 0.1, x = wx * s + wz * d * side, z = wz * s - wx * d * side;
        assert.ok(solids.push(X + x, Z + z, 0.32, HIGH + 0.45, HIGH + 1.75).hit, `${what(x, z)} there is no rail`);
      }
    }
  }
});

test('a street also goes on at the border of two tiles', () => {
  for (const turn of [20, -45, 90]) for (const how of [0, 1, 2, 3]) {
    // The same street, moved so that the pieces meet at the border, each in its own tile
    const { roads, ways } = bend(turn, how), side = ways[0][0] < ways[1][0] ? 0 : 1; // this one leads to the west
    const own = roads.map((e, k) => tileOf([{ ...e, pts: e.pts.map((v, i) => (i % 2 ? v : v - X + (k === side ? TILE : 0))) }], { ox: k === side ? 0 : TILE, tx: k === side ? 0 : 1 }));
    own.forEach((t, k) => { t.beyond = beyond([rimOf(own[1 - k])], t); });
    const at = above(...own.map((t) => [buildRoads(t, flat, 2, []).mesh, t.ox - TILE, -Z]));
    inRoad(ways, [3.5, 3.5], (x, z) => assert.ok(ASPHALT.has(at(x, z)[0]?.[1]), `${name(turn, how)}: at ${x.toFixed(1)}, ${z.toFixed(1)} from the middle`));
  }
});

test('a piece of a few centimetres does not turn the ends of its neighbours, and leaves no gap', () => {
  for (const turn of [0, 30, -80]) for (const how of [0, 1, 2, 3]) for (const [long, way] of [[0.1, 0], [0.2, 1.6], [0.3, 3.1], [0.316, 4.5]]) for (const plain of [false, true]) {
    const gap = [Math.cos(way) * long, Math.sin(way) * long], { roads, ways } = bend(turn, how, {}, {}, gap), stub = piece(1, 4, [X, Z, X + gap[0], Z + gap[1]]);
    const at = above([buildRoads(tileOf([roads[0], stub, roads[1]]), flat, 2, [], plain).mesh, -X, -Z]);
    inRoad(ways, [3.5, 3.5], (x, z) => assert.ok(ASPHALT.has(at(x, z)[0]?.[1]), `${name(turn, how)}, ${long} m between: at ${x.toFixed(1)}, ${z.toFixed(1)}`), { miss: 0.4 });
  }
  // One of them ends in a junction: its surface reaches the street behind it, and there is no kerb in the middle. Also where the side road is as
  // short, so that both end at the same spot, whichever of them comes first on the map
  const [u, v] = bend(0).ways, far = (way, d) => [X + way[0] * d, Z + way[1] * d], cross = [-u[1], u[0]], node = far(v, 0.2);
  const street = [piece(1, 2, [X, Z, ...far(u, 30)]), piece(1, 4, [X, Z, ...node], { tb: 5 }), piece(4, 5, [...node, ...far(v, 30)], { ta: 5 })];
  for (const long of [30, 0.4]) for (const side of [-1, 1]) for (const first of [false, true]) {
    const other = piece(4, 6, [...node, node[0] + cross[0] * side * long, node[1] + cross[1] * side * long], { ta: 5, width: 4.8 });
    const at = above([buildRoads(tileOf(first ? [other, ...street] : [...street, other]), flat, 2, []).mesh, -X, -Z]);
    for (let s = -6; s < 6; s += 0.2) for (let d = -3.4; d < 3.4; d += 0.2) {
      assert.ok(ASPHALT.has(at(u[0] * s + cross[0] * d, u[1] * s + cross[1] * d)[0]?.[1]), `a side road of ${long} m${first ? ', first on the map' : ''}: ${s.toFixed(1)} m along, ${d.toFixed(1)} m beside`);
    }
  }
});

test('beside a piece that is too short to go around the bend nothing of the road is missing', () => {
  for (const turn of TURNS) for (const how of [0, 1, 2, 3]) for (const plain of [false, true]) {
    // One that ends after half a metre, and one that stays back so far for a junction that only 0.6 m of it are left
    for (const [short, drawn] of [[{ long: 0.5 }, 0.5], [{ long: 6.6, [how & 2 ? 'ta' : 'tb']: 7 }, 0.6]]) {
      const { roads, ways } = bend(turn, how, {}, short), at = above([buildRoads(tileOf(roads), flat, 2, [], plain).mesh, -X, -Z]);
      const paved = (x, z) => assert.ok(at(x, z).some(([, kind]) => ASPHALT.has(kind)), `${name(turn, how, plain ? ', weak' : '')}, a piece of ${short.long} m: at ${x.toFixed(1)}, ${z.toFixed(1)} from the middle`);
      // All that the two cover if they end square, and the corner between them
      ways.forEach(([wx, wz], k) => {
        for (let s = 0.02; s < (k ? drawn : 6); s += 0.16) for (let d = -3.44; d < 3.45; d += 0.172) paved(wx * s - wz * d, wz * s + wx * d);
      });
      inRoad(ways, [3.5, 3.5], (x, z) => ways.every((way) => along(way, x, z) <= 0) && paved(x, z));
    }
  }
});

test('only where exactly two pieces meet and none stays back, a street goes on', () => {
  const meet = (roads) => joints(roads, [], (e) => e).meets.get(roads[0]), { roads, ways } = bend(30), other = piece(1, 7, [X, Z, X, Z + 20]), here = meet(roads);
  assert.deepEqual([here.before, here.after, here.sharp], [roads[1], null, []], 'it goes on at its start, and ends at its end');
  assert.ok(Math.hypot(here.from[0] + ways[1][0], here.from[1] + ways[1][1]) < 1e-3, 'the other one comes to its start');
  // At the inside of this bend the slant ends 0.94 m away from the end of the pieces
  for (const [long, tight] of [[0.9, true], [1, false]]) assert.equal(meet(bend(30, 0, {}, { long }).roads).tight[0], tight, `a piece of ${long} m`);
  const [x, z] = bend(30, 0, {}, { long: 0.9 }).roads[1].pts.slice(2);
  assert.equal(meet([...bend(30, 0, {}, { long: 0.9 }).roads, piece(3, 7, [x, z, x - 20, z])]).tight[0], false, 'the street goes on behind the short piece');
  for (const [what, some] of [['three of them are a junction', [...roads, other]], ['one stays back', [roads[0], { ...roads[1], ta: 4 }]], ['this one stays back', [{ ...roads[0], ta: 4 }, roads[1]]]]) assert.equal(meet(some), undefined, what);
  assert.equal(meet(roads.map((e) => ({ ...e, cls: ROAD.path, a: -1, b: -1 }))).before.cls, ROAD.path, 'footpaths have no nodes, but go on where another one ends at the same place');
});

test('no tree and no grass grows in the corner, or where a street gets narrow', () => {
  const wood = { kind: AREA.forest, rings: [Float32Array.from([1, 1, 999, 1, 999, 999, 1, 999])] };
  // Many bends side by side, 40 m apart
  const roads = [], spots = [];
  for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) {
    const { roads: two, ways } = bend(TURNS[(i * 20 + j) % TURNS.length], j % 4, { width: j % 3 ? 7 : 14, long: 16 }, { width: 7, long: 16 }), dx = 60 + i * 45 - X, dz = 60 + j * 45 - Z, k = 1000 + (i * 20 + j) * 10;
    for (const e of two) roads.push({ ...e, a: e.a + k, b: e.b + k, pts: e.pts.map((v, n) => v + (n % 2 ? dz : dx)) });
    spots.push([X + dx, Z + dz, ways, two.map((e) => e.width / 2)]);
  }
  const share = {}, tile = tileOf(roads, { areas: [wood] }), [leafy, palms] = plantTrees(tile, flat, 2, 1, null, share), at = above([buildRoads(tile, flat, 2, []).mesh, 0, 0]);
  let trees = 0;
  for (const list of [leafy, palms]) for (let i = 0; i < list.length; i += 6, trees++) assert.ok(!at(list[i], list[i + 2]).some(([, kind]) => ASPHALT.has(kind)), `a tree stands in the street at ${list[i].toFixed(1)}, ${list[i + 2].toFixed(1)}`);
  assert.ok(trees > 3000, `${trees} trees`);
  // Grass grows on squares of 2 m that are free
  for (const [x0, z0, ways, halves] of spots) inRoad(ways, halves, (x, z) => {
    const i = Math.floor((z0 + z) / 2) * 500 + Math.floor((x0 + x) / 2);
    assert.equal(share.free[i * 4 + 2] > 250, false, `grass at ${(x0 + x).toFixed(1)}, ${(z0 + z).toFixed(1)}`);
  }, { miss: 0.5 });
});

// ---------- the city ----------

// Bukit Bintang, Pudu, Kampung Baru and Jalan Ipoh, with the places where the owner saw the gaps
const SEEN = [[239, 1223], [-1506, 906], [-1349, -638]], tiles = await Promise.all([-2, -1, 0].flatMap((tx) => [-1, 0, 1].map((tz) => cityTile(tx, tz))));

test('no ground shows in the bends of the real city', () => {
  // Every place where exactly two pieces meet and none stays back, with the directions in which they lead away
  const nodes = new Map(), bends = [];
  for (const t of tiles) for (const e of t.roads) if (e.cls <= ROAD.service) for (const [node, back, i, step] of [[e.a, e.ta, 0, 1], [e.b, e.tb, e.n - 1, -1]]) {
    const x = e.pts[i * 2], z = e.pts[i * 2 + 1], dx = e.pts[(i + step) * 2] - x, dz = e.pts[(i + step) * 2 + 1] - z, l = Math.hypot(dx, dz);
    if (!nodes.has(node)) nodes.set(node, []);
    nodes.get(node).push({ x: x + t.ox, z: z + t.oz, way: [dx / l, dz / l], half: e.width / 2, back, stub: l < 0.7, high: e.lift ? e.lift[i] : 0 });
  }
  const rim = (v) => Math.abs(v % TILE) < 1; // the neighbour may not be here
  for (const [p, q, more] of nodes.values()) if (q && !more && !p.back && !q.back && !p.stub && !q.stub && !(rim(p.x) && (p.x < -1999 || p.x > 999)) && !(rim(p.z) && (p.z < -999 || p.z > 1999))) bends.push([p, q]);
  for (const plain of [false, true]) {
    const at = above(...tiles.map((t) => [buildRoads(t, terrain, 2, null, plain).mesh, t.ox, t.oz])), open = [];
    let turns = 0;
    for (const [p, q] of bends) {
      const turn = Math.acos(Math.max(-1, Math.min(1, -along(p.way, ...q.way)))) * 57.29578, half = Math.min(p.half, q.half), level = p.high > 0.02 && terrain.at(p.x, p.z) + p.high; // a raised road is level across, others follow the ground
      let bare = 0;
      if (turn > 3) turns++;
      inRoad([p.way, q.way], [half, half], (x, z) => {
        if (along(p.way, x, z) <= 0 && along(q.way, x, z) <= 0 && !at(p.x + x, p.z + z).some(([h, kind]) => ASPHALT.has(kind) && Math.abs(h - (level || terrain.at(p.x + x, p.z + z))) < 1.6)) bare++;
      }, { far: half * 1.9, step: half / 7.3 });
      if (bare) open.push(`${p.x.toFixed(0)}, ${p.z.toFixed(0)} (${turn.toFixed(0)}°)`);
    }
    assert.ok(bends.length > 900 && turns > 350, `${bends.length} places, ${turns} of them with a turn`);
    for (const [x, z] of SEEN) assert.ok(bends.some(([p]) => Math.hypot(p.x - x, p.z - z) < 3), `${x}, ${z} was looked at`);
    assert.equal(open.length, 0, `ground in the road${plain ? ' on weak devices' : ''} at ${open.length} of ${bends.length} places, such as ${open.slice(0, 5).join(' | ')}`);
  }
});
