// Wherever one walks from the ticket hall of a raised station to the street, a floor is drawn under one's feet: on the passage behind the hall, on the bridge,
// the landing and the stairs of every exit. What carries the player is the same at all stations, but a station or a line may draw its own ways (`ways` of
// its shell, see src/stations/README.md), and can forget a piece. Run: node --test tests/underfoot.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { toWorld } from '../shared/station.js';

await import('./looks.js');
const { stations } = await import('./place.js'), { look } = await import('./drawn.js');

const holes = [];
let places = 0, ways = 0;
for (const plain of [false, true]) for (const s of stations.list.filter(({ st }) => st.kind === 'high')) { // plain: for weak devices
  const { st, L } = s, code = Object.values(st.codes)[0] + (plain ? ' on weak devices' : '');
  stations.quality.plain = plain;
  for (const other of stations.list) other.away = Infinity;
  stations.need(s);
  const { around, seen } = look([st]), Y = L.hall.y;

  // From a to b, along the platform and across it, on three lanes; the floor falls by `drop`.
  const walk = (name, a, b, drop = 0) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(long / 0.9)), [p, q] = [(b[0] - a[0]) / (long || 1), (b[1] - a[1]) / (long || 1)], bad = [];
    for (let i = 0; i <= n; i++) for (const aside of [-1.1, 0, 1.1]) {
      const [x, z] = toWorld(st, a[0] + p * long * (i / n) - q * aside, a[1] + q * long * (i / n) + p * aside), y = st.y + Y - drop * (i / n);
      around({ x, y, z }, 0.9);
      places++;
      // A seam between two pieces is no hole: 4 cm before it or behind it there is a floor.
      if ([0, 0.04, -0.04].every((d) => { const [dx, dz] = [(p * st.tx - q * st.tz) * d, (p * st.tz + q * st.tx) * d]; return !seen(x + dx, y + 0.5, z + dz, x + dx, y - 0.4, z + dz); })) bad.push(((i / n) * long).toFixed(1));
    }
    if (bad.length) holes.push(`${code} ${name}: ${bad.length} places without a floor, ${bad[0]} to ${bad.at(-1)} m along it`);
  };
  for (const { name, drop, shape: { start, corner, top, foot, gallery } } of s.exits) {
    ways++;
    if (gallery) walk(`passage to ${name}`, [gallery.u0 + Math.sign(gallery.u0) * 0.2, gallery.v], [gallery.u1, gallery.v]);
    walk(`bridge of ${name}`, start, corner);
    walk(`landing of ${name}`, corner, top);
    if (drop > 0.4) walk(`stairs of ${name}`, [top[0] + (foot[0] - top[0]) * 0.02, top[1] + (foot[1] - top[1]) * 0.02], [top[0] + (foot[0] - top[0]) * 0.98, top[1] + (foot[1] - top[1]) * 0.98], drop);
  }
  for (const part of ['inner', 'outer']) stations.drop(s, part);
}

test('on every way from the ticket hall to the street there is a floor under the feet', () => {
  assert.ok(ways > 400 && places > 30000, `${ways} ways and ${places} places looked at`);
  assert.equal(holes.length, 0, `${holes.length} with holes: ${holes.slice(0, 8).join(' | ')}`);
});
