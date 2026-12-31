// The rail of raised footpaths, stairs and ramps begins at their foot, beside a street as well: gate() in src/world/roads.js. Until 31 December 2026 there was none beside a street
// where they were lower than 1.6 m, and one could walk off them at the side, at 587 places of the map. The rail is open only where another way leads over the edge.
// Run: node --test tests/low-rails.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { BRIDGE, ROAD } from '../shared/kinds.js';
import { buildBuildings } from '../src/world/buildings.js';
import { around, go, solidsOf, world } from './press.js';
import { cityTile, flat, piece, terrain, tileOf } from './streets.js';

const STEP = 0.55, HIGH = 2.4; // metres: people get up a step as high as STEP. Looked at are places between the two: further up there always was a rail

// How deep somebody drops at once on to the ground who walks from place to place, [x, z]. y: how high the floor is at the first one. A step down on to another raised way is no drop
function drop(solids, land, y, places) {
  let stood = y, deep = 0;
  const { fall } = go(solids, y, places, 1.6, { each(p) {
    if (!p.ground) return;
    if (p.y < land.at(p.x, p.z) + 0.3) deep = Math.max(deep, stood - p.y);
    stood = p.y;
  } });
  return fall?.deep ?? deep; // go() ends at a deep fall
}

// Walks out over both sides of a way, from its middle, every half metre. Returns where the floor is gone: [x, z of the edge, how deep it is, how many places were tried]
function sides({ pts, lift, n, width }, ox, oz, land, solidsAt) {
  const open = [];
  let tried = 0;
  for (let i = 1; i < n; i++) {
    const ax = ox + pts[i * 2 - 2], az = oz + pts[i * 2 - 1], bx = ox + pts[i * 2], bz = oz + pts[i * 2 + 1], l = Math.hypot(bx - ax, bz - az), parts = Math.max(1, Math.ceil(l / 0.5));
    if (l < 0.05 || Math.max(lift[i - 1], lift[i]) < STEP || Math.min(lift[i - 1], lift[i]) > HIGH) continue;
    const solids = solidsAt((ax + bx) / 2, (az + bz) / 2, l / 2 + width + 3), nx = -(bz - az) / l, nz = (bx - ax) / l;
    for (let k = 0; k < parts; k++) {
      const t = (k + 0.5) / parts, x = ax + (bx - ax) * t, z = az + (bz - az) * t, h = lift[i - 1] + (lift[i] - lift[i - 1]) * t, y = solids.floor(x, z, land.at(x, z) + h, 0.4);
      if (h < STEP || h > HIGH || Math.abs(y - land.at(x, z) - h) > 0.4) continue; // the floor of another way lies on it there
      for (const side of [-1, 1]) {
        const out = side * (width / 2 + 1), deep = drop(solids, land, y, [[x, z], [x + nx * out, z + nz * out]]);
        tried++;
        if (deep > STEP) open.push([x + (nx * side * width) / 2, z + (nz * side * width) / 2, deep]);
      }
    }
  }
  return { open, tried };
}

// ---------- made-up places, on flat land ----------

const stairs = (pts, lift, more) => piece(-1, -1, pts, { cls: ROAD.steps, width: 2.2, flags: BRIDGE, lanes: 0, name: -1, lift: Float32Array.from(lift), ...more });
const street = piece(0, 1, [400, 500, 600, 500]), TOP = 5.8; // 7 m wide, along x

// Stairs that come down beside a street, or in the middle of it, as the map often has it. They end up in the air here, but nobody gets as far as that
const BESIDE = {
  'along the street, half in it': stairs([480, 503.2, 489, 503.2], [0, TOP]),
  'along the street, in its middle': stairs([480, 500, 489, 500], [0, TOP]),
  'away from its middle': stairs([480, 500, 480, 509], [0, TOP]),
  'away from its middle at a slant': stairs([480, 500, 487, 507], [0, TOP]),
  'a ramp away from its middle': stairs([480, 500, 480, 530], [0, TOP], { cls: ROAD.path, width: 2.4 }),
  'with a bend in the street': stairs([480, 500, 484, 501, 489, 508], [0, 1.4, TOP], { cls: ROAD.path, width: 2.4 }),
};

test('beside a street nobody walks off stairs or a ramp at the side, and one gets on to them at the foot', () => {
  for (const plain of [false, true]) for (const [name, way] of Object.entries(BESIDE)) for (const back of [false, true]) {
    const line = back ? { ...way, pts: way.pts.map((_, i) => way.pts[way.pts.length - 2 - i + (i % 2) * 2]), lift: way.lift.map((_, i) => way.lift[way.n - 1 - i]) } : way; // as drawn on the map from the other end
    const solids = world(flat, solidsOf(tileOf([street, line]), flat, () => {}, plain).tile), { open, tried } = sides(line, 0, 0, flat, () => solids), what = `${name}${plain ? ', weak device' : ''}${back ? ', the other way round' : ''}`;
    assert.ok(tried > 7, `${what}: only ${tried} places`);
    assert.deepEqual(open, [], what);
    const [x0, z0, x1, z1] = way.pts, l = Math.hypot(x1 - x0, z1 - z0), at = (d) => [x0 + ((x1 - x0) * d) / l, z0 + ((z1 - z0) * d) / l], up = [at(-2), at(0), at(3)];
    for (const [leg, y] of [[up, 0], [[...up].reverse(), way.lift[0] + ((way.lift[1] - way.lift[0]) * 3) / l]]) {
      const { x, z, far, fall } = go(solids, y, leg);
      assert.ok(far < 0.3 && !fall, `${what}: ${y ? 'down' : 'up'} one gets only to ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
});

test('nor where the path beside them lies on the ground here and climbs somewhere else', () => {
  for (const apart of [1.6, 2.2, 2.6]) {
    const way = stairs([480, 520, 489, 520], [0, TOP]), other = stairs([470, 520 + apart, 495, 520 + apart, 505, 520 + apart], [0, 0, 5], { cls: ROAD.path });
    const solids = world(flat, solidsOf(tileOf([way, other]), flat).tile), { open, tried } = sides(way, 0, 0, flat, () => solids);
    assert.ok(tried > 7);
    assert.deepEqual(open, [], `${apart} m beside them`);
  }
});

test('the rail stays open where a way leads over the edge: short stairs from the ground to the lowest place of a bridge', () => {
  const bridge = stairs([480, 540, 488, 540, 496, 540], [5, 0.7, 5], { cls: ROAD.path, width: 2.2 });
  for (const long of [1.1, 1.3, 1.8, 3]) for (const more of [[], [piece(-1, -1, [488, 540 + long, 488, 552], { cls: ROAD.path, width: 2.2, lanes: 0, name: -1 })]]) {
    const solids = world(flat, solidsOf(tileOf([bridge, stairs([488, 540, 488, 540 + long], [0.7, 0]), ...more]), flat).tile), foot = [488, 540 + long + 1.2], place = [488, 540];
    for (const x of [485, 491]) for (const [leg, y] of [[[foot, place, [x, 540]], 0], [[[x, 540], place, foot], 0.7 + (3 * 4.3) / 8]]) {
      const { far, fall, x: gx, z: gz } = go(solids, y, leg);
      assert.ok(far < 0.3 && !fall, `stairs of ${long} m, ${y ? 'down' : 'up'}: only to ${gx.toFixed(1)}, ${gz.toFixed(1)}`);
    }
  }
});

// ---------- the real city ----------

// Tiles with stations where stairs or ramps come down beside a street: Bandaraya, Abdullah Hukum, KLCC, Hang Tuah, Plaza Rakyat, KL Sentral, Bangsar, Chan Sow Lin, Taman Midah,
// Kelana Jaya, Kajang, Taipan
const TILES = ['-2,0', '-5,4', '0,-1', '-1,2', '-2,1', '-3,3', '-4,3', '0,3', '2,5', '-12,4', '8,19', '-14,12'];
const ON = [[-1922, 334], [-1465.4, 637.8], [8822.7, 19298.2]]; // there another way leads on over the edge, or a flight goes on below it

async function lookAt(key) {
  const t = await cityTile(...key.split(',').map(Number)), { ox, oz } = t, { tile } = solidsOf(t, terrain, (walls) => buildBuildings({ ...t, all: t.buildings }, terrain, 2, walls));
  const inner = (x, z, r) => Math.min(x - ox, z - oz, ox + 1000 - x, oz + 1000 - z) > r, open = [], shut = []; // at the border of the tile one would need the next one
  let tried = 0, feet = 0;
  for (const e of t.roads) {
    if (e.cls <= ROAD.service || !e.lift || e.steel) continue;
    const found = sides(e, ox, oz, terrain, (x, z, r) => world(terrain, around(tile, x, z, r)));
    tried += found.tried;
    for (const [x, z, deep] of found.open) if (inner(x, z, 5) && ON.every(([a, b]) => Math.hypot(a - x, b - z) > 2.2)) open.push(`${x.toFixed(1)}, ${z.toFixed(1)}: ${deep.toFixed(2)} m`);
    for (const [i, j] of [[0, 1], [e.n - 1, e.n - 2]]) { // its foot, up and down again
      const x = ox + e.pts[i * 2], z = oz + e.pts[i * 2 + 1], dx = ox + e.pts[j * 2] - x, dz = oz + e.pts[j * 2 + 1] - z, l = Math.hypot(dx, dz);
      if (e.lift[i] > 0.06 || e.lift[j] < STEP || l < 1.5 || !inner(x, z, 8)) continue;
      const at = (d) => [x + (dx * d) / l, z + (dz * d) / l], up = [at(-1.2), at(0), at(1.5)], solids = world(terrain, around(tile, x, z, 8));
      feet++;
      for (const [leg, y] of [[up, terrain.at(...up[0])], [[...up].reverse(), terrain.at(...up[2]) + (e.lift[j] * 1.5) / l]]) {
        const { far, fall } = go(solids, y, leg);
        if (far > 0.35 || fall) shut.push(`${x.toFixed(1)}, ${z.toFixed(1)} ${leg === up ? 'up' : 'down'}`);
      }
    }
  }
  return { open, shut, tried, feet };
}

test('near these stations nobody walks off stairs or a ramp at the side, and every foot is open', async () => {
  const found = [];
  for (const key of TILES) found.push(await lookAt(key));
  assert.deepEqual(found.flatMap((f) => f.open), [], 'one walks off');
  assert.deepEqual(found.flatMap((f) => f.shut), [], 'a foot is closed');
  const [tried, feet] = ['tried', 'feet'].map((k) => found.reduce((sum, f) => sum + f[k], 0));
  assert.ok(tried > 4000 && feet > 60, `only ${tried} places and ${feet} feet`);
});
