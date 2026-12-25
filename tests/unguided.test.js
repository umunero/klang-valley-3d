// Masjid Jamek by the signs alone, from all places where people begin. Run: node --test tests/unguided.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { AG, KJ, passage, stations, stop, world } from './jamek.js';
import { Walk, high, low } from './walker.js';

test('from every door of a train the signs lead to the other line', () => {
  const lost = [], [K, L] = [KJ, AG].map((st) => stations.list[st.id].L.platforms);
  for (const u of [-46, -38, -30, -22, -14, -5, 5, 14, 22, 30, 38, 46]) {
    for (const [st, v, y, end, goals] of [
      ...[K[0].a(u) + 0.9, K[0].b(u) - 0.9].flatMap((v) => [[KJ, v, low, 'platform2', ['both', 'ampang']], [KJ, v, low, 'platform1', ['both', 'sentul']]]),
      [AG, L[0].b(u) - 0.9, high, 'platformK', ['kelana']], [AG, L[1].a(u) + 0.9, high, 'platformK', ['kelana']],
    ]) {
      if (st === KJ && Math.abs(u) > 42) continue; // the platform ends there
      try {
        const walk = new Walk(st, u, v, y);
        walk.bySigns(goals, end);
        const { metres } = passage.walk(st === KJ ? KJ : stop('AG', v < 0 ? 0 : 1, AG), st === KJ ? stop('AG', end === 'platform2' ? 0 : 1, AG) : KJ);
        if (walk.metres > metres * 1.25 + 60) lost.push(`${u}, ${v.toFixed(1)} to ${end}: ${walk.metres.toFixed(0)} m instead of ${metres.toFixed(0)}`);
      } catch (err) {
        lost.push(`${u}, ${v.toFixed(1)} to ${end}: ${err.message}`);
      }
    }
  }
  assert.deepEqual(lost, []);
});

test('from the street the signs lead to every train', () => {
  const lost = [];
  for (const [from, goals, end] of [['of', ['both', 'ampang'], 'platform2'], ['of', ['both', 'sentul'], 'platform1'], ['of', ['kelana'], 'platformK'],
    ['x03', ['sentul'], 'platform1'], ['x13', ['ampang'], 'platform2'], ['x03', ['kelana'], 'platformK'], ['x13', ['kelana'], 'platformK']]) {
    const p = passage.at.get(from), next = passage.chain(from, goals[0])[1], st = passage.stations[from === 'of' ? 0 : 1], dx = p.x - st.x, dz = p.z - st.z;
    world.underground = from === 'of';
    try {
      const walk = new Walk(st, dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx, p.y), l = Math.hypot(next.x - p.x, next.z - p.z);
      walk.bySigns(goals, end, [(next.x - p.x) / l, (next.z - p.z) / l]);
    } catch (err) {
      lost.push(`${from} to ${end}: ${err.message}`);
    }
  }
  assert.deepEqual(lost, []);
});
