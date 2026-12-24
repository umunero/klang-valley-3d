// The blue signs on the way between two stations: somebody who follows nothing else has to find the right train.
// Run: node --test tests/signs.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { toWorld } from '../shared/station.js';
import { AG, KJ, boards, line, passage, sight, stations, world } from './jamek.js';

const EYE = 1.6, { solids } = world;
const DIRECTION = { '1,0': 'E', '-1,0': 'W', '0,1': 'S', '0,-1': 'N' };
const name = (s) => `${s.part} ${s.u.toFixed(1)}, ${s.v.toFixed(1)} ${DIRECTION[s.face.map((n) => n + 0)]}`;
const place = (s) => toWorld(passage.stations[s.f], s.u, s.v);
const middle = (s) => (s.low + s.top) / 2;
// The way people walk who read a sign, in the world
const ahead = ({ f, face: [a, b] }) => { const st = passage.stations[f]; return [st.tx * a - st.tz * b, st.tz * a + st.tx * b]; };
// Degrees to the right between two ways in the world
const between = ([ax, az], [bx, bz]) => (Math.atan2(ax * bz - az * bx, ax * bx + az * bz) * 180) / Math.PI;
const free = (a, b, up = EYE) => solids.clear(a.x, a.y + up, a.z, b.x, b.y + up, b.z) === 1;

test('a board that hangs can be read from both sides', () => {
  const blank = passage.signs.filter((s) => {
    const [x, z] = place(s), [dx, dz] = ahead(s), y = middle(s);
    if (passage.signs.some((o) => o.f === s.f && Math.hypot(o.u - s.u, o.v - s.v) < 0.01 && o.face.every((n, i) => n === -s.face[i]))) return false;
    if (s.flat && s.low > s.floor + 2.55 && passage.plan.doors.some(([side, u0, u1]) => s.f === 1 && s.u > u0 && s.u < u1 && s.v * side > 7.5)) return false; // above a door
    return solids.clear(x, y, z, x + dx * 0.5, y, z + dz * 0.5) === 1; // no wall behind it
  });
  assert.deepEqual(blank.map(name), []);
});

// Where the way to a goal leads from a sign: the turn, in degrees to the right of those who read it, and the rise.
function onward(s, goal, metres) {
  const [x, z] = place(s), start = s.from ? passage.at.get(s.from) : { x, y: s.floor, z }, part = passage.parts.find((p) => p.id === s.part), { next } = passage.to(goal);
  let { x: px, y: py, z: pz } = start, left = metres, p = passage.first(part, goal, px, py, pz, (q) => free({ x: px, y: py, z: pz }, q, 1));
  while (left > 0 && p) {
    const d = Math.hypot(p.x - px, p.z - pz), k = Math.min(1, left / (d || 1));
    [px, py, pz] = [px + (p.x - px) * k, py + (p.y - py) * k, pz + (p.z - pz) * k];
    left -= d;
    p = passage.points[next[p.i]];
  }
  return { turn: between(ahead(s), [px - start.x, pz - start.z]), rise: py - s.floor };
}

test('every arrow shows where the way goes on', () => {
  const wrong = [], side = (turn) => (turn > 0 ? 'right' : 'left');
  for (const s of passage.signs) {
    for (const { goal, arrow, train } of s.rows) {
      if (train) continue; // see below
      const right = new Set(), ways = [3, 6, 10].map((metres) => onward(s, goal, metres));
      ways.forEach(({ turn, rise }, i) => {
        const t = Math.abs(turn), slope = Math.abs(rise) > 0.8;
        if (t > 37 && t < 143) right.add(side(turn));
        if (i === 2) return; // so far only for the next turn
        if (t < 53) right.add(slope ? (rise > 0 ? 'up' : 'down') : 'ahead');
        if (t > 127) right.add('back');
      });
      // Of two ways that both lead ahead the outer one may show its side.
      const { turn } = ways[1];
      for (const o of s.rows) if (o.goal !== goal && o.arrow === 'ahead' && Math.abs(turn) > 18 && (turn - onward(s, o.goal, 6).turn) * Math.sign(turn) > 18) right.add(side(turn));
      if (!right.has(arrow)) wrong.push(`${name(s)}: ${goal} ${arrow}, not ${[...right].join(' or ')} (${ways.map((w) => w.turn.toFixed(0)).join(', ')})`);
    }
  }
  assert.deepEqual(wrong, []);
});

// Can somebody read a sign from there, who walks that way?
function reads(s, at, way) {
  const [x, z] = place(s), [fx, fz] = ahead(s), dx = x - at.x, dz = z - at.z, d = Math.hypot(dx, dz), y = middle(s);
  if (d < 1.5 || d > 22 || Math.abs(y - at.y - EYE) > 1 + d * 0.7) return false;
  if ((dx * way[0] + dz * way[1]) / d < 0.64 || (dx * fx + dz * fz) / d < 0.64) return false;
  return sight(at.x, at.y + EYE, at.z, x - fx * 0.12, y, z - fz * 0.12);
}

// Each way with a change: from where to where, and what the signs call it.
const WAYS = [
  ...['w0', 'e0'].flatMap((from) => [[from, 'ampang', ['both', 'ampang']], [from, 'sentul', ['both', 'sentul']]]),
  ...['aw', 'ae', 'bw', 'be', 'am', 'bm'].map((from) => [from, 'kelana', ['kelana']]),
  ...['k0', 'k1', 'k2', 'k3', 'p-42 -3', 'p-42 3', 'p42 -3', 'p42 3'].map((from) => [from, 'both', ['both']]),
];

test('every corner is announced by a sign before it', () => {
  const missing = [];
  for (const [from, goal, names] of WAYS) {
    const chain = passage.chain(from, goal), legs = chain.slice(1).map((p, i) => ({ a: chain[i], b: p, way: [p.x - chain[i].x, p.z - chain[i].z], long: Math.hypot(p.x - chain[i].x, p.z - chain[i].z) })).filter((g) => g.long > 0.3);
    for (const g of legs) g.way = g.way.map((n) => n / g.long);
    // Corners soon after each other are one turn.
    for (let i = 1; i < legs.length; ) {
      let turn = between(legs[i - 1].way, legs[i].way), last = i;
      const first = i;
      while (last + 1 < legs.length && legs[last].long < 6 && Math.abs(turn) > 20) turn += between(legs[last].way, legs[++last].way);
      i = last + 1;
      if (Math.abs(turn) < 55) continue;
      const side = turn > 0 ? 'right' : 'left', good = Math.abs(turn) > 135 ? [side, 'back'] : [side], corner = legs[first].a;
      const signs = passage.signs.filter((s) => {
        const { x, z } = s.from ? passage.at.get(s.from) : { x: place(s)[0], z: place(s)[1] };
        return s.rows.some((r) => names.includes(r.goal) && good.includes(r.arrow)) && legs.slice(first - 1, last + 1).some((g) => Math.hypot(g.a.x - x, g.a.z - z) < 9 && Math.abs(g.a.y - s.floor) < 3);
      });
      // Read for a metre and a half at least, in the last 20 m before it
      let best = 0;
      for (const s of signs) {
        let n = 0, left = 20;
        for (let k = first - 1; k >= 0 && left > 0; left -= legs[k--].long) {
          const { a, b, way, long } = legs[k];
          for (let d = 0; d < Math.min(long, left); d += 0.5) if (reads(s, { x: b.x - way[0] * d, y: b.y + ((a.y - b.y) * d) / long, z: b.z - way[1] * d }, way)) n++;
        }
        best = Math.max(best, n);
      }
      if (best < 3) missing.push(`${from} to ${goal}: ${good.join(' or ')} at ${corner.id}, ${turn.toFixed(0)} degrees`);
    }
  }
  assert.deepEqual(missing, []);
});

// Does a line hit a board? The corners go round: bottom left, bottom right, top right, top left.
function hits(a, b, [p, q, , r]) {
  const sub = (m, n) => m.map((v, i) => v - n[i]), dot = (m, n) => m[0] * n[0] + m[1] * n[1] + m[2] * n[2], cross = (m, n) => [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]];
  const u = sub(q, p), v = sub(r, p), n = cross(u, v), way = sub(b, a), over = dot(n, way);
  if (Math.abs(over) < 1e-9) return false;
  const t = dot(n, sub(p, a)) / over;
  if (t < 0.02 || t > 0.98) return false;
  const at = sub(a.map((w, i) => w + way[i] * t), p), k = dot(at, u) / dot(u, u), l = dot(at, v) / dot(v, v);
  return k > 0 && k < 1 && l > 0 && l < 1;
}
// The four corners of a sign, and what else hangs there: not itself and not its other side.
const corners = (s, inset = 0) => { const [x, z] = place(s), [dx, dz] = ahead(s), w = s.wide / 2 - inset; return [[-w, s.low + inset], [w, s.low + inset], [w, s.top - inset], [-w, s.top - inset]].map(([k, y]) => [x - dz * k, y, z + dx * k]); };
const others = (s) => { const [x, z] = place(s); return boards.filter((b) => Math.hypot((b[0][0] + b[1][0]) / 2 - x, (b[0][2] + b[1][2]) / 2 - z) > 0.15 || b[2][1] < s.low - 0.01 || b[0][1] > s.top + 0.01); };

test('no sign sticks in a ceiling, hangs in the way or cuts through another board', () => {
  const bad = [];
  for (const s of passage.signs) {
    const part = passage.parts.find((p) => p.id === s.part), [x, z] = place(s), [dx, dz] = ahead(s);
    if (s.top > s.floor + part.high - 0.05) bad.push(`${name(s)} is in the ceiling`);
    if (s.low < s.floor + 2.1) bad.push(`${name(s)} is only ${(s.low - s.floor).toFixed(2)} m above the floor`);
    for (const b of others(s)) {
      const local = b.map(([px, py, pz]) => [(px - x) * dx + (pz - z) * dz, (pz - z) * dx - (px - x) * dz, py]), lo = [0, 1, 2].map((i) => Math.min(...local.map((c) => c[i]))), hi = [0, 1, 2].map((i) => Math.max(...local.map((c) => c[i])));
      if (lo[0] < 0.1 && hi[0] > -0.1 && lo[1] < s.wide / 2 + 0.04 && hi[1] > -s.wide / 2 - 0.04 && lo[2] < s.top + 0.04 && hi[2] > s.low - 0.04) bad.push(`${name(s)} cuts through a board at ${lo.map((n) => n.toFixed(1))} to ${hi.map((n) => n.toFixed(1))}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('nothing hangs in front of a sign', () => {
  const hidden = [];
  for (const s of passage.signs) {
    const [x, z] = place(s), [dx, dz] = ahead(s), points = [...corners(s, 0.12), [x, middle(s), z]].map(([a, y, b]) => [a - dx * 0.07, y, b - dz * 0.07]);
    for (const far of [3.5, 6]) {
      const eye = [x - dx * far, s.floor + EYE, z - dz * far];
      if (!sight(...eye, x - dx * 0.12, middle(s), z - dz * 0.12)) continue; // nobody stands there
      const n = points.filter((p) => others(s).some((b) => hits(eye, p, b))).length;
      if (n) hidden.push(`${name(s)}: ${n} of 5 points from ${far} m`);
    }
  }
  assert.deepEqual(hidden, []);
});

test('who comes to a platform reads on which side the trains leave', () => {
  const track = (st, i, d) => { const e = stations.list[st.id].edges.find((q) => q.platform === i && q.stops.some((o) => o.d === d)); return { u: 0, v: e.side < 0 ? e.p.a(0) : e.p.b(0) }; };
  assert.equal(line('KJ').ends[0], 'Gombak');
  const COMING = [
    ...[['w1', 'w0'], ['e1', 'e0']].map(([a, b]) => [a, b, KJ, [['gombak', track(KJ, 0, 0)], ['putra', track(KJ, 0, 1)]]]),
    ...[['nw', 'aw'], ['ne', 'ae']].map(([a, b]) => [a, b, AG, [['ampang', track(AG, 0, 0)]]]),
    ...[['sw1', 'bw'], ['se1', 'be']].map(([a, b]) => [a, b, AG, [['sentul', track(AG, 1, 1)]]]),
  ];
  const missing = [];
  for (const [from, to, st, trains] of COMING) {
    const a = passage.at.get(from), b = passage.at.get(to), long = Math.hypot(b.x - a.x, b.z - a.z), way = [(b.x - a.x) / long, (b.z - a.z) / long];
    for (const [goal, { u, v }] of trains) {
      const [tx, tz] = toWorld(st, u, v), [mx, mz] = toWorld(st, u, 0), dx = b.x - st.x, dz = b.z - st.z, here = -dx * st.tz + dz * st.tx, side = Math.sign(v - here);
      const want = between(way, [st.tx * 0 - st.tz * side, st.tz * 0 + st.tx * side]) > 0 ? 'right' : 'left';
      assert.ok(Math.hypot(tx - mx, tz - mz) > 1);
      const good = passage.signs.some((s) => s.rows.some((r) => r.goal === goal && r.arrow === want) && Math.abs(s.floor - b.y) < 0.5
        && [0.3, 0.45, 0.6, 0.75].filter((k) => reads(s, { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }, way)).length > 1);
      if (!good) missing.push(`from ${from} to ${to}: ${goal} ${want}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('a sign for a train points to its track', () => {
  const wrong = [], TRAINS = { gombak: [KJ, 'KJ', 0], putra: [KJ, 'KJ', 1], ampang: [AG, 'AG', 0], sentul: [AG, 'AG', 1] };
  for (const s of passage.signs) {
    for (const { goal, arrow, train } of s.rows) {
      if (!train) continue;
      const [st, id, d] = TRAINS[goal], e = stations.list[st.id].edges.find((q) => q.stops.some((o) => o.line.id === id && o.d === d)), v = e.side < 0 ? e.p.a(s.u) : e.p.b(s.u);
      assert.equal(passage.stations[s.f], st);
      const want = (v - s.v) * s.face[0] > 0 ? 'right' : 'left';
      if (arrow !== want || Math.abs(v - s.v) < 1) wrong.push(`${name(s)}: ${goal} ${arrow}`);
    }
  }
  assert.deepEqual(wrong, []);
  // The numbers and names on them are those of the platforms and exits.
  const { boards: text, numbers } = passage.plan;
  assert.deepEqual([text.gombak, text.putra, text.ampang, text.sentul].map((b) => b.title), [...numbers[0], ...numbers[1]].map((n) => `Platform ${n}`));
  assert.deepEqual(AG.exits.map((e) => e.name), [text.x0.exit, text.x1.exit]);
});
