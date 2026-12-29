// The foot of ramps, footbridges and stairs, see raise() and split() in src/world/roads.js: from where they leave the ground they have sides down to it and
// a rail, and one still gets on to them there.

import assert from 'node:assert/strict';
import test from 'node:test';
import { ROAD } from '../shared/kinds.js';
import { SOLID, SURFACE, buildRoads } from '../src/world/roads.js';
import { Solids } from '../src/world/solids.js';
import { indexWalls } from '../src/world/walls.js';
import { above, cityTile, flat, piece, terrain, tileOf } from './streets.js';

const THICK = SOLID[0] - 2; // metres, of a road for cars. Up to SOLID there is a wall below it, above that it is a bridge

// How far one sees level from a to b before some concrete is in the way that looks at them, in metres, at the height y. Infinity: nothing is.
function looks({ pos, idx, dir, a }) {
  const cells = new Map(), cell = (v) => Math.floor(v / 4);
  for (let i = 0; i < idx.length; i += 3) {
    if ((a[idx[i] * 4 + 3] & 0xffff) >> 8 !== SURFACE.concrete || Math.abs(dir[idx[i] * 4 + 1]) > 60) continue; // it does not stand
    const f = [0, 1, 2].flatMap((k) => [...pos.subarray(idx[i + k] * 3, idx[i + k] * 3 + 3)]);
    for (let x = cell(Math.min(f[0], f[3], f[6])); x <= cell(Math.max(f[0], f[3], f[6])); x++) for (let z = cell(Math.min(f[2], f[5], f[8])); z <= cell(Math.max(f[2], f[5], f[8])); z++) {
      const key = x * 65536 + z;
      if (cells.has(key)) cells.get(key).push(f);
      else cells.set(key, [f]);
    }
  }
  return (ax, az, bx, bz, y) => {
    const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l;
    let best = Infinity;
    for (const key of new Set(Array.from({ length: Math.ceil(l) + 1 }, (_, i) => cell(ax + dx * Math.min(i, l)) * 65536 + cell(az + dz * Math.min(i, l))))) for (const [px, py, pz, qx, qy, qz, rx, ry, rz] of cells.get(key) ?? []) {
      if (y < Math.min(py, qy, ry) - 1e-4 || y > Math.max(py, qy, ry) + 1e-4) continue;
      const ux = qx - px, uy = qy - py, uz = qz - pz, vx = rx - px, vy = ry - py, vz = rz - pz, hy = dz * vx - dx * vz, det = ux * -dz * vy + uy * hy + uz * dx * vy; // as Möller and Trumbore do it
      if (det < 1e-9) continue; // one sees its back only
      const sx = ax - px, sy = y - py, sz = az - pz, u = (sx * -dz * vy + sy * hy + sz * dx * vy) / det, cx = sy * uz - sz * uy, cy = sz * ux - sx * uz, cz = sx * uy - sy * ux, v = (dx * cx + dz * cz) / det;
      if (u < -1e-3 || v < -1e-3 || u + v > 1.001) continue;
      const t = (vx * cx + vy * cy + vz * cz) / det;
      if (t >= 0 && t <= l) best = Math.min(best, t);
    }
    return best;
  };
}

// How high the drawn surface of a road is at a place, if one lies there about as high as y
const BESIDE = new Set([SURFACE.concrete, SURFACE.pavement, SURFACE.kerb]);
const surface = (mesh) => {
  const at = above([mesh, 0, 0]);
  return (x, z, y) => at(x, z).filter(([h, kind]) => !BESIDE.has(kind) && Math.abs(h - y) < 0.7).sort((p, q) => Math.abs(p[0] - y) - Math.abs(q[0] - y))[0]?.[0];
};

// Somebody walks from place to place, [x, z], as in src/life/player.js. h: so high above the ground they start. Returns where they end, and how high.
function walk(solids, land, places, h = 0) {
  let [x, z] = places[0], y = solids.floor(x, z, land.at(x, z) + h, 0.55);
  for (const [px, pz] of places.slice(1)) for (let i = 0; i < 2000 && Math.hypot(px - x, pz - z) > 0.03; i++) {
    const l = Math.hypot(px - x, pz - z), p = solids.push(x + ((px - x) / l) * Math.min(l, 0.05), z + ((pz - z) / l) * Math.min(l, 0.05), 0.32, y + 0.45, y + 1.75);
    if (Math.hypot(p.x - x, p.z - z) < 1e-3) break;
    [x, z] = [p.x, p.z];
    y = solids.floor(x, z, y, 0.55);
  }
  return { x, z, up: y - land.at(x, z) };
}

const bodies = (roads, land = flat) => {
  const walls = [], { lifts, tops } = buildRoads(tileOf(roads), land, 2, walls);
  return { walls, solids: new Solids({ terrain: land, underground: false, tiles: new Map([[0, { ox: 0, oz: 0, lifts, tops, walls: indexWalls(walls) }]]) }) };
};

const KINDS = [['a road', { width: 7 }, 40, 3.5], ['a narrow road', { cls: ROAD.service, width: 3.5 }, 24, 2.2], ['a footpath', { cls: ROAD.path, width: 2.2 }, 14.1, 3], ['stairs', { cls: ROAD.steps, width: 2.4 }, 9.4, 5.8]];
const LANDS = [['flat', flat], ['a slope', { at: (x) => x * 0.06 }], ['a slope across it', { at: (x, z) => z * 0.08 }], ['a crease', { at: (x, z) => Math.max(0, x * 0.1, z * 0.1 - 0.2) }]];
// A way that rises from the ground at x = 0, h metres on l metres, one way round and the other, also where it comes over the ground from further away.
const rising = (more, l, h) => [[[0, 0, l, 0], [0, h]], [[l, 0, 0, 0], [h, 0]], [[-15, 0, 0, 0, l, 0], [0, 0, h]], [[l, 0, 0, 0, -15, 0], [h, 0, 0]]].map(([pts, lift]) => piece(-1, -1, pts, { ...more, lift: Float32Array.from(lift) }));

test('from the ground on a ramp, a footbridge and stairs have sides, and nobody looks through under them, also from far away and on weak devices', () => {
  for (const [what, more, l, high] of KINDS) for (const [where, land] of LANDS) for (const e of rising(more, l, high)) for (const [detail, plain] of more.cls > ROAD.service ? [[2, false], [2, true]] : [[2, false], [2, true], [1, false], [0, false]]) {
    if (detail < 2 && e.n > 2) continue; // from far away it is drawn with fewer points, and rises from another place on
    const { mesh } = buildRoads(tileOf([e]), land, detail, null, plain), look = looks(mesh), at = surface(mesh), half = e.width / 2, solid = SOLID[more.cls > ROAD.service ? 1 : 0], thick = solid - 2;
    for (let x = 0.1; x < l - 0.1; x += 0.15) for (const side of [-1, 1]) {
      const h = (high * x) / l, floor = at(x, side * (half - 0.02), land.at(x, 0) + h), low = h < solid - 0.05 ? land.at(x, side * (half + 0.4)) : floor - thick;
      assert.ok(floor < Infinity, `${what} on ${where}, detail ${detail}: no surface at x ${x.toFixed(2)}`);
      for (const t of [0.04, 0.35, 0.7, 0.97]) {
        const y = low + (floor - low) * t;
        if (floor - low < 0.05) continue; // the ground is as high as it there
        const far = look(x, side * (half + 2.3), x, 0, y);
        assert.ok(far < 2.31, `${what} on ${where}, detail ${detail}${plain ? ', weak' : ''}: nothing at x ${x.toFixed(2)}, ${(y - low).toFixed(2)} m above the ground, below a floor ${h.toFixed(2)} m high`);
      }
    }
  }
});

test('the rail of a ramp rises from the ground without a step, and higher up it is as high as anywhere', () => {
  for (const [what, more, l, high] of KINDS) for (const e of rising(more, l, high)) for (const detail of more.cls > ROAD.service || e.n > 2 ? [2] : [2, 1, 0]) {
    const look = looks(buildRoads(tileOf([e]), flat, detail, null).mesh), half = e.width / 2, full = more.cls > ROAD.service ? 1.05 : 0.85, step = 0.05;
    let last = 0;
    for (let x = 0; x < l - 0.1; x += step) {
      const h = (high * x) / l;
      let up = 0;
      while (up < 2 && look(x, half + 2.3, x, 0, h + up + 0.005) < 2.31) up += 0.01;
      assert.ok(h > 0.03 || up < 0.15, `${what}: a rail ${up.toFixed(2)} m high at the very foot`);
      assert.ok(h < 0.6 || Math.abs(up - full) < 0.03, `${what}, detail ${detail}: a rail of ${up.toFixed(2)} m where it is ${h.toFixed(2)} m high`);
      assert.ok(up > last - 0.02 && up - last < ((high * step) / l) * 4 + 0.03, `${what}, detail ${detail}: a step in the rail from ${last.toFixed(2)} to ${up.toFixed(2)} m at x ${x.toFixed(2)}`);
      last = up;
    }
  }
});

test('one gets on to it at the foot over its whole width, and further up neither on to it from the side nor off it', () => {
  for (const [what, more, l, high] of KINDS) for (const [where, land] of LANDS) for (const e of rising(more, l, high)) {
    const { solids } = bodies([e], land), half = e.width / 2, name = `${what} on ${where}`;
    for (const z of [0.35 - half, 0, half - 0.35]) {
      const on = walk(solids, land, [[-3, z], [l - 0.5, z]]);
      assert.ok(Math.abs(on.x - l + 0.5) < 0.05 && Math.abs(on.up - high * (1 - 0.5 / l)) < 0.4, `${name}: from the foot at z ${z.toFixed(2)} only to x ${on.x.toFixed(2)}, ${on.up.toFixed(2)} m high`);
      const down = walk(solids, land, [[l - 0.5, z], [-3, z]], high * (1 - 0.5 / l));
      assert.ok(Math.abs(down.x + 3) < 0.05 && down.up < 0.05, `${name}: down only to x ${down.x.toFixed(2)}, ${down.up.toFixed(2)} m high`);
    }
    for (const side of [-1, 1]) for (const h of [0.7, 1.4]) {
      const x = (l * h) / high, held = walk(solids, land, [[x, side * (half + 3)], [x, 0]]);
      assert.ok(Math.abs(held.z) > half + 0.2, `${name}: through its side where it is ${h} m high`);
      const inside = walk(solids, land, [[-3, 0], [x, 0], [x, side * (half + 3)]]);
      assert.ok(Math.abs(inside.z) < half, `${name}: off it where it is ${h} m high`);
    }
  }
});

test('where a footpath on the ground leads over a low side, the rail is open, but not beside one that runs along it', () => {
  const ramp = (more) => piece(-1, -1, [0, 0, 20, 0], { cls: ROAD.path, width: 2.2, lift: Float32Array.of(0, 2), ...more });
  const path = (pts) => piece(-1, -1, pts, { cls: ROAD.path, width: 2.2 });
  for (const more of [{}, { cls: ROAD.tertiary, width: 7 }]) {
    const half = (more.width ?? 2.2) / 2, over = (x) => walk(bodies([ramp(more), path([x, -12, x, 12])]).solids, flat, [[x, -8], [x, 8]]);
    for (const x of [0.5, 1.5, 2.5]) assert.ok(Math.abs(over(x).z - 8) < 0.05, `held at ${over(x).z.toFixed(2)} on the way over a ramp ${x / 10} m high`);
    assert.ok(over(8).z < -half, 'through a ramp 0.8 m high');
    const slanted = bodies([ramp(more), path([-8, -10, 12, 10])]).solids; // it crosses the edges at an angle
    assert.ok(half > 2 || Math.abs(walk(slanted, flat, [[-6, -8], [10, 8]]).z - 8) < 0.05, 'a footpath at an angle');
    const alone = bodies([ramp(more)]).walls, along = bodies([ramp(more), path([-5, half + 0.5, 25, half + 0.5])]).walls;
    assert.deepEqual(along, alone, 'a footpath beside the ramp opens its rail');
  }
});

test('where several ways come down to one foot, one gets on to each of them from between them', () => {
  const up = (a, l, h, more) => piece(-1, -1, [0, 0, Math.cos(a) * l, Math.sin(a) * l], { cls: ROAD.steps, width: 2.2, lift: Float32Array.of(0, h), ...more });
  const both = piece(-1, -1, [-9, 0, 0, 0, 9, 0], { cls: ROAD.steps, width: 2.2, lift: Float32Array.of(5.5, 0, 5.5) }); // down and up again in one line
  for (const [name, roads, from, ends] of [
    ['two flights, one after the other', [both], [0, 4], [0, Math.PI]],
    ['two flights in one line', [up(0, 9, 5.5), up(Math.PI, 9, 5.5)], [0, 4], [0, Math.PI]],
    ['three ways', [up(1.54, 10.6, 6.8), up(-0.89, 8.2, 7), up(-2.48, 22.3, 5.1, { cls: ROAD.path })], [Math.cos(0.32) * 4, Math.sin(0.32) * 4], [1.54, -0.89, -2.48]],
  ]) {
    const { solids } = bodies(roads);
    for (const a of ends) {
      const on = walk(solids, flat, [from, [0, 0], [Math.cos(a) * 5, Math.sin(a) * 5]]);
      assert.ok(Math.hypot(on.x - Math.cos(a) * 5, on.z - Math.sin(a) * 5) < 0.1 && on.up > 0.9, `${name}: only to ${on.x.toFixed(2)}, ${on.z.toFixed(2)}`);
    }
  }
});

// Some steps touch a low footbridge in front of a door of Masjid Jamek, and with a rail there one bumps into it.
test('a footpath that is down again without being higher than a step has sides but no rail, and one walks over it in every direction', () => {
  for (const [high, rail] of [[0.3, false], [0.5, false], [1, true]]) {
    const e = piece(-1, -1, [0, 0, 3, 0, 6, 0], { cls: ROAD.steps, width: 2.4, lift: Float32Array.of(0, high, 0) }), { solids } = bodies([e]);
    assert.equal(walk(solids, flat, [[3, -4], [3, 4]]).z > 3.9, !rail, `across it, ${high} m high`);
    assert.ok(walk(solids, flat, [[-3, 0], [9, 0]]).x > 8.9, `along it, ${high} m high`);
    for (const plain of [false, true]) {
      const look = looks(buildRoads(tileOf([e]), flat, 2, null, plain).mesh);
      for (let x = 0.5; x < 5.6; x += 0.25) for (const side of [-1, 1]) {
        const up = high * (1 - Math.abs(x - 3) / 3), at = (y) => look(x, side * 5, x, 0, y) < Infinity;
        assert.ok(at(up * 0.5), `${high} m high: one looks through under it at x ${x}`);
        assert.equal(at(up + 0.1), rail, `${high} m high: a rail at x ${x}?`);
      }
    }
  }
});

// The map gives some stairs a hook in the last metre, as at -1371, -1545. A footpath leads over it there, so that the rail ends close to the corner.
test('at the inside of a sharp corner no rail sticks out over the way, also where an opening is close to it', () => {
  for (const turn of [35, 62, 90]) for (const side of [-1, 1]) for (const last of [0.9, 1.3, 1.6]) for (const back of [false, true]) {
    const a = (turn * side * Math.PI) / 180, dx = Math.cos(a), dz = Math.sin(a), low = last * 0.65, half = 1.1;
    const pts = [[-5, 0, low + 3.2], [0, 0, low], [dx * last, dz * last, 0]], line = back ? pts.toReversed() : pts, m = last * 0.6;
    const stairs = piece(-1, -1, line.flatMap(([x, z]) => [x, z]), { cls: ROAD.steps, width: half * 2, lift: Float32Array.from(line, (p) => p[2]) });
    const path = piece(-1, -1, [dx * m - dz * 9, dz * m + dx * 9, dx * m + dz * 9, dz * m - dx * 9], { cls: ROAD.path, width: 1.4 }), name = `turn of ${turn * side}, ${last} m from the foot${back ? ', from below' : ''}`;
    const { walls, solids } = bodies([stairs, path]), { pos, a: kind } = buildRoads(tileOf([stairs, path]), flat, 2, null).mesh;
    const over = (x, z) => (x > -4.9 && x < 0 ? half - Math.abs(z) : 0) || (x * dx + z * dz > 0 && x * dx + z * dz < last ? half - Math.abs(x * dz - z * dx) : 0); // metres from the edge of one of the two flights
    for (let i = 0; i < pos.length / 3; i++) if ((kind[i * 4 + 3] & 0xffff) >> 8 === SURFACE.concrete) assert.ok(over(pos[i * 3], pos[i * 3 + 2]) < 0.02, `${name}: a rail ${over(pos[i * 3], pos[i * 3 + 2]).toFixed(2)} m over the way`);
    for (let i = 0; i < walls.length; i += 6) for (const k of [0, 2]) assert.ok(over(walls[i + k], walls[i + k + 1]) < 0.02, `${name}: one bumps into it there`);
    const down = walk(solids, flat, [[-4.5, 0], [0, 0], [dx * (last + 2), dz * (last + 2)]], low + 2.88);
    assert.ok(Math.hypot(down.x - dx * (last + 2), down.z - dz * (last + 2)) < 0.05 && down.up < 0.05, `${name}: down only to ${down.x.toFixed(2)}, ${down.z.toFixed(2)}`);
  }
});

// See corners() in src/world/roads.js. Stairs turn sharply, and close to a corner there can be one more point: where an opening begins or the solid part ends.
test('also close to a sharp corner the steps go up to the sides, and no piece of them lies over another one', () => {
  const look = (name, pts, back, more = []) => {
    const line = back ? pts.toReversed() : pts, stairs = piece(-1, -1, line.flatMap(([x, z]) => [x, z]), { cls: ROAD.steps, width: 2.4, lift: Float32Array.from(line, (p) => p[2]) });
    const { pos, idx, a } = buildRoads(tileOf([stairs, ...more]), flat, 2, null).mesh, kind = (v) => (a[v * 4 + 3] & 0xffff) >> 8, sides = [], steps = [];
    for (let v = 0; v < pos.length / 3; v++) if (kind(v) === SURFACE.steps) steps.push([...pos.subarray(v * 3, v * 3 + 3)]);
    for (let i = 0; i < idx.length; i++) if (kind(idx[i]) === SURFACE.concrete) sides.push([idx[i], idx[i % 3 < 2 ? i + 1 : i - 2]].flatMap((v) => [...pos.subarray(v * 3, v * 3 + 3)]));
    for (const [x, y, z] of steps) {
      if (y < 0.1) continue;
      const here = sides.flatMap(([ax, ay, az, bx, by, bz]) => { // how high the edges of the sides are there
        const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        return Math.hypot(ax + dx * t - x, az + dz * t - z) < 0.002 ? [ay + (by - ay) * t] : [];
      });
      assert.ok(Math.min(...here) < y + 0.002 && Math.max(...here) > y - 0.06, `${name}: at ${x.toFixed(2)}, ${z.toFixed(2)}, ${y.toFixed(2)} m high, there is no side`);
    }
    let area = 0;
    for (let i = 0; i < idx.length; i += 3) {
      const [p, q, r] = [0, 1, 2].map((k) => idx[i + k] * 3);
      if (kind(p / 3) === SURFACE.steps) area += Math.abs((pos[q] - pos[p]) * (pos[r + 2] - pos[p + 2]) - (pos[q + 2] - pos[p + 2]) * (pos[r] - pos[p])) / 2;
    }
    return { steps, over: area - 2.4 * pts.slice(1).reduce((l, [x, z], i) => l + Math.hypot(x - pts[i][0], z - pts[i][1]), 0) };
  };
  for (const turn of [35, 62, 90]) for (const side of [-1, 1]) for (const back of [false, true]) {
    const a = (turn * side * Math.PI) / 180, dx = Math.cos(a), dz = Math.sin(a), slope = 0.65, name = `a turn of ${turn * side}${back ? ', from above' : ''}`;
    for (const after of [-1.6, -0.9, -0.3, 0.3, 0.9, 1.6]) {
      const high = SOLID[1] - after * slope;
      const near = `${name}, solid up to ${after} m behind it`, { steps, over } = look(near, [[-high / slope, 0, 0], [0, 0, high], [dx * 6, dz * 6, high + 6 * slope]], back);
      assert.ok(Math.abs(over) < 0.02, `${near}: ${over.toFixed(2)} m² of the steps lie over others`);
      for (let i = 0; i < steps.length; i += 2) { // one cut from the left to the right: it goes through the middle where the way is as high as that
        const [[ax, y, az], [bx, , bz]] = [steps[i], steps[i + 1]], d = (y - high) / slope;
        assert.ok(Math.hypot((ax + bx) / 2 - (d < 0 ? d : dx * d), (az + bz) / 2 - (d < 0 ? 0 : dz * d)) < 0.02, `${near}: a cut ${y.toFixed(2)} m high is not over the middle`);
      }
    }
    // The corner is close to the foot, and a path leads on to the lowest steps from the left, from the right or from both sides
    for (const last of [0.7, 1.3, 1.6]) for (const m of [0.3, 0.5, 0.7, 0.9]) for (const [from, to] of [[0, 9], [-9, 0], [-9, 9]]) {
      const path = piece(-1, -1, [dx * last * m - dz * from, dz * last * m + dx * from, dx * last * m - dz * to, dz * last * m + dx * to], { cls: ROAD.path, width: 0.5 });
      const near = `${name}, ${last} m from the foot, with a path at ${m} from ${from} to ${to}`, { steps, over } = look(near, [[-5, 0, (last + 5) * slope], [0, 0, last * slope], [dx * last, dz * last, 0]], back, [path]);
      if (last > 1) assert.ok(Math.abs(over) < 0.02, `${near}: ${over.toFixed(2)} m² of the steps lie over others`);
      // Here the way ends beside the corner: on the outside it ends square, or there would be a gap to the way that goes on
      else assert.ok(steps.some(([x, , z]) => Math.hypot(x - dx * last - dz * side * 1.2, z - dz * last + dx * side * 1.2) < 0.002), `${near}: its end is not square`);
    }
  }
});

// Up to SOLID a way stands on walls, and there one more goes across below it, see front() in raise(). As at -413, -398, where that is close behind a corner.
const turned = ({ pos, idx, dir, a }) => ({ pos: pos.map((v, i) => (i % 3 === 1 ? -v : v)), idx: idx.map((_, i) => idx[i - (i % 3) + [0, 2, 1][i % 3]]), dir: dir.map((v, i) => (i % 4 === 1 ? -v : v)), a }); // upside down: above() then tells what one sees from below
test('at a corner, too, one stands on the steps that are drawn, and falls through nowhere', () => {
  for (const [what, more, slope] of [['stairs', { cls: ROAD.steps, width: 2.4 }, 0.65], ['a footbridge', { cls: ROAD.path, width: 2.2 }, 0.12]]) for (const [where, land] of LANDS) {
    for (const turn of [35, 62, 90]) for (const side of [-1, 1]) for (const back of [false, true]) for (const high of [0.4, SOLID[1] - 0.6, SOLID[1] + 0.2, 4]) {
      const a = (turn * side * Math.PI) / 180, foot = Math.min(12, high / slope), pts = [[-foot, 0, Math.max(0, high - foot * slope)], [0, 0, high], [Math.cos(a) * 6, Math.sin(a) * 6, high + 6 * slope]], line = back ? pts.reverse() : pts;
      const e = piece(-1, -1, line.flatMap(([x, z]) => [x, z]), { ...more, lift: Float32Array.from(line, (p) => p[2]) }), { mesh } = buildRoads(tileOf([e]), land, 2, null), at = above([mesh, 0, 0]), { solids } = bodies([e], land);
      let spots = 0;
      for (let x = -foot - 2; x < 7; x += 0.17) for (let z = -7; z < 7; z += 0.17) {
        const [y] = at(x, z).find(([h, kind]) => !BESIDE.has(kind) && h > land.at(x, z) + 0.05) ?? [];
        if (y === undefined) continue;
        spots++;
        const floor = solids.floor(x, z, y, 0.55); // around the inside of a corner steps of several heights meet
        const about = [[0, 0], [0.02, 0], [-0.02, 0], [0, 0.02], [0, -0.02]], place = `${what} on ${where}, ${high} m high at a turn of ${turn * side}${back ? ', from above' : ''}: at ${x.toFixed(2)}, ${z.toFixed(2)}`;
        assert.ok(about.some(([dx, dz]) => at(x + dx, z + dz).some(([h]) => Math.abs(h - floor) < 0.1)), `${place} the shoes are ${(floor - y).toFixed(2)} m off`);
        // Its low part is solid: who is in it, because it was not loaded yet, gets on top
        if (y < land.at(x, z) + 1.9) assert.ok(about.some(([dx, dz]) => solids.floor(x + dx, z + dz, land.at(x, z), 0.55) > y - 0.1), `${place} somebody stays inside`);
      }
      assert.ok(spots > 300, `${spots} spots`);
    }
  }
});

test('stairs that turn rise evenly, and nobody falls through them on the way up or down', () => {
  // As at -1270, 533: over a landing to a short flight that turns back, and so the other way round. x, z and the height
  const flights = [[5.7, -6.8, 0], [4.3, -5.7, 1.3], [-1.1, -1.5, 1.3], [0.3, 0.3, 2.7], [4.3, -2.8, 5.8]], turned = [[-6, 0, 0], [0, 0, 1.5], [0.9, 1.6, 2.6], [5.5, 1.6, 5.4]];
  for (const shape of [flights, turned]) for (const mirror of [1, -1]) for (const up of [0, 0.2, 0.4, 0.6]) for (const back of [false, true]) {
    const pts = shape.map(([x, z, h], i) => [x, z * mirror, i ? h + up : 0]), line = back ? pts.toReversed() : pts;
    const e = piece(-1, -1, line.flatMap(([x, z]) => [x, z]), { cls: ROAD.steps, width: 2.4, lift: Float32Array.from(line, (p) => p[2]) }), { solids } = bodies([e]);
    for (let i = 1; i < pts.length; i++) for (let t = 0.02; t < 1; t += 0.02) {
      const [x, z, h] = [0, 1, 2].map((k) => pts[i - 1][k] + (pts[i][k] - pts[i - 1][k]) * t), floor = solids.floor(x, z, h, 0.55);
      assert.ok(Math.abs(floor - h) < 0.1, `${pts.length} points, ${up} m higher, side ${mirror}${back ? ', from above' : ''}: on the way to ${i} at ${t.toFixed(2)} the steps are ${floor.toFixed(2)} m high, not ${h.toFixed(2)}`);
    }
    for (const way of [pts, pts.toReversed()]) {
      const end = walk(solids, flat, way.map(([x, z]) => [x, z]), way[0][2]), [x, z, h] = way.at(-1);
      assert.ok(Math.hypot(end.x - x, end.z - z) < 0.5 && Math.abs(end.up - h) < 0.3, `${pts.length} points, ${up} m higher, side ${mirror}: who goes to ${x}, ${z}, ${h.toFixed(1)} gets to ${end.x.toFixed(1)}, ${end.z.toFixed(1)}, ${end.up.toFixed(1)}`);
    }
  }
});

test('the underside of stairs that turn goes round the corner as their steps do, and nowhere comes through them', () => {
  const down = ({ pos, idx, dir, a }) => ({ pos, idx: idx.map((v, i) => (i % 3 ? idx[i + (i % 3 === 1 ? 1 : -1)] : v)), dir: dir.map((v) => -v), a }); // what one sees from below
  for (const turn of [-120, -90, -60, -30, 30, 60, 90, 120]) for (const flight of [2.4, 4.8]) for (const [detail, plain] of [[2, false], [2, true]]) {
    const a = (turn * Math.PI) / 180, line = [[-flight, 0], [0, 0], [Math.cos(a) * flight, Math.sin(a) * flight]];
    for (const pts of [line, line.toReversed()]) {
      const e = piece(-1, -1, pts.flat(), { cls: ROAD.steps, width: 2.4, lift: Float32Array.from(pts, (_, i) => 3 + (i * flight) / 2) }), { mesh } = buildRoads(tileOf([e]), flat, detail, null, plain);
      const top = above([mesh, 0, 0]), low = above([down(mesh), 0, 0]);
      let spots = 0;
      for (let x = -flight - 1; x < flight + 1; x += 0.17) for (let z = -flight - 1; z < flight + 1; z += 0.17) {
        const steps = top(x, z).filter(([, kind]) => kind === SURFACE.steps).map(([h]) => h), under = low(x, z).filter(([, kind]) => kind === SURFACE.concrete).map(([h]) => h);
        if (steps.length !== 1 || !under.length) continue; // not where one flight is over the other
        spots++;
        assert.ok(steps[0] - Math.max(...under) > 0.25, `a turn of ${turn}, ${flight} m long, detail ${detail}${plain ? ', weak' : ''}: at ${x.toFixed(2)}, ${z.toFixed(2)} the steps are ${steps[0].toFixed(2)} m high and the underside ${Math.max(...under).toFixed(2)}`);
      }
      assert.ok(spots > 200, `${spots} spots`);
    }
  }
});

test('where the solid part of a way ends close to a corner, there is an underside or a wall all around below every place of it', () => {
  const near = [[0, 0], [0.06, 0], [-0.06, 0], [0, 0.06], [0, -0.06]];
  for (const [what, more, turns, slope] of [['stairs', { cls: ROAD.steps, width: 2.4 }, [30, 60, 90, 120], 0.5], ['a footpath', { cls: ROAD.path, width: 2.2 }, [45, 90], 0.3], ['a road', { width: 7 }, [20, 45], 0.1]]) {
    const solid = SOLID[more.cls ? 1 : 0], half = more.width / 2, reach = half * 2 + 0.3;
    for (const turn of turns) for (const side of [-1, 1]) for (const after of [-1.3, -0.4, 0.05, 0.4, 0.9, 1.6]) for (const back of [false, true]) {
      // It comes up along x to the corner at 0, 0 and is SOLID high `after` metres behind it. Before `sure` it stands on walls in any case.
      const a = (turn * side * Math.PI) / 180, dx = Math.cos(a), dz = Math.sin(a), high = solid - after * slope, foot = -high / slope, on = half + 8, inner = half * Math.tan(Math.abs(a) / 2), sure = Math.min(after, 0) - inner - 0.1;
      const pts = [[foot, 0, 0], [0, 0, high], [dx * on, dz * on, high + on * slope]], line = back ? pts.toReversed() : pts;
      const e = piece(-1, -1, line.flatMap(([x, z]) => [x, z]), { ...more, lift: Float32Array.from(line, (p) => p[2]) }), name = `${what}, a turn of ${turn * side}, solid up to ${after} m behind it${back ? ', from above' : ''}`;
      for (const plain of [false, true]) {
        const { mesh } = buildRoads(tileOf([e]), flat, 2, null, plain), look = looks(mesh), up = above([mesh, 0, 0]), down = above([turned(mesh), 0, 0]);
        const floor = (x, z) => up(x, z).filter(([, kind]) => kind !== SURFACE.concrete).at(-1)?.[0] ?? Infinity; // the lowest one
        for (let x = -reach; x < reach; x += half * 0.37) for (let z = -reach; z < reach; z += half * 0.37) {
          const h = floor(x, z), y = h * 0.5;
          if (h < 0.3 || near.some(([p, q]) => floor(x + p, z + q) === Infinity)) continue; // not below it, or at its very edge
          if ((x > sure || Math.abs(z) > half) && near.some(([p, q]) => down(x + p, z + q).length)) continue; // the underside begins 4 cm behind the wall across
          for (let v = 0; v < 360; v += 15) {
            const ux = Math.cos((v * Math.PI) / 180), uz = Math.sin((v * Math.PI) / 180);
            if (look(x + ux * 40, z + uz * 40, x, z, y) < Infinity) continue;
            const over = [400, 2000].some((n) => Array.from({ length: n }, (_, i) => (i * 40) / n).some((d) => up(x + ux * d, z + uz * d).at(-1)?.[0] < y + 0.1)); // from there one looks on to its lower part from above
            assert.ok(over, `${name}${plain ? ', weak' : ''}: a hole at ${x.toFixed(2)}, ${z.toFixed(2)}, below a floor ${h.toFixed(2)} m high, seen from ${v}°`);
          }
        }
      }
      const { solids } = bodies([e]), far = Math.max(after, inner) + half + 2, held = walk(solids, flat, [[dx * far, dz * far], [sure - 0.4, 0]]);
      assert.ok(Math.hypot(held.x - sure + 0.4, held.z) > 0.5, `${name}: one gets in below it`);
    }
  }
});

test('on weak devices the outside of a rail stands a little further out than the floor: in one plane with it, dots of the floor shine through', () => {
  for (const [what, more, l, high] of KINDS) for (const e of rising(more, l, high)) {
    const look = looks(buildRoads(tileOf([e]), flat, 2, null, true).mesh);
    for (const t of [0.25, 0.5, 0.9]) for (const side of [-1, 1]) for (const up of [-0.1, 0.1]) {
      const far = look(l * t, side * (e.width / 2 + 2), l * t, 0, high * t + up);
      assert.ok(far > 1.95 && far < 1.99, `${what}: from 2 m beside its floor one sees ${far.toFixed(3)} m far at x ${(l * t).toFixed(1)}`);
    }
  }
});

test('beside a street of the same height a ramp has no rail, and one begins where it is a step higher', () => {
  const street = piece(0, 1, [-60, 0, 80, 0], { width: 9 }), ramp = piece(2, 3, [-10, 4, 70, 12], { width: 4.6, lift: Float32Array.of(0, 4) }), { walls } = bodies([street, ramp]);
  for (let i = 0; i < walls.length; i += 6) {
    const [ax, az, bx, bz] = walls.slice(i, i + 4);
    for (const [x, z] of [[ax, az], [(ax + bx) / 2, (az + bz) / 2], [bx, bz]]) assert.ok(z > 4.4 || ((x + 10) / 80) * 4 > 0.4, `a rail in the street at ${x.toFixed(1)}, ${z.toFixed(1)}, where the ramp is ${(((x + 10) / 80) * 4).toFixed(2)} m high`);
  }
  assert.ok(walls.length, 'no rail at all');
});

test('the end of a rail at an opening is closed', () => {
  // A footpath on the ground leads over a low ramp. Somebody on it looks along the ramp from inside the opening, between the two sides of its rail.
  for (const more of [{ cls: ROAD.path, width: 2.2 }, { width: 7 }]) for (const pts of [[0, 0, 20, 0], [20, 0, 0, 0]]) {
    const ramp = piece(-1, -1, pts, { lift: Float32Array.from(pts, (x) => x / 10).filter((_, i) => i % 2 === 0), ...more }), path = piece(-1, -1, [2.5, -12, 2.5, 12], { cls: ROAD.path, width: 2.2 });
    const look = looks(buildRoads(tileOf([ramp, path]), flat, 2, null).mesh);
    for (const side of [-1, 1]) for (const [to, y] of [[9, 0.6], [0.5, 0.3]]) {
      const z = side * (more.width / 2 + 0.15), far = look(2.5, z, to, z, y);
      assert.ok(far > 1 && far < 1.4, `a ramp ${more.width} m wide: one looks ${far.toFixed(2)} m into its rail`);
    }
  }
  // The same at the side of a raised junction where no road goes on: a footpath on the ground leads over it where it is low, a footbridge where it is high.
  for (const [high, pts, lift] of [[0.3, [0, -12, 0, 12], null], [6, [0, -3, 0, -30], Float32Array.of(6, 6)]]) for (const back of [false, true]) {
    const roads = [[30, 0], [-30, 0], [0, 30]].map(([x, z], i) => (back ? piece(i + 2, 1, [x, z, 0, 0], { tb: 3.5, lift: Float32Array.of(high, high) }) : piece(1, i + 2, [0, 0, x, z], { ta: 3.5, lift: Float32Array.of(high, high) })));
    const look = looks(buildRoads(tileOf([...roads, piece(-1, -1, pts, { cls: ROAD.path, width: 2.2, lift })]), flat, 2, null).mesh);
    for (const side of [-1, 1]) {
      const far = look(0, -3.65, side * 3.4, -3.65, high + 0.3);
      assert.ok(far > 1 && far < 1.4, `a junction ${high} m high: one looks ${far.toFixed(2)} m into its rail`);
    }
  }
});

// ---------- the city ----------

// Every ramp and footbridge of a tile from its foot to where it is 2 m high, or to its next point, but not in a junction: how many metres of its sides
// one looks through under.
async function open(tx, tz) {
  const tile = await cityTile(tx, tz), { mesh } = buildRoads(tile, terrain, 2, []), look = looks(mesh), at = surface(mesh), ground = (x, z) => terrain.at(tile.ox + x, tile.oz + z), found = [];
  let all = 0;
  for (const e of tile.roads) if (e.lift && !e.steel) for (let i = 1; i < e.n; i++) for (const [f, g] of [[i - 1, i], [i, i - 1]]) {
    const [ax, az, bx, bz] = [f, f, g, g].map((k, n) => e.pts[k * 2 + (n % 2)]), l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, half = e.width / 2;
    if (e.lift[f] >= 0.06 || e.lift[g] < 0.3 || l < 0.5) continue;
    const cut = (k) => (k ? (k === e.n - 1 ? e.tb : 0) : e.ta); // so far the junction at this end reaches
    for (let s = 0.1 + cut(f); s < l - 0.6 - cut(g) && (e.lift[g] * s) / l < 2; s += 0.2) for (const side of [-1, 1]) {
      const x = ax + dx * s, z = az + dz * s, nx = -dz * side, nz = dx * side, low = ground(x + nx * half, z + nz * half);
      const floor = at(x + nx * (half - 0.05), z + nz * (half - 0.05), ground(x, z) + e.lift[f] + ((e.lift[g] - e.lift[f]) * s) / l);
      if (!(floor - low > 0.1)) continue; // so little is not seen
      all += 0.2;
      if (look(x + nx * (half + 1.2), z + nz * (half + 1.2), x, z, (floor + low) / 2) === Infinity && look(x + nx * (half + 7), z + nz * (half + 7), x, z, (floor + low) / 2) === Infinity) found.push([tile.ox + x, tile.oz + z, floor - low]);
    }
  }
  return { all, found };
}

test('the ramps and footbridges of the real city have sides at the foot', async () => {
  for (const [tx, tz] of [[-3, -2], [2, -1], [-2, 2], [-2, 1], [0, 1], [0, 0]]) {
    const { all, found } = await open(tx, tz);
    assert.ok(all > 20, `tile ${tx}, ${tz}: only ${all.toFixed(0)} m looked at`);
    assert.ok(found.length * 0.2 < all * 0.01, `tile ${tx}, ${tz}: one looks through under ${(found.length * 0.2).toFixed(1)} of ${all.toFixed(0)} m, as at ${found.slice(0, 5).map(([x, z, h]) => `${x.toFixed(1)}, ${z.toFixed(1)} (${h.toFixed(2)} m)`).join(' and ')}`);
  }
});
