// Stations whose platforms lie elsewhere than the map says: puts them, and the tracks through them, where they really are.
// It works on the data as it is written to transit.bin (centimetre steps along each track), at the end of `npm run data:build`
// or alone, without writing the map files anew: `npm run data:stations`. Doing it twice changes nothing.

import { gunzipSync, gzipSync } from 'node:zlib';
import { pairTracks } from './site.mjs';

// code: of the station. at: the middle of its platforms. rails: how high the rails of the two directions lie.
// walls: only for platforms that lie one above the other on the same side of the tracks. u: from the middle to the walls at both
//   ends, v: where the wall behind the platforms stands (in station coordinates, so v < 0 is to the left of the first direction).
// ramps: for each of the two tracks, how far before and behind the middle the old heights go on.
export const PLACES = [
  {
    // Bukit Bintang, looked up on 25 December 2026. The map has the inside of the station (its hall, escalators and platforms), and the middle of
    // the real platforms lies 43.5 m further south-west than its stopping points. The heights come from the cross-section of the
    // engineers: the rails lie 13.5 m one above the other. See docs/places/bukitbintang-mrt.md.
    code: 'KG18A', at: [-102.05, 1285.93], rails: [21.32, 34.82], walls: { u: 46.4, v: -11.6 },
    ramps: [[-740, 560], [-420, 400]],
  },
];

// Tunnels that ran into each other. The map knows only where they lie, not how deep, and the tube around a track is 5.2 m high: so far have two
// tracks to be apart where one lies above the other. The real depths are not known. The lower track dips here, and where one of
// two tracks beside each other goes down below the other, it swings out a little first, because there they lie only 4.1 m apart.
// line, d: which track. points: [x, z, height of the rails, metres to the right of where the map has it], in the direction of the trains. The first
// and the last are at least 55 m from the middle of a station, so that its platforms stay as they are, and say only where the old heights end and begin again. tests/tunnels.test.js looks at all tunnels.
export const BENDS = [
  // From Tun Razak Exchange to Bukit Bintang, below the track to Kajang.
  { line: 'KG', d: 0, points: [[902, 1604], [886, 1557, 19.9], [835, 1416, 18.6], [751, 1193, 17.4], [628, 1115, 16.5], [513, 1082, 17.4], [334, 1078]] },
  // South of Tun Razak Exchange: up beside the track to Kajang, with both tracks of the Putrajaya Line below them.
  { line: 'KG', d: 0, points: [[1069, 2159], [1052, 2102, 28.3], [1035, 2044, 29], [1017, 1987, 28.9], [1000, 1930, 28.2, -1], [983, 1872, 26, -1.5], [965, 1815, 23.3, -1.5], [948, 1758, 21, -1.2], [937, 1720]] },
  { line: 'PY', d: 1, points: [[1013, 2296], [1045, 2181, 22.3], [1033, 2033, 22.9], [1001, 1917, 22.9], [978, 1831, 22.4], [961, 1742, 21.2], [954, 1716]] },
  { line: 'PY', d: 0, points: [[954, 1714], [967, 1751, 27.5, -0.5], [978, 1810, 25.2, -1.5], [991, 1869, 23.9, -1.5], [1009, 1926, 23.2, -1.3], [1027, 1983, 22.9, -0.7], [1040, 2042, 22.7], [1052, 2101, 22.5], [1055, 2160]] },
  // North of Tun Razak Exchange, below the track to Putrajaya.
  { line: 'PY', d: 1, points: [[920, 1603], [891, 1484, 22.8], [871, 1397, 23.6, 0], [858, 1339, 23.9, -0.4], [852, 1289, 24.4, -0.4], [849, 1249]] },
  // On both sides of Ampang Park. South of it the upper track dips below the Kelana Jaya Line.
  { line: 'PY', d: 1, points: [[742, -109], [745, -198, 17], [742, -258, 17.3], [738, -287, 18.2], [734, -316, 19.3], [729, -346, 20.2], [725, -365]] },
  { line: 'PY', d: 1, points: [[699, -483], [687, -520, 19.2], [666, -576, 17.5], [645, -632]] },
  // Three places where the tracks came up out of the ground long before the tunnel of the map ends, so that streets lay on the rails like planks. Now a train
  // fits under them. Behind KL Sentral, under Jalan Stesen Sentral 5: the tunnel ends where the map has its mouth.
  { line: 'KT', d: 0, points: [[-2972.4, 2750.4], [-3078.5, 2815.3, 30.2], [-3120.7, 2850.6, 29], [-3157.2, 2884.7, 28.45], [-3188.2, 2917.3, 29.5], [-3220.5, 2955.4, 31.7], [-3252.7, 2993.8, 34], [-3275, 3020.2]] },
  { line: 'KT', d: 1, points: [[-3275.7, 3014.1], [-3256.4, 2991.2, 34.2], [-3224.3, 2952.9, 31.9], [-3192, 2914.8, 29.6], [-3160.9, 2882.3, 28.45], [-3124.1, 2848.5, 29], [-3081.9, 2813.1, 30.2], [-2978.3, 2744.1]] },
  // North of Sri Rampai, where Jalan 1/27A crosses the open cutting (COVERS in shared/overtracks.js).
  { line: 'KJ', d: 0, points: [[2844.6, -4604.2], [2836.4, -4641.3, 77.85], [2825, -4679.6, 79.55], [2812.5, -4717.6, 81], [2796.9, -4765.1]] },
  { line: 'KJ', d: 1, points: [[2782, -4823.2], [2800.4, -4766.8, 81.85], [2814.4, -4724.1, 81.05], [2828.5, -4681.3, 79.5], [2840, -4643, 77.85], [2849.2, -4601]] },
  // West of Stadium Shah Alam, under the service roads at the stadium. Up to the mouth of the map it would be too steep, the track has to climb to its viaduct.
  { line: 'SA', d: 0, points: [[-18427, 8708.6], [-18476.9, 8712.3, 30.65], [-18516.8, 8715.2, 29.65], [-18576.6, 8719.6, 26.95], [-18656.4, 8725.4, 23.2], [-18745.5, 8737.8, 18.95], [-18801.6, 8748.1, 16.3], [-18844, 8755.2, 14.7], [-18883.4, 8762, 13.95], [-18932.4, 8772.2]] },
  { line: 'SA', d: 1, points: [[-18934, 8763], [-18885.1, 8752.6, 13.95], [-18845.5, 8746.8, 14.7], [-18803, 8739.9, 16.3], [-18747.2, 8728.5, 18.95], [-18657.7, 8719.9, 23.2], [-18577.9, 8714.4, 26.95], [-18518, 8710.3, 29.65], [-18478.1, 8707.4, 30.6], [-18428.2, 8703.8]] },
];

const LEVEL = 60; // so far from the middle the tracks are level and straight: the longest train and a bit more
const BEND = 110; // and within so many metres more they are back at their old place, sideways
const STEP = 6; // metres between the numbers in `lanes`, as in shared/station.js

const sum = (steps, k) => { let v = 0; return steps.map((d) => (v += d) / k); };
const steps = (list, k) => { let last = 0; return list.map((v) => { const q = Math.round(v * k), d = q - last; last = q; return d; }); };
const read3 = (p) => ({ x: sum(p.x, 100), y: sum(p.y, 100), z: sum(p.z, 100) });
const round = (v) => Math.round(v * 100) / 100;
const smooth = (t) => t * t * (3 - 2 * t);

const codesOf = (st) => Object.values(st.codes);

export function settle(data, places = PLACES, bends = places === PLACES ? BENDS : []) {
  for (const place of places) {
    const st = data.stations.find((s) => codesOf(s).includes(place.code));
    if (!st) throw new Error(`no station ${place.code}`);
    const [x, z] = place.at;
    if (Math.hypot(st.x - x, st.z - z) < 0.02 && st.ys.every((y, i) => Math.abs(y - place.rails[i]) < 0.02)) continue; // done before
    Object.assign(st, { x, z });
    for (const stop of st.stops) {
      const [before, behind] = place.ramps[stop.d], rail = place.rails[stop.d];
      for (const p of [...data.paths, ...data.tracks]) {
        if (p.l !== stop.l || p.d !== stop.d) continue;
        const line = read3(p), middle = along(line, x, z), long = metres(line).at(-1);
        if (middle === null) continue; // a piece of the track somewhere else
        lay(line, st, middle, stop.d ? [-behind, -before] : [before, behind], rail);
        for (const k of ['x', 'y', 'z']) p[k] = steps(line[k], 100);
        if (!data.paths.includes(p)) continue;
        // The stops count metres along the path. Those behind this one move along with it: the path is a few centimetres longer now.
        const after = read3(p), more = metres(after).at(-1) - long;
        for (const q of data.stations.flatMap((other) => other.stops)) if (q !== stop && q.l === p.l && q.d === p.d && q.s > middle) q.s = round(q.s + more);
        stop.s = round(along(after, x, z));
      }
      // Both platforms are on the left of the first direction, so on the right of the other one.
      if (place.walls) stop.side = stop.d === 0 ? -1 : 1;
    }
    Object.assign(st, { ys: [...place.rails], y: place.rails[0], ...(place.walls && { walls: place.walls }) });
    st.lanes = st.lanes.map((lane, i) => {
      const line = read3(data.tracks.find((q) => q.l === st.stops[0].l && q.d === i && along(read3(q), x, z) !== null)), middle = (lane.length - 1) / 2;
      return lane.map((_, k) => round(beside(line, st, (k - middle) * STEP)));
    });
  }
  bendAll(data, bends);
  return data;
}

function bendAll(data, bends) {
  const moved = [];
  for (const bend of bends) {
    const l = data.lines.findIndex((q) => q.id === bend.line);
    for (const p of [...data.paths, ...data.tracks]) {
      if (p.l !== l || p.d !== bend.d) continue;
      const line = read3(p), knots = bend.points.map(([x, z, y, aside = 0]) => ({ s: along(line, x, z), y, aside }));
      if (knots.every((q) => q.s === null)) continue; // a piece of the track somewhere else
      if (knots.some((q, i) => q.s === null || (i && q.s <= knots[i - 1].s))) throw new Error(`the points of ${bend.line} at ${bend.points[0]} do not follow the track`);
      const s = metres(line);
      if (knots.slice(1, -1).every((q) => Math.abs(between(s, line.y, q.s) - q.y) < 0.03)) continue; // done before
      const long = s.at(-1), end = knots.at(-1).s;
      bendTrack(line, s, knots);
      for (const k of ['x', 'y', 'z']) p[k] = steps(line[k], 100);
      if (data.paths.includes(p)) {
        const more = metres(read3(p)).at(-1) - long;
        for (const q of data.stations.flatMap((st) => st.stops)) if (q.l === p.l && q.d === p.d && q.s >= end) q.s = round(q.s + more);
      } else s.forEach((v, i) => v >= knots[0].s && v <= end && moved.push([line.x[i], line.z[i]]));
    }
  }
  if (!moved.length) return;
  // Which track lies beside which one: anew, but only there.
  const all = data.tracks.map((t) => ({ ...read3(t), own: [[0, t.x.length - 1]] }));
  pairTracks(all);
  data.tracks.forEach((t, k) => {
    const nb = sum(t.nb, 10), { x, z } = all[k];
    t.nb = steps(nb.map((v, i) => (moved.some(([a, b]) => Math.abs(a - x[i]) < 8 && Math.abs(b - z[i]) < 8) ? all[k].nb[i] : v)), 10);
  });
}

// A value at a place along a track.
function between(s, list, at) {
  let i = 1;
  while (i < s.length - 1 && s[i] < at) i++;
  return list[i - 1] + ((list[i] - list[i - 1]) * (at - s[i - 1])) / (s[i] - s[i - 1]);
}

// Lays a track through the heights of all knots without a kink, as a bent ruler lies (a cubic spline), and moves it sideways.
function bendTrack(line, s, knots) {
  const n = knots.length, last = n - 1, slope = (q, way) => (between(s, line.y, q + way * 10) - between(s, line.y, q)) / (way * 10);
  for (const i of [0, last]) knots[i].y = between(s, line.y, knots[i].s);
  // The slope at every knot: given at both ends, in between so that the bend goes on evenly.
  const m = knots.map(() => 0), a = [], b = [];
  m[0] = slope(knots[0].s, -1);
  m[last] = slope(knots[last].s, 1);
  for (let i = 1; i < last; i++) {
    const h0 = knots[i].s - knots[i - 1].s, h1 = knots[i + 1].s - knots[i].s;
    const right = 3 * ((h1 * (knots[i].y - knots[i - 1].y)) / h0 + (h0 * (knots[i + 1].y - knots[i].y)) / h1);
    const w = 2 * (h0 + h1) - (i > 1 ? h1 * a[i - 1] : 0);
    a[i] = h0 / w;
    b[i] = (right - h1 * (i > 1 ? b[i - 1] : m[0]) - (i === last - 1 ? h0 * m[last] : 0)) / w;
  }
  for (let i = last - 1; i > 0; i--) m[i] = b[i] - (i === last - 1 ? 0 : a[i] * m[i + 1]);
  const x = [...line.x], z = [...line.z];
  for (let i = 0, k = 0; i < s.length; i++) {
    if (s[i] <= knots[0].s || s[i] >= knots[last].s) continue;
    while (s[i] > knots[k + 1].s) k++;
    const p = knots[k], q = knots[k + 1], h = q.s - p.s, t = (s[i] - p.s) / h, u = 1 - t;
    line.y[i] = p.y * u * u * (1 + 2 * t) + q.y * t * t * (3 - 2 * t) + h * t * u * (m[k] * u - m[k + 1] * t);
    const v = p.aside + (q.aside - p.aside) * smooth(t);
    if (!v) continue;
    const j = Math.max(1, i), e = Math.min(s.length - 1, i + 1), dx = x[e] - x[j - 1], dz = z[e] - z[j - 1], l = Math.hypot(dx, dz) || 1;
    line.x[i] -= (dz / l) * v;
    line.z[i] += (dx / l) * v;
  }
}

// The way along a track up to every point.
function metres({ x, z }) {
  const s = [0];
  for (let i = 1; i < x.length; i++) s.push(s[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]));
  return s;
}

// How far along a track the place closest to x, z lies. Null if the track is not there.
function along(line, x, z) {
  const s = metres(line);
  let best = 12, at = null;
  for (let i = 1; i < s.length; i++) {
    const dx = line.x[i] - line.x[i - 1], dz = line.z[i] - line.z[i - 1], l = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - line.x[i - 1]) * dx + (z - line.z[i - 1]) * dz) / l));
    const d = Math.hypot(line.x[i - 1] + dx * t - x, line.z[i - 1] + dz * t - z);
    if (d < best) [best, at] = [d, s[i - 1] + Math.sqrt(l) * t];
  }
  return at;
}

// How far to the side of the axis of a station a track lies, u metres along it.
function beside({ x, z }, st, u) {
  for (let i = 1; i < x.length; i++) {
    const [a, b] = [i - 1, i].map((k) => [(x[k] - st.x) * st.tx + (z[k] - st.z) * st.tz, -(x[k] - st.x) * st.tz + (z[k] - st.z) * st.tx]);
    if (Math.abs(a[1]) > 20 || (a[0] - u) * (b[0] - u) > 0 || a[0] === b[0]) continue;
    return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]);
  }
  return 0;
}

// Lays a track level and straight through its station, and from there smoothly back to its old heights and its old place.
function lay(line, st, middle, [before, behind], rail) {
  const s = metres(line).map((v) => v - middle), at = (list, q) => { let i = 1; while (i < s.length - 1 && s[i] < q) i++; const t = (q - s[i - 1]) / (s[i] - s[i - 1]); return list[i - 1] + (list[i] - list[i - 1]) * t; };
  const ends = [before, behind].map((q) => ({ q, y: at(line.y, q), slope: (at(line.y, q + 5) - at(line.y, q - 5)) / 10 }));
  for (let i = 0; i < s.length; i++) {
    if (s[i] < before || s[i] > behind) continue;
    const { q, y, slope } = ends[s[i] < 0 ? 0 : 1], a = Math.abs(s[i]);
    if (a <= LEVEL) line.y[i] = rail;
    else {
      // A curve that begins level at the platform and ends as high and as steep as the old track is there.
      const long = Math.abs(q) - LEVEL, t = (a - LEVEL) / long;
      line.y[i] = rail + (y - rail) * smooth(t) + slope * Math.sign(q) * long * (t * t * t - t * t);
    }
    const w = a <= LEVEL ? 1 : a >= LEVEL + BEND ? 0 : 1 - smooth((a - LEVEL) / BEND);
    if (!w) continue;
    const v = -(line.x[i] - st.x) * st.tz + (line.z[i] - st.z) * st.tx;
    line.x[i] += v * w * st.tz;
    line.z[i] -= v * w * st.tx;
  }
}

export const read = (bytes) => JSON.parse(gunzipSync(bytes));
export const write = (data) => gzipSync(Buffer.from(JSON.stringify(data)), { level: 9 });
