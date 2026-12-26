// A ticket hall with any outline, with openings in its floor: src/stations/hall/open.js.
// Run: node --test tests/open.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { open } from '../src/stations/hall/open.js';
import { KIND } from '../src/world/build.js';
import { within } from '../src/stations/hall/outline.js';
import { heights, stage, walk } from './stage.js';

// A hall with a slanted wall, an opening at its long wall with one escalator into it, a way out to the right, and a room that stands in it.
const F = 21, HIGH = 3.5, RIM = 18, OUTLINE = [[0, 0], [40, 0], [40, 6], [44, 10], [44, 14], [0, 14]], WELL = [[10, 0], [20, 0], [20, 5], [10, 5]], BLOCK = [[30, 8], [33, 8], [33, 11], [30, 11]];
const COVER = [[0, 0], [5, 0], [26, 0], [40, 0], [40, 6], [44, 10], [44, 12.2], [37, 12.2], [37, 14], [0, 14]]; // in one corner stairs go up through the ceiling
const plan = {
  y: F, high: HIGH, outline: OUTLINE, openings: [WELL], blocks: [BLOCK], rim: RIM,
  floor: { color: 0xcfc6b4, parts: [{ u0: 6, u1: 24, v0: 0, v1: 6.5, color: 0x222222 }, { u0: 34, color: 0x777777 }] },
  ceiling: { color: 0x6b5a4a, parts: [{ u0: 6, u1: 24, v0: 0, v1: 7, color: 0x4a3c30, slats: 0.25 }], outline: COVER },
  wall: { color: 0xf1f1ee, skirting: 0x151515, band: 0x101010 },
  leave: [[5, 26, -0.1, 0.1]], // somebody else draws the long wall there
  gaps: [{ at: [44, 12], half: 1.5 }], heads: [{ at: [10, 3], half: 0.85 }],
};
plan.outline = [[0, 0], [5, 0], [26, 0], ...OUTLINE.slice(1)];
const hall = stage((t) => open(t, plan)), inside = (u, v) => within([OUTLINE, WELL, BLOCK], u, v), low = stage((t) => open(t, plan), { plain: true });
const places = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const all = places(0.13, 44, 0.71).flatMap((u) => places(0.17, 14, 0.53).map((v) => [u, v]));

test('one stands everywhere in the hall, but not in the openings of its floor', () => {
  for (const [u, v] of all) {
    const y = hall.solids.floor(u, v, F + 0.2, 0.3);
    assert.ok(inside(u, v) ? Math.abs(y - F) < 1e-6 : y === -Infinity, `${y} at ${u.toFixed(2)}, ${v.toFixed(2)}`);
  }
});

test('its floor and its ceiling are drawn once everywhere, without holes and without two of them at the same height', () => {
  for (const { faces } of [hall, low]) for (const [u, v] of all) {
    const up = heights(faces, u, v, 1).filter((y) => Math.abs(y - F) < 0.02), down = heights(faces, u, v, -1).filter((y) => y > F + 2);
    const covered = within([COVER, BLOCK], u, v);
    assert.equal(up.length, inside(u, v) ? 1 : 0, `${up.length} floors at ${u.toFixed(2)}, ${v.toFixed(2)}`);
    assert.ok(covered ? down.length >= 1 : !down.some((y) => y > F + HIGH - 0.01), `${down.length} ceilings at ${u.toFixed(2)}, ${v.toFixed(2)}`);
    if (covered) assert.ok(down[0] > F + 3 && down[0] <= F + HIGH + 0.5, `its height ${down[0]}`);
  }
});

test('each part of the floor and of the ceiling has its own look', () => {
  const at = (list, u, v, y) => list.b.idx.length && list.b.pos.length && (() => {
    for (let i = 0; i < list.b.idx.length; i += 3) {
      const c = [0, 1, 2].map((k) => list.b.idx[i + k]), p = c.map((n) => [list.b.pos[n * 3], list.b.pos[n * 3 + 1], list.b.pos[n * 3 + 2]]);
      if (!p.every((q) => Math.abs(q[1] - y) < 0.01)) continue;
      const [a, b, d] = p, w = (b[0] - a[0]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[0] - a[0]), q = ((u - a[0]) * (d[2] - a[2]) - (v - a[2]) * (d[0] - a[0])) / w, r = ((b[0] - a[0]) * (v - a[2]) - (b[2] - a[2]) * (u - a[0])) / w;
      if (q >= 0 && r >= 0 && q + r <= 1) return (list.b.paint[c[0] * 4] << 16) + (list.b.paint[c[0] * 4 + 1] << 8) + list.b.paint[c[0] * 4 + 2];
    }
    return null;
  })();
  for (const [u, v, color] of [[3, 3, 0xcfc6b4], [8, 3, 0x222222], [12, 6, 0x222222], [36, 2, 0x777777], [42, 11, 0x777777], [28, 12, 0xcfc6b4]]) assert.equal(at(hall, u, v, F), color, `at ${u}, ${v}`);
});

test('slats may be lighter below than at their sides', () => {
  const slats = (side) => { const { b } = stage((t) => open(t, { ...plan, ceiling: { ...plan.ceiling, parts: [{ ...plan.ceiling.parts[0], side }] } })), out = { below: new Set(), beside: new Set() };
    for (let i = 0; i < b.idx.length; i += 3) {
      const c = [0, 1, 2].map((k) => b.idx[i + k]), p = c.map((n) => [b.pos[n * 3], b.pos[n * 3 + 1]]), hex = (b.paint[c[0] * 4] << 16) + (b.paint[c[0] * 4 + 1] << 8) + b.paint[c[0] * 4 + 2];
      if (!p.every(([u, y]) => u > 6.01 && u < 23.99 && y > F + HIGH - 1e-6 && y < F + HIGH + 0.21)) continue;
      if (p.every(([, y]) => Math.abs(y - F - HIGH) < 1e-6)) out.below.add(hex);
      else if (p.every(([u]) => Math.abs(u - p[0][0]) < 1e-6)) out.beside.add(hex);
    }
    return [[...out.below], [...out.beside]];
  };
  assert.deepEqual(slats(undefined), [[0x4a3c30], [0x4a3c30]]);
  assert.deepEqual(slats(0x221c18), [[0x4a3c30], [0x221c18]]);
});

test('a hall can bring the railing around its openings', () => {
  const asked = [], own = stage((t) => open(t, { ...plan, railing: (o, y, a, c, n) => { asked.push([a, c, n]); assert.equal(y, F); } }));
  assert.ok(asked.length >= 3, `${asked.length} pieces`);
  for (const [a, c, n] of asked) {
    const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    assert.ok(inside(m[0] + n[0] * 0.1, m[1] + n[1] * 0.1) && !inside(m[0] - n[0] * 0.1, m[1] - n[1] * 0.1), `at ${m} it does not look into the hall`);
  }
  assert.ok(own.b.idx.length < hall.b.idx.length && own.g.idx.length < hall.g.idx.length, 'and nothing of the usual one is left');
});

test('a floor that shines less mirrors less of the lamps and is as bright as before', () => {
  // The surface adds colour x (glow x 2.4 + lit) as light, and what it mirrors x 1.6 lit, at most all of it: see materials.js.
  const looks = (shine) => { const { b } = stage((t) => open(t, { ...plan, floor: { ...plan.floor, shine } })), at = b.paint.findIndex((c, i) => i % 4 === 0 && c === 0xcf && b.paint[i + 1] === 0xc6) / 4; return { light: (b.paint[at * 4 + 3] / 255) * 2.4 + b.info[at * 4 + 2] / 255, mirrors: Math.min(1, (b.info[at * 4 + 2] / 255) * 1.6) }; };
  const [usual, half] = [looks(undefined), looks(0.5)];
  assert.equal(usual.mirrors, 1);
  assert.ok(Math.abs(half.mirrors - 0.5) < 0.01 && Math.abs(half.light - usual.light) < 0.01, JSON.stringify([usual, half]));
});

test('nobody gets out but where a way begins, and nobody falls into an opening', () => {
  const { solids } = hall, sweep = (a, b) => solids.sweep(a[0], F + 1, a[1], b[0], F + 1, b[1], 0.3);
  // From a place to all sides: they stay in the hall.
  for (const from of [[3, 7], [27, 10], [38, 3], [42, 12.6]]) for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2, to = [from[0] + Math.cos(a) * 60, from[1] + Math.sin(a) * 60], t = sweep(from, to), end = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
    const past = (u) => (from[0] < u && end[0] > u ? from[1] + ((u - from[0]) / (end[0] - from[0])) * (end[1] - from[1]) : NaN);
    const out = Math.abs(past(44) - 12) < 1.5, head = Math.abs(past(10) - 3) < 0.85; // through the gap of the railing: beyond it the sides of the escalator hold them
    if (t === 1 || !inside(...end)) assert.ok(out || head, `from ${from} out at ${end.map((n) => n.toFixed(1))}`);
  }
  assert.equal(sweep([42, 12], [47, 12]), 1, 'the way out is open');
  assert.equal(sweep([7, 3], [13, 3]), 1, 'and the head of the escalator');
  assert.ok(sweep([15, 8], [15, 3]) < 1 && sweep([23, 3], [17, 3]) < 1, 'the other sides of the opening have a railing');
});

test('the dark band under the ceiling goes round every corner, and is closed where it ends', () => {
  const band = (list) => {
    const { pos, paint, idx } = list.b, out = [];
    for (let i = 0; i < idx.length; i += 3) {
      const c = [idx[i], idx[i + 1], idx[i + 2]], o = c[0] * 4;
      if ((paint[o] << 16) + (paint[o + 1] << 8) + paint[o + 2] === plan.wall.band) out.push(c.map((n) => [pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]]));
    }
    return out;
  };
  const over = (faces, u, v) => faces.some(([a, b, c]) => {
    const d = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]);
    if (Math.abs(d) < 1e-6) return false;
    const q = ((u - a[0]) * (c[2] - a[2]) - (v - a[2]) * (c[0] - a[0])) / d, r = ((b[0] - a[0]) * (v - a[2]) - (b[2] - a[2]) * (u - a[0])) / d;
    return q > -1e-6 && r > -1e-6 && q + r < 1 + 1e-6;
  });
  for (const list of [hall, low]) {
    const faces = band(list);
    // The corners of the room that stands in the hall, and the one where the hall gets wider: right before each of them, in the hall.
    for (const [u, v] of [[29.85, 7.85], [33.15, 7.85], [33.15, 11.15], [29.85, 11.15], [39.9, 6.12]]) assert.ok(over(faces, u, v), `a gap before the corner at ${u}, ${v}`);
    for (const [u, v] of [[0.2, 7], [35, 0.2], [31.5, 7.8], [43.8, 10.2], [20, 13.8]]) assert.ok(over(faces, u, v), `none along the wall at ${u}, ${v}`);
    // It does not hang into the way out, and one does not look into it from there.
    assert.ok(!over(faces, 43.8, 12));
    for (const z of [10.5, 13.5]) assert.ok(faces.some((p) => p.every((q) => Math.abs(q[2] - z) < 0.01)), `open at its end at ${z}`);
  }
});

test('behind a block at a wall there is no wall, and beside it the band under the ceiling goes on', () => {
  const block = [[24, 14], [28, 14], [28, 11], [24, 11]], { faces, solids } = stage((t) => open(t, { ...plan, blocks: [block] })), upright = faces.filter(({ n }) => Math.abs(n[1]) < 0.9);
  const at = (u, lo, hi) => upright.filter(({ p }) => p.every((q) => q[2] > 13 && q[1] > lo && q[1] < hi) && Math.min(...p.map((q) => q[0])) < u && Math.max(...p.map((q) => q[0])) > u);
  assert.equal(at(26, F - 1, F + 9).length, 0, 'the wall behind the block');
  for (const u of [12, 38]) {
    assert.ok(at(u, F + 3, F + 4).length >= 2, `the band at ${u}`);
    assert.ok(at(u, F - 1, F + 9).every(({ n }) => n[2] < -0.3), `the wall at ${u} looks into the hall`);
  }
  assert.ok(solids.sweep(26, F + 1, 8, 26, F + 1, 16, 0.3) < 1, 'nobody walks into the block');
});

test('from above one does not look in between a wall and its dark foot', () => {
  // The foot stands a little before the wall. So the wall goes on behind it.
  const walls = hall.faces.filter(({ p, n }) => Math.abs(n[1]) < 0.1 && p.every((q) => Math.abs(q[2] - 14) < 0.005)).flatMap(({ p }) => p.map((q) => q[1]));
  assert.ok(walls.length && Math.min(...walls) < F + 0.2, `it ends ${(Math.min(...walls) - F).toFixed(2)} over the floor`);
});

test('what somebody else draws is only bumped into', () => {
  const walls = (u0, u1) => hall.faces.filter(({ p, n }) => n[2] > 0.9 && p.every(([x, , z]) => Math.abs(z) < 0.03 && x > u0 - 0.01 && x < u1 + 0.01) && Math.max(...p.map((q) => q[1])) > F + 2);
  assert.equal(walls(5, 26).length, 0);
  assert.ok(walls(0, 5).length > 0 && walls(26, 40).length > 0);
  assert.ok(hall.solids.sweep(24, F + 1, 3, 24, F + 1, -3, 0.3) < 1);
});

test('one looks into an opening at closed sides, down to the ceiling below', () => {
  // From above the opening to every side but the long wall something is hit that looks back.
  for (const [n, u, v] of [[[1, 0], 10, 1], [[-1, 0], 20, 2.5], [[0, -1], 15, 5]]) {
    const side = hall.faces.filter(({ p, n: m }) => m[0] * n[0] + m[2] * n[1] > 0.9 && p.every(([x, , z]) => (n[0] ? Math.abs(x - u) : Math.abs(z - v)) < 0.05));
    const ys = side.flatMap(({ p }) => p.map((q) => q[1]));
    assert.ok(Math.min(...ys) <= RIM + 0.01 && Math.max(...ys) >= F - 0.05, `${n}: from ${Math.min(...ys)} to ${Math.max(...ys)}`);
  }
});

test('one walks from one end to the other, around the room and out', () => {
  const y = walk(hall.solids, [[2, 2], [4, 9], [28, 12.5], [35, 12.5], [42, 12], [43.8, 12]], F).y;
  assert.equal(y, F);
});

test('the station knows how far the hall reaches, or people would stop at the edge of what is looked up', () => {
  assert.ok(hall.s.r >= Math.hypot(44, 14));
});

test('weak devices get much less to draw', () => {
  assert.ok(low.b.idx.length < hall.b.idx.length * 0.6, `${low.b.idx.length / 3} of ${hall.b.idx.length / 3} triangles`);
  assert.deepEqual(low.walls, hall.walls);
});

test('lines of light that are far apart are all there on weak devices too, and between two of them lies a dark joint', () => {
  const lines = (every, plain, joint) => {
    const { b } = stage((t) => open(t, { ...plan, ceiling: { ...plan.ceiling, lines: [{ u0: 25, u1: 25 + every * 4, v0: 1, v1: 5, every, joint }] } }), { plain }), out = { light: new Set(), dark: new Set() };
    for (let i = 0; i < b.idx.length; i += 6) { // one flat piece looking down at a time
      const c = [...new Set(b.idx.slice(i, i + 6))].map((n) => [b.pos[n * 3], b.pos[n * 3 + 1], b.pos[n * 3 + 2], b.paint[n * 4 + 3], b.paint[n * 4]]), us = c.map((q) => q[0]), wide = Math.max(...us) - Math.min(...us);
      if (wide > 0.2 || wide < 0.01 || !c.every((q) => Math.abs(q[1] - c[0][1]) < 1e-6 && q[1] > F + HIGH - 0.1 && q[1] < F + HIGH)) continue;
      out[c[0][4] > 200 ? 'light' : 'dark'].add(((Math.max(...us) + Math.min(...us)) / 2).toFixed(2));
    }
    return [[...out.light], [...out.dark]].map((l) => l.map(Number).sort((a, d) => a - d));
  };
  assert.deepEqual(lines(3.5, false, 0.03), [[26.75, 30.25, 33.75, 37.25], [28.5, 32, 35.5]]);
  assert.deepEqual(lines(3.5, true, 0.03), [[26.75, 30.25, 33.75, 37.25], []]);
  assert.equal(lines(2, false)[0].length, 4);
  assert.equal(lines(2, true)[0].length, 2);
});

test('the round lamps shine, also beside lines of light with dark joints between them', () => {
  const lamps = [{ at: [30, 2] }, { at: [30, 13] }], { b } = stage((t) => open(t, { ...plan, ceiling: { ...plan.ceiling, lamps, lines: [{ u0: 26, u1: 40, v0: 4, v1: 6, every: 3.5, joint: 0.03 }] } }));
  for (const { at: [u, v] } of lamps) {
    const own = [...b.idx].filter((n) => Math.hypot(b.pos[n * 3] - u, b.pos[n * 3 + 2] - v) < 0.12 && b.pos[n * 3 + 1] > F + HIGH - 0.1);
    assert.ok(own.length > 12 && own.every((n) => b.paint[n * 4] > 200 && b.paint[n * 4 + 3] > 200), `the lamp at ${u}, ${v}`);
  }
});

test('the tiles of a field can be longer along the hall, there they are as wide as the others', () => {
  const { b } = stage((t) => open(t, { ...plan, floor: { color: 0xcfc6b4, kind: KIND.tile, parts: [{ u0: 34, color: 0x777777, long: 2 }] } })), per = new Map();
  for (let i = 0; i < b.idx.length; i += 3) {
    const c = [0, 1, 2].map((k) => b.idx[i + k]);
    if (!c.every((n) => Math.abs(b.pos[n * 3 + 1] - F) < 1e-6 && b.dir[n * 4 + 1] > 100)) continue;
    for (const [p, q] of [[0, 1], [1, 2]]) {
      const [du, dv, da, dc] = [b.pos[c[p] * 3] - b.pos[c[q] * 3], b.pos[c[p] * 3 + 2] - b.pos[c[q] * 3 + 2], b.uv[c[p] * 2 + 1] - b.uv[c[q] * 2 + 1], b.uv[c[p] * 2] - b.uv[c[q] * 2]];
      if (Math.abs(du) > 0.5) per.set(`${b.paint[c[0] * 4]} along`, da / du);
      if (Math.abs(dv) > 0.5) per.set(`${b.paint[c[0] * 4]} across`, dc / dv);
    }
  }
  for (const [color, along] of [[0xcf, 1], [0x77, 0.5]]) assert.ok(Math.abs(per.get(`${color} along`) - along) < 1e-4 && Math.abs(per.get(`${color} across`) - 1) < 1e-4, JSON.stringify([...per]));
});

test('a floor of panels has a joint every `tile` metres, in all its fields that have no look of their own', () => {
  const { b } = stage((t) => open(t, { ...plan, floor: { color: 0xcfc6b4, kind: KIND.panel, tile: 0.6, parts: [{ u0: 6, u1: 24, v0: 0, v1: 6.5, color: 0x222222, kind: KIND.stone }, { u0: 34, color: 0x777777 }] } }));
  const per = new Map(); // of the panels of a wall one is 1.2 m wide and 0.9 m high
  for (let i = 0; i < b.idx.length; i += 3) {
    const c = [0, 1, 2].map((k) => b.idx[i + k]), at = c.map((n) => [b.pos[n * 3], b.pos[n * 3 + 2], b.uv[n * 2], b.uv[n * 2 + 1]]);
    if (!c.every((n) => Math.abs(b.pos[n * 3 + 1] - F) < 1e-6 && b.dir[n * 4 + 1] > 100)) continue;
    const color = b.paint[c[0] * 4], kind = b.info[c[0] * 4];
    for (const [p, q] of [[0, 1], [1, 2]]) {
      if (Math.abs(at[p][0] - at[q][0]) > 0.5) per.set(`${color} ${kind} along`, (at[p][3] - at[q][3]) / (at[p][0] - at[q][0]));
      if (Math.abs(at[p][1] - at[q][1]) > 0.5) per.set(`${color} ${kind} across`, (at[p][2] - at[q][2]) / (at[p][1] - at[q][1]));
    }
  }
  for (const [color, kind, along, across] of [[0xcf, KIND.panel, 0.9 / 0.6, 1.2 / 0.6], [0x77, KIND.panel, 0.9 / 0.6, 1.2 / 0.6], [0x22, KIND.stone, 1, 1]]) {
    assert.ok(Math.abs(per.get(`${color} ${kind} along`) - along) < 1e-4 && Math.abs(per.get(`${color} ${kind} across`) - across) < 1e-4, JSON.stringify([...per]));
  }
});
