// The two platforms of the MRT station Bukit Bintang as they are drawn, see docs/places/bukitbintang-mrt.md. One walks through
// them in bukitbintang-walk.test.js, their boards over the doors are read in readable.test.js.
// Run: node --test tests/bukitbintang-platforms.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, toWorld } from '../shared/station.js';
import { HIGH, LINES, LOW, OPEN, SLOTS, at } from '../src/stations/bukitbintang/kit.js';
import { under } from '../src/stations/bukitbintang/pintuc.js';
import { CEILINGS, ESCALATORS, FLOORS, OPENINGS, PLATFORM, RED, SHAFT, SIDE_STAIR, STAIRS, stepsAt } from '../src/stations/bukitbintang/plan.js';
import { panels } from '../src/stations/bukitbintang/redwall.js';
import { BARS, HOLES, SIGNPOSTS, railing } from '../src/stations/bukitbintang/shaft.js';
import { LISTS, display, rooms } from '../src/stations/bukitbintang/signs.js';
import { PLACES } from '../src/stations/bukitbintang/things.js';
import { CLOSED } from '../src/stations/bukitbintang/under.js';
import { womenDoors } from '../src/stations/bukitbintang/women.js';
import { Build, KIND } from '../src/world/build.js';
import { flicker } from './flicker.js';
import { holds, used } from './material.js';

await import('./looks.js');
const { by, network, stations, world } = await import('./place.js'), { look } = await import('./drawn.js'), { built } = await import('./built.js');
const st = by('KG18A'), s = stations.list[st.id], LEVELS = ['lower', 'upper'], LINE = network.lines.find((l) => l.id === 'KG');

// As on strong devices: the rooms get a surface of their own as soon as its program is made.
let made = 0;
stations.ready = async (material) => { made++; return material; };
stations.need(s);
for (let i = 0; i < 400 && s.inner.own[0].material === stations.room; i++) await new Promise((done) => setTimeout(done, 5));

test('strong devices get the surfaces that mirror the room, for its walls and for the glass of the doors', () => {
  const [walls, ...panes] = s.inner.own;
  assert.equal(made, 4);
  assert.equal(walls.material.length, 3);
  assert.ok(!walls.material.includes(stations.room));
  assert.equal(panes.length, 2, 'the doors of both platforms');
  for (const pane of panes) assert.notEqual(pane.material, stations.leafGlass);
});

test('if the graphics chip refuses the program of one of these surfaces, there is the usual one, and nothing is black', async () => {
  const { own } = s, { dress } = own, asked = [], look = async (refused) => {
    const inner = { own: [{ material: 'usual' }, { material: 'glass' }] };
    own.dress = null;
    asked.length = 0;
    await stations.dress.call({ ready: async (material) => refused.includes(asked.push(material) - 1) ? false : material }, { st, own, inner });
    own.dress = dress;
    return inner.own.map((mesh) => mesh.material);
  };
  assert.deepEqual(await look([0, 1, 2, 3]), [['usual', 'usual', 'usual'], 'glass']);
  const [rooms, pane] = await look([2]);
  assert.ok(rooms[0] === asked[0] && rooms[1] === asked[1] && rooms[2] === 'usual' && pane === asked[3]);
});

test('the program of each surface holds what its triangles have, and no more', () => {
  const [{ material, geometry: { attributes: { aInfo }, index, groups } }, ...panes] = s.inner.own;
  groups.forEach(({ start, count }, n) => {
    assert.deepEqual(holds(material[n]), used(Array.from({ length: count }, (_, i) => [aInfo.getX(index.getX(start + i)), 0, 0, 0]).flat()), `surface ${n}`);
  });
  for (const pane of panes) assert.deepEqual(holds(pane.material), used(pane.geometry.attributes.aInfo.array));
});

test('and so the one for the doors of all platforms', () => {
  const all = new Set(['steel']); // the usual doors, see leafShape() in stations.js
  for (const draw of new Set(stations.list.map((q) => q.own?.file.room?.leaf).filter(Boolean))) {
    for (const plain of [false, true]) {
      const b = new Build();
      draw({ b, g: new Build(), plain, moves() {}, stays() {} });
      used(b.info).forEach((name) => all.add(name));
    }
  }
  assert.deepEqual(holds(stations.leaf), [...all].sort());
});

test('the hall, the platforms and the steel round the escalators have a surface each, and each triangle has the right one', () => {
  const [{ geometry: { attributes: { position: at, aInfo }, index, groups }, position: o }] = s.inner.own, floor = st.ys[0] + FLOORS.hall - 0.02 - o.y, many = groups.map(({ count }) => count / 3);
  assert.equal(many.reduce((a, b) => a + b, 0), index.count / 3);
  assert.ok(many[0] > 2000 && many[1] > 20000 && many[2] > 800, many.join(', '));
  groups.forEach(({ start, count }, n) => {
    for (let i = start; i < start + count; i++) {
      const id = index.getX(i), y = at.getY(id), steel = aInfo.getX(id) % 128 === KIND.gold;
      assert.ok(n === 0 ? y > floor - 1e-3 : y < floor + 1e-3 && steel === (n === 2), `surface ${n} at ${(y - floor).toFixed(3)}, ${steel ? 'steel' : 'not steel'}`);
    }
  });
});

test('what the steel round the escalators and stairs mirrors jumps only where there is a joint between two sheets', () => {
  const [{ geometry: { attributes: { position, aInfo }, index, groups }, position: o }] = s.inner.own, minus = (p, q) => p.map((x, i) => x - q[i]), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const triangles = (start, count, which) => {
    const out = [];
    for (let i = start; i < start + count; i += 3) {
      const ids = [0, 1, 2].map((n) => index.getX(i + n));
      if (!which(ids[0])) continue;
      const p = ids.map((id) => local([position.getX(id) + o.x, position.getY(id) + o.y, position.getZ(id) + o.z])), n = cross(minus(p[1], p[0]), minus(p[2], p[0])), l = Math.hypot(...n);
      out.push({ number: aInfo.getW(ids[0]), p, n: n.map((x) => x / l) });
    }
    return out;
  };
  const sheets = triangles(groups[2].start, groups[2].count, () => true), joints = triangles(0, index.count, (id) => aInfo.getX(id) % 128 === KIND.steel && aInfo.getW(id) >= 100), edges = new Map();
  for (const t of sheets) for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) {
    if (Math.abs(t.n[1]) > 0.7 && Math.abs(t.p[i][2] - t.p[j][2]) < 0.1) continue; // two escalators side by side
    const key = [t.p[i], t.p[j]].map((q) => q.map((x) => Math.round(x * 500)).join()).sort().join(' ');
    edges.set(key, [...(edges.get(key) ?? []), { ...t, middle: t.p[i].map((x, k) => (x + t.p[j][k]) / 2) }]);
  }
  const on = (q, { p: [a, b, c], n }) => Math.abs(dot(minus(q, a), n)) < 0.01 && [[a, b], [b, c], [c, a]].every(([f, g]) => dot(cross(minus(g, f), minus(q, f)), n) > -1e-3);
  let seams = 0;
  for (const [one, ...more] of edges.values()) {
    if (!more.some((t) => t.number !== one.number && dot(t.n, one.n) > 0.9)) continue;
    seams++;
    assert.ok(joints.some((t) => on(one.middle, t)), `no joint at ${one.middle.map((x) => x.toFixed(2))}`);
  }
  assert.ok(seams > 60, `${seams} seams`);
});

// All that is drawn, a place in the world as station coordinates, and 76 ways to look.
const { around, seen } = look([st]), base = st.ys[0];
const local = ([x, y, z]) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, y - base, dz * st.tx - dx * st.tz]; };
const ways = Array.from({ length: 76 }, (_, i) => { const y = 1 - (2 * i + 1) / 76, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });

test('the monorail station beside it has the same file, but nothing of these rooms: its own display, no mirrors made for its place', () => {
  const high = stations.list[by('MR6').id], { display: screen } = stations, drawn = [];
  stations.need(high);
  assert.equal(high.own, s.own);
  assert.equal(high.inner.own, undefined);
  assert.equal(high.ledMesh.material, stations.led);
  assert.equal(s.ledMesh.material, stations.bright);
  stations.display = { draw: (rows, look) => drawn.push(look) };
  for (const at of [high, s, high]) stations.tick(0.1, { openAt: () => 0 }, at);
  stations.display = screen;
  assert.deepEqual(drawn, [undefined, display, undefined]);
});

test('over every step of the escalators and stairs there is room for a head', () => {
  const lines = [
    ...ESCALATORS.map((e) => ({ ...e, at: e.v, wide: 1.3, low: FLOORS[e.low], high: FLOORS[e.high] })),
    ...STAIRS.halves.map((h) => ({ ...h, at: h.v, low: FLOORS[h.low], high: FLOORS[h.high] })),
    ...SIDE_STAIR.flights,
  ], wrong = [];
  for (const { along = 'u', foot, top, at, wide, low, high } of lines) for (let i = 0; i <= 30; i++) for (const q of [0.3 - wide / 2, 0, wide / 2 - 0.3]) {
    const s = foot + ((top - foot) * i) / 30, place = along === 'u' ? [s, at + q] : [at + q, s], [x, z] = toWorld(st, ...place);
    const step = world.solids.floor(x, z, base + low + ((high - low) * i) / 30 + 1, 2.2), y = step + 0.4;
    assert.ok(step > base + low - 0.1, `no step at ${place}`);
    around({ x, y, z }, 6);
    const hit = seen(x, y, z, x, y + 5, z, true);
    if (hit && hit.at * 5 < 1.7) wrong.push(`${(hit.at * 5 + 0.4).toFixed(2)} m over the step at ${place.map((p) => p.toFixed(1))}, ${(step - base).toFixed(1)} up`);
  }
  assert.deepEqual(wrong.slice(0, 12), []);
});

test('from everywhere on the platforms one sees the front of a wall, a floor or a ceiling, and no hole', () => {
  const wrong = new Map();
  let eyes = 0;
  for (const level of [0, 1]) for (let u = -45; u <= 45; u += 7.5) for (const v of [-3.4, -6.4, -10.6]) {
    if (level && u < SIDE_STAIR.flights[0].top && v < SIDE_STAIR.landings[0][3]) continue; // behind the walls of the stair to the gates nobody gets
    const [x, z] = toWorld(st, u, v), floor = st.ys[level] + FLOOR;
    if (Math.abs(world.solids.floor(x, z, floor + 0.3, 0.6) - floor) > 0.02 || world.solids.push(x, z, 0.3, floor + 0.3, floor + 1.7).hit) continue; // an escalator, an opening, a bench
    if (CLOSED().some(([low, u0, u1, v0, v1]) => low === LEVELS[level] && (u - u0) * (u - u1) < 0 && v > v0 && v < v1)) continue; // where nobody gets in
    eyes++;
    around({ x, y: floor + 1.6, z }, 70);
    const high = eyes % 2 || seen(x, floor + 1.6, z, x, floor + 2.9, z, true) ? 1.6 : 2.7; // of a person, or of the camera behind one, if nothing hangs lower
    for (const [dx, dy, dz] of ways) {
      const eye = [x, floor + high, z], to = [eye[0] + dx * 70, eye[1] + dy * 70, eye[2] + dz * 70], hit = seen(...eye, ...to, true);
      if (hit && (!hit.back || hit.what === 'a sign')) continue; // the stickers on the glass of the escalators have only a front
      // Where it leaves the room of the platforms: into the tunnel and into the hall one may look out.
      const a = local(eye), b = local(hit ? eye.map((p, k) => p + (to[k] - p) * hit.at) : to), top = FLOORS.upper + CEILINGS.upper;
      if (b[2] > PLATFORM.doors - 0.02 || b[1] > top - 0.02) continue;
      const place = b.map((p) => p.toFixed(1)).join(', ');
      wrong.set(place, `${hit ? 'the back of a wall' : 'nothing'} at ${place}, from ${a.map((p) => p.toFixed(1)).join(', ')}`);
    }
  }
  assert.ok(eyes > 55, `${eyes} places`);
  assert.deepEqual([...wrong.values()].slice(0, 12), []);
});

test('narrow places are closed too: beside the lines of light, in the joints, where two pieces meet', () => {
  // [what, from, through], heights over the rails below
  const looks = [], far = [LINES.far - LINES.wide, LINES.far + LINES.wide].map(at), add = (what, from, through) => looks.push([what, from, through]);
  for (const level of LEVELS) {
    const F = FLOORS[level];
    for (let u = -42; u <= 42; u += 6) for (const du of [-3, -1, 1, 3]) for (const v of far) add('the wide line of light', [u, F + 1.6, -4.6], [u + du, F + LOW.high + 0.012, v]);
    for (const v of [-12, -12.6]) for (const [y, h] of [[1.6, 2.222], [2.7, 2.198]]) add('a dark joint of the wall in the niche of the lift', [-31.6, F + y, v], [-30.65, F + h, v + 0.1]);
  }
  for (const v of [-11, -10, -9, -8]) add('the floor beside the landing', [-5, FLOORS.middle + 1.6, -9], [-3.6, FLOORS.middle, v]);
  // The steps of the stairs reach to the side of the escalator, and the walls below both meet.
  const [low, half] = STAIRS.halves, side = low.v + low.wide / 2 + 0.01;
  for (const u of [-17, -16.3, -15.6]) add('the side of the stairs, beside the escalator', [u - 1.5, FLOORS.lower + 1.9, low.v], [u, FLOORS.lower + ((u - low.foot) / 0.3) * 0.174, side]);
  for (const y of [0.5, 1.2, 1.8]) add('where the walls below the stairs and the escalator meet', [-6, FLOORS.lower + 1.6, -8], [-12.1, FLOORS.lower + y, side]);
  for (const d of SLOTS.slice(0, 3)) for (const [u, to] of [[SHAFT.u0, 1], [SHAFT.u1, -1]]) add('the end of a slot in the ceiling', [u - to * 1.2, FLOORS.lower + 1.6, at((d[0] + d[1]) / 2)], [u, FLOORS.lower + CEILINGS.lower + 0.06, at((d[0] + d[1]) / 2)]);
  for (const u of [-13, -11, -9]) add('the joint over the doors, from the escalator', [u, stepsAt(ESCALATORS[0], u) + 1.6, ESCALATORS[0].v], [u + 1, FLOORS.lower + 4.1, at(HIGH.wall)]);
  add('between the last step and the floor of the hall', [-36.775, FLOORS.hall + 1.6, -9.2], [-36.9, FLOORS.hall, -8.4025]);
  // Here one saw the front of something far behind
  const { top: corner } = SIDE_STAIR.flights[0], beside = SIDE_STAIR.landings[0][3];
  add('the side of the stairs over the landing', [-8.9, FLOORS.middle + 2.3, -6.35], [half.foot - 0.5, FLOORS.middle + 0.012, half.v + half.wide / 2]);
  add('the edge of the door beside the lift', [-31.4, FLOORS.lower + 1.6, -10], [-35.354, FLOORS.lower + 0.45, -10.7055]);
  for (const [y, out] of [[0.36, 0], [0.1, 0.01]]) add('the wall where the stair to the gates comes out', [-39, FLOORS.upper + 1.6, -4.9], [corner + out, FLOORS.upper + y, beside + 0.01 + out]);
  for (const level of LEVELS) for (const to of [-1, 1]) add('the dark glass at the end of the platform', [to * 43.5, FLOORS[level] + 1.6, -3.3], [to * (PLATFORM.u1 - 0.03), FLOORS[level] + 0.11, -2.5]);
  for (const [u] of SIGNPOSTS) add('between a board and the glass it stands in', [u + 1, FLOORS.upper + 2.7, -3.3], [u, FLOORS.upper + OPEN.down + 0.005, at(OPEN.glass)]);
  const wrong = new Map(); // of each kind the first
  for (const [what, from, through] of looks) {
    const [a, b] = [from, through].map(([u, y, v]) => { const [x, z] = toWorld(st, u, v); return [x, base + y, z]; }), end = a.map((p, k) => p + (b[k] - p) * 6);
    around({ x: a[0], y: a[1], z: a[2] }, Math.hypot(...a.map((p, k) => end[k] - p)));
    const hit = seen(...a, ...end, true), behind = hit ? (hit.at * 6 - 1) * Math.hypot(...a.map((p, k) => b[k] - p)) : 0;
    if ((!hit || hit.back || behind > 0.3) && !wrong.has(what)) wrong.set(what, `${what}: ${!hit ? 'nothing' : hit.back ? 'the back of something' : `something ${behind.toFixed(1)} m behind`} from ${from.map((p) => p.toFixed(1)).join(', ')} through ${through.map((p) => p.toFixed(2)).join(', ')}`);
  }
  assert.deepEqual([...wrong.values()], []);
});

test('on the way up and down the openings to the hall have sides: one does not look between its floor and the ceiling below', () => {
  const wrong = new Map(), F = FLOORS.hall, low = FLOORS.upper + CEILINGS.upper;
  let sides = 0;
  for (const { foot, top, v, low: from, high: to, name } of ESCALATORS) for (let k = 0.05; k < 1; k += 0.1) {
    const [x, z] = toWorld(st, foot + (top - foot) * k, v), eye = [x, base + FLOORS[from] + (FLOORS[to] - FLOORS[from]) * k + 1.6, z];
    around({ x, y: eye[1], z }, 40);
    for (const way of ways) {
      const end = eye.map((p, i) => p + way[i] * 40), hit = seen(...eye, ...end, true), [u, y, w] = local(hit ? eye.map((p, i) => p + (end[i] - p) * hit.at) : end);
      if (hit && !hit.back && y > low && y < F) sides++;
      // Between that ceiling, where one sees some centimetres into the dark behind its slats, and the floor of the hall there is a wall all around.
      if ((hit && (!hit.back || hit.what === 'a sign')) || w > PLATFORM.doors - 0.02 || y < low + 0.05 || y > F + 0.02) continue;
      wrong.set(name, `${hit ? 'the back of a wall' : 'nothing'} at ${[u, y, w].map((p) => p.toFixed(1)).join(', ')} from the escalator "${name}"`);
    }
  }
  assert.ok(sides > 300, `${sides} looks at the sides`);
  assert.deepEqual([...wrong.values()], []);
});

test('the red wall is one closed wall: its plates leave only thin joints and do not lie on each other', () => {
  let plates = 0;
  const size = (ring) => Math.abs(ring.reduce((sum, [u, y], i) => { const [p, q] = ring[(i + 1) % ring.length]; return sum + u * q - p * y; }, 0)) / 2;
  for (const { ring } of panels(-17.3, 17.3, -13.28, 0.226)) plates += size(ring);
  const wall = 34.6 * 13.506;
  assert.ok(plates < wall && plates > wall * 0.955, `${plates.toFixed(1)} of ${wall.toFixed(1)} m2`);
});

test('the stairs of Pintu C go up through the plane of the red wall: it ends right below them, and the closer it is to them the darker it gets', () => {
  const F = base + FLOORS.hall, wrong = [];
  // How far before the plane of the wall one sees something there, from 0.9 m before it to 0.7 m behind it.
  const before = (u, y) => {
    const [x, z] = toWorld(st, u, RED + 0.9), [p, q] = toWorld(st, u, RED - 0.7);
    around({ x, y: F + y, z }, 40);
    const hit = seen(x, F + y, z, p, F + y, q, true);
    return hit ? 0.9 - 1.6 * hit.at : null;
  };
  for (let u = 17.7; u < 20.4; u += 0.15) {
    for (let y = 0.1; y < under(u) - 0.05; y += 0.15) { const d = before(u, y); if (d === null || d < -0.01 || d > 0.12) wrong.push(`no red wall at ${u.toFixed(2)}, ${y.toFixed(2)}: ${d?.toFixed(2)}`); }
    for (let y = under(u) + 0.05; y < CEILINGS.hall + 2; y += 0.15) { const d = before(u, y); if (d !== null && Math.abs(d) < 0.15) wrong.push(`something stands in the stairs at ${u.toFixed(2)}, ${y.toFixed(2)}`); }
  }
  assert.deepEqual(wrong, []);
  // The mean brightness of the red panels, by metres below the stairs
  const [{ geometry: { attributes: { position: at, aPaint: paint } }, position: o }] = s.inner.own, sums = [0, 0, 0].map(() => [0, 0]);
  for (let i = 0; i < at.count; i++) {
    const [u, y, v] = local([at.getX(i) + o.x, at.getY(i) + o.y, at.getZ(i) + o.z]), d = under(u) - y + FLOORS.hall;
    if (u < 17 || u > 20.3 || Math.abs(v - RED - 0.05) > 0.05 || y < FLOORS.hall || paint.getX(i) < 2 * paint.getY(i)) continue;
    const sum = sums[d < 0.5 ? 0 : d < 1.5 ? 1 : 2];
    sum[0] += paint.getX(i); sum[1]++;
  }
  const [near, half, far] = sums.map(([a, n]) => a / n);
  assert.ok(near < half * 0.8 && half < far * 0.8, `${[near, half, far].map((x) => x.toFixed(2)).join(', ')}`);
});

test('where stairs pass in front of the red wall it ends along their underside', () => {
  const size = (ring) => Math.abs(ring.reduce((sum, [u, y], i) => { const [p, q] = ring[(i + 1) % ring.length]; return sum + u * q - p * y; }, 0)) / 2;
  const under = ([u, y]) => 6 - 0.55 * u - y; // from 6 m at 0 down to 0.5 m at 10
  let plates = 0;
  for (const { ring } of panels(0, 10, 0, 6, [under])) { plates += size(ring); for (const p of ring) assert.ok(under(p) > -1e-9, `${p}`); }
  const wall = 10 * 3.25;
  assert.ok(plates < wall && plates > wall * 0.94, `${plates.toFixed(1)} of ${wall} m2`);
});

// What somebody reads on a board: all its words, one after the other.
function words(board) {
  const said = [], g = new Proxy({}, { get: (_, name) => (name === 'fillText' ? (text) => said.push(text) : name === 'measureText' ? () => ({ width: 10 }) : name === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  board.paint(g, board.w, board.h);
  return said.join(' ');
}

test('no board of the hall has the name of a board of the platforms: they lie in one picture', async () => {
  const { boards = {} } = await import('../src/stations/bukitbintang/concourse.js').catch(() => ({}));
  assert.deepEqual(Object.keys(boards).filter((name) => name in rooms), []);
});

test('the boards name the right platforms, stations and lines', () => {
  for (const [level, door, post] of [[0, 'door2', 'post2'], [1, 'door1', 'post1']]) {
    const stop = s.edges.find((e) => e.platform === level).stops.find((q) => q.line === LINE), end = LINE.ends[stop.d], number = level ? '1' : '2';
    assert.ok(words(rooms[door]).includes(end) && words(rooms[door]).endsWith(number), words(rooms[door]));
    assert.ok(words(rooms[post]).startsWith(`Platform ${number} ${end}`), words(rooms[post]));
    // The list on the post: every station that still comes.
    const names = LINE.stops[stop.d].slice(stop.i + 1).map((q) => q.station.name.replace('Taman Tun Dr Ismail', 'TTDI'));
    assert.deepEqual(level ? LISTS.south : LISTS.north, names);
  }
  // Coloured squares show where one changes to other lines.
  for (const [name, colors] of Object.entries(LISTS.change)) for (const color of colors) assert.ok(network.lines.some((l) => l.id !== 'KG' && l.color === color), `${name}: ${color}`);
  // An advert says how long the train takes.
  const from = LINE.stops[0].find((q) => q.station === st), to = LINE.stops[0].find((q) => q.station.name === 'Muzium Negara');
  assert.ok(words(rooms.evening).includes(`Muzium Negara: ${Math.round((to.arrive - from.arrive) / 60)} minutes`), words(rooms.evening));
});

test('an arrow on a board points to what it names', () => {
  for (const [level, { boards }] of PLACES.entries()) for (const [u, d, east, west] of boards) for (const [name, to] of [[east, -1], [west, 1]]) {
    if (!name) continue;
    const where = `${name} at ${u} on the ${LEVELS[level]} platform`, ahead = (x, far) => (x - u) * to > 0 && (x - u) * to < far;
    if (name === 'keluar') {
      const up = ESCALATORS.filter((e) => e.runs === 'up' && e.low === LEVELS[level]);
      assert.ok(up.some((e) => ahead(e.foot, 8) && Math.sign(e.top - e.foot) === to), `${where}: no escalator ahead goes up`);
    } else if (/^(left|right)/.test(name)) {
      // Who looks east has the doors to the left.
      assert.equal(name, `${to < 0 ? 'left' : 'right'}To${level ? 1 : 2}`, where);
    } else {
      const half = STAIRS.halves[level ? 1 : 0], step = level ? half.top : half.foot;
      assert.equal(name, level ? 'downTo2' : 'upTo1', where);
      assert.ok(ahead(step, 5) && Math.abs(at(d) - half.v) < 2, `${where}: the stairs are elsewhere`);
    }
  }
});

test('the boards in the glass over platform 1 point to the nearest way up and to the stairs down, for whoever comes out of a train', () => {
  const ups = ESCALATORS.filter((e) => e.runs === 'up' && e.low === 'upper'), down = STAIRS.halves[1].top;
  assert.equal(SIGNPOSTS.length, 4);
  for (const [u, out, other] of SIGNPOSTS) {
    // The reader looks at the red wall: + u is on the right.
    const to = (name) => (/left/i.test(name) ? 'left' : 'right'), side = (x) => (x < u ? 'left' : 'right');
    const next = ups.reduce((best, e) => (Math.abs(e.foot - u) < Math.abs(best.foot - u) ? e : best));
    assert.equal(to(out), side(next.foot), `${out} at ${u}: the escalator begins at ${next.foot}`);
    assert.equal(to(other), side(down), `${other} at ${u}: the stairs begin at ${down}`);
    assert.ok(HOLES.some(({ u0, u1 }) => u - 0.8 > u0 && u + 0.8 < u1), `the board at ${u} hangs in no glass`);
    for (const name of [out, other]) assert.ok(rooms[name], `no picture ${name}`);
  }
});

test('the coach for women stops at the four doors in the middle', () => {
  const doors = Array.from({ length: 16 }, (_, i) => (i - 7.5) * 5.65), mine = womenDoors(doors);
  assert.deepEqual(mine.map((m) => +m.toFixed(3)), [-8.475, -2.825, 2.825, 8.475]);
});

test('between two benches or posts there is room along the platform: each place lies in the shadow of one at most', () => {
  // The program of the floor in mirror.js only asks for the one that is nearest along the platform.
  for (const { benches, posts } of PLACES) {
    const all = [...benches.map(([u, , long]) => [u, Math.abs(long) / 2]), ...posts.map(([u]) => [u, 0.1])].sort((p, q) => p[0] - q[0]);
    for (const [i, [u, half]] of all.entries()) if (i) assert.ok(u - half - all[i - 1][0] - all[i - 1][1] > 0.8, `the things at ${all[i - 1][0]} and ${u}`);
  }
});

test('the display counts whole minutes and calls out a train that is there', () => {
  const [one, two] = display.says([[{ to: 'Kwasa Damansara', wait: 0 }, { to: 'Kwasa Damansara', wait: 95 }], [{ to: 'Kajang', wait: 25 }, { to: 'Kajang', wait: 610 }]], '8:05');
  assert.deepEqual(two, ['8:05', ['KWASA DAMANSARA', 'now'], ['KWASA DAMANSARA', '2 min.']], 'platform 2, the lower one');
  assert.deepEqual(one, ['8:05', ['KAJANG', '1 min.'], ['KAJANG', '10 min.']]);
});

test('no two faces of the platforms that look the same way lie in one plane: they would flicker', () => {
  for (const { inner } of [s, built('KG18A', () => {}, null, { plain: true })]) {
    const list = [], turned = ([x, y, z]) => [x * st.tx + z * st.tz, y, z * st.tx - x * st.tz];
    for (const { geometry: { attributes: { position: p, aPaint: paint, aInfo: info, aOpen }, index } } of inner.objects) {
      if (!paint || aOpen) continue; // boards, and the doors that move
      for (let i = 0; i < index.count; i += 3) {
        const ids = [0, 1, 2].map((k) => index.getX(i + k)), q = ids.map((n) => turned([p.getX(n), p.getY(n), p.getZ(n)]));
        if (Math.max(...q.map(([, y]) => y)) > FLOORS.hall - 0.5) continue;
        const [e, f] = [q[1], q[2]].map((c) => c.map((v, k) => v - q[0][k])), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n);
        if (l > 1e-7) list.push({ p: q, n: n.map((v) => v / l), what: `${[0, 1, 2].map((k) => paint.array[ids[0] * 4 + k].toString(16).padStart(2, '0')).join('')}, ${info.array[ids[0] * 4] % 128}` });
      }
    }
    assert.ok(list.length > (inner === s.inner ? 30000 : 10000), `${list.length} faces`);
    // The joints lie 1 mm and more before what they are drawn on: with the depth that the game uses that is enough.
    assert.deepEqual(flicker(list, { same: true }).filter((pair) => parseFloat(pair) < 0.0009).slice(0, 12), []);
  }
});

test('the openings in the floor of platform 1 have a railing wherever nobody steps on or off', () => {
  const y = st.ys[0] + FLOORS.upper + 0.9, open = [];
  for (const ring of OPENINGS.upper) ring.forEach(([u0, v0], i) => {
    const [u1, v1] = ring[(i + 1) % ring.length], long = Math.hypot(u1 - u0, v1 - v0), n = [(v0 - v1) / long, (u1 - u0) / long];
    if (Math.abs(v0 - RED) < 0.01 && Math.abs(v1 - RED) < 0.01) return; // the red wall
    for (let a = 0.5; a < long - 0.4; a += 0.5) {
      const u = u0 + ((u1 - u0) * a) / long, v = v0 + ((v1 - v0) * a) / long, p = toWorld(st, u - n[0] * 0.6, v - n[1] * 0.6), q = toWorld(st, u + n[0] * 0.6, v + n[1] * 0.6);
      if (world.solids.clear(p[0], y, p[1], q[0], y, q[1]) === 1) open.push([u, v]);
    }
  });
  // Escalators that pass, and the first step of the stairs.
  const passes = ([u, v]) => ESCALATORS.some((e) => Math.abs(v - e.v) < 1.1 && (u - e.foot) * (u - e.top) < 0) || (Math.abs(u - STAIRS.halves[1].top) < 0.3 && Math.abs(v - STAIRS.halves[1].v) < 1.2);
  assert.deepEqual(open.filter((p) => !passes(p)), []);
});

test('a post of a glass railing is one flat plate that stands square to it, on the side of the people, whichever way the railing goes', () => {
  for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.6, 0.8]]) for (const side of [1, -1]) for (const plain of [false, true]) {
    const b = new Build(), stops = [], long = 6, k = { b, g: new Build(), plain, lit: 0.7, wall: (...line) => stops.push(line) };
    railing(k, [2, -5], [2 + du * long, -5 + dv * long], 3, side);
    const points = Array.from({ length: b.pos.length / 3 }, (_, i) => [b.pos[i * 3] - 2, b.pos[i * 3 + 1] - 3, b.pos[i * 3 + 2] + 5]).map(([x, y, z]) => ({ y, along: x * du + z * dv, out: (z * du - x * dv) * side }));
    const feet = points.filter(({ y }) => Math.abs(y) < 1e-6).sort((p, q) => p.along - q.along), posts = [];
    for (const f of feet) if (posts.length && f.along - posts.at(-1)[0].along < 0.1) posts.at(-1).push(f); else posts.push([f]);
    assert.equal(posts.length, 5, `${posts.length} posts on 6 m`);
    for (const post of posts) {
      const wide = (key) => Math.max(...post.map((f) => f[key])) - Math.min(...post.map((f) => f[key]));
      assert.ok(wide('out') > wide('along') * 2.5, `a post is ${wide('along').toFixed(3)} m along the railing and ${wide('out').toFixed(3)} m across`);
      assert.ok(post.every(({ out }) => out > 0.02 && out < BARS[0][1]), 'it stands between the glass and the round rail');
    }
    // Who walks along it (0.32 m round) touches the rail with a hand, not with the body
    const [x0, z0, x1, z1] = stops.sort((p, q) => Math.hypot(q[2] - q[0], q[3] - q[1]) - Math.hypot(p[2] - p[0], p[3] - p[1]))[0], stop = ((z0 + z1) / 2 + 5) * du * side - ((x0 + x1) / 2 - 2) * dv * side, rail = BARS[0][1] + BARS[0][2];
    assert.ok(stop + 0.32 > rail + 0.1 && stop < rail, `one is stopped ${stop.toFixed(2)} m from the glass, the rail reaches to ${rail.toFixed(2)} m`);
  }
  // Between two escalators of the hall it is 8 cm long: nothing is drawn, but it still stops people
  const b = new Build(), g = new Build(), stops = [];
  railing({ b, g, lit: 0.7, wall: (...line) => stops.push(line) }, [9, -9.16], [9, -9.24], 21);
  assert.deepEqual([b.pos.length, g.pos.length, stops], [0, 0, [[9, -9.16, 9, -9.24, 20.8, 22.2]]]);
  // Round a corner nothing gets through, whether the railings know of each other or not
  const side = ([a, c], [d, e], [f, h]) => Math.sign((d - a) * (h - c) - (e - c) * (f - a)), crosses = (p, q, a, c) => side(p, q, a) * side(p, q, c) < 0 && side(a, c, p) * side(a, c, q) < 0;
  for (const [out, know] of [[1, true], [1, false], [-1, true], [-1, false]]) {
    const walls = [], k = { b: new Build(), g: new Build(), lit: 0.7, wall: (u0, v0, u1, v1) => walls.push([[u0, v0], [u1, v1]]) };
    railing(k, [0, 0], [4, 0], 0, out, { turn: know ? [0, 1] : [0, 0] });
    railing(k, [4, 0], [4, -4], 0, out, { turn: know ? [1, 0] : [0, 0] });
    for (let i = -20.5; i <= 20.5; i++) assert.ok(walls.some(([a, c]) => crosses([3 + i * 0.0101, -1 - i * 0.0101], [5 + i * 0.0101, 1 - i * 0.0101], a, c)), `a gap at the corner, side ${out}, ${know}, ${i}`);
  }
});

test('nobody walks into anything that is drawn, on the platforms and on the stairs and the landing between them', () => {
  // Step by step on a grid, up and down the steps as well, as far as the floor of the hall
  const STEP = 0.25, { solids } = world, near = look([st], { glass: true }), cells = new Map(), tried = new Set(), list = [[-20, -4, FLOORS.lower]], count = { lower: 0, middle: 0, upper: 0 }, wrong = [];
  while (list.length) {
    const [u, v, from] = list.pop(), key = (h) => `${u} ${v} ${h.toFixed(1)}`, [x, z] = toWorld(st, u, v);
    if (tried.has(key(from)) || v > PLATFORM.doors - 0.3) continue;
    const y = solids.floor(x, z, base + from + 0.35, 0), done = tried.has(key(y - base));
    tried.add(key(from)).add(key(y - base));
    if (done || Math.abs(y - base - from) > 0.35 || y > base + FLOORS.hall - 1 || solids.push(x, z, 0.32, y + 0.45, y + 1.75).hit) continue;
    for (const [name, h] of Object.entries(FLOORS)) if (name in count && Math.abs(y - base - h) < 0.01) count[name]++;
    const cell = [u, y - base, v].map(Math.floor).join(' ');
    if (!cells.has(cell)) cells.set(cell, []);
    cells.get(cell).push([x, y, z, u, v]);
    for (const [du, dv] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) list.push([u + du, v + dv, y - base]);
  }
  assert.ok(count.lower > 5000 && count.upper > 3000 && count.middle > 30, `places: ${JSON.stringify(count)}`);
  const fan = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4) * 0.1, Math.sin((i * Math.PI) / 4) * 0.1]);
  for (const places of cells.values()) {
    const [x, y, z] = places[0];
    near.around({ x, y: y + 1, z }, 2.2);
    for (const [px, py, pz, u, v] of places) if ([0.5, 0.95, 1.4].some((h) => fan.some(([dx, dz]) => near.seen(px, py + h, pz, px + dx, py + h, pz + dz, true)))) wrong.push(`${u}, ${v}, ${(py - base).toFixed(1)} up`);
  }
  assert.deepEqual(wrong, []);
});

test('nobody gets into the closed spaces under the low ends of the escalators and the stairs', () => {
  let looks = 0;
  for (const [low, u0, u1, v0, v1] of CLOSED()) {
    const y = st.ys[0] + FLOORS[low] + 1, m = (v0 + v1) / 2, turn = Math.sign(u1 - u0);
    // Its end wall, and its sides as far as one could stand under them
    const from = [[u1 + turn * 0.5, m, u1 - turn * 0.5, m]];
    for (let s = 0.4; s < 3.4; s += 0.5) for (const [a, c] of [[v0 - 0.4, v0 + 0.4], [v1 + 0.4, v1 - 0.4]]) from.push([u1 - turn * s, a, u1 - turn * s, c]);
    for (const [a, b, c, d] of from) {
      const p = toWorld(st, a, b), q = toWorld(st, c, d);
      looks++;
      assert.notEqual(world.solids.clear(p[0], y, p[1], q[0], y, q[1]), 1, `one can walk from ${[a, b].map((x) => x.toFixed(1))} to ${[c, d].map((x) => x.toFixed(1))} on the ${low} platform`);
    }
  }
  assert.ok(looks > 60, `${looks} looks`);
});

test('weak devices get a simpler version', () => {
  const count = (q) => q.inner.objects.reduce((sum, { geometry: { index, instanceCount: n } }) => sum + (index.count / 3) * (n < 1e6 ? n : 1), 0), strong = count(s), weak = count(built('KG18A', () => {}, null, { plain: true }));
  assert.ok(count({ inner: { objects: [s.inner.own[0]] } }) < 43000);
  assert.ok(weak < strong * 0.5, `${weak} triangles, and ${strong} on strong devices`);
});
