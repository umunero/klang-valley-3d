// The first page, the guide, and the way back to it from the 3D city. Until 28 December 2026 there was none: whoever was in the city had to load
// the page anew to get to their saved trips. On a page that is only made up. Run: node --test tests/start.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { Node } from './page.js';
import { Ends, Finder } from '../src/ui/finder.js';
import { PLACES, Start } from '../src/ui/start.js';

Node.prototype.focus = function () { document.activeElement = this; };
Node.prototype.remove = function () { this.gone = true; };

// The page with a city that is ready. went: the places the city was asked to go to. mouse: whether it is caught by the city.
function page({ ready = true } = {}) {
  const went = [], input = { free: true, pressed: new Set(), hit: (k) => input.pressed.delete(k), lock: () => (input.mouse = true), unlock: () => (input.mouse = false) };
  const game = { input, player: { x: 5, z: 6 }, go: async (place) => void went.push(place), running: true };
  const part = () => ({ told: new Set(), list: () => [], nodes: () => [], rows: () => [], load() {} });
  const ui = { game, root: new Node(), notices: part(), finder: part(), trips: part(), push: {}, touch: { on: true, let: 0, release: () => ui.touch.let++ }, back: { changed() {} }, current: null, chooser: null };
  const start = (ui.intro = new Start(ui));
  clearInterval(start.show(new Promise(() => {})) && start.timer);
  if (ready) start.loaded();
  return { game, input, start, ui, went, places: start.chips, walk: () => start.go.click() };
}

test('from the city back to the guide and on again: everybody stays where they are', () => {
  const { input, walk, start, ui, went } = page();
  assert.deepEqual([start.go.words, start.shut.hidden, start.bar.hidden], ['Start walking', true, false], 'the first time');
  walk();
  assert.deepEqual([start.open, input.free, input.mouse, ui.root.classList.contains('kv--start')], [false, true, true, false], 'in the city');
  start.comeBack();
  assert.deepEqual([start.open, input.free, input.mouse, ui.root.classList.contains('kv--start'), ui.touch.let], [true, false, false, true, 1], 'on the guide');
  assert.equal(ui.root.kids.at(-1), start.node);
  assert.deepEqual([start.go.textContent, start.shut.hidden, start.bar.hidden, start.placesHead.textContent], ['Back to the 3D city', false, true, 'Go to']);
  walk();
  assert.deepEqual([start.open, input.free, went], [false, true, []]);
  start.comeBack();
  start.shut.click();
  assert.deepEqual([start.open, went], [false, []], 'the cross does the same');
});

test('back on the guide every place leads there, also the one where they started', () => {
  const { places, walk, start, went } = page();
  walk();
  start.comeBack();
  places[0].click();
  assert.deepEqual(went, [PLACES[0]]);
  walk();
  assert.deepEqual(went, [PLACES[0]], 'once is enough');
});

test('there is no way back to the guide before somebody was in the city, nor through a list or a screen that is open', () => {
  const { walk, start, ui } = page();
  start.comeBack();
  assert.equal(ui.root.kids.length, 1);
  walk();
  for (const what of ['chooser', 'current']) {
    ui[what] = 'open';
    start.comeBack();
    assert.equal(start.open, false, what);
    ui[what] = null;
  }
  const flat = page({ ready: false });
  flat.start.flat({ why: 'too weak' });
  flat.start.begin();
  assert.deepEqual([flat.start.open, flat.start.walked], [true, false], 'without a city the guide stays');
});

test('Escape leads back to the city, but not into a city where nobody was', () => {
  const { input, walk, start } = page(), escape = () => (input.pressed.add('back'), start.update());
  escape();
  assert.equal(start.open, true, 'the first time only the button leads there');
  input.pressed.clear();
  walk();
  start.comeBack();
  start.update();
  assert.equal(start.open, true, 'nobody pressed anything');
  escape();
  assert.equal(start.open, false);
});

test('"Where I am" is offered as soon as somebody has been in the city, also on the guide', () => {
  const { game, walk, start, ui } = page();
  Object.assign(game, { ui });
  const offered = () => Finder.prototype.suggestions.call({ search: { find: () => [] }, game }, '', true).some((e) => e.kind === 'here');
  const own = () => Object.getOwnPropertyDescriptor(Ends.prototype, 'here').value.call({ mine: true, finder: { game, here: () => 'here' } });
  assert.deepEqual([offered(), own()], [false, null]);
  walk();
  assert.deepEqual([offered(), own()], [true, 'here']);
  start.comeBack();
  assert.deepEqual([offered(), own()], [true, 'here']);
});

test('the round buttons "Guide" and "Map" have a place on every screen', () => {
  const css = fs.readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
  const plans = [...css.matchAll(/\.kv-pad[^{}]*\{[^{}]*grid-template-areas:([^;}]*)/g)].map((m) => m[1].trim());
  assert.ok(plans.length >= 10, `${plans.length} plans`);
  for (const plan of plans) {
    const rows = [...plan.matchAll(/'([^']*)'/g)].map((m) => m[1].split(/\s+/));
    assert.ok(rows.flat().includes('guide') && rows.flat().includes('map'), plan);
    assert.equal(new Set(rows.map((r) => r.length)).size, 1, `rows of the same length: ${plan}`);
  }
});
