// What stands before Berjaya Times Square and LaLaport stands in the way of no road, path, exit or link. Run: node --test tests/timesfront.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { COVERED } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { SITES } from '../shared/stations.js';
import { HIDE_FRONT, PLAZA, GATE } from '../src/stations/hangtuah/lalafront.js';
import { LINK } from '../src/stations/hangtuah/link.js';
import { BRIDGE, COLUMNS, COLUMN_O, SCREEN } from '../src/stations/imbi/timesbridge.js';
import { FRONT, PORCH, at, pilaster } from '../src/stations/imbi/timesplan.js';
import { HEDGE, HEDGE_O } from '../src/stations/imbi/timesstreet.js';
import { decode } from '../src/world/tile.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url)), packs = new Set(JSON.parse(data('ground.json')).files);
const load = (x, z) => decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(x, z, packs)}.bin`), x, z))), x, z);
const tiles = [[-1, 1], [0, 1]].map(([x, z]) => load(x, z));

// The nearest road or path at street level, counted from its edge. Covered ways are inside houses.
function room(px, pz) {
  let best = Infinity, what;
  for (const t of tiles) {
    for (const e of t.roads) {
      if (e.flags & COVERED || (e.lift && Math.min(...e.lift) > 2.5)) continue;
      for (let i = 1; i < e.n; i++) {
        const ax = t.ox + e.pts[i * 2 - 2], az = t.oz + e.pts[i * 2 - 1], dx = t.ox + e.pts[i * 2] - ax, dz = t.oz + e.pts[i * 2 + 1] - az;
        const k = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * k - px, az + dz * k - pz) - e.width / 2;
        if (d < best) (best = d), (what = `road of class ${e.cls}, ${e.width} m wide, from ${ax.toFixed(0)}, ${az.toFixed(0)}`);
      }
    }
  }
  return [best, what];
}
const clear = (p, half, name) => { const [d, what] = room(...p); assert.ok(d > half, `${name} at ${p.map((v) => v.toFixed(1))} is in the way: ${what}`); };

test('the columns of the footbridge stand on no road or path, and not in the porch', () => {
  for (const k of COLUMNS) {
    assert.ok(k < PORCH[0] || k > PORCH[1], `column ${k} is before the porch`);
    clear(at(pilaster(k), -COLUMN_O), 0.45, `column ${k}`);
  }
  assert.ok(BRIDGE.from >= 0 && BRIDGE.to <= FRONT && BRIDGE.low >= 8 && BRIDGE.crown <= 15);
});

test('the screen and the hedge leave every road and path free', () => {
  clear(at(SCREEN.s, -SCREEN.o), 0.45, 'the pillar of the screen');
  for (const [s0, s1] of HEDGE) {
    assert.ok(s1 - s0 > 1 && s1 - s0 < 25, 'a gap at least every 25 m');
    for (let s = s0; s <= s1 + 0.01; s += 0.5) clear(at(s, -HEDGE_O), 0.35, 'the hedge');
    assert.ok(SCREEN.s <= s0 - 1 || SCREEN.s >= s1 + 1, 'the pillar stands in a gap');
  }
});

test('the gate and Plaza Tuah replace the two boxes of the map, and nothing else', () => {
  const site = SITES.find((s) => s.id === 'hangtuah');
  for (const circle of HIDE_FRONT) assert.ok(site.hide.some((h) => h.every((n, i) => n === circle[i])), `${circle} is hidden`);
  // decode() hides what the site says. Without these two circles the tile has two buildings more: the two, and only they.
  const hidden = load(-1, 1).buildings.length, saved = site.hide;
  site.hide = saved.filter((h) => !HIDE_FRONT.some((c) => c[0] === h[0] && c[1] === h[1]));
  const kept = load(-1, 1).buildings.length;
  site.hide = saved;
  assert.equal(kept - hidden, 2);
  // And the link from Hang Tuah to LaLaport passes well south of them.
  for (const [x, z] of [...GATE, ...PLAZA]) assert.ok(z < Math.min(...LINK.map((p) => p[1])) - 10 || x > -425, `${x}, ${z} is near the link`);
});
