// The ticket machine to try out: two stations can have the same name. On a page that is only made up.
// Run: node --test tests/practice.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import './page.js';
import { by, line, network } from './place.js';
import { inside, systemOf } from '../src/transit/lesson.js';
import { practice } from '../src/ui/practice.js';

const sold = network.lines.filter((l) => systemOf(l) === 'rapid'), stops = (l) => l.stops[0].map((q) => q.station);
const twins = Map.groupBy(new Set(sold.flatMap(stops)), (st) => st.name);
for (const [name, list] of twins) if (list.length < 2) twins.delete(name);

// Somebody at a machine who wants to go to a station: what it says, and press(words) for a button.
function at(from, to) {
  const heard = { said: '' }, { node } = practice({ kind: 'ticket', system: 'rapid', from: from.id, to: to.id, cost: { cash: 2, card: 1.8 } }, { network, pay: 'token', say: (text) => (heard.said = text), done() {}, play() {} });
  heard.press = (words) => {
    const found = node.buttons.filter((b) => b.words.trim().endsWith(words));
    assert.equal(found.length, 1, `one button "${words}"`);
    found[0].click();
  };
  heard.words = () => node.words;
  heard.back = () => node.buttons[0].click();
  return heard;
}

test('these stations share a name with another one', () => {
  assert.equal(twins.size, 13);
  const apart = [...twins].filter(([, list]) => list.some((a) => !inside(a, list[0]))).map(([name]) => name);
  assert.deepEqual(apart.sort(), ['Ampang Park', 'Bukit Bintang', 'KL Sentral']);
});

test('at each of them every line that stops there leads on, and what the machine says is right', () => {
  for (const [name, list] of twins) {
    for (const to of list) {
      const right = sold.filter((l) => stops(l).some((st) => st.name === name && inside(st, to))), apart = list.some((st) => !inside(st, to));
      for (const l of sold) {
        const m = at(by('KJ20'), to), named = stops(l).some((st) => st.name === name), what = `${name}, ${Object.values(to.codes)[0]}, by ${l.name}`;
        // Which one it is, has to be said only where it matters.
        for (const r of right) assert.equal(m.said.includes(r.name), apart, `${what}: ${m.said}`);
        m.press(l.name);
        if (right.includes(l)) {
          assert.equal(m.said, `Now find ${name}.`, what);
          m.press(name);
          assert.match(m.said, /^The machine shows the fare/, what);
          m.back();
          assert.ok(m.words().includes(`${l.name}: choose your stop`), 'back to the same line');
          continue;
        }
        const advice = () => {
          for (const r of right) assert.ok(m.said.includes(r.name), `${what}: ${m.said}`);
          assert.match(m.said, /Go back and take the /);
        };
        assert.match(m.said, named ? /^This line stops at another / : / is not on this line\. /, what);
        advice();
        if (!named) continue;
        m.press(name);
        assert.match(m.said, /has gates of its own/, what);
        advice();
      }
    }
  }
});

test('the station where they are is known by both of its lines', () => {
  const m = at(by('KJ13'), by('KJ10'));
  m.press(line('AG').name);
  m.press('Masjid Jamek');
  assert.match(m.said, /^You are at Masjid Jamek now/);
});
