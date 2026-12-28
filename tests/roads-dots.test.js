// The moving dots of the tab "Traffic" must stay easy for a phone: small, only on the open part of the map, 30 pictures a second, and another
// time of day paints only the roads anew. On a page that is only made up.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import { test } from 'node:test';

// The map brings helpers for its pictures along. They are not needed here.
const hook = "export const load = (url, about, next) => (url.endsWith('?worker') ? { format: 'module', source: 'export default class {}', shortCircuit: true } : next(url, about));";
register(`data:text/javascript,${encodeURIComponent(hook)}`);

// A canvas that only writes down what is painted
function brush() {
  const done = { circles: [], cleared: 0, strokes: 0 };
  const g = new Proxy({ done }, {
    get: (own, name) => own[name] ?? (name === 'arc' ? (x, y, r) => done.circles.push([x, y, r]) : name === 'clearRect' ? () => { done.cleared++; } : name === 'stroke' ? () => { done.strokes++; } : () => {}),
  });
  return g;
}
globalThis.Node = class {};
Object.assign(globalThis, {
  document: { createElement: () => ({ g: brush(), style: {}, hidden: false, width: 0, height: 0, setAttribute() {}, append() {}, getContext() { return this.g; } }) },
  self: { location: { href: 'http://localhost/' } }, __STAMP__: '',
});
const { RoadLayer } = await import('../src/roads/layer.js');
const { readRoads } = await import('../src/roads/courses.js');
const courses = readRoads(fs.readFileSync(new URL('../public/roads.txt', import.meta.url), 'utf8'));

// A phone with the panel over the lower half of the map, or a computer with the panel at the left
function open({ w = 390, h = 844, ratio = 3, insets = { left: 0, right: 56, top: 0, bottom: 464 }, lite = false, k = 0.02 } = {}) {
  const view = {
    w, h, ratio, insets, k, g: brush(), view: { x: -4000, z: 3000, k }, boxes: [], cost: 0, dirty: false, tinted: false, still: false, game: { lite },
    mark() {}, seen: () => true, toScreen: () => ({ x: 0, y: 0 }),
  };
  const layer = new RoadLayer(view);
  layer.setRoads(courses);
  layer.set({ kind: 'jams', picked: -1, minute: 18 * 60 });
  view.dirty = false;
  layer.prepare();
  layer.paint();
  return { view, layer, done: layer.canvas.g.done };
}
const run = (layer, seconds, rate) => { for (let i = 0; i < seconds * rate; i++) layer.move(1 / rate); };

test('the dots are small and lie on the open part of the map, on every screen', () => {
  for (const [name, screen] of Object.entries({
    phone: {}, 'slow phone': { lite: true, ratio: 2 }, computer: { w: 1240, h: 900, ratio: 1, insets: { left: 400, right: 56, top: 0, bottom: 0 } },
  })) {
    const { layer, done, view } = open(screen);
    run(layer, 3, 60);
    assert.ok(done.circles.length > 1000, `${name}: ${done.circles.length} dots in 3 seconds`);
    const { left, bottom } = view.insets, wide = (view.w - left) * layer.ratio, high = (view.h - bottom) * layer.ratio;
    assert.equal(layer.canvas.width, Math.round(wide), name);
    assert.equal(layer.canvas.height, Math.round(high), name);
    for (const [x, y, r] of done.circles) {
      assert.ok(r > 0 && r < 3 * layer.ratio, `${name}: a dot of ${r.toFixed(1)} points`);
      assert.ok(x > -20 * layer.ratio && x < wide + 20 * layer.ratio && y > -20 * layer.ratio && y < high + 20 * layer.ratio, `${name}: a dot at ${x}, ${y}`);
    }
  }
});

test('30 pictures of the dots a second, however fast the screen is', () => {
  for (const rate of [30, 60, 90, 120, 144]) {
    const { layer, done } = open();
    run(layer, 2, rate);
    assert.ok(done.cleared > 52 && done.cleared <= 61, `${rate} a second: ${done.cleared} pictures in 2 seconds`);
  }
});

test('no dots under a panel that hides the map, and none for people who want little movement', () => {
  for (const calm of [(l) => { l.covered = true; }, (l) => { l.view.still = true; }]) {
    const { layer, done } = open();
    calm(layer);
    run(layer, 1, 60);
    assert.equal(done.circles.length, 0);
    assert.ok(layer.canvas.hidden);
  }
});

test('while a finger moves the map the dots go along with it, and are not painted more often', () => {
  const { layer, done, view } = open();
  run(layer, 1, 60);
  const before = done.cleared;
  let moved = 0;
  for (let i = 0; i < 60; i++) {
    view.view.x += 3 / view.view.k;
    layer.move(1 / 60);
    moved += !!layer.canvas.style.transform;
  }
  assert.ok(done.cleared - before <= 31, `${done.cleared - before} pictures`);
  assert.ok(moved >= 28, `${moved} times moved along`);
});

test('another time of day paints only the roads anew', () => {
  const { layer, view } = open();
  layer.setMinute(18 * 60);
  assert.equal(view.tinted, false, 'the same minute changes nothing');
  layer.setMinute(13 * 60);
  assert.equal(view.tinted, true);
  assert.equal(view.dirty, false, 'the whole map would be drawn');
  const before = view.g.done.strokes;
  layer.paint();
  assert.ok(view.g.done.strokes > before);
});
