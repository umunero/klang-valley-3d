// Changing trains on foot at Masjid Jamek, played with the real walls, floors and stairs: once led by the
// guide, once by nothing but the signs. From many more places: guided.test.js and unguided.test.js.
// Run: node --test tests/passage.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { toWorld } from '../shared/station.js';
import { Player } from '../src/life/player.js';
import { Guide } from '../src/transit/guide.js';
import { lesson } from '../src/transit/lesson.js';
import { SPOT, measure } from '../src/transit/masjidjamek.js';
import { platformNo } from '../src/transit/passage.js';
import { floorOf } from '../src/transit/rooms.js';
import { passageSigns } from '../src/transit/signs.js';
import { Trains } from '../src/transit/trains.js';
import { Ride } from '../src/transit/travel.js';
import { AG, KJ, by, line, network, passage, planner, stations, stop, terrain, world } from './jamek.js';
import { Walk, above, below, change, high, low, partOf, picture, play, settled, standing, tight } from './walker.js';

const TRIPS = [
  { name: 'Kelana Jaya to Ampang', route: () => change('KJ10', 'AG18', 'AG', 0), start: [KJ, -30, 4, low], end: 'platform2', goals: ['both', 'ampang'], over: 'plaza' },
  { name: 'Kelana Jaya to Sentul Timur', route: () => change('KJ10', 'AG1', 'AG', 1), start: [KJ, 26, -4, low], end: 'platform1', goals: ['both', 'sentul'], over: 'tunnel' },
  { name: 'Ampang trains to Gombak', route: () => change('AG18', 'KJ1', 'KJ', 0), start: [AG, -40, 5, high], end: 'platformK', goals: ['kelana'], over: 'tunnel' },
  { name: 'Sentul Timur trains to Gombak', route: () => change('AG1', 'KJ1', 'KJ', 0), start: [AG, 35, -5, high], end: 'platformK', goals: ['kelana'], over: 'plaza' },
];

// Everything is as if they had come there by train.
function arrived(walk, end) {
  const { travel } = walk, deep = end === 'platformK';
  assert.equal(walk.parts.at(-1), end);
  assert.equal(travel.room?.st, deep ? KJ : undefined);
  assert.ok(deep ? below() && !world.surface.visible : above() && !world.showDeep, `what is drawn at ${end}`);
  assert.equal(travel.inside, deep ? 1 : 0, `the light at ${end}`);
}

for (const t of TRIPS) {
  test(`${t.name} with the guide`, () => {
    const walk = new Walk(...t.start), route = t.route();
    walk.led(route);
    arrived(walk, t.end);
    assert.ok(walk.parts.includes(t.over), walk.parts.join(', '));
    const want = walk.guide.stopsFor(walk.guide.leg)[0];
    assert.ok(walk.travel.at.edges.some((e) => e.track === want.track), 'at the right platform');
    // One short step at a time, and no step comes back.
    assert.ok(walk.said.length >= 4, walk.said.join(' | '));
    assert.equal(new Set(walk.said).size, walk.said.length, walk.said.join(' | '));
    for (const s of walk.said) assert.ok(s.length < 80, s);
    const { seconds, metres } = route.legs[0];
    assert.ok(walk.metres > metres * 0.75 && walk.metres < metres * 1.35, `${walk.metres.toFixed(0)} m, the planner says ${metres.toFixed(0)}`);
    assert.ok(seconds > 100 && seconds < 240, `${seconds} s`);
  });

  test(`${t.name} by the signs alone`, () => {
    const walk = new Walk(...t.start);
    walk.bySigns(t.goals, t.end);
    arrived(walk, t.end);
    assert.ok(walk.parts.includes(t.over), walk.parts.join(', '));
  });
}

test('the guide and the button warn about trains to the wrong end, and the guide says so inside one', () => {
  const walk = new Walk(...TRIPS[0].start), { guide, game } = walk;
  walk.led(TRIPS[0].route());
  const said = new Set(), taken = new Set(), offered = new Set();
  for (let t = 0; t < 1500; t += 2) {
    network.clock += 2;
    walk.look();
    guide.update(0.1);
    const train = standing(walk.travel.at.edges[0]);
    if (!train) continue;
    said.add(guide.text);
    taken.add(train.line.ends[0]);
    offered.add(game.hints.find((h) => h.key === 'use')?.text);
  }
  assert.deepEqual([...taken].sort(), ['Ampang', 'Putra Heights']);
  assert.deepEqual([...said].sort(), ['Take the Ampang Line to Ampang', 'This train goes to Putra Heights. Wait for the one to Ampang']);
  assert.deepEqual([...offered].sort(), ['Get on the wrong train, to Putra Heights', 'Get on, to Ampang']);
  // In it all the same: a new route, and the reason for it.
  const sp = line('SP'), now = network.train(sp, 0, {});
  while (!(network.train(sp, 0, now).d === 0 && now.next?.station === by('AG8'))) network.clock += 5;
  game.mode = Object.assign(Object.create(Ride.prototype), { line: sp, now });
  guide.cool = 0;
  guide.update(0.1);
  assert.match(guide.text, /^Wrong train, it goes to Putra Heights\. /);
  guide.slip = 0;
  guide.update(0.1);
  assert.doesNotMatch(guide.text, /Wrong/);
});

test('both names where Ampang and Sri Petaling trains share the platform', () => {
  const route = change('KJ10', 'AG1', 'AG', 1), wait = route.legs.find((g) => g.kind === 'wait');
  const walk = new Walk(...TRIPS[1].start);
  walk.led(route);
  assert.equal(wait.any?.length, 2);
  assert.equal(walk.guide.text, 'Take the Ampang or Sri Petaling Line to Sentul Timur');
  assert.ok(walk.said.includes('Go up to platform 1: Ampang or Sri Petaling Line to Sentul Timur'), walk.said.join(' | '));
});

test('platform numbers are the ones on the real signs', () => {
  assert.deepEqual([platformNo(AG, 0), platformNo(AG, 1)], [2, 1]); // 2 to Ampang and Putra Heights, 1 to Sentul Timur
  assert.deepEqual([platformNo(KJ, 0), platformNo(KJ, 1)], [1, 2]);
  // Platform 2 is on the north side of the street, on the way from the plaza.
  assert.ok(toWorld(AG, 0, stations.list[AG.id].L.platforms[0].a(0))[1] < AG.z);
});

test('the lesson shows the same steps as the guide', () => {
  const [route] = planner.routes({ station: by('KJ10').id }, { station: by('AG18').id }), { steps } = lesson(network, route);
  const step = steps.find((s) => s.kind === 'change'), walk = new Walk(...TRIPS[0].start);
  walk.led(TRIPS[0].route());
  const shown = step.text.slice(1, -1).map((s) => s.replace(/\.$/, ''));
  assert.equal(shown.length, 5, step.text.join(' | '));
  assert.deepEqual(shown, walk.said.slice(0, shown.length));
  assert.match(step.text.at(-1), /Do not go out through a gate/);
  assert.match(steps[steps.indexOf(step) + 1].text[0], /platform 2, Ampang Line/);
});

test('people from the street are sent to the entrance of their platform', () => {
  const suits = (d) => AG.exits.map((_, i) => passage.suits(AG, i, stop('AG', d, AG)));
  assert.deepEqual(AG.exits.map((e) => e.name), ['C', 'B']);
  assert.deepEqual(suits(0), [false, true]);
  assert.deepEqual(suits(1), [true, false]);
});

// A guide at a platform where a train stands, or on that train.
function beside(route, st, train) {
  const player = { x: st.x, y: 0, z: st.z }, own = stations.list[st.id];
  const guide = new Guide({ player, network, travel: { at: { s: own, on: true, platform: 0, u: 0, edges: own.edges } }, trains: { standing: () => train } }, planner);
  guide.route = route;
  guide.index = 0;
  return guide;
}

test('a train at the end of its line is not a wrong one, it goes back', () => {
  const PH = by('KJ37'), [route] = planner.routes({ station: PH.id, platform: true }, { station: by('KJ1').id });
  const kj = line('KJ'), now = {};
  assert.equal(PH.name, 'Putra Heights');
  const legs = route.legs.slice(route.legs.findIndex((g) => g.kind === 'wait' && g.line === kj.index));
  // Just arrived, so it still has the direction it came in.
  while (!(network.train(kj, 0, now).stop?.station === PH && now.d === 1 && now.doors > 0.5)) network.clock += 2;
  const guide = beside({ ...route, legs }, PH, { line: kj, stop: now.stop });
  assert.equal(guide.wrongTrain(legs[0], guide.where()), null);
  const ride = { now, line: kj, nextStop: () => now.next, untilNext: () => 60 };
  guide.inTrain(ride);
  assert.equal(guide.slip > 0, false);
  assert.equal(guide.leg.kind, 'ride');
  assert.match(guide.rideWords(ride, guide.leg), /^Stay on for \d+ stops to Gombak$/);
});

test('on the shared track the train of the other line is not a wrong one', () => {
  const st = by('AG9'), goal = by('AG4'), ag = line('AG'), sp = line('SP');
  const stops = ag.stops[1], from = stops.findIndex((q) => q.station === st), to = stops.findIndex((q) => q.station === goal);
  const legs = [
    { kind: 'wait', station: st.id, line: ag.index, d: 1, towards: ag.ends[1], seconds: 60 },
    { kind: 'ride', line: ag.index, d: 1, stations: stops.slice(from, to + 1).map((q) => q.station.id), seconds: 600 },
  ];
  const guide = beside({ legs, to: { station: goal.id }, end: { name: goal.name } }, st, { line: sp, stop: stop('SP', 1, st) });
  assert.equal(guide.wrongTrain(legs[0], guide.where()), null);
});

test('a route that starts in a hall leads straight to the other line', () => {
  for (const [where, to, end, not] of [['w1', 'AG1', 'platform1', 'platformK'], ['nl', 'KJ1', 'platformK', 'platform2']]) {
    const p = passage.at.get(where), f = where === 'w1' ? 0 : 1, st = passage.stations[f];
    const dx = p.x - st.x, dz = p.z - st.z, walk = new Walk(st, dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx, p.y);
    const [route] = planner.routes({ station: st.id, platform: false }, { station: by(to).id });
    walk.led(route);
    assert.equal(walk.parts.at(-1), end);
    assert.ok(!walk.parts.includes(not), walk.parts.join(', '));
  }
});

// ---------- the street, the list at the stairs, and skipping the walk ----------

test('a new route does not go on with the way of the old one', async () => {
  // On the plaza and on the landing the guide keeps the exit it has chosen, but not the platform of an old route.
  const [exit] = planner.exits[AG.id], far = { x: exit.x + (exit.x - AG.x) * 1.5, z: exit.z + (exit.z - AG.z) * 1.5, name: 'the river' };
  const legs = [{ kind: 'walk', part: 'out', from: { station: AG.id }, to: { ...exit, station: AG.id, exit: 0 }, seconds: 60, metres: 60 },
    { kind: 'walk', part: 'street', from: { ...exit }, to: far, seconds: 60, metres: 60 }];
  for (const [from, to, d, name] of [['uh', 'AG18', 0, 'exit B'], ['lh', 'AG1', 1, 'exit C']]) {
    const game = play(passage.at.get(from)), { guide } = game;
    await picture(game);
    guide.start(change('KJ10', to, 'AG', d));
    guide.update(0.1);
    assert.match(guide.text, /^Go up the stairs to platform/);
    guide.start({ legs, to: far, end: far, total: 120 });
    guide.update(0.1);
    assert.equal(guide.text, `Leave Masjid Jamek by ${name}`);
  }
});

test('on wide stairs the way leads beside the handrail in the middle', () => {
  const wide = passage.parts.filter((p) => p.y2 !== undefined && (p.along === 'v' ? p.u1 - p.u0 : p.v1 - p.v0) > 3.6);
  assert.deepEqual(wide.map((p) => p.id), ['up', 'up1', 'steps']);
  for (const p of wide) {
    const st = passage.frames[p.f], [lo, hi] = p.along === 'v' ? [p.u0, p.u1] : [p.v0, p.v1], step = (hi - lo) / 2 - 1.28; // an escalator on both sides
    for (const { id, x, z } of p.points) {
      const dx = x - st.x, dz = z - st.z, off = Math.abs((p.along === 'v' ? dx * st.tx + dz * st.tz : -dx * st.tz + dz * st.tx) - (lo + hi) / 2);
      assert.ok(off > 0.3 && off < step - 0.3, `${id} is ${off.toFixed(2)} m from the middle of ${p.id}, the steps end at ${step.toFixed(2)}`);
    }
  }
});

test('from the platform below one walks up on one escalator and down on the other, not on the edges between them', () => {
  const beside = (from, goal) => {
    const way = passage.chain(from, goal), off = [];
    for (let i = 1; i < way.length; i++) {
      for (let t = 0; t < 1; t += 0.02) {
        const at = (k) => way[i - 1][k] + (way[i][k] - way[i - 1][k]) * t, part = passage.part(at('x'), at('y'), at('z'));
        if (part?.id === 'escalator') off.push((at('z') - KJ.z) * KJ.tx - (at('x') - KJ.x) * KJ.tz);
      }
    }
    assert.ok(off.length > 20, `from ${from} to ${goal}`);
    return [Math.min(...off), Math.max(...off)].map((v) => +v.toFixed(2));
  };
  for (const side of ['p-33 3', 'p-33 -3', 'p33 3', 'p33 -3']) for (const goal of ['ampang', 'sentul']) assert.deepEqual(beside(side, goal), [0.55, 0.55], `up, from ${side}`);
  for (const from of ['hw', 'he']) assert.deepEqual(beside(from, 'kelana'), [-0.55, -0.55], `down, from ${from}`);
});

test('on the platform the guide looks for the way to the train a few times a second, not at every picture', async () => {
  // Below, the escalators stand between the two edges. Trains to Gombak stop on the side where v is negative.
  for (const [u, v] of [[-13, 2.6], [-13, -3]]) {
    const [x, z] = toWorld(KJ, u, v), game = play({ x, y: low, z }), { guide } = game, { solids } = world;
    await picture(game);
    guide.start(change('AG18', 'KJ1', 'KJ', 0));
    let rays = 0;
    solids.clear = (...line) => (rays++, Object.getPrototypeOf(solids).clear.apply(solids, line));
    try {
      for (let i = 0; i < 60; i++) guide.update(1 / 30);
    } finally {
      delete solids.clear;
    }
    assert.ok(rays >= 5 && rays <= 80, `${rays} rays in two seconds at ${u}, ${v}`);
    assert.equal(guide.stopsFor(guide.leg), guide.stopsFor(guide.leg), 'the stops of a wait are only looked up once');
  }
});

test('from the street every entrance leads into the hall above the platform', async () => {
  for (const e of stations.list[KJ.id].exits) {
    const game = play({ x: e.sx, y: e.y, z: e.sz }), down = { x: e.x + Math.cos(e.a) * 4, z: e.z + Math.sin(e.a) * 4 };
    await picture(game);
    assert.equal(game.travel.station, null, 'still in the street');
    for (let n = 0; n < 450 && !game.dark; n++) await picture(game, down);
    await picture(game);
    assert.equal(partOf(game), 'hall', `by exit ${e.name}`);
    assert.ok(below() && game.travel.room.st === KJ, `by exit ${e.name}`);
    assert.equal(game.dark, 1);
    assert.deepEqual(game.asked, []);
  }
});

// Up the stairs to the street, until the list comes up.
async function upstairs(answers, route = null) {
  const game = play(passage.at.get('of'), answers);
  if (route) game.guide.start(route);
  for (let n = 0; n < 300 && !game.asked.length; n++) await picture(game, passage.at.get('oh'));
  assert.equal(game.asked[0]?.title, 'Masjid Jamek: where to?');
  await picture(game);
  return game;
}

test('the stairs to the street show every exit, and that the walk can be skipped', async () => {
  const game = await upstairs([]);
  assert.deepEqual(game.asked[0].options.map((o) => o.text), ['Exit A', 'Exit B', 'Exit C', 'Exit D', 'Skip the walk to the Ampang and Sri Petaling Lines']);
  // Nothing chosen: back to the foot of the stairs.
  assert.equal(partOf(game), 'hall');
  assert.equal(game.dark, 0);
  assert.ok(!game.busy);
  for (let n = 0; n < 30; n++) await picture(game);
  assert.equal(game.asked.length, 1, 'and it does not come up again');
});

test('the exit that is chosen leads into the street', async () => {
  for (const [i, e] of stations.list[KJ.id].exits.entries()) {
    const game = await upstairs([i]), { player, travel } = game;
    assert.ok(Math.hypot(player.x - e.sx, player.z - e.sz) < 0.1, `exit ${e.name}`);
    assert.ok(above() && !world.showDeep && travel.room === null && !partOf(game), `exit ${e.name}`);
    assert.equal(game.dark, 1);
  }
});

test('who skips the walk comes into the hall of the platform the guide wants', async () => {
  for (const [to, d, hall, words] of [['AG18', 0, 'hall2', 'Go up to platform 2: Ampang Line to Ampang'], ['AG1', 1, 'hall1', 'Go up to platform 1: Ampang or Sri Petaling Line to Sentul Timur']]) {
    const game = await upstairs([4], change('KJ10', to, 'AG', d));
    assert.equal(partOf(game), hall);
    assert.ok(above() && !world.showDeep && game.travel.room === null, hall);
    assert.equal(game.dark, 1);
    assert.equal(game.asked.length, 1, 'the guide knows which train');
    game.guide.update(1 / 30);
    assert.equal(game.guide.text, words);
  }
});

test('without a guide the game asks for the train, because each raised platform has its own hall', async () => {
  for (const [i, hall] of [[0, 'hall2'], [1, 'hall1']]) {
    const game = await upstairs([4, i]);
    assert.equal(game.asked[1].title, 'Masjid Jamek: which train?');
    assert.deepEqual(game.asked[1].options.map((o) => [o.text, o.note]), [['To Ampang or Putra Heights', 'Platform 2'], ['To Sentul Timur', 'Platform 1']]);
    assert.equal(partOf(game), hall);
  }
  const game = await upstairs([4]);
  assert.equal(partOf(game), 'hall', 'no train chosen: they stay');
  assert.equal(game.dark, 0);
});

test('from both raised halls the walk down can be skipped, too', async () => {
  for (const id of ['ph', 'g']) {
    const game = play(passage.at.get(id));
    await picture(game);
    assert.deepEqual(game.hints.map((h) => [h.key, h.text]), [['skip', 'Skip the walk to the Kelana Jaya Line']]);
    game.hints[0].run();
    await settled();
    await picture(game);
    assert.equal(partOf(game), 'platformK');
    assert.ok(below() && game.travel.room.st === KJ);
    assert.equal(game.dark, 1);
    assert.deepEqual(game.asked, []);
  }
});

test('nobody is offered to skip the walk back to where they come from', async () => {
  const offers = async (game, id) => {
    const p = passage.at.get(id);
    game.player.place(p.x, p.y, p.z);
    await picture(game);
    game.guide.update(1 / 30);
    await picture(game);
    return game.hints.map((h) => h.text);
  };
  const skip = ['Skip the walk to the Kelana Jaya Line'], start = (id, route) => { const game = play(passage.at.get(id)); if (route) game.guide.start(route); return game; };
  // The guide leads up to a train there: the button would bring them back down.
  for (const [to, d, hall] of [['AG18', 0, 'ph'], ['AG1', 1, 'g']]) {
    const game = start('k0', change('KJ10', to, 'AG', d));
    await picture(game);
    assert.deepEqual(await offers(game, hall), [], `with the guide to ${to}`);
  }
  // It leads down.
  for (const [from, hall] of [['a0', 'ph'], ['b0', 'g']]) {
    const game = start(from, change(from === 'a0' ? 'AG1' : 'AG18', 'KJ1', 'KJ', 0));
    await picture(game);
    assert.deepEqual(await offers(game, hall), skip, `with the guide from ${from}`);
  }
  // Without a guide
  for (const [from, want] of [['k0', []], ['a0', skip]]) {
    const game = start(from);
    await picture(game);
    assert.deepEqual(await offers(game, 'ph'), want, `without a guide, from ${from}`);
  }
  // Whoever goes out into the street and comes back may want to go anywhere.
  const game = start('k0');
  await picture(game);
  game.player.place(AG.x + 60, terrain.at(AG.x + 60, AG.z + 60), AG.z + 60);
  world.underground = false;
  game.travel.room = null;
  await picture(game);
  assert.equal(game.travel.station, null, 'in the street');
  assert.deepEqual(await offers(game, 'ph'), skip, 'from the street');
});

test('the button knows the wrong side of a platform between two tracks', async () => {
  const [route] = planner.routes({ station: KJ.id }, { station: by('KJ1').id }), offers = {};
  for (const led of [true, false]) {
    for (const d of [0, 1]) {
      const q = stop('KJ', d, KJ), game = play(stations.standAt(q, 30));
      if (led) game.guide.start(route);
      while (!standing(q.edge)) network.clock += 1;
      await picture(game);
      offers[`${led} ${d}`] = game.hints.find((h) => h.key === 'use')?.text;
    }
  }
  assert.deepEqual(offers, { 'true 0': 'Get on, to Gombak', 'true 1': 'Get on the wrong train, to Putra Heights', 'false 0': 'Get on, to Gombak', 'false 1': 'Get on, to Putra Heights' });
});

test('no train is called wrong before the platform of the next one is reached', async () => {
  const q = stop('KJ', 0, KJ), game = play(stations.standAt(q, 30));
  game.guide.start(change('KJ10', 'AG18', 'AG', 0));
  while (!standing(q.edge)) network.clock += 1;
  await picture(game);
  assert.equal(game.hints[0].text, 'Get on, to Gombak');
});

test('nothing of the way is left in a train, and it is there again at the next door', async () => {
  for (const [id, d, st, end] of [['KJ', 0, KJ, 'platformK'], ['AG', 0, AG, 'platform2'], ['AG', 1, AG, 'platform1']]) {
    const q = stop(id, d, st), at = stations.standAt(q, 5), game = play(at), { travel } = game;
    await picture(game);
    assert.equal(partOf(game), end);
    while (!standing(q.edge)) network.clock += 1;
    travel.start(standing(q.edge), at.x, at.z);
    await picture(game);
    assert.equal(partOf(game), undefined, 'in the train');
    assert.equal(travel.room, null);
    assert.equal(travel.station, null);
    travel.ride.out();
    await picture(game);
    assert.equal(partOf(game), end);
    assert.ok(st === KJ ? below() : above(), end);
  }
});

test('nothing of the way is left after a jump to another place', async () => {
  const game = play(passage.at.get('wm')), { travel, player } = game;
  await picture(game);
  assert.ok(below() && !world.surface.visible);
  // As Places does it, while the screen is dark.
  game.busy = true;
  travel.room = travel.at = null;
  travel.inside = 0;
  world.underground = false;
  player.place(0, terrain.at(0, 0), 0);
  await picture(game);
  assert.ok(above() && !world.showDeep && !partOf(game));
  assert.equal(travel.station, null);
});

test('the way is known before the other station is built, and nobody comes there too early', async () => {
  const { inner } = stations.list[AG.id], up = passage.at.get('uh');
  inner.ready = false;
  try {
    const game = play(passage.at.get('w0'));
    for (let n = 0; n < 600 && partOf(game) !== 'hall'; n++) await picture(game, passage.at.get('w1'));
    assert.equal(partOf(game), 'hall');
    assert.deepEqual(game.asked, [], 'no list on the escalator');
    assert.ok(!inner.ready);
    game.player.place(...['x', 'y', 'z'].map((k) => passage.at.get('uf')[k]));
    for (let n = 0; n < 60 && partOf(game) !== 'up'; n++) await picture(game, up);
    assert.equal(partOf(game), 'up');
    assert.ok(inner.ready, 'the rooms above are there');
  } finally {
    inner.ready = true;
  }
});

test('the closed rooms of the way have no gap in their walls', () => {
  // Looks around at the height of the eyes, and closely past the ends of all walls there, where thin slits are. Where nothing
  // is in the way, there has to be another room.
  const within = (p, x, z, more) => {
    const st = passage.frames[p.f], dx = x - st.x, dz = z - st.z, u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx;
    return u > p.u0 - more && u < p.u1 + more && v > p.v0 - more && v < p.v1 + more;
  };
  const walls = [...world.solids.extras].flatMap(({ walls: w }) => Array.from({ length: w.length / 6 }, (_, i) => w.subarray(i * 6, i * 6 + 6)));
  const gaps = new Set();
  for (const part of passage.parts) {
    if (!['hall', 'tunnel', 'lobby', 'landing', 'gallery', 'plaza'].includes(part.id)) continue;
    world.underground = !!part.deep;
    const ends = walls.filter((w) => w[4] < part.y + 1.6 && w[5] > part.y + 1.6).flatMap((w) => [[w[0], w[1]], [w[2], w[3]]]).filter(([x, z]) => within(part, x, z, 0.6));
    for (const id of part.at) {
      const p = passage.at.get(id);
      if (passage.part(p.x, p.y, p.z) !== part) continue;
      const look = (a, what) => {
        const dx = Math.cos(a) * 90, dz = Math.sin(a) * 90, eye = [p.x, p.y + 1.6, p.z], far = [p.x + dx, p.y + 1.6, p.z + dz];
        const t = Math.min(world.solids.clear(...eye, ...far), world.solids.between(...eye, ...far, 0));
        if (!passage.parts.some((q) => within(q, p.x + dx * t, p.z + dz * t, 0.3))) gaps.add(`from ${id} in ${part.id}${what}`);
      };
      for (let i = 0; i < 720; i++) look((i * Math.PI) / 360, '');
      for (const [x, z] of ends) for (const by of [-0.03, -0.004, -0.001, 0.001, 0.004, 0.03]) look(Math.atan2(z - p.z, x - p.x) + by / Math.hypot(x - p.x, z - p.z), ', past the end of a wall');
    }
  }
  assert.deepEqual([...gaps], []);
});

// Only the triangles near a place, or looking for something among all of them takes long. r: metres
function around(meshes, x, z, r) {
  return meshes.flatMap((m) => {
    const { index, attributes: { position } } = m.geometry, idx = [], dx = x - m.position.x, dz = z - m.position.z;
    for (let i = 0; i < index.count; i += 3) {
      const c = [index.getX(i), index.getX(i + 1), index.getX(i + 2)], xs = c.map((v) => position.getX(v)), zs = c.map((v) => position.getZ(v));
      if (Math.min(...xs) < dx + r && Math.max(...xs) > dx - r && Math.min(...zs) < dz + r && Math.max(...zs) > dz - r) idx.push(...c);
    }
    if (!idx.length) return [];
    const part = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', position).setIndex(idx), m.material);
    part.position.copy(m.position);
    part.updateMatrixWorld(true);
    return part;
  });
}

test('nobody looks through the stairs, past the ends of the steps', () => {
  const meshes = [KJ, AG].flatMap((st) => stations.list[st.id].inner.objects).filter((m) => m.isMesh && !m.geometry.isInstancedBufferGeometry);
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 1.4), slits = new Map();
  for (const id of ['up', 'steps', 'up1', 'up2', 'out']) {
    const p = passage.parts.find((q) => q.id === id), st = passage.frames[p.f], along = p.along === 'v' ? 1 : 0;
    const [a0, a1, c0, c1] = along ? [p.v0, p.v1, p.u0, p.u1] : [p.u0, p.u1, p.v0, p.v1];
    for (const k of [0.12, 0.5, 0.88]) {
      const mid = [a0 + (a1 - a0) * k, (c0 + c1) / 2], near = around(meshes, ...toWorld(st, ...(along ? mid.reverse() : mid)), (c1 - c0) / 2 + 0.3);
      for (let c = c0 + 0.03; c < c1 - 0.02; c += 0.02) {
        const a = a0 + (a1 - a0) * k, [u, v] = along ? [c, a] : [a, c], [x, z] = toWorld(st, u, v), y = floorOf(p, u, v);
        ray.ray.origin.set(x, y + 1.2, z);
        if (!ray.intersectObjects(near, false).length) slits.set(id, [...(slits.get(id) ?? []), +(c - c0).toFixed(2)]);
      }
    }
  }
  assert.deepEqual([...slits].map(([id, list]) => `${id}: ${[...new Set(list)].join(' ')}`), []);
});

test('the ground is open only below the new houses, so nobody looks down through it from the street', () => {
  const { plaza: P, land, lobby, shell, turn } = SPOT, m = measure(passage.stations, passage.layouts);
  const houses = [[P.u0 - 0.3, P.u1 + 0.3, P.v0 - 0.3, m.stepsFoot + 0.25], [land.u0 - 0.25, shell - 1, m.L.v1 + 0.1, lobby.v1 + 0.25], [shell - 1, shell, turn - 0.12, lobby.v1 + 0.25]];
  const open = [];
  for (const [key, rings] of world.cuts) {
    const [tx, tz] = key.split('_').map(Number);
    for (const ring of rings) {
      const c = [0, 1, 3].map((i) => [ring[i * 2] + tx * 1000 - AG.x, ring[i * 2 + 1] + tz * 1000 - AG.z]);
      for (let a = 0; a <= 1; a += 0.02) {
        for (let b = 0; b <= 1; b += 0.02) {
          const dx = c[0][0] + (c[1][0] - c[0][0]) * a + (c[2][0] - c[0][0]) * b, dz = c[0][1] + (c[1][1] - c[0][1]) * a + (c[2][1] - c[0][1]) * b;
          const u = dx * AG.tx + dz * AG.tz, v = -dx * AG.tz + dz * AG.tx;
          if (Math.hypot(u, v) > 200) continue; // at another place
          if (!houses.some(([u0, u1, v0, v1]) => u > u0 - 0.01 && u < u1 + 0.01 && v > v0 - 0.01 && v < v1 + 0.01)) open.push(`${u.toFixed(1)}, ${v.toFixed(1)}`);
        }
      }
    }
  }
  assert.deepEqual([...new Set(open)], []);
});

test('the way leads through no railing, and is nowhere too narrow', () => assert.deepEqual(tight(passage), []));

test('nothing is drawn across the way, or people think there is no door', () => {
  const meshes = [KJ, AG].flatMap((st) => ['outer', 'inner'].flatMap((part) => stations.list[st.id][part]?.objects ?? [])).filter((m) => m.isMesh && !m.geometry.isInstancedBufferGeometry);
  assert.ok(meshes.length > 6, 'there is something to see');
  for (const m of meshes) m.updateMatrixWorld(true);
  // The eyes of somebody on the way between two points, k from 0 to 1: above the floor there, also on stairs.
  const eyes = (a, b, k, out) => {
    const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k;
    let floor = y, least = 2;
    for (const p of passage.parts) {
      const st = passage.frames[p.f], dx = x - st.x, dz = z - st.z, u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx;
      if (u < p.u0 || u > p.u1 || v < p.v0 || v > p.v1) continue;
      const f = floorOf(p, u, v);
      if (Math.abs(f - y) < least) [floor, least] = [f, Math.abs(f - y)];
    }
    return out.set(x, floor + 1.6, z);
  };
  const ray = new THREE.Raycaster(), from = new THREE.Vector3(), to = new THREE.Vector3(), across = new Set();
  passage.links.forEach((list, i) => {
    const a = passage.points[i];
    for (const g of list) {
      const b = passage.points[g.to], n = Math.ceil(g.metres);
      for (let k = 0; k < n; k++) {
        eyes(a, b, k / n, from);
        eyes(a, b, (k + 1) / n, to).sub(from);
        ray.far = to.length();
        ray.set(from, to.normalize());
        for (const { point } of ray.intersectObjects(meshes, false)) {
          const dx = point.x - AG.x, dz = point.z - AG.z;
          across.add(`from ${a.id} to ${b.id}, at ${(dx * AG.tx + dz * AG.tz).toFixed(1)}, ${(-dx * AG.tz + dz * AG.tx).toFixed(1)}`);
        }
      }
    }
  });
  assert.deepEqual([...across], []);
});

test('nobody comes through the walls of the new rooms from the street', () => {
  world.underground = false;
  const at = (id) => passage.parts.find((p) => p.id === id), plaza = at('plaza'), land = at('landing'), up1 = at('up1');
  const through = new Set();
  // What stands above the ground there, in the coordinates of the raised station
  for (const [name, u0, u1, v0, v1] of [['plaza', plaza.u0, plaza.u1, plaza.v0, plaza.v1], ['landing', land.u0, land.u1 + 5, land.v0, up1.v1]]) {
    const starts = [];
    for (let u = u0 - 2; u <= u1 + 2; u++) starts.push([u, v0 - 2], [u, v1 + 2]);
    for (let v = v0 - 2; v <= v1 + 2; v++) starts.push([u0 - 2, v], [u1 + 2, v]);
    for (const [u, v] of starts) {
      const [x, z] = toWorld(AG, u, v), y = terrain.at(x, z), [mx, mz] = toWorld(AG, (u0 + u1) / 2, Math.min(v1 - 1, Math.max(v0 + 1, v)));
      const pushed = world.solids.push(x, z, 0.32, y + 0.45, y + 1.75);
      if (pushed.hit || passage.part(x, y, z)) continue; // another wall stands there, or it is a door
      for (const [aside, run, jump] of [[-0.9, false, false], [0, false, false], [0.9, false, false], [-0.5, true, true], [0, true, true], [0.5, true, true]]) {
        const player = Object.create(Player.prototype);
        Object.assign(player, { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });
        player.place(x, y, z);
        for (let t = 0; t < 4; t += 1 / 30) {
          player.walk(1 / 30, { x: 0, y: 1 }, Math.atan2(player.x - mx, player.z - mz) + aside, { solids: world.solids, run, jump });
          const part = passage.part(player.x, player.y, player.z);
          if (!part || part.deep) continue;
          through.add(`${name}: from ${u.toFixed(0)}, ${v.toFixed(0)}${jump ? ' with a jump' : ''} into ${part.id}`);
          break;
        }
      }
    }
  }
  assert.deepEqual([...through], []);
});

test('from the stairs above the plaza the way down is already there', async () => {
  const game = play(passage.at.get('ph'));
  for (let n = 0; n < 60 && partOf(game) !== 'steps'; n++) await picture(game, passage.at.get('pf'));
  assert.equal(partOf(game), 'steps');
  assert.ok(above() && world.showDeep, 'its hole in the floor is seen from here');
});

test('the boards are painted without the graphics chip, because somebody plays meanwhile', () => {
  const { createElement } = document, wishes = [];
  document.createElement = () => {
    const canvas = createCanvas(8, 8), brush = canvas.getContext.bind(canvas);
    canvas.getContext = (kind, wish) => (wishes.push(wish), brush(kind, wish));
    return canvas;
  };
  try {
    passageSigns(passage.signs, passage.plan.boards, network.lines);
  } finally {
    document.createElement = createElement;
  }
  assert.deepEqual(wishes.map((w) => w?.willReadFrequently), [true]);
});

test('the guide leads out of both raised halls, past the gates and down to the street, by the exit it names', async () => {
  // Each platform has a hall of its own, and that hall has one exit. The planner does not know that.
  for (const [v, planned, own, name] of [[-5, 0, 1, 'exit B'], [-5, 1, 1, 'exit B'], [5, 0, 0, 'exit C'], [5, 1, 0, 'exit C']]) {
    const [x, z] = toWorld(AG, -30, v), game = play({ x, y: high, z }), { guide, player } = game, [e, out] = [planned, own].map((i) => planner.exits[AG.id][i]);
    const far = { x: e.x + (e.x - AG.x) * 1.5, z: e.z + (e.z - AG.z) * 1.5, name: 'the river' };
    await picture(game);
    guide.start({ legs: [{ kind: 'walk', part: 'out', from: { station: AG.id }, to: { ...e, station: AG.id, exit: planned }, seconds: 60, metres: 60 },
      { kind: 'walk', part: 'street', from: { ...e }, to: far, seconds: 60, metres: 60 }], to: far, end: far, total: 120 });
    guide.update(0.1);
    assert.equal(guide.text, `Leave Masjid Jamek by ${name}`);
    let seconds = 0;
    for (; seconds < 60 && !(guide.leg?.part === 'street' && !game.travel.at && !partOf(game)); seconds += 1 / 30) {
      await picture(game, guide.target);
      guide.update(1 / 30);
    }
    assert.ok(seconds < 60, `after a minute still in ${partOf(game) ?? 'the station'}, "${guide.text}"`);
    assert.ok(Math.hypot(player.x - out.x, player.z - out.z) < 6, `out, but ${Math.hypot(player.x - out.x, player.z - out.z).toFixed(0)} m from ${name}`);
  }
});
