// Pintu D at Bukit Bintang, before Lot 10: its opening is in the long side, over a high floor with steps at both ends, and a ramp leads to the door
// of the lift in the end of the house. Somebody walks there with the real walls and floors.
// Run: node --test tests/pintud.test.js

import './looks.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { LOT10 } from '../src/stations/bukitbintang/lot10.js';
import { Player } from '../src/life/player.js';
import { built, terrain } from './built.js';

const station = (await import('../src/stations/bukitbintang.js')).default;
const s = built('KG18A', undefined, station), e = s.exits.find((q) => q.name === 'D'), c = Math.cos(e.a), q = Math.sin(e.a);
const at = (x, z) => [e.x + c * x - q * z, e.z + q * x + c * z], local = (x, z) => [c * (x - e.x) + q * (z - e.z), c * (z - e.z) - q * (x - e.x)];

// Goes straight from place to place, in the frame of the entrance. Gives where they end and how high over its floor, or where they are held up.
function go(...line) {
  s.world.underground = false;
  const player = Object.create(Player.prototype), [x0, z0] = at(...line[0]);
  Object.assign(player, { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });
  player.place(x0, terrain.at(x0, z0), z0);
  const height = [];
  for (const place of line.slice(1)) {
    const [x, z] = at(...place);
    let n = 0;
    for (; n < 900 && Math.hypot(player.x - x, player.z - z) > 0.12; n++) {
      player.walk(1 / 30, { x: 0, y: 0.5 }, Math.atan2(player.x - x, player.z - z), { solids: s.solids });
      assert.ok(player.ground, `falls on the way to ${place}`);
    }
    if (n === 900) return { held: place, at: local(player.x, player.z).map((v) => +v.toFixed(1)) };
    height.push(Math.round((player.y - e.y) * 100) / 100 + 0);
  }
  return { height };
}

test('its opening faces Lot 10', () => {
  const [, front] = e.mouth.front, [x, z] = at(-5.7, 0), [fx, fz] = at(-5.7, front), [nx, nz] = [fx - x, fz - z];
  const near = LOT10.map(([a, b]) => (a - x) * nx + (b - z) * nz);
  assert.ok(near.every((d) => d > 0), 'all of the mall lies on that side');
});

test('people walk up the steps at both ends of the high floor, in at the opening and out again', () => {
  for (const foot of [[-10.1, -3.05], [-0.7, -3.05]]) {
    const inn = go(foot, [-5.7, -3.05], [-5.7, 0]);
    assert.deepEqual(inn.height, [0, 0], `${JSON.stringify(inn)} from ${foot}`);
    const out = go(foot, [-5.7, -3.05], [-5.7, 0], [-5.7, -3.05], foot);
    assert.ok(out.height?.at(-1) < -0.6, `${JSON.stringify(out)} back to ${foot}`);
  }
});

test('the floor is too high to step on from the front, and the house is shut everywhere else', () => {
  for (const x of [-7, -5.7, -4]) assert.ok(go([x, -4.8], [x, -3]).held, `up the edge at ${x}`);
  for (const x of [-12, 2, 8, 12]) assert.ok(go([x, -4.5], [x, 0]).held, `through the glass at ${x}`);
  for (const x of [-12, -8, -5.7, -2, 3, 10]) assert.ok(go([x, 3.2], [x, 0]).held, `through the glass to the road at ${x}`);
  assert.ok(go([14.5, 0], [12, 0]).held, 'through the end');
  assert.ok(go([-10.1, -3.05], [-5.7, -3.05], [-5.7, 0], [-12.5, 0]).held, 'through the wall of the lift');
});

test('the ramp leads round its corner up to the door of the lift, and nobody falls from it', () => {
  const way = [[-13, -3.05], [-15, -3.05], [-19.35, -3.05], [-19.35, -1.5], [-15, -1.5], [-14.6, -0.1]], up = go(...way);
  assert.ok(up.height, JSON.stringify(up));
  for (let i = 1; i < up.height.length; i++) assert.ok(up.height[i] > up.height[i - 1] - 0.03, `it rises: ${up.height}`);
  assert.equal(up.height.at(-1), 0);
  assert.ok(go(...way, [-12, -0.1]).held, 'the lift is only to be seen');
  for (const to of [[-19.35, -5], [-21, -1.5], [-19.35, 2.5]]) assert.ok(go(...way.slice(0, 4), to).held, `over the edge to ${to}`);
  assert.ok(go(...way, [-14.6, 2.6]).held, 'over the edge before the lift');
});
