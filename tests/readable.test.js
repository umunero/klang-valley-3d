// The boards over the platform doors say where the train goes. Whoever steps back from the doors can read them, at every station below
// ground with everything that is built there. Run: node --test tests/readable.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { DOOR, FLOOR, toWorld } from '../shared/station.js';

await import('./looks.js');
const { network, stations, world } = await import('./place.js'), { drawn } = await import('./drawn.js');

const EYES = 1.6, BACK = 4; // metres above the platform, and how far people step back
const USUAL = { rows: [2.68, 2.87, 3.06], off: 0.19 }; // places on the boards, above the platform. off: just behind their face, from the edge of the platform
const OWN = { KG18A: { rows: [2.4, 2.51, 2.62], off: 0.23 } }; // where a station has boards of its own over the doors

for (const st of network.stations.filter((q) => q.kind === 'under')) {
  const s = stations.list[st.id];
  if (s.style === 'KT') continue; // there no doors stand before the train, and the boards hang from the ceiling

  const code = Object.values(st.codes)[0], { rows, off } = OWN[code] ?? USUAL;

  test(`${code} ${st.name}: one can read the boards over the platform doors`, () => {
    const { around, seen } = drawn(st), hidden = [];
    let boards = 0;
    for (const [lv, p] of s.L.platforms.entries()) for (const [e, f] of [[0, p.a], [1, p.b]]) {
      if (p.edges[e] < 0) continue;
      const floor = (st.stacked ? st.ys[lv] : st.y) + FLOOR, k = e ? -1 : 1, at = (u, away) => toWorld(st, u, f(u) + k * away);
      const free = (u, away) => { const [x, z] = at(u, away); return !world.solids.push(x, z, 0.32, floor + 0.45, floor + 1.75).hit; };
      const board = (u, h) => { const a = at(u, 0.3), b = at(u, off); return seen(a[0], floor + h, a[1], b[0], floor + h, b[1])?.what === 'a sign'; };
      let one = null;
      const over = () => {
        if (one && one.not / one.all > 0.15) hidden.push(`platform ${lv}, side ${e}, at ${((one.from + one.to) / 2).toFixed(1)}: ${Math.round((one.not / one.all) * 100)} %`);
        one = null;
      };
      for (let u = -s.L.long; u <= s.L.long; u += 0.2) {
        const [x, z] = at(u, 2);
        around({ x, y: floor + 2, z }, 4);
        if (!board(u, rows[1])) { over(); continue; }
        if (!one) { one = { from: u, to: u, all: 0, not: 0 }; boards++; }
        one.to = u;
        let away = 0.8;
        while (away < BACK && free(u, away + 0.2)) away += 0.2;
        const eye = at(u, away), to = at(u, off);
        for (const h of rows) {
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

// The boards of the ways on foot between two stations: each of them is for people who walk towards it. Somewhere in the last 8 m
// before it they can read it.
for (const passage of new Set(stations.passages.values())) {
  const [low, high] = passage.stations;
  if (!high) continue; // the station hangs up its boards itself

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

  test(`${low.name}, the way on foot: a board over a door is no higher than its frame`, () => {
    const over = passage.signs.filter((s) => s.strip);
    assert.ok(over.length >= 2, `${over.length} boards`);
    for (const s of over) assert.ok(s.low - s.floor > DOOR + 0.02 && s.top - s.floor < s.strip - 0.02, `${s.part}: from ${(s.low - s.floor).toFixed(2)} to ${(s.top - s.floor).toFixed(2)}, the frame from ${DOOR} to ${s.strip}`);
  });
}
