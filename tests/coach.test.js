// What the coach of a practice trip tells the guide: do they still have to buy a ticket? So long the arrow stays at the machine. null: that
// is not known. On a page that is only made up. Run: node --test tests/coach.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { Network } from '../src/transit/network.js';
import { Planner } from '../src/transit/planner.js';

// Just enough of a page for the parts that show text.
class Node {
  constructor() {
    const names = new Set();
    Object.assign(this, { kids: [], style: {}, hidden: false, textContent: '' });
    this.classList = { add: (n) => names.add(n), remove: (n) => names.delete(n), contains: (n) => names.has(n), toggle: (n, on) => (on ? names.add(n) : names.delete(n)) };
  }
  get firstChild() { return this.kids[0]; }
  append(...kids) { this.kids.push(...kids); }
  replaceChildren(...kids) { this.kids = kids; }
  querySelector() { return new Node(); }
  setAttribute() {}
  addEventListener() {}
}
Object.assign(globalThis, { Node, document: { createElement: () => new Node(), createElementNS: () => new Node() } });
const { Coach } = await import('../src/ui/coach.js');

const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url))))), planner = new Planner(network);
const by = (code) => network.stations.find((s) => Object.values(s.codes).includes(code)).id;

// A trip with the coach. pay: 'token' or 'card', or nothing for somebody who only follows the arrow. at(n): do they still have to buy a
// ticket when they are on their way to the train with the number n? What comes up at the gates they close at once.
function trip(from, to, pay) {
  const [route] = planner.routes({ station: by(from) }, { station: by(to) }, { typical: true }), rides = route.legs.flatMap((g, i) => (g.kind === 'ride' ? [i] : []));
  const guide = { route, index: 0, done: false, where: () => ({ street: true }), low: () => true }, game = { network, guide, input: { hit: () => false }, busy: false };
  const sheet = new Node();
  sheet.append(new Node());
  const coach = new Coach({ game, sheet: () => sheet, register() {}, open: () => coach.closed(), close() {} });
  if (pay) coach.start(pay);
  const at = (n) => {
    guide.index = n ? rides[n - 1] + 1 : 0;
    coach.update(0.3);
    return game.unpaid();
  };
  return { at, coach, game, rides: rides.length, systems: new Set(route.legs.filter((g) => g.kind === 'ride').map((g) => network.lines[g.line].id)) };
}

test('on a practice trip the arrow has to wait at the ticket machine until they have bought a token', async () => {
  const { at, game } = trip('KJ10', 'KJ15', 'token');
  assert.equal(at(0), true, 'at the start');
  await game.gates('in');
  assert.equal(at(0), false, 'they have tried it');
});

test('of somebody who only follows the arrow nobody knows it, nor at the first moment, nor when the trip is over', () => {
  assert.equal(trip('KJ10', 'KJ15').at(0), null, 'no practice trip');
  assert.equal(trip('KJ10', 'KJ15', 'token').game.unpaid(), null, 'not worked out yet');
  const { at, coach, game } = trip('KJ10', 'KJ15', 'token');
  at(0);
  coach.end();
  assert.equal(game.unpaid(), null, 'the trip is over');
});

test('nothing is to be bought by somebody who has a card, or taps a card at the gates of the airport train', () => {
  assert.equal(trip('KJ10', 'KJ15', 'card').at(0), false, 'with a card');
  const airport = trip('KT1', 'KT3', 'token');
  assert.deepEqual([...airport.systems], ['KT']);
  assert.equal(airport.at(0), false, 'to the airport');
});

test('a token is good for the whole trip, but another company has a ticket of its own', async () => {
  const same = trip('KJ10', 'AG14', 'token');
  assert.equal(same.rides, 2, 'one change');
  assert.equal(same.at(0), true);
  await same.game.gates('in');
  assert.equal(same.at(1), false, 'they change trains behind the same gates');

  const other = trip('KJ15', 'SA17', 'token');
  assert.deepEqual([...other.systems], ['KJ', 'SA']);
  other.at(0);
  await other.game.gates('in');
  assert.equal(other.at(1), true, 'the ticket for the Shah Alam Line');
  await other.game.gates('in');
  assert.equal(other.at(1), false);
});

test('the button at the machine says what one gets there: a token, a ticket, or nothing new for a card', () => {
  const button = (from, to, pay) => {
    const { at, coach } = trip(from, to, pay);
    at(0);
    coach.step = coach.steps.find((s) => s.kind === 'ticket');
    coach.write();
    return coach.button.hidden ? null : coach.button.kids[0];
  };
  assert.equal(button('KJ10', 'KJ15', 'token'), 'Buy the token', 'Rapid KL');
  assert.equal(button('SA17', 'SA15', 'token'), 'Buy the ticket', 'the Shah Alam Line');
  assert.equal(button('KT1', 'KT3', 'token'), 'Check the card', 'KLIA Transit takes no token');
  for (const [from, to] of [['KJ10', 'KJ15'], ['SA17', 'SA15'], ['KT1', 'KT3']]) assert.equal(button(from, to, 'card'), 'Check the card', from);
});
