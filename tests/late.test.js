// Places whose files come later than the city, see src/transit/late.js: the usual look until then, nobody sees the change, and
// afterwards the station is as if the file had been there from the start.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { know } from '../src/stations/index.js';
import { built, painted } from './built.js';
import { around, openings } from './entrances.js';

const WALL = 0x123456, SEAT = 0x654321, FAR = 1e6; // so far away that no other station is built there
const soon = () => new Promise((r) => setTimeout(r));

// PY20 with a file that is still on its way. load: what the file is asked with.
let count = 0;
function late(load) {
  const code = `late${count++}`;
  return built('PY20', (st) => {
    st.codes = { ...st.codes, late: code };
    know({ id: code, x: st.x, z: st.z, r: 100 }, { codes: [code] }).load = load;
  });
}
const FILE = { id: 'late', x: 0, z: 0, r: 100, room: {}, colors: { PY20: { wall: WALL, seat: SEAT } } };

test('a jump in the dark waits for the file, and then all of it counts', async () => {
  const s = late(async () => ({ ...FILE, hall: { rooms: [[-400, 400, -10, 10]] } })), usual = s.r, { rooms } = s;
  assert.equal(painted(s, WALL).length, 0, 'the usual look before');
  await s.all.late.near(s.x, s.z, 5000);
  assert.equal(s.all.late.list.length, 0, 'nothing is waiting any more');
  assert.equal(s.own.file.id, 'late');
  assert.ok(!s.outer && !s.inner, 'what was built has gone, so that it is built anew');
  assert.ok(usual < 400 && s.r >= 400, `its circle holds the rooms of the file: ${s.r} m, before ${usual} m`);
  assert.notEqual(s.rooms, rooms, 'and what one walks through is worked out anew');
});

test('its colours are there too, as if the file had been there from the start', async () => {
  const s = late(async () => FILE);
  await s.all.late.near(s.x, s.z, 5000);
  s.all.need(s);
  assert.ok(painted(s, WALL).length > 0, 'walls');
  assert.ok(painted(s, SEAT).length > 0, 'seats');
});

test('a station that is built does not change while somebody is there, only after they have left', async () => {
  const s = late(async () => FILE), { all } = s;
  all.late.update(s.x, s.z);
  await soon();
  assert.ok(all.late.list[0].file, 'the file has come');
  all.late.update(s.x, s.z);
  assert.ok(s.outer && s.own?.file.id !== 'late', 'but the station stays as it is');
  for (let i = 0; i < 2; i++) all.update(s.x + FAR, s.z); // the first one takes the station away
  assert.equal(s.own.file.id, 'late');
  assert.equal(all.late.list.length, 0);
});

test('where the stairs from the street come with the file they are closed until then, and there at once when it comes', async () => {
  const { default: real } = await import('../src/stations/bukitbintang.js'), code = `late${count++}`;
  const s = built('KG18A', (st) => {
    st.codes = { ...st.codes, late: code };
    know({ id: code, x: st.x, z: st.z, r: 100 }, { codes: [code] }).load = async () => ({ ...real, id: code });
  });
  const { all, solids, exits, passage } = s, at = (e, x, z) => [e.x + Math.cos(e.a) * x - Math.sin(e.a) * z, e.z + Math.sin(e.a) * x + Math.cos(e.a) * z];
  // From the floor of the glass houses half a metre down all their stairs and escalators.
  const free = () => exits.flatMap((e) => openings(e).map(({ x0, z0, z1 }) => solids.sweep(...[around(e).x0 - 0.8, x0 + 0.5].flatMap((x) => { const [a, b] = at(e, x, (z0 + z1) / 2); return [a, e.y + 1, b]; }), 0.3) === 1));
  all.need(s);
  assert.deepEqual([...new Set(free())], [false], 'closed, or people would fall in');
  all.update(s.x, s.z);
  await soon();
  assert.ok(s.away < 0 && s.own?.file.id !== code);
  all.update(s.x, s.z);
  assert.equal(s.own.file.id, code, 'although somebody is there');
  assert.ok(s.inner.ready, 'nobody falls through a floor that is not there yet');
  assert.deepEqual([...new Set(free())], [true]);
  assert.ok(exits.length === 5 && passage.plan.climbs.flat().length === 6);
});

test('without a network the usual look stays, and the file is not asked for all the time', async () => {
  let asked = 0;
  const s = late(async () => {
    asked++;
    throw new Error('no network');
  });
  for (let i = 0; i < 3; i++) await s.all.late.near(s.x, s.z, 5000);
  for (let i = 0; i < 3; i++) s.all.late.update(s.x, s.z);
  await soon();
  assert.equal(asked, 1);
  assert.ok(s.outer && s.inner && s.all.late.list.length === 1, 'the station is still there, and the file still wanted');
});

test('a slow network does not hold up a jump for longer than it may', async () => {
  let come;
  const s = late(() => new Promise((done) => (come = done))), from = performance.now();
  await s.all.late.near(s.x, s.z, 50);
  assert.ok(performance.now() - from < 2000);
  assert.ok(s.outer && s.own?.file.id !== 'late');
  come(FILE);
  await soon();
  s.all.late.update(s.x, s.z);
  assert.ok(s.own?.file.id !== 'late', 'too late for this visit');
});

test('who goes down before the file of a station is there comes to its platform', async () => {
  const { by, stations } = await import('./place.js'), { play } = await import('./walker.js');
  for (const code of ['KG15', 'KG16', 'KG17', 'KG22']) {
    const s = stations.list[by(code).id], [e] = s.exits, game = play({ x: e.x, y: e.y - 3, z: e.z });
    assert.ok(s.passage && !s.own?.file.hall, `${code} has a way on foot, but its hall is not there yet`);
    await game.travel.goDown(s, 0);
    assert.ok(game.travel.room === s && s.lifts.some((l) => Math.abs(s.st.y + l.y - game.player.y) < 0.1), `${code}: ${(game.player.y - s.st.y).toFixed(1)} m above the rails`);
  }
});
