// The ticket hall of the MRT station Bukit Bintang on strong devices: what mirrors there, see src/stations/bukitbintang/hallmirror.js.
// How it looks can only be seen in the game. Run: node --test tests/hallmirror.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { toWorld } from '../shared/station.js';
import { SHINES, hall } from '../src/stations/bukitbintang/concourse.js';
import { COLUMNS, FLOORS } from '../src/stations/bukitbintang/plan.js';
import { within } from '../src/stations/hall/outline.js';

await import('./looks.js');
const { by, stations, world } = await import('./place.js'), { look } = await import('./drawn.js');
const st = by('KG18A'), s = stations.list[st.id], F = FLOORS.hall;

// As on strong devices: the rooms get a surface of their own as soon as its program is made.
const made = [];
stations.ready = async (material) => { made.push(material); return material; };
stations.need(s);
for (let i = 0; i < 400 && s.inner.own[0].material === stations.room; i++) await new Promise((done) => setTimeout(done, 5));

// The triangles of one mesh from the floor of the hall up, in the coordinates of the station: { p: three corners, area, kind }.
function above(mesh, from = F - 0.01) {
  const { attributes: { position: at, aInfo }, index } = mesh.geometry, out = [];
  for (let i = 0; i < index.count; i += 3) {
    const ids = [0, 1, 2].map((k) => index.getX(i + k)), p = ids.map((n) => { const x = at.getX(n) + mesh.position.x - st.x, z = at.getZ(n) + mesh.position.z - st.z; return [x * st.tx + z * st.tz, at.getY(n) + mesh.position.y - st.ys[0], z * st.tx - x * st.tz]; });
    if (p.some((q) => q[1] < from)) continue;
    const [a, b] = [1, 2].map((k) => p[k].map((v, n) => v - p[0][n])), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    out.push({ p, area: Math.hypot(...c) / 2, up: c[1] / Math.hypot(...c), kind: aInfo.array[ids[0] * aInfo.itemSize] % 128 });
  }
  return out;
}

test('the floor, the walls and the columns of the hall mirror it', async () => {
  const { rowsOf } = await import('../src/stations/bukitbintang/hallmirror.js');
  const mirrors = above(s.inner.own[0]), sum = (list) => list.reduce((a, q) => a + q.area, 0);
  const floor = mirrors.filter(({ p, up }) => Math.abs(up) > 0.99 && p.every((q) => Math.abs(q[1] - F) < 0.01));
  assert.ok(sum(floor) > 2500, `${sum(floor).toFixed(0)} square metres of floor`);
  const walls = mirrors.filter(({ up }) => Math.abs(up) < 0.1);
  assert.ok(sum(walls) > 1400, `${sum(walls).toFixed(0)} square metres of walls`);
  for (const { v, us } of rowsOf(COLUMNS.hall, COLUMNS.v)) for (const u of us) {
    const own = walls.filter(({ p }) => p.every((q) => Math.abs(q[0] - u) < COLUMNS.long / 2 + 0.01 && Math.abs(q[2] - v) < COLUMNS.wide / 2 + 0.01));
    assert.ok(sum(own) > 14, `the column at ${u}, ${v}: ${sum(own).toFixed(1)} square metres`);
  }
});

test('what shines in the walls shows in the mirrors, and it lies where something bright is drawn', async () => {
  const { HALL_MIRROR } = await import('../src/stations/bukitbintang/hallmirror.js');
  assert.ok(SHINES.length >= 5 && HALL_MIRROR.includes(`SHINEAT[${SHINES.length}]`));
  const bright = [];
  for (const mesh of s.inner.objects) {
    const { position: at, aPaint } = mesh.geometry.attributes, { index } = mesh.geometry;
    if (!aPaint || !index || mesh.isInstancedMesh) continue;
    for (let i = 0; i < index.count; i += 3) {
      const ids = [0, 1, 2].map((k) => index.getX(i + k));
      if (aPaint.array[ids[0] * aPaint.itemSize + 3] < 30) continue; // it does not shine
      const p = ids.map((n) => { const x = at.getX(n) + mesh.position.x - st.x, z = at.getZ(n) + mesh.position.z - st.z; return [x * st.tx + z * st.tz, at.getY(n) + mesh.position.y - st.ys[0] - F, z * st.tx - x * st.tz]; });
      const [a, b] = [1, 2].map((k) => p[k].map((v, n) => v - p[0][n])), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      bright.push({ m: [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3), area: Math.hypot(...c) / 2 });
    }
  }
  for (const [i, { u, v, turn, wide, y0, y1, light }] of SHINES.entries()) {
    const [c, z] = [Math.cos(turn), Math.sin(turn)], inside = bright.filter(({ m: [mu, y, mv] }) => {
      const off = (mu - u) * c + (mv - v) * z, along = (mv - v) * c - (mu - u) * z;
      return Math.abs(along) < wide / 2 + 0.05 && y > y0 - 0.05 && y < y1 + 0.05 && off < 0.3 && off > -3.5;
    });
    const area = inside.reduce((n, q) => n + q.area, 0);
    assert.ok(area > 0.18 * wide * (y1 - y0), `number ${i} at ${u.toFixed(1)}, ${v.toFixed(1)}: ${area.toFixed(2)} square metres shine there`);
    assert.ok(light.length === 3 && light.every((k) => k >= 0 && k < 4));
  }
});

test('nowhere in the hall one looks at a mirroring surface from behind: it is not drawn there', () => {
  const { around, seen } = look([st]), base = st.ys[0], wrong = [], N = 90, REACH = 60;
  const ways = Array.from({ length: N }, (_, i) => { const y = 1 - (2 * i + 1) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  let eyes = 0;
  world.underground = true;
  for (let u = -140; u <= 70; u += 7) for (const v of [-13, -9.2, -4, 1, 6]) {
    const [x, z] = toWorld(st, u, v), floor = base + F;
    if (!within([hall.outline, ...hall.blocks, ...hall.openings], u, v) || world.solids.push(x, z, 0.3, floor + 0.3, floor + 1.7).hit) continue;
    eyes++;
    around({ x, y: floor + 1.6, z }, REACH);
    for (const [dx, dy, dz] of ways) {
      const eye = [x, floor + (eyes % 2 ? 1.6 : 2.6), z], hit = seen(...eye, x + dx * REACH, eye[1] + dy * REACH, z + dz * REACH, true);
      if (hit && (!hit.back || hit.what === 'a sign')) continue;
      const far = REACH * (hit?.at ?? 1), [du, dv] = [dx * st.tx + dz * st.tz, dz * st.tx - dx * st.tz];
      wrong.push(`${hit ? 'a back' : 'nothing'} from ${u}, ${v} at ${[u + du * far, eye[1] + dy * far - base, v + dv * far].map((q) => q.toFixed(1)).join(', ')}`);
    }
  }
  assert.ok(eyes > 60, `${eyes} places`);
  assert.deepEqual(wrong, []);
});

test('it is only another surface: without it the hall has the same faces, and weak devices never get it', async () => {
  const { built } = await import('./built.js'), usual = built('KG18A'), weak = built('KG18A', () => {}, null, { plain: true });
  const count = ({ inner }) => inner.objects.filter((m) => m.geometry.attributes.aInfo && !m.isInstancedMesh).reduce((n, m) => n + above(m).length, 0);
  assert.ok(!usual.inner.own && !weak.inner.own);
  assert.equal(count(usual), count(s));
  assert.ok(count(s) > 20000 && count(weak) < count(s) * 0.7);
});

test('the program of the mirror knows the hall, and all its numbers are numbers', async () => {
  const { HALL_MIRROR } = await import('../src/stations/bukitbintang/hallmirror.js');
  assert.ok(!/undefined|NaN|Infinity|\[object/.test(HALL_MIRROR));
  for (const [open, close] of ['()', '{}', '[]']) assert.equal(HALL_MIRROR.split(open).length, HALL_MIRROR.split(close).length, `${open} and ${close}`);
  // Words that this language keeps for itself: a graphics chip refuses the whole program, and the hall is black.
  const kept = HALL_MIRROR.replace(/\/\/.*/g, '').match(/\b(flat|long|short|double|half|fixed|input|output|common|partition|active|filter|sample|patch|smooth|centroid|resource|class|union|enum|template|this|packed|goto|inline|static|public|extern|interface|using|cast|namespace|volatile|varying|attribute)\b/g);
  assert.deepEqual(kept, null);
  assert.equal(made.length, 4, 'its programs are made before one comes up');
});

test('the mirror knows every row of lamps in the ceiling, and none where there is no hall', async () => {
  const { HALL_MIRROR, REACH } = await import('../src/stations/bukitbintang/hallmirror.js');
  assert.ok(HALL_MIRROR.includes(REACH));
  // These few lines mean the same here and on the graphics chip.
  const reach = new Function('x', 'y', `const vec2 = (...v) => v, q = { x, y }; let reach = vec2(0, 0); ${REACH} return reach;`);
  for (const { u0, u1, v0, v1 } of hall.ceiling.lines) for (const u of [u0 + 0.1, (u0 + u1) / 2, u1 - 0.1]) for (const v of [v0 + 0.1, (v0 + v1) / 2, v1 - 0.1]) {
    const [a, b] = reach(u, v);
    assert.ok(Math.abs(a - v0) < 1e-3 && Math.abs(b - v1) < 1e-3, `at ${u.toFixed(1)}, ${v.toFixed(1)} from ${a} to ${b}, not from ${v0.toFixed(2)} to ${v1.toFixed(2)}`);
  }
  for (const [u, v] of [[-128, 1], [-142, -8], [-80, -9], [62, -8]]) assert.deepEqual(reach(u, v), [0, 0], `${u}, ${v}`);
});

test('the mirror finds every small lamp between the slats, and none beyond the last ones', async () => {
  const { HALL_MIRROR, LAMP } = await import('../src/stations/bukitbintang/hallmirror.js'), { SPOTS } = await import('../src/stations/bukitbintang/concourse.js');
  assert.ok(HALL_MIRROR.includes(LAMP));
  // This line means the same here and on the graphics chip: how far it is along the row to the next lamp.
  const away = new Function('x', 'row', `const { floor } = Math, clamp = (v, a, b) => Math.min(b, Math.max(a, v)); return ${LAMP};`), lamps = hall.ceiling.lamps.map(({ at }) => at);
  let n = 0;
  for (const { v, first, every, many } of SPOTS) for (let u = -40; u < 40; u += 0.3) {
    const real = Math.min(...lamps.filter(([, w]) => w === v).map(([a]) => Math.abs(u - a)));
    assert.ok(Math.abs(Math.abs(away(u - first, { z: every, w: many - 1 })) - real) < 1e-6, `at ${u.toFixed(1)}, ${v}`);
    n++;
  }
  assert.equal(new Set(lamps.map(([, v]) => v)).size, SPOTS.length);
  assert.ok(n > 1000);
});

test('the mirror knows where the walls along the hall stand, also outside the gates', async () => {
  const { alongside, WALLS } = await import('../src/stations/bukitbintang/hallmirror.js'), { spans } = await import('../src/stations/hall/outline.js');
  const [north, south] = [WALLS.north, WALLS.south].map((list) => new Function('x', `return ${alongside(list)};`));
  const rings = [hall.outline, ...hall.blocks.slice(0, 1)], off = [];
  let all = 0;
  for (let u = -135; u < 71; u += 0.5) {
    const real = spans(rings, u), [a] = real[0], b = real.at(-1)[1];
    all++;
    if (Math.abs(north(u) - b) > 0.3 || Math.abs(south(u) - a) > 0.3) off.push(`${u}: ${south(u).toFixed(1)} to ${north(u).toFixed(1)}, not ${a.toFixed(1)} to ${b.toFixed(1)}`);
  }
  assert.ok(off.length < all * 0.06, `${off.length} of ${all}: ${off.join(' | ')}`);
});

// Windows writes a function out anew at every place that calls it: for a while this program took 45 seconds to be made. On a Mac nobody sees that.
test('the programs of the mirrors stay short on Windows: each looks into the room and into the hall at one place at most, and has nothing of the others', async () => {
  const { ShaderLib: { lambert } } = await import('three'), [hall, platforms, steel, doors] = made.map((material) => {
    const program = { uniforms: {}, vertexShader: lambert.vertexShader, fragmentShader: lambert.fragmentShader };
    material.onBeforeCompile(program);
    return program.fragmentShader.replace(/\/\/.*$/gm, '');
  });
  const calls = (text, name) => (text.match(new RegExp(`(?<!(?:void|float|vec[234]) )\\b${name}\\(`, 'g')) ?? []).length; // without the place where it stands itself
  const counts = (text) => ['roomSeen', 'hallSeen', 'roomLight', 'hallLook', 'steelLook'].map((name) => calls(text, name));
  assert.deepEqual(counts(hall), [0, 1, 0, 1, 0]);
  assert.deepEqual(counts(platforms), [1, 0, 1, 0, 0]);
  assert.deepEqual(counts(steel), [1, 1, 1, 0, 1]);
  assert.deepEqual(counts(doors), [1, 0, 0, 0, 0]);
  for (const text of [platforms, doors]) assert.ok(!text.includes('SHINEAT'), 'only those that show the hall know it');
});

test('the mirror finds the next column wherever the columns stand', async () => {
  const { HALL_MIRROR, nextOf, rowsOf } = await import('../src/stations/bukitbintang/hallmirror.js');
  // Uneven gaps, as in real life, and two that stand beside the row.
  const uneven = [-56.4, -48.2, -33.9, -22.6, 0, 11.3, 33.9, [46.9, -3.9], [47, -13.1]], rows = rowsOf(uneven, -2.19);
  assert.deepEqual(rows, [{ v: -2.19, us: [-56.4, -48.2, -33.9, -22.6, 0, 11.3, 33.9] }, { v: -3.9, us: [46.9] }, { v: -13.1, us: [47] }]);
  for (const { us } of rows) for (const list of [us, us.map((u) => 0 - u).reverse()]) {
    const next = new Function('x', `return ${nextOf(list)};`); // these few signs mean the same here and on the graphics chip
    for (let x = -70; x < 70; x += 0.37) assert.equal(next(x), list.find((u) => u >= x) ?? 999, `from ${x.toFixed(2)}`);
  }
  assert.ok(COLUMNS.hall.every((c) => HALL_MIRROR.includes((c[0] ?? c).toFixed(4))), 'every column of the plan is in it');
});
