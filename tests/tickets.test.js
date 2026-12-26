// The ticket machines in the halls above the ground: they stand before the gates, as in reality, and the arrow of the guide leads there
// first. Run: node --test tests/tickets.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, GATES, STAIR, toWorld } from '../shared/station.js';
import { Follow } from '../src/life/player.js';
import { Planner } from '../src/transit/planner.js';
import { gatesOf, ticketsOf } from '../src/transit/turns.js';
import { built, painted, terrain } from './built.js';
import example from './line.js';
import { led, legsOf, play } from './walker.js';

const BLUE = 0x28508c; // the usual machines
const FIRST = GATES - 0.75, LAST = GATES + 0.75; // from the door to where the gates begin and end
const BUY = /^Buy a (token|ticket) at the machine, or have your card ready$/;

// A place in the hall as somebody in a door sees it: [metres along the wall, metres into the hall].
function from({ at }, [u, v]) {
  const [o, p, q] = [at(0, 0), at(1, 0), at(0, 1)], [x, y] = [u - o[0], v - o[1]];
  return [x * (p[0] - o[0]) + y * (p[1] - o[1]), x * (q[0] - o[0]) + y * (q[1] - o[1])];
}
// A place in the world, along the platforms of a station and across them.
const own = ({ st }, { x, z }) => [(x - st.x) * st.tx + (z - st.z) * st.tz, (z - st.z) * st.tx - (x - st.x) * st.tz];
const doorOf = (s, exit) => gatesOf(s).find((q) => q.exits.includes(s.exits[exit]));

// The usual halls: with stairs along the walls, a platform in the middle, one track; on the ground, half below it; with doors in the end walls;
// two where the stairs leave no room on the usual side. From then on each station looks as in the game. none: the same hall without machines.
const CODES = ['KJ33', 'KJ31', 'KJ37', 'AG12', 'KJ4', 'KG09', 'MR4', 'MR5'];
const none = (code, file = {}) => built(code, undefined, { ...file, inside: { ...file.inside, tickets: false } });
const USUAL = CODES.map((code) => [code, built(code)]), EMPTY = CODES.map((code) => none(code));
await import('./looks.js');
const LOOKS = ['KJ33', 'KJ16', 'AG12', 'SP13', 'KG10', 'PY05', 'MR10', 'KT3', 'SA17'].map((code) => [code, built(code)]); // one hall for each look of a line
const { all } = built('KJ33'), halls = all.list.filter((s) => s.kind !== 'under');
for (const s of halls) s.stands ??= []; // most of them are not drawn here

// ---------- where they stand ----------

for (const [code, s] of USUAL) {
  test(`${code}: ticket machines stand before the gates of every door, and nowhere behind them`, () => {
    const doors = gatesOf(s), seen = doors.map(() => 0);
    for (const [u, , v] of painted(s, BLUE)) {
      const n = doors.findIndex((q) => { const [a, d] = from(q, [u, v]); return d > 0 && d < FIRST && Math.abs(a) < 2.5; });
      assert.ok(n >= 0, `one stands at ${u.toFixed(1)}, ${v.toFixed(1)}, not before any gates`);
      seen[n]++;
    }
    assert.ok(seen.every((n) => n > 0), `machines at the doors: ${seen}`);
  });
}

test('at every door above the ground they leave room for the lanes, the stairs, the other doors and the ways to other stations', () => {
  let doors = 0;
  const gap = ([a0, a1, c0, c1], [b0, b1, d0, d1]) => Math.hypot(Math.max(0, b0 - a1, a0 - b1), Math.max(0, d0 - c1, c0 - d1));
  const span = (p, q) => [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])];
  for (const s of halls) {
    const { L, passage } = s, gates = gatesOf(s), places = ticketsOf(s);
    assert.equal(places.length, gates.length, s.name);
    for (const [n, { box }] of places.entries()) {
      const where = `${s.name}, door ${n}`, corners = [[box[0], box[2]], [box[1], box[3]]].map((p) => from(gates[n], p)), far = corners.map(([a]) => Math.abs(a));
      doors++;
      assert.ok(box[0] > -L.hall.u && box[1] < L.hall.u && box[2] > L.v0 && box[3] < L.v1, `${where}: in the wall`);
      assert.ok(Math.min(...far) > 0.75 + 0.6 && corners.every(([, d]) => d > 0.15 && d < FIRST), `${where}: in the lane`);
      // Nobody has to squeeze past them to the stairs or to another door.
      if (L.raised) for (const q of L.stairs) assert.ok(gap(box, span([q.u0, q.v - STAIR / 2], [q.u1, q.v + STAIR / 2])) > 0.75, `${where}: ${gap(box, span([q.u0, q.v - STAIR / 2], [q.u1, q.v + STAIR / 2])).toFixed(2)} m from the stairs`);
      for (const q of L.stairs) assert.ok(gap(box, span(all.foot(s, q), all.foot(s, q))) > 0.45, `${where}: at the foot of the stairs`); // people are 0.32 wide to each side
      for (const [i, { at }] of gates.entries()) if (i !== n) assert.ok(gap(box, span(at(-1.7, 0), at(1.7, LAST))) > 1.3, `${where}: at door ${i}`);
      for (const [side, a, c] of passage?.plan.doors ?? []) assert.ok(gap(box, span([a, side > 0 ? L.v1 : L.v0], [c, side > 0 ? L.v1 : L.v0])) > 1.3, `${where}: at the way to the other station`);
      for (const [side, a, c] of passage?.plan.ends ?? []) assert.ok(gap(box, span([side * L.hall.u, a], [side * L.hall.u, c])) > 1.3, `${where}: at the way to the other station`);
    }
  }
  assert.ok(doors > 290, `${doors} doors`);
});

// ---------- the way there ----------

test('the way in to every platform above the ground leads past a machine first, then through the lane beside it', () => {
  let ways = 0;
  const bad = [];
  for (const s of halls) for (const i of s.exits.keys()) for (const k of s.L.platforms.keys()) {
    const door = doorOf(s, i), way = all.wayIn(s, i, k), at = way.map((p) => from(door, own(s, p))), n = way.findIndex((p) => p.tickets), where = `${s.name}, exit ${i}, platform ${k}`;
    ways++;
    if (n < 0) { bad.push(`${where}: no machine on the way`); continue; }
    const [a, d] = at[n], [b, e] = at[n + 1];
    if (way.filter((p) => p.tickets).length > 1) bad.push(`${where}: two machines on the way`);
    if (!(d > 0.4 && d < FIRST - 0.4 && Math.abs(a) > 0.6 && Math.abs(a) < 1.1)) bad.push(`${where}: it leads to ${a.toFixed(1)}, ${d.toFixed(1)}`);
    if (!(e > LAST && Math.sign(a) === Math.sign(b) && Math.abs(Math.abs(b) - 0.75) < 0.05)) bad.push(`${where}: then it leads to ${b.toFixed(1)}, ${e.toFixed(1)}`);
    if (at.slice(0, n).some(([, q]) => q > FIRST)) bad.push(`${where}: first it leads through the gates`);
    if (all.way(s, i, k).some((p) => p.tickets)) bad.push(`${where}: on the way out one stops there, too`);
  }
  assert.ok(ways > 400, `${ways} ways`);
  assert.deepEqual(bad.slice(0, 5), [], `${bad.length} of ${ways}`);
});

// ---------- the arrow and its words ----------

// Somebody who follows the guide in by an exit, or out: what it said, where it pointed and where they were, picture by picture.
// each(game, picture): called for every one of them. far: metres before the exit where they begin. more: what else the game has.
function follow(s, exit, platform, out, { each = () => {}, route = legsOf(s, exit, platform, out), far = 4, ...more } = {}) {
  const { st, L } = s, e = s.exits[exit], p = L.platforms[platform], door = doorOf(s, exit), seen = [];
  const [x, z] = toWorld(st, 0.5, p.edges[1] < 0 ? p.a(0.5) + 1 : p.b(0.5) - 1), street = { x: e.sx + Math.cos(e.out) * far, z: e.sz + Math.sin(e.out) * far };
  const start = out ? { x, y: (st.stacked ? st.ys[platform] : st.y) + FLOOR, z } : { ...street, y: terrain.at(street.x, street.z) };
  const there = ({ player, travel }) => (out ? Math.hypot(player.x - e.sx, player.z - e.sz) < 3 && Math.abs(player.y - terrain.at(player.x, player.z)) < 0.3 : travel.at?.on && travel.at.platform === platform);
  led(s, route, start, (game) => {
    const { target, text } = game.guide, hall = Math.abs(game.player.y - st.y - L.hall.y) < 0.5;
    if (target) seen.push({ text, to: from(door, own(s, target)), at: from(door, own(s, game.player)), hall });
    each(game, seen.at(-1));
    return there(game);
  }, more);
  return seen;
}
const atMachine = ({ to: [a, d] }) => d > 0.4 && d < FIRST && Math.abs(a) > 0.6 && Math.abs(a) < 1.1;

// The last four: their halls belong to a walk to another station. At Masjid Jamek the hall has two halves, nobody gets from one to the other.
for (const [code, platform] of [['KJ33', 0], ['KJ31', 0], ['AG12', 1], ['KJ4', 0], ['KG09', 0], ['MR5', 1], ['AG7', 0], ['AG7', 1], ['KJ14', 0], ['KJ15', 1], ['AG8', 0]]) {
  test(`${code}: on the way in to platform ${platform} the arrow leads to a ticket machine and the guide says what it is for, on the way out it says nothing of it`, () => {
    const s = built(code), stop = s.edges.find((q) => q.platform === platform && q.stops.length).stops[0], exits = [...s.exits.keys()].filter((i) => !s.passage || s.passage.suits(s.st, i, stop));
    assert.ok(exits.length, code);
    for (const exit of exits) {
      const seen = follow(s, exit, platform, false), first = seen.findIndex(atMachine), where = `${code}, exit ${exit}`;
      assert.ok(first >= 0, `${where}: the arrow leads nowhere near a machine`);
      const there = seen.filter(atMachine);
      assert.ok(there.every((q) => BUY.test(q.text)), `${where}: at the machine it says "${there.find((q) => !BUY.test(q.text))?.text}"`);
      assert.ok(Math.min(...there.map(({ to, at }) => Math.hypot(to[0] - at[0], to[1] - at[1]))) < 0.95, `${where}: they do not get there`);
      // Nothing of it out in the street, nor behind the gates.
      for (const { text, at: [a, d], hall } of seen) if (BUY.test(text)) assert.ok(hall && d < LAST && Math.abs(a) < 40, `${where}: "${text}" at ${a.toFixed(1)}, ${d.toFixed(1)}`);
      assert.match(seen.at(-1).text, /^(Go|Take) /, where);
      const told = seen.findIndex((q) => BUY.test(q.text)), back = seen.slice(told).find((q) => /^Go into/.test(q.text));
      assert.equal(back && `${back.text} at ${back.at.map((n) => n.toFixed(2)).join(', ')}`, undefined, `${where}: then it sends them into the station once more`);
      for (const { text } of follow(s, exit, platform, true)) assert.doesNotMatch(text, /Buy|machine/, `${where}, out`);
    }
  });
}

test('they can read it on their way over the bridge already, not only right before the machine', () => {
  const s = built('KJ33');
  for (const exit of s.exits.keys()) {
    const seen = follow(s, exit, 0, false), told = seen.filter((q) => BUY.test(q.text));
    assert.ok(told.length > 60, `exit ${exit}: for ${(told.length / 30).toFixed(1)} s`);
  }
});

for (const [code, thing] of [['KJ33', 'token'], ['KG09', 'token'], ['MR4', 'token'], ['SA17', 'ticket'], ['KT3', 'ticket']]) {
  test(`${code}: at the machine one buys a ${thing}`, () => {
    assert.equal(follow(built(code), 0, 0, false).find(atMachine)?.text, `Buy a ${thing} at the machine, or have your card ready`);
  });
}

test('whoever changes trains behind the same gates needs no new ticket. To another company they do', () => {
  for (const [code, other, buys] of [['MR4', 'AG9', false], ['SP31', 'KJ37', false], ['KT3', 'PY41', true], ['SA7', 'KJ27', true]]) {
    const s = built(code), from = s.all.network.stations.find((st) => Object.values(st.codes).includes(other)), route = legsOf(s, 0, 0, false);
    route.legs[0] = { kind: 'change', seconds: 120, metres: 100, from: { station: from.id, x: from.x, z: from.z, name: from.name }, to: route.legs[0].to };
    const said = [...new Set(follow(s, 0, 0, false, { route }).map((q) => q.text))];
    assert.equal(said.some((text) => BUY.test(text)), buys, `from ${other} to ${code}: ${said.join(' | ')}`);
  }
});

// They go in at KL Sentral, but their train leaves from Muzium Negara: the token is bought there. A machine on the way must not hold them.
test('whoever only walks through a station to the train of another one is not led to its ticket machine', () => {
  for (const [code, other, buys, far] of [['KJ15', 'KG15', false, 30], ['AG9', 'MR4', true, 0]]) {
    const s = built(code), { network } = s.all, by = (c) => network.stations.find((st) => Object.values(st.codes).includes(c)).id, route = legsOf(s, 0, 0, false), e = s.exits[0];
    route.legs.splice(1, 1, { kind: 'change', seconds: 400, metres: 400, from: { station: s.st.id }, to: { station: by(other) } }, { ...route.legs[1], station: by(other), line: s.all.list[by(other)].edges[0].stops[0].line.index });
    const x = e.sx + Math.cos(e.out) * 4, z = e.sz + Math.sin(e.out) * 4, said = new Set();
    led(s, route, { x, y: terrain.at(x, z), z }, ({ guide, player }) => (said.add(guide.text), guide.leg.kind === 'change' && Math.hypot(player.x - x, player.z - z) > far), buys ? {} : { unpaid: () => true });
    assert.equal([...said].some((text) => BUY.test(text)), buys, `through ${code} to ${other}: ${[...said].join(' | ')}`);
  }
});

// ---------- the camera ----------

// Behind the gates people turn to the stairs, and the camera swings around them: how far away it is at every step, in both lanes and to both sides.
function swing(s) {
  const { st, L } = s, y = st.y + L.hall.y, out = [];
  for (const { at } of gatesOf(s)) for (const k of [-1, 1]) for (const side of [-1, 1]) {
    const [[x, z], [a, c], [b, d]] = [at(k * 0.75, 3.45), at(0, 0), at(0, 1)].map((p) => toWorld(st, ...p)), follow = new Follow({ position: { set() {}, y: 0 }, rotation: { set() {}, x: 0 } });
    for (let n = -30; n <= 30; n++) {
      follow.yaw = Math.atan2(a - b, c - d) + (side * Math.max(0, n) * Math.PI) / 60;
      follow.update(1 / 30, x, y, z, { solids: s.solids, ...s.all.view(x, y, z) });
      if (n >= 0) out.push(follow.now);
    }
  }
  return out;
}

test('behind the gates the camera turns as in a hall without machines: it looks over them, and does not jump closer', () => {
  const bad = [];
  for (const [n, [code, s]] of [...USUAL, ...LOOKS].entries()) {
    const free = swing(n < CODES.length ? EMPTY[n] : none(code, s.own.file)), far = swing(s).map((d, i) => free[i] - d), most = Math.max(...far);
    if (most > 0.05) bad.push(`${code}${n < CODES.length ? '' : ' as in the game'}: ${most.toFixed(2)} m closer`);
  }
  assert.deepEqual(bad, []);
});

// Over their walls the camera stands behind them. Whatever is drawn higher than these would then hide the player.
test('nothing is drawn over the machines but boards, and those fade out when they are in the way', () => {
  const bad = [];
  // Also in the example that people copy from.
  for (const [n, [code, s]] of [...USUAL, ...LOOKS, ['the example', built('KJ33', undefined, example)]].entries()) {
    const { st } = s, floor = s.L.hall.y, boards = s.inner.objects.flatMap((o) => o.userData.hanging?.boards ?? []), places = ticketsOf(s);
    const over = ({ box: [u0, u1, v0, v1] }, x, z) => { const [u, v] = [x * st.tx + z * st.tz, z * st.tx - x * st.tz]; return u > u0 - 0.02 && u < u1 + 0.02 && v > v0 - 0.02 && v < v1 + 0.02; };
    let top = 0;
    for (const { geometry: { attributes: { position: p, aGone } } } of s.inner.objects) for (let i = 0; !aGone && i < p.count; i++) {
      const y = p.getY(i) - floor;
      if (y > top && y < 3.25 && places.some((q) => over(q, p.getX(i), p.getZ(i)))) top = y;
    }
    if (top > (n < CODES.length ? 1.85 : 1.8) + 1e-6) bad.push(`${code}: ${top.toFixed(2)} m high`);
    if (n >= CODES.length) assert.equal(typeof s.own.file.inside.tickets, 'function', `${code} has the usual machines`);
    if (n >= CODES.length && !places.every((q) => boards.some((b) => b.low - floor > 2 && over(q, b.x, b.z)))) bad.push(`${code}: a board that does not hang freely`);
  }
  assert.deepEqual(bad, []);
});

test('the board over the machines hangs from the ceiling, and people in the lane can read it', () => {
  for (const [code, s] of LOOKS) {
    const { st, L } = s, floor = L.hall.y, ceiling = L.raised ? -2 - floor : 3.3;
    for (const [n, { at, k, box }] of ticketsOf(s).entries()) {
      const [[x, z], [a, c], [b, d]] = [at(k * 1.9, 0.86), at(k * 1.9, 0.86), at(k * 0.9, 0.86)].map((p) => toWorld(st, ...p)), where = `${code}, door ${n}`;
      const [mesh, board] = s.inner.objects.flatMap((o) => (o.userData.hanging?.boards ?? []).map((q) => [o, q])).find(([, q]) => q.low - floor > 2 && Math.hypot(q.x + st.x - x, q.z + st.z - z) < 0.5) ?? [];
      assert.ok(board, `${where}: no board over ${box.map((q) => q.toFixed(1))}`);
      const { position: p, normal: to } = mesh.geometry.attributes, high = Array.from({ length: board.to - board.from }, (_, i) => p.getY(board.from + i) - floor);
      assert.ok(to.getX(board.from) * (b - a) + to.getZ(board.from) * (d - c) > 0.99, `${where}: its picture does not look at the lane`);
      assert.ok(Math.abs(Math.max(...high) - ceiling) < 0.01, `${where}: its rods end at ${Math.max(...high).toFixed(2)} m, the ceiling is at ${ceiling.toFixed(2)} m`);
    }
  }
});

// ---------- in the lesson ----------

for (const code of ['KJ33', 'AG12', 'KG09', 'AG7', 'KJ14']) {
  test(`${code}: in the lesson the arrow stays at the machine until they have tried it`, () => {
    const s = built(code);
    let stood = 0, paid = false, after = 0;
    const each = (game, q) => {
      if (!q || !atMachine(q) || Math.hypot(q.to[0] - q.at[0], q.to[1] - q.at[1]) > 0.5) return void (paid && after++);
      assert.ok(!paid || after < 2, 'the arrow stays when they have tried it');
      if (++stood > 90) paid = true;
    };
    follow(s, 0, 0, false, { each, unpaid: () => !paid });
    assert.ok(stood > 90, `the arrow went on after ${(stood / 30).toFixed(1)} s`);
  });
}

// ---------- the guide starts in the hall ----------

// Somebody who stands in a hall when the guide starts: a metres along the wall from the middle of the door and d metres into the hall.
function inHall(s, exit, platform, [a, d], more = {}) {
  const door = doorOf(s, exit), [x, z] = toWorld(s.st, ...door.at(a, d)), seen = [], { each, ...rest } = more;
  const { back } = led(s, legsOf(s, exit, platform, false), { x, y: s.st.y + s.L.hall.y, z }, (game) => {
    const { target, text } = game.guide;
    seen.push({ text, sold: target.tickets, to: from(door, own(s, target)), at: from(door, own(s, game.player)) });
    each?.(seen.at(-1));
    return game.travel.at?.on && game.travel.at.platform === platform;
  }, rest);
  return { seen, back };
}
const HALLS = [['KJ33', 0], ['AG12', 1], ['KJ4', 0], ['KJ31', 0], ['KG09', 0], ['MR5', 1], ['AG7', 0], ['AG7', 1], ['KJ14', 0], ['KJ15', 1], ['AG8', 0]];
const PLACES = [[0, 0.3], [-1.2, 0.5], [1.2, 0.5], [0, 1.2]];
const eachHall = (run) => {
  for (const [code, platform] of HALLS) {
    const s = built(code), stop = s.edges.find((q) => q.platform === platform && q.stops.length).stops[0];
    for (const exit of s.exits.keys()) if (!s.passage || s.passage.suits(s.st, exit, stop)) run(s, exit, platform, `${code}, exit ${exit}, platform ${platform}`);
  }
};

test('whoever starts the guide before the gates is led to a machine first, then on to the train', () => {
  eachHall((s, exit, platform, where) => {
    for (const place of PLACES) {
      const { seen, back } = inHall(s, exit, platform, place), what = `${where}, from ${place}`;
      assert.ok(atMachine(seen[0]), `${what}: the arrow leads to ${seen[0].to.map((n) => n.toFixed(1))}`);
      assert.match(seen[0].text, BUY, what);
      assert.ok(Math.min(...seen.filter(atMachine).map(({ to, at }) => Math.hypot(to[0] - at[0], to[1] - at[1]))) < 0.95, `${what}: they do not get there`);
      assert.equal(back, 0, `${what}: back to an earlier point`);
      assert.doesNotMatch(seen.at(-1).text, BUY, what);
    }
  });
});

test('whoever starts it behind the gates never hears of a machine', () => {
  eachHall((s, exit, platform, where) => {
    for (const place of [[0.75, 3.6], [-0.75, 3.6], [0, 4.2]]) {
      const { seen } = inHall(s, exit, platform, place);
      for (const { text, to, sold } of seen) assert.ok(!BUY.test(text) && !sold, `${where}, from ${place}: "${text}", to ${to.map((n) => n.toFixed(1))}`);
    }
  });
});

test('started before the gates with a card or a ticket the arrow leads straight through them, and on a practice trip it waits at the machine', () => {
  eachHall((s, exit, platform, where) => {
    const { seen } = inHall(s, exit, platform, PLACES[0], { unpaid: () => false });
    assert.ok(seen.every(({ text }) => !BUY.test(text)), where);
    let stood = 0, paid = false;
    inHall(s, exit, platform, PLACES[0], { unpaid: () => !paid, each: (q) => { if (atMachine(q) && Math.hypot(q.to[0] - q.at[0], q.to[1] - q.at[1]) < 0.5 && ++stood > 60) paid = true; } });
    assert.ok(stood > 60, `${where}: the arrow went on after ${stood} pictures`);
  });
});

test('as soon as they have a ticket the arrow goes on, also when they stand a step beside the machine, and the guide does not tell them to buy one any more', () => {
  for (const code of ['KJ33', 'AG12', 'KG09', 'AG7', 'KJ14']) {
    const s = built(code);
    let paid = false, checked = false;
    const each = (game, q) => {
      if (paid && !checked) {
        checked = true;
        assert.ok(!atMachine(q), `${code}: the arrow stays at ${q.to.map((n) => n.toFixed(1))}, they are at ${q.at.map((n) => n.toFixed(1))}`);
        assert.doesNotMatch(q.text, BUY, code);
      } else if (q && atMachine(q) && Math.hypot(q.to[0] - q.at[0], q.to[1] - q.at[1]) < 0.8) paid = true;
    };
    follow(s, 0, 0, false, { each, unpaid: () => !paid });
    assert.ok(checked, code);
  }
});

// The lesson puts them right at an exit and starts the guide there, then the coach. So the way is made before the coach knows how they pay.
test('whoever has a card is led straight to the gates, and hears nothing of a machine', () => {
  for (const code of ['KJ33', 'AG12', 'KG09', 'AG7', 'KJ14']) {
    let owes = null;
    const seen = follow(built(code), 0, 0, false, { far: 0, unpaid: () => owes, each() { owes = false; } }).slice(1);
    assert.equal(seen.find((q) => BUY.test(q.text))?.text, undefined, code);
  }
});

test('a second trip leads to the machine, too: while its way is made the coach still speaks of the first one, and that was paid', () => {
  for (const code of ['KJ33', 'AG12', 'KG09', 'AG7', 'KJ14']) {
    let owes = false, there = null;
    const each = (game, q) => {
      if (q && atMachine(q) && Math.hypot(q.to[0] - q.at[0], q.to[1] - q.at[1]) < 0.8) there ??= q.text;
      owes = !there;
    };
    follow(built(code), 0, 0, false, { far: 0, unpaid: () => owes, each });
    assert.match(there ?? '', BUY, `${code}: before the gates the guide says "${there}"`);
  }
});

test('whoever walks on through the open gates without trying it is led on, and not sent back', () => {
  for (const code of ['KJ33', 'AG12', 'AG7', 'KJ14']) {
    const s = built(code), door = doorOf(s, 0), y = s.st.y + s.L.hall.y, spot = (a, d) => { const [x, z] = toWorld(s.st, ...door.at(a, d)); return { x, y, z }; };
    const { k } = ticketsOf(s).find((q) => q.exits.includes(s.exits[0]));
    const game = play(spot(0, -1), [], { world: s.world, terrain, stations: s.all, network: s.all.network, planner: new Planner(s.all.network) }), { guide, player, travel } = game;
    game.unpaid = () => true;
    guide.start(legsOf(s, 0, 0, false));
    const seen = [];
    for (const [a, d] of [[0, -0.5], [0.4, 0.4], [0.9, 0.8], [0.8, 1.2], [0.75, 1.7], [0.75, 2.3], [0.75, 2.8], [0.75, 3.4]]) {
      const p = spot(a * k, d);
      player.place(p.x, p.y, p.z);
      for (let n = 0; n < 12; n++) {
        travel.update(1 / 30);
        guide.update(1 / 30);
      }
      seen.push([d, from(door, own(s, guide.target))[1]]);
    }
    for (const [d, to] of seen) assert.ok(d < 1.3 ? to < FIRST : d < 2 || to > LAST, `${code}: ${d} m behind the door it leads to ${to.toFixed(1)} m: ${JSON.stringify(seen.map((q) => q.map((n) => +n.toFixed(1))))}`);
  }
});
