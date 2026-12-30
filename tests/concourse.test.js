// The ticket hall of the MRT station Bukit Bintang, with its escalators, stairs, gates and signs: src/stations/bukitbintang/concourse.js.
// Everything of the station is built, the platforms too. Whole ways through it are walked in bukitbintang-walk.test.js.
// Run: node --test tests/concourse.test.js

import './looks.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { toWorld } from '../shared/station.js';
import { DONUTS, ENDING, INSIDE, OUTSIDE, SCREENS, SIGNS, SLATS, STRIPS, TICKETS, TOILETS, boards, concourse, hall, wayOut } from '../src/stations/bukitbintang/concourse.js';
import { rooms } from '../src/stations/bukitbintang/signs.js';
import { CLIMBS, COLUMNS, ESCALATOR, ESCALATORS, FLOORS, GATES, HALL_WALL, OPENINGS, RED, SHOPS, SIDE_STAIR, STAIRS, stepsAt } from '../src/stations/bukitbintang/plan.js';
import { PITCH, lanesOf } from '../src/stations/hall/fittings.js';
import { open } from '../src/stations/hall/open.js';
import { SHOP_OPENING } from '../src/stations/hall/shops.js';
import { edges, within } from '../src/stations/hall/outline.js';
import { KIND } from '../src/world/build.js';
import { Passage } from '../src/transit/passage.js';
import { BUKIT_BINTANG } from '../src/transit/walks/bukitbintang.js';
import { built } from './built.js';
import { flicker } from './flicker.js';
import { spread } from './spread.js';
import { stage } from './stage.js';

const s = built('KG18A'), { st, solids } = s, HALL = FLOORS.hall;
s.world.underground = true;
const stand = (u, v, y, up = 0.3) => { const [x, z] = toWorld(st, u, v); return solids.floor(x, z, st.y + y + up, 0) - st.y; };

test('one stands on the escalators as high as the plan says, all the way', () => {
  for (const e of ESCALATORS) {
    const k = Math.sign(e.top - e.foot), bad = [];
    for (let u = e.foot - k * ESCALATOR.comb; (e.top + k * ESCALATOR.comb - u) * k > 0; u += k * 0.4) for (const q of [-0.4, 0, 0.4]) {
      const y = stepsAt(e, u), got = stand(u, e.v + q, y);
      if (Math.abs(got - y) > 0.3) bad.push(`${u.toFixed(1)}: ${got.toFixed(2)}, not ${y.toFixed(2)}`);
    }
    assert.deepEqual(bad, [], e.name);
  }
});

test('the stairs between the platforms begin and end on their floors, and turn round on the landing', () => {
  for (const { foot, top, v, low, high } of STAIRS.halves) for (const [u, away, level] of [[foot, -1, low], [top, 1, high]]) {
    const k = Math.sign(top - foot) * away;
    assert.ok(Math.abs(stand(u + k * 0.8, v, FLOORS[level]) - FLOORS[level]) < 0.02, `the floor at ${u}, ${v}`);
    assert.ok(Math.abs(stand(u - k * 0.3, v, FLOORS[level], 0.5) - FLOORS[level]) < 0.4, `the first step at ${u}, ${v}`);
  }
});

test('the plan knows the lanes between the ticket gates', () => {
  for (const { aisles, ...row } of GATES) {
    const lanes = lanesOf(row).lanes.map((l) => l.v);
    assert.equal(aisles?.length, lanes.length, row.name);
    aisles.forEach((v, i) => assert.ok(Math.abs(v - lanes[i]) < 0.02, `${row.name}: ${v} is not ${lanes[i].toFixed(2)}`));
  }
});

test('the stair behind the gates leads down to platform 1 over two landings, and nobody falls beside it', () => {
  const { flights, landings } = SIDE_STAIR, place = ({ along, at }, s, q = 0) => (along === 'u' ? [s, at + q] : [at + q, s]);
  for (const f of flights) for (let i = 0; i <= 20; i++) for (const q of [-0.3, 0, 0.3]) {
    const y = f.low + ((f.high - f.low) * i) / 20, got = stand(...place(f, f.foot + ((f.top - f.foot) * i) / 20, q), y);
    assert.ok(Math.abs(got - y) < 0.12, `${got.toFixed(2)}, not ${y.toFixed(2)}`);
  }
  for (const [i, [u0, u1, v0, v1]] of landings.entries()) assert.ok(Math.abs(stand((u0 + u1) / 2, (v0 + v1) / 2, flights[i].high) - flights[i].high) < 0.02, `landing ${i}`);
  // From its middle people bump into a wall or a railing to every side where it does not go on.
  for (const [[u, v], y, open] of [[[-40, -9.35], 15.4, [0, 180]], [[-44.15, -9.35], 17.2, [0, 270]], [[-44.15, -11.9], 17.2, [0, 90]], [[-40, -11.9], 18.5, [0, 180]], [[-36.8, -11.9], 19.85, [90, 180]]]) {
    const [x, z] = toWorld(st, u, v), eye = st.y + y + 0.45;
    for (let turn = 0; turn < 360; turn += 30) {
      if (open.some((o) => Math.abs(((turn - o + 540) % 360) - 180) < 45)) continue;
      const a = (turn * Math.PI) / 180, [p, q] = toWorld(st, u + Math.cos(a) * 3, v + Math.sin(a) * 3);
      assert.ok(solids.clear(x, eye, z, p, eye, q) < 1, `from ${u}, ${v} one leaves it at ${turn} degrees`);
    }
  }
});

// Where somebody gets to on the floor of the hall. shut: whether the lanes of the gates are closed.
const reached = (from, shut) => spread(s, from, st.y + HALL, (u, v) => shut && GATES.some((g) => Math.abs(u - g.u) < 0.3 && v > g.v0 && v < g.v1));
// Before each way up: at its stairs, or where it has none, before its escalators, which stand out into the hall.
const doorsteps = CLIMBS.map(({ name, foot, flights: [first, ...more], spot }) => { const steps = [first, ...more].find((f) => f.kind === 'stairs'); return [name, spot(steps ? -1.4 : foot - 4.3, (steps ?? first).q)]; });
// Everything that is drawn of it, with the ways up to the street.
function* whole(t) {
  yield* concourse({ ...t, rooms: t.signs });
  for (const way of CLIMBS) yield* wayOut(t, way);
}

test('through the gates one gets to every way up, and past them to none', () => {
  const open = reached([0, 0], false), shut = reached([0, 0], true);
  for (const [name, p] of doorsteps) {
    assert.ok(open(p), `the way to Pintu ${name}`);
    assert.ok(!shut(p), `past the gates to Pintu ${name}`);
  }
  // Also not from one side of the gates to the other through the gap at a wall or a column.
  for (const p of [[48, 0], [-50, 0]]) assert.deepEqual([open(p), shut(p)], [true, false], `${p}`);
});

test('nothing stops people in the hall that they do not see', async () => {
  const { by } = await import('./place.js'), { look } = await import('./drawn.js'); // only now, when the looks of the stations are known
  const kl = by('KG18A'), { around, seen } = look([kl], { glass: true }), F = kl.ys[0] + HALL, open = reached([0, 0], false), wrong = [];
  const fan = Array.from({ length: 60 }, (_, i) => [Math.cos((i * Math.PI) / 30), Math.sin((i * Math.PI) / 30)]), heights = [0.5, 0.95, 1.4, ...Array.from({ length: 56 }, (_, i) => 0.1 + i * 0.03)];
  assert.ok(open.places.length > 10000, `${open.places.length} places`);
  for (const [u, v] of open.places) for (const [a, c] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
    if (open([u + a, v + c])) continue;
    // Whoever stands there would touch something. It is drawn at most 20 cm behind the place where it stops them.
    const [x, z] = toWorld(kl, u + a, v + c);
    if (!solids.push(x, z, 0.32, F + 0.45, F + 1.75).hit) continue; // there a step begins
    around({ x, y: F + 0.9, z }, 1.2);
    const met = heights.some((h) => fan.some(([p, q]) => seen(x, F + h, z, x + p * 0.52, F + h, z + q * 0.52, true)));
    if (!met) wrong.push(`${(u + a).toFixed(2)}, ${(v + c).toFixed(2)}`);
  }
  assert.deepEqual(wrong, []);
});

test('between the two openings stands a white wall, as high as the hall, and the red one only behind the openings', () => {
  const to = (u) => { const [x, z] = toWorld(st, u, -7.6), [a, c] = toWorld(st, u, RED - 0.6), y = st.y + HALL + 1.2; return -7.6 + (RED - 0.6 + 7.6) * solids.clear(x, y, z, a, y, c); };
  for (const u of [TOILETS.u0 + 0.4, -3, 0, 4, TOILETS.u1 - 0.4]) assert.ok(Math.abs(to(u) - RED - 0.5) < 0.05, `at ${u} one gets to ${to(u).toFixed(2)}`);
  // Its boxes end at the openings, so that nothing hangs over them.
  for (const u of [TOILETS.u0 - 0.05, TOILETS.u1 + 0.05]) assert.ok(OPENINGS.hall.some((ring) => ring.some(([a]) => Math.abs(a - u) < 0.2) && !within([ring], u, RED + 0.2)), `an opening begins at ${u}`);
});

test('a railing parts the hall inside the gates from the way to the stairs of Pintu C, and one stands on the floor before it', () => {
  const [[, v0]] = GATES[1].fences[0];
  for (const u of [21, 23.5, 26, 30]) {
    const [x, z] = toWorld(st, u, -7.6), [a, c] = toWorld(st, u, -11.5), y = st.y + HALL + 0.6, v = -7.6 - 3.9 * solids.sweep(x, y, z, a, y, c, 0.32);
    assert.ok(Math.abs(v - v0 - 0.33) < 0.05, `at ${u} one gets to ${v.toFixed(2)}`);
    assert.ok(Math.abs(stand(u, v, HALL) - HALL) < 0.02, `and stands on the floor at ${u}`);
  }
});

test('at the gates towards Low Yat a column stands on either side of the lanes, and before each a blue screen looks at who comes through', () => {
  const { u, v0, v1 } = GATES[1], y = st.y + HALL + 1.2;
  for (const [a, b, turn] of SCREENS.slice(0, 2)) {
    const [x, z] = [-Math.cos(turn), -Math.sin(turn)], to = [u - a, (v0 + v1) / 2 - b], l = Math.hypot(...to); // turn: the way somebody walks who reads it
    assert.ok((x * to[0] + z * to[1]) / l > 0.8, `the one at ${a}, ${b} looks at the lanes`);
    assert.ok(b < v0 + 0.1 || b > v1 - 0.1, `the one at ${a}, ${b} hangs beside them`);
    const from = toWorld(st, a, b), back = toWorld(st, a - x, b - z);
    assert.ok(solids.clear(from[0], y, from[1], back[0], y, back[1]) < 0.75, `behind the one at ${a}, ${b} stands a column`);
  }
  assert.ok(reached([0, 0], false)([35.6, -9.2]), 'one still walks past it to Pintu C');
});

test('nowhere in the hall one looks in between a floor, a wall and a ceiling', async () => {
  const { by } = await import('./place.js'), { look } = await import('./drawn.js'); // only now, when the looks of the stations are known
  const kl = by('KG18A'), { around, seen } = look([kl]), base = kl.ys[0], F = base + HALL, R = F + hall.high, shape = [hall.outline, ...hall.blocks, ...hall.openings], first = 1 + hall.blocks.length;
  const walls = edges(shape), wrong = [];
  let rays = 0, seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [u, v] of [[-119, -3], [-128, -7], [-104, 3], [-76, 4], [-70, 0], [-38, 1], [-20, -3.6], [-3, 1], [12, -3.6], [24, -4], [44, -3], [69, 4]]) {
    assert.ok(within(shape, u, v));
    const [x, z] = toWorld(kl, u, v);
    around({ x, y: F, z }, 45);
    for (const { a, b, n, ring } of walls) {
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if ((u - a[0]) * n[0] + (v - a[1]) * n[1] < 0.2) continue; // one does not see this wall from there
      for (let k = 0; k < long; k++) {
        const s = random(), p = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s], far = Math.hypot(p[0] - u, p[1] - v), [px, pz] = toWorld(kl, ...p);
        if (far > 24) continue;
        // To the edge of the floor, over the dark foot of the wall and to the edge of the ceiling, and on behind them.
        for (const h of ring < first ? [F, F + 0.25, R] : [F]) {
          const eye = F + (rays++ % 2 ? 1.6 : 2.6), y = h + (random() - 0.5) * 0.02, l = 1 + 20 / far;
          if (!seen(x, eye, z, x + (px - x) * l, eye + (y - eye) * l, z + (pz - z) * l, true)) wrong.push([...p, y - base].map((q) => q.toFixed(2)).join(', '));
        }
      }
    }
  }
  assert.ok(rays > 3000, `${rays} looks`);
  assert.deepEqual(wrong, []);
});

test('no wall and no other thing hides a sign or a picture of the hall', async () => {
  const { by } = await import('./place.js'), { look } = await import('./drawn.js');
  const kl = by('KG18A'), { around, seen } = look([kl]), base = kl.ys[0], hidden = [];
  const put = stage((t) => concourse({ ...t, rooms: t.signs })).boards, world = ([u, y, v]) => { const [x, z] = toWorld(kl, u, v); return [x, base + y, z]; };
  assert.ok(put.length > 100, `${put.length} boards`);
  for (const { name, corners: [a, b, , d] } of put) {
    const e = b.map((q, i) => q - a[i]), f = d.map((q, i) => q - a[i]);
    if (Math.min(Math.hypot(...e), Math.hypot(...f)) < 0.1) continue; // a rod or a rim
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n);
    const at = (p, q, off) => world(a.map((c, i) => c + e[i] * p + f[i] * q + (n[i] / l) * off)), [x, y, z] = at(0.5, 0.5, 0);
    around({ x, y, z }, 3);
    for (const [p, q] of [[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]) {
      const first = seen(...at(p, q, 0.2), ...at(p, q, 0.004));
      if (first && first.what !== 'a sign') { hidden.push(`${name} at ${a[0].toFixed(1)}, ${a[2].toFixed(1)}: ${first.what} ${(20 - first.at * 19.6).toFixed(1)} cm before it`); break; }
    }
  }
  assert.deepEqual(hidden, []);
});

test('no two faces of the hall that look the same way lie in one plane: they would flicker', () => {
  for (const plain of [false, true]) {
    const { b, faces, boards: put } = stage(whole, { plain }), list = [];
    const add = (p, what, way) => {
      const [e, f] = [p[1], p[2]].map((c) => c.map((q, i) => q - p[0][i])), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n), to = way && way[0] * n[0] + way[1] * n[1] + way[2] * n[2] < 0 ? -l : l;
      if (l > 1e-7) list.push({ p, what, n: n.map((q) => q / to) });
    };
    faces.forEach(({ p, n }, i) => { const c = b.idx[i * 3]; add(p, `${[0, 1, 2].map((k) => b.paint[c * 4 + k].toString(16).padStart(2, '0')).join('')}, ${b.info[c * 4] % 128}`, n); });
    for (const { corners: [p, q, r, s] } of put) { add([p, q, r], 'picture'); add([p, r, s], 'picture'); }
    assert.ok(list.length > (plain ? 15000 : 40000), `${list.length} faces`);
    assert.deepEqual(flicker(list, { same: true }).slice(0, 12), [], plain ? 'on weak devices' : '');
  }
});

test('in the shop with the donuts one looks over the counter as far as its own back wall and what stands there', async () => {
  const { by } = await import('./place.js'), { look } = await import('./drawn.js');
  const kl = by('KG18A'), { around, seen } = look([kl]), y = kl.ys[0] + HALL, [, right] = SHOP_OPENING, { u, v, turn } = DONUTS;
  const at = (out, along) => toWorld(kl, u + out * Math.cos(turn) - along * Math.sin(turn), v + out * Math.sin(turn) + along * Math.cos(turn));
  for (const along of [right + 0.4, right + 0.6, right + 0.8]) {
    const [x, z] = at(4, along), [x1, z1] = at(-4, along);
    around({ x, y, z }, 9);
    const far = 8 * (seen(x, y + 1.6, z, x1, y + 1.2, z1)?.at ?? 0) - 4;
    assert.ok(far > 2.5 && far < 3.4, `${far.toFixed(2)} m behind the front, ${along.toFixed(2)} along it`);
  }
});

test('the hall is built in short steps, or the picture stands still on weak phones', () => {
  const steps = [];
  stage(function* (t) {
    let before = 0;
    for (const step of whole(t)) { const now = (t.b.idx.length + t.g.idx.length) / 3; steps.push(now - before); before = now; yield step; }
  });
  assert.ok(steps.length > 60 && Math.max(...steps) < 1300, `${Math.max(...steps)} triangles in one step, step ${steps.indexOf(Math.max(...steps))} of ${steps.length}`);
});

test('a small sign on the last column before the Low Yat gates tells who comes up from the trains that the lift to the street is straight on', () => {
  const put = stage((t) => concourse({ ...t, rooms: t.signs })).boards.filter(({ name }) => name === 'liftFlag');
  assert.equal(put.length, 1);
  const [{ corners }] = put, column = COLUMNS.hall.find((u) => u > 20 && u < 25), wall = COLUMNS.v - COLUMNS.wide / 2;
  for (const [u, y, v] of corners) {
    assert.ok(Math.abs(u - column) < COLUMNS.long / 2 && v < wall && v > wall - 0.6, `at ${u.toFixed(2)}, ${v.toFixed(2)}`);
    assert.ok(y > HALL + 2.4 && y < HALL + 2.95, `${(y - HALL).toFixed(2)} m over the floor`);
  }
  assert.ok(corners[0][2] < corners[1][2] - 0.3, 'one reads it walking to the gates, from left to right');
});

test('no board of the hall has the name of one on the platforms: they share a picture', () => {
  assert.deepEqual(Object.keys(boards).filter((name) => name in rooms), []);
});

test('the signs are as thin as in the films: three rows of 0.2 m on both sides, whatever is written on them, and only two at the narrow stair', () => {
  SIGNS.forEach(({ at, front, back, ahead, behind, w }, i) => {
    const a = boards[ahead], b = boards[behind], rows = Math.abs(at[0] + 37.8) < 1.5 ? 2 : 3;
    assert.deepEqual([a.w, a.h], [b.w, b.h], `sign ${i}`);
    assert.deepEqual([front.length, back.length], [rows, rows], `sign ${i}`);
    assert.ok(Math.abs(a.h / (a.w / w) / rows - 0.2) < 0.005, `sign ${i}: ${a.w} x ${a.h} dots for ${w} m`);
  });
});

test('one can read the signs: what they name is written in letters 0.09 m high, and the longest names of places in letters of 0.06 m', async () => {
  const { createCanvas } = await import('@napi-rs/canvas'), small = [];
  for (const { ahead, behind, w } of SIGNS) for (const name of [ahead, behind]) {
    const board = boards[name], g = createCanvas(board.w, board.h).getContext('2d'), own = g.fillText.bind(g);
    g.fillText = (text, x, y) => {
      const high = (Number(g.font.match(/([\d.]+)px/)[1]) * 0.7 * w) / board.w, main = /^(Pintu|Platform|Keluar)/.test(text); // a capital letter is 0.7 of the size of its font
      if (text !== 'KG' && high < (main ? 0.09 : 0.06)) small.push(`"${text}" ${high.toFixed(3)} m`);
      own(text, x, y);
    };
    board.paint(g, board.w, board.h);
  }
  assert.deepEqual([...new Set(small)], []);
});

test('the blue screens say which train leaves from which platform, and no times', async () => {
  const { createCanvas } = await import('@napi-rs/canvas'), { w, h, paint } = boards.screen, g = createCanvas(w, h).getContext('2d'), said = [];
  g.fillText = (text) => said.push(text);
  paint(g, w, h);
  assert.deepEqual(said.filter((text) => /^(Platform|KAJANG|KWASA)/.test(text)), ['Platform 1', 'KAJANG', 'Platform 2', 'KWASA DAMANSARA']);
  assert.ok(!said.some((text) => /min|\d[:.]\d/i.test(text)), said.join(', '));
});

test('beside the desk at the Lot 10 gates the wall is as in the film: a door and two dark windows, a banner and a list before them, and a blue screen', () => {
  const here = OUTSIDE.filter(([, u, v]) => u < -48.6 && u > -56.6 && v < -9).sort((a, b) => b[1] - a[1]), free = reached([0, 0], false);
  assert.deepEqual(here.map(([name]) => name), ['staff', 'window', 'window']);
  const [u, v, turn] = SCREENS[2];
  assert.ok(Math.abs(u - (here[1][1] + here[2][1]) / 2) < 0.6 && v > -9.1 && v < -7.8 && Math.abs(turn + Math.PI / 2) < 0.3, 'the screen hangs between the windows and looks into the hall');
  for (const p of [[-53.7, -9.1], [-54.9, -9.05]]) assert.ok(!free(p), `something stands at ${p}`);
  for (const p of [[-49.4, -8.9], [-57.6, -7.9], [-61, -8]]) assert.ok(free(p), `one gets to ${p}`);
});

test('the strips in the floor lead through the wide gates to the ways up, without a gap, and one lies across the way before Pintu A', () => {
  const free = reached([0, 0], false), near = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
  const off = (p, line) => Math.min(...line.slice(1).map((q, i) => { const o = line[i], l = near(o, q) ** 2, t = Math.max(0, Math.min(1, ((p[0] - o[0]) * (q[0] - o[0]) + (p[1] - o[1]) * (q[1] - o[1])) / l)); return near(p, [o[0] + (q[0] - o[0]) * t, o[1] + (q[1] - o[1]) * t]); }));
  const across = STRIPS.filter((line) => line.every(([u]) => u > 66)), [, a] = doorsteps.find(([name]) => name === 'A'); // in the films there is no other strip in the passage to it
  assert.equal(across.length, 1);
  assert.ok(off([a[0], a[1] - 2.5], across[0]) < 0.5 && Math.abs(across[0][0][1] - across[0][1][1]) < 0.01, 'some steps before its foot, from wall to wall');
  STRIPS.slice(1).forEach((line, i) => assert.ok(line === across[0] || STRIPS.slice(0, i + 1).some((other) => off(line[0], other) < 0.01), `strip ${i + 1} begins nowhere`));
  // Pintu C has two ways up: the strip leads to its stairs, before the escalators there is none.
  for (const [name] of doorsteps) if (name !== 'A') assert.ok(doorsteps.some(([other, p]) => other === name && STRIPS.some((line) => Math.min(near(line[0], p), near(line.at(-1), p)) < 1.6)), `none ends before Pintu ${name}`);
  assert.ok(STRIPS.some((line) => near(line.at(-1), [52.6, -13.75]) < 1.2), 'none ends before the lift to the street');
  for (const line of STRIPS) for (let i = 1; i < line.length; i++) for (let k = 0; k <= 40; k++) {
    const p = [0, 1].map((n) => line[i - 1][n] + ((line[i][n] - line[i - 1][n]) * k) / 40);
    if (COLUMNS.hall.map((q) => (Array.isArray(q) ? q : [q, COLUMNS.v])).some(([u, v]) => Math.abs(p[0] - u) < COLUMNS.long / 2 + 0.4 && Math.abs(p[1] - v) < 1)) continue; // along the columns it lies closer to them than people are wide
    assert.ok(line === across[0] || free(p), `something stands on the strip at ${p.map((n) => n.toFixed(1))}`);
  }
});

test('the strips run along the walls and straight across the hall: they only turn at right angles, but for the zigzag before the lift to the street', () => {
  const slanted = STRIPS.flatMap((line) => line.slice(1, -1).map((p, i) => { const [a, b] = [[line[i], p], [p, line[i + 2]]].map(([q, r]) => Math.atan2(r[1] - q[1], r[0] - q[0])); return [p, Math.abs(Math.cos(a - b))]; })).filter(([, c]) => c > 0.03);
  assert.equal(slanted.length, 3);
  for (const [[u, v]] of slanted) assert.ok(u > 47 && u < 52.6 && v < -11 && v > -14.5, `${u}, ${v}`);
});

// Where somebody under a sign goes on: the first point of the guide's way that is some metres off or up or down some steps, from there. Then all
// other points one can walk to from there, if the way over them takes hardly longer: whoever comes from there does not turn round.
const passage = new Passage(BUKIT_BINTANG, s.all.network.stations), HARDLY = 10;
function onwards([u, v], goal, level) {
  const [x, z] = toWorld(st, u, v), y = st.y + FLOORS[level], { next, seconds } = passage.to(goal), clear = (p) => solids.clear(x, y + 1, z, p.x, p.y + 1, p.z) === 1;
  const part = passage.part(x, y + 0.1, z), best = passage.first(part, goal, x, y, z, clear), time = (p) => passage.time({ x, y, z }, p) + seconds[p.i];
  let p = best;
  while (next[p.i] >= 0 && Math.hypot(p.x - x, p.z - z) < 4 && Math.abs(p.y - y) < 0.5) p = passage.points[next[p.i]];
  return [p, ...part.points.filter((q) => q !== best && clear(q) && time(q) < time(best) + HARDLY && Math.hypot(q.x - x, q.z - z) > 4)].map((q) => [(q.x - x) * st.tx + (q.z - z) * st.tz, (q.z - z) * st.tx - (q.x - x) * st.tz]);
}

// The exits that a row of a sign names: "Pintu A", or several, "Pintu D, E, F", also behind "Keluar".
const pintus = ({ text = '', at = '' }) => [text, at].flatMap((q) => (q.startsWith('Pintu ') ? q.slice(6).split(', ').map((letter) => `Pintu ${letter}`) : []));

test('who comes up an escalator reads at once which way each Pintu is', () => {
  const up = ESCALATORS.filter((e) => e.high === 'hall' && e.runs === 'up');
  assert.equal(up.length, 4);
  for (const { name, foot, top, v } of up) {
    const to = Math.sign(top - foot), ahead = SIGNS.filter(({ at }) => (at[0] - top) * to > 0 && (at[0] - top) * to < 8 && Math.abs(at[1] - v) < 2.5);
    const read = ahead.flatMap(({ walks, front, back }) => (Math.cos(walks) * to > 0.5 ? front : back)).flatMap(pintus).sort();
    assert.deepEqual(read, ['Pintu A', 'Pintu C', 'Pintu D', 'Pintu E', 'Pintu F'], name);
  }
});

test('every arrow on a sign points to where the way really goes', () => {
  const goals = { 'Platform 1': 'low1', 'Platform 2': 'low0', ...Object.fromEntries(st.exits.map(({ name }, i) => [`Pintu ${name}`, `o${i}`])) };
  const TURNS = { up: 0, down: 0, upright: 45, aheadright: 45, right: 90, upleft: -45, aheadleft: -45, left: -90, backleft: 180, backright: 180 }, wrong = [];
  let n = 0;
  for (const { at, on = 'hall', walks, front, back } of SIGNS) for (const [rows, turn] of [[front, walks], [back, walks + Math.PI]]) for (const row of rows) for (const text of goals[row.text] ? [row.text] : pintus(row)) {
    const { way } = row, lies = onwards(at, goals[text], on).map(([du, dv]) => (Math.atan2(dv * Math.cos(turn) - du * Math.sin(turn), du * Math.cos(turn) + dv * Math.sin(turn)) * 180) / Math.PI);
    if (!way) continue; // over the foot of the stair: one is there
    n++;
    if (lies.every((l) => Math.abs(((l - TURNS[way] + 540) % 360) - 180) > 50)) wrong.push(`${text} at ${at}: the arrow points ${way}, but the way goes ${Math.round(lies[0])} degrees to the right`);
  }
  assert.deepEqual(wrong, []);
  assert.ok(n > 30, `${n} rows`);
});

test('above their black gap the columns get darker towards the ceiling on the side of the slats, where only small lamps hang, and nowhere else', () => {
  for (const plain of [false, true]) {
    const { b } = stage((t) => concourse({ ...t, rooms: t.signs }), { plain }), at = (u, v, y) => {
      const list = []; // how bright the white of its long side is at this height
      for (let i = 0; i < b.pos.length / 3; i++) if (Math.abs(b.dir[i * 4 + 2]) > 100 && Math.abs(b.pos[i * 3] - u) < COLUMNS.long / 2 + 0.01 && Math.abs(b.pos[i * 3 + 2] - v) < 0.001 && Math.abs(b.pos[i * 3 + 1] - HALL - y) < 0.001 && b.paint[i * 4] > 60 && b.paint[i * 4 + 1] > 60) list.push(b.paint[i * 4]);
      assert.ok(list.length, `the column at ${u}, ${v}: nothing white ${y} m up`);
      return Math.max(...list) / 255;
    };
    for (const c of COLUMNS.hall) {
      const [u, v] = Array.isArray(c) ? c : [c, COLUMNS.v], slats = !Array.isArray(c) && u > -24 && u < 24;
      for (const k of [-1, 1]) {
        const top = at(u, v + (k * COLUMNS.wide) / 2, 3.5), low = at(u, v + (k * COLUMNS.wide) / 2, 2.4755), name = `the column at ${u}, ${v}, its side to the ${k < 0 ? 'south' : 'north'}${plain ? ', on weak devices' : ''}: ${low.toFixed(2)} below the gap, ${top.toFixed(2)} under the ceiling`;
        if (slats && k < 0) assert.ok(top < low * 0.6 && top > low * 0.3, name);
        else assert.ok(Math.abs(top - low) < 0.03, name);
      }
    }
  }
});

test('the slats end at the middle of a column, and the small lamps between them hang in step with the columns: six steps from one to the next', () => {
  const step = COLUMNS.every / 6, under = COLUMNS.hall.filter((u) => !Array.isArray(u) && u > SLATS.u0 && u < SLATS.u1), rows = new Map();
  assert.equal(under.length, 5);
  assert.ok(under.some((u) => Math.abs(SLATS.u1 - u) < COLUMNS.long / 4), `they end at ${SLATS.u1}`);
  for (const { at: [u, v] } of hall.ceiling.lamps) {
    assert.ok(Math.abs(u / step - Math.round(u / step)) < 1e-6 && u > SLATS.u0 + 0.2 && u < SLATS.u1 - 0.2 && v < SLATS.v1 - 0.2, `the lamp at ${u.toFixed(2)}, ${v}`);
    rows.set(v, [...(rows.get(v) ?? []), Math.round(u / step)].sort((a, b) => a - b));
  }
  const [first, ...rest] = [...rows].sort(([a], [b]) => b - a), middle = rest.slice(0, -1);
  // One hangs right before every column, and one at every step between them.
  assert.ok(Math.abs(first[0] - (COLUMNS.v - COLUMNS.wide / 2 - 0.65)) < 0.1, `the first row at ${first[0]}`);
  for (const u of under) assert.ok(first[1].includes(Math.round(u / step)), `the column at ${u}`);
  assert.equal(first[1].length, 25);
  // Black grilles lie beside the lamps of that row, at every second step.
  const grilles = hall.ceiling.beams.filter(([u0, u1, v0, v1]) => u1 - u0 < 0.3 && v1 - v0 < 1.5);
  assert.deepEqual(grilles.map(([u0, u1]) => Math.round((u0 + u1) / 2 / step)).sort((a, b) => a - b), Array.from({ length: 13 }, (_, i) => i * 2 - 12));
  for (const [u0, u1, v0, v1] of grilles) for (const { at: [u, v] } of hall.ceiling.lamps) assert.ok(u < u0 - 0.2 || u > u1 + 0.2 || v < v0 - 0.2 || v > v1 + 0.2, `a lamp at ${u.toFixed(2)}, ${v} in a grille`);
  // Further away only at every second step, and never beside one of the next row.
  assert.equal(middle.length, 3);
  for (const [i, [v, list]] of middle.entries()) assert.ok(list.every((k) => (((k + i) % 2) + 2) % 2 === 0) && list.length > 10, `the row at ${v}: ${list}`);
});

test('three lines of light hang between two columns, from the beam over them to the dark strip at the long wall', () => {
  const { lines, beams } = hall.ceiling, [main] = lines, every = COLUMNS.every / 3;
  for (const { u0, u1, every: step } of lines) {
    assert.ok(Math.abs(step - every) < 1e-9);
    assert.ok(Math.abs((u0 - main.u0) / every - Math.round((u0 - main.u0) / every)) < 1e-6 && Math.abs((u1 - u0) / every - Math.round((u1 - u0) / every)) < 1e-6, 'all lie in one raster: the floor mirrors them so');
  }
  const over = beams.find(([a, b, c, d]) => a < 0 && b > 0 && c < COLUMNS.v && d > COLUMNS.v), strip = beams.find(([a, b, c, d]) => a < 0 && b > 0 && Math.abs(d - HALL_WALL) < 0.01);
  assert.ok(Math.abs(main.v0 - over[3]) < 0.05 && main.v1 < strip[2] && strip[2] - main.v1 < 0.05, 'they reach from one to the other');
  assert.ok(strip[3] - strip[2] > 1.1 && strip[4] < 0.05, 'the strip is wide and flat');
});

test('towards Pavilion the walls are as empty as in the film: a pair of maps and a pair of doors behind the gates, no adverts', () => {
  const east = OUTSIDE.filter(([, u]) => u < GATES[0].u), on = (v0, v1, u0, u1) => east.filter(([, u, v]) => u > u0 && u < u1 && v > v0 && v < v1).map(([name]) => name);
  assert.deepEqual(on(3.7, 3.9, -67, GATES[0].u).sort(), ['doors', 'maps'], 'the long wall');
  assert.deepEqual(on(-5, -3.5, -90, -69), [], 'the wall opposite the way to Pintu F');
  for (const [name] of east) assert.ok(!['evening', 'batik', 'food', 'gate', 'silent', 'rain'].includes(name), `${name} is an advert`);
  assert.ok(east.some(([name]) => name === 'doors'));
});

test('behind the Low Yat gates hangs on every wall what hangs there in the film, from left to right, and no adverts', () => {
  const west = OUTSIDE.filter(([, u]) => u > GATES[1].u), on = (v0, v1, u0, u1) => west.filter(([, u, v]) => u > u0 && u < u1 && v > v0 && v < v1), names = (list, way) => list.sort((a, b) => (a[1] - b[1]) * way).map(([name]) => name);
  assert.deepEqual(names(on(3.7, 3.9, 33, 65), -1), ['plain', 'rules', 'nearA', 'maps'], 'the long wall; beyond the lockers it is empty');
  assert.deepEqual(names(on(-18.5, -18.3, 36, 53), 1), ['maps', 'note', 'hose', 'plain'], 'the wall on the way to Pintu C');
  assert.deepEqual(names(on(-1.5, -1.3, 54, 65.9), 1), ['escape', 'call', 'reader', 'cream', 'reader'], 'the wall on the way to Pintu A');
  assert.deepEqual(names(west.filter(([, u, v]) => u > 65.95 && v > -1.4 && v < 3.7), 1), ['reader', 'twin', 'creams', 'button', 'hoses', 'sheets'], 'the slanted wall behind it');
  for (const [name] of west) assert.ok(!['evening', 'batik', 'food', 'gate', 'silent', 'rain', 'fireBox', 'exitList'].includes(name), `${name} is not in the film`);
});

test('the ticket machines stand where they stand in the film: in a white block that ends in the corner at the shop, and in the wall behind the Low Yat gates', () => {
  const [lot10, lowYat] = TICKETS, half = ({ kinds }) => (kinds.length * PITCH) / 2;
  assert.deepEqual(lot10.kinds, ['ticket', 'ticket', 'ticket', 'ticket', 'ticket', 'slim']);
  assert.deepEqual(lowYat.kinds, ['slim', 'panel', 'ticket', 'ticket', 'ticket']);
  assert.ok(Math.abs(lot10.v + half(lot10) + lot10.left + 4) < 0.02, 'its left end is the side with the fares');
  const end = lot10.v - half(lot10) - lot10.right, corner = hall.outline.find(([u]) => u === -65.7);
  assert.ok(Math.abs(lot10.u - corner[0]) < 0.02 && end <= corner[1] && end > corner[1] - 0.1, 'its right end is the corner at the shop');
  for (const v of [lot10.v + half(lot10), lot10.v, end + 0.2]) assert.ok(!within([hall.outline], lot10.u - lot10.deep, v) || v > -4.6, 'its back lies behind the wall of the hall');
  const wall = edges([hall.outline]).find(({ a, b }) => Math.min(a[1], b[1]) < -11 && Math.max(a[1], b[1]) > -4 && a[0] > 51 && b[0] < 51.4), off = [wall.a, wall.b].map(([u, v]) => Math.hypot(u - lowYat.u, v - lowYat.v) - half(lowYat));
  assert.ok(!lowYat.deep && off.every((d) => Math.abs(d - 0.78) < 0.05), `beside them ${off.map((d) => d.toFixed(2))} m of white wall`);
});

test('people stand a step before the middle of each ticket machine to buy, and all of these places are outside the gates', () => {
  const fronts = TICKETS.flatMap((row) => row.kinds.flatMap((kind, i) => {
    const along = (row.kinds.length / 2 - i - 0.5) * PITCH, c = Math.cos(row.turn), s = Math.sin(row.turn);
    return kind === 'ticket' ? [[row.u + c - along * s, row.v + s + along * c]] : [];
  }));
  assert.equal(SHOPS.length, 8);
  assert.equal(fronts.length, 8);
  for (const [u, v] of fronts) assert.ok(SHOPS.some(([p, q]) => Math.hypot(p - u, q - v) < 0.1), `nobody stands at ${u.toFixed(2)}, ${v.toFixed(2)}`);
  for (const [u, v] of SHOPS) assert.ok(u < GATES[0].u || u > GATES[1].u, `${u}, ${v} is inside the gates`);
});

test('at the far end the hall stops where one sees it stop: behind the shutter beside Pintu E and behind the lift there is no hall', () => {
  const here = (u, v) => within([hall.outline], u, v), E = CLIMBS.find((w) => w.name === 'E');
  for (const [u, v] of [[-123, 2], [-126, -2], [-133, -2], [-137, -13], [-142, -8]]) assert.ok(!here(u, v), `${u}, ${v}`);
  for (const [u, v] of [[-119, 2], [-119, 5.5], [-122, -5], [-134, -4], [-134, -14], [-137, -8]]) assert.ok(here(u, v), `${u}, ${v}`);
  // In the film the wall with the lift stands 13 to 15 m behind the one beside the stairs, and both look straight at who comes.
  const walls = edges([hall.outline]).filter(({ a, b, n }) => n[0] > 0.999 && a[0] < -118 && Math.abs(b[1] - a[1]) > 1), us = [...new Set(walls.map(({ a }) => a[0]))].sort((p, q) => q - p);
  assert.ok(Math.abs(us[0] - E.at[0]) < 0.01, 'the wall goes on where the mouth of the stairs is');
  assert.ok(us[0] - us[1] > 13 && us[0] - us[1] < 15.6, `${(us[0] - us[1]).toFixed(1)} m`);
});

test('beside the stairs of Pintu E and on the wall behind them everything has its place: nothing hangs over a corner or over its neighbour', () => {
  const walls = edges([hall.outline]);
  for (const u of new Set(ENDING.map((e) => e.u))) {
    const list = ENDING.filter((e) => e.u === u).map(({ name, v, w }) => [name, v - w / 2, v + w / 2]).sort((a, b) => a[1] - b[1]), here = walls.filter(({ a, b, n }) => n[0] > 0.999 && Math.abs(a[0] - u) < 0.01 && Math.abs(b[0] - u) < 0.01);
    assert.ok(list.length >= 2 && here.length, `${u}`);
    list.forEach(([name, a, b], i) => {
      if (i) assert.ok(a > list[i - 1][2] - 1e-9, `${name} stands over ${list[i - 1][0]}`);
      if (name !== 'tea') assert.ok(here.some((w) => Math.min(w.a[1], w.b[1]) < a + 1e-6 && Math.max(w.a[1], w.b[1]) > b - 1e-6), `${name} reaches over the end of its wall`);
    });
  }
  const E = CLIMBS.find((w) => w.name === 'E'), first = Math.max(...ENDING.filter((e) => e.u === E.at[0]).map((e) => e.v + e.w / 2));
  assert.ok(first < E.at[1] - E.half - 0.1, 'beside the mouth of the stairs is some white wall');
});

test('before Pintu E hangs on the long wall what hangs there in the film, from left to right, and nothing on the box of Pintu D', () => {
  const list = OUTSIDE.filter(([, u, v]) => u < -100 && v > 5).sort((a, b) => b[1] - a[1]);
  assert.deepEqual(list.map(([name]) => name), ['maps', 'sheets', 'nearE', 'hose', 'note']);
  assert.ok(boards.nearD && boards.nearE && !('listD' in boards));
  for (const [name, u, v] of OUTSIDE) assert.ok(!(u < -110.5 && u > -124 && v < -8 && v > -10.5), `${name} hangs on the box of Pintu D`);
});

test('before the gates lies grey stone, every tile a little different; between them the floor is calm', () => {
  const [, ...before] = hall.floor.parts;
  assert.equal(before.length, 2);
  for (const part of before) assert.equal(part.kind, KIND.tile);
  assert.equal(hall.floor.kind, KIND.panel);
});

test('inside the gates the long wall is as empty as in the film, and what hangs there hangs beside each other', () => {
  const own = INSIDE.map(([name, u, w]) => [name, u - w / 2, u + w / 2]).sort((a, b) => a[1] - b[1]);
  for (let i = 1; i < own.length; i++) assert.ok(own[i][1] > own[i - 1][2] - 1e-9, `${own[i][0]} hangs over ${own[i - 1][0]}`);
  // Nothing but the board with the map between the doors at the toilets and those before the gates, and nothing between the machines and the doors at the first column.
  for (const [from, to, most] of [[-21.4, -2.4, 1], [8.95, 23, 0]]) assert.ok(own.filter(([, a, b]) => a < to && b > from).length <= most, `from ${from} to ${to}`);
  const [, a, b] = own.find(([name]) => name === 'robot'), [, c, d] = own.find(([name]) => name === 'machines');
  assert.ok(b <= c && c - b < 0.3 && d < 9, 'the robot stands beside the machines');
  assert.ok(a > own.find(([name]) => name === 'areaMap')[2]);
});

test('the long walls are smooth, all others have joints', async () => {
  const kinds = new Set(), long = new Set(), { b } = stage((t) => open(t, hall)), smooth = (us, vs) => hall.wall.smooth.some(([u0, u1, v0, v1]) => us.every((u) => u > u0 - 0.02 && u < u1 + 0.02) && vs.every((v) => v > v0 && v < v1));
  assert.ok(smooth([-60, 50], [HALL_WALL]) && smooth([-88, -70], [-4]), 'the one along the hall, and the one opposite Pintu F');
  for (let i = 0; i < b.idx.length; i += 3) {
    const c = [0, 1, 2].map((k) => b.idx[i + k]), y = c.map((n) => b.pos[n * 3 + 1]), v = c.map((n) => b.pos[n * 3 + 2]), u = c.map((n) => b.pos[n * 3]);
    if (Math.max(...y) - Math.min(...y) < 2 || b.paint[c[0] * 4] < 250) continue; // only the high white pieces
    (smooth(u, v) ? long : kinds).add(b.info[c[0] * 4] % 128);
  }
  assert.deepEqual([...long], [KIND.paint]);
  assert.deepEqual([...kinds], [KIND.panel]);
});
