// The doors of the ticket halls that lead to a mall (shared/doors.js): a trip to a place behind one ends there, in the lesson, in the words and in
// the city. Somebody walks each of these ways from every platform, led by the guide, between the real walls of the map and of the bridges.
// Run: node --test tests/malls.test.js

import './looks.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { DOMMatrix } from '@napi-rs/canvas';
import { DOORS, behind, doorName, mallDoors } from '../shared/doors.js';
import { TILE, tileKey } from '../shared/geo.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { SITES } from '../shared/stations.js';
import abdullahhukum from '../src/stations/abdullahhukum.js';
import bandarutama from '../src/stations/bandarutama.js';
import bukitbintang from '../src/stations/bukitbintang.js';
import cochrane from '../src/stations/cochrane.js';
import { Streets } from '../src/stations/index.js';
import klcc from '../src/stations/klcc.js';
import { lesson } from '../src/transit/lesson.js';
import { Search } from '../src/ui/finder.js';
import { makeTile } from '../src/world/make.js';
import { beyond, decode } from '../src/world/tile.js';
import { city } from './hallwalk.js';

globalThis.DOMMatrix ??= DOMMatrix; // the ground of a tile is painted with it

const files = { bukitbintang, abdullahhukum, bandarutama, cochrane, klcc };
const { terrain, network, planner, world, stations, by, start } = city(...Object.values(files));
const streets = new Streets(stations), all = DOORS.map((d) => { const s = by(d.code); return { s, ...mallDoors(s.st).find((q) => q.name === d.name) }; });

// The streets around a station with everything on them, as on a strong device.
const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url)), packs = new Set(JSON.parse(data('ground.json')).files);
function streetsAt(...places) {
  for (const { x, z } of places) for (const dx of [-60, 60]) for (const dz of [-60, 60]) {
    const tx = Math.floor((x + dx) / TILE), tz = Math.floor((z + dz) / TILE), key = tileKey(tx, tz);
    if (world.tiles.has(key)) continue;
    const tile = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, packs)}.bin`), tx, tz))), tx, tz);
    tile.beyond = beyond([], tile);
    const steps = makeTile(tile, { detail: 2, paint: 64, trees: 1 }, terrain);
    let at;
    do at = steps.next(); while (!at.done);
    world.tiles.set(key, { key, tx, tz, ox: tile.ox, oz: tile.oz, ...at.value });
  }
  world.nearTiles = () => [...world.tiles.values()];
  for (const { x, z } of places) streets.update(x, z);
}

const on = (platform) => (s) => stations.standAt({ station: s.st, edge: s.edges.find((e) => e.platform === platform) }, 12);
const routeTo = (s, place, more) => planner.routes({ station: s.st.id, platform: true }, { x: place.x, z: place.z, name: place.name }, more)[0];

// Walks where the guide points until it says that they are there. Gives what it said and how long it took.
async function led(s, door, place, platform, from = null) {
  const game = Object.assign(start(s), { trains: { standing: () => null, near: () => false } }), { player, travel, guide } = game, said = [], dt = 1 / 30;
  if (s.kind === 'under') travel.placeBelow(s, platform);
  else {
    const p = from ?? on(platform)(s);
    player.place(p.x, p.y, p.z);
    travel.at = null;
  }
  travel.update(dt, {});
  guide.start(routeTo(s, place), { whole: true });
  const [{ to }] = guide.route.legs;
  let best = Infinity, still = 0, last = '';
  for (let seconds = 0; seconds < 600; seconds += dt) {
    travel.update(dt, {});
    await null;
    travel.hall.look = -Infinity; // here a second takes no time
    guide.update(dt);
    if (said.at(-1) !== guide.text) said.push(guide.text);
    if (guide.done) return { game, said, seconds, to };
    const { target } = guide, here = `${s.name}, platform ${platform}, to ${place.name}: at ${player.x.toFixed(1)}, ${player.y.toFixed(1)}, ${player.z.toFixed(1)}, "${guide.text}"`;
    assert.ok(target, `the guide has no point, ${here}`);
    assert.equal(guide.route.legs[0].to.door, door.i, `the guide gave up the bridge, ${here}`);
    const spot = `${target.x.toFixed(1)}, ${target.z.toFixed(1)}`, d = Math.hypot(target.x - player.x, target.z - player.z);
    if (spot !== last || d < best - 0.02) [best, still] = [d, 0];
    else if (++still > 120) assert.fail(`stuck, ${here}, on the way to ${spot}, ${target.y?.toFixed(1)}`);
    last = spot;
    player.walk(dt, { x: 0, y: 0.5 }, Math.atan2(player.x - target.x, player.z - target.z), { solids: world.solids });
  }
  return assert.fail(`${s.name} to ${place.name}: no end`);
}

test('all places of issue 35 stand in the list', () => {
  const names = DOORS.flatMap((d) => d.places.map((p) => `${d.code} ${p.name}`));
  for (const want of ['MR6 Lot 10', 'MR6 Sungei Wang Plaza', 'KJ17 Mid Valley Megamall', 'KJ17 KL Eco City', 'KG09 1 Utama', 'KG09 1 Powerhouse', 'KG21 MyTOWN', 'KJ10 Suria KLCC', 'KJ10 Avenue K']) assert.ok(names.includes(want), want);
});

test('each bridge begins at a door of the hall and lies on the footways of the list of places', () => {
  for (const { s, u, side, way, name } of all.filter((d) => d.way && !d.at)) {
    assert.ok(s.own.file.doors.some((d) => d.u === u && d.side === side), `${name}: no such door`);
    const site = SITES.find((q) => q.codes.includes(Object.values(s.st.codes)[0])), lines = site.links;
    const off = ([x, z, up]) => Math.min(...lines.flatMap((line) => line.slice(1).map((b, i) => {
      const a = line[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) + Math.abs(a[2] + (b[2] - a[2]) * t - up);
    })));
    // The last piece to Sungei Wang is a footway of the map itself.
    for (const p of way.slice(0, name === 'Sungei Wang' ? -2 : undefined)) assert.ok(off(p) < 0.35, `${name}: ${p} is ${off(p).toFixed(2)} m off`);
  }
});

test('a trip to a place behind a door ends at that door, by train and from the platform', () => {
  const far = network.stations.find((q) => Object.values(q.codes).includes('SP28'));
  for (const door of all) for (const place of door.places) {
    const { s } = door, end = { x: place.x, z: place.z, name: place.name };
    const [route] = planner.routes({ station: s.st.id, platform: true }, end), leg = route.legs.at(-1);
    assert.equal(route.legs.length, 1, place.name);
    assert.deepEqual([leg.part, leg.to.door, leg.to.station], ['out', door.i, s.st.id], place.name);
    assert.ok(Math.hypot(leg.to.x - door.x, leg.to.z - door.z) < 0.01);
    const trips = planner.routes({ station: far.id }, end, { trains: true, max: 9 }).filter((r) => r.legs.findLast((g) => g.kind === 'ride').stations.at(-1) === s.st.id);
    assert.ok(trips.length, `no train to ${place.name}`);
    for (const r of trips) {
      assert.equal(r.legs.at(-1).to.door, door.i, place.name);
      const { steps } = lesson(network, r), step = steps.at(-1);
      assert.equal(step.door, door.i);
      assert.match(step.text.join(' '), new RegExp(`${doorName(door)}.*ticket hall`), place.name);
      if (place.on) assert.match(step.text.join(' '), new RegExp(`through ${place.on}`));
    }
  }
});

test('to other places the exits to the street stay as they were', () => {
  for (const door of all) {
    const st = door.s.st, end = { x: st.x + 900, z: st.z + 900, name: 'Somewhere' };
    if (!mallDoors(st).some((d) => behind(d, end))) {
      const [route] = planner.routes({ station: st.id, platform: true }, end);
      assert.ok(route.legs.every((g) => g.to?.door === undefined));
    }
  }
});

for (const door of all) {
  test(`${door.s.name}: the guide leads from every platform by ${doorName(door)}`, async () => {
    const { s } = door;
    streetsAt(s.st, door);
    for (const place of door.places) for (const platform of s.L.platforms.keys()) {
      const { game: { player, asked }, said, seconds, to } = await led(s, door, place, platform);
      assert.ok(Math.hypot(player.x - door.x, player.z - door.z) < 2.6, 'at the door of the mall');
      assert.equal(asked.length, 0, 'no menu');
      assert.ok(said.some((t) => t.includes(doorName(door))), said.join(' | '));
      assert.match(said.at(-1), new RegExp(place.name));
      const planned = planner.byDoor(s.st, place).seconds;
      if (process.env.SHOW) console.log(s.name, platform, place.name, Math.round(seconds), 'planned', Math.round(planned), to.name, said);
      assert.ok(seconds < 600 && planned > 20);
    }
  });
}

test('who has taken the wrong bridge is led back through the hall to the right one', async () => {
  for (const door of all) for (const other of all) {
    if (door.at || other === door || other.s !== door.s) continue;
    const [x, z, up] = other.way.at(-1), { game: { player } } = await led(door.s, door, door.places[0], 0, { x, z, y: terrain.at(x, z) + up });
    assert.ok(Math.hypot(player.x - door.x, player.z - door.z) < 2.6);
  }
});

test('who is down in the street gets a way through the street', () => {
  for (const door of all) {
    if (door.at) continue;
    const { s } = door, [place] = door.places, game = start(s), [e] = s.exits, { guide } = game;
    game.player.place(e.sx, terrain.at(e.sx, e.sz), e.sz);
    guide.start(routeTo(s, place), { whole: true });
    guide.update(1 / 30);
    assert.equal(guide.leg.part, 'street', guide.text);
    assert.equal(guide.text, `Walk to ${place.name}`);
  }
});

test('the search knows the places behind the doors by their names', () => {
  const search = new Search([]);
  for (const door of all) for (const place of door.places) {
    const [found] = search.find(place.name, null);
    assert.ok(found && behind(door, found), place.name);
  }
  assert.equal(search.find('mid valley', null)[0].name, 'Mid Valley Megamall');
});

test('the right row of the exit sign has a class of its own', () => {
  const read = (path) => fs.readFileSync(new URL(`../src/ui/${path}`, import.meta.url), 'utf8');
  assert.match(read('practice.js'), /classList\.add\('kv-found'\)/);
  assert.doesNotMatch(read('ui.css'), /\.kv-found/, 'with the class of a panel of the game the row jumped to the top of the screen');
});
