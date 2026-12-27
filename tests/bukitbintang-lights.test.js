// The traffic lights of Bukit Bintang change in the shader (KIND.signal in materials.js). This runs the same lines of it here.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LIGHTS, roadOf } from '../src/stations/bukitbintang/crossing.js';

const shader = fs.readFileSync(new URL('../src/world/materials.js', import.meta.url), 'utf8');
const [, offset, round] = /float t = mod\(uTime \+ \(lamp > 3 \? ([\d.]+) : 0\.0\), ([\d.]+)\);/.exec(shader);
const [, rule] = /int shows = (.+);/.exec(shader);
const shows = new Function('t', `const fract = (v) => v - Math.floor(v); return ${rule};`);
// 0: dark (the green light flashes), 1 red, 2 amber, 3 green.
const lamp = (road, clock) => shows((clock + road * offset) % round);

test('each road of the crossing has lights', () => {
  assert.deepEqual([...new Set(LIGHTS.map(roadOf))].sort(), [0, 1]);
  for (const a of LIGHTS) for (const b of LIGHTS) {
    const across = Math.abs(Math.cos(a[2] - b[2])) < 0.5;
    assert.equal(roadOf(a) !== roadOf(b), across, `the lights at ${a[0]}, ${a[1]} and ${b[0]}, ${b[1]}`);
  }
});

test('two roads that cross never go at the same time, and both get their turn', () => {
  const green = [0, 0];
  for (let clock = 0; clock < 3 * round; clock += 0.05) {
    const now = [lamp(0, clock), lamp(1, clock)];
    assert.ok(now.includes(1), `at ${clock.toFixed(2)} s neither road has red: ${now}`);
    now.forEach((n, road) => { if (n === 3) green[road] += 0.05; });
  }
  for (const seconds of green) assert.ok(seconds > 3 * 10, `green for ${seconds} s in ${3 * round} s`);
});
