// The ticket hall of the MRT station Bukit Bintang on strong devices: what mirrors there, see src/stations/bukitbintang/hallmirror.js.
// How it looks can only be seen in the game. Run: node --test tests/hallmirror.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { toWorld } from '../shared/station.js';
import { hall } from '../src/stations/bukitbintang/concourse.js';
import { COLUMNS, FLOORS } from '../src/stations/bukitbintang/plan.js';
import { within } from '../src/stations/hall/outline.js';

await import('./looks.js');
const { by, stations, world } = await import('./place.js'), { look } = await import('./drawn.js');
const st = by('KG18A'), s = stations.list[st.id], F = FLOORS.hall;

// As on strong devices: the rooms get a surface of their own as soon as its program is made.
let made = null;
stations.ready = async (material) => { made ??= material; return material; };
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
  assert.ok(made, 'its program is made before one comes up');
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
