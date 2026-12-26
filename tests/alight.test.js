// The guide and the lesson around the end of a ride: a stop that is missed, a wrong train, and the first pictures after the train.
// Run: node --test tests/alight.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { Node } from './page.js';
import { by, line, network, planner, stations, stop } from './place.js';
import { play, standing } from './walker.js';
import { Coach } from '../src/ui/coach.js';

// Somebody with a guide who gets on a train of a line in a direction where the way begins.
function aboard(from, to, id, d) {
  const q = stop(id, d, by(from)), [route] = planner.routes({ station: by(from).id }, { station: by(to).id }, { typical: true });
  stations.need(stations.list[by(from).id]);
  stations.need(stations.list[by(to).id]);
  const at = stations.standAt(q, 5), game = play(at), { guide, travel } = game;
  guide.start(route, { whole: true });
  for (let t = 0; !standing(q.edge) || standing(q.edge).line !== line(id); t++, network.clock++) assert.ok(t < 5000, 'a train comes');
  travel.update(1 / 60);
  travel.start(standing(q.edge), at.x, at.z);
  const look = () => {
    network.train(travel.ride.line, travel.ride.k, travel.ride.now);
    guide.update(1 / 60);
  };
  look();
  // Rides on until it is so.
  const until = (is) => {
    for (let t = 0; !is(travel.ride.now); t++) {
      assert.ok(t < 5000, 'the train goes on');
      network.clock += 1;
      guide.cool -= 1;
      look();
    }
  };
  return { game, look, until, opens: (code) => until(({ stop: s, doors }) => s?.station === by(code) && doors > 0.6) };
}

test('who stays in the right train for too long has missed the stop', () => {
  const { game: { guide }, until, opens } = aboard('KJ16', 'KJ15', 'KJ', 0);
  assert.equal(guide.text, 'Next stop is yours: KL Sentral');
  opens('KJ15');
  assert.equal(guide.text, 'Get off at KL Sentral');
  // Sometimes the guide has to wait for a moment before it may look for a new way.
  guide.cool = 1000;
  until(({ stop: s }) => !s);
  assert.equal(guide.text, 'You missed KL Sentral. No problem.');
  guide.cool = 0;
  guide.update(1 / 60);
  assert.equal(guide.text, 'You missed KL Sentral. No problem. Next stop is yours: Pasar Seni');
  // And once more
  opens('KJ14');
  until(({ stop: s }) => !s);
  assert.match(guide.text, /^You missed Pasar Seni\. No problem\. Next stop is yours: Masjid Jamek/);
  guide.slip = 0;
  guide.update(1 / 60);
  assert.doesNotMatch(guide.text, /missed/);
});

test('the stop at the end of a line can be missed, too: there the train goes back', () => {
  const { game: { guide }, until, opens } = aboard('KJ2', 'KJ1', 'KJ', line('KJ').ends.indexOf('Gombak'));
  opens('KJ1');
  until(({ stop: s }) => !s);
  assert.match(guide.text, /^You missed Gombak\. No problem\. /);
});

test('a train the other way is still the wrong train', () => {
  const { game: { guide }, until } = aboard('KJ16', 'KJ15', 'KJ', 1);
  assert.equal(guide.text, 'Wrong train, it goes to Putra Heights. Get off at Bangsar');
  // They stay in it.
  until(({ stop: s }) => !s);
  assert.match(guide.text, /^You missed Bangsar\. /);
});

test('just off the train the lesson says nothing of the station where they got on', () => {
  // High above the street and below the ground.
  for (const [from, to, id] of [['KJ16', 'KJ15', 'KJ'], ['KG21', 'KG22', 'KG']]) {
    // The lesson looks four times a second: in any of the first pictures after the train.
    for (let first = 0; first < 4; first++) {
      const d = stop(id, 0, by(from)).i < stop(id, 0, by(to)).i ? 0 : 1, { game, opens } = aboard(from, to, id, d), { guide, travel } = game, sheet = new Node(), said = [];
      sheet.append(new Node());
      const coach = new Coach({ game: Object.assign(game, { input: { hit: () => false } }), sheet: () => sheet, register() {}, open() {}, close() {} });
      coach.start('token');
      for (const s of ['ticket', 'in']) coach.did.add(`${s} ${by(from).id}`);
      opens(to);
      coach.update(1);
      assert.match(coach.title.textContent, /^Ride /, to);
      travel.ride.out();
      coach.wait = (first + 0.5) / 60;
      for (let i = 0; i < 30; i++) {
        if (i) {
          travel.update(1 / 60);
          travel.after?.();
        }
        guide.update(1 / 60);
        coach.update(1 / 60);
        if (said.at(-1) !== coach.title.textContent) said.push(coach.title.textContent);
      }
      assert.deepEqual(said.map((s) => s.replace(/^Ride .*/, 'Ride')), ['Ride', 'Go out through the gate'], `${to}, the lesson looks in picture ${first + 1}`);
    }
  }
});
