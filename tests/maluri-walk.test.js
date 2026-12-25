// The way on foot at Maluri between the MRT below Jalan Cheras and the raised LRT station: one long escalator in the building of Entrance C, and a
// covered way beside the street that turns twice and ends in the wall of the LRT hall. Run: node --test tests/maluri-walk.test.js

import './maluri-known.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { joined } from './place.js';
import { walkerOf } from './walker.js';
import { walkTests } from './walks.js';

walkTests('KG22', 'AG13', {
  trips: [
    { from: 'KG20', to: 'AG18', id: 'AG', d: 0, over: ['up', 'bridge'] },
    { from: 'KG35', to: 'AG1', id: 'AG', d: 1, over: ['up', 'bridge'] },
    { from: 'AG18', to: 'KG20', id: 'KG', d: 0, over: ['bridge', 'up'] },
    { from: 'AG1', to: 'KG35', id: 'KG', d: 1, over: ['bridge', 'up'] },
  ],
  numbers: [{ Kajang: 1, 'Kwasa Damansara': 2 }, { 'Sentul Timur': 1, Ampang: 2 }],
  metres: [100, 300], seconds: [80, 300],
});

const place = joined('KG22', 'AG13'), { passage } = place;

test('Maluri: from the middle of the covered way the guide leads on to its end or back to its beginning, not the other way round', () => {
  const { Walk, onto } = walkerOf(place), { frame, y } = passage.plan.legs.find((l) => l.id === 'bridge');
  for (const [u, v, way, ...train] of [[40, 1.2, 1, 0, 'AG', 'AG18'], [30, -1.2, -1, 1, 'KG', 'KG35']]) {
    const walk = new Walk(frame, u, v, y), { step } = Walk.prototype;
    let least = 0;
    walk.step = function (...to) {
      step.apply(this, to);
      least = Math.min(least, ((this.player.x - frame.x) * frame.tx + (this.player.z - frame.z) * frame.tz - u) * way);
    };
    walk.led(onto(...train));
    assert.ok(least > -0.5, `${(-least).toFixed(1)} m back from ${u}, ${v}`);
  }
});
