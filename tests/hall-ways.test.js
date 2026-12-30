// The ways from a ticket hall up to the street, each in one piece: where they lie (src/stations/hall/climb.js), the stairs and escalators between their walls
// (ways.js) and what stands around their heads in the glass house (heads.js). With the ways of the MRT station Bukit Bintang, as a piece of their own in an empty world.
// Run: node --test tests/hall-ways.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { climb, holeOf, openingsOf } from '../src/stations/hall/climb.js';
import { heads, openings, stoop } from '../src/stations/hall/heads.js';
import { wayUp } from '../src/stations/hall/ways.js';
import { CEILINGS, CLIMBS, EXITS, FLOORS } from '../src/stations/bukitbintang/plan.js';
import { standing } from '../src/stations/parts.js';
import { Build } from '../src/world/build.js';
import { heights, stage, walk } from './stage.js';

const F = FLOORS.hall, hall = { y: F, high: CEILINGS.hall }, RAIL = 2.75;
const looks = (way) => (way.landing ? { bar: 0x8a8f8d, glass: -1 } : {}); // the stairs of Pintu C: from the hall one looks in at their side, see concourse.js
const names = [...new Set(CLIMBS.map((way) => way.name))], waysOf = (name) => CLIMBS.filter((way) => way.name === name), title = (way) => `Pintu ${way.name}, ${way.lanes.join(' and ')}`;

// All ways of a Pintu, with a floor before their mouths and the level floor of the house over them.
function made(name, more) {
  const ways = waysOf(name), [main] = ways, X1 = Math.max(...openings(ways).map((q) => q.x1)) + 3;
  const all = stage(function* (t) {
    for (const way of ways) {
      const c = (s, q) => { const [u, v] = way.spot(s, q); return [u, F, v]; };
      t.floor([c(-8, -4), c(0.05, -4), c(0.05, 4), c(-8, 4)]);
      yield* wayUp(t, hall, way, looks(way));
    }
    // As the entrance has it: x down the stairs, z to the right of whoever goes down, y = 0 the level floor.
    const [u, v] = main.spot(...main.from(0, 0)), [du, dv] = main.dir;
    standing(t, u, main.street, v, Math.atan2(-dv, -du), (o) => heads({ ...o, hold: o.wall }, openings(ways), { x0: main.door, x1: X1, w: main.w, down: 'down' }));
  }, more);
  return { ...all, ways, main, X1 };
}
const drawn = new Map(names.map((name) => [name, made(name)])), of = (way) => drawn.get(way.name);

// Where somebody walks from the hall up to the door: [s, q] on the way.
function line(way, f) {
  const out = way.from(of(way).main.door + 0.5, 0), clear = Math.max(...way.top.map((q) => q.head)) + 0.7;
  const from = f.kind === 'stairs' || way.foot > RAIL ? -1.5 : way.foot - RAIL - 1.2, low = [[-5, 0], [from, f.q]];
  if (!way.landing) return [...low, [clear, f.q], out];
  const { s0, s1 } = way.landing, [first, second] = way.flights;
  return [[-2, first.q], [(s0 + s1) / 2, first.q], [(s0 + s1) / 2, second.q], [clear, second.q], [out[0], second.q]];
}
const spots = (way, list) => list.map(([s, q]) => way.spot(s, q));

test('one walks from the hall over every flight up to the door of the glass house, and down again', () => {
  for (const way of CLIMBS) for (const f of way.landing ? [way.flights[0]] : way.flights) {
    const { solids } = of(way), list = spots(way, line(way, f));
    let step = 0;
    const look = (_, up) => (step = Math.max(step, Math.abs(up)));
    const up = walk(solids, list, F, { look }), back = walk(solids, [...list].reverse(), up.y, { look });
    assert.ok(Math.abs(up.y - way.street) < 0.01, `${title(way)}: comes to ${(up.y - F).toFixed(2)} m, the door lies at ${(way.street - F).toFixed(2)} m`);
    assert.ok(Math.abs(back.y - F) < 0.01, `${title(way)}: ends ${(back.y - F).toFixed(2)} m over the hall`);
    assert.ok(step < 0.2, `${title(way)}: a step of ${step.toFixed(2)} m`);
  }
});

test('the steps are drawn, and hold people, where climb.js says', () => {
  for (const way of CLIMBS) for (const f of way.flights) {
    const { faces, solids } = of(way);
    for (let s = f.from + 0.4; s < f.to - 0.3; s += 0.31) {
      const [u, v] = way.spot(s, f.q), want = f.at(s), seen = heights(faces, u, v, 1).filter((y) => y < want + 0.3).at(-1);
      assert.ok(Math.abs(seen - want) < 0.21, `${title(way)}, ${f.kind} ${s.toFixed(1)} m from the mouth: drawn at ${seen?.toFixed(2)}, not ${want.toFixed(2)}`);
      assert.ok(Math.abs(solids.floor(u, v, want + 0.2, 0.2) - want) < 0.1, `${title(way)}, ${f.kind} ${s.toFixed(1)} m from the mouth: stands at ${solids.floor(u, v, want + 0.2, 0.2).toFixed(2)}, not ${want.toFixed(2)}`);
    }
  }
});

test('stairs are as people build them: at most 16 steps in one flight, none higher than 18 cm, and escalators climb at 30 degrees', () => {
  for (const way of CLIMBS) for (const f of way.flights) {
    if (f.kind !== 'stairs') {
      assert.ok(Math.abs((f.y1 - f.y0) / (f.to - f.from) - Math.tan(Math.PI / 6)) < 1e-9, title(way));
      continue;
    }
    assert.ok(Math.max(...f.shape.flights) <= 16, `${title(way)}: ${f.shape.flights}`);
    assert.ok((f.y1 - f.y0) / f.shape.steps <= 0.18 && (f.y1 - f.y0) / f.shape.steps > 0.15, `${title(way)}: ${((f.y1 - f.y0) / f.shape.steps).toFixed(3)} m a step`);
  }
});

test('where escalators stand out into the hall, one walks round them, not through their steel', () => {
  const way = CLIMBS.find((w) => w.plate), { solids, b } = of(way), out = way.foot - RAIL;
  for (const s of [out + 0.4, -0.5]) for (const k of [-1, 1]) {
    let near = Infinity;
    assert.throws(() => walk(solids, spots(way, [[s, k * 2.9], [s, 0]]), F, { most: 300, look: ({ x, z }) => (near = Math.min(near, Math.hypot(x - way.spot(s)[0], z - way.spot(s)[1]))) }), /stuck/, `${s} m before the mouth`);
    assert.ok(near > way.half + 0.25 && near < way.half + 0.5, `comes to ${near.toFixed(2)} m from the middle`);
  }
  // The steel plate in the floor before them ends where the plan says so.
  const plates = [];
  for (let i = 0; i < b.pos.length; i += 3) if (Math.abs(b.pos[i + 1] - F - 0.012) < 1e-4) plates.push((b.pos[i] - way.at[0]) * way.dir[0] + (b.pos[i + 2] - way.at[1]) * way.dir[1]);
  assert.ok(Math.abs(Math.min(...plates) - (way.foot - way.plate)) < 0.01, `it ends at ${Math.min(...plates)}`);
});

test('nobody leaves the steps to the sides, on none of them all the way up', () => {
  for (const way of CLIMBS) for (const f of way.flights) for (const k of [-1, 1]) {
    const { solids } = of(way);
    walk(solids, spots(way, [[f.from + 0.2, f.q], [f.to - 0.2, f.q]]), f.y0 + 0.1, { aside: k * 0.7, look: ({ x, z, y }) => {
      const s = (x - way.at[0]) * way.dir[0] + (z - way.at[1]) * way.dir[1], q = (z - way.at[1]) * way.dir[0] - (x - way.at[0]) * way.dir[1];
      assert.ok(Math.abs(q - f.q) < f.wide / 2 - 0.2, `${title(way)}, ${f.kind}: ${(q - f.q).toFixed(2)} m beside its middle, ${s.toFixed(1)} m from the mouth`);
      assert.ok(Math.abs(y - f.at(s)) < 0.25, `${title(way)}, ${f.kind}: ${(y - f.at(s)).toFixed(2)} m over the steps`);
    } });
  }
});

test('nobody falls from the level floor into an opening, however they run against the granite around it', () => {
  for (const name of names) {
    const { solids, ways, main, X1 } = drawn.get(name), all = ways.flatMap((way) => way.open.map((q) => ({ way, ...q })));
    // From the door straight at every place of the front, also between and beside the heads.
    for (let z = -main.w + 0.4; z < main.w - 0.3; z += 0.13) for (const aside of [-0.8, 0, 0.8]) {
      const [s, q] = main.from(main.door + 0.4, z), [far] = main.from(X1, z);
      let low = null;
      try {
        walk(solids, spots(main, [[s, q], [far, q]]), main.street, { most: 260, aside, look: (p) => { if (p.y < main.street - 0.3 && !low) low = { ...p }; } });
      } catch (error) {
        if (!/stuck/.test(error.message)) throw error;
      }
      if (!low) continue;
      // Whoever goes down does it on steps.
      const on = all.some(({ way }) => way.top.some((f) => { const a = (low.x - way.at[0]) * way.dir[0] + (low.z - way.at[1]) * way.dir[1], b = (low.z - way.at[1]) * way.dir[0] - (low.x - way.at[0]) * way.dir[1]; return Math.abs(b - f.q) < f.wide / 2 && Math.abs(low.y - f.at(a)) < 0.3; }));
      assert.ok(on, `Pintu ${name}: ${(low.y - main.street).toFixed(2)} m below the street, beside the steps, from ${z.toFixed(2)}`);
    }
  }
});

test('over the head is always room', () => {
  for (const way of CLIMBS) for (const f of way.flights) {
    const { faces } = of(way);
    for (let s = Math.max(0.1, f.from); s < Math.min(way.tail, f.head) - 0.05; s += 0.35) for (const k of [-0.5, 0, 0.5]) {
      const [u, v] = way.spot(s, f.q + k * (f.wide - 0.7)), over = heights(faces, u, v, -1).find((y) => y > f.at(s) + 0.5);
      assert.ok(over > f.at(s) + 2.6, `${title(way)}, ${f.kind}: ${over === undefined ? 'no ceiling' : (over - f.at(s)).toFixed(2)} ${s.toFixed(1)} m from the mouth`);
    }
  }
});

// ---------- what one sees ----------

// The triangles that stand upright and look along n.
const upright = (faces, n) => faces.filter(({ n: m }) => m[0] * n[0] + m[2] * n[1] > 0.95);
// Does one of them cover a place on its plane?
function cover({ p }, n, u, y, v) {
  const flat = p.map(([a, h, c]) => [(a - u) * n[1] - (c - v) * n[0], h - y, (a - u) * n[0] + (c - v) * n[1]]);
  if (flat.some((q) => Math.abs(q[2]) > 0.03)) return false;
  const cross = (i) => { const [a, b] = [flat[i], flat[(i + 1) % 3]]; return a[0] * b[1] - a[1] * b[0]; }, c = [0, 1, 2].map(cross);
  return c.every((q) => q >= -1e-9) || c.every((q) => q <= 1e-9);
}

// The walls beside the steps: at q, from s to s, along this flight. look: into the way.
const sides = (way) => {
  const [first] = way.flights, last = way.flights.at(-1), { landing: l, half } = way;
  return l ? [[-half, 0, l.s1, first, 1], [half, 0, l.s0, first, -1], [l.q1, l.s0, last.head, last, -1], [last.q - last.wide / 2, l.s1, last.head, last, 1]] : [[-half, 0, first.head, first, 1], [half, 0, last.head, last, -1]];
};

test('its walls are closed from the steps up to the ceiling, and behind the end of that up to the street, but for the side where one looks in from the hall', () => {
  for (const way of CLIMBS) for (const [q, from, to, f, look] of sides(way)) {
    const { faces } = of(way), n = [-way.dir[1] * look, way.dir[0] * look], beside = upright(faces, n), { glass } = looks(way), holes = [];
    for (let s = from + 0.1; s < to - 0.05; s += 0.35) {
      const [a, c] = way.spot(s, q), up = s < way.tail ? way.ceiling(s) : way.street, least = look === -glass ? F + hall.high + 0.04 : f.at(s) + 0.04;
      for (let y = Math.max(least, f.at(s) + 0.04); y < up - 0.02; y += 0.06) if (!beside.some((face) => cover(face, n, a, y, c))) holes.push(`${s.toFixed(1)} m from the mouth, ${(y - f.at(s)).toFixed(2)} m over the steps`);
    }
    assert.equal(holes.length, 0, `${title(way)}, at ${q.toFixed(2)}: ${holes.length} places, the first ${holes[0]}`);
  }
});

// Stairs have landings, so they lie lower than an escalator beside them, the more the further up. Its steel has to reach down to them.
test('between two flights that lie beside each other there is no hole', () => {
  for (const way of CLIMBS) for (const [i, f] of way.flights.entries()) {
    const g = way.flights[i + 1];
    if (!g || g.from !== f.from) continue;
    const { faces } = of(way), q = (f.q + g.q) / 2 + (f.wide - g.wide) / 4, holes = [];
    for (const [low, high, look] of [[f, g, -1], [g, f, 1]]) {
      const n = [-way.dir[1] * look, way.dir[0] * look], beside = faces.filter(({ n: m }) => m[0] * n[0] + m[2] * n[1] > 0.95);
      for (let s = f.from + 0.5; s < Math.min(f.to, g.to) - 0.2; s += 0.35) for (let y = low.at(s) + 0.1; y < high.at(s) - 0.02; y += 0.1) {
        // The steel stands a little beside the middle: looked for within 40 cm of it.
        const found = [...Array(9)].some((_, k) => { const [a, c] = way.spot(s, q + (k - 4) * 0.05); return beside.some((face) => cover(face, n, a, y, c)); });
        if (!found) holes.push(`${s.toFixed(1)} m from the mouth, ${(y - low.at(s)).toFixed(2)} m over the ${low.kind}`);
      }
    }
    assert.equal(holes.length, 0, `${title(way)}: ${holes.length} places, the first ${holes[0]}`);
  }
});

test('from the head one sees a white wall over the end of the ceiling, and no gap between both', () => {
  for (const way of CLIMBS) {
    const { faces } = of(way), beside = upright(faces, way.dir);
    for (const f of way.top) for (const k of [-0.45, 0, 0.45]) {
      const [a, c] = way.spot(way.tail, f.q + k * f.wide);
      for (let y = way.ceiling(way.tail) + 0.01; y < way.street + 2.6; y += 0.1) assert.ok(beside.some((face) => cover(face, way.dir, a, y, c)), `${title(way)}: a hole ${(way.street - y).toFixed(2)} m below the street`);
    }
  }
});

// The openings in the ground of the map are a little larger than the ones between the walls. One must not look through beside them.
test('beside the openings the level floor lies, or granite stands, wherever the ground is open', () => {
  for (const name of names) {
    const { faces, ways, main } = drawn.get(name), all = ways.flatMap(openingsOf);
    for (const wide of ways.map((way) => holeOf(way))) for (let x = wide.x0 + 0.02; x < wide.x1; x += 0.1) for (let z = wide.z0 + 0.03; z < wide.z1; z += 0.09) {
      if (all.some((q) => x > q.x0 - 0.01 && x < q.x1 + 0.01 && z > q.z0 - 0.01 && z < q.z1 + 0.01) || Math.abs(z) > main.w) continue;
      const [u, v] = main.spot(...main.from(x, z)), up = heights(faces, u, v, 1).at(-1);
      assert.ok(up > main.street - 0.01, `Pintu ${name}: nothing at ${x.toFixed(2)}, ${z.toFixed(2)}, the highest is ${(up - main.street).toFixed(2)}`);
    }
  }
});

test('weak devices get much less to draw', () => {
  const all = (more) => names.reduce((sum, name) => sum + (more ? made(name, more) : drawn.get(name)).b.idx.length / 3, 0), [low, full] = [all({ plain: true }), all()];
  assert.ok(low < full * 0.75, `${low} of ${full} triangles`);
});

test('the ceiling of the hall goes on into the way before it rises, and ends half a metre below the street', () => {
  for (const [i, row] of EXITS.entries()) {
    const way = climb(row, hall);
    assert.deepEqual([way.street, way.tail, way.top.length], [CLIMBS[i].street, CLIMBS[i].tail, CLIMBS[i].top.length]);
    assert.ok(way.ceiling(0) === F + hall.high && way.bend > 0.4, `${title(way)}: it rises ${way.bend.toFixed(2)} m from the mouth on`);
    const drop = way.street - way.ceiling(way.tail);
    assert.ok(drop > 0.45 && drop < 1.6, `${title(way)}: it ends ${drop.toFixed(2)} m below the street`);
  }
});

test('the steps before a door end at the pavement, and there is a second one only where the street lies lower', () => {
  const x0 = -8, w = 3;
  for (const [what, high, lower] of [
    ['level with the floor', () => 0, []], ['a little lower', () => -0.05, []], ['falling to the left, as before Pintu C', (x, z) => -0.15 + z * 0.028, [-2.95, 0.71]], ['much lower', () => -0.24, [-2.95, 2.95]],
  ]) {
    const b = new Build(), floors = [];
    stoop({ b, floor: (ring) => floors.push(ring), high }, { x0, w });
    const at = (k) => b.pos.slice(k * 3, k * 3 + 3), low = [];
    for (let i = 0; i < b.idx.length; i += 3) {
      const [p, q, r] = [0, 1, 2].map((k) => at(b.idx[i + k])), [u, v] = [q, r].map((o) => o.map((n, k) => n - p[k])), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (const [x, y, z] of [p, q, r]) assert.ok(y > high(x, z) - 0.021, `${what}: ${((high(x, z) - y) * 100).toFixed(0)} cm under the pavement at ${x.toFixed(2)}, ${z.toFixed(2)}`);
      const level = Math.abs(n[1]) > Math.hypot(n[0], n[2]);
      if (level) assert.ok(n[1] > 0, `${what}: the top of a step looks up`);
      else assert.ok(n[0] < 1e-9 && (Math.abs(n[2]) < 1e-9 || n[2] * p[2] > 0), `${what}: the front looks to the street, and the ends to the sides`);
      if (level && p[1] < -0.01) low.push(p[2], q[2], r[2]);
    }
    assert.deepEqual(low.length ? [Math.min(...low), Math.max(...low)].map((z) => +z.toFixed(2)) : [], lower, `${what}: from where to where the lower step goes`);
    assert.equal(floors.length, 2, 'one walks up over a slope, not over steps');
  }
});
