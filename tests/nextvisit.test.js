// Does a device end on the right level after some visits, and does it stay there? The made-up devices are in visits.js.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tooMuch } from '../src/core/device.js';
import { costOf, drawSteps } from '../src/core/looks.js';
import { NextVisit, sharpness, startOf } from '../src/core/nextvisit.js';
import { LEVELS, ORDER, again, credible, nextLevel, settings } from '../src/core/settings.js';
import { DAY, DEVICES, known, visit, visits } from './visits.js';

const levels = (list) => list.map((v) => v.level);
const changes = (list) => list.flatMap((v, day) => (day && v.level !== list[day - 1].level ? [day] : []));

test('the test of a chip is not believed when it cannot be true', () => {
  assert.deepEqual([0.1, 0.8, 9].map((v) => credible(v, 'Apple GPU')), [0.5, 0.8, 3]);
  assert.deepEqual([0.1, 0.8, 9].map((v) => credible(v, 'Mali-Z1')), [0.25, 0.8, 3]);
});

test('an iPhone that got a wrong first guess has the nicer city from its second visit on', () => {
  const { iPhone } = DEVICES, found = known(iPhone), list = visits(iPhone, 60, {}, found);
  assert.deepEqual([list[0].level, list[0].began.every], ['low', 1]); // the first visit begins with 60 pictures a second, too
  assert.ok(visit(iPhone, known(iPhone), 0, { seconds: 10 }).rate > 57);
  assert.deepEqual([...new Set(levels(list.slice(1)))], ['medium']);
  // Its first picture there is one that costs the chip no more than before: 60 a second at once.
  assert.equal(list[1].began.every, 1);
  assert.equal(list[1].began.scale, 1.08);
  for (const v of list.slice(1)) assert.ok(v.rate > 57 && v.scale > 1.6, `${v.rate} pictures a second, sharpness ${v.scale}`);
});

test('a laptop keeps "medium", though "low" would be sharper there', () => {
  assert.deepEqual([...new Set(levels(visits(DEVICES.Surface, 60)))], ['medium']);
});

test('a level that does not work out is taken back, and the next try comes later every time', () => {
  const list = visits(DEVICES['iPhone that is bad with shadows'], 60), days = changes(list), tries = days.filter((d) => list[d].level === 'medium');
  assert.equal(tries.length, 3);
  assert.ok(tries[1] - tries[0] >= 9 && tries[2] - tries[1] >= 27, `tries on the days ${tries}`);
  // Each of them is over after one visit.
  for (const d of tries.slice(0, 2)) assert.equal(list[d + 1].level, 'low');
});

test('every device runs smoothly after some visits, and does not go to and fro', () => {
  for (const name in DEVICES) {
    const list = visits(DEVICES[name], 60);
    assert.ok(changes(list).length <= 6, `${name} changes its level on the days ${changes(list)}`); // three tries, see above
    for (const [day, v] of list.entries()) if (day > 2) assert.ok(v.rate > 52, `${name}: ${v.rate.toFixed(0)} pictures a second on day ${day}`);
  }
});

test('weak devices stay as they were', () => {
  for (const [name, level] of [['old iPhone', 'low'], ['cheap Android phone', 'lowest'], ['simple laptop', 'low'], ['phone with little memory', 'low']]) {
    assert.deepEqual([...new Set(levels(visits(DEVICES[name], 40)))], [level], name);
  }
});

test('a phone that saves power, or somebody who saves the battery, changes nothing', () => {
  const { iPhone } = DEVICES;
  for (const options of [{ hz: 30 }, { calm: true }]) {
    // Not up: 30 pictures a second say nothing about 60.
    assert.deepEqual([...new Set(levels(visits(iPhone, 10, options)))], ['low']);
    // And not down.
    const found = known(iPhone);
    visits(iPhone, 3, {}, found);
    assert.equal(found.level, 'medium');
    visits(iPhone, 10, options, found);
    assert.equal(found.level, 'medium');
    assert.ok(visits(iPhone, 1, {}, found)[0].rate > 55, 'and then it has 60 pictures a second again');
  }
});

test('a level chosen by hand stays, and "Automatic" learns from it only what is good', () => {
  const after = (name, wish) => {
    const found = known(DEVICES[name]);
    assert.equal(visit(DEVICES[name], found, 0, { wish }).level, wish);
    return found.level;
  };
  assert.equal(after('iPhone', 'medium'), 'medium');
  assert.equal(after('iPhone that is bad with shadows', 'medium'), 'low');
  assert.equal(after('Surface', 'low'), 'medium');
  assert.equal(after('Surface', 'high'), 'medium');
  // It had made the page close twice.
  const found = { ...known(DEVICES.iPhone), most: 'low' };
  visit(DEVICES.iPhone, found, 0, { wish: 'medium' });
  assert.equal(found.level, 'low');
});

test('a level that made the page close gets one more chance, after nine days', () => {
  const before = { found: settings.found, fell: settings.fell, level: settings.level }, now = Date.now(), level = (days) => again(settings.found, now + days * DAY).level;
  Object.assign(settings, { found: { ...known(DEVICES.iPhone), level: 'medium' }, fell: undefined, level: 'auto' });
  assert.equal(nextLevel(), 'medium');
  tooMuch('medium');
  assert.equal(nextLevel(), 'low');
  // Until then it does not matter how well the simpler one runs.
  const found = { ...settings.found };
  visit(DEVICES.iPhone, found, now / DAY + 1);
  assert.equal(found.level, 'low');
  assert.deepEqual([level(8), level(10)], ['low', 'medium']);
  settings.found = again(settings.found, now + 10 * DAY);
  tooMuch('medium');
  assert.deepEqual([level(10), level(1000)], ['low', 'low']);
  Object.assign(settings, before);
});

test('a crash with a level chosen by hand does not raise the level of "Automatic"', () => {
  const before = { found: settings.found, fell: settings.fell, level: settings.level };
  Object.assign(settings, { found: { ...known(DEVICES.iPhone), level: 'low' }, fell: undefined, level: 'high' });
  tooMuch('high');
  assert.deepEqual([settings.level, nextLevel(), again(settings.found, Date.now() + 30 * DAY).level], ['auto', 'low', 'low']);
  Object.assign(settings, before);
});

test('what is noted down is complete from the first note on, and only about the level the city was built for', () => {
  const { iPhone } = DEVICES, found = known(iPhone);
  visit(iPhone, found, 0, { seconds: 4 });
  const { slow, cost, every, scale } = found.at.low;
  assert.ok(slow >= 1 && cost > 0 && every >= 1 && scale > 0, JSON.stringify(found.at));

  const judge = new NextVisit(), pane = { w: 393, h: 671, dpr: 1.7 };
  const seen = { auto: true, level: 'medium', like: 'medium', changed: true, late: true, mean: 60, every: 3, first: 1, goal: 50, work: 3, busy: 30, chip: null, scale: 0.58, top: false, cost: 4.7, pane, hand: true };
  const device = { ...found, level: 'medium' };
  let answer;
  for (let i = 0; i < 6; i++) Object.assign(device, (answer = judge.note(seen, device)).changes);
  assert.equal(answer.at, 'low'); // half a minute of trouble: at once
  assert.deepEqual([device.level, device.at.medium.scale], ['low', 0.58]);
  assert.equal(judge.note({ ...seen, like: 'low', late: false, scale: 1.7, every: 1 }, device), null);
});

test('a new level starts with a picture that costs the chip no more than the one before', () => {
  const pane = { w: 393, h: 671, dpr: 1.7 }, looks = drawSteps(LEVELS.medium, pane.w, pane.h, pane.dpr), low = drawSteps(LEVELS.low, pane.w, pane.h, pane.dpr);
  const before = { every: 1, first: 1, goal: 16.7, work: 0, scale: 1.7, cost: costOf(low[0], LEVELS.low, pane.w, pane.h) }, start = (first, b = before) => startOf(looks, LEVELS.medium, pane.w, pane.h, first, b);
  const { draw, every } = start({ draw: 3, every: 2 });
  assert.deepEqual([looks[draw].scale, every], [1.08, 1]);
  assert.ok(costOf(looks[draw], LEVELS.medium, pane.w, pane.h) <= before.cost);
  // What the tests of the first visit say counts if that is better, or if nothing is known.
  assert.deepEqual(start({ draw: 0, every: 1 }), { draw: 0, every: 1 });
  assert.deepEqual(start({ draw: 3, every: 2 }, null), { draw: 3, every: 2 });
  assert.deepEqual(start({ draw: 3, every: 2 }, { every: 1, work: 0, scale: 1.7 }), { draw: 3, every: 2 }); // noted down before 28 December 2026
  assert.deepEqual(start({ draw: 3, every: 2 }, { ...before, work: 2 }), { draw: 3, every: 2 }); // the processor had too much to do already
  assert.deepEqual(start({ draw: 3, every: 1 }, { ...before, every: 2, goal: 33.3 }), { draw: 3, every: 1 }); // it had only 30 pictures a second

  assert.equal(sharpness('medium', before.cost, pane), 1.08);
  assert.equal(sharpness('medium', 1, pane), 0);
  for (const level of ORDER) assert.equal(sharpness(level, 1000, pane), 1.7);
});
