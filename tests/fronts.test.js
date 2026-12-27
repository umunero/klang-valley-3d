// The boards over the stairs from the street: which lines stop there, and which trains, where the stairs lead to one platform only.
// Run: node --test tests/fronts.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { createCanvas } from '@napi-rs/canvas';
import { toWorld } from '../shared/station.js';
import { PART, SPONSORS, stationSigns } from '../src/transit/signs.js';
import { by, network, stations, world } from './place.js';

// All words in one piece of the picture of a station, with the dots they cover: [words, left, right, top, bottom].
function words(st, part, look) {
  const seen = [], make = document.createElement;
  let canvas;
  document.createElement = () => {
    canvas = createCanvas(1, 1);
    const g = canvas.getContext('2d'), write = g.fillText.bind(g);
    g.fillText = (text, x, y) => {
      const { width } = g.measureText(text), left = g.textAlign === 'center' ? x - width / 2 : x, high = parseFloat(/(\d+)px/.exec(g.font)[1]) * 0.72;
      seen.push([text, left, left + width, y - high / 2, y + high / 2]);
      write(text, x, y);
    };
    canvas.getContext = () => g;
    return canvas;
  };
  try {
    stationSigns(st, network.lines, look);
  } finally {
    document.createElement = make;
  }
  const [x0, y0, x1, y1] = PART[part].map((v, i) => v * (i % 2 ? canvas.height : canvas.width));
  return { box: [x0, x1, y0, y1], all: seen.filter(([, l, , t]) => l >= x0 - 1 && l < x1 && t >= y0 && t < y1) };
}

test('the board over the stairs from the street has the numbers of all lines that stop there', () => {
  for (const st of network.stations) {
    const { box, all } = words(st, 'front'), text = all.map((w) => w[0]);
    for (const want of [st.name, ...Object.values(st.codes)]) assert.ok(text.includes(want), `${st.name}: "${want}" is not on it, only ${text.join(' | ')}`);
    all.sort((p, q) => p[1] - q[1]);
    // The sponsor of a station is a second line under its name, the only words that do not stand in the one row.
    const under = all.filter((w) => Object.values(SPONSORS).includes(w[0])), row = all.filter((w) => !under.includes(w));
    for (const [w, l, r, t, b] of under) {
      const name = row.find((o) => o[0] === st.name);
      assert.ok(l >= box[0] + 15 && r <= box[1] - 15 && b < box[3] - 8, `${st.name}: "${w}" goes over the edge`);
      assert.ok(t > name[4] + 8, `${st.name}: "${w}" is written over its name`);
      for (const o of row) assert.ok(o === name || l > o[2] + 8 || r < o[1] - 8, `${st.name}: "${w}" is written over "${o[0]}"`);
    }
    for (const [i, [w, l, r, t, b]] of row.entries()) {
      assert.ok(l >= box[0] + 15 && r <= box[1] - 15 && t > box[2] + 8 && b < box[3] - 8, `${st.name}: "${w}" goes over the edge`);
      assert.ok(!i || l > row[i - 1][2] + 8, `${st.name}: "${w}" is written over "${row[i - 1]?.[0]}"`);
      if (w === st.name) assert.ok(b - t > 22, `${st.name}: its name is only ${(b - t).toFixed(0)} dots high`);
    }
  }
});

// The boards of one kind in a station: [middle along the platform, up from the rails, across it, and where they face there: u, v].
function hung(s, part) {
  const { tx, tz } = s.st, [x0, y0, x1, y1] = PART[part], out = [];
  for (const { material, geometry: { attributes: { position: p, uv } } } of s.inner.objects) {
    if (material !== s.inner.material) continue;
    for (let i = 0; i + 3 < p.count; i += 4) {
      const at = [0, 1, 2, 3].map((k) => [uv.getX(i + k), 1 - uv.getY(i + k)]);
      if (!at.every(([a, b]) => a > x0 - 1e-3 && a < x1 + 1e-3 && b > y0 - 1e-3 && b < y1 + 1e-3)) continue;
      const c = [0, 1, 2, 3].map((k) => [p.getX(i + k) * tx + p.getZ(i + k) * tz, p.getY(i + k), p.getZ(i + k) * tx - p.getX(i + k) * tz]);
      const [a, b, d] = c, n = [0, 1, 2].map((k) => (b[(k + 1) % 3] - a[(k + 1) % 3]) * (d[(k + 2) % 3] - a[(k + 2) % 3]) - (b[(k + 2) % 3] - a[(k + 2) % 3]) * (d[(k + 1) % 3] - a[(k + 1) % 3])), long = Math.hypot(...n);
      out.push([...[0, 1, 2].map((k) => (c[0][k] + c[1][k] + c[2][k] + c[3][k]) / 4), n[0] / long, n[2] / long, Math.max(...c.map((q) => q[1])) - Math.min(...c.map((q) => q[1]))]);
    }
  }
  return out;
}

test('at Masjid Jamek each of the two stairs from the street says which trains leave from the only platform it leads to', () => {
  const s = stations.list[by('AG7').id];
  stations.need(s);
  for (const e of s.exits) {
    const { step, run, top } = e.shape, foot = [top[0] + step[0] * (run + 0.36), top[1] + step[1] * (run + 0.36)], stop = s.edges.find((q) => q.platform === (e.side < 0 ? 0 : 1)).stops[0];
    const near = (part) => hung(s, part).filter(([u, , v]) => Math.hypot(u - foot[0], v - foot[1]) < 0.3);
    const [front] = near('front'), [trains] = near(`dir${stop.d}`), wrong = near(`dir${1 - stop.d}`);
    assert.ok(front && trains && !wrong.length, `exit ${e.name}: ${near('front').length} with the name, ${near(`dir${stop.d}`).length} with the right trains, ${wrong.length} with the wrong ones`);
    for (const [, , , a, c] of [front, trains]) assert.ok(a * step[0] + c * step[1] > 0.99, `exit ${e.name}: the board does not face the street`);
    const gap = front[1] - front[5] / 2 - (trains[1] + trains[5] / 2);
    assert.ok(gap >= 0 && gap < 0.1, `exit ${e.name}: the trains stand ${gap.toFixed(2)} m below the name`);
    assert.ok(trains[1] - trains[5] / 2 > s.L.hall.y - e.drop + 2.25, `exit ${e.name}: one bumps into the board`);
    // The camera does not get into them.
    for (const [u, y, v, a, c] of [front, trains]) {
      const [[x0, z0], [x1, z1]] = [0.5, -0.5].map((k) => toWorld(s.st, u + a * k, v + c * k));
      assert.ok(world.solids.clear(x0, s.st.y + y, z0, x1, s.st.y + y, z1) < 1, `exit ${e.name}: a hole behind the board`);
    }
  }
});

test('elsewhere the stairs from the street lead to both platforms, and only the name hangs over them', () => {
  for (const code of ['AG8', 'KG17', 'KJ14', 'MR4']) {
    const s = stations.list[by(code).id];
    stations.need(s);
    for (const e of s.exits.filter((q) => q.shape)) {
      const { step, run, top } = e.shape, foot = [top[0] + step[0] * (run + 0.36), top[1] + step[1] * (run + 0.36)];
      for (const part of ['dir0', 'dir1']) assert.ok(!hung(s, part).some(([u, , v]) => Math.hypot(u - foot[0], v - foot[1]) < 0.3), `${code}, exit ${e.name}`);
    }
  }
});
