// What a landing still needs when all stairs that come down from it are known, see stairs.js:
//   - Walls. A road for cars stands on walls where it is no higher than SOLID, a way on foot only up to a bit less. So beside such a road one would look through a slit into the stairs that
//     come down from it. There they get walls up to its edge: `solid`, see solidOf() in roads.js.
//   - A footpath around it. Where it stands now a pavement passed on the ground before. Who only wants to walk past would have to climb over it, and the guide would lead people up there.
//     So a path on the ground goes from the foot of one of its stairs to the foot of the next one, where nothing is in the way of that.

import { TILE } from '../../shared/geo.js';
import { AREA, ROAD, STYLE } from '../../shared/kinds.js';
import { around, heightAt, holds } from './ends.js';
import { key, lines, walked } from './nearby.js';
import { SOLID } from './roads.js';

export const RAIL = 0.3; // metres: so far beyond the floor of a road its rail reaches
export const LEVEL = 0.35; // metres: ways that have a point at the same place meet there, if one is no more than this higher
export const LOW = 0.06; // metres: what is no higher than this lies on the ground
export const HEAD = [2.9, 2.25]; // metres: so much higher is a road for cars, or a way on foot, if somebody gets through below it. See THICK and TALL in roads.js
export const CLOSED = 2.38; // metres: up to about this height the sides of a landing go down to the ground, see SOLID in roads.js
const HIGH = 0.55; // metres: people get up a step like this. A landing that is no higher needs no path around it
const FAR = 16; // metres: no further away than this from a landing its stairs are down
const BODY = 0.5; // metres: so much room somebody who walks past needs beside a wall
const BESIDE = 0.03; // metres: so far beside the stairs is the edge of the path
const STREET = 0.2; // metres beside the asphalt of a street that stay free
const APART = Math.PI / 3; // between stairs that go down more or less side by side no path is needed

const floorAt = (floorOf, e, i) => floorOf(e, i || 1, i ? 1 : 0);

// floorOf(e, i, t): how high over the sea a way is, see stairs.js. roadAt(x, z, y): the raised road that is about as high as y there
export function closeSides({ roads }, floorOf, roadAt) {
  const slits = [];
  for (const e of roads) if (walked(e) && e.sunk) for (const i of [0, e.n - 1]) if (e.lift?.[i] > CLOSED) {
    const x = e.pts[i * 2], z = e.pts[i * 2 + 1], y = floorAt(floorOf, e, i), road = roadAt(x, z, y);
    if (!road) continue;
    let near = Infinity, high = Infinity; // how high the road is there above the ground
    around(road, x, z, road.width / 2 + 1, (far, k, t) => { if (far < near) [near, high] = [far, heightAt(road, k, t)]; });
    if (high < SOLID[0]) slits.push([x, z, y, Math.max(SOLID[0], e.lift[i] + 0.02)]);
  }
  if (!slits.length) return;
  const all = lines(roads, STREET), meet = new Map(); // meet: the points of ways on foot that are higher than CLOSED, by their place
  for (const e of roads) if (walked(e) && e.lift && !e.sunk) for (let i = 0; i < e.n; i++) if (e.lift[i] > CLOSED) {
    const k = key(e.pts[i * 2], e.pts[i * 2 + 1]);
    if (meet.has(k)) meet.get(k).push([e, i]);
    else meet.set(k, [[e, i]]);
  }
  // Does somebody get through below a way, where it would stand on walls now?
  const passed = (e, top, own) => {
    for (let i = 1; i < e.n; i++) {
      const [ax, az, bx, bz] = e.pts.subarray(i * 2 - 2, i * 2 + 2), l = Math.hypot(bx - ax, bz - az) || 1, many = Math.ceil(l / 0.4), w = e.width / 2 + RAIL;
      for (let k = 0; k <= many; k++) {
        const t = k / many, h = heightAt(e, i, t), y = floorOf(e, i, t);
        if (h > HEAD[1] - LEVEL && h < top) for (const side of [-w, 0, w]) {
          const x = ax + (bx - ax) * t - ((bz - az) / l) * side, z = az + (bz - az) * t + ((bx - ax) / l) * side;
          if (all(x, z).some(({ e: o, from, to }) => !own.has(o) && around(o, x, z, o.width / 2, (_, j, u) => y - floorOf(o, j, u) > HEAD[1] - LEVEL, from, to))) return true;
        }
      }
    }
    return false;
  };
  for (const [ax, az, ay, top] of slits) {
    // All ways that meet there higher than CLOSED belong together: one would look from one of them into the others
    const own = new Set(), todo = [[ax, az, ay]];
    while (todo.length) {
      const [x, z, y] = todo.pop();
      for (const [e, i] of meet.get(key(x, z)) ?? []) if (!own.has(e) && Math.abs(floorAt(floorOf, e, i) - y) < LEVEL) {
        own.add(e);
        e.lift.forEach((h, k) => { if (h > CLOSED && h < top) todo.push([e.pts[k * 2], e.pts[k * 2 + 1], floorAt(floorOf, e, k)]); });
      }
    }
    if (![...own].some((e) => e.made || e.steel || passed(e, top, own))) for (const e of own) e.solid = Math.max(e.solid ?? 0, top);
  }
}

// passed: where ways met on the ground before and a landing stands now, and how high that is above the ground: [x, z, height]…
export function goAround({ roads, buildings, areas, rivers }, passed) {
  if (!passed.length) return;
  const all = lines(roads, RAIL + BODY), houses = buildings.filter((b) => b.style !== STYLE.canopy), done = new Set();
  // The raised ways on foot that have a point at a place, about as high as that, and to which sides they go on from there: [way, number of the point, -1 or 1]…
  const armsAt = (x, z, high) => {
    const arms = [];
    for (const { e, from, to } of all(x, z)) if (walked(e) && e.lift) for (let i = from - 1; i < to; i++) {
      if (key(e.pts[i * 2], e.pts[i * 2 + 1]) !== key(x, z) || Math.abs(e.lift[i] - high) >= LEVEL) continue;
      for (const step of [-1, 1]) if (i + step >= 0 && i + step < e.n) arms.push([e, i, step]);
    }
    return arms;
  };
  // From there down to the ground: { x, z, dx, dz: the direction in which one comes down, wide }. Or null, if it leads up, if other ways meet it or if it is too far
  const footOf = (e, i, step) => {
    const top = e.lift[i];
    for (let s = 0; s < FAR && !e.sunk;) {
      const ax = e.pts[i * 2], az = e.pts[i * 2 + 1];
      i += step;
      const x = e.pts[i * 2], z = e.pts[i * 2 + 1], l = Math.hypot(x - ax, z - az) || 1;
      if (e.lift[i] > top + LEVEL) return null;
      if (e.lift[i] <= LOW) return { x, z, dx: (x - ax) / l, dz: (z - az) / l, wide: e.width };
      s += l;
      if (i + step >= 0 && i + step < e.n) continue;
      const on = armsAt(x, z, e.lift[i]).filter(([o]) => o !== e);
      if (on.length !== 1) return null;
      [[e, i, step]] = on;
    }
    return null;
  };
  // Can somebody walk there: no house, no water, no street and nothing that is too low to pass below it? Beyond the end of a piece of a way that is only in the way as far as a body reaches
  const wet = (x, z) => rivers.some((r) => around(r, x, z, r.width / 2, () => true)) || areas.some(({ kind, rings }) => (kind === AREA.water || kind === AREA.pool) && holds(rings, x, z));
  const free = (x, z) => Math.min(x, z) > 0.06 && Math.max(x, z) < TILE - 0.06 && !houses.some(({ rings }) => holds(rings, x, z)) && !wet(x, z)
    && !all(x, z).some(({ e, from, to }) => around(e, x, z, e.width / 2 + RAIL + BODY, (far, i, t) => {
      const h = heightAt(e, i, t);
      if (h <= LOW) return !walked(e) && far < e.width / 2 + STREET;
      const [ax, az, bx, bz] = e.pts.subarray(i * 2 - 2, i * 2 + 2), dx = bx - ax, dz = bz - az, beyond = Math.abs((x - ax - dx * t) * dx + (z - az - dz * t) * dz) / (Math.hypot(dx, dz) || 1);
      return h < HEAD[walked(e) ? 1 : 0] && beyond < BODY;
    }, from, to));

  for (const [x, z, high] of passed) {
    const arms = high > HIGH && !done.has(key(x, z)) ? armsAt(x, z, high) : [];
    if (arms.length < 3) continue; // two are only a bend
    done.add(key(x, z));
    const stairs = arms.map(([e, i, step]) => ({ name: e.name, turn: Math.atan2(e.pts[(i + step) * 2 + 1] - z, e.pts[(i + step) * 2] - x), foot: footOf(e, i, step) })).sort((p, q) => p.turn - q.turn);
    for (const [k, { name, turn, foot: p }] of stairs.entries()) {
      const { turn: next, foot: q } = stairs[(k + 1) % stairs.length];
      if (!p || !q || (next - turn + 2 * Math.PI) % (2 * Math.PI) < APART) continue;
      // It leaves the pavement just behind the foot of the one, goes past the corner of that and of the other one, and comes back on to the pavement behind that. It touches no
      // stairs: their rail would open there
      const half = Math.min(p.wide, q.wide) / 2, out = half + BESIDE, at = (f, side) => [f.x + f.dx * out - f.dz * side, f.z + f.dz * out + f.dx * side], beside = (f) => f.wide / 2 + RAIL + out;
      const points = [[p.x, p.z], at(p, 0), at(p, beside(p)), at(q, -beside(q)), at(q, 0), [q.x, q.z]];
      const open = points.slice(1).every(([bx, bz], i) => {
        const [ax, az] = points[i], many = Math.ceil(Math.hypot(bx - ax, bz - az) * 2);
        return Array.from({ length: many }, (_, n) => [ax + ((bx - ax) * n) / many, az + ((bz - az) * n) / many]).every((c) => [p, q].some((f) => Math.hypot(c[0] - f.x, c[1] - f.z) < f.wide) || free(...c));
      });
      if (open) roads.push({ cls: ROAD.path, flags: 0, name, width: half * 2, lanes: 0, a: -1, b: -1, ta: 0, tb: 0, n: points.length, pts: Float32Array.from(points.flat()), lift: null });
    }
  }
}
