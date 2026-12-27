// Where one can walk in the ticket hall of the MRT station Maluri, step by step past everything that stands there: from the trains to the streets
// only through the gates, to the LRT without them, and nothing stops people that they do not see.
// Run: node --test tests/maluri-floor.test.js

import './known.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { toWorld } from '../shared/station.js';
import { besideOf, within } from '../src/stations/hall/lines.js';
import { COUNTER, OFFICE, PLAN } from '../src/stations/maluri/plan.js';
import { look } from './drawn.js';
import { by, stations, world } from './place.js';
import { spread } from './spread.js';

const st = by('KG22'), { solids } = world, y = st.y + PLAN.y;
stations.need(stations.list[st.id]);
world.underground = true;

const closed = (u, v) => PLAN.gates.some((g) => Math.abs(besideOf(g, u, v)) < 0.3 && within(g, u, v));
// From beside the escalators of the platform, and from the ticket machines
const START = [0, -3], [{ at: SHOP }] = PLAN.shops, open = spread({ st, solids }, START, y), paid = spread({ st, solids }, START, y, closed), free = spread({ st, solids }, SHOP, y, closed);
const before = ({ at: [u, v], dir: [du, dv] }) => [u - du * 1.4, v - dv * 1.4];

test('one gets everywhere, but from the trains to the streets and to the ticket machines only through the gates', () => {
  for (const e of PLAN.exits) assert.deepEqual([open, paid, free].map((to) => to(before(e))), [true, false, true], `Pintu ${e.name}`);
  assert.deepEqual([open(SHOP), paid(SHOP)], [true, false], 'the ticket machines');
  // The way to the LRT, the escalators to the platform and the place before the counter lie behind the gates.
  for (const p of [before(PLAN.links[0]), [7, 0], [-7, 0], [COUNTER.from - 0.7, -4]]) assert.deepEqual([open, paid, free].map((to) => to(p)), [true, true, false], `${p}`);
  // Nobody comes to where those work who sell tickets and look after the station.
  for (const p of [[COUNTER.from + 2, COUNTER.front - 2], [OFFICE.u + 1, (OFFICE.v0 + OFFICE.v1) / 2]]) assert.ok(!open(p), `${p}`);
  // All that is open is on one side of the gates or on the other one, or right between two of their machines.
  const lost = open.places.filter((p) => !paid(p) && !free(p) && !PLAN.gates.some((g) => Math.abs(besideOf(g, ...p)) < 0.6 && within(g, ...p)));
  assert.deepEqual(lost, []);
  assert.deepEqual(paid.places.filter((p) => free(p)), []);
});

test('nothing stops people there that they do not see', () => {
  const { around, seen } = look([st], { glass: true }), wrong = [];
  const fan = Array.from({ length: 36 }, (_, i) => [Math.cos((i * Math.PI) / 18), Math.sin((i * Math.PI) / 18)]), heights = [0.5, 0.95, 1.4, 0.2, 0.7, 1.15, 1.7];
  assert.ok(open.places.length > 20000, `${open.places.length} places`);
  for (const [u, v] of open.places) for (const [a, c] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
    if (open([u + a, v + c])) continue;
    // Whoever stands there would touch something. It is drawn at most 20 cm behind the place where it stops them.
    const [x, z] = toWorld(st, u + a, v + c);
    if (!solids.push(x, z, 0.32, y + 0.45, y + 1.75).hit) continue; // there a step begins
    around({ x, y: y + 0.9, z }, 1.2);
    if (!heights.some((h) => fan.some(([p, q]) => seen(x, y + h, z, x + p * 0.52, y + h, z + q * 0.52, true)))) wrong.push(`${(u + a).toFixed(2)}, ${(v + c).toFixed(2)}`);
  }
  assert.deepEqual(wrong, []);
});
