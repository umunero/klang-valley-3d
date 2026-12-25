// What the screen says at the top left and in the guidance, on a page that is only made up.
// Run: node --test tests/hud.test.js

import assert from 'node:assert/strict';
import test from 'node:test';

// Just enough of a page for the parts that show text.
class Node {
  constructor() {
    const names = new Set();
    Object.assign(this, { kids: [], style: {}, hidden: false, textContent: '' });
    this.classList = { add: (n) => names.add(n), remove: (n) => names.delete(n), contains: (n) => names.has(n), toggle: (n, on) => (on ? names.add(n) : names.delete(n)) };
  }
  get firstChild() { return this.kids[0]; }
  append(...kids) { this.kids.push(...kids); }
  setAttribute() {}
  addEventListener() {}
}
globalThis.Node = Node;
globalThis.document = { createElement: () => new Node(), createElementNS: () => new Node() };
// The names in the map files never come.
Object.assign(globalThis, { __TEXT__: false, __STAMP__: '', self: { location: { href: 'http://localhost/' } }, fetch: () => new Promise(() => {}) });

const { Guidance, Place } = await import('../src/ui/hud.js');

const KLCC = { x: 60, y: 0, z: 130 }, INDIA = { x: -1640, y: 0, z: 650 }; // the middle of two quarters

function placeAt(at, travel = { station: null, ride: null }) {
  const game = { player: { ...at }, travel, clock: 0, time: 600 }, place = new Place({ game });
  place.keep({ kinds: [], n: [], k: [], x: [], z: [] });
  const look = (seconds) => {
    for (let t = 0; t < seconds; t += 0.5) {
      game.clock += 0.5;
      place.update(0.5);
    }
    return { name: place.area.textContent, below: place.street.textContent, large: place.big.classList.contains('kv-on') ? place.bigName.textContent : null };
  };
  look(2);
  return { game, look };
}

test('a new quarter comes up in large letters in the street', () => {
  const { game, look } = placeAt(KLCC);
  Object.assign(game.player, INDIA);
  assert.deepEqual(look(2), { name: 'Masjid India', below: '', large: 'Masjid India' });
  assert.equal(look(4).large, null, 'but not for long');
});

test('in a station its own name counts, the quarter only comes up out in the street', () => {
  const { game, look } = placeAt(KLCC);
  Object.assign(game.player, INDIA);
  game.travel.station = { name: 'Masjid Jamek' };
  assert.deepEqual(look(3), { name: 'Masjid Jamek', below: 'Station in Masjid India', large: null });
  game.travel.station = null;
  assert.deepEqual(look(2), { name: 'Masjid India', below: '', large: 'Masjid India' });
});

test('in a train no quarter comes up that could be taken for the next station', () => {
  const { game, look } = placeAt(KLCC);
  Object.assign(game.player, INDIA);
  game.travel.ride = { line: { name: 'LRT Kelana Jaya Line' } };
  assert.deepEqual(look(3), { name: 'Masjid India', below: 'On the LRT Kelana Jaya Line', large: null });
});

test('the last metres of a way are not shown as 0 m', () => {
  const guidance = new Guidance({ game: {} }), says = (metres) => guidance.detail({ metres, text: '' }, { kind: 'walk' });
  assert.deepEqual([0.4, 4.4, 7, 12, 24, 38, 123, 960].map(says), ['5 m', '5 m', '5 m', '10 m', '25 m', '40 m', '120 m', '1.0 km']);
  assert.equal(says(0), '', 'no way at all');
});
