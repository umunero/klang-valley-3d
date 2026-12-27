// Two faces in one place that look different: the graphics chip cannot say which of them is in front, so the wall flickers while one walks past it. In a
// picture that stands still one sees nothing of it. The remedy is to put one of them 1 cm before the other. (Issue 32)
// Run: node --test tests/flicker.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { know, knowLine } from '../src/stations/index.js';

// The files of all stations and lines, before the stations are built.
const files = (folder, not) => Promise.all(fs.readdirSync(new URL(folder, import.meta.url)).filter((f) => f.endsWith('.js') && !not.includes(f)).map(async (f) => (await import(folder + f)).default));
(await files('../src/stations/', ['index.js', 'parts.js', 'boards.js', 'hall.js'])).forEach((file) => know(file));
(await files('../src/stations/lines/', ['parts.js'])).forEach((file) => knowLine(file));
const { stations } = await import('./place.js');

const GAP = 0.0008; // metres: planes that lie closer together count as one
const MOST = 1; // square metres of one pair of colours at one station
const AWAY = 1.12, OFF = 0.004; // so far from the wall is the eye, and so far before the wall its look ends

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const area = (p) => p.reduce((sum, a, i) => sum + a[0] * p[(i + 1) % p.length][1] - a[1] * p[(i + 1) % p.length][0], 0) / 2;

// All triangles of a station that are not glass, in metres along it, up from the rails and across it.
function trianglesOf(s) {
  const all = [], { tx, tz } = s.st;
  for (const part of ['outer', 'inner']) for (const { geometry, material, position: o, isInstancedMesh } of s[part]?.objects ?? []) {
    if (isInstancedMesh || !geometry?.index || geometry.attributes.aAt || material.transparent) continue;
    const { index, attributes: { position: p, aPaint: c, aInfo: f } } = geometry, both = material.side === 2;
    for (let i = 0; i < index.count; i += 3) {
      const ids = [0, 1, 2].map((k) => index.getX(i + k)), pts = ids.map((n) => { const x = p.getX(n) + o.x - s.x, z = p.getZ(n) + o.z - s.z; return [x * tx + z * tz, p.getY(n) + o.y - s.st.y, z * tx - x * tz]; });
      const e = minus(pts[1], pts[0]), g = minus(pts[2], pts[0]), n = cross(e, g), l = Math.hypot(...n);
      if (l < 2e-4) continue;
      const at = ids[0], paint = c ? [...c.array.subarray(at * c.itemSize, at * c.itemSize + 4)] : null, info = f ? [...f.array.subarray(at * f.itemSize, at * f.itemSize + 3)] : [-1, 0, 0];
      const unit = n.map((v) => v / l), low = [0, 1, 2].map((k) => Math.min(pts[0][k], pts[1][k], pts[2][k])), top = [0, 1, 2].map((k) => Math.max(pts[0][k], pts[1][k], pts[2][k]));
      all.push({ pts, e, g, n: unit, far: dot(unit, pts[0]), both, paint, kind: info[0] % 128, light: [info[1], info[2], paint?.[3] ?? 0], low, top });
    }
  }
  return all;
}

// Do two faces look different: in colour, in pattern or in light? A board (without paint) is different from every wall.
function unlike(p, q) {
  if (!p.paint || !q.paint) return p.paint !== q.paint;
  return p.kind !== q.kind || Math.hypot(...minus(p.paint, q.paint)) >= 14 || p.light.some((v, k) => Math.abs(v - q.light[k]) >= 60);
}

// What two triangles in one plane have in common.
function common(p, q) {
  let out = p;
  for (let i = 0; i < 3 && out.length; i++) {
    const a = q[i], b = q[(i + 1) % 3], side = (r) => (b[0] - a[0]) * (r[1] - a[1]) - (b[1] - a[1]) * (r[0] - a[0]), next = [];
    for (const [k, c] of out.entries()) {
      const d = out[(k + 1) % out.length], sc = side(c), sd = side(d), t = sc / (sc - sd);
      if (sc >= 0) next.push(c);
      if (sc * sd < 0) next.push([c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t]);
    }
    out = next;
  }
  return out;
}

function hits(from, dir, far, all) {
  return all.some(({ pts, e, g }) => {
    const h = cross(dir, g), a = dot(e, h);
    if (Math.abs(a) < 1e-9) return false;
    const s = minus(from, pts[0]), u = dot(s, h) / a, q = cross(s, e), v = dot(dir, q) / a, r = dot(g, q) / a;
    return u >= 0 && v >= 0 && u + v <= 1 && r > 1e-4 && r < far;
  });
}

// Is there a floor to stand on, not deeper than 4 m below the eye? The first thing below it has to look up.
function floorUnder([u, y, v], all) {
  let deep = 4, up = false;
  for (const { pts, n, low, top } of all) {
    if (low[0] > u || top[0] < u || low[2] > v || top[2] < v || Math.abs(n[1]) < 0.3) continue;
    const under = y - (pts[0][1] - (n[0] * (u - pts[0][0]) + n[2] * (v - pts[0][2])) / n[1]);
    if (under <= 0 || under >= deep) continue;
    const turns = pts.map((p, k) => { const q = pts[(k + 1) % 3]; return (p[0] - u) * (q[2] - v) - (p[2] - v) * (q[0] - u); });
    if (turns.every((t) => t >= -1e-9) || turns.every((t) => t <= 1e-9)) [deep, up] = [under, n[1] > 0];
  }
  return up;
}

// Is there room for an eye before this place, on the side to which n looks? below: the station is below the ground, so nobody stands behind its walls.
function seen(at, n, all, below) {
  const x = cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n), y = cross(n, x), from = at.map((p, k) => p + n[k] * OFF), near = (c) => all.filter((t) => [0, 1, 2].every((k) => t.low[k] < c[k] + 1.3 && t.top[k] > c[k] - 1.3)), close = near(at);
  for (const i of [0, 1, -1]) for (const j of [0, 1, -1]) {
    const d = [0, 1, 2].map((k) => n[k] + (x[k] * i + y[k] * j) * 1.2), l = Math.hypot(...d), dir = d.map((v) => v / l);
    if (hits(from, dir, AWAY + 0.08, close)) continue;
    const eye = from.map((p, k) => p + dir[k] * AWAY), room = near(eye);
    if (below && !floorUnder(eye, all)) continue;
    if (![[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].every((way) => hits(eye, way, 1.2, room))) return true; // not in a column or a box
  }
  return false;
}

// All pairs of colours that lie in one place somewhere at a station, where one can see it: [square metres, what and where].
function flicker(all, below = false) {
  const planes = new Map(), found = new Map();
  for (const t of all) {
    let key = t.n.map((v) => Math.round(v * 250));
    t.sign = Math.sign(key.find((v) => v !== 0));
    key = key.map((v) => v * t.sign || 0).join();
    t.deep = t.far * t.sign;
    if (planes.has(key)) planes.get(key).push(t); else planes.set(key, [t]);
  }
  for (const l of planes.values()) {
    if (l.length < 2) continue;
    const n = l[0].n.map((v) => v * l[0].sign), a = cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n), U = a.map((v) => v / Math.hypot(...a)), V = cross(n, U);
    for (const t of l) {
      t.q = t.pts.map((p) => [dot(p, U), dot(p, V)]);
      if (area(t.q) < 0) t.q.reverse();
      t.b = [0, 1].flatMap((k) => [Math.min(t.q[0][k], t.q[1][k], t.q[2][k]), Math.max(t.q[0][k], t.q[1][k], t.q[2][k])]);
    }
    l.sort((p, q) => p.deep - q.deep);
    for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length && l[k].deep - l[i].deep < GAP; k++) {
      const p = l[i], q = l[k];
      if (p.b[0] >= q.b[1] || q.b[0] >= p.b[1] || p.b[2] >= q.b[3] || q.b[2] >= p.b[3]) continue;
      const sides = [1, -1].filter((g) => (p.both || p.sign === g) && (q.both || q.sign === g)); // from where the chip draws both
      if (!sides.length || !unlike(p, q)) continue;
      const c = common(p.q, q.q);
      if (c.length < 3 || area(c) < 0.002) continue;
      const [u, v] = [0, 1].map((j) => c.reduce((sum, r) => sum + r[j], 0) / c.length), at = [0, 1, 2].map((j) => U[j] * u + V[j] * v + n[j] * p.deep);
      const what = [p, q].map((t) => (t.paint ? `#${t.paint.slice(0, 3).map((h) => h.toString(16).padStart(2, '0')).join('')}` : 'a board')).sort().join(' and '), id = `${what} ${n.map((h) => Math.round(h))} ${p.sign === q.sign}`;
      const one = found.get(id) ?? { what, size: 0, spots: [] };
      one.size += area(c); one.spots.push({ size: area(c), at, sides: sides.map((g) => n.map((h) => h * g)) });
      found.set(id, one);
    }
  }
  return [...found.values()].filter(({ size }) => size > MOST).flatMap(({ what, size, spots }) => {
    const spot = spots.sort((p, q) => q.size - p.size).slice(0, 12).find(({ at, sides }) => sides.some((n) => seen(at, n, all, below)));
    return spot ? [`${what}, ${size.toFixed(1)} m², at [${spot.at.map((v) => v.toFixed(2)).join(', ')}] (along, up, across)`] : [];
  });
}

test('the check finds two faces in one place, but not what stands 1 cm before the other', () => {
  const wall = (z, paint, turned = false) => [[[0, 0, z], [2, 0, z], [2, 2, z]], [[0, 0, z], [2, 2, z], [0, 2, z]]].map((pts) => {
    if (turned) pts.reverse();
    const e = minus(pts[1], pts[0]), g = minus(pts[2], pts[0]), n = cross(e, g).map((v) => v / Math.hypot(...cross(e, g)));
    return { pts, e, g, n, far: dot(n, pts[0]), both: false, paint, kind: 0, light: [0, 0, 0], low: [0, 0, z], top: [2, 2, z] };
  });
  const red = [200, 0, 0, 0], blue = [0, 0, 200, 0];
  assert.equal(flicker([...wall(0, red), ...wall(0, blue)]).length, 1);
  assert.deepEqual(flicker([...wall(0, red), ...wall(0, red)]), [], 'the same colour');
  assert.deepEqual(flicker([...wall(0, red), ...wall(0.01, blue)]), [], '1 cm');
  assert.deepEqual(flicker([...wall(0, red), ...wall(0, blue, true)]), [], 'back to back: from each side one sees only one of them');
});

test('no wall flickers at any station', () => {
  const bad = [];
  for (const s of stations.list) {
    stations.need(s);
    bad.push(...flicker(trianglesOf(s), s.st.kind === 'under').map((text) => `${Object.values(s.st.codes)[0]} ${s.name}: ${text}`));
  }
  assert.deepEqual(bad, []);
});
