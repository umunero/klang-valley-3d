// Where raised footpaths and stairs meet or turn there is floor out to the corner and a rail around it: nobody falls off, and everybody gets around. The road code makes them
// (joints(), slice(), cutCorners() and raise() in src/world/roads.js), and the walking code holds who walks there (src/life/player.js, src/world/solids.js).
// Run: node --test tests/corners.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { BRIDGE, ROAD } from '../shared/kinds.js';
import { buildBuildings } from '../src/world/buildings.js';
import { SURFACE, buildRoads } from '../src/world/roads.js';
import { indexWalls } from '../src/world/walls.js';
import { around, go, press, solidsOf, world } from './press.js';
import { looks } from './rails.js';
import { above, below, cityTile, flat, piece, terrain, tileOf } from './streets.js';

const LOW = 1.6; // metres: less deep than that are places beside a street on the ground. There the rail ends where a way is lower than 1.6 m, see raise() in roads.js
const show = ({ x, z, deep }) => `${x.toFixed(1)}, ${z.toFixed(1)}: ${deep.toFixed(1)} m`;

// ---------- the real city ----------

const tiles = new Map(), REACH = 10; // metres around a corner that count
async function tileOver(x, z) {
  const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), key = `${tx},${tz}`;
  if (!tiles.has(key)) {
    const t = await cityTile(tx, tz), { tile } = solidsOf(t, terrain, (walls) => buildBuildings({ ...t, all: t.buildings }, terrain, 2, walls));
    tiles.set(key, { ...tile, ...corners(t) });
  }
  return tiles.get(key);
}

// All places of a tile where raised footpaths and stairs meet or turn: x, z, h (metres above the ground), the ways that lead away from there, each with its direction (dx, dz),
// how much it goes up with every metre and how long it is, and how far the border of the tile is. Not those of a bridge that the file of a station draws, see bridge-doors.test.js,
// and not where a single way ends, see open-ends.test.js: ends are the places of those.
function corners({ roads, ox, oz }) {
  const all = new Map();
  for (const { cls, lift, steel, pts, n } of roads) for (let i = 0; i < n && lift && !steel && cls >= ROAD.path; i++) for (const k of [i - 1, i + 1]) {
    const x = pts[i * 2], z = pts[i * 2 + 1], dx = pts[k * 2] - x, dz = pts[k * 2 + 1] - z, long = Math.hypot(dx, dz);
    if (k < 0 || k >= n || long < 0.1 || lift[i] < LOW) continue;
    const key = [x * 5, z * 5, lift[i] * 2].map(Math.round).join();
    if (!all.has(key)) all.set(key, { x: ox + x, z: oz + z, h: lift[i], ways: [], border: Math.min(x, z, 1000 - x, 1000 - z) });
    all.get(key).ways.push({ dx: dx / long, dz: dz / long, up: (lift[k] - lift[i]) / long, long });
  }
  const list = [...all.values()];
  return { corners: list.filter((c) => c.ways.length > 1), ends: list.filter((c) => c.ways.length < 2 && c.border > 0.1) }; // at the border of the tile it goes on in the next one
}

// Presses from two places on every way of a corner in so many directions. Returns the falls, but not those at a single end near it.
async function pressAt({ x, z, h, ways, border }, turns, how) {
  const near = new Set();
  for (const a of border < REACH ? [-REACH, REACH] : [0]) for (const b of border < REACH ? [-REACH, REACH] : [0]) near.add(await tileOver(x + a, z + b));
  const solids = world(terrain, ...[...near].map((t) => around(t, x, z, REACH))), ends = [...near].flatMap((t) => t.ends), falls = [];
  for (const { dx, dz, up, long } of ways) for (const d of [0.4, 1.7]) {
    const px = x + dx * d, pz = z + dz * d, y = terrain.at(px, pz) + h + up * d;
    if (d < long && Math.abs(solids.floor(px, pz, y, 0.55) - y) < 0.6) falls.push(...press(solids, y, [px, pz], turns, 5, how));
  }
  return falls.filter((f) => ends.every((e) => Math.hypot(e.x - f.x, e.z - f.z) > 2.5));
}

// Where one fell on 29 December 2026: the ten places of the note, one that stayed open at the first try, and a very sharp turn
const FOUND = [[591.4, -291.7], [-1015.7, 181.4], [-1689, -282.6], [-1823.7, -369.6], [1901.5, -274.4], [-729.7, 1973.7], [-358.5, 2169.8], [-2017.1, -949.3], [-256.2, 2245.7], [-2155.8, -1000.5], [-875.7, -4531.5], [-28885, 13695]];

test('at the corners where one fell nobody falls any more, neither walking nor running', async () => {
  const falls = [];
  for (const [x, z] of FOUND) {
    const near = (await tileOver(x, z)).corners.filter((c) => Math.hypot(c.x - x, c.z - z) < 2.5);
    assert.ok(near.length, `no corner at ${x}, ${z}`);
    // At a run one jumps at the inside of a very sharp turn from one flight down on to the next, up to 1.9 m, and stays on the stairs.
    for (const c of near) for (const [how, deep] of [[{}, 0], [{ run: true, dt: 0.05 }, 2]]) falls.push(...(await pressAt(c, 48, how)).filter((f) => f.deep > deep).map((f) => `${x}, ${z}: ${show(f)}`));
  }
  assert.deepEqual([...new Set(falls)], []);
});

test('nor at any other corner of their tiles', async () => {
  const falls = [];
  let count = 0;
  for (const [x, z] of FOUND) for (const c of (await tileOver(x, z)).corners.splice(0)) {
    if (c.border < REACH) continue; // there one would need the next tile
    count++;
    falls.push(...(await pressAt(c, 12)).filter((f) => f.deep > LOW).map((f) => `${c.x.toFixed(1)}, ${c.z.toFixed(1)}: ${show(f)}`));
  }
  assert.ok(count > 450, `only ${count} corners`);
  assert.deepEqual([...new Set(falls)], []);
});

// ---------- made-up corners, on flat land ----------

const M = 500, H = 5.5, LEVEL = [12, H, ROAD.path], UP = [12, H + 7, ROAD.steps], DOWN = [9, 0, ROAD.steps]; // a way that leaves a corner H metres up: how long, how high its other end is, and what it is
const heading = (degrees) => [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
const along = ([x, z, h], degrees, [long, to], d) => { const [dx, dz] = heading(degrees); return [x + dx * d, z + dz * d, h + ((to - h) * d) / long]; }; // the place so many metres along such a way
// back: on the map such a way may as well lead to the corner
function arm(corner, degrees, way, { back = false, width = 2.2 } = {}) {
  const ends = [corner, along(corner, degrees, way, way[0])];
  if (back) ends.reverse();
  return piece(-1, -1, ends.flatMap(([x, z]) => [x, z]), { cls: way[2], width, flags: BRIDGE, lanes: 0, name: -1, lift: Float32Array.from(ends, (q) => q[2]) });
}
const C = [M, M, H];

// Builds the ways, presses from places on them, [x, z, height], and walks along the legs, lists of such places. Returns what is wrong.
function tryOut(name, ways, places, legs) {
  const solids = world(flat, solidsOf(tileOf(ways), flat).tile), wrong = [];
  for (const [x, z, h] of places) for (const f of press(solids, h, [x, z], 16)) wrong.push(`${name}: falls at ${show(f)}`);
  for (const leg of legs) {
    const { x, z, far, fall } = go(solids, leg[0][2], leg.map(([x, z]) => [x, z]));
    if (fall || far > 0.45) wrong.push(`${name}: gets only to ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  return [...new Set(wrong)];
}
const both = (leg) => [leg, [...leg].reverse()], near = (corner, degrees, way) => [0.4, 1.7].map((d) => along(corner, degrees, way, d));

const PAIRS = { 'path and stairs down': [LEVEL, DOWN], 'path and stairs up': [LEVEL, UP], 'two flights down': [DOWN, DOWN], 'stairs up and down': [UP, DOWN], 'two paths': [LEVEL, LEVEL] };

test('where two ways meet at any angle nobody falls off, and everybody gets around', () => {
  const wrong = [];
  for (const [name, [a, b]] of Object.entries(PAIRS)) for (let bend = -150, i = 0; bend <= 150; bend += 15, i++) wrong.push(...tryOut(`${name}, a bend of ${bend}`,
    [arm(C, 180, a, { back: i & 1 }), arm(C, bend, b, { back: i & 2 })], [...near(C, 180, a), ...near(C, bend, b)], Math.abs(bend) > 120 ? [] : both([along(C, 180, a, 3), C, along(C, bend, b, 3)])));
  assert.deepEqual(wrong, []);
});

test('nor where two bends follow each other on a short flight', () => {
  const wrong = [], bends = [-150, -90, -45, 45, 90, 150];
  for (const long of [0.8, 1.4, 2.5]) for (const way of [DOWN, UP]) for (const one of bends) for (const two of bends) {
    const flight = [long, H + (way === UP ? 0.55 : -0.55) * long, ROAD.steps], D = along(C, one, flight, long), last = way === UP ? UP : [D[2] / 0.55, 0, ROAD.steps];
    wrong.push(...tryOut(`${way === UP ? 'up' : 'down'} ${long} m, bends of ${one} and ${two}`, [arm(C, 180, LEVEL), arm(C, one, flight), arm(D, one + two, last)], [...near(C, 180, LEVEL), ...near(D, one + two, last)],
      Math.abs(one) > 90 || Math.abs(two) > 90 || (long < 2 && Math.abs(one + two) > 90) ? [] : both([along(C, 180, LEVEL, 3), C, D, along(D, one + two, last, 2.5)])));
  }
  assert.deepEqual(wrong, []);
});

test('nor where three ways meet', () => {
  const wrong = [];
  for (const [name, b, c] of [['a path and stairs down', LEVEL, DOWN], ['stairs down and up', DOWN, UP], ['two flights down', DOWN, DOWN]]) for (let one = -150; one <= 120; one += 30) for (let two = one + 30; two <= 150; two += 30)
    wrong.push(...tryOut(`a path with ${name} at ${one} and ${two}`, [arm(C, 180, LEVEL), arm(C, one, b), arm(C, two, c)], [...near(C, 180, LEVEL), ...near(C, one, b), ...near(C, two, c)],
      two - one < 90 || one < -90 || two > 90 ? [] : [...both([along(C, 180, LEVEL, 3), C, along(C, one, b, 3)]), ...both([along(C, 180, LEVEL, 3), C, along(C, two, c, 3)]), ...both([along(C, one, b, 3), C, along(C, two, c, 3)])]));
  assert.deepEqual(wrong, []);
});

test('one sees the rail around the outside of every such corner, also on weak devices', () => {
  const open = [];
  for (const plain of [false, true]) for (const [name, [a, b]] of Object.entries(PAIRS)) for (const bend of [30, 60, 90, 105, 120, 135, 150]) for (const side of [1, -1]) {
    const look = looks(buildRoads(tileOf([arm(C, 180, a), arm(C, bend * side, b)]), flat, 2, [], plain).mesh);
    // From the middle of the corner to its outside, as far from both ways as stairs do not hide the rail or lead down below the eyes: 0.3 m or 0.8 m above the floor
    for (let d = 90; d <= 90 + bend; d += 5) {
      const [dx, dz] = heading(180 + d * side), far = Math.min(...[0.3, 0.8].map((up) => look(M, M, M + dx * 3, M + dz * 3, H + up)));
      if (far > 1.75) open.push(`${name}, a bend of ${bend * side}${plain ? ', weak devices' : ''}: ${far.toFixed(1)} m towards ${(180 + d * side) % 360}`);
    }
  }
  assert.deepEqual(open, []);
});

test('the underside goes round every such corner as the steps do, and nowhere comes through them', () => {
  const wrong = [];
  for (const [name, [a, b]] of Object.entries(PAIRS)) for (const bend of [30, 60, 90, 100]) for (const side of [1, -1]) {
    const { mesh } = buildRoads(tileOf([arm(C, 180, a), arm(C, bend * side, b)]), flat, 2, []), top = above([mesh, 0, 0]), low = below(mesh);
    // The inside of the corner: there the steps go down most
    const [dx, dz] = heading((180 + bend) / 2), far = 1.1 / Math.cos((bend * Math.PI) / 360), x0 = M + dx * far, z0 = M + dz * far * side;
    let spots = 0;
    for (let x = x0 - 0.913; x < x0 + 0.9; x += 0.05) for (let z = z0 - 0.927; z < z0 + 0.9; z += 0.05) { // not just along an edge
      const floors = top(x, z).filter(([, kind]) => kind !== SURFACE.concrete), under = low(x, z).filter(([, kind]) => kind === SURFACE.concrete);
      if (floors.length !== 1 || !under.length) continue;
      spots++;
      const thick = floors[0][0] - under.at(-1)[0];
      if (thick < 0.3) wrong.push(`${name}, a bend of ${bend * side}: ${thick.toFixed(2)} m thick at ${(x - M).toFixed(2)}, ${(z - M).toFixed(2)}`);
    }
    assert.ok(spots > 300, `${name}, a bend of ${bend * side}: ${spots} spots`);
  }
  assert.deepEqual(wrong, []);
});

test('under a short flight between two bends the underside reaches the outside of the rail', () => {
  // On stairs that wind around a post. Halfway down that flight its solid part ends, so it has one more point there
  const wrong = [];
  for (const long of [1.4, 1.9, 2.3]) for (const one of [60, 90]) for (const two of [60, 90]) for (const side of [1, -1]) {
    const A = [M, M, 3], D = along(A, one * side, [long, 3 - 0.55 * long], long), ends = [along(A, 180, [6, 6.3], 6), A, D, along(D, (one + two) * side, [D[2] / 0.55, 0], D[2] / 0.55)];
    const low = below(buildRoads(tileOf([piece(-1, -1, ends.flatMap(([x, z]) => [x, z]), { cls: ROAD.steps, width: 2.4, flags: BRIDGE, lanes: 0, name: -1, lift: Float32Array.from(ends, (q) => q[2]) })]), flat, 2, []).mesh);
    // The outside of the rail is 1.5 m from the middle, and around each corner it goes along the line that halves it. Just inside of that
    const [p, q] = [[A, 0, one], [D, one, one + two]].map(([[x, z], from, to]) => { const [dx, dz] = heading(((from + to) / 2 - 90) * side), far = 1.47 / Math.cos(((to - from) * Math.PI) / 360); return [x + dx * far, z + dz * far]; });
    for (let t = 0.02; t < 0.98; t += 0.02) {
      const h = 3 - 0.55 * long * t, under = low(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t).filter(([, kind]) => kind === SURFACE.concrete);
      if (h > 2.5 && !under.some(([y]) => Math.abs(y - h + 0.45) < 0.06)) wrong.push(`${long} m, bends of ${one * side} and ${two * side}: open ${(t * 100).toFixed(0)} % down the flight`);
    }
  }
  assert.deepEqual(wrong, []);
});

// What does a look from a place in a direction meet first? If that is the back of something, one looks into a thing that is open there. Returns how far it is then, else 0
function backs({ pos, idx }) {
  const all = Array.from({ length: idx.length / 3 }, (_, i) => [0, 1, 2].flatMap((k) => [...pos.subarray(idx[i * 3 + k] * 3, idx[i * 3 + k] * 3 + 3)]));
  return (x, y, z, dx, dy, dz) => {
    let far = Infinity, back = false;
    for (const [px, py, pz, qx, qy, qz, rx, ry, rz] of all) {
      const ux = qx - px, uy = qy - py, uz = qz - pz, vx = rx - px, vy = ry - py, vz = rz - pz, hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz; // as Möller and Trumbore do it
      if (Math.abs(det) < 1e-9) continue;
      const sx = x - px, sy = y - py, sz = z - pz, u = (sx * hx + sy * hy + sz * hz) / det, cx = sy * uz - sz * uy, cy = sz * ux - sx * uz, cz = sx * uy - sy * ux, v = (dx * cx + dy * cy + dz * cz) / det;
      const t = u < 0 || u > 1 || v < 0 || u + v > 1 ? 0 : (vx * cx + vy * cy + vz * cz) / det;
      if (t > 1e-3 && t < far + (det > 0 ? 1e-4 : -1e-4)) [far, back] = [t, det < 0]; // two faces back to back hide each other
    }
    return back ? far : 0;
  };
}

// Looks at a corner from the ways that leave it, a list of [degrees, way], and from the street around it. Returns where they end in something hollow, beside the corner
function hollow(ways, leave) {
  const back = backs(buildRoads(tileOf(ways), flat, 2, []).mesh), found = [], beside = [[0.012, 0, 0], [-0.012, 0, 0], [0, 0.012, 0], [0, -0.012, 0], [0, 0, 0.012], [0, 0, -0.012]];
  const eyes = leave.flatMap(([degrees, way]) => [0.7, 2.2].flatMap((d) => [-0.7, 0.7].map((off) => {
    const [x, z, h] = along(C, degrees, way, d), [ux, uz] = heading(degrees);
    return [x - uz * off, h + 1.4, z + ux * off];
  })));
  for (let i = 0; i < 12; i++) eyes.push([M + heading(i * 30 + 8)[0] * (i % 2 ? 7 : 3.5), 1.6, M + heading(i * 30 + 8)[1] * (i % 2 ? 7 : 3.5)]);
  for (const eye of eyes) {
    if ([[0.01, 1, 0.02], [1, 0.01, 0.02], [-1, 0.01, 0.03], [0.02, 0.01, 1], [0.03, 0.01, -1]].some((way) => back(...eye, ...way))) continue; // in the solid part of a ramp
    for (let k = 0; k < 250; k++) { // to places evenly spread around the corner
      const to = [M - 2.5 + ((k * 0.8191725) % 1) * 5, H - 0.8 + ((k * 0.6710436) % 1) * 3, M - 2.5 + ((k * 0.5497005) % 1) * 5].map((v, j) => v - eye[j]), far = back(...eye, ...to);
      if (!far || Math.hypot(eye[0] + to[0] * far - M, eye[2] + to[2] * far - M) > 4 || !beside.every((by) => back(...eye, ...to.map((v, j) => v + by[j])))) continue; // not just along an edge
      found.push(eye.map((v, j) => (v + to[j] * far - [M, H, M][j]).toFixed(1)).join(', '));
    }
  }
  return found;
}
const wide = (way) => (way[2] === ROAD.steps ? 2.4 : 2.2); // as on the map: they differ by 20 cm

test('nobody at such a corner looks into the end of a rail or of the floor', () => {
  // two: two ways meet there, or one turns
  const open = [];
  for (const [name, [a, b]] of Object.entries(PAIRS)) for (const two of a[2] === b[2] ? [true, false] : [true]) for (const [i, bend] of [20, 45, 62, 90, 105].entries()) for (const side of [1, -1]) {
    const ends = [along(C, 180, a, a[0]), along(C, bend * side, b, b[0])], turned = piece(-1, -1, [ends[0], C, ends[1]].flatMap(([x, z]) => [x, z]), { cls: a[2], width: wide(a), flags: BRIDGE, lanes: 0, name: -1, lift: Float32Array.of(ends[0][2], H, ends[1][2]) });
    const ways = two ? [arm(C, 180, a, { back: i & 1, width: wide(a) }), arm(C, bend * side, b, { back: side > 0, width: wide(b) })] : [turned];
    for (const at of hollow(ways, [[180, a], [bend * side, b]])) open.push(`${name}${two ? '' : ' in one'}, a bend of ${bend * side}: at ${at}`);
  }
  assert.deepEqual(open, []);
});

test('nor where three ways meet, and one ends square beside the others', () => {
  const open = [];
  for (const [name, b, c] of [['a path and stairs down', LEVEL, DOWN], ['stairs down and up', DOWN, UP], ['two flights down', DOWN, DOWN], ['two paths', LEVEL, LEVEL]]) for (const [one, two] of [[-90, 0], [0, 90], [0, -90], [90, 0], [-90, 90], [-60, 60], [60, -60], [-90, 30], [30, -60]])
    for (const at of hollow([arm(C, 180, LEVEL), arm(C, one, b, { back: true, width: wide(b) }), arm(C, two, c, { width: wide(c) })], [[180, LEVEL], [one, b], [two, c]])) open.push(`a path with ${name} at ${one} and ${two}: at ${at}`);
  assert.deepEqual(open, []);
});

test('at a slight bend, too, the floor has no slit at the outside', () => {
  // Up to 3.6 degrees a bend counts as straight. Short pieces, as in a curve: the floor of a long one reaches a little further by itself
  for (const width of [2.2, 4, 6]) for (const bend of [1.5, 2.5, 3.4, 3.7, 5]) for (const [cls, up] of [[ROAD.path, 0], [ROAD.steps, 0.6]]) {
    const [dx, dz] = heading(bend), pts = [M - 9, M, M - 1, M, M, M, M + dx, M + dz, M + dx * 9, M + dz * 9], lift = Float32Array.of(H + up * 9, H + up, H, H - up, H - up * 9);
    const solids = world(flat, solidsOf(tileOf([piece(-1, -1, pts, { cls, width, flags: BRIDGE, lanes: 0, name: -1, lift })]), flat).tile);
    for (let x = -0.4; x <= 0.4; x += 0.005) {
      const z = (x > 0 ? x * Math.tan((bend * Math.PI) / 180) : 0) - width / 2 + 0.02;
      assert.ok(solids.floor(M + x, M + z, H, 0.55) > H - 0.7, `${width} m wide, a bend of ${bend}: a slit at ${x.toFixed(3)}, ${z.toFixed(3)}`);
    }
  }
});

// ---------- the walking itself, without any road ----------

// Floors [x0, z0, x1, z1, height] and walls [x0, z0, x1, z1, bottom, top] on flat land. The tile knows that it has no water, or everybody would be held at a high edge.
function made(floors, walls) {
  const lifts = Float32Array.from(floors.flatMap(([x0, z0, x1, z1, y]) => [x0, (z0 + z1) / 2, y, x1, (z0 + z1) / 2, y, (z1 - z0) / 2, 0, 0]));
  return world(flat, { ...solidsOf(tileOf([]), flat).tile, lifts, walls: indexWalls(Float32Array.from(walls.flat())) });
}

test('who runs from the upper flight on to the lower one is held by its rail', () => {
  const solids = made([[0, -2, 10, 2, 5], [10, -2, 12, 2, 4]], [[12, -2, 12, 2, 3.5, 5.05]]); // the lower floor is 1 m lower and 2 m wide, its rail 1.05 m high
  for (const how of [{}, { run: true }, { run: true, dt: 0.05 }]) {
    const { x, y, fall } = go(solids, 5, [[2, 0], [20, 0]], 6, how);
    assert.ok(!fall && x < 11.75 && x > 11 && Math.abs(y - 4) < 0.01, `at ${x.toFixed(2)}, ${y.toFixed(2)} up`);
  }
});

test('nobody is pushed through a rail by the wall opposite', () => {
  // Two rails that come together at a sharp angle: the way between them gets narrower than the body.
  for (const half of [0.05, 0.15, 0.25, 0.5]) for (const how of [{}, { run: true, dt: 0.05 }]) for (const z of [-0.6, 0, 0.6]) {
    const solids = made([[0, -3, 12, 3, 5]], [[0, -2, 10, -half, 4.5, 6.05], [0, 2, 10, half, 4.5, 6.05], [10, -half, 10, half, 4.5, 6.05]]);
    const end = go(solids, 5, [[2, z], [11.5, z / 2]], 5, how), side = 2 - ((2 - half) * end.x) / 10; // so far the rails are from the middle there
    assert.ok(end.x < 10 && Math.abs(end.z) < side, `${half * 2} m between them: got out at ${end.x.toFixed(2)}, ${end.z.toFixed(2)}`);
  }
});

test('who comes down from above inside a ticket gate gets out of it by walking', () => {
  // 1.5 m long and 1 m high. Its two sides are closer to each other than the body is wide
  for (const wide of [0.08, 0.26, 0.42]) for (const how of [{}, { run: true }, { run: true, dt: 0.05 }]) for (const z of [-0.06, 0, 0.06]) for (const side of [-1, 1]) {
    if (Math.abs(z) > wide / 2) continue;
    const box = [[5, -wide / 2, 6.5, -wide / 2], [5, wide / 2, 6.5, wide / 2], [5, -wide / 2, 5, wide / 2], [6.5, -wide / 2, 6.5, wide / 2]].map((w) => [...w, 5, 6]);
    const { x, z: end } = go(made([[0, -3, 12, 3, 5]], box), 5, [[5.8, z], [5.8, side * 2.5]], 2, { ...how, up: 0.8 });
    assert.ok(Math.abs(end) > wide / 2 + 0.3, `${wide} m between its sides: from ${z} he got to ${x.toFixed(2)}, ${end.toFixed(2)}`); // on the side that is nearer
  }
});

test('who comes down on the wall at the edge of a bridge gets back on to the bridge, and not off it', () => {
  const solids = made([[0, -3, 12, 3, 5]], [[0, 2.8, 12, 2.8, 4.5, 6.05], [0, 3, 12, 3, 4.5, 6.05]]); // 20 cm thick
  for (const how of [{}, { run: true }, { run: true, dt: 0.05 }]) for (const z of [2.84, 2.9, 2.96]) for (const up of [0.3, 0.55]) {
    const out = go(solids, 5, [[6, z], [6, 6]], 2, { ...how, up }), back = go(solids, 5, [[6, z], [6, 0]], 2, { ...how, up });
    assert.ok(!out.fall && Math.abs(out.y - 5) < 0.01 && out.z < 3, `pressing outwards from ${z} he got to ${out.z.toFixed(2)}, ${out.y.toFixed(2)} up`);
    assert.ok(back.z < 1, `on the way back from ${z} he got only to ${back.z.toFixed(2)}`);
  }
});

test('nobody slips through below a step that is too high for the feet', () => {
  // The next floor is 60 cm higher, and only the ground lies below it
  const solids = made([[0, -2, 5, 2, 5], [5, -2, 10, 2, 5.6]], []);
  for (const how of [{}, { run: true }, { run: true, dt: 0.05 }]) {
    const { x, y, fall } = go(solids, 5, [[2, 0], [8, 0]], 4, how);
    assert.ok(!fall && x < 5.15 && Math.abs(y - 5) < 0.01, `at ${x.toFixed(2)}, ${y.toFixed(2)} up`);
  }
  // But over a real edge one still walks, and falls
  assert.ok(go(made([[0, -2, 5, 2, 5]], []), 5, [[2, 0], [8, 0]]).fall);
});
