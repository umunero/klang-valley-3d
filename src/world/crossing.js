// Draws a crossing that was measured, see shared/crossing.js: its asphalt, the kerbs, islands and pavements on it and around it, and all that is painted there.
// roads.js calls it while it lays the streets of a tile, and lends it its tools.

import earcut from 'earcut';
import { ASPHALT, BACK, BARRED, LOW, RED, onRaised } from '../../shared/crossing.js';
import { hypot } from './mesh.js';
import { KERB } from './walls.js';

const DROP = 0.02; // metres: so high a kerb still is where it goes down to the street
const STONE = 0.17, SLOPE = 0.7; // metres: how wide a kerb stone is on top, and the slope behind a kerb that goes down
const WING = 1; // metres: beside such a slope the kerb gets as high as elsewhere on this way
const BLOCK = 1 / 0.6; // the road material paints a kerb in blocks of 1 m. Here they are 0.6 m long
const BAR = 0.52, ROW = 1.15; // which part of a step a yellow bar takes, and how long a step is for the road material, see `surface == 6` in materials.js
const DIP = 0.85, ROUND = 0.2; // metres: how long the red end of a bar is, and how much of its two corners is missing
const TURN = -0.2; // a painted line that turns by more than this, as the cosine of the angle, ends square there and begins again
const FAR = 10; // metres: a street as wide as this has no dust at a kerb here, see `h` in materials.js
const CLOSE = 0.0005; // metres: so close to the ground lie the street and its paint, also on weak devices. Some are only 2 mm above each other, see `layer` in materials.js

const area = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); // twice as much, above 0 if the corners go the way in which the angles grow

// A ring, cut into triangles. All go the way in which the angles grow
function triangles(ring) {
  const cut = earcut(ring.flatMap(([x, z]) => [x, z])), out = [];
  for (let i = 0; i < cut.length; i += 3) {
    const [p, q, r] = [ring[cut[i]], ring[cut[i + 1]], ring[cut[i + 2]]], much = area(p, q, r);
    if (Math.abs(much) > 1e-6) out.push(much > 0 ? [p, q, r] : [p, r, q]);
  }
  return out;
}

// The ring of something raised as it is drawn, with more corners where the ground has a fold and beside a kerb that goes down. Each is [x, z, side, how high it is
// above the ground]. fold: see bendsOf() in roads.js
export function kerbLine(ring, fold) {
  const n = ring.length, low = ring.map(([, , side], i) => side === LOW || ring[(i || n) - 1][2] === LOW), out = [];
  for (let i = 0; i < n; i++) {
    const [ax, az, side] = ring[i], j = (i + 1) % n, [bx, bz] = ring[j], wing = Math.min(0.5, WING / hypot(bx - ax, bz - az)), places = [];
    const high = side === LOW ? () => DROP : (t) => KERB - (KERB - DROP) * Math.max(low[i] ? 1 - t / wing : 0, low[j] ? 1 - (1 - t) / wing : 0);
    if (side !== LOW && low[i]) places.push(wing);
    if (side !== LOW && low[j]) places.push(1 - wing);
    places.push(...fold(ax, az, bx, bz));
    out.push([ax, az, side, low[i] ? DROP : KERB]);
    for (const t of places.sort((p, q) => p - q)) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t, [px, pz] = out[out.length - 1];
      if (hypot(x - px, z - pz) > 0.05 && hypot(x - bx, z - bz) > 0.05) out.push([x, z, side, high(t)]);
    }
  }
  return out;
}

// The same ring further in: so many metres behind each corner as `deep` says for its height, but nothing behind an edge that is only its back
export function further(line, deep) {
  const n = line.length, out = [];
  for (let i = 0; i < n; i++) {
    const [px, pz, before] = line[(i || n) - 1], [x, z, after, high] = line[i], [qx, qz] = line[(i + 1) % n], k = hypot(x - px, z - pz), l = hypot(qx - x, qz - z);
    const ax = (pz - z) / k, az = (x - px) / k, bx = (z - qz) / l, bz = (qx - x) / l, a = before === BACK ? 0 : deep(high), b = after === BACK ? 0 : deep(high), turn = ax * bz - az * bx; // a and b: the ways in
    if (Math.abs(turn) > 0.02) out.push([x + (bz * a - az * b) / turn, z + (ax * b - bx * a) / turn]);
    else out.push([x + ((ax + bx) * Math.max(a, b)) / 2, z + ((az + bz) * Math.max(a, b)) / 2]);
  }
  return out;
}
const top = (high) => STONE + ((SLOPE - STONE) * (KERB - high)) / (KERB - DROP);
// Somebody who walks is on it from the middle of the slope on, see kerb() in solids.js
const step = (high) => (SLOPE / 2) * ((KERB - high) / (KERB - DROP));

// tools: from roads.js. put, lay: a corner and a piece of the street, mesh: where they come, ground: how high the land is, laid: the shapes that cut the
// pavements of the map off, pavements: what one can walk on, fold: see bendsOf(), over: how high asphalt lies, made, zebra, kerb: the numbers of these surfaces,
// plain: for weak devices.
// ox, oz: the corner of the tile. drawn: is it a crossing of this tile? In the next one it only cuts off.
export function layCrossing({ put, lay, mesh, ground, laid, pavements, fold, over, made, zebra, kerb, plain }, site, ox, oz, drawn) {
  const here = (ring) => ring.map(([x, z, ...more]) => [x - ox, z - oz, ...more]);
  const shape = ([p, q, r]) => {
    laid.next.set([p[0], p[1], q[0], q[1], r[0], r[1], r[0], r[1]]);
    laid.add();
  };
  const paint = (piece) => lay(piece, false, false, CLOSE);
  const flat = (up, code) => ([x, z]) => put(x, ground(x, z) + up, z, 0, 1, 0, 0, 0, FAR, code); // a corner of something that has one colour
  for (const world of site.asphalt) {
    const ring = here(world), parts = triangles(ring), corner = new Map(drawn ? ring.map((p) => [p, flat(over, (made << 8) | ASPHALT)(p)]) : []);
    for (const part of parts) {
      shape(part);
      if (drawn) paint(part.map((p) => corner.get(p)).reverse());
    }
  }
  for (const { ring, top: kind, way = [1, 0] } of site.raised) {
    const line = here(ring);
    for (const part of triangles(line)) shape(part);
    if (drawn) raise(kerbLine(line, fold), kind, way);
  }
  if (!drawn) return;
  // A piece with corners that are none of them bent inwards
  const fill = (line, corner) => {
    if (area(line[0], line[1], line[2]) > 0) line.reverse();
    const all = line.map(corner);
    for (let i = 2; i < all.length; i++) paint([all[0], all[i - 1], all[i]]);
  };
  const yellow = ([x, z, s]) => put(x, ground(x, z) + over, z, 0, 1, 0, 0, s, FAR, (zebra << 8) | 128), red = flat(over, (made << 8) | RED);
  for (const { from, step: [dx, dz], half: [hx, hz], n, red: [first, last] = [0, 0] } of site.stripes) {
    // t: so many bars after the first one, side: 1 at the end that `half` points to, -1 at the other one
    const at = (t, side, s) => [from[0] - ox + dx * t + hx * side, from[1] - oz + dz * t + hz * side, s], w = BAR / 2;
    const bars = (i, j, a, b) => fill([at(i - w, a, 0), at(i - w, b, 0), at(j + w, b, (j - i + BAR) * ROW), at(j + w, a, (j - i + BAR) * ROW)], yellow);
    bars(first ? 1 : 0, last ? n - 2 : n - 1, -1, 1);
    const half = hypot(hx, hz), deep = 1 - DIP / half, end = 1 - ROUND / half, side = w - ROUND / hypot(dx, dz);
    for (const [i, to] of [[0, first], [n - 1, last]]) {
      if (!to) continue;
      bars(i, i, -to, deep * to);
      fill([[-w, deep], [-w, end], [-side, 1], [side, 1], [w, end], [w, deep]].map(([t, v]) => at(i + t, v * to)), red);
    }
  }
  for (const [color, points, wide, small] of site.paint) {
    if (small && plain) continue;
    const line = here(points), up = onRaised(site, points[0][0], points[0][1]) ? KERB : over, corner = flat(up, (made << 8) | color);
    if (wide) band(line, wide / 2, corner);
    else fill(line, corner);
  }

  // A painted line, half so wide to each side
  function band(line, half, corner) {
    const n = line.length, ways = line.slice(1).map(([x, z], i) => {
      const dx = x - line[i][0], dz = z - line[i][1], l = hypot(dx, dz);
      return [dx / l, dz / l];
    });
    const pair = (i, a, b) => { // the two corners at a place, on the line that halves the angle between two ways
      const k = half / (1 + a[0] * b[0] + a[1] * b[1]), nx = (a[1] + b[1]) * k, nz = -(a[0] + b[0]) * k;
      return [corner([line[i][0] + nx, line[i][1] + nz]), corner([line[i][0] - nx, line[i][1] - nz])];
    };
    const round = n > 2 && line[0][0] === line[n - 1][0] && line[0][1] === line[n - 1][1], soft = (a, b) => a[0] * b[0] + a[1] * b[1] > TURN;
    let last = pair(0, round && soft(ways[n - 2], ways[0]) ? ways[n - 2] : ways[0], ways[0]);
    for (let i = 1; i < n; i++) {
      const way = ways[i - 1], next = ways[i] ?? (round ? ways[0] : null), on = next && soft(way, next), to = pair(i, way, on ? next : way);
      paint([last[0], last[1], to[1], to[0]]);
      last = on || !ways[i] ? to : pair(i, ways[i], ways[i]);
    }
  }

  // Something raised: the kerb around it, what lies on it, and where one can walk
  function raise(line, kind, [wx, wz]) {
    const inner = further(line, top), n = line.length, [x0, z0] = line[0];
    let along = 0;
    for (let i = 0; i < n; i++) {
      const p = line[i], q = line[(i + 1) % n], l = hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l, nz = (p[0] - q[0]) / l, side = p[2], wide = side === BARRED ? 2.4 : 0.45; // above 1: black and white
      const s = along * BLOCK, t = (along + l) * BLOCK, edge = (at, up, tilt, m) => put(at[0], ground(at[0], at[1]) + up, at[1], nx * tilt, 1 - tilt * 0.7, nz * tilt, 0, m, wide, kerb << 8);
      along += l;
      const deep = side === BACK ? 0.2 : 0.05, v = edge(p, -deep, 1, s);
      edge(p, p[3], 1, s);
      edge(q, q[3], 1, t);
      edge(q, -deep, 1, t);
      mesh.quad(v, v + 1, v + 2, v + 3);
      if (side === BACK) continue;
      const tilt = side === LOW ? 0.15 : 0, a = inner[i], b = inner[(i + 1) % n];
      lay([edge(p, p[3], tilt, s), edge(a, KERB, tilt, s), edge(b, KERB, tilt, t), edge(q, q[3], tilt, t)]);
    }
    const corner = new Map(inner.map((p) => [p, put(p[0], ground(p[0], p[1]) + KERB, p[1], 0, 1, 0, (p[1] - z0) * wx - (p[0] - x0) * wz, (p[0] - x0) * wx + (p[1] - z0) * wz, FAR, (made << 8) | kind)]));
    for (const part of triangles(inner)) lay(part.map((p) => corner.get(p)).reverse());
    for (const [a, b, c] of triangles(further(line, step))) pavements.push(a[0], a[1], b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2, c[0], c[1]);
  }
}
