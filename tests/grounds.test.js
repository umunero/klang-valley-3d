// Hospitals, schools, places of worship and public halls are no rows of shops, and real shops stay what they are (shared/grounds.js): small made-up tiles for each
// part of the rule, then places of the real map. Run: node --test tests/grounds.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { settle } from '../shared/grounds.js';
import { AREA, PLACES, STYLE } from '../shared/kinds.js';
import { tileAt } from './map.js';
import { network } from './place.js';

const { house, shop, civic, worship } = STYLE, NAME = Object.fromEntries(Object.entries(STYLE).map(([k, v]) => [v, k]));
const box = (x, z, w, d) => [x, z, x + w, z, x + w, z + d, x, z + d];
const comb = (x, z) => [x, z, x + 40, z, x + 40, z + 30, x + 30, z + 30, x + 30, z + 12, x + 10, z + 12, x + 10, z + 30, x, z + 30]; // 8 corners, 880 square metres
const SITE = box(0, 0, 100, 100);

// What the buildings of a made-up tile are after the rule. A building: [outline, height, style], a name: [kind, name, x, z].
function look(buildings, { grounds = [], names = [] } = {}) {
  const tile = {
    ox: 0, oz: 0,
    names: names.map(([, name]) => name),
    places: names.flatMap(([kind, , x, z], i) => [PLACES.indexOf(kind), i, x * 10, z * 10]),
    areas: grounds.map((r) => ({ kind: AREA.civic, rings: [Float32Array.from(r)] })),
    buildings: buildings.map(([r, h = 8, style = shop]) => ({ style, h, min: 0, pitched: false, rings: [Float32Array.from(r)] })),
  };
  settle(tile);
  return tile.buildings;
}
const styles = (...a) => look(...a).map((b) => NAME[b.style]);

test('on the ground of a school there are no rows of shops', () => {
  const buildings = [[box(10, 10, 50, 12), 16], [box(10, 40, 12, 12)], [box(70, 70, 10, 10), 6, house], [box(120, 10, 50, 12), 16]];
  assert.deepEqual(styles(buildings, { grounds: [SITE], names: [['school', 'SMK Vivekananda', 50, 90]] }), ['civic', 'civic', 'house', 'shop']);
  assert.deepEqual(styles(buildings, { grounds: [SITE] }), ['civic', 'civic', 'house', 'shop'], 'also without a name');
  assert.deepEqual(styles(buildings), ['shop', 'shop', 'house', 'shop'], 'and nothing changes without that ground');
});

test('one house of a row stays a shop, also when a ground is drawn around it', () => {
  const row = [0, 1, 2, 3, 4].map((i) => [box(i * 7, 0, 7, 20), 12]), clinic = [['hospital', 'Hospital Tawakal', 17, 10]];
  assert.deepEqual(styles(row, { names: clinic }), Array(5).fill('shop'));
  assert.deepEqual(styles(row, { grounds: [box(14, 0, 7, 20)], names: clinic }), Array(5).fill('shop'));
  assert.deepEqual(styles(row, { grounds: [box(-5, -5, 60, 60)], names: clinic }), Array(5).fill('civic'), 'but a whole row on the ground belongs to it');
});

test('a kiosk on the ground stays a shop, a block with a canteen does not', () => {
  const names = [['food', 'Garden Kiosk', 15, 15], ['food', 'Canteen', 50, 50]];
  assert.deepEqual(styles([[box(10, 10, 12, 12)], [box(35, 40, 40, 20)]], { grounds: [SITE], names }), ['shop', 'civic']);
});

test('one building on the ground of a mosque, temple or church is the place of worship', () => {
  const small = [box(5, 5, 12, 12)], large = [box(30, 30, 30, 30)], grounds = [SITE];
  assert.deepEqual(styles([small, large], { grounds, names: [['worship', 'Surau', 10, 10]] }), ['worship', 'civic'], 'the one with the name in it');
  assert.deepEqual(styles([small, large], { grounds, names: [['worship', 'Surau', 90, 90]] }), ['civic', 'worship'], 'else the largest');
  assert.deepEqual(styles([small, large, [box(70, 5, 20, 20), 9, worship]], { grounds, names: [['worship', 'Surau', 90, 90]] }), ['civic', 'civic', 'worship'], 'but not if there is one');
  assert.deepEqual(styles([small, large], { grounds: [box(0, 0, 300, 300)], names: [['worship', 'Surau', 90, 90]] }), ['civic', 'civic'], 'and not on a large ground');
});

test('a prayer room in a school or hospital does not make a mosque of it', () => {
  const buildings = [[box(5, 5, 20, 20)], [box(30, 30, 40, 40)]], school = ['school', 'SK Taman', 90, 90];
  assert.deepEqual(styles(buildings, { grounds: [SITE], names: [school, ['worship', 'Surau', 10, 10], ['worship', 'Prayer Room', 50, 50]] }), ['worship', 'civic']);
  assert.deepEqual(styles(buildings, { grounds: [SITE], names: [school, ['worship', 'Surau', 90, 80]] }), ['civic', 'civic']);
});

test('without a public ground the name in it counts, but only if the building stands alone', () => {
  const alone = box(0, 0, 30, 20), at = [15, 10], one = (name, h, kind = 'worship', r = alone) => styles([[r, h]], { names: [[kind, name, ...at]] })[0];
  assert.equal(one('Surau Al-Amin', 8), 'worship');
  assert.equal(one('Grace Assembly', 12), 'shop', 'three floors and four corners: a block of shops with a church in it');
  assert.equal(one('Grace Assembly', 12, 'worship', comb(0, 0)), 'worship', 'more corners than a block of shops');
  assert.equal(one('Guan Yin Temple', 16), 'worship', 'a name without a doubt');
  assert.equal(one('Pantai Hospital Klang', 12, 'hospital'), 'civic');
  assert.equal(one('Steiner School', 8, 'school'), 'civic');
  assert.equal(one('City College', 16, 'school', comb(0, 0)), 'shop', 'most such schools really are above shops');
  assert.deepEqual(styles([[box(0, 0, 7, 20)], [box(7, 0, 7, 20)]], { names: [['worship', 'Masjid Kecil', 3, 10]] }), ['shop', 'shop'], 'a house in a row');
});

test('the name of a building tells that it is a public one', () => {
  const one = (name, h = 16) => styles([[box(0, 0, 30, 20), h]], { names: [['building', name, 15, 10]] })[0];
  for (const name of ['Balai Polis Travers', 'Balai Bomba dan Penyelamat Kajang', 'Dewan Serbaguna SS1', 'Perpustakaan Puchong', 'Pejabat Pos Pudu', 'Pencawang Elektrik Sin Sze Si Ya Temple', 'Kuarters Imam Masjid Al-Ansar']) {
    assert.equal(one(name), 'civic', name);
  }
  assert.equal(one('Guan Yin Temple'), 'worship');
  assert.equal(one('Masjid Al-Falah'), 'worship');
  for (const name of ['Wisma Dewan', 'Temple Street Mall', 'SK Home & Flooring', 'Blok D']) assert.equal(one(name), 'shop', name);
});

test('where something is sold, it stays a shop', () => {
  const one = (...names) => styles([[box(0, 0, 30, 20)]], { names: names.map(([kind, name]) => [kind, name, 15, 10]) })[0];
  assert.equal(one(['school', 'Brickfields Asia College'], ['food', 'Restoran']), 'shop');
  assert.equal(one(['school', 'KUMON']), 'shop', 'lessons are a business');
  assert.equal(one(['building', 'Ibu Pejabat Polis Daerah'], ['food', 'Cafe IPD']), 'civic', 'the police may have a canteen');
  assert.equal(one(['building', 'Dewan Sri Iskandar'], ['shop', 'ST Rosyam Mart']), 'shop', 'but a hall with a supermarket is one');
});

test('a public building on its own ground is no shopping centre (lookOf() in src/world/buildings.js)', () => {
  const [on, off] = look([[box(5, 5, 80, 80), 25, civic], [box(200, 5, 80, 80), 25, civic]], { grounds: [SITE] });
  assert.equal(on.sure, true);
  assert.equal(off.sure, undefined);
});

// ---------- the real map ----------

const inside = (r, x, z) => {
  let odd = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
  return odd;
};
const at = (x, z) => {
  const t = tileAt(Math.floor(x / 1000), Math.floor(z / 1000));
  return t.buildings.find((b) => inside(b.rings[0], x - t.ox, z - t.oz));
};

test('the places near the stations look like what they are', () => {
  for (const [name, x, z, want] of [
    ['Hospital Kuala Lumpur, a ward', -1024, -1470, 'civic'], ['Hospital Kuala Lumpur, the main block', -1124, -1515, 'civic'], ['Hospital Tunku Azizah', -1087, -1348, 'civic'],
    ['Prince Court', 1147, 1008, 'civic'], ['Gleneagles', 3102, -407, 'civic'],
    ['SMK Vivekananda', -2786, 3088, 'civic'], ['SK Jalan Kuantan 2', -1042, -2133, 'civic'], ['Methodist Boys’ School', -1148, 1520, 'civic'], ['SMK Methodist Sentul', -1896, -2314, 'civic'],
    ['Balai Polis Travers', -3099, 2594, 'civic'], ['Balai Bomba Jalan Tun Razak', 638, -645, 'civic'],
    ['Gurdwara Sahib Polis', -1570, 1879, 'worship'], ['Church of Our Lady of Fatima', -3032, 3289, 'worship'], ['Sin Hin Hoo Temple', -2799, -1747, 'worship'], ['Guan Yin Temple', -2109, -1592, 'worship'],
    ['Hospital Tawakal, a shop house in a row', -1312, -2135, 'shop'], ['SK Home & Flooring', 6900, 11770, 'shop'],
  ]) assert.equal(NAME[at(x, z)?.style], want, name);
});

test('around the stations no large building on a public ground is a row of shops', () => {
  const tiles = new Set(network.stations.map((s) => `${Math.floor(s.x / 1000)} ${Math.floor(s.z / 1000)}`)), wrong = [];
  let civics = 0;
  for (const key of tiles) {
    const t = tileAt(...key.split(' ').map(Number)), grounds = t.areas.filter((a) => a.kind === AREA.civic);
    for (const { style, rings: [r], h } of t.buildings) {
      let sum = 0, x = 0, z = 0;
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const c = r[j] * r[i + 1] - r[i] * r[j + 1]; sum += c; x += (r[j] + r[i]) * c; z += (r[j + 1] + r[i + 1]) * c; }
      x /= sum * 3; z /= sum * 3;
      if (!grounds.some((g) => inside(g.rings[0], x, z) && !g.rings.some((q, i) => i && inside(q, x, z)))) continue;
      if (style === civic) civics++;
      if (style === shop && Math.abs(sum) / 2 > 400) wrong.push(`${(x + t.ox).toFixed(0)}, ${(z + t.oz).toFixed(0)}: ${Math.round(Math.abs(sum) / 2)} square metres, ${h} m high`);
    }
  }
  assert.ok(civics > 1000, `only ${civics} public buildings`);
  assert.deepEqual(wrong, []);
});
