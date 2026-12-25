// Is a way on foot closed all around, and free inside? closedOf(place) makes the checks for a place from joined() in place.js.
// Each gives a list of what is wrong.

import { Player } from '../src/life/player.js';
import { floorOf } from '../src/transit/rooms.js';
import { toWorld } from '../shared/station.js';
import { look } from './drawn.js';
import { terrain, world } from './place.js';

const EYES = 1.6;

export function closedOf({ low, high, passage }) {
  let all = null; // everything that is drawn there, panes of glass too
  const drawn = () => (all ??= look([low, high], { glass: true }));
  const into = ({ f }, x, z) => { const st = passage.frames[f], dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; };
  const within = (p, x, z, more) => { const [u, v] = into(p, x, z); return u > p.u0 - more && u < p.u1 + more && v > p.v0 - more && v < p.v1 + more; };
  const named = (ids) => passage.parts.filter((p) => ids.includes(p.id));

  // Looks around at the height of the eyes, and closely past the ends of all walls there, where thin slits are. Where nothing
  // is in the way, there has to be another room. The hall of the raised station is open to the street.
  function gaps(ids) {
    const street = passage.parts.filter((p) => !p.deep && p.leg === undefined && !ids.includes(p.id));
    const walls = [...world.solids.extras].flatMap(({ walls: w }) => Array.from({ length: w.length / 6 }, (_, i) => w.subarray(i * 6, i * 6 + 6))), found = new Set(), { underground } = world;
    for (const part of named(ids)) {
      world.underground = !!part.deep;
      const ends = walls.filter((w) => w[4] < part.y + EYES && w[5] > part.y + EYES).flatMap((w) => [[w[0], w[1]], [w[2], w[3]]]).filter(([x, z]) => within(part, x, z, 0.6));
      for (const id of part.at) {
        const p = passage.at.get(id);
        if (passage.part(p.x, p.y, p.z) !== part) continue;
        const turn = (a, what) => {
          const dx = Math.cos(a) * 90, dz = Math.sin(a) * 90, eye = [p.x, p.y + EYES, p.z], far = [p.x + dx, p.y + EYES, p.z + dz];
          const t = Math.min(world.solids.clear(...eye, ...far), world.solids.between(...eye, ...far, 0));
          if (passage.parts.some((q) => within(q, p.x + dx * t, p.z + dz * t, 0.3))) return;
          for (let k = 0; k < t; k += 0.01) if (street.some((q) => q !== part && within(q, p.x + dx * k, p.z + dz * k, 0) && Math.abs(q.y - part.y) < 1)) return;
          found.add(`from ${id} in ${part.id}${what}`);
        };
        for (let i = 0; i < 720; i++) turn((i * Math.PI) / 360, '');
        for (const [x, z] of ends) for (const by of [-0.03, -0.004, -0.001, 0.001, 0.004, 0.03]) turn(Math.atan2(z - p.z, x - p.x) + by / Math.hypot(x - p.x, z - p.z), ', past the end of a wall');
      }
    }
    world.underground = underground;
    return [...found];
  }

  // Looks down on stairs from side to side: past the ends of the steps one must not see through them.
  function slits(ids) {
    const { around, seen } = drawn(), found = new Map();
    for (const p of named(ids)) {
      const st = passage.frames[p.f], along = p.along === 'v', [a0, a1, c0, c1] = along ? [p.v0, p.v1, p.u0, p.u1] : [p.u0, p.u1, p.v0, p.v1];
      for (const k of [0.12, 0.5, 0.88]) {
        const a = a0 + (a1 - a0) * k, at = (c) => (along ? [c, a] : [a, c]), [mx, mz] = toWorld(st, ...at((c0 + c1) / 2));
        around({ x: mx, y: floorOf(p, ...at((c0 + c1) / 2)), z: mz }, (c1 - c0) / 2 + 1.5);
        for (let c = c0 + 0.03; c < c1 - 0.02; c += 0.02) {
          const [x, z] = toWorld(st, ...at(c)), y = floorOf(p, ...at(c)) + 1.2;
          if (!seen(x, y, z, x, y - 1.4, z)) found.set(p.id, [...(found.get(p.id) ?? []), +(c - c0).toFixed(2)]);
        }
      }
    }
    return [...found].map(([id, list]) => `${id}: ${[...new Set(list)].join(' ')}`);
  }

  // Where the ground is open for stairs, somebody who looks down from above has to see a roof. The openings near the raised station
  // count that belong to a way on foot: those with exact edges.
  function holes(r = 200) {
    const { around, seen } = drawn(), found = new Set();
    for (const [key, rings] of world.cuts) {
      const [tx, tz] = key.split('_').map(Number);
      for (const ring of rings) {
        const c = [0, 1, 3].map((i) => [ring[i * 2] + tx * 1000, ring[i * 2 + 1] + tz * 1000]);
        if (Math.hypot(c[0][0] - high.x, c[0][1] - high.z) > r) continue; // at another place
        for (let a = 0.01; a < 1; a += 0.02) {
          for (let b = 0.02; b < 1; b += 0.06) {
            const x = c[0][0] + (c[1][0] - c[0][0]) * a + (c[2][0] - c[0][0]) * b, z = c[0][1] + (c[1][1] - c[0][1]) * a + (c[2][1] - c[0][1]) * b, y = terrain.at(x, z);
            around({ x, y: y + 10, z }, 10.5);
            if (!seen(x, y + 20, z, x, y, z)) found.add(`${x.toFixed(1)}, ${z.toFixed(1)}`);
          }
        }
      }
    }
    return [...found];
  }

  // Goes along everything the guide knows with the eyes open: is something drawn across it, where nothing stops anybody?
  function across() {
    const { around, seen } = drawn(), found = new Set();
    // The eyes of somebody between two points, k from 0 to 1: above the floor there, also on stairs.
    const eyes = (a, b, k) => {
      const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k;
      let floor = y, least = 2;
      for (const p of passage.parts) {
        const [u, v] = into(p, x, z);
        if (u < p.u0 || u > p.u1 || v < p.v0 || v > p.v1) continue;
        const f = floorOf(p, u, v);
        if (Math.abs(f - y) < least) [floor, least] = [f, Math.abs(f - y)];
      }
      return [x, floor + EYES, z];
    };
    passage.links.forEach((list, i) => {
      const a = passage.points[i];
      for (const g of list) {
        const b = passage.points[g.to], n = Math.ceil(g.metres);
        for (let k = 0; k < n; k++) {
          const p = eyes(a, b, k / n), q = eyes(a, b, (k + 1) / n);
          around({ x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, z: (p[2] + q[2]) / 2 }, 1);
          const hit = seen(...p, ...q);
          if (hit) found.add(`${hit.what} from ${a.id} to ${b.id}, at ${(p[0] + (q[0] - p[0]) * hit.at).toFixed(1)}, ${(p[2] + (q[2] - p[2]) * hit.at).toFixed(1)}`);
        }
      }
    });
    return [...found];
  }

  // Tries to get in from the street, walking, running and jumping, all around some rectangles: [name, frame, u from, to, v from, to].
  function intruders(places) {
    const found = new Set(), { underground } = world;
    // Under stairs that go up from the ground it is closed: nobody stands there.
    const under = (x, z, y) => (passage.plan.legs ?? []).some(({ stairs, frame, half, long, y: y0, y2 }) => {
      const dx = x - frame.x, dz = z - frame.z, u = dx * frame.tx + dz * frame.tz, v = dz * frame.tx - dx * frame.tz;
      return stairs && u > 0 && u < long && Math.abs(v) < half && y0 + ((y2 - y0) * u) / long > y;
    });
    // On the inside of a bend the ring around one piece lies in the next one, between its walls and under its floor: no street.
    const between = (x, z, own) => places.some(([name, st, u0, u1, v0, v1]) => {
      const dx = x - st.x, dz = z - st.z, u = dx * st.tx + dz * st.tz, v = dz * st.tx - dx * st.tz;
      return name !== own && u > u0 && u < u1 && v > v0 && v < v1;
    });
    world.underground = false;
    for (const [name, st, u0, u1, v0, v1] of places) {
      const starts = [], long = u1 - u0 > v1 - v0;
      for (let u = u0 - 2; u <= u1 + 2; u++) starts.push([u, v0 - 2], [u, v1 + 2]);
      for (let v = v0 - 2; v <= v1 + 2; v++) starts.push([u0 - 2, v], [u1 + 2, v]);
      for (const [u, v] of starts) {
        const [x, z] = toWorld(st, u, v), y = terrain.at(x, z);
        const [mx, mz] = toWorld(st, long ? Math.min(u1 - 1, Math.max(u0 + 1, u)) : (u0 + u1) / 2, long ? (v0 + v1) / 2 : Math.min(v1 - 1, Math.max(v0 + 1, v)));
        if (world.solids.push(x, z, 0.32, y + 0.45, y + 1.75).hit || passage.part(x, y, z) || under(x, z, y) || between(x, z, name)) continue; // another wall stands there, or it is a door
        for (const [aside, run, jump] of [[-0.9, false, false], [0, false, false], [0.9, false, false], [-0.5, true, true], [0, true, true], [0.5, true, true]]) {
          const player = Object.create(Player.prototype);
          Object.assign(player, { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });
          player.place(x, y, z);
          for (let t = 0; t < 4; t += 1 / 30) {
            player.walk(1 / 30, { x: 0, y: 1 }, Math.atan2(player.x - mx, player.z - mz) + aside, { solids: world.solids, run, jump });
            const part = passage.part(player.x, player.y, player.z);
            if (!part || part.deep) continue;
            found.add(`${name}: from ${u.toFixed(0)}, ${v.toFixed(0)}${jump ? ' with a jump' : ''} into ${part.id}`);
            break;
          }
        }
      }
    }
    world.underground = underground;
    return [...found];
  }

  // Between two rooms that somebody walks through there must be no place that belongs to neither, however narrow: whoever is in it is
  // on no way at all for one picture. Exact, along everything the guide knows and beside it.
  function seams() {
    const found = new Set(), { points, parts } = passage;
    // From where to where a line lies in a part, as shares of its length, or null.
    const share = (p, [x0, y0, z0], [x1, y1, z1]) => {
      const [u0, v0] = into(p, x0, z0), [u1, v1] = into(p, x1, z1);
      let from = 0, to = 1;
      for (const [a, b, lo, hi] of [[u0, u1, p.u0, p.u1], [v0, v1, p.v0, p.v1]]) {
        if (Math.abs(b - a) < 1e-9) {
          if (a < lo || a > hi) return null;
          continue;
        }
        const [q, r] = [(lo - a) / (b - a), (hi - a) / (b - a)];
        [from, to] = [Math.max(from, Math.min(q, r)), Math.min(to, Math.max(q, r))];
      }
      const m = (from + to) / 2;
      return from < to && Math.abs(y0 + (y1 - y0) * m - floorOf(p, u0 + (u1 - u0) * m, v0 + (v1 - v0) * m)) < 1 ? [from, to] : null;
    };
    passage.links.forEach((list, i) => {
      const a = points[i];
      for (const { to } of list) {
        const b = points[to], long = Math.hypot(b.x - a.x, b.z - a.z), [sx, sz] = [-(b.z - a.z) / long, (b.x - a.x) / long];
        for (const aside of [-1.5, -1, -0.5, 0, 0.5, 1, 1.5]) {
          const [from, till] = [a, b].map((q) => [q.x + sx * aside, q.y, q.z + sz * aside]);
          let end = null;
          for (const [q, r] of parts.map((p) => share(p, from, till)).filter(Boolean).sort((p, q) => p[0] - q[0])) {
            if (end !== null && q > end) {
              const k = (end + q) / 2, [x, y, z] = from.map((v, n) => v + (till[n] - v) * k);
              if (world.solids.clear(points[i].x, a.y + 0.9, points[i].z, x, y + 0.9, z) === 1) found.add(`${((q - end) * long * 1000).toFixed(2)} mm between ${a.id} and ${b.id}, ${aside} m to the side`);
            }
            end = Math.max(end ?? 0, r);
          }
        }
      }
    });
    return [...found];
  }

  return { gaps, seams, slits, holes, across, intruders };
}
