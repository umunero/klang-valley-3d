// The ways from the doors of ticket halls over the footbridges of the map down to the street, for shared/footways.js: `npm run data:footways` writes
// that file, and tests/footways.test.js looks whether it still fits the map.

import { inWorld } from '../../shared/geo.js';
import { STAIRS } from '../../shared/footways.js';
import { ROAD } from '../../shared/kinds.js';
import { EXIT, stationLayout, toWorld } from '../../shared/station.js';
import { findWay } from '../../src/world/ways.js';
import { tileAt } from '../../tests/map.js';
import { network, planner, terrain } from '../../tests/place.js';

const AROUND = 400; // metres around the station that are looked at
const SAME = 0.6, STOREY = 1.5; // two points so close are one place
const DOWN = 0.3; // metres over the ground: there people stand in the street
const GAIN = 5; // a foot counts where the way in over the bridge is so many metres shorter than the one from there to an exit and up its stairs
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const round = (v, k) => Math.round(v * k) / k;

function tilesIn({ x0, z0, x1, z1 }) {
  const out = [];
  for (let i = Math.floor(x0 / 1000); i <= Math.floor(x1 / 1000); i++) for (let j = Math.floor(z0 / 1000); j <= Math.floor(z1 / 1000); j++) if (inWorld(i, j)) out.push(tileAt(i, j));
  return out;
}

// The raised ways around a place as points with links. One way may begin in the middle of another one.
function net({ x, z }) {
  const ways = tilesIn({ x0: x - AROUND, x1: x + AROUND, z0: z - AROUND, z1: z + AROUND }).flatMap((t) => t.roads.filter((e) => e.lift && e.cls >= ROAD.plaza)
    .map((e) => Array.from({ length: e.n }, (_, i) => [t.ox + e.pts[i * 2], t.oz + e.pts[i * 2 + 1], e.lift[i]])));
  const ends = ways.flatMap((w) => [w[0], w.at(-1)]), points = [], links = [];
  const point = (p) => {
    const i = points.findIndex((q) => far(p, q) < SAME && Math.abs(p[2] - q[2]) < STOREY);
    return i < 0 ? links.push([]) && points.push(p) - 1 : i;
  };
  for (const way of ways) {
    let last = point(way[0]);
    for (let k = 1; k < way.length; k++) {
      const [a, b] = [way[k - 1], way[k]], l = far(a, b) || 1, on = [[1, b]];
      for (const e of ends) {
        const t = ((e[0] - a[0]) * (b[0] - a[0]) + (e[1] - a[1]) * (b[1] - a[1])) / (l * l), q = a.map((v, i) => v + (b[i] - v) * t);
        if (t * l > SAME && (1 - t) * l > SAME && far(e, q) < SAME && Math.abs(e[2] - q[2]) < STOREY) on.push([t, e]);
      }
      for (const [, p] of on.sort((m, n) => m[0] - n[0])) {
        const i = point(p), d = far(points[last], points[i]);
        if (i === last) continue;
        links[last].push([i, d]);
        links[i].push([last, d]);
        last = i;
      }
    }
  }
  return { points, links };
}

// Metres in the street from a place to the nearest exit with stairs.
function toExit(st, [x, z]) {
  const exits = planner.exits[st.id].filter((e) => !e.way), xs = [x, ...exits.map((e) => e.x)], zs = [z, ...exits.map((e) => e.z)];
  const box = { x0: Math.min(...xs) - 260, x1: Math.max(...xs) + 260, z0: Math.min(...zs) - 260, z1: Math.max(...zs) + 260 };
  const steps = findWay(tilesIn(box), { from: { x, z, lift: 0 }, to: exits.map((e) => ({ x: e.x, z: e.z })), box }, terrain);
  let step;
  do step = steps.next();
  while (!step.done);
  const { points, goal } = step.value, all = [[x, z]];
  for (let i = 0; i < points.length; i += 3) all.push([points[i], points[i + 1]]);
  all.push([exits[goal].x, exits[goal].z]);
  return all.reduce((sum, p, i) => sum + (i && far(p, all[i - 1])), 0);
}

// For each door the feet that are worth it: { code, u, side, metres, way }, the way from the door down. street: metres to the hall by the stairs.
export function footways() {
  const out = [];
  for (const st of network.stations) for (const door of [...st.doors, ...(st.exits ?? []).filter((e) => e.open)]) {
    const { v0, v1, hall } = stationLayout(st), wall = door.side > 0 ? v1 : v0, { points, links } = net(st), high = ([x, z]) => [x, z, st.y + hall.y - terrain.at(x, z)];
    // An exit with an open landing: through its door and over the landing onto the bridge.
    const first = door.open ? [toWorld(st, door.u, wall), toWorld(st, door.u, wall + door.side * (door.out + EXIT / 2))].map(high) : [], at = first.at(-1) ?? toWorld(st, door.u, wall);
    const start = points.reduce((best, p, i) => (p[2] > STOREY && far(p, at) < far(points[best] ?? [Infinity, 0], at) ? i : best), -1);
    if (!(far(points[start] ?? [Infinity, 0], at) < (door.open ? 3 : 0.5))) throw new Error(`${st.name}: no bridge at the door ${door.u}`);
    const metres = points.map(() => Infinity), before = [], todo = new Set([start]);
    metres[start] = first.length ? far(first[0], first[1]) + far(first[1], points[start]) : 0;
    while (todo.size) {
      const i = [...todo].reduce((a, b) => (metres[a] < metres[b] ? a : b));
      todo.delete(i);
      if (points[i][2] < DOWN) continue; // down in the street
      for (const [k, d] of links[i]) if (metres[i] + d < metres[k]) {
        [metres[k], before[k]] = [metres[i] + d, i];
        todo.add(k);
      }
    }
    for (const [i, p] of points.entries()) {
      if (p[2] >= DOWN || metres[i] === Infinity) continue;
      const way = [], street = toExit(st, p) + STAIRS;
      for (let k = i; k !== undefined; k = before[k]) way.unshift(points[k]);
      if (street - metres[i] >= GAIN) out.push({ code: Object.values(st.codes)[0], u: door.u, side: door.side, metres: Math.round(metres[i]), street: Math.round(street), way: [...first, ...way].map(([x, z, up]) => [round(x, 10), round(z, 10), round(up, 100)]) });
    }
  }
  return out;
}
