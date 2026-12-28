// The adverts on the wall behind a platform: no post of a roof stands in front of one, at any station. Run: node --test tests/posters.test.js

import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { FLOOR } from '../shared/station.js';
import { know, knowLine } from '../src/stations/index.js';

// The files of all stations and lines, as the game finds them.
const HELPERS = ['index.js', 'parts.js', 'boards.js', 'hall.js'];
const list = (dir) => readdirSync(new URL(dir, import.meta.url)).sort().filter((f) => f.endsWith('.js') && !HELPERS.includes(f));
for (const f of list('../src/stations/')) know((await import(`../src/stations/${f}`)).default);
for (const f of list('../src/stations/lines/')) knowLine((await import(`../src/stations/lines/${f}`)).default);
const { stations } = await import('./place.js'); // only now: it makes the stations

test('no post stands in front of an advert on the wall behind a platform', () => {
  const bad = [];
  let posters = 0;
  for (const s of stations.list) {
    if (s.kind === 'under') continue;
    stations.need(s);
    const { st, L } = s, local = (x, z) => [x * st.tx + z * st.tz, z * st.tx - x * st.tz];
    const posts = s.outer.entries.flatMap((e) => Array.from({ length: e.thin.length / 12 }, (_, i) => {
      const q = [0, 2, 6, 8].map((k) => local(e.thin[i * 12 + k] - st.x, e.thin[i * 12 + k + 1] - st.z)), us = q.map((p) => p[0]);
      return { u: (Math.min(...us) + Math.max(...us)) / 2, v: q.reduce((n, p) => n + p[1] / 4, 0), half: (Math.max(...us) - Math.min(...us)) / 2 };
    }));
    for (const o of s.inner.objects.filter((m) => m.material === stations.poster)) {
      const at = o.geometry.attributes.position;
      for (let i = 0; i + 3 < at.count; i += 4) {
        const q = [0, 1, 2, 3].map((k) => [...local(at.getX(i + k), at.getZ(i + k)), at.getY(i + k)]);
        const [u, v] = [0, 1].map((n) => q.reduce((sum, p) => sum + p[n] / 4, 0)), half = (Math.max(...q.map((p) => p[0])) - Math.min(...q.map((p) => p[0]))) / 2;
        const back = L.platforms.some((p) => (p.edges[0] < 0 && Math.abs(v - p.a(u)) < 0.3) || (p.edges[1] < 0 && Math.abs(v - p.b(u)) < 0.3));
        if (!back || half < 0.25 || Math.min(...q.map((p) => p[2])) > FLOOR + 1.6) continue;
        posters++;
        const post = posts.find((p) => Math.abs(p.v - v) < 1 && Math.abs(p.u - u) < half + p.half);
        if (post) bad.push(`${st.name}: the advert at ${u.toFixed(2)} behind a post at ${post.u.toFixed(2)}`);
      }
    }
    for (const part of ['outer', 'inner']) stations.drop(s, part);
  }
  assert.ok(posters > 300, `${posters} adverts looked at`);
  assert.deepEqual(bad, []);
});
