// The lesson and the guide in the halls below ground: a ticket at the machine, then through the gates, and only behind them to the platform.
// Walked with the real player, guide and coach. Run: node --test tests/halls-lesson.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { Node } from './page.js';
await import('./looks.js');
const { city } = await import('./hallwalk.js');
import { boxOf } from '../src/stations/hall/lines.js';
import { Coach } from '../src/ui/coach.js';

const { network, planner, stations, by, start, walk, goIn, world } = city();
const BUY = /^Buy a token at the machine/, IN = /^Go in through the gates/;
// Where the gates and the machines of a hall stand. That of Bukit Bintang is built as a way on foot, there the plan of the way says it.
const hallOf = (s) => s?.own?.file.hall ?? s?.passage?.plan.lesson;
// All halls below ground one can walk through.
const HALLS = ['KG10A', 'KJ10', 'KG15', 'KG16', 'KG17', 'KG18A', 'KG20', 'KG21', 'KG22', 'PY23'].map(by).filter(hallOf);

const uv = ({ st }, { x, z }) => [(x - st.x) * st.tx + (z - st.z) * st.tz, (z - st.z) * st.tx - (x - st.x) * st.tz];
const toShop = (s, p) => Math.min(...hallOf(s).shops.map(({ at }) => Math.hypot(uv(s, p)[0] - at[0], uv(s, p)[1] - at[1])));
// How far somebody is from the nearest row of gates, which can also stand along the hall
const toGates = (s, p) => Math.min(...hallOf(s).gates.map(boxOf).map(([u0, u1, v0, v1]) => { const [u, v] = uv(s, p); return Math.hypot(Math.max(u0 - u, 0, u - u1), Math.max(v0 - v, 0, v - v1)); }));
const seconds = 200;

// A coach who closes every picture at once, and notes where it came up.
function coached(game, pay) {
  const shown = [], sheet = new Node();
  sheet.append(new Node());
  Object.assign(game, { input: { hit: () => false }, trains: { standing: () => null, near: () => false } });
  const coach = new Coach({ game, sheet: () => sheet, register() {}, close() {}, open() {
    const { x, y, z } = game.player, at = game.guide.where();
    shown.push({ kinds: coach.queue.map((q) => q.kind).join(' '), x, y, z, gates: at.gates });
    coach.closed();
  } });
  if (pay) coach.start(pay);
  return { coach, shown };
}

// From a door to the platform of a train that leaves here. One entry of `seen` for every picture of the game.
async function into(s, exit, edge, pay) {
  const [stop] = edge.stops, e = s.exits[exit], game = start(s), { coach, shown } = coached(game, pay), { guide, travel } = game, seen = [];
  const next = stop.line.stops[stop.d][stop.i + 1].station, street = { x: e.sx, z: e.sz, name: 'Street' };
  const route = planner.routes(street, { station: next.id }, { trains: true, max: 9 }).find((r) => { const [ride] = r.legs.filter((g) => g.kind === 'ride'); return ride.stations[0] === s.id && ride.stations.at(-1) === next.id; });
  assert.ok(route, `${s.name}: no way to ${next.name}`);
  guide.start(route);
  await goIn(game, s, exit);
  assert.deepEqual(shown, [], 'nothing comes up on the stairs from the street');
  await walk(game, () => {
    const owes = game.unpaid(); // so the guide hears it
    guide.update(1 / 30);
    coach.wait = 0;
    coach.update(1 / 30);
    seen.push({ text: guide.text, step: coach.step?.kind, gates: guide.where().gates, owes, still: game.unpaid(), shop: toShop(s, game.player) });
    return guide.target;
  }, () => travel.at?.s === s && travel.at.on && travel.at.platform === edge.platform, `${s.name}, in by ${e.name}`, seconds); // an escalator down to the lower one passes the upper one
  return { seen, shown };
}
const doors = (s) => s.exits.flatMap((e, i) => s.edges.filter((q) => q.stops.some((t) => t.i + 1 < t.line.stops[t.d].length)).slice(0, s.st.stacked ? 2 : 1).map((q) => [i, q]));

test('there are nine halls, and all of them say where their machines are', () => {
  assert.equal(HALLS.length, 9, HALLS.map((s) => s.name).join());
  assert.deepEqual(HALLS.filter((s) => !hallOf(s).shops?.length).map((s) => s.name), []);
});

for (const s of HALLS) {
  const code = Object.values(s.st.codes)[0];

  test(`${s.name} (${code}): with a token first to the machine, then through the gates, and only then to the platform`, async () => {
    for (const [exit, edge] of doors(s)) {
      const { seen, shown } = await into(s, exit, edge, 'token'), where = `${s.name} ${s.exits[exit].name}`;
      assert.deepEqual(shown.map((q) => q.kinds), ['ticket', 'in'], where);
      assert.ok(toShop(s, shown[0]) < 1.05, `${where}: the machine is ${toShop(s, shown[0]).toFixed(1)} m away`);
      assert.ok(toGates(s, shown.at(-1)) < 1.9 && shown.every((q) => q.gates === 'before'), `${where}: before the gates`);
      const before = seen.filter((q) => q.gates === 'before'), behind = seen.slice(seen.findLastIndex((q) => q.gates === 'before') + 1);
      for (const q of before) {
        assert.match(q.text, q.owes === false ? IN : BUY, where);
        // Close to the gates the token is used already
        assert.ok(q.still ? q.step === 'ticket' : ['in', 'platform'].includes(q.step), `${where}: "${q.step}" before the gates`);
      }
      assert.ok(before.some((q) => q.step === 'in'), where);
      assert.ok(behind.length > 0, where);
      for (const q of behind) {
        assert.doesNotMatch(q.text, /machine|through the gates/, where);
        assert.equal(q.step, 'platform', where);
      }
    }
  });

  test(`${s.name} (${code}): a card leads past the machine, and who only follows the arrow comes by it`, async () => {
    for (const [exit, edge] of doors(s)) {
      const card = await into(s, exit, edge, 'card'), none = await into(s, exit, edge, null), where = `${s.name} ${s.exits[exit].name}`;
      assert.ok(card.seen.slice(1).every((q) => !BUY.test(q.text)), where);
      assert.equal(card.shown.map((q) => q.kinds).join(' '), 'ticket in', where);
      assert.deepEqual(none.shown, [], where);
      assert.match(none.seen[0].text, BUY, where);
      assert.ok(Math.min(...none.seen.map((q) => q.shop)) < 0.9, where);
      const last = none.seen.findLastIndex((q) => BUY.test(q.text));
      assert.ok(none.seen.slice(0, last + 1).every((q) => BUY.test(q.text)), `${where}: it says it once`);
    }
  });

  test(`${s.name} (${code}): on the way out the gate comes up at the gates, not on the stairs`, async () => {
    for (const exit of s.exits.keys()) {
      const game = start(s), { travel, guide } = game, { coach, shown } = coached(game, 'token'), e = s.exits[exit];
      const [stop] = s.edges.find((q) => q.stops.some((t) => t.i > 0)).stops.filter((t) => t.i > 0), last = stop.line.stops[stop.d][stop.i - 1].station;
      const route = planner.routes({ station: last.id }, { x: e.sx, z: e.sz, name: 'Street' }, { trains: true, max: 9 }).find((r) => { const [ride, more] = r.legs.filter((g) => g.kind === 'ride'); return !more && ride.stations[0] === last.id && ride.stations.at(-1) === s.id; });
      assert.ok(route, `${last.name} to ${s.name}`);
      travel.placeBelow(s, stop.edge.platform);
      travel.update(1 / 30, {});
      guide.start({ ...route, legs: route.legs.slice(route.legs.findIndex((g) => g.kind === 'ride')) }, { whole: true }); // just off the train
      await walk(game, () => { guide.update(1 / 30); coach.wait = 0; coach.update(1 / 30); return guide.target; }, () => !world.underground, `out of ${s.name} by ${e.name}`, seconds);
      assert.deepEqual(shown.map((q) => q.kinds), ['out'], `${s.name} ${e.name}`);
      assert.ok(shown[0].gates === 'behind' && toGates(s, shown[0]) < 1.9, `${s.name} ${e.name}`);
    }
  });
}

test('through Muzium Negara to the train of the LRT: nothing is bought there, but at the gates of the LRT', async () => {
  const s = by('KG15'), kj = by('KJ15'), game = start(s), { guide, travel } = game, { coach, shown } = coached(game, 'token'), e = s.exits[0];
  stations.need(kj);
  const walkTo = { kind: 'change', seconds: 400, metres: 400, from: planner.platformSpot(s.st), to: planner.platformSpot(kj.st) };
  const route = planner.routes({ station: kj.st.id }, { station: by('KJ16').st.id }, { trains: true })[0], inside = planner.routes({ x: e.sx, z: e.sz, name: 'Street' }, { station: by('KG14').st.id }, { trains: true })[0].legs.find((g) => g.part === 'in');
  guide.start({ ...route, legs: [inside, walkTo, ...route.legs] });
  await goIn(game, s, 0);
  await walk(game, () => { guide.update(1 / 30); coach.wait = 0; coach.update(1 / 30); return guide.target; }, () => travel.at?.s === kj && travel.at.on, 'to the LRT', 600);
  assert.deepEqual(shown.map((q) => q.kinds), ['ticket in']);
  const { part } = { part: travel.foot.passage.parts.find((p) => p.row !== undefined) }, st = travel.foot.passage.frames[part.f];
  assert.ok(Math.abs((shown[0].x - st.x) * st.tx + (shown[0].z - st.z) * st.tz - part.row) < 1.9);
});
