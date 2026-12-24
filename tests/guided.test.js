// Masjid Jamek with the guide, from every point of the way. Run: node --test tests/guided.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { toWorld } from '../shared/station.js';
import { AG, KJ, by, line, passage, planner, stations, stop, world } from './jamek.js';
import { Walk } from './walker.js';

test('from any corner of the way the guide leads to every platform', () => {
  let seed = 7, walks = 0;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lost = [];
  for (const part of passage.parts) {
    if (part.id === 'out') continue; // nobody is led there
    const st = passage.stations[part.f];
    for (let n = 0; n < 4; n++) {
      const u = part.u0 + 0.6 + (part.id === 'plaza' ? 2 : 0) + random() * (part.u1 - part.u0 - (part.id === 'plaza' ? 3.2 : 1.2)), v = part.v0 + 0.6 + random() * (part.v1 - part.v0 - 1.2), [x, z] = toWorld(st, u, v);
      world.underground = !!part.deep;
      const y = world.solids.floor(x, z, (part.y2 === undefined ? part.y : Math.max(part.y, part.y2)) + 0.2, 0.1);
      if (part.id === 'platformK' && Math.abs(v) < 1.6 && Math.abs(u) > 8 && Math.abs(u) < 17.7) continue; // closed off below the escalators
      if (y === -Infinity || passage.part(x, y, z) !== part || world.solids.floor(x, z, y, part.side === undefined ? 1.6 : 6.4) > y + 0.7 || world.solids.push(x, z, 0.35, y + 0.45, y + 1.7).hit) continue;
      for (const [d, id, to] of [[0, 'AG', 'AG18'], [1, 'AG', 'AG1'], [0, 'KJ', 'KJ1']]) {
        const walk = new Walk(st, u, v, y), here = id === 'KJ' ? KJ : AG, q = stop(id, d, here);
        const wait = { kind: 'wait', station: here.id, line: q.line.index, d, towards: q.line.ends[d], seconds: 60 };
        const ride = { kind: 'ride', line: q.line.index, d, stations: q.line.stops[d].slice(q.i).map((o) => o.station.id), seconds: 600 };
        const change = { kind: 'change', seconds: 120, metres: 100, from: planner.platformSpot(here === KJ ? AG : KJ), to: planner.platformSpot(here) };
        const spot = `${part.id} ${u.toFixed(1)}, ${v.toFixed(1)} to ${to}`;
        try {
          walk.led({ legs: [change, wait, ride], to: { station: by(to).id }, end: { name: by(to).name }, total: 1000 });
          assert.ok(walk.travel.at.edges.some((e) => e.track === q.track), 'wrong platform');
        } catch (err) {
          lost.push(`${spot}: ${err.message}`);
        }
        walks++;
      }
    }
  }
  assert.ok(walks > 150, `${walks} walks`);
  assert.deepEqual(lost, []);
});
