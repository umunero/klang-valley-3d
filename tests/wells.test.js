// The stairs down from a ticket hall of its own (src/stations/hall.js) to the platforms: they do not hang into the room of the platform,
// and nobody gets out of them before the picture is dark and the game goes on below. Run: node --test tests/wells.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, toWorld } from '../shared/station.js';
import { Player } from '../src/life/player.js';

await import('./looks.js');
const { by, stations, world } = await import('./place.js'), { painted } = await import('./built.js'), { drawn } = await import('./drawn.js');
const DARK = 0.42, TURN = 1.8; // seconds until the picture is dark (Game.fade), and so many metres down that begins

const CLOSED = ['KG21', 'KG20', 'PY23']; // a black floor of their own lies over the stairs, issue 55: with that done, empty this list
for (const code of ['KG21', 'KG20', 'PY23', 'KJ10']) { // in the hall of Bukit Bintang one walks on down to the platforms
  const st = by(code), s = stations.list[st.id], { hall } = s.own.file;
  stations.need(s);
  const sides = painted(s, 0x9a9fa3).map(([, y]) => y), low = Math.min(...sides);

  test(`${code}: the stairs of the ticket hall end above the ceiling of the platform below`, () => {
    const ceiling = FLOOR + 3.88 + (st.stacked ? Math.max(...st.ys) - st.y : 0);
    assert.ok(sides.length > 8 && Math.max(...sides) > hall.y - 0.01, `${sides.length} corners of their sides`);
    assert.ok(low > ceiling - 0.01, `they end at ${low.toFixed(2)}, and the ceiling is at ${ceiling.toFixed(2)}`);
  });

  if (!CLOSED.includes(code)) {
    test(`${code}: the hole in the floor of the hall is as long as these stairs`, () => {
      const { around, seen } = drawn(st), F = st.y + hall.y, long = (hall.y - low) * 1.6, wrong = [];
      for (const { at: [u, v], dir: [du, dv] } of hall.wells) for (const aside of [-1, 0, 1]) for (const [along, closed] of [[-0.2, true], [long - 0.3, false], [long + 0.4, true]]) {
        const [x, z] = toWorld(st, u + du * along - dv * aside, v + dv * along + du * aside);
        around({ x, y: F, z }, 3);
        const hit = seen(x, F + 0.5, z, x, F - 0.5, z);
        if (closed ? !hit : hit) wrong.push(`${aside} m aside, ${along.toFixed(1)} m along: ${hit ? 'closed' : 'open'}`);
      }
      assert.deepEqual(wrong, []);
    });

    test(`${code}: from the hall one sees the steps, not a floor over them`, () => {
      const { around, seen } = drawn(st), closed = [], F = st.y + hall.y;
      for (const { at: [u, v], dir: [du, dv] } of hall.wells) for (const aside of [-0.8, 0.8]) for (const along of [2.6, 3.4, 4.2]) {
        const at = (a) => toWorld(st, u + du * a - dv * aside, v + dv * a + du * aside), [x, z] = at(-1), [ex, ez] = at(along);
        around({ x, y: F, z }, 6);
        const down = along / 1.6 + 0.3; // to a place just below the steps
        const hit = seen(x, F + 1.6, z, ex, F - down, ez), y = F + 1.6 - (hit?.at ?? 1) * (1.6 + down);
        if (!(y < F - 0.2)) closed.push(`${aside} m aside, ${along} m along: closed ${(y - F).toFixed(2)} m from the floor`);
      }
      assert.deepEqual(closed, []);
    });
  }

  test(`${code}: who runs and jumps down these stairs is still on them when the picture is dark`, () => {
    const out = [];
    let tries = 0;
    for (const { at: [u, v], dir: [du, dv] } of hall.wells) for (const aside of [-1.1, -0.6, 0, 0.6, 1.1]) for (const slant of [-0.6, 0, 0.6]) for (const run of [true, false]) for (const from of [null, -0.3, 0.5, 1.2, 2, 2.8]) {
      const at = (a) => toWorld(st, u + du * a - dv * aside, v + dv * a + du * aside), [x, z] = at(-3), [ex, ez] = at(9), dt = 1 / 30;
      const player = Object.assign(Object.create(Player.prototype), { vx: 0, vy: 0, vz: 0, turn: 0, step: 0, stride: 0, sit: 0, air: 0 });
      player.place(x, st.y + hall.y, z, 0);
      const along = () => ((player.x - st.x) * st.tx + (player.z - st.z) * st.tz - u) * du + ((player.z - st.z) * st.tx - (player.x - st.x) * st.tz - v) * dv;
      let jumped = false, dark = 0;
      for (let t = 0; t < 6 && dark < DARK; t += dt) {
        const jump = from !== null && !jumped && along() >= from;
        jumped ||= jump;
        player.walk(dt, { x: 0, y: dark ? 0 : 1 }, Math.atan2(x - ex, z - ez) + (along() > 1 ? slant : 0), { run, jump, solids: world.solids });
        if (dark || player.y - st.y < hall.y - TURN) dark += dt;
      }
      tries++;
      const how = `${run ? 'running' : 'walking'}, ${aside} m aside, turned by ${slant}, ${from === null ? 'no jump' : `jump at ${from}`}: ${along().toFixed(1)} m along`;
      const jumpedOver = !dark && slant && Math.abs(player.y - st.y - hall.y) < 0.1; // over the railing, back into the hall
      if (!dark && !jumpedOver) out.push(`${how}, never got down`);
      else if (dark && player.y - st.y < low - 0.05) out.push(`${how}, ${(player.y - st.y).toFixed(1)} m above the rails, the stairs end at ${low.toFixed(1)}`);
    }
    assert.ok(tries >= 60, `${tries} tries`);
    assert.equal(out.length, 0, `${out.length} of ${tries}, such as ${out.slice(0, 3).join(' | ')}`);
  });
}
