// What lies over the rails: nothing, a street that crosses the open cutting, or a tunnel. One place for what is drawn (track.js) and for the light and the
// sounds in a train, which has its own line along the same rails (network.js). Places are metres along that line, s for each of its points.

import { COVERS } from '../../shared/overtracks.js';

const ROOF = 5.4; // metres: rails this deep are in a tunnel. Those of a half-sunken station lie 5.22 m deep
const MOUTH = 5.1, FAR = 8; // it goes on until they are no deeper than this, or its tube would come out of the ground, but not farther than so many metres
const END = 4; // at the end of a line it goes on to there, if the rails stay as deep as this: no pit in the street
const GAP = 15; // two tunnels with less than this between them are one
const SIDE = 20, LEVEL = 3; // so far beside the middle of a station, and above or below its rails, a track still belongs to it
const BESIDE = 8; // so far beside the middle of a roof a track still runs under it
const NEAR = 0.3; // a point of the map so close to where something begins moves there

// The tunnels of a line, as [from, to]. depth: how far below the ground the rails are at each point.
export function tunnelsOf(s, depth) {
  const last = s.length - 1, out = [];
  const place = (i, k, deep) => s[i] + ((s[k] - s[i]) * (depth[i] - deep)) / (depth[i] - depth[k]); // where it is so deep: between i, which is deeper, and k
  const end = (i, step) => {
    if (i + step < 0 || i + step > last) return s[i];
    const edge = place(i, i + step, ROOF);
    for (let k = i; ; k += step) {
      const q = k + step;
      if (q < 0 || q > last) return s[k];
      const to = depth[q] < MOUTH ? place(k, q, MOUTH) : s[q];
      if (Math.abs(to - edge) >= FAR) return edge + step * FAR;
      if (depth[q] < MOUTH) return to;
    }
  };
  for (let i = 0; i <= last; i++) {
    if (depth[i] <= ROOF) continue;
    const from = end(i, -1), before = out.at(-1);
    while (i < last && depth[i + 1] > ROOF) i++;
    if (before && from - before[1] < GAP) before[1] = end(i, 1);
    else out.push([from, end(i, 1)]);
  }
  if (!out.length) return out;
  const first = out[0], final = out.at(-1);
  let i = 0, k = last;
  while (s[i] < first[0] && depth[i] > END) i++;
  if (s[i] >= first[0]) first[0] = s[0];
  while (s[k] > final[1] && depth[k] > END) k--;
  if (s[k] <= final[1]) final[1] = s[last];
  return out;
}

// The last point that is less than so many metres on: those in between are too far away from a place, too.
function onward(s, i, metres) {
  const to = s[i] + metres;
  while (i + 1 < s.length && s[i + 1] < to) i++;
  return i;
}

// Where a line runs through a station, as [from, to], or null. hall: its middle x, z, its axis tx, tz, half its length long, and how high its rails are, ys.
export function within({ x, y, z, s }, hall) {
  const { long } = hall;
  let a = -1, b = -1;
  for (let i = 0; i < x.length; i++) {
    const dx = x[i] - hall.x, dz = z[i] - hall.z, away = Math.max(dx, -dx, dz, -dz) - long - SIDE;
    if (away > 0) {
      i = onward(s, i, away);
      continue;
    }
    if (Math.abs(dx * hall.tx + dz * hall.tz) > long || Math.abs(dz * hall.tx - dx * hall.tz) > SIDE || !hall.ys.some((v) => Math.abs(v - y[i]) < LEVEL)) continue;
    if (a < 0) a = i;
    b = i;
  }
  if (a < 0) return null;
  // On to the wall at its end
  const wall = (i, k) => {
    if (k < 0 || k === x.length) return s[i];
    const [u, v] = [i, k].map((q) => (x[q] - hall.x) * hall.tx + (z[q] - hall.z) * hall.tz);
    return Math.abs(v) > long ? s[i] + ((s[k] - s[i]) * (long - Math.abs(u))) / (Math.abs(v) - Math.abs(u)) : s[i];
  };
  return [wall(a, a - 1), wall(b, b + 1)];
}

// The place of a line next to a point, or null if it passes farther away than `far`.
export function beside({ x, z, s }, [px, pz], far = BESIDE) {
  let best = far, place = null;
  for (let i = 1; i < x.length; i++) {
    const ax = x[i - 1] - px, az = z[i - 1] - pz, away = Math.max(ax, -ax, az, -az) - 60;
    if (away > 0) {
      i = Math.max(i, onward(s, i - 1, away));
      continue;
    }
    const dx = x[i] - x[i - 1], dz = z[i] - z[i - 1], t = Math.max(0, Math.min(1, -(ax * dx + az * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * t, az + dz * t);
    if (d < best) [best, place] = [d, s[i - 1] + (s[i] - s[i - 1]) * t];
  }
  return place;
}

// What is left of a stretch without others.
const without = ([a, b], others) => {
  for (const [p, q] of others) {
    if (p <= a && q > a) a = q;
    if (q >= b && p < b) b = p;
  }
  return b - a > 0.5 ? [a, b] : null;
};

// Everything over a line. sunken: the half-sunken stations, as for within(): a tunnel that ends just before one goes on up to its wall.
// Returns the tunnels, the roofs as [from, to, entry of COVERS], and where the line runs through such a station.
export function coverOf(line, depth, sunken) {
  const { s } = line, stations = sunken.map((st) => within(line, st)).filter(Boolean), tunnels = tunnelsOf(s, depth), roofs = [];
  for (const t of tunnels) for (const [a, b] of stations) {
    if (t[1] < b && a - t[1] < GAP) t[1] = a;
    if (t[0] > a && t[0] - b < GAP) t[0] = b;
  }
  for (const cover of COVERS) {
    const ends = [cover.from, cover.to].map((p) => beside(line, p));
    if (ends.includes(null)) continue;
    const roof = without(ends.sort((a, b) => a - b), [...tunnels, ...stations]);
    if (!roof) continue;
    // Not over another line that passes far below
    const i = s.findIndex((v) => v > (roof[0] + roof[1]) / 2);
    if (depth[i] < ROOF + 0.2 && depth[i] > 0) roofs.push([...roof, cover]);
  }
  return { tunnels, roofs, stations };
}

// Where it is dark in a train: tunnels, and roofs, which may go on where a tunnel ends.
function darkOf({ tunnels, roofs }) {
  const out = [];
  for (const [a, b] of [...tunnels, ...roofs].sort((p, q) => p[0] - q[0])) {
    if (out.length && a - out.at(-1)[1] < 1) out.at(-1)[1] = Math.max(b, out.at(-1)[1]);
    else out.push([a, b]);
  }
  return out;
}

// The ways of the trains get the tunnels as they are drawn, for the light and the sounds. Until then they have those of the map, which begin up to 50 m away from there.
export function dig(paths, terrain, sunken) {
  for (const path of paths) {
    const { x, y, z } = path, cover = coverOf(path, Float32Array.from(x, (v, i) => terrain.at(v, z[i]) - y[i]), sunken);
    path.tunnels = cover.tunnels;
    path.dark = darkOf(cover);
  }
}

// The same line with points of its own at some places, so that what begins there begins right there. places: [metres, axis], the axis [dx, dz] if what stands there is
// square to a station and not to the line. line: x, y, z, s, its direction dx, dz, the height of the ground, and nb, how far to the right the other track is, 0 for none.
// no: which point of the map each one is, -1 for a new one.
export function withPoints(line, places) {
  const { s, nb } = line, last = s.length - 1, list = [];
  for (const [p, axis] of places.filter(([p]) => p > s[0] + NEAR && p < s[last] - NEAR).sort((a, b) => a[0] - b[0])) {
    if (list.length && p - list.at(-1).p < 0.05) list.at(-1).axis ??= axis;
    else list.push({ p, axis });
  }
  if (!list.length) return { ...line, no: Int32Array.from(s, (_, i) => i) };
  const from = new Int32Array(last + 1 + list.length), part = new Float64Array(from.length), no = new Int32Array(from.length).fill(-1), axes = [];
  let n = 0, k = 0;
  const put = ({ p, axis }) => {
    let i = from[n - 1];
    while (s[i + 1] <= p) i++;
    if (axis) axes.push([n, axis]);
    from[n] = i;
    part[n++] = (p - s[i]) / (s[i + 1] - s[i]);
  };
  for (let i = 0; i <= last; i++) {
    while (k < list.length && list[k].p < s[i] - NEAR) put(list[k++]);
    no[n] = i;
    if (k < list.length && list[k].p <= s[i] + NEAR) put(list[k++]);
    else from[n++] = i;
  }
  const out = { ...line, no: no.subarray(0, n) };
  for (const key of ['x', 'y', 'z', 's', 'dx', 'dz', 'nb', 'ground']) {
    const old = line[key], list = (out[key] = new Float64Array(n));
    for (let q = 0; q < n; q++) {
      const i = from[q];
      list[q] = part[q] ? old[i] + (old[i + 1] - old[i]) * part[q] : old[i];
    }
  }
  for (let q = 0; q < n; q++) if (part[q] && !(nb[from[q]] * nb[from[q] + 1] > 0)) out.nb[q] = 0; // the other track begins or ends in between
  for (const [q, [ax, az]] of axes) {
    const way = Math.sign(out.dx[q] * ax + out.dz[q] * az) || 1;
    out.dx[q] = ax * way;
    out.dz[q] = az * way;
  }
  return out;
}
