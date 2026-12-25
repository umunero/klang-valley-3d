// The boards over the platform doors say where the train goes. Whoever steps back from the doors can read them, at every station below
// ground with everything that is built there. Run: node --test tests/readable.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, toWorld } from '../shared/station.js';

await import('./looks.js');
const { by, network, stations, world } = await import('./place.js'), { drawn } = await import('./drawn.js'), { painted } = await import('./built.js');

const EYES = 1.6, BACK = 4, ROWS = [2.68, 2.87, 3.06], OFF = 0.19; // metres above the platform, the last three on the boards. OFF: just behind their face

for (const st of network.stations.filter((q) => q.kind === 'under')) {
  const s = stations.list[st.id];
  if (s.style === 'KT') continue; // there no doors stand before the train, and the boards hang from the ceiling

  test(`${Object.values(st.codes)[0]} ${st.name}: one can read the boards over the platform doors`, () => {
    const { around, seen } = drawn(st), hidden = [];
    let boards = 0;
    for (const [lv, p] of s.L.platforms.entries()) for (const [e, f] of [[0, p.a], [1, p.b]]) {
      if (p.edges[e] < 0) continue;
      const floor = (st.stacked ? st.ys[lv] : st.y) + FLOOR, k = e ? -1 : 1, at = (u, away) => toWorld(st, u, f(u) + k * away);
      const free = (u, away) => { const [x, z] = at(u, away); return !world.solids.push(x, z, 0.32, floor + 0.45, floor + 1.75).hit; };
      const board = (u, h) => { const a = at(u, 0.3), b = at(u, OFF); return seen(a[0], floor + h, a[1], b[0], floor + h, b[1])?.what === 'a sign'; };
      let one = null;
      const over = () => {
        if (one && one.not / one.all > 0.15) hidden.push(`platform ${lv}, side ${e}, at ${((one.from + one.to) / 2).toFixed(1)}: ${Math.round((one.not / one.all) * 100)} %`);
        one = null;
      };
      for (let u = -s.L.long; u <= s.L.long; u += 0.2) {
        const [x, z] = at(u, 2);
        around({ x, y: floor + 2, z }, 4);
        if (!board(u, ROWS[1])) { over(); continue; }
        if (!one) { one = { from: u, to: u, all: 0, not: 0 }; boards++; }
        one.to = u;
        let away = 0.8;
        while (away < BACK && free(u, away + 0.2)) away += 0.2;
        const eye = at(u, away), to = at(u, OFF);
        for (const h of ROWS) {
          one.all++;
          const hit = seen(eye[0], floor + EYES, eye[1], to[0], floor + h, to[1]);
          if (hit?.what !== 'a sign' || hit.at < 0.95) one.not++;
        }
      }
      over();
    }
    assert.ok(boards > 5, `${boards} boards`);
    assert.deepEqual(hidden, []);
  });
}

// The stairs of a ticket hall of its own lead down to the platform. Deeper than its ceiling they would hang into its room.
for (const code of ['KG21', 'KG20', 'KG18A', 'PY23', 'KJ10']) {
  test(`${code}: the stairs of the ticket hall end above the ceiling of the platform below`, () => {
    const st = by(code), s = stations.list[st.id], { hall } = s.own.file;
    stations.need(s);
    const sides = painted(s, 0x9a9fa3).map(([, y]) => y), low = Math.min(...sides), ceiling = FLOOR + 3.88 + (st.stacked ? Math.max(...st.ys) - st.y : 0);
    assert.ok(sides.length > 8 && Math.max(...sides) > hall.y - 0.01, `${sides.length} corners of their sides`);
    assert.ok(low > ceiling - 0.01, `they end at ${low.toFixed(2)}, and the ceiling is at ${ceiling.toFixed(2)}`);
    assert.ok(hall.y - low > 2.5, `they are only ${(hall.y - low).toFixed(2)} m deep`); // 1.8 m down the game goes on to the platform
  });
}

// The boards of the ways on foot between two stations: each of them is for people who walk towards it. Somewhere in the last 8 m
// before it they can read it.
for (const passage of new Set(stations.passages.values())) {
  const [low, high] = passage.stations;

  test(`${low.name}, the way on foot: every board can be read by those who walk towards it`, () => {
    const { around, seen } = drawn(low, high), hidden = [];
    for (const s of passage.signs) {
      const { tx, tz } = passage.frames[s.f], [a, b] = s.face, dx = tx * a - tz * b, dz = tz * a + tx * b, [x, z] = toWorld(passage.frames[s.f], s.u, s.v), y = (s.low + s.top) / 2;
      around({ x, y, z }, 9);
      let read = false;
      for (let far = 1; far <= 8 && !read; far += 0.5) {
        const [ex, ez] = [x - dx * far, z - dz * far];
        for (const p of passage.parts) {
          const floor = passage.floor(p, ex, ez);
          if (Math.abs(floor - s.floor) > 5 || passage.part(ex, floor, ez) !== p) continue;
          const hit = seen(ex, floor + EYES, ez, x - dx * 0.05, y, z - dz * 0.05);
          read ||= hit?.what === 'a sign' && hit.at * far > far - 0.12;
        }
      }
      if (!read) hidden.push(`${s.part}, at ${s.u.toFixed(1)}, ${s.v.toFixed(1)}: ${s.show.join(' ')}`);
    }
    assert.ok(passage.signs.length > 20, `${passage.signs.length} boards`);
    assert.deepEqual(hidden, []);
  });
}
