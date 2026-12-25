// The looks of the Kajang and the Putrajaya Line and what they share (src/stations/lines/kajang.js, putrajaya.js and mrt/body.js).
// lines.test.js already tries both at each kind of station (weight, people, walls). This is for what only they do.
// Run: node --test tests/linesmrt.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR } from '../shared/station.js';
import { knowLine, ownOf } from '../src/stations/index.js';
import kajang from '../src/stations/lines/kajang.js';
import { facing, heightAt, sectionOf } from '../src/stations/lines/mrt/body.js';
import putrajaya from '../src/stations/lines/putrajaya.js';
import { built, painted } from './built.js';

const BLACK = 0x1c1f22, TILE = 0x7f8589;
const near = (got, want, name = '') => assert.ok(Math.abs(got - want) < 1e-9, `${name} ${got} is not ${want}`);

// ---------- which stations get them ----------

test('every station of the two lines has the look of its line, and none is on both', () => {
  knowLine(kajang);
  knowLine(putrajaya);
  const { network: { stations } } = built('KG27').all, got = { KG: 0, PY: 0 };
  for (const st of stations) {
    const ids = Object.keys(st.codes).filter((id) => id in got);
    assert.ok(ids.length < 2, `${st.name} is on both lines: its look then needs a list of codes`);
    for (const id of ids) {
      assert.equal(ownOf(st).file, id === 'KG' ? kajang : putrajaya, `${st.name}`);
      got[id]++;
    }
  }
  assert.ok(got.KG >= 20 && got.PY >= 30, `stations of KG ${got.KG}, of PY ${got.PY}`);
});

// ---------- the pieces in mrt/body.js ----------

test('a face looks the way it is told, whatever the order of its corners, and its picture turns with it', () => {
  const faces = [], build = { face: (pts, normal, uvs) => faces.push({ pts, normal, uvs }) };
  const up = [[0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0]], uvs = [[0, 0], [0, 1], [1, 1], [1, 0]];
  facing(build, up, [0, 1, 0], uvs);
  facing(build, up, [0, -1, 0], uvs);
  facing(build, up.slice().reverse(), [0, 1, 0]);
  assert.deepEqual(faces[0].pts, up, 'it looks up already');
  assert.deepEqual(faces[0].uvs, uvs);
  assert.deepEqual(faces[1].pts, up.slice().reverse(), 'turned to look down');
  assert.deepEqual(faces[1].uvs, uvs.slice().reverse(), 'the picture turns too');
  assert.deepEqual(faces[2].pts, up, 'a face given the other way round is turned up');
  assert.equal(faces[2].uvs, null);
  assert.ok(faces.every(({ normal }) => normal === null), 'the builder works the normal out itself');
});

test('the section of a roof: two slopes with a strip of glass, two slopes, or one slope', () => {
  const L = { v0: -6, v1: 6 }, low = FLOOR + 3.9, high = FLOOR + 5.9;
  const glass = sectionOf(L, { shape: 'gable', eave: 3.9, ridge: 5.9, skylight: 1 });
  assert.equal(glass.glass, 1);
  assert.equal(glass.pts.length, 4);
  assert.deepEqual([glass.pts[0], glass.pts[3]], [[-6.5, low], [6.5, low]], 'the eaves reach 0.5 m over the platforms');
  assert.equal(glass.pts[1][1], glass.pts[2][1]);
  near(glass.pts[2][0] - glass.pts[1][0], 1, 'the strip');
  assert.ok(glass.pts[1][1] < high && glass.pts[1][1] > low, 'the strip lies on the slopes, a little below the ridge');
  const gable = sectionOf(L, { eave: 3.9, ridge: 5.9 });
  assert.deepEqual([gable.glass, gable.pts], [-1, [[-6.5, low], [0, high], [6.5, low]]]);
  const lean = sectionOf(L, { shape: 'lean', eave: 3.9, ridge: 5.9, over: 1 });
  assert.deepEqual([lean.glass, lean.pts], [-1, [[-7, low], [7, high]]]);
});

test('the height of a roof at a place across it follows the slopes and stops at the eaves', () => {
  const { pts } = sectionOf({ v0: -6, v1: 6 }, { eave: 4, ridge: 6 }), [low, high] = [FLOOR + 4, FLOOR + 6];
  near(heightAt(pts, 0), high, 'ridge');
  near(heightAt(pts, -6.5), low, 'eave');
  near(heightAt(pts, -3.25), (low + high) / 2, 'half way up');
  near(heightAt(pts, 3.25), (low + high) / 2, 'half way down');
  near(heightAt(pts, -50), low, 'beyond the left eave');
  near(heightAt(pts, 50), low, 'beyond the right eave');
});

// ---------- Putrajaya Line: chevrons at the doors, below ground ----------

// A level has its own floor in a stacked station (Ampang Park, Persiaran KLCC), and its own doors.
for (const code of ['PY22', 'PY20', 'PY21']) {
  test(`${code}: a black chevron points at every door of every platform, on the floor of its own level`, () => {
    const s = built(code, undefined, putrajaya), { st, L } = s, black = painted(s, BLACK);
    assert.equal(s.kind, 'under');
    for (const lv of st.stacked ? [0, 1] : [0]) {
      const p = L.platforms[lv], F = FLOOR + (st.stacked ? st.ys[lv] - st.y : 0), at = black.filter(([, y]) => Math.abs(y - (F + 0.012)) < 1e-6);
      let doors = 0;
      for (const [e, f] of [[0, p.a], [1, p.b]]) {
        if (p.edges[e] < 0) continue;
        const k = e ? -1 : 1;
        for (const d of s.edges.find((q) => q.platform === lv && q.track === p.edges[e])?.doors ?? []) {
          if (Math.abs(d) > L.long + 4) continue; // beyond the end of the room: none
          doors++;
          const tip = at.filter(([u, , v]) => Math.abs(u - d) < 0.2 && Math.abs(v - (f(d) + k)) < 0.2);
          assert.ok(tip.length >= 2, `${code}, level ${lv}: no chevron at the door at ${d.toFixed(1)} m`);
        }
      }
      assert.ok(doors > 0, `${code}, level ${lv}: no doors`);
      assert.equal(at.length % 8, 0, `${code}, level ${lv}: two bars of four corners for each door`);
    }
  });
}

// ---------- Kajang Line: dark tiles on the platform, cut where the stairs go down ----------

for (const code of ['KG27', 'KG35', 'KG34', 'KG23']) {
  test(`${code}: no dark tile lies over the stairs, also not on weak devices`, () => {
    for (const plain of [false, true]) {
      const s = built(code, undefined, kajang, { plain }), corners = painted(s, TILE), tiles = [];
      for (let i = 0; i + 3 < corners.length; i += 4) tiles.push(corners.slice(i, i + 4));
      assert.ok(tiles.length > 4, `${code}: ${tiles.length} tiles`);
      for (const q of s.L.stairs) {
        const [u0, u1] = [Math.min(q.u0, q.u1), Math.max(q.u0, q.u1)];
        for (const tile of tiles) {
          const [ta, tb] = [Math.min, Math.max].map((f) => f(...tile.map((c) => c[0]))), [va, vb] = [Math.min, Math.max].map((f) => f(...tile.map((c) => c[2])));
          const over = ta < u1 - 0.01 && tb > u0 + 0.01 && va < q.v + 1.5 - 0.01 && vb > q.v - 1.5 + 0.01;
          assert.ok(!over, `${code}${plain ? ' (weak)' : ''}: a tile over the stairs at ${q.v.toFixed(1)} m, u ${ta.toFixed(1)} to ${tb.toFixed(1)}`);
        }
      }
    }
  });
}
