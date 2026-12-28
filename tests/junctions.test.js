// Where three or more roads meet, each of them stays back from the middle, and between their ends lies the surface of the junction. All roads go on
// over it: no ground shows, no kerb and no tree stands there, and a raised one has a floor and rails. See docs/handover/junctions.md and
// src/world/junctions.js. Run: npm test -- tests/junctions.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { AREA, ROAD } from '../shared/kinds.js';
import { LEAST, STUB } from '../src/world/joints.js';
import { plantTrees } from '../src/world/plants.js';
import { SURFACE, buildRoads } from '../src/world/roads.js';
import { Solids } from '../src/world/solids.js';
import { indexWalls } from '../src/world/walls.js';
import { ASPHALT, above, cityTile, flat, piece, terrain, tileOf } from './streets.js';

const X = 502, Z = 499, HIGH = 6; // here the roads meet, close to three creases of the ground
const WAYS = [ // in degrees, seen from the middle
  [0, 180, 90], [0, 180, 40], [0, 180, 20], [0, 180, 8], [0, 160, 200], [0, 200, 100], [0, 120, 240], [0, 30, 60], [0, 5, 180], [0, 90, 135], [0, 140, 150, 160],
  [0, 90, 180, 270], [0, 15, 180, 195], [0, 60, 170, 260], [0, 72, 144, 216, 288],
];
const WIDTHS = [[7, 7, 7, 7, 7], [14, 7, 4.8, 7, 7], [4.8, 14, 14, 7, 4.8], [7, 4.8, 13.4, 16.8, 3.4]];

// Roads that meet at a place in node 1. They stay back as on the map: the widest one by half of the next, all others by half of the widest.
// flip: which of them end there, one bit each, instead of beginning there. more: for each of them, long: 30 m if nothing else is said
function meet(ways, widths, { flip = 0, more = [], x = X, z = Z, node = 1 } = {}) {
  const halves = ways.map((_, k) => widths[k] / 2), [first, second] = [...halves].sort((p, q) => q - p);
  return ways.map((turn, k) => {
    const { long = 30, ...rest } = more[k] ?? {}, a = 0.4 + turn / 57.29578, far = [x + Math.cos(a) * long, z + Math.sin(a) * long], back = Math.max(1.5, halves[k] === first ? second : first);
    const e = flip >> k & 1 ? piece(node + k + 1, node, [...far, x, z], { width: widths[k], tb: back, ...rest }) : piece(node, node + k + 1, [x, z, ...far], { width: widths[k], ta: back, ...rest });
    return { e, end: flip >> k & 1 };
  });
}
const from = (x, z) => `${(x - X).toFixed(1)}, ${(z - Z).toFixed(1)} from the middle`;
const say = (ways, widths, plain) => `roads at ${ways.join('°, ')}°, ${widths.slice(0, ways.length).join(', ')} m wide${plain ? ', on weak devices' : ''}`;

const lengthOf = (e) => {
  let l = 0;
  for (let i = 1; i < e.n; i++) l += Math.hypot(e.pts[i * 2] - e.pts[i * 2 - 2], e.pts[i * 2 + 1] - e.pts[i * 2 - 1]);
  return l;
};
// So far a road really stays back: LEAST metres of it are left
function backOf({ e, end }) {
  const total = lengthOf(e), all = e.ta + e.tb, k = all > total - LEAST ? Math.max(0, total - LEAST) / all : 1;
  return (end ? e.tb : e.ta) * k;
}
// The place d metres along a road from the end that lies in the junction, and its direction there: [x, z, dx, dz]
function walk({ e, end }, d) {
  let last = null;
  for (let i = 1, rest = d; i < e.n; i++) {
    const at = (end ? e.n - 1 - i : i) * 2, from = end ? at + 2 : at - 2, x = e.pts[from], z = e.pts[from + 1], l = Math.hypot(e.pts[at] - x, e.pts[at + 1] - z);
    if (l < 1e-6) continue;
    const dx = (e.pts[at] - x) / l, dz = (e.pts[at + 1] - z) / l;
    last = [x + dx * Math.min(rest, l), z + dz * Math.min(rest, l), dx, dz];
    if (rest <= l) break;
    rest -= l;
  }
  return last;
}

// Calls each(x, z, how) for places in a junction that belong to its roads, `miss` metres from their edges on. Each road goes on to the middle. If the one
// that goes on from it most nearly straight is narrower, it gets narrow on the way, from `late` on: 0 all the way, 0.5 before it is half way. At the
// outside of a bend the two share their corner.
function inJunction(arms, each, miss = 0.15, step = 0.31, late = 0) {
  const list = arms.map((arm) => {
    const back = backOf(arm), [x, z] = walk(arm, 0), [px, pz] = walk(arm, Math.max(0.5, Math.min(2, back))), l = Math.hypot(px - x, pz - z);
    return { arm, back, half: arm.e.width / 2, way: [(px - x) / l, (pz - z) / l] };
  }).sort((p, q) => Math.atan2(p.way[1], p.way[0]) - Math.atan2(q.way[1], q.way[0]));
  const dot = (p, q) => p.way[0] * q.way[0] + p.way[1] * q.way[1], [mx, mz] = walk(arms[0], 0);
  for (const p of list) {
    const on = list.filter((q) => q !== p).sort((m, n) => dot(m, p) - dot(n, p))[0], thin = Math.min(p.half, on.half);
    for (let d = 0.02; d < p.back + 0.1; d += step) {
      const [x, z, dx, dz] = walk(p.arm, d), half = thin + (p.half - thin) * Math.max(0, Math.min(1, (d / p.back - late) / (1 - late))) - miss, n = Math.ceil(half / step);
      for (let c = -n; c <= n; c++) each(x - (dz * half * c) / n, z + (dx * half * c) / n, 'in a road');
    }
  }
  list.forEach((p, i) => {
    const q = list[(i + 1) % list.length], turn = (Math.atan2(q.way[1], q.way[0]) - Math.atan2(p.way[1], p.way[0]) + Math.PI * 4) % (Math.PI * 2) - Math.PI, half = Math.min(p.half, q.half) - miss;
    if (turn < 0.05) return; // no bend, or roads on both sides
    const far = half / Math.max(0.55, Math.cos(turn / 2)), beside = (r, x, z) => Math.abs(x * r.way[1] - z * r.way[0]), ahead = (r, x, z) => x * r.way[0] + z * r.way[1];
    for (let x = -far; x <= far; x += step) for (let z = -far; z <= far; z += step) {
      if (ahead(p, x, z) < 0 && ahead(q, x, z) < 0 && beside(p, x, z) < half && beside(q, x, z) < half && (turn < 1 || Math.hypot(x, z) < half * 0.9)) each(mx + x, mz + z, 'in the corner');
    }
  });
}

test('no ground shows between the roads, and nothing lies on them, whichever of their ends meet, also on weak devices', () => {
  for (const [n, ways] of WAYS.entries()) for (const widths of WIDTHS) for (const plain of [false, true]) {
    const roads = meet(ways, widths, { flip: [0, 5, 2, 7, 31][n % 5] }), at = above([buildRoads(tileOf(roads.map(({ e }) => e)), flat, 2, [], plain).mesh, 0, 0]);
    let seen = 0;
    inJunction(roads, (x, z, how) => {
      seen++;
      assert.ok(at(x, z).some(([, kind]) => ASPHALT.has(kind)), `${say(ways, widths, plain)}: ground ${how}, ${from(x, z)}`);
    });
    inJunction(roads, (x, z, how) => assert.ok(ASPHALT.has(at(x, z)[0][1]), `${say(ways, widths, plain)}: a kerb or a pavement ${how}, ${from(x, z)}`), 0.6);
    assert.ok(seen > 100);
  }
});

test('also where a piece of a road is so short that it begins close to the middle', () => {
  for (const ways of WAYS) for (const widths of WIDTHS) for (const long of [0.5, 2, 4]) for (const which of [0, 1, 2]) {
    const roads = meet(ways, widths, { more: ways.map((_, k) => (k === which ? { long } : {})) }), [x0, z0, dx, dz] = walk(roads[which], long); // there the street goes on
    const tile = tileOf([...roads.map(({ e }) => e), piece(which + 2, 99, [x0, z0, x0 + dx * 30, z0 + dz * 30], { width: widths[which] })]), at = above([buildRoads(tile, flat, 2, []).mesh, 0, 0]);
    inJunction(roads, (x, z, how) => assert.ok(at(x, z).some(([, kind]) => ASPHALT.has(kind)), `${say(ways, widths)}, number ${which + 1} is ${long} m long: ground ${how}, ${from(x, z)}`), 0.5, 0.31, 0.5);
  }
});

// The ground is made of triangles of 62.5 m, with their edges at x, z and x + z = 500 or 1000. How far a place lies beside such an edge:
const CREASES = [(x) => x - 500, (x, z) => z - 500, (x, z) => (x + z - 1000) * 0.7];

test('the ground does not come through where its slope changes, and the surface does not hang above it', () => {
  let off = 0; // so many road ends lie over a crease
  for (const steep of [-0.2, 0.2]) for (const crease of CREASES) for (const ways of WAYS) for (const widths of WIDTHS.slice(1, 3)) {
    const ground = { at: (x, z) => Math.abs(crease(x, z)) * steep }, roads = meet(ways, widths), at = above([buildRoads(tileOf(roads.map(({ e }) => e)), ground, 2, []).mesh, 0, 0]);
    // The end of a road is one straight line, also over a crease. By so much it hangs above the ground there or lies below it, and with it the last half metre of the surface
    const ends = roads.map((arm) => {
      const [x, z, dx, dz] = walk(arm, backOf(arm)), h = arm.e.width / 2, line = [-h, h].map((d) => ground.at(x - dz * d, z + dx * d));
      const offs = Array.from({ length: 101 }, (_, i) => line[0] + ((line[1] - line[0]) * i) / 100 - ground.at(x - dz * h * (i / 50 - 1), z + dx * h * (i / 50 - 1))), hangs = Math.max(...offs), sinks = -Math.min(...offs);
      if (hangs + sinks > 0.01) off++;
      return { hangs, sinks, by: (px, pz) => (px - x) * dx + (pz - z) * dz > -0.6 && Math.abs((px - x) * dz - (pz - z) * dx) < h + 0.6 };
    });
    inJunction(roads, (x, z) => {
      const tops = at(x, z).filter(([, kind]) => kind === SURFACE.junction);
      if (!tops.length) return; // there a road lies in the junction of others
      const h = tops[0][0] - ground.at(x, z), close = ends.filter((end) => end.by(x, z)), low = Math.max(0, ...close.map((end) => end.sinks)), high = Math.max(0, ...close.map((end) => end.hangs));
      assert.ok(h > -0.02 - low && h < 0.05 + high, `${say(ways, widths)}: the surface lies ${h.toFixed(2)} m above the ground, ${from(x, z)}`);
    }, 0.15, 0.5);
  }
  assert.ok(off > 100, `${off}`);
});

// The material lifts each kind of surface by its own few millimetres, see roadMaterial()
const shader = fs.readFileSync(new URL('../src/world/materials.js', import.meta.url), 'utf8'), [, layer] = shader.match(/float layer = (.*);/), [, much] = shader.match(/transformed\.y \+= layer \* ([\d.]+);/);
const lifted = new Function('surface', 'cls', `return (${layer}) * ${much};`);

test('one cannot look through between two triangles of a junction, or between it and a road, also over a crease of the ground', () => {
  const near = 0.003; // metres: so close beside an edge one looks how high the surface is
  let bent = 0, steps = 0;
  for (const steep of [-0.2, 0.004, 0.02, 0.2]) for (const crease of [...CREASES, (x, z) => Math.max(x - 500, z - 500)]) for (const ways of WAYS) for (const widths of WIDTHS.slice(1, 3)) for (const lift of [0, 0.8]) {
    const roads = meet(ways, widths, { more: lift ? ways.map((_, k) => ({ lift: new Float32Array([lift, k ? lift : 4]) })) : [] }), what = `${say(ways, widths)}, slope ${steep}${lift ? ', raised' : ''}`;
    const { mesh } = buildRoads(tileOf(roads.map(({ e }) => e)), { at: (x, z) => Math.abs(crease(x, z)) * steep }, 2, []), { pos, idx, a } = mesh, at = above([mesh, 0, 0]);
    const kindOf = (v) => (a[v * 4 + 3] & 0xffff) >> 8, up = (kind) => lifted(kind, ROAD.tertiary);
    const heights = (x, z) => at(x, z).filter(([, kind]) => kind === SURFACE.road || kind === SURFACE.junction).map(([y, kind]) => y + up(kind));
    // Does one who looks from a place in a direction, level, see a wall within 10 cm?
    const wall = (x, y, z, dx, dz) => {
      for (let i = 0; i < idx.length; i += 3) {
        const [ax, ay, bx, by, cx, cy] = [idx[i], idx[i + 1], idx[i + 2]].flatMap((v) => [(pos[v * 3] - x) * -dz + (pos[v * 3 + 2] - z) * dx, pos[v * 3 + 1] + up(kindOf(v)) - y]); // seen from there: to the right and up
        const u = bx * cy - by * cx, v = cx * ay - cy * ax, w = ax * by - ay * bx;
        if (u < 0 || v < 0 || w < 0 || u + v + w < 1e-9) continue; // it shows its back, or lies beside
        const far = [u, v, w].reduce((sum, part, k) => sum + (part * ((pos[idx[i + k] * 3] - x) * dx + (pos[idx[i + k] * 3 + 2] - z) * dz)) / (u + v + w), 0);
        if (far > 0 && far < 0.1) return true;
      }
      return false;
    };
    let many = 0;
    for (let i = 0; i < idx.length; i += 3) if (kindOf(idx[i]) === SURFACE.junction) for (let k = 0; k < 3; k++) {
      const [p, q] = [idx[i + k], idx[i + ((k + 1) % 3)]].map((c) => c * 3), l = Math.hypot(pos[q] - pos[p], pos[q + 2] - pos[p + 2]), nx = (pos[p + 2] - pos[q + 2]) / l, nz = (pos[q] - pos[p]) / l;
      many++;
      for (const t of [0.1, 0.35, 0.5, 0.8]) {
        const x = pos[p] + (pos[q] - pos[p]) * t, z = pos[p + 2] + (pos[q + 2] - pos[p + 2]) * t, [left, right] = [-near, near].map((d) => heights(x + nx * d, z + nz * d));
        if (!left.length || !right.length) continue; // the rim
        const [low, high] = left.flatMap((y) => right.map((other) => [y, other])).reduce((best, pair) => (Math.abs(pair[1] - pair[0]) < Math.abs(best[1] - best[0]) ? pair : best)), way = Math.sign(high - low);
        if (Math.abs(high - low) < 0.006) continue; // it goes on there
        assert.ok(wall(x - nx * way * 0.05, (low + high) / 2, z - nz * way * 0.05, nx * way, nz * way), `${what}: a gap of ${(Math.abs(high - low) * 1000).toFixed(1)} mm, ${from(x, z)}`);
        steps++;
      }
    }
    if (many > ways.length * 12) bent++;
  }
  assert.ok(bent > 100 && steps > 100, `${bent}, ${steps}`);
});

// What one meets on the way out from a place, in a direction: [what, metres], one after the other
function wayOut(at, x, z, dx, dz) {
  const kinds = [];
  for (let r = 0.1; r < 28; r += 0.1) {
    const kind = at(x + dx * r, z + dz * r)[0]?.[1], what = ASPHALT.has(kind) ? 'road' : kind === SURFACE.pavement ? 'pavement' : kind === SURFACE.kerb ? 'kerb' : 'ground';
    if (what !== 'kerb' && kinds.at(-1)?.[0] !== what) kinds.push([what, 0]);
    kinds.at(-1)[1] += 0.1;
  }
  return kinds;
}

test('a pavement goes around the corners and along the side without a road', () => {
  // widths, and between which directions one looks: out from the middle comes first the junction, then the pavement, then the ground
  for (const [ways, widths, corners] of [
    [[0, 180, 90], [7, 7, 7], [[200, 340]]], [[0, 180, 90], [7, 7, 4.8], [[35, 50], [130, 145], [200, 340]]], [[0, 180, 90], [14, 14, 7], [[30, 45], [135, 150], [205, 335]]], [[0, 180, 60], [7, 7, 7], [[85, 160]]],
    [[0, 120, 240], [7, 7, 7], [[20, 100], [140, 220], [260, 340]]], [[0, 160, 200], [7, 7, 7], [[20, 140], [220, 340]]], [[0, 140, 150, 160], [7, 7, 7, 7], [[20, 120], [180, 340]]],
  ]) for (const flip of [0, 3, 5]) for (const plain of [false, true]) {
    const roads = meet(ways, widths, { flip }), at = above([buildRoads(tileOf(roads.map(({ e }) => e)), flat, 2, [], plain).mesh, 0, 0]);
    for (const [first, last] of corners) for (let a = first; a <= last; a += 5) {
      const kinds = wayOut(at, X, Z, Math.cos(0.4 + a / 57.29578), Math.sin(0.4 + a / 57.29578));
      assert.deepEqual(kinds.map(([what]) => what), ['road', 'pavement', 'ground'], `${say(ways, widths, plain)}: out at ${a}°`);
      assert.ok(kinds[1][1] > 2.1, `${say(ways, widths, plain)}: at ${a}° the pavement is ${kinds[1][1].toFixed(1)} m wide`);
    }
  }
});

test('a pavement also goes on between two junctions that lie close together', () => {
  // As at 1010.6, -257.3: the wide road in the west ends behind the middle of its junction, but it is wider than the short piece
  for (const plain of [false, true]) {
    const roads = [piece(1, 2, [X, Z, X - 40, Z + 3], { width: 20.6, ta: 8.6 }), piece(3, 1, [X + 4.5, Z, X, Z], { width: 17.3, ta: 8.6, tb: 10.3 }), piece(3, 4, [X + 4.5, Z, X + 60, Z], { width: 17.3, ta: 8.6 }),
      piece(1, 5, [X, Z, X - 30, Z - 12], { width: 4.6, ta: 10.3 }), piece(3, 6, [X + 4.5, Z, X + 4.5, Z - 30], { width: 4.8, ta: 8.6 })];
    const at = above([buildRoads(tileOf(roads), flat, 2, [], plain).mesh, 0, 0]);
    for (let x = -12; x < 20; x += 0.1) {
      const kinds = wayOut(at, X + x, Z, 0, 1);
      assert.deepEqual(kinds.map(([what]) => what), ['road', 'pavement', 'ground'], `${plain ? 'on weak devices ' : ''}${x.toFixed(1)} m from the first junction`);
      assert.ok(kinds[1][1] > 2.1, `${x.toFixed(1)} m from the first junction the pavement is ${kinds[1][1].toFixed(1)} m wide`);
    }
  }
});

test('one does not look through under the edge of a junction', () => {
  // Where a road ends, both lie at the same height
  for (let cls = ROAD.motorway; cls <= ROAD.service; cls++) for (const lift of [null, new Float32Array([HIGH, HIGH - 2])]) for (const detail of lift ? [2, 1, 0] : [2]) {
    for (const crease of [() => 0, ...CREASES]) for (const steep of [-0.1, 0.01, 0.1]) for (const ways of [[0, 180, 90], [0, 160, 200], [0, 120, 240]]) {
      const roads = meet(ways, [7, 7, 4.8], { more: Array(3).fill({ cls, lift }) }), what = `roads of class ${cls} at ${ways.join('°, ')}°${lift ? ', raised' : ''}, detail ${detail}, slope ${steep}`;
      const { pos, a } = buildRoads(tileOf(roads.map(({ e }) => e)), { at: (x, z) => Math.abs(crease(x, z)) * steep }, detail, null).mesh, corners = [[], []];
      for (let i = 0; i < pos.length / 3; i++) {
        const surface = (a[i * 4 + 3] & 0xffff) >> 8;
        if (surface === SURFACE.road || surface === SURFACE.junction) corners[surface === SURFACE.road ? 0 : 1].push([pos[i * 3], pos[i * 3 + 2], pos[i * 3 + 1] + lifted(surface, a[i * 4 + 3] & 15)]);
      }
      for (const arm of roads) {
        const [x, z, dx, dz] = walk(arm, backOf(arm)), half = arm.e.width / 2, find = (list, px, pz) => list.filter((c) => Math.hypot(c[0] - px, c[1] - pz) < 0.001);
        const [[left], [right]] = [-half, half].map((c) => find(corners[0], x - dz * c, z + dx * c)); // where the road ends, its edge goes straight from one to the other
        const edge = corners[1].map((c) => [(c[1] - left[1]) * (right[1] - left[1]) + (c[0] - left[0]) * (right[0] - left[0]), Math.abs((c[0] - x) * dx + (c[1] - z) * dz), c[2]]).map(([t, off, y]) => [t / arm.e.width ** 2, off, y]).filter(([t, off]) => off < 0.001 && t > -0.001 && t < 1.001);
        assert.ok(edge.length > 1, `${what}: the junction has both corners of the road`);
        for (const [t, , y] of edge) assert.ok(Math.abs(y - left[2] - (right[2] - left[2]) * t) < 0.0006, `${what}: ${((y - left[2] - (right[2] - left[2]) * t) * 1000).toFixed(1)} mm between the edges`);
      }
    }
  }
});

test('a raised junction has no hole, also from far away, no step, a floor to stand on, and rails around it', () => {
  // Where one road leads down and another one close beside it does not, there is a step between them on the map: so these are a right angle apart
  const wide = WAYS.filter((ways) => ways.every((p) => ways.every((q) => p === q || Math.cos((p - q) / 57.29578) < 0.01)));
  assert.equal(wide.length, 4);
  for (const ways of WAYS) for (const widths of WIDTHS) for (const ramp of wide.includes(ways) ? [null, 0, 2] : [null]) { // ramp: this road leads down from there, one metre in ten
    const more = ways.map((_, k) => ({ lift: new Float32Array(k === ramp ? [HIGH, HIGH - 3] : [HIGH, HIGH]) }));
    const roads = meet(ways, widths, { more }), tile = tileOf(roads.map(({ e }) => e)), what = `${say(ways, widths)}${ramp === null ? '' : `, number ${ramp + 1} leads down`}`;
    for (const [detail, plain] of [[2, false], [2, true], [1, false], [0, false]]) {
      const walls = [], { mesh, lifts } = buildRoads(tile, flat, detail, detail === 2 ? walls : null, plain), at = above([mesh, 0, 0]), top = (x, z) => at(x, z).find(([, kind]) => ASPHALT.has(kind))?.[0];
      inJunction(roads, (x, z, how) => assert.ok(top(x, z) > HIGH - 1.8 && top(x, z) < HIGH + 0.1, `${what}, detail ${detail}: a hole ${how}, ${from(x, z)}`));
      if (detail < 2) continue;
      const solids = new Solids({ terrain: flat, underground: false, tiles: new Map([[0, { ox: 0, oz: 0, lifts, walls: indexWalls(walls) }]]) }), stopped = (x, z, y) => solids.push(x, z, 0.32, y + 0.45, y + 1.75).hit;
      for (const arm of roads) for (let d = 0.05, last = top(X, Z); d < backOf(arm) + 3; d += 0.1) { // along the line in the middle of each road
        const [x, z] = walk(arm, d), y = top(x, z), foot = solids.floor(x, z, y + 0.3), where = `${what}${plain ? ', on weak devices' : ''}: ${from(x, z)}`;
        assert.ok(Math.abs(y - last) < 0.04, `${where} there is a step of ${Math.abs(y - last).toFixed(2)} m`);
        assert.ok(Math.abs(foot - y) < (ramp === null ? 0.02 : 0.3), `${where} the floor is ${(foot - y).toFixed(2)} m above what one sees`);
        if (d < backOf(arm) - 0.4) assert.ok(!stopped(x, z, y), `${where} a rail stands in the way`);
        last = y;
      }
      // Who walks out of the surface of the junction, in any direction, comes to a road or to a rail
      if (ramp === null) for (let a = 0; a < 360; a += 3) {
        const dx = Math.cos(a / 57.29578), dz = Math.sin(a / 57.29578), kind = (r) => at(X + dx * r, Z + dz * r).find(([h, k]) => ASPHALT.has(k) && h > HIGH - 0.1)?.[1];
        let r = 0;
        while (kind(r) === SURFACE.junction) r += 0.05;
        assert.ok(kind(r) !== undefined || stopped(X + dx * r, Z + dz * r, HIGH), `${what}${plain ? ', on weak devices' : ''}: no rail at the end of the surface, ${r.toFixed(1)} m from the middle at ${a}°`);
      }
    }
  }
});

test('where two raised roads part, their rails begin, and none stands in the other road', () => {
  const lift = new Float32Array([HIGH, HIGH]);
  for (const turn of [7, -12, 25, 60]) for (const widths of [[7, 4.6, 10.2], [4.6, 4.6, 4.6], [13.4, 7, 13.4]]) for (const flip of [0, 3, 6]) for (const plain of [false, true]) {
    const ways = [0, turn, 180], roads = meet(ways, widths, { flip, more: Array(3).fill({ lift, long: 110 }) }), walls = [], { mesh, lifts } = buildRoads(tileOf(roads.map(({ e }) => e)), flat, 2, walls, plain), at = above([mesh, 0, 0]);
    const solids = new Solids({ terrain: flat, underground: false, tiles: new Map([[0, { ox: 0, oz: 0, lifts, walls: indexWalls(walls) }]]) }), stopped = (x, z) => solids.push(x, z, 0.32, HIGH + 0.45, HIGH + 1.75).hit;
    // How many metres a place lies outside another road
    const apart = (own, x, z) => Math.min(...roads.filter((arm) => arm !== own).map((arm) => {
      const [x0, z0, dx, dz] = walk(arm, 0), ahead = (x - x0) * dx + (z - z0) * dz;
      return (ahead > 0 ? Math.abs((x - x0) * dz - (z - z0) * dx) : Math.hypot(x - x0, z - z0)) - arm.e.width / 2;
    }));
    let rails = 0;
    for (const arm of roads) for (let d = backOf(arm) + 0.2; d < 109; d += 0.3) {
      const [x, z, dx, dz] = walk(arm, d), half = arm.e.width / 2, where = (c) => `${say(ways, widths, plain)}, number ${roads.indexOf(arm) + 1}: ${d.toFixed(1)} m along it, ${c.toFixed(1)} m beside its middle`;
      for (const c of [-half + 0.45, 0, half - 0.45]) {
        assert.ok(!stopped(x - dz * c, z + dx * c), `${where(c)} a rail stands in the way`);
        assert.ok(ASPHALT.has(at(x - dz * c, z + dx * c)[0][1]), `${where(c)} something lies on the road`);
      }
      for (const c of [-half - 0.1, half + 0.1]) if (apart(arm, x - dz * c, z + dx * c) > 0.25) {
        rails++;
        assert.ok(stopped(x - dz * c, z + dx * c), `${where(c)} there is no rail`);
      }
    }
    assert.ok(rails > 1000);
  }
});

test('the rail of a raised junction ends just where another road lies in its way', () => {
  const way = (deg) => [Math.cos(0.4 + deg / 57.29578), Math.sin(0.4 + deg / 57.29578)], [along, out] = [way(0), way(270)], WIDE = 3;
  // The other road begins at the rim, 2.5 m from its middle, and so much higher or lower
  for (const higher of [0, 0.6, 1.2, -0.3, -0.8]) for (const side of [-1, 1]) for (const plain of [false, true]) {
    const [x0, z0] = [3.7, 33.7].map((r) => [X + out[0] * r + along[0] * side * 2.5, Z + out[1] * r + along[1] * side * 2.5]), h = HIGH + higher, walls = [];
    const roads = [...meet([0, 180, 90], [7, 7, 7], { more: Array(3).fill({ lift: new Float32Array([HIGH, HIGH]) }) }).map(({ e }) => e), piece(50, 51, [...x0, ...z0], { width: WIDE, lift: new Float32Array([h, h]) })];
    const { mesh, lifts } = buildRoads(tileOf(roads), flat, 2, walls, plain), at = above([mesh, 0, 0]), solids = new Solids({ terrain: flat, underground: false, tiles: new Map([[0, { ox: 0, oz: 0, lifts, walls: indexWalls(walls) }]]) });
    for (let c = -3.1; c < 3.15; c += 0.1) {
      const [x, z] = [3.5, 3.65].map((r) => [X + out[0] * r + along[0] * c, Z + out[1] * r + along[1] * c]), inside = WIDE / 2 - Math.abs(c * side - 2.5); // so far it lies in the other road
      const where = `a road ${higher} m higher${plain ? ', on weak devices' : ''}: ${c.toFixed(1)} m from the middle of the rim`, stopped = solids.push(...x, 0.32, HIGH + 0.45, HIGH + 1.75).hit;
      if (higher > 1 || higher < -0.5 || inside < -0.1) {
        assert.ok(stopped, `${where} there is no rail`);
        assert.ok(plain || at(...z).some(([y, kind]) => kind === SURFACE.concrete && Math.abs(y - HIGH - 0.85) < 0.01), `${where} the rail is lower than elsewhere`);
      } else if (inside > 0.45) assert.ok(!stopped, `${where} a rail stands in the way`);
    }
  }
});

test('a ramp has a rail as soon as it is a step higher than the road beside it', () => {
  const [dx, dz] = [Math.cos(0.4), Math.sin(0.4)], road = (from, to, c, lift) => piece(from, to, [X - dz * c, Z + dx * c, X + dx * 60 - dz * c, Z + dz * 60 + dx * c], { lift: lift && new Float32Array(lift) });
  // The other road lies on the ground, or climbs half as fast. The two touch each other, or overlap by half a metre
  for (const climb of [0, 3]) for (const c of [6.9, -6.9, 6.5, -6.5]) for (const plain of [false, true]) {
    const walls = [], { lifts } = buildRoads(tileOf([road(50, 51, 0, [0, 6]), road(52, 53, c, climb ? [0, climb] : null)]), flat, 2, walls, plain);
    const solids = new Solids({ terrain: flat, underground: false, tiles: new Map([[0, { ox: 0, oz: 0, lifts, walls: indexWalls(walls) }]]) });
    for (let d = 0.5; d < 59; d += 0.5) {
      const y = d * 0.1, step = y - (climb / 60) * d, edge = Math.sign(c) * 3.6, stopped = solids.push(X + dx * d - dz * edge, Z + dz * d + dx * edge, 0.32, y + 0.45, y + 1.75).hit;
      const where = `the other road ${Math.abs(c)} m beside it, up to ${climb} m high${plain ? ', on weak devices' : ''}: ${d} m from its foot, ${step.toFixed(2)} m above the other one,`;
      if (step > 0.45) assert.ok(stopped, `${where} there is no rail`);
      if (step < 0.35) assert.ok(!stopped, `${where} a rail stands between the two`);
    }
  }
});

test('a raised footpath leads over the rim of a raised junction, and beside it the rail goes on', () => {
  const lift = new Float32Array([HIGH, HIGH]);
  for (const turn of [240, 270, 285]) for (const width of [2.2, 4]) for (const plain of [false, true]) {
    const roads = meet([0, 180, 90], [7, 7, 7], { more: Array(3).fill({ lift }) }), a = 0.4 + turn / 57.29578, dx = Math.cos(a), dz = Math.sin(a), walls = [];
    const path = piece(0, 0, [X + dx * 3, Z + dz * 3, X + dx * 30, Z + dz * 30], { cls: ROAD.path, width, lift }), { lifts } = buildRoads(tileOf([...roads.map(({ e }) => e), path]), flat, 2, walls, plain);
    const solids = new Solids({ terrain: flat, underground: false, tiles: new Map([[0, { ox: 0, oz: 0, lifts, walls: indexWalls(walls) }]]) });
    const stopped = (r, c) => solids.push(X + dx * r - dz * c, Z + dz * r + dx * c, 0.32, HIGH + 0.45, HIGH + 1.75).hit, where = `a footpath of ${width} m at ${turn}°${plain ? ', on weak devices' : ''}`;
    // The traveller needs 32 cm to each side, and the opening is exact to 20 cm
    for (let r = 0; r < 28; r += 0.1) for (const c of [0.6 - width / 2, 0, width / 2 - 0.6]) assert.ok(!stopped(r, c), `${where}: a rail stands in the way ${r.toFixed(1)} m from the middle, ${c.toFixed(1)} m beside its line`);
    for (const c of [-width / 2 - 1.2, width / 2 + 1.2]) assert.ok(Array.from({ length: 60 }, (_, i) => i / 10).some((r) => stopped(r, c)), `${where}: no rail ${c.toFixed(1)} m beside its line`);
  }
});

test('no tree and no grass grows in a junction', () => {
  const wood = { kind: AREA.forest, rings: [Float32Array.from([1, 1, 999, 1, 999, 999, 1, 999])] }, roads = [], list = [];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
    const n = i * 12 + j, some = meet(WAYS[n % WAYS.length], WIDTHS[(n >> 2) % 4], { flip: n % 32, x: 60 + i * 80, z: 60 + j * 80, node: 1000 + n * 10, more: Array(5).fill({ long: 24 }) });
    list.push(some);
    roads.push(...some.map(({ e }) => e));
  }
  const tile = tileOf(roads, { areas: [wood] }), share = {}, trees = plantTrees(tile, flat, 2, 1, null, share).slice(0, 2), at = above([buildRoads(tile, flat, 2, []).mesh, 0, 0]);
  let many = 0;
  for (const kind of trees) for (let i = 0; i < kind.length; i += 6, many++) assert.ok(!at(kind[i], kind[i + 2]).some(([, on]) => on === SURFACE.junction), `a tree stands in a junction at ${kind[i].toFixed(1)}, ${kind[i + 2].toFixed(1)}`);
  assert.ok(many > 3000, `${many} trees`);
  // Grass grows on squares of 2 m that are free
  for (const some of list) inJunction(some, (x, z) => assert.ok(share.free[(Math.floor(z / 2) * 500 + Math.floor(x / 2)) * 4 + 2] <= 250, `grass at ${x.toFixed(1)}, ${z.toFixed(1)}`), 0.5);
});

// ---------- the city ----------

// Bukit Bintang, Pudu, Kampung Baru and Jalan Ipoh, and the tiles around the places that were found first
const SEEN = [[1000, -2194], [1010.6, -257.3], [273.9, -998.9], [-3791.3, 1221], [-4439.7, 308.5]];
const tiles = await Promise.all([...[-2, -1, 0].flatMap((tx) => [-1, 0, 1].map((tz) => [tx, tz])), [1, -1], [0, -2], [0, -3], [1, -3], [-4, 1], [-5, 0]].map(([tx, tz]) => cityTile(tx, tz)));
const [city, weak] = [false, true].map((plain) => above(...tiles.map((t) => [buildRoads(t, terrain, 2, null, plain).mesh, t.ox, t.oz])));
// All junctions of these tiles, but not at their border, where the streets go on in a tile that is not here: the arms, the middle in the world, and how
// high the junction is raised, in metres
const list = [], here = new Set(tiles.map(({ tx, tz }) => `${tx}_${tz}`));
for (const { ox, oz, roads } of tiles) {
  const nodes = new Map();
  for (const e of roads) if (e.cls <= ROAD.service) for (const end of [0, 1]) if ((end ? e.tb : e.ta) > 0 && lengthOf(e) > STUB) {
    const id = end ? e.b : e.a;
    if (!nodes.has(id)) nodes.set(id, []);
    nodes.get(id).push({ e, end });
  }
  for (const arms of nodes.values()) {
    const [{ e, end }] = arms, i = end ? e.n - 1 : 0, x = e.pts[i * 2] + ox, z = e.pts[i * 2 + 1] + oz;
    if (arms.length > 2 && [-15, 15].every((dx) => [-15, 15].every((dz) => here.has(`${Math.floor((x + dx) / 1000)}_${Math.floor((z + dz) / 1000)}`)))) list.push({ arms, x, z, ox, oz, lift: e.lift ? e.lift[i] : 0 });
  }
}
const worst = (found) => found.sort((p, q) => q[2] - p[2]).slice(0, 8).map(([x, z, much]) => `${x.toFixed(1)}, ${z.toFixed(1)}: ${+much.toFixed(2)}`).join(' | ');

test('no ground shows in the junctions of the real city', () => {
  assert.ok(list.length > 4000, `${list.length} junctions`);
  for (const [x, z] of SEEN) assert.ok(list.some((j) => Math.hypot(j.x - x, j.z - z) < 1), `${x}, ${z} was looked at`);
  for (const at of [city, weak]) {
    const open = [];
    for (const { arms, x: x0, z: z0, ox, oz, lift } of list) {
      const level = lift > 0.02 && terrain.at(x0, z0) + lift;
      let bare = 0;
      inJunction(arms, (x, z) => {
        const y = level || terrain.at(x + ox, z + oz);
        if (!at(x + ox, z + oz).some(([h, kind]) => ASPHALT.has(kind) && Math.abs(h - y) < 1.6)) bare++;
      }, 0.3, 0.5, 0.5);
      if (bare > 1) open.push([x0, z0, bare]);
    }
    // 6 are left, 7 on weak devices: a roundabout of 4 m, and some centimetres at the very edge. Without src/world/junctions.js there were 353
    assert.ok(open.length <= 10, `ground in the road${at === weak ? ' on weak devices' : ''} at ${open.length} of ${list.length} junctions, places with ground: ${worst(open)}`);
  }
});

test('where the roads of a junction climb or fall, its surface goes with them', () => {
  const steps = [];
  let many = 0;
  for (const { arms, x: x0, z: z0, ox, oz } of list) {
    if (!arms.some(({ e }) => e.lift && Math.max(...e.lift) > 0.02)) continue;
    let most = 0;
    many++;
    for (const arm of arms) { // the highest surface along the line in the middle of each road, from step to step
      const { e, end } = arm, up = e.lift ? e.lift[end ? e.n - 1 : 0] : 0, far = Math.min(backOf(arm) + 2, lengthOf(e));
      let last = null;
      for (let d = 0.05; d < far; d += 0.1) {
        const [x, z] = walk(arm, d), y = city(x + ox, z + oz).find(([h, kind]) => ASPHALT.has(kind) && Math.abs(h - terrain.at(x0, z0) - up) < 2.5)?.[0];
        if (y !== undefined && last !== null) most = Math.max(most, Math.abs(y - last));
        last = y ?? null;
      }
    }
    if (most > 0.25) steps.push([x0, z0, most]);
  }
  // 6 are left, where one road climbs and the one beside it falls: that step is in the map. Without the slopes there were 47
  assert.ok(many > 150 && steps.length <= 9, `a step of more than 25 cm at ${steps.length} of ${many} junctions, in metres: ${worst(steps)}`);
});
