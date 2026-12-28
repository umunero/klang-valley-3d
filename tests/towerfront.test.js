// No made-up shops at the foot of towers (the owner, 27 December 2026). Shop houses keep theirs. Run: node --test tests/towerfront.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { STYLE } from '../shared/kinds.js';
import { BARE, buildBuildings, isTower } from '../src/world/buildings.js';

const land = { at: () => 0 };
const block = (style, x0, z0, x1, z1, h) => ({ style, pitched: false, h, min: 0, rings: [Float32Array.of(x0, z0, x1, z0, x1, z1, x0, z1)] });
const build = (buildings, more = {}) => buildBuildings({ tx: 3, tz: -2, ox: 3000, oz: -2000, buildings, roads: [], areas: [], rivers: [], columns: [], ...more }, land, 2, []);

// The style bytes of the walls inside a box (the roofs have other surfaces).
function walls({ pos, b }, x0, z0, x1, z1) {
  const out = [];
  for (let i = 0; i < pos.length / 3; i++) {
    const [x, z] = [pos[i * 3], pos[i * 3 + 2]];
    if (b[i * 8 + 6] % 4 === 0 && x >= x0 - 0.01 && x <= x1 + 0.01 && z >= z0 - 0.01 && z <= z1 + 0.01) out.push(b[i * 8 + 3]);
  }
  return out;
}

test('a house of shops as high as a tower has plain walls, a shop house does not', () => {
  assert.equal(isTower(STYLE.shop, 12, 300), false);
  assert.equal(isTower(STYLE.shop, 45, 900), true);
  assert.equal(isTower(STYLE.mall, 30, 20000), false, 'a shopping centre stays one');
  assert.equal(isTower(STYLE.office, 200, 900), false, 'it has no shops anyway');
  const mesh = build([block(STYLE.shop, 100, 100, 108, 118, 11), block(STYLE.shop, 300, 100, 330, 130, 45)]);
  const house = walls(mesh, 100, 100, 108, 118), tower = walls(mesh, 300, 100, 330, 130);
  assert.ok(house.length && house.every((s) => s === STYLE.shop));
  assert.ok(tower.length && tower.every((s) => s === STYLE.shop + BARE));
  assert.equal(mesh.shine.filter((v, i) => i % 2 === 0 && v > 200).length, 0, 'no shop light on the pavement at the tower');
  assert.ok(mesh.shine.length, 'but in front of the shop house');
});

test('a shopping centre loses the shops only at the foot of a tower that it touches', () => {
  // 200 m of shopping centre from west to east, a tower at its east end, and a shop house across the street from the tower.
  const centre = [block(STYLE.mall, 100, 100, 180, 160, 20), block(STYLE.mall, 180.5, 100, 200, 160, 20), block(STYLE.shop, 215, 180, 225, 195, 11)];
  const tower = block(STYLE.office, 200, 100, 230, 130, 150);
  const mesh = build([...centre, tower]);
  assert.ok(walls(mesh, 100, 100, 100, 160).every((s) => s === STYLE.mall), 'the far end of the centre keeps its shops');
  assert.ok(walls(mesh, 200, 130, 200, 160).includes(STYLE.mall + BARE), 'the wall beside the tower is plain');
  assert.ok(walls(mesh, 215, 180, 225, 195).every((s) => s === STYLE.shop), 'the shop house too keeps them');
  // A tower that a landmark stands in for, or one in the next tile, counts too.
  assert.ok(walls(build(centre, { all: [...centre, tower] }), 200, 130, 200, 160).includes(STYLE.mall + BARE));
  assert.ok(walls(build(centre, { beyond: { buildings: [tower] } }), 200, 130, 200, 160).includes(STYLE.mall + BARE));
});
