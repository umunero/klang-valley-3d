// Where trains change the track, and where tracks run into each other. At the end of a line a train leaves from the platform where it came in, and goes over to its own track a
// bit further on. The map has no rails for that. Here they become a third track that begins on the one and ends on the other: on a bridge of its own where the two lie apart, and
// below the ground in a wide hall instead of their round tubes. All of it is drawn by track.js.

import { sum } from '../core/math.js';

const SAME = 0.03; // metres: so near to another track it runs on that one
const LONG = 200; // no train needs more metres to change the track
const ENDS = 120; // all of that lies near the ends of a line, not more than so many points of the map from there
const FAR = 45; // metres: longer than any piece of a track
// The low walls beside a bridge and the walls of a cutting: their middle from that of the track. So wide is also the bed that has to be free of the walls of others.
const LOW = 2.27, WALL = 3;
const JOIN = 450; // metres from the end of a track: so far away tracks may run into each other
const STEP = 5, FINE = 0.02; // metres: how closely one looks where a wall has to stop

const mix = (list, i, f) => list[i - 1] + (list[i] - list[i - 1]) * f;

// A place beside a line, between two of its points: s along it, v to its right, or null past its ends.
function beside({ x, z, s }, px, pz, [from, to]) {
  let best = null;
  for (let i = Math.max(1, from); i <= Math.min(to, x.length - 1); i++) {
    const ax = x[i - 1], az = z[i - 1];
    if (Math.abs(ax - px) > FAR || Math.abs(az - pz) > FAR) continue;
    const dx = x[i] - ax, dz = z[i] - az, l = Math.sqrt(dx * dx + dz * dz) || 1, u = ((px - ax) * dx + (pz - az) * dz) / l;
    if ((u < 0 && i === 1) || (u > l && i === x.length - 1)) continue;
    const f = Math.max(0, Math.min(1, u / l)), ex = ax + dx * f - px, ez = az + dz * f - pz, far = Math.sqrt(ex * ex + ez * ez);
    if (!best || far < best.far) best = { far, i, f, ex, ez, s: mix(s, i, f), v: Math.sign((pz - az) * dx - (px - ax) * dz) * far };
  }
  return best;
}
// Where a line comes through the plane across another one at a place: s along it, v to the right of that other one, and how high, y. dx, dz: the direction of that one there.
function through({ x, y, z, s }, px, pz, dx, dz, [from, to]) {
  for (let i = Math.max(1, from); i <= to; i++) {
    const a = (x[i - 1] - px) * dx + (z[i - 1] - pz) * dz, b = (x[i] - px) * dx + (z[i] - pz) * dz;
    if (a * b > 0 || Math.abs(x[i] - px) > FAR || Math.abs(z[i] - pz) > FAR) continue;
    const f = a / (a - b || 1);
    return { s: mix(s, i, f), y: mix(y, i, f), v: (mix(z, i, f) - pz) * dx - (mix(x, i, f) - px) * dz };
  }
  return null;
}
// Which points of a line are near a place, up to LONG metres to both sides, if it passes there at all.
function reach({ x, z, s }, px, pz) {
  let near = -1, far = 0.3;
  for (let i = 1; i < x.length; i++) {
    if (i === ENDS) i = Math.max(i, x.length - ENDS);
    const ax = x[i - 1] - px, az = z[i - 1] - pz;
    if (Math.abs(ax) > FAR || Math.abs(az) > FAR) continue;
    const dx = x[i] - x[i - 1], dz = z[i] - z[i - 1], f = Math.max(0, Math.min(1, -(ax * dx + az * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * f, az + dz * f);
    if (d < far) [near, far] = [i, d];
  }
  if (near < 0) return null;
  const on = (k) => s[k] !== undefined && Math.abs(s[k] - s[near]) < LONG;
  let from = near, to = near;
  while (on(from - 1)) from--;
  while (on(to + 1)) to++;
  return [from, to];
}

// Beside each point of a crossing: how far to its right the two tracks lie, the left one first, and how much higher.
export function tracksBeside({ x, y, z, dx, dz, crossing }) {
  return Array.from(x, (_, i) => crossing.map(({ line, near }) => through(line, x[i], z[i], dx[i], dz[i], near)).map((q) => q && { v: q.v, up: q.y - y[i] }).sort((a, b) => a?.v - b?.v));
}

// The tracks of all crossings, as lines like those of the others. Below the ground the two tracks beside one learn from it where their tubes give way to the wide hall, `wides` as
// [from, to, wall], wall: where the one at its far end stands, as [s, axis], see withPoints() in cover.js.
export function crossingsOf(network, lines, terrain) {
  const out = [];
  for (const { l, ...packed } of network.switches) {
    const own = lines.filter((line) => line.l === l), [x, z] = ['x', 'z'].map((key) => sum(packed[key])), last = x.length - 1, mid = last >> 1;
    if (out.some((o) => Math.hypot(o.x[0] - x[0], o.z[0] - z[0]) < 20)) continue; // two lines share it
    const path = network.lines[l].paths.find((p) => reach(p, x[mid], z[mid])), way = path && reach(path, x[0], z[0]);
    if (!way) continue;
    const start = beside(path, x[0], z[0], way).s, end = beside(path, x[last], z[last], way).s + 20, p = [0, 0, 0];
    const find = (s) => { path.at(s, p); return own.map((line) => ({ line, near: reach(line, p[0], p[2]) })).find((q) => q.near); };
    const a = find(start), b = find(end);
    if (!a || !b || a.line === b.line) continue;
    const off = ({ line, near }, s) => { path.at(s, p); return Math.abs(beside(line, p[0], p[2], near).v); };
    let from = start, to = end;
    while (from < end && off(a, from) < SAME) from++;
    while (to > start && off(b, to) < SAME) to--;
    if (to - from < 20) continue;
    from--;
    to++;
    // Its points are those of the way of the trains.
    const s = [from, ...path.s.filter((v) => v > from + 0.5 && v < to - 0.5), to], n = s.length, at = s.map((v) => path.at(v, []));
    const line = { l, d: path.dir, s: Float64Array.from(s, (v) => v - from), tunnels: [], roofs: [], stations: [], crossing: [a, b], nb: new Float64Array(n) };
    ['x', 'y', 'z'].forEach((key, k) => { line[key] = Float64Array.from(at, (q) => q[k]); });
    line.dx = new Float32Array(n);
    line.dz = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p0 = at[Math.max(0, i - 1)], p1 = at[Math.min(n - 1, i + 1)], long = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
      line.dx[i] = (p1[0] - p0[0]) / long;
      line.dz[i] = (p1[2] - p0[2]) / long;
    }
    line.ground = Float32Array.from(at, ([px, , pz]) => terrain.at(px, pz));
    out.push(line);
    const first = [a, b].map((t) => beside(t.line, line.x[0], line.z[0], t.near).s);
    if (!a.line.tunnels.some(([p, q]) => first[0] > p && first[0] < q)) continue;
    const axis = [line.dx[n - 1], line.dz[n - 1]];
    line.tunnels.push([0, line.s[n - 1]]);
    line.wides = [[0, line.s[n - 1], null]];
    [a, b].forEach(({ line: t, near }, k) => {
      const wall = through(t, line.x[n - 1], line.z[n - 1], ...axis, near).s;
      (t.wides ??= []).push([Math.min(first[k], wall), Math.max(first[k], wall), [wall, axis]]);
    });
  }
  return out;
}

// The stretches between two places for which something is true.
function runs(from, to, is) {
  const out = [], n = Math.ceil((to - from) / STEP), at = (k) => from + ((to - from) * k) / n;
  const turn = (a, b) => { // is(a) and is(b) are different: where it changes
    const was = is(a);
    while (b - a > FINE) {
      const m = (a + b) / 2;
      if (is(m) === was) a = m;
      else b = m;
    }
    return (a + b) / 2;
  };
  let last = is(from), open = from;
  for (let k = 1; k <= n; k++) {
    const now = is(at(k));
    if (now === last) continue;
    if (now) open = turn(at(k - 1), at(k));
    else out.push([open, turn(at(k - 1), at(k))]);
    last = now;
  }
  if (last) out.push([open, to]);
  return out.filter(([a, b]) => b - a > 0.5);
}

// Where tracks run into each other, or across: the wall beside the one would stand on the bed of the other, in the way of its trains. There it is open, `gaps` as [from, to, side].
export function openWalls(lines) {
  // Walls stand on a bridge, or in a cutting a bit farther out: the way from the middle of a track to that of its wall, near point i.
  const edge = ({ y, ground }, i) => (Math.min(y[i] - ground[i], y[i - 1] - ground[i - 1]) < 0.15 ? WALL : LOW);
  const open = (t, [a, b], u, near) => {
    // From where to where could that be? Two tracks beside each other have no wall in between anyway, see twin() in track.js.
    let from = -1, to = -1;
    for (let i = a; i <= b; i++) {
      const q = beside(u, t.x[i], t.z[i], near);
      if (!q || q.far > 2 * WALL || (q.far > 2.5 && t.nb[i] * (q.ez * t.dx[i] - q.ex * t.dz[i]) > 0)) continue;
      if (from < 0) from = i;
      to = i;
    }
    if (from < 0) return;
    const on = (s, side) => {
      let i = Math.max(1, from);
      while (i < t.s.length - 1 && t.s[i] < s) i++;
      const f = (s - t.s[i - 1]) / (t.s[i] - t.s[i - 1]), v = edge(t, i) * side, q = beside(u, mix(t.x, i, f) - mix(t.dz, i, f) * v, mix(t.z, i, f) + mix(t.dx, i, f) * v, near);
      return !!q && q.far < edge(u, q.i) && Math.abs(mix(u.y, q.i, q.f) - mix(t.y, i, f)) < 0.5;
    };
    for (const side of [-1, 1]) for (const [p, q] of runs(t.s[Math.max(a, from - 1)], t.s[Math.min(b, to + 1)], (s) => on(s, side))) (t.gaps ??= []).push([p, q, side]);
  };
  for (const t of lines) {
    const last = t.s.length - 1, long = t.s[last], ends = [];
    let a = last, b = 0;
    while (a > 0 && long - t.s[a] < JOIN) a--;
    while (b < last && t.s[b] < JOIN) b++;
    for (const [from, to] of a <= b ? [[0, last]] : [[0, b], [a, last]]) {
      const passing = []; // others that do not end near here
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = from; i <= to; i++) {
        x0 = Math.min(x0, t.x[i]);
        x1 = Math.max(x1, t.x[i]);
        z0 = Math.min(z0, t.z[i]);
        z1 = Math.max(z1, t.z[i]);
      }
      for (const u of lines) {
        if (u === t) continue;
        const n = u.s.length - 1;
        for (let i = 0, first = -1; i <= n; ) {
          const away = Math.max(x0 - u.x[i], u.x[i] - x1, z0 - u.z[i], u.z[i] - z1);
          if (away < 2 * WALL && first < 0) first = i;
          if (first >= 0 && (away >= 2 * WALL || i === n)) {
            const near = [Math.max(0, first - 1), i];
            open(t, [from, to], u, near);
            if (u.s[near[0]] > JOIN && u.s[n] - u.s[i] > JOIN) passing.push([u, near]);
            first = -1;
          }
          i += Math.max(1, Math.floor((away - 2 * WALL) / 12)); // two points are not farther apart
        }
      }
      for (const [u, near] of passing) {
        open(u, near, t, [from, to]);
        for (const [w, there] of passing) if (w !== u) open(u, near, w, there); // three or four tracks side by side: each knows only its next neighbour
      }
    }
  }
}
