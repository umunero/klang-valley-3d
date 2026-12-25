// Stations whose platforms lie elsewhere than the map says: puts them, and the tracks through them, where they really are.
// It works on the data as it is written to transit.bin (centimetre steps along each track), at the end of `npm run data:build`
// or alone, without writing the map files anew: `npm run data:stations`. Doing it twice changes nothing.

import { gunzipSync, gzipSync } from 'node:zlib';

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

const LEVEL = 60; // so far from the middle the tracks are level and straight: the longest train and a bit more
const BEND = 110; // and within so many metres more they are back at their old place, sideways
const STEP = 6; // metres between the numbers in `lanes`, as in shared/station.js

const sum = (steps, k) => { let v = 0; return steps.map((d) => (v += d) / k); };
const steps = (list, k) => { let last = 0; return list.map((v) => { const q = Math.round(v * k), d = q - last; last = q; return d; }); };
const read3 = (p) => ({ x: sum(p.x, 100), y: sum(p.y, 100), z: sum(p.z, 100) });
const round = (v) => Math.round(v * 100) / 100;
const smooth = (t) => t * t * (3 - 2 * t);

const codesOf = (st) => Object.values(st.codes);

export function settle(data, places = PLACES) {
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
  return data;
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
