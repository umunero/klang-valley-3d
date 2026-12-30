// "Check this device" at one place: does it tell how long the picture stands still on arriving, and does it keep that apart from
// uneven pictures? With the real check, in a city and with a clock that are only made up. Run: node --test tests/check.test.js

import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { load } from './screens.js';

let clock = 0;
mock.method(performance, 'now', () => clock);
mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });

const PLACE = { name: 'KLCC park', at: { x: 1, z: 2 }, look: 0.35 };

// Goes to the place and watches it. dark: ms until one can see it. comes(t): does a picture come t ms after that? loads: so long
// the streets around are still coming. uses: the surfaces that the graphics chip meets, and how many ms after that.
async function visit({ dark = 800, comes = () => true, loads = 0, uses = [] } = {}) {
  const { game, ui } = load(), { check } = ui;
  let lit = Infinity, last = -Infinity;
  const world = { get waiting() { return clock < lit + loads ? 9 : 0; } };
  const programs = { met: (from, to) => uses.filter(([, t]) => lit + t >= from && lit + t <= to).map(([name]) => name) };
  Object.assign(game, { world, programs, follow: { yaw: 0 }, scale: 1, chip: { ms: null }, scene: { visible: false } });
  game.go = () => new Promise((there) => setTimeout(() => there((lit = clock)), dark));
  check.snap = () => ({ word: 'fine', mean: 88, spread: 63, black: 0 });
  check.stopped = null;
  let part = null;
  check.visit(PLACE).then((p) => (part = p));
  for (const end = clock + 60000; !part; ) {
    assert.ok(clock < end, 'it comes to an end');
    await new Promise((r) => setImmediate(r)); // promises come before timers, as in a browser
    clock++;
    mock.timers.tick(1);
    // A screen with 62.5 pictures a second
    if (clock < last + 16 || clock <= lit || !comes(clock - lit)) continue;
    last = clock;
    game.tally?.(clock);
  }
  return { ...part, check, turned: game.follow.yaw };
}

// The words on the screen for these places.
async function shown(...parts) {
  const { check } = parts[0];
  check.report = async () => 'the text';
  await check.show(parts);
  return check.body.words;
}

test('an even city: nothing stands still', async () => {
  const p = await visit();
  assert.deepEqual([p.even, p.longest, p.dark], [1, 16, 800]);
  assert.ok(p.rate > 60 && p.still <= 17, `${p.rate} a second, still for ${p.still} ms`);
  assert.doesNotMatch(await shown(p), /stood still/);
});

// An iPhone on 30 December 2026: "59 a second, 99 % even, longest wait 33 ms", and 3 seconds were missing.
test('no picture comes for three seconds: the check tells it, and the pictures after that are as even as before', async () => {
  const p = await visit({ comes: (t) => t > 3100 }), usual = await visit();
  assert.deepEqual([p.even, p.longest, p.still], [1, 16, 3101]);
  assert.ok(p.turned < usual.turned - 0.9, 'the view has turned less, so its picture is another one');
  assert.match(await shown(p, { ...usual, name: 'Jalan Alor' }), /On arriving the picture stood still: KLCC park 3\.1 s\./);
});

test('and what the graphics chip met meanwhile, but not what came before or after that', async () => {
  const p = await visit({ comes: (t) => t < 100 || t > 1100, uses: [['rich-model-suria', 20], ['rich-fleet', 100], ['glass-fleet', 900], ['rich-model-jamek', 5000]] });
  assert.deepEqual(p.met, ['rich-fleet', 'glass-fleet']);
});

test('it also tells what stands still while streets are still coming', async () => {
  const p = await visit({ loads: 4000, comes: (t) => t < 500 || t > 2500 });
  assert.deepEqual([p.even, p.longest], [1, 16]);
  assert.ok(Math.abs(p.still - 2000) < 20, `${p.still} ms`);
});

test('what begins in the first moments and ends later is told once, as the arrival', async () => {
  const p = await visit({ comes: (t) => t < 1000 || t > 3000 });
  assert.deepEqual([p.even, p.longest], [1, 16]);
  assert.ok(Math.abs(p.still - 2000) < 20, `${p.still} ms`);
});

test('a late picture after that is uneven, as before', async () => {
  const p = await visit({ comes: (t) => t < 5000 || t > 5400 });
  assert.ok(p.even < 1 && Math.abs(p.longest - 400) < 20, `${p.longest} ms`);
  assert.ok(p.still <= 17, `${p.still} ms`);
});

test('a picture that never moves again', async () => {
  const p = await visit({ comes: () => false });
  assert.equal(p.rate, 0);
  assert.ok(p.still > 13000, `${p.still} ms`);
  assert.match(await shown(p), /Too slow on this device.*stood still: KLCC park 1\d\.\d s/s);
});
