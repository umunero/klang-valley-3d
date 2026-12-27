// What one sees on the floors of all stations with their looks, on strong and on weak devices: what is painted or laid on a floor shows its
// face upwards, and nothing stands on air over the opening of a stair. Run: node --test tests/floors.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, STAIR } from '../shared/station.js';
import { Stations } from '../src/transit/stations.js';

await import('./looks.js');
const { network, stations, world } = await import('./place.js');
const weak = new Stations(network, world, { keepClear() {} }, { plain: true, shadows: false, shells: 100, halls: 100 });

// All triangles of a part of a station, each as three corners [along the platform, up from the rails, across it], and their colour.
function* triangles({ st: { tx, tz }, ...s }, part) {
  for (const { geometry: { attributes: { position: p, aPaint: c }, index } } of s[part].objects) {
    if (!index) continue;
    const corner = (i) => [p.getX(i) * tx + p.getZ(i) * tz, p.getY(i), p.getZ(i) * tx - p.getX(i) * tz];
    for (let i = 0; i + 2 < index.count; i += 3) {
      const [a, b, d] = [0, 1, 2].map((k) => index.getX(i + k));
      yield [[corner(a), corner(b), corner(d)], c ? [0, 1, 2].map((k) => c.array[a * c.itemSize + k].toString(16).padStart(2, '0')).join('') : 'a board'];
    }
  }
}

const span = (q) => [Math.min(q.u0, q.u1), Math.max(q.u0, q.u1)];

for (const [name, all] of [['', stations], [', on weak devices', weak]]) {
  const down = [], hanging = [], inside = [];
  let flat = 0, posts = 0;
  for (const s of all.list) {
    for (const other of all.list) other.away = Infinity;
    all.need(s);
    const code = Object.values(s.st.codes)[0], { L } = s, floors = [...new Set([...(s.st.ys ?? [s.st.y]).map((y) => FLOOR + y - s.st.y), L.hall?.y, s.own?.file.hall?.y].filter((y) => y !== undefined))];
    const signs = [], feet = []; // boxes, as the least and the most along the platform and across it
    for (const part of ['inner', 'outer']) {
      for (const [[a, b, c], color] of triangles(s, part)) {
        const box = [0, 2].flatMap((k) => [Math.min(a[k], b[k], c[k]), Math.max(a[k], b[k], c[k])]);
        const low = Math.min(a[1], b[1], c[1]), high = Math.max(a[1], b[1], c[1]);
        if (L.raised && part === 'inner' && color === 'a board' && low > FLOOR + 2 && low < FLOOR + 3 && high - low > 0.2) signs.push(box);
        if (part === 'inner' && high - low < 0.002) {
          const area = ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / 2; // more than 0: it looks up
          const floor = floors.find((y) => low > y + 0.002 && low < y + 0.04);
          if (floor === undefined || Math.abs(area) < 0.02) continue;
          flat++;
          if (area < 0) down.push(`${code}: ${color}, ${(low - floor).toFixed(3)} m over the floor at ${a.map((n) => n.toFixed(1))}`);
        } else if (L.raised && Math.abs(low - FLOOR) < 0.03 && high > FLOOR + 1.5) {
          posts++;
          if (part === 'outer' && box[1] - box[0] < 0.4 && box[3] - box[2] < 0.4) feet.push(box);
          const over = L.stairs.some((q) => [a, b, c].every(([u, , v]) => u > span(q)[0] + 0.05 && u < span(q)[1] - 0.05 && Math.abs(v - q.v) < STAIR / 2 + 0.02));
          if (over) hanging.push(`${code}: ${color} at ${a.map((n) => n.toFixed(1))}`);
        }
      }
    }
    for (const [u0, u1, v0, v1] of feet) if (signs.some((q) => q[0] < u1 - 0.005 && q[1] > u0 + 0.005 && q[2] < v1 - 0.005 && q[3] > v0 + 0.005)) inside.push(`${code}: at ${u0.toFixed(2)}, ${v0.toFixed(2)}`);
    for (const part of ['inner', 'outer']) all.drop(s, part);
  }

  test(`what lies on the floor of a platform or a ticket hall looks up${name}`, () => {
    assert.ok(flat > 1000, `only ${flat} flat pieces looked at`);
    assert.equal(down.length, 0, `${down.length} look down, such as ${down.slice(0, 4).join(' | ')}`);
  });

  test(`nothing stands on the platform where a stair leaves it open${name}`, () => {
    assert.ok(posts > 1000, `only ${posts} pieces looked at`);
    assert.equal(hanging.length, 0, `${hanging.length} pieces over a stair, such as ${hanging.slice(0, 4).join(' | ')}`);
  });

  test(`no post of a roof stands in a sign that hangs over the platform${name}`, () => {
    assert.equal(inside.length, 0, `${inside.length} pieces in a sign, such as ${[...new Set(inside)].slice(0, 9).join(' | ')}`);
  });
}
