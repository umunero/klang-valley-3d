// What the tests of the streets with real shapes share, Jalan Panggong, Jalan Sultan and Jalan Hang Lekir: the map around them, and what the file of a street draws there, as triangles. The numbers of
// these streets were measured in photos, see docs/places.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { ROAD } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { cross, dot, minus } from '../scripts/stations/faces.js';
import { whole } from '../src/core/chores.js';
import { LEAVES } from '../src/stations/kit/things.js';
import { Build, KIND } from '../src/world/build.js';
import { Solids } from '../src/world/solids.js';
import { decode } from '../src/world/tile.js';
import { underfoot } from '../src/world/underfoot.js';
import { raysOf } from './rays.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url)), grid = JSON.parse(data('ground.json')), packs = new Set(grid.files);
const heights = zlib.gunzipSync(data('ground.bin'));
export const terrain = new Terrain(grid, unpackHeights(new Int16Array(heights.buffer, heights.byteOffset, heights.length / 2), grid.cols));
export const land = (x, z) => terrain.at(x, z);
// All these streets lie in this square kilometre.
export const tile = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(-2, 1, packs)}.bin`), -2, 1))), -2, 1);

// How far a place is behind the front of a house (less than 0: before it), and how far along it.
export const against = ([[ax, az], [bx, bz]], x, z) => { const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l; return { back: (x - ax) * dz - (z - az) * dx, along: (x - ax) * dx + (z - az) * dz }; };
export const before = ([[ax, az], [bx, bz]], along, out) => { const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l; return [ax + dx * along - dz * out, az + dz * along + dx * out]; };

// Metres from a line of places.
export const beside = (line, x, z) => line.slice(1).reduce((least, [bx, bz], i) => {
  const [ax, az] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.min(least, Math.hypot(ax + dx * t - x, az + dz * t - z));
}, Infinity);
export const lineOf = (e) => Array.from({ length: e.n }, (_, i) => [tile.ox + e.pts[i * 2], tile.oz + e.pts[i * 2 + 1]]);
// Metres from the edge of the next road, less than 0 on it. A road ends straight: whoever stands more than a step beyond its end is not beside it.
export const road = (x, z) => tile.roads.reduce((least, e) => {
  if (e.cls > ROAD.service || e.lift) return least;
  const line = lineOf(e), past = ([a, c], [p, q]) => ((x - a) * (a - p) + (z - c) * (c - q)) / Math.hypot(a - p, c - q) > 0.6;
  return past(line[0], line[1]) || past(line.at(-1), line.at(-2)) ? least : Math.min(least, beside(line, x, z) - e.width / 2);
}, Infinity);

// Builds a street and hands on what it draws. more: other things that its file gets.
export function build(file, make, plain, more) {
  const b = new Build(), part = (name) => Object.assign([0, 0, 1, 1, 0], { name });
  for (const _ of file[make]({ b, g: b, signs: { add() {} }, plain, part, ground: land, move: (...p) => p, wall() {}, ...more }));
  return b;
}

// A triangle as scripts/stations/faces.js wants it, or null if it is only a line.
function face(pts, more) {
  const e = minus(pts[1], pts[0]), g = minus(pts[2], pts[0]), n = cross(e, g), l = Math.hypot(...n), of = (k) => pts.map((p) => p[k]);
  if (l < 2e-4) return null;
  const unit = n.map((v) => v / l);
  return { pts, e, g, n: unit, far: dot(unit, pts[0]), low: [0, 1, 2].map((k) => Math.min(...of(k))), top: [0, 1, 2].map((k) => Math.max(...of(k))), ...more };
}

// Every triangle of the street, counted from its middle. Boards have no paint, but the name of their picture; a picture without a name is a part of one, and only leaves are such parts.
export function faces(file, plain, leaves = 'hedge') {
  const all = [], { x: ox, z: oz } = file, add = (pts, paint, kind, light, board) => { const t = face(pts, { both: false, paint, kind, light, board }); if (t) all.push(t); };
  for (const make of ['far', 'near']) {
    const signs = { add: (corners, { name = leaves }) => { const [p, q, r, s] = corners.map(([x, y, z]) => [x - ox, y, z - oz]); for (const three of [[p, q, r], [p, r, s]]) add(three, null, -1, [0, 0, 0], name); } };
    const b = build(file, make, plain, { signs }), at = (i) => [b.pos[i * 3] - ox, b.pos[i * 3 + 1], b.pos[i * 3 + 2] - oz];
    for (let i = 0; i < b.idx.length; i += 3) {
      const [k, m, n] = b.idx.slice(i, i + 3), paint = b.paint.slice(k * 4, k * 4 + 4);
      add([at(k), at(m), at(n)], paint, b.info[k * 4] % 128, [b.info[k * 4 + 1], b.info[k * 4 + 2], paint[3]]);
    }
  }
  return all;
}

// Does this triangle lie over or below a place?
export function over({ pts: [p, q, r] }, x, z) {
  const [u, v, w] = [[p, q], [q, r], [r, p]].map(([a, c]) => (c[0] - a[0]) * (z - a[2]) - (c[2] - a[2]) * (x - a[0]));
  return (u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0);
}

// Whoever walks at these places stands on the ground that the file draws, not in it.
export function stands(file, places) {
  const solids = new Solids({ terrain, near: [], tiles: new Map(), underground: false });
  solids.add(file.x, file.z, file.r, [], [], [], [], [], whole(underfoot(build(file, 'far', false), 0, 0, 0, { land })).raised);
  const flat = faces(file, false).filter((t) => t.n[1] > 0.98);
  for (const [px, pz] of places) {
    const low = land(px, pz), x = px - file.x, z = pz - file.z, up = flat.filter((t) => over(t, x, z)).map((t) => (t.far - t.n[0] * x - t.n[2] * z) / t.n[1] - low).filter((h) => h < 0.3), drawn = Math.max(...up), feet = solids.kerb(px, pz, low);
    assert.ok(drawn > 0.05 && Math.abs(feet - drawn) < 0.02, `at ${px.toFixed(1)}, ${pz.toFixed(1)}: drawn ${drawn.toFixed(3)} m high, the feet at ${feet.toFixed(3)} m`);
  }
  return solids;
}

// The boards that something cuts through: their names and places.
export function cutBoards(file) {
  // Does the line from p to q go through the triangle t, more than only touching its edge?
  const through = (p, q, t) => {
    const d = minus(q, p), n = cross(d, t.g), det = dot(t.e, n), s = minus(p, t.pts[0]), m = cross(s, t.e), u = dot(s, n) / det, v = dot(d, m) / det, k = dot(t.g, m) / det;
    return Math.abs(det) > 1e-9 && u > 0.01 && v > 0.01 && u + v < 0.99 && k > 0.01 && k < 0.99;
  };
  const cuts = (a, b) => [0, 1, 2].some((i) => through(a.pts[i], a.pts[(i + 1) % 3], b)), near = (a, b) => [0, 1, 2].every((k) => a.low[k] < b.top[k] && b.low[k] < a.top[k]);
  const all = faces(file, false), found = new Set(), boards = all.filter((t) => t.board && !(t.board in LEAVES));
  for (const t of boards) for (const w of all) if (!w.board && near(t, w) && (cuts(t, w) || cuts(w, t))) found.add(`${t.board} at ${(t.pts[0][0] + file.x).toFixed(0)}, ${(t.pts[0][2] + file.z).toFixed(0)}`);
  return { found, boards: boards.length };
}

// The windows and boards that nobody sees, because a wall lies less than 6 cm before them, and those that a house of the city hides, if only in part. city: as bodies() gives it. Gives their names and places.
export function painted(file, { city, plain }) {
  const all = faces(file, plain), meets = raysOf([...city, ...all.filter((t) => !(t.board in LEAVES))]), town = raysOf(city), found = new Set();
  let seen = 0;
  for (const t of all) {
    if (t.board in LEAVES || (!t.board && t.kind !== KIND.room)) continue;
    // Seven places on it: can one of them be seen from 6 cm before it? And does one lie inside a house, so that one looks at the back of its wall from there?
    const places = [[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4], [5, 5, 1], [5, 1, 5], [1, 5, 5]].map((w) => [0, 1, 2].map((k) => t.pts.reduce((v, q, i) => v + (q[k] * w[i]) / (w[0] + w[1] + w[2]), 0)));
    const free = places.some((p) => {
      const [first] = meets(p.map((v, k) => v + t.n[k] * 0.06), t.n.map((v) => -v));
      return !first || first[0] > 0.0595 || first[1].kind === KIND.room; // or the pane of a wing before it
    });
    const inside = places.some((p) => { const [first] = town(p, t.n); return first && !first[2]; });
    if (free && !inside) seen++;
    else found.add(`${t.board ?? 'a window'} at ${(t.pts[0][0] + file.x).toFixed(1)}, ${(t.pts[0][2] + file.z).toFixed(1)}, ${(t.pts[0][1] - land(t.pts[0][0] + file.x, t.pts[0][2] + file.z)).toFixed(1)} m high`);
  }
  return { found: [...found], seen };
}

// The walls and the flat tops of the houses that the city draws behind the fronts, as faces() gives them: those whose height is in SITES, and more: [x, z, radius]. Their floor lies half way
// between their lowest and their highest corner, see buildings.js. Of a house that a way leads through there are pieces, some only up to a height or from a height on.
export function bodies(file, site, more = []) {
  const all = [], { x: ox, z: oz } = file, corners = (ring) => Array.from({ length: ring.length / 2 }, (_, i) => [ring[i * 2] + tile.ox, ring[i * 2 + 1] + tile.oz]), add = (...pts) => { const t = face(pts); if (t) all.push(t); };
  const houses = new Set();
  for (const b of tile.buildings) {
    const outline = corners(b.whole ?? b.rings[0]), [x, z] = [0, 1].map((k) => outline.reduce((v, p) => v + p[k] / outline.length, 0));
    if (![...site.tall, ...more].some(([a, c, r]) => Math.hypot(a - x, c - z) < r)) continue;
    houses.add(`${x}, ${z}`);
    const low = outline.map(([a, c]) => land(a, c)), top = b.to ?? (Math.min(...low) + Math.max(...low)) / 2 + b.h, foot = b.from ?? Math.min(...low) - 0.5, ring = corners(b.rings[0]).map(([a, c]) => [a - ox, c - oz]);
    if (top <= foot) continue;
    if (ring.reduce((v, [a, c], i) => { const [d, e] = ring[(i + 1) % ring.length]; return v + a * e - d * c; }, 0) > 0) ring.reverse(); // so that the walls look outwards
    ring.forEach(([a, c], i) => { const [d, e] = ring[(i + 1) % ring.length]; add([a, foot, c], [d, foot, e], [d, top, e]); add([a, foot, c], [d, top, e], [a, top, c]); });
    for (let i = 2; i < ring.length; i++) add([ring[0][0], top, ring[0][1]], [ring[i - 1][0], top, ring[i - 1][1]], [ring[i][0], top, ring[i][1]]);
  }
  return { all, houses: houses.size };
}

// Where somebody in the street sees a wall of the city less than 25 cm before a wall of the file: a body that reaches out through the side of its house (what stands farther before it is another house).
// eyes: places in the street, [x, z]. It looks at one place every 25 cm, across and up, on every wall that is wider and higher than 30 cm.
export function covered(file, { city, eyes, plain, step = 0.25, near = 0.25 }) {
  const all = faces(file, plain), meets = raysOf([...city, ...all.filter((t) => !(t.board in LEAVES))]), town = raysOf(city), found = new Set(), from = eyes.map(([x, z]) => [x - file.x, land(x, z) + 1.7, z - file.z]);
  for (const t of all) {
    const l = Math.hypot(t.n[0], t.n[2]), [a, b, c] = t.pts.map((p) => [(p[2] * t.n[0] - p[0] * t.n[2]) / l, p[1]]), low = [0, 1].map((k) => Math.min(a[k], b[k], c[k])), top = [0, 1].map((k) => Math.max(a[k], b[k], c[k]));
    if (t.board || Math.abs(t.n[1]) > 0.3 || top[0] - low[0] < 0.3 || top[1] - low[1] < 0.3) continue; // walls only, no edges and no signs
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (let y = low[1] + step / 2; y < top[1]; y += step) for (let x = low[0] + step / 2; x < top[0]; x += step) {
      const u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / area, v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const p = t.pts[0].map((w, k) => w + (t.pts[1][k] - w) * u + (t.pts[2][k] - w) * v), [first] = town(p.map((w, k) => w + t.n[k] * near), t.n.map((w) => -w));
      if (!first || !first[2] || first[0] > near - 0.0005 || first[1].top[1] - p[1] < 0.1) continue; // the last hand of a body below the edge of a roof is no fault
      const wall = p.map((w, k) => w + t.n[k] * (near - first[0]));
      if (from.some((eye) => { const way = minus(wall, eye), far = Math.hypot(...way), [one] = meets(eye, way.map((w) => w / far)); return one && one[2] && one[1] === first[1] && Math.abs(one[0] - far) < 0.02; })) found.add(`${(p[0] + file.x).toFixed(1)}, ${p[1].toFixed(1)}, ${(p[2] + file.z).toFixed(1)}: ${(near - first[0]).toFixed(2)} m`);
    }
  }
  return [...found];
}

// Looks around from places in the street. What one meets first has to be the front of something: backs are not drawn, there one sees through the house. Leaves have holes anyway. fronts: by the name of the house,
// deep: so many metres behind its front the parts of a house in the file reach. Gives the holes that are as wide as a hand in all directions.
export function holes(file, { city, fronts, eyes, plain, deep = 13, step = Math.PI / 60 }) {
  const long = Object.fromEntries(Object.entries(fronts).map(([n, [a, b]]) => [n, Math.hypot(b[0] - a[0], b[1] - a[1])])), meets = raysOf([...city, ...faces(file, plain).filter((t) => !(t.board in LEAVES))]), found = new Set();
  // The back that one sees first in this direction, if there is one: [how far, in which house, how far along it].
  const hole = (eye, dir) => {
    const [first] = meets(eye, dir);
    if (!first || first[2]) return null;
    const p = eye.map((v, k) => v + dir[k] * first[0]), [x, z] = [p[0] + file.x, p[2] + file.z], n = Object.keys(fronts).find((k) => { const { back, along } = against(fronts[k], x, z); return along > -0.3 && along < long[k] + 0.3 && back < deep; });
    if (!n || p[1] < land(x, z)) return null;
    if (meets(p.map((v, k) => v - first[1].n[k] * 0.12), first[1].n).some(([far, , front]) => front && far < 0.1205)) return null; // the back of something thin, such as a cloth
    return [first[0], n, `house ${n}, ${against(fronts[n], x, z).along.toFixed(0)} m along, ${(p[1] - land(x, z)).toFixed(0)} m high`];
  };
  for (const [x, z] of eyes) {
    const eye = [x - file.x, land(x, z) + 1.7, z - file.z];
    for (let up = -0.3; up < 1.2; up += step) for (let turn = 0.01; turn < Math.PI * 2; turn += step) {
      const c = Math.cos(up), s = Math.sin(up), dir = [Math.cos(turn) * c, s, Math.sin(turn) * c], one = hole(eye, dir);
      if (!one) continue;
      const by = 0.09 / one[0], side = [-Math.sin(turn), 0, Math.cos(turn)], top = [-Math.cos(turn) * s, c, -Math.sin(turn) * s];
      if ([[by, 0], [-by, 0], [0, by], [0, -by]].every(([a, b]) => hole(eye, dir.map((v, k) => v + side[k] * a + top[k] * b)))) found.add(one[2]);
    }
  }
  return [...found];
}
