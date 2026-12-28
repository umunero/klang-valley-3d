// Of the walls and floors of a station only those are looked at that are near, see Cells in src/world/solids.js. That may change no answer: here
// everything is asked twice, once like this and once with all walls and floors every time.
// Run: node --test tests/solids.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { Solids } from '../src/world/solids.js';
import { built } from './built.js';

// Instead of the cells: always all pieces of the list.
const all = (list, size) => { const places = Uint32Array.from({ length: list.length / size }, (_, i) => i * size); return [0, 1, 2].map(() => ({ list, at: () => places })); };

// The same numbers in every run.
function dice(seed) {
  let n = seed;
  return (from, to) => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return from + ((to - from) * n) / 2 ** 32;
  };
}

for (const code of ['KG18A', 'KJ13', 'KJ15', 'MR6', 'PY24', 'SP27']) {
  test(`${code}: people bump into the same walls, stand on the same floors and see past the same things as if all were asked`, () => {
    const { st, solids, world, kind } = built(code), every = Object.assign(new Solids(world), { pits: solids.pits });
    for (const e of solids.extras) every.extras.add({ ...e, cells: { walls: all(e.walls, 6), thin: all(e.thin, 6), floors: all(e.floors, 9) } });
    world.underground = kind === 'under';
    const roll = dice(st.id + 1), pieces = (from, x, z, r) => { const out = []; from.near(x, z, r, (...w) => out.push(w)); return out; };
    // Many of the places are close to a floor, and every second one is right beside a wall.
    const heights = [...solids.extras].flatMap((e) => Array.from({ length: e.floors.length / 9 }, (_, i) => e.floors[i * 9 + 2]));
    const walls = [...solids.extras].flatMap((e) => Array.from({ length: e.walls.length / 6 }, (_, i) => e.walls.subarray(i * 6, i * 6 + 6))), found = { near: 0, floor: 0, lid: 0, push: 0, between: 0, clear: 0, sweep: 0, over: 0 };
    for (let i = 0; i < 4000; i++) {
      const u = roll(-90, 90), v = roll(-25, 25), w = walls[Math.floor(roll(0, walls.length))], k = roll(0, 1), beside = i % 2;
      const x = beside ? w[0] + (w[2] - w[0]) * k + roll(-0.4, 0.4) : st.x + st.tx * u - st.tz * v, z = beside ? w[1] + (w[3] - w[1]) * k + roll(-0.4, 0.4) : st.z + st.tz * u + st.tx * v;
      const y = beside ? w[4] + roll(-1, 1) : heights[Math.floor(roll(0, heights.length))] + roll(-0.4, 2.2);
      const turn = roll(0, 2 * Math.PI), far = roll(0.05, i % 4 ? 5 : 40), to = [x + Math.cos(turn) * far, y + roll(-1.5, 1.5), z + Math.sin(turn) * far], at = `at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`;
      for (const r of [0.32, 5.5, 20]) {
        const near = pieces(solids, x, z, r);
        found.near += near.length;
        assert.deepEqual(near, pieces(every, x, z, r), `walls within ${r} m ${at}`);
      }
      const ask = { floor: [x, z, y], lid: [x, z, y], push: [x, z, 0.32, y + 0.45, y + 1.7], between: [x, y, z, ...to], clear: [x, y, z, ...to], sweep: [x, y, z, ...to, 0.3], over: [x, y, z, to[0], to[2], y - 1.4] };
      for (const [what, about] of Object.entries(ask)) {
        const got = solids[what](...about);
        assert.deepEqual(got, every[what](...about), `${what} ${at}`);
        if (what === 'push' ? got.hit : what === 'floor' || what === 'lid' || what === 'over' ? Number.isFinite(got) : got < 1) found[what]++;
      }
    }
    for (const [what, many] of Object.entries(found)) assert.ok(many > 100, `${what}: something was found only ${many} times, too few to say anything`);
  });
}
