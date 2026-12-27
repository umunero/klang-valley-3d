// A station with two ways on foot, to two raised stations: which one is taken, and that the hall below is there once. That each of the
// two can be walked is in twoways-walk.test.js. Run: node --test tests/twoways.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { walk } from '../src/transit/walks/plan.js';
import { TWO_WAYS } from './twoways.js';

const { by, joined, network, planner, stations, stop } = await import('./place.js');
const { lesson } = await import('../src/transit/lesson.js'), { passageBetween, waysOneByOne } = await import('../src/transit/passage.js'), { walkerOf } = await import('./walker.js');

const place = joined('PY17', 'AG3'), { passage } = place, { plan } = passage, [PY, AG, MR] = passage.stations;
const names = [[AG, 'AG', 'high', 'to the LRT', 'up to the LRT'], [MR, 'MR', 'high@2', 'to the monorail', 'up to the monorail']];
const routes = (a, b) => planner.routes({ station: by(a).id }, { station: by(b).id }, { max: 5 });
const change = (route, from, to) => route.legs.find((g) => g.kind === 'change' && g.from.station === from.id && g.to.station === to.id);

test('all three stations share one place, and nothing in it is there twice', () => {
  assert.deepEqual([PY, AG, MR].map((st) => Object.keys(st.codes)[0]), ['PY', 'AG', 'MR']);
  for (const st of [PY, AG, MR]) assert.equal(planner.passages.get(st.id), passage);
  const ids = passage.points.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  // One platform and one hall below, with its two escalators and four exits, as with a single way
  const below = passage.parts.filter((p) => p.f === 0).map((p) => p.id).sort();
  assert.deepEqual(below, ['escalator', 'escalator', 'hall', 'out', 'out', 'out', 'out', 'platform', 'way out']);
});

test('the way between two stations is only found where one can walk it', () => {
  for (const [a, b, way] of [[PY, AG, true], [PY, MR, true], [AG, MR, false]]) for (const [from, to] of [[a, b], [b, a]]) {
    assert.equal(passageBetween(planner.passages, from.id, to.id), way ? passage : null, `${from.id} to ${to.id}`);
  }
  assert.equal(passageBetween(planner.passages, PY.id, by('KG16').id), null);
});

test('the planner counts the way that is taken, and between the two raised stations it stays a jump', () => {
  for (const [a, b, from, to] of [['PY13', 'AG1', PY, AG], ['AG1', 'PY13', AG, PY], ['PY13', 'MR9', PY, MR], ['MR9', 'PY13', MR, PY]]) {
    const route = routes(a, b).find((r) => change(r, from, to)), leg = change(route, from, to), all = passage.walk(from, to);
    assert.ok(Math.abs(leg.metres - all.metres) < 25, `${a} to ${b}: ${leg.metres} m, not ${all.metres} m`);
  }
  const jump = routes('AG1', 'MR9').map((r) => change(r, AG, MR)).find(Boolean);
  assert.ok(jump.metres < Math.min(passage.walk(PY, AG).metres, passage.walk(PY, MR).metres), 'not over the hall below');
});

test('the lesson tells the way that is taken, and nothing of the other one', () => {
  for (const [a, b, from, to, own, other] of [['PY13', 'AG1', PY, AG, 'LRT', 'monorail'], ['PY13', 'MR9', PY, MR, 'monorail', 'LRT']]) {
    for (const [p, q, x, y] of [[a, b, from, to], [b, a, to, from]]) {
      const route = routes(p, q).find((r) => change(r, x, y)), { steps } = lesson(network, route), step = steps.find((s) => s.kind === 'change'), text = step.text.join(' ');
      assert.match(text, new RegExp(x === PY ? `Go up the escalator to the ${own}` : 'Go down the escalator to the MRT'), `${p} to ${q}`);
      if (x === PY) assert.doesNotMatch(text, new RegExp(`the ${other}`), `${p} to ${q}: ${text}`);
    }
  }
  // Between the raised ones it says what it says at every change without a way: follow the signs.
  const { steps } = lesson(network, routes('AG1', 'MR9').find((r) => change(r, AG, MR)));
  assert.doesNotMatch(steps.find((s) => s.kind === 'change').text.join(' '), /escalator|passage/);
});

test('the signs of the platform and the hall below show both ways, those behind the parting only their own', () => {
  const shown = (part) => new Set(passage.signs.filter((s) => s.part === part).flatMap((s) => s.show.map((g) => (typeof g === 'string' ? g : g[0]))));
  for (const part of ['platform', 'hall']) for (const goal of ['high', 'high@2']) assert.ok(shown(part).has(goal), `${goal} in ${part}`);
  for (const [, , goal, ...parts] of names) for (const id of parts.slice(0, 1)) assert.deepEqual([...shown(id)].sort(), [goal, 'low'].sort(), id);
  assert.ok(!shown('upper').has('high@2') && !shown('upper@2').has('high'));
});

test('who has taken the way to the other station is led back, down to the hall and up on the right one', () => {
  const { Walk } = walkerOf(place);
  for (const [i, [st, id]] of names.entries()) {
    const wrong = plan.ways[1 - i], leg = wrong.legs[1], want = stop(id, 1, st) ?? stop(id, 0, st);
    const walk = new Walk(leg.frame, leg.long - 3, 0, leg.y), route = routes('PY13', id === 'AG' ? 'AG1' : 'MR9').find((r) => change(r, PY, st));
    walk.led({ ...route, legs: route.legs.slice(route.legs.indexOf(change(route, PY, st))) });
    assert.equal(walk.parts[0], leg.id);
    for (const part of ['hall', names[i][3], names[i][4]]) assert.ok(walk.parts.includes(part), `to ${id} not over ${part}: ${walk.parts.join(', ')}`);
    assert.equal(walk.travel.station.st, want.station);
  }
});

test('each raised station has its own way and its own door only', () => {
  assert.equal(passage.raised(plan.parts.find((p) => p.id === 'up to the LRT')), AG);
  assert.equal(passage.raised(plan.parts.find((p) => p.id === 'up to the monorail')), MR);
  // The door of each way is in the wall of its own hall.
  const doors = [AG, MR].map((st) => { const { doors: d, ends } = passage.openings(st); return d.length + ends.length; });
  assert.deepEqual(doors, [1, 1]);
});

test('mistakes in a place with more ways are said at once', () => {
  const make = (more) => () => { for (const _ of waysOneByOne(network.stations.map((st) => ({ ...st })), [walk({ ...TWO_WAYS, ...more })])); };
  const [link] = TWO_WAYS.hall.links, [second] = TWO_WAYS.more;
  assert.throws(make({ hall: { ...TWO_WAYS.hall, links: [link] } }), /needs a station and a link/);
  // Both ways with the same names: the words and the signs could not tell them apart.
  const { way } = second, named = (line, how) => (id, ...rest) => line[how](id.replace('monorail', 'LRT'), ...rest);
  const same = (line, tools) => way({ y: line.y, walk: named(line, 'walk'), climb: named(line, 'climb') }, tools);
  assert.throws(make({ more: [{ ...second, way: same }] }), /are called/);
});
