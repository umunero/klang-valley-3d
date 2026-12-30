// Pavements and kerbs begin and end exactly where the asphalt of another road does. They do not lie on it, no two of them lie on each other, and between two
// roads that are too close for a pavement there is asphalt. See docs/handover/pavements.md and src/world/pavements.js. Run: npm test -- tests/pavements.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { BUKITBINTANG, onCrossing } from '../shared/crossing.js';
import { AISLE, COVERED, LINK, ONEWAY, ROAD } from '../shared/kinds.js';
import { lengths } from '../src/world/junctions.js';
import { SURFACE, buildRoads, pavementWidth, widthsOf } from '../src/world/roads.js';
import { KERB } from '../src/world/walls.js';
import { above, cityTile, crossings, flat, piece, terrain, tileOf } from './streets.js';

const X = 500, Z = 500;
const MISS = 0.05; // metres: a pavement goes 2 cm below the edge of the asphalt, so the places this far around have to be the same
const HIGH = 0.1; // metres: so much it may be too high or too low beside a slanted fold of the ground
const road = (kind) => kind === SURFACE.road || kind === SURFACE.junction, paved = (kind) => kind === SURFACE.pavement || kind === SURFACE.kerb;
const build = (roads, { ground = flat, weak = false, ...more } = {}) => buildRoads(tileOf(roads, more), ground, 2, null, weak);
const places = (list) => list.map(([x, z]) => `${x.toFixed(1)}, ${z.toFixed(1)}`).slice(0, 12).join('; ');

// The place so many metres from the middle, in a direction in degrees: 0 is east, 90 south
const out = (turn, metres, x = X, z = Z) => [x + Math.cos(turn / 57.29578) * metres, z + Math.sin(turn / 57.29578) * metres];
// A street from west to east, and another road that leaves it in the middle in this direction
const three = (turn, more, street) => [piece(1, 2, [X, Z, X + 60, Z], { ta: 3.5, ...street }), piece(3, 1, [X - 60, Z, X, Z], { tb: 3.5, ...street }), piece(1, 4, [X, Z, ...out(turn, 60)], { ta: 3.5, ...more })];

// Walks along the pavements and kerbs of these roads as the map knows them, and asks at some places across each of them what lies there. Gives the places
// where it lies on a road, where it is missing though there is room, where two lie on each other, and where it is not as high as a kerb above the ground
function faults(roads, at, { ox = 0, oz = 0, step = 0.25, ground = flat, weak = false, leave = () => false, wide = pavementWidth } = {}) {
  const found = { on: [], missing: [], twice: [], high: [], metres: 0 };
  const around = [[MISS, 0], [-MISS, 0], [0, MISS], [0, -MISS]], count = (x, z, is, y = ground.at(x, z)) => at(x, z).filter(([top, kind]) => is(kind) && top > y - 0.1 && top < y + 1.6).length; // without bridges
  const lies = (x, z) => count(x, z, road, ground.at(x, z) + 0.095); // the asphalt that only closes a gap is a little below the ground, and goes on below its neighbours
  for (const e of roads) for (const side of [-1, 1]) {
    const w = wide(e, side), { total, ta, tb } = lengths(e), way = (i) => [e.pts[i * 2 - 2] + ox, e.pts[i * 2 - 1] + oz, e.pts[i * 2] - e.pts[i * 2 - 2], e.pts[i * 2 + 1] - e.pts[i * 2 - 1]];
    if (!w || e.flags & AISLE || (weak && w < 1)) continue;
    for (let i = 1, run = 0; i < e.n; i++) {
      const [ax, az, dx, dz] = way(i), l = Math.hypot(dx, dz);
      for (let d = Math.max(step / 2, ta - run); d < Math.min(l, total - tb - run); d += step) {
        if (e.lift && e.lift[i - 1] + ((e.lift[i] - e.lift[i - 1]) * d) / l > 0.1) continue;
        found.metres += step;
        for (const c of w < 1 ? [w / 2] : weak ? [0.4, 1.2, 2] : [0.12, 1.2, 2.28]) { // weak devices draw simpler roads, a few centimetres beside those of the map
          const far = e.width / 2 + c, x = ax + (dx * d - dz * side * far) / l, z = az + (dz * d + dx * side * far) / l;
          // In a bend it may lie in another part of the same road
          const own = Array.from({ length: e.n - 1 }, (_, k) => k + 1).some((k) => {
            const [px, pz, qx, qz] = way(k), t = Math.max(0, Math.min(1, ((x - px) * qx + (z - pz) * qz) / (qx * qx + qz * qz || 1)));
            return k !== i && Math.hypot(px + qx * t - x, pz + qz * t - z) < far - 0.03;
          });
          if (own || leave(x, z)) continue;
          const asphalt = count(x, z, road), many = count(x, z, paved), y = ground.at(x, z);
          if (many > 1 && around.every(([u, v]) => count(x + u, z + v, paved) > 1)) found.twice.push([x, z]);
          if (asphalt && many && around.every(([u, v]) => lies(x + u, z + v))) found.on.push([x, z]);
          if (!asphalt && !many && around.every(([u, v]) => !count(x + u, z + v, road))) found.missing.push([x, z]);
          for (const [top, kind] of at(x, z)) if (paved(kind) && Math.abs(top - y - KERB) > HIGH) found.high.push([x, z]);
        }
      }
      run += l;
    }
  }
  return found;
}
function fine(roads, at, what, more) {
  const { on, missing, twice, high, metres } = faults(roads, at, more);
  assert.ok(metres > 20, `${what}: there is nothing to look at`);
  assert.equal(places(on), '', `${what}: a pavement lies on a road`);
  assert.equal(places(missing), '', `${what}: a pavement is missing though there is room`);
  assert.equal(places(twice), '', `${what}: two pavements lie on each other`);
  assert.equal(places(high), '', `${what}: a pavement is not ${KERB} m above the ground`);
}

// The edges of pavements where one would look through below them: nothing goes on there, and no side stands there
function lidless({ pos, idx, dir, a }, at) {
  const tops = [], sides = new Map(), shared = new Map(), cell = (x, z) => Math.floor(x / 5) * 65536 + Math.floor(z / 5), open = [];
  const name = (p, q) => [p, q].map(([x, , z]) => `${Math.round(x * 200)},${Math.round(z * 200)}`).sort().join(' ');
  for (let i = 0; i < idx.length; i += 3) {
    const v = [idx[i], idx[i + 1], idx[i + 2]], p = v.map((k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]]);
    if (!paved((a[v[0] * 4 + 3] & 0xffff) >> 8)) continue;
    if (dir[v[0] * 4 + 1] > 100) {
      tops.push(p);
      p.forEach((q, k) => shared.set(name(q, p[(k + 1) % 3]), (shared.get(name(q, p[(k + 1) % 3])) ?? 0) + 1));
      continue;
    }
    const [q, r] = [[0, 1], [1, 2], [2, 0]].map(([m, n]) => [p[m], p[n]]).sort((m, n) => Math.hypot(n[0][0] - n[1][0], n[0][2] - n[1][2]) - Math.hypot(m[0][0] - m[1][0], m[0][2] - m[1][2]))[0];
    for (let x = Math.floor((Math.min(q[0], r[0]) - 0.1) / 5); x <= (Math.max(q[0], r[0]) + 0.1) / 5; x++) for (let z = Math.floor((Math.min(q[2], r[2]) - 0.1) / 5); z <= (Math.max(q[2], r[2]) + 0.1) / 5; z++) {
      (sides.get(x * 65536 + z) ?? sides.set(x * 65536 + z, []).get(x * 65536 + z)).push([q, r]);
    }
  }
  const stands = (x, z) => (sides.get(cell(x, z)) ?? []).some(([p, q]) => {
    const dx = q[0] - p[0], dz = q[2] - p[2], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(p[0] + dx * t - x, p[2] + dz * t - z) < 0.03;
  });
  for (const p of tops) p.forEach((b, k) => {
    const c = p[(k + 1) % 3], o = p[(k + 2) % 3], dx = c[0] - b[0], dz = c[2] - b[2], l = Math.hypot(dx, dz), s = (o[0] - b[0]) * dz - (o[2] - b[2]) * dx > 0 ? -1 : 1;
    if (l < 0.12 || shared.get(name(b, c)) > 1) return; // or it is an inner line
    const places = [0.1, 0.3, 0.5, 0.7, 0.9].map((t) => [b[0] + dx * t, b[2] + dz * t]);
    const bad = places.filter(([x, z]) => !stands(x, z) && !at(x + ((dz * s) / l) * 0.015, z - ((dx * s) / l) * 0.015).some(([, kind]) => paved(kind) || kind === SURFACE.made)); // made: the slabs behind a kerb of a crossing that was measured
    if (bad.length * l * 0.2 > 0.2) open.push(bad[0]);
  });
  return open;
}

test('at a junction a pavement reaches the other road and does not lie on it, at every angle', () => {
  const others = [{ width: 4.8, cls: ROAD.service }, { width: 7 }, { width: 5, cls: ROAD.street }, { width: 13.4, ta: 3.5, flags: ONEWAY }, { width: 3.4, cls: ROAD.primary, flags: LINK | ONEWAY }];
  for (const turn of [12, 25, 40, 65, 90, 115, 140, 160]) for (const other of others) for (const weak of [false, true]) {
    const long = other.width > 7 ? { ta: 6.7 } : {}, roads = three(turn, other, long).map((e) => (e.b === 1 && long.ta ? { ...e, ta: 0, tb: 6.7 } : e));
    const what = `a road of class ${other.cls ?? ROAD.tertiary}, ${other.width} m wide, at ${turn}°${weak ? ', weak devices' : ''}`, { mesh } = build(roads, { weak }), at = above([mesh, 0, 0]);
    fine(roads, at, what, { weak });
    if (!weak) assert.equal(places(lidless(mesh, at)), '', `${what}: one looks through below a pavement`);
  }
});

test('a road that lies across a pavement between two points of the map cuts it there, and only there', () => {
  const street = piece(1, 2, [X - 60, Z, X + 60, Z]);
  for (const [what, other] of [
    ['a slip road that comes closer', piece(8, 9, [X - 40, Z + 16, X + 30, Z + 5.2], { width: 4, cls: ROAD.primary, flags: LINK | ONEWAY })], ['a service road across it', piece(8, 9, [...out(70, -30), ...out(70, 30)], { width: 4.8, cls: ROAD.service })],
    ['a street with pavements that ends there', piece(8, 9, [X + 5, Z + 40, X, Z + 5])], ['one that begins behind the pavement', piece(8, 9, [X + 5, Z + 40, X, Z + 7], { cls: ROAD.service })],
  ]) for (const weak of [false, true]) {
    const roads = [street, other], { mesh, pavements } = build(roads, { weak }), at = above([mesh, 0, 0]);
    fine(roads, at, what, { weak });
    if (!weak) assert.equal(places(lidless(mesh, at)), '', `${what}: one looks through below a pavement`);
    for (const x of [-55, 55]) assert.ok(paved(at(X + x, Z + 4.7)[0]?.[1]), `${what}: far away from it the pavement goes on`);
    // One stands on all that is drawn, kerb stones as well, and on nothing else
    const size = ([ax, az, bx, bz, cx, cz, dx, dz]) => Math.abs((cx - ax) * (dz - bz) - (cz - az) * (dx - bx)) / 2, { pos, idx, dir, a } = mesh;
    let walked = 0, drawn = 0;
    for (let i = 0; i < pavements.length; i += 8) walked += size(pavements.slice(i, i + 8));
    for (let i = 0; i < idx.length; i += 3) if (dir[idx[i] * 4 + 1] > 100 && paved((a[idx[i] * 4 + 3] & 0xffff) >> 8)) drawn += size([0, 1, 2, 2].flatMap((k) => [pos[idx[i + k] * 3], pos[idx[i + k] * 3 + 2]]));
    assert.ok(drawn > 400 && Math.abs(walked - drawn) < drawn * 0.001, `${what}: ${drawn.toFixed(1)} m² are drawn, and one can walk on ${walked.toFixed(1)}`);
  }
  // A footpath is no road: it lies below the pavement, also where it has a sharp bend
  const roads = [street, piece(-1, -1, [X, Z + 20, X + 1, Z + 4.6, X + 4, Z + 20], { cls: ROAD.path, width: 2.2 })];
  fine(roads, above([build(roads).mesh, 0, 0]), 'a footpath with a sharp bend');
});

// The last place along such a gap once lay a hair beyond the end of its road, by rounding, and two points were no numbers. Nobody saw it, because other asphalt lies above
test('the asphalt between two roads has no holes: all its points are numbers', async () => {
  for (const [x, z, weak, where] of [[0, 7, false, 'near 21, 7446'], [2, 19, true, 'near 2045, 19702, for weak devices']]) {
    const { mesh } = buildRoads(await cityTile(x, z), terrain, 2, null, weak);
    assert.ok(mesh.pos.length > 1000 && mesh.pos.every(Number.isFinite), where);
  }
});

// The material paints a kerb black and white where its third number, how wide the pavement is, is more than 1 m
test('kerbs are black and white only towards the road, behind the pavement they are plain', () => {
  for (const turn of [60, 90, 140]) {
    const roads = three(turn), { mesh: { pos, dir, a } } = build(roads), seen = { painted: 0, plain: 0 };
    const away = (x, z) => Math.min(...roads.map(({ pts: [ax, az, bx, bz], width }) => {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(ax + dx * t - x, az + dz * t - z) - width / 2;
    }));
    for (let i = 0; i < a.length / 4; i++) {
      const x = pos[i * 3], z = pos[i * 3 + 2], [u, v] = [dir[i * 4], dir[i * 4 + 2]].map((n) => (n / Math.hypot(dir[i * 4], dir[i * 4 + 2])) * 0.5), nearer = away(x, z) - away(x + u, z + v);
      if ((a[i * 4 + 3] & 0xffff) >> 8 !== SURFACE.kerb || Math.abs(nearer) < 0.49) continue; // not along a road: there a pavement stops
      const how = a[i * 4 + 2] > 100 ? 'painted' : 'plain';
      assert.equal(how, nearer > 0 ? 'painted' : 'plain', `at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      seen[how]++;
    }
    assert.ok(seen.painted > 20 && seen.plain > 20, `${turn}°: ${JSON.stringify(seen)}`);
  }
});

test('between two roads side by side the pavement fills the room, and asphalt where there is too little', () => {
  const across = (gap, { ways = ONEWAY, back = 0, weak = false } = {}) => { // what lies between two roads that are so far apart, from the first one to the second one
    const roads = [piece(1, 2, [X - 40, Z, X + 40, Z], { flags: ways }), piece(...(back ? [4, 3, [X + 40, Z + 7 + gap, X - 40, Z + 7 + gap]] : [3, 4, [X - 40, Z + 7 + gap, X + 40, Z + 7 + gap]]), { flags: ways })], at = above([build(roads, { weak }).mesh, 0, 0]);
    return Array.from({ length: 9 }, (_, i) => at(X + 3, Z + 3.5 + gap * (0.1 + i * 0.1))[0]?.[1]);
  };
  for (const weak of [false, true]) {
    for (const gap of [0.06, 0.12, 0.2]) for (const how of [{ ways: 0 }, { back: 1 }, {}]) assert.ok(across(gap, { weak, ...how }).every((kind) => kind === SURFACE.junction), `${gap} m apart there is only asphalt`);
    for (const gap of [0.3, 1, 2.3, 3.5, 4.7]) assert.ok(across(gap, { ways: 0, weak }).every((kind) => kind === SURFACE.pavement), `${gap} m apart there is only pavement`);
  }
  // Two directions of one street: between them each has a kerb. Weak devices draw no kerbs, there asphalt closes what is so narrow, or it would be a thin line of grass
  assert.ok(across(0.4, { back: 1 }).every((kind) => kind === SURFACE.kerb) && across(0.4, { back: 1, weak: true }).every((kind) => kind === SURFACE.junction));
  assert.ok(across(3, { back: 1 })[4] === undefined && across(3, { back: 1, weak: true }).every((kind) => kind === undefined), '3 m apart there is grass');
  // They come closer and closer: the pavement gets narrow, and no ground shows up to the end
  for (const weak of [false, true]) {
    const roads = [piece(1, 2, [X - 40, Z, X + 40, Z]), piece(3, 4, [X - 40, Z + 7, X + 40, Z + 13])], at = above([build(roads, { weak }).mesh, 0, 0]);
    fine(roads, at, 'two roads that part', { weak });
    for (let x = -39; x < 39; x += 0.5) {
      const room = 3 * (1 + x / 40) - 0.01, kind = at(X + x, Z + 3.5 + Math.min(room / 2, 1.2))[0]?.[1];
      if (room > 0.3) assert.equal(kind, SURFACE.pavement, `where there are ${room.toFixed(2)} m of room`);
      else if (room > 0.06) assert.ok(road(kind) || paved(kind), `where there are only ${room.toFixed(2)} m of room`);
    }
  }
});

test('a pavement also ends at a road of the tile next to it, and both tiles agree', () => {
  // The border is at x = 1000. The other road comes across it and gets on the pavement of the first one
  const street = piece(1, 2, [992, 420, 994, 580]), move = (e, by) => ({ ...e, pts: e.pts.map((v, i) => (i % 2 ? v : v + by)) });
  for (const [what, other] of [['a service road', { cls: ROAD.service, width: 4.8 }], ['a street with pavements', {}], ['a smaller street with kerbs', { cls: ROAD.street, width: 5 }]]) for (const weak of [false, true]) {
    const next = piece(8, 9, [1020, 430, 1000.5, 520, 1010, 580], other), roads = [street, next];
    const near = build([street], { weak, beyond: { roads: [next], buildings: [] } }), far = build([move(next, -1000)], { weak, tx: 1, ox: 1000, beyond: { roads: [move(street, -1000)], buildings: [] } });
    fine(roads, above([near.mesh, 0, 0], [far.mesh, 1000, 0]), `${what} in the next tile`, { weak });
  }
  // Right behind the border a junction: a road to the north, and one to the south that is level or climbs
  for (const up of [0, 4]) for (const weak of [false, true]) {
    const wide = { cls: ROAD.motorway, flags: LINK | ONEWAY, width: 9.6 }, west = piece(1, 2, [1000, 500, 930, 500], { tb: 0 });
    const roads = [piece(5, 1, [1000.8, 500, 1000, 500], { ta: 4.8 }), piece(6, 5, [1000.8, 440, 1000.8, 500], { ...wide, tb: 4.8 }), piece(5, 7, [1000.8, 500, 1000.8, 540], { ...wide, ta: 4.8, lift: up ? Float32Array.from([0, up]) : null })];
    const near = build([west], { weak, beyond: { roads, buildings: [] } }), far = build(roads.map((e) => move(e, -1000)), { weak, tx: 1, ox: 1000, beyond: { roads: [move(west, -1000)], buildings: [] } });
    fine([west], above([near.mesh, 0, 0], [far.mesh, 1000, 0]), `a junction in the next tile, one of its roads ${up} m high`, { weak });
  }
});

test('beside a ramp the pavement ends where the road leaves the ground, and it follows the folds of the ground', () => {
  const ramp = piece(1, 2, [X - 40, Z + 3, X, Z + 3, X + 40, Z + 3], { lift: Float32Array.from([0, 0, 4]) }), at = above([build([ramp]).mesh, 0, 0]); // 0.1 m high after 1 m
  for (const z of [-4.7, 4.7]) {
    for (let x = -39; x < 0.9; x += 0.5) assert.ok(at(X + x, Z + 3 + z).some(([, kind]) => paved(kind)), `${x} m from the foot of the ramp there is a pavement`);
    for (let x = 1.1; x < 39; x += 0.5) assert.ok(!at(X + x, Z + 3 + z).some(([, kind]) => paved(kind)), `${x} m up the ramp there is none`);
  }
  // It is folded along x, along z and slanted, and all three folds go through the middle
  for (const [k, far] of [(x) => x, (x, z) => z, (x, z) => (x + z) * 0.7].entries()) for (const turn of [30, 90, 150]) {
    const ground = { at: (x, z) => Math.abs(far(x - X, z - Z)) * 0.05 }, roads = three(turn, { width: 4.8, cls: ROAD.service }).map((e) => ({ ...e, pts: e.pts.map((v, i) => v + (i % 2 ? 1.3 : 2.1)) }));
    fine(roads, above([build(roads, { ground }).mesh, 0, 0]), `fold ${k}, a road at ${turn}°`, { ground });
  }
});

test('a pavement goes on over a parking lane with a roof, that one is in a house, and ends at all others', () => {
  for (const [flags, on] of [[AISLE | COVERED, true], [AISLE, false], [COVERED, false], [0, false]]) for (const weak of [false, true]) {
    const roads = three(90, { width: 4.8, cls: ROAD.service, flags }), at = above([build(roads, { weak }).mesh, 0, 0]);
    for (let x = -20; x <= 20; x += 0.25) for (const c of [0.1, 1.2, 2.3]) {
      const lane = Math.abs(x) < 2.3, kinds = at(X + x, Z + 3.5 + c).map(([, kind]) => kind);
      if (Math.abs(Math.abs(x) - 2.4) < 0.1) continue;
      assert.equal(kinds.some(paved), on || !lane, `flags ${flags}${weak ? ', weak devices' : ''}: ${x} m from the middle of the lane, ${c} m from the street`);
    }
  }
});

test('in the city pavements reach the other road, do not lie on it, and have a side wherever they end', async (t) => {
  const near = [];
  for (const tx of [-1, 0]) for (const tz of [-1, 0, 1]) near.push(await cityTile(tx, tz));
  const lanes = near.flatMap(({ roads, ox, oz }) => roads.filter((e) => e.flags & AISLE && e.flags & COVERED).flatMap((e) => Array.from({ length: e.n - 1 }, (_, i) => [0, 1, 2, 3].map((k) => e.pts[i * 2 + k] + (k % 2 ? oz : ox)))));
  const housed = (x, z) => lanes.some(([ax, az, bx, bz]) => { // on a parking lane with a roof they lie on purpose
    const dx = bx - ax, dz = bz - az, s = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(ax + dx * s - x, az + dz * s - z) < 6;
  });
  const rim = (x, z) => x < -990 || x > 990 || z < -990 || z > 1990 || housed(x, z); // behind the rim the tiles are not made here
  const crossed = crossings(near, 0.3); // in the middle of a street there is no kerb where people cross, see crossings.test.js. In front of McDonald's at Bukit Bintang no kerb is that of the map
  for (const weak of [false, true]) {
    const made = near.map((tile) => buildRoads(tile, terrain, 2, null, weak).mesh), at = above(...made.map((mesh, i) => [mesh, near[i].ox, near[i].oz])), sum = { on: [], missing: [], twice: [], high: [], metres: 0 };
    for (const { roads, beyond, ox, oz } of near) {
      const some = faults(roads, at, { ox, oz, step: 0.5, ground: terrain, weak, leave: (x, z) => rim(x, z) || crossed(x, z) || onCrossing(BUKITBINTANG, x, z), wide: widthsOf([...roads, ...beyond.roads]) });
      for (const k of ['on', 'missing', 'twice', 'high']) sum[k].push(...some[k]);
      sum.metres += some.metres;
    }
    const at0 = made.map((mesh) => above([mesh, 0, 0])), open = weak ? [] : made.flatMap((mesh, i) => lidless(mesh, at0[i]).filter(([x, z]) => x > 12 && x < 988 && z > 12 && z < 988).map(([x, z]) => [x + near[i].ox, z + near[i].oz]));
    t.diagnostic(`${weak ? 'weak devices: ' : ''}${sum.metres.toFixed(0)} m of pavements and kerbs. Places on a road: ${sum.on.length}, missing: ${sum.missing.length}, two on each other: ${sum.twice.length}, not on the ground: ${sum.high.length}, edges without a side: ${open.length}`);
    assert.ok(sum.metres > (weak ? 30000 : 60000));
    assert.ok(sum.on.length < 6, `on a road at ${places(sum.on)}`);
    assert.ok(sum.missing.length < 65, `missing at ${places(sum.missing)}`); // narrow wedges in sharp bends, and loose bits of a kerb beside a zebra crossing
    assert.ok(sum.twice.length < 6, `two on each other at ${places(sum.twice)}`);
    assert.ok(sum.high.length < 200, `not on the ground at ${places(sum.high)}`); // folds of the ground below a long piece, it was so before too
    assert.ok(open.length < 8, `without a side at ${places(open)}`); // where two pieces of a kerb meet right at the edge of a zebra crossing, for example
  }
});

test('a tile looks the same whichever one was made before it, and stays as it is when the next one is made', async () => {
  const [one, two] = [await cityTile(0, -1), await cityTile(-1, 1)], make = (tile) => buildRoads(tile, terrain, 2, null), first = make(one), kept = structuredClone(first);
  make(two);
  assert.deepEqual(first, kept);
  assert.deepEqual(make(one), kept);
});
