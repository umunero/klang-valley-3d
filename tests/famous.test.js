// Famous buildings in the distance: what one sees of them from a place comes at the end of the start, or before the light goes on after a jump. While they came
// one by one after that, the picture stood still for each of them. With a helper that is only made up: the models themselves are looked at in landmarks.test.js.
// Run: node --test tests/famous.test.js

import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as THREE from 'three';
import { LEVELS } from '../src/core/settings.js';
import { famousOf } from '../src/world/detail.js';

registerHooks({ load: (url, context, next) => (url.includes('?worker') ? { format: 'module', source: 'export default class {}', shortCircuit: true } : next(url, context)) });
const { Landmarks } = await import('../src/landmarks/index.js');

const PARK = { x: 197, z: 183 }, DOTS = 526; // the park at the KLCC, on the screen of a phone

// A city with its famous buildings. made: ms until the program of a surface is there. asked: the programs in the order in which they were asked for.
async function city({ made = 3 } = {}) {
  const asked = [], maker = { postMessage: ({ id, detail }) => id && setTimeout(() => maker.onmessage({ data: { id, detail, r: 1, walls: [], floors: [], raised: [], steps: [], surfaces: [] } }), 2) };
  const world = { quality: LEVELS.medium, terrain: { at: () => 0 }, surface: new THREE.Group(), keepClear() {}, finished() {}, solids: { add: () => ({}), remove() {} } };
  const landmarks = new Landmarks(world, { glass: null, maker }), game = { player: { ...PARK }, dots: DOTS };
  await landmarks.loaded;
  landmarks.prepare = (material, soon) => {
    const { id } = landmarks.list.find((l) => l.material === material);
    if (!asked.some((a) => a.id === id)) asked.push({ id, soon });
    return new Promise((done) => setTimeout(done, made));
  };
  const seen = () => landmarks.list.filter((l) => famousOf(world.quality, l, away(l), null, DOTS)), away = (l) => Math.hypot(l.x - game.player.x, l.z - game.player.z) - l.r;
  return { landmarks, game, asked, seen: () => seen().sort((a, b) => away(a) - away(b)).map((l) => l.id), shown: () => landmarks.list.filter((l) => l.shown).map((l) => l.id) };
}

test('all that one sees from a place comes, and nothing else, the closest one first', async () => {
  const { landmarks, game, asked, seen, shown } = await city();
  await landmarks.come(game, 5000);
  assert.ok(seen().length > 6 && seen().length < landmarks.list.length);
  assert.deepEqual(shown().sort(), seen().sort());
  assert.deepEqual(asked, seen().map((id) => ({ id, soon: false })));
});

test('in the dark of a jump they go before all other programs, where the last one that is asked for is the first', async () => {
  const { landmarks, game, asked, seen, shown } = await city();
  await landmarks.come(game, 5000, true);
  assert.deepEqual(asked, seen().reverse().map((id) => ({ id, soon: true })));
  // The next jump finds them there. Some change between the detailed and the simple version, and that needs no new program.
  const before = asked.splice(0).map(({ id }) => id);
  Object.assign(game.player, { x: -60, z: 1270 });
  await landmarks.come(game, 5000, true);
  assert.deepEqual(shown().sort(), seen().sort());
  assert.deepEqual(asked.filter(({ id }) => !before.includes(id)), []);
});

test('nobody stays in the dark for long, however slow the graphics chip is', async () => {
  const { landmarks, game, shown } = await city({ made: 400 }), from = performance.now();
  await landmarks.come(game, 600, true);
  assert.ok(performance.now() - from < 900, `${Math.round(performance.now() - from)} ms`);
  assert.ok(shown().length > 0 && shown().length < 4);
});
