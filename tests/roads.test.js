// The roads of the tab "Traffic": the lists are complete, the courses lie where they should, and the simulated day is what docs/roads.md says.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { WORLD } from '../shared/geo.js';
import { readRoads } from '../src/roads/courses.js';
import { END, EVENING, MORNING, RUSH, START, extra, jamMinutes, placeOf, slowness, stepOf, weightOf } from '../src/roads/day.js';
import { LISTS, OLD, ROADS } from '../src/roads/lists.js';

const text = fs.readFileSync(new URL('../public/roads.txt', import.meta.url), 'utf8');
const courses = readRoads(text), jams = ROADS.filter((r) => r.jams);
const pieces = (c) => Array.from({ length: c.x.length - 1 }, (_, i) => [c.x[i], c.z[i], c.x[i + 1], c.z[i + 1]]);
const long = ([ax, az, bx, bz]) => Math.hypot(bx - ax, bz - az);
const minutes = Array.from({ length: 1440 }, (_, m) => m + 0.5);

// Metres from a place to a piece of road
function away(x, z, [ax, az, bx, bz]) {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
}

test('every road is named by a list that has a link', () => {
  const used = new Set();
  for (const { id, name, jams: a = [], crashes: b = [], minutes: measured } of ROADS) {
    assert.ok(name && a.length + b.length, `${id}: no name or no list`);
    for (const l of [...a, ...b]) assert.ok(LISTS[l], `${id}: list ${l} is not known`);
    assert.equal(new Set([...a, ...b]).size, a.length + b.length, `${id}: a list twice`);
    if (measured) assert.ok(a.includes('u24'), `${id}: only University UPM measured minutes`);
    for (const l of [...a, ...b]) used.add(l);
  }
  assert.equal(new Set(ROADS.map((r) => r.id)).size, ROADS.length);
  for (const [id, [name, link]] of Object.entries(LISTS)) {
    assert.ok(used.has(id), `list ${id} is not used`);
    assert.ok(name && new URL(link).protocol === 'https:', id);
  }
  for (const id of OLD) assert.ok(LISTS[id]);
});

test('every road has its course in public/roads.txt, and nothing else is there', () => {
  assert.deepEqual([...courses.keys()].sort(), ROADS.filter((r) => !r.spot).map((r) => r.id).sort(), 'run npm run data:roads');
  assert.ok(text.includes('OpenStreetMap contributors'));
  assert.ok(text.length < 60000, `${text.length} letters`);
  for (const { id, spot } of ROADS) {
    if (spot) assert.ok(spot[0] > WORLD.x0 && spot[0] < WORLD.x1 && spot[1] > WORLD.z0 && spot[1] < WORLD.z1, id);
  }
  for (const [id, list] of courses) {
    let all = 0;
    for (const c of list) {
      assert.ok(c.x.length > 1 && c.x.length === c.z.length, id);
      for (let i = 0; i < c.x.length; i++) assert.ok(c.x[i] >= WORLD.x0 && c.x[i] <= WORLD.x1 && c.z[i] >= WORLD.z0 && c.z[i] <= WORLD.z1, `${id} leaves the map`);
      for (const p of pieces(c)) {
        assert.ok(long(p) > 0 && long(p) < 5000, `${id}: a piece of ${Math.round(long(p))} m`);
        all += long(p);
      }
    }
    assert.ok(all > 1000 && all < 90000, `${id}: ${Math.round(all)} m`);
  }
});

test('the courses run with the traffic: the other direction is at the right', () => {
  let right = 0, left = 0;
  for (const list of courses.values()) {
    const all = list.flatMap(pieces).filter((p) => long(p) > 1);
    for (const p of all) {
      const [ax, az, bx, bz] = p, x = (ax + bx) / 2, z = (az + bz) / 2, dx = (bx - ax) / long(p), dz = (bz - az) / long(p);
      let near = 60, side = 0;
      for (const q of all) {
        const against = (dx * (q[2] - q[0]) + dz * (q[3] - q[1])) / long(q) < -0.9, d = away(x, z, q);
        if (!against || d > near || d < 6) continue; // closer than 6 m: a road without a middle strip, both directions on one line
        near = d;
        side = (q[0] - x) * -dz + (q[1] - z) * dx;
      }
      if (side > 0) right += long(p);
      if (side < 0) left += long(p);
    }
  }
  assert.ok(right > 300000, `${Math.round(right / 1000)} km compared`);
  assert.ok(left < right * 0.03, `${Math.round(left / 1000)} km the wrong way, ${Math.round(right / 1000)} km right`);
});

test('jams begin on the road', () => {
  for (const { id, from = [] } of jams) {
    const all = courses.get(id).flatMap(pieces);
    for (const place of from) {
      for (let i = 0; i < place.length; i += 2) {
        const d = Math.min(...all.map((p) => away(place[i], place[i + 1], p)));
        assert.ok(d < 120, `${id}: ${place[i]}, ${place[i + 1]} lies ${Math.round(d)} m beside the road`);
      }
    }
  }
});

test('a jam grows from the places where it begins', () => {
  for (const road of jams) {
    if (!road.from) {
      assert.equal(placeOf(road, 9000, 0, 0), 1);
      continue;
    }
    const [x, z] = road.from[0];
    assert.equal(placeOf(road, 9000, x, z), 1, road.id);
    assert.ok(placeOf(road, 9000, x + 60000, z) > 0.3 && placeOf(road, 9000, x + 60000, z) < 0.4);
  }
  const road = { from: [[0, 0]] }, at = [0, 500, 1000, 2000, 4000].map((d) => placeOf(road, 10000, d, 0));
  assert.deepEqual(at, [...at].sort((a, b) => b - a));
  assert.equal(placeOf({ from: [[0, 0, 1000, 0]] }, 10000, 700, 0), 1, 'all along a stretch');
});

test('the day has the two rush hours of TomTom and a free night', () => {
  const average = ([a, b]) => minutes.filter((m) => m > a && m < b).reduce((sum, m) => sum + extra(m), 0) / (b - a);
  assert.ok(Math.abs(average(RUSH.morning) - MORNING) < 0.01, `morning ${average(RUSH.morning)}`);
  assert.ok(Math.abs(average(RUSH.evening) - EVENING) < 0.01, `evening ${average(RUSH.evening)}`);
  assert.ok(extra(13 * 60) < MORNING * 0.75 && extra(13 * 60) > 0.2);
  for (const m of minutes) {
    if (m < START || m > END) assert.equal(extra(m), 0);
    assert.ok(extra(m) >= 0 && extra(m) < 1.3 && Math.abs(extra(m + 1) - extra(m)) < 0.03, `${m}: ${extra(m)}`);
  }
});

test('each road is jammed for as many minutes a day as it should be', () => {
  const measured = jams.filter((r) => r.minutes), others = jams.filter((r) => !r.minutes);
  assert.deepEqual(measured.map((r) => r.minutes), [352, 288, 234, 224]);
  const least = Math.min(...measured.map((r) => r.minutes));
  for (const road of jams) {
    const n = minutes.filter((m) => stepOf(slowness(m, weightOf(road))) >= 2).length;
    assert.ok(Math.abs(n - jamMinutes(road)) <= 2, `${road.id}: ${n} minutes, not ${jamMinutes(road)}`);
    // A road that is named for jams is not better than the average of the city.
    assert.ok(weightOf(road) >= 1 && weightOf(road) < 1.6, `${road.id}: ${weightOf(road)}`);
  }
  for (const road of others) assert.ok(jamMinutes(road) < least, `${road.id}: a guess is not longer than what was measured`);
  assert.deepEqual(jams.map(jamMinutes), jams.map(jamMinutes).sort((a, b) => b - a), 'the longest jam comes first in the list');
  assert.ok(ROADS.slice(0, jams.length).every((r) => r.jams));
});

test('slower means redder', () => {
  assert.deepEqual([1, 1.29, 1.3, 1.79, 1.8, 2.29, 2.3, 4].map(stepOf), [0, 0, 1, 1, 2, 2, 3, 3]);
});
