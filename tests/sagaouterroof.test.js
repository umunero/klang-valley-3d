// The roof of the first Proton Saga from outside: src/life/sagatop.js and sagasides.js. Its heights were measured on photos of a real one, from the side, from the front and from behind.
// This says that it is as high and as round as on them, that its lining stays below it, that the windows at both ends lie in black rubber, and where the aerial stands.
// Run: node --test tests/sagaouterroof.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BONE, movingShape } from '../src/life/carparts.js';
import { close, dot, first, parts } from './carlook.js';

const { triangles } = parts(movingShape({ id: 'saga' })), of = (wanted) => ({ triangles: triangles.filter(wanted) }), body = of((t) => t.part !== BONE.driver && (t.part < BONE.door || t.part >= BONE.door + 4));
const PAINT = 20, GLASS = 9, BLACK = 42, above = (x, z) => { const hit = first(body, [x, 3, z], [0, -1, 0]); return { y: 3 - hit.away, piece: hit.piece, kind: hit.piece.corners[0].kind }; };

test('the roof is as high as on the photo from the side, from the windscreen to the rear window', () => {
  for (const [x, y] of [[0.1, 1.3517], [0.02, 1.355], [-0.1, 1.3608], [-0.28, 1.3653], [-0.42, 1.3678], [-0.55, 1.366], [-0.7, 1.362], [-0.8, 1.3575], [-0.88, 1.352], [-0.94, 1.3395]]) close(above(x, 0).y, y, 0.002, `the middle of the roof at ${x}`);
  // It falls to its sides, more in the middle than at both ends
  for (const [x, fall] of [[0.1, 0.0165], [-0.45, 0.0185], [-0.88, 0.015]]) close(above(x, 0).y - above(x, 0.465).y, fall, 0.003, `how far it falls to its side at ${x}`);
});

test('nothing but paint lies on top of the roof, and its lining stays well below', () => {
  const wrong = [];
  for (let x = -0.93; x < 0.26; x += 0.0101) for (const z of [0, 0.07, 0.15, 0.21, 0.28, 0.34, 0.38, 0.4, 0.425, 0.44, 0.455]) {
    const { y, piece, kind } = above(x, -z); // on the left side is no aerial
    if (kind !== PAINT || piece.n[1] <= 0) { wrong.push(`${piece.what} at ${x.toFixed(3)} ${z}`); continue; }
    const next = first(body, [x, y - 1e-4, -z], [0, -1, 0]);
    if (next.away < 0.005) wrong.push(`${next.what} only ${(next.away * 1000).toFixed(1)} mm below at ${x.toFixed(3)} ${z}`);
  }
  assert.deepEqual(wrong, []);
});

test('the windscreen and the rear window lie in black rubber, with one thin light line at the edge of the roof', () => {
  // Along the middle of the car, and at half the height of the pillars: from the paint to the glass
  const kinds = (from, to, way) => { const seen = []; for (let i = 0; i <= 400; i++) { const hit = first(body, from.map((v, k) => v + ((to[k] - v) * i) / 400), way), c = hit?.piece.corners[0]; if (c) seen.push(c.kind === BLACK && c.hex > 0x404040 ? 'light' : c.kind); } return seen; };
  const long = (list, what) => list.filter((k) => k === what).length;
  for (const [what, from, to, way, step] of [['in front', [0.31, 3, 0], [0.37, 3, 0], [0, -1, 0], 0.06], ['behind', [-0.94, 3, 0], [-1, 3, 0], [0, -1, 0], 0.06]]) {
    const seen = kinds(from, to, way);
    assert.ok(seen.includes(PAINT) && seen.includes(GLASS) && seen.includes(BLACK), `${what}: ${[...new Set(seen)]}`);
    assert.ok((long(seen, 'light') * step) / 400 < 0.0045, `the light line ${what} is thin`);
  }
  for (const [what, x, y] of [['the pillar in front', 0.43, 1.184], ['the pillar behind', -1.15, 1.164]]) {
    const seen = kinds([x, y + 1.6, 0.7], [x, y + 1.6, 0.4], [0, -1, 0]);
    assert.ok(!seen.includes('light') && !seen.includes(41) && !seen.includes(40), `no light strip beside ${what}`);
    assert.ok(long(seen, BLACK) > 8, `black rubber beside ${what}`);
  }
});

test('the aerial stands on the front of the roof, on the right side, and leans back to the middle', () => {
  const rod = body.triangles.flatMap((t) => t.corners).reduce((a, b) => (b.at[1] > a.at[1] ? b : a)).at;
  for (const [k, at] of [-0.6, 1.805, 0.141].entries()) close(rod[k], at, 0.015, `the tip of the aerial, ${'xyz'[k]}`);
  assert.equal(above(0.155, 0.4355).kind, BLACK);
  assert.equal(above(0.155, -0.4355).kind, PAINT);
});

test('the flap for the petrol looks the way the wing does, all in one', () => {
  const flap = triangles.filter((t) => t.part === BONE.flap && t.corners[0].kind === PAINT && t.n[2] < 0), ways = new Map(), turned = (a, b) => (Math.acos(Math.min(1, dot(a, b) / Math.hypot(...a) / Math.hypot(...b))) * 180) / Math.PI;
  assert.ok(flap.length > 50);
  for (const t of flap) for (const { at, dir } of t.corners) { const k = Array.from(at, (v) => v.toFixed(4)).join(); ways.set(k, [...(ways.get(k) ?? []), dir]); }
  for (const [k, [one, ...rest]] of ways) for (const dir of rest) assert.ok(turned(one, dir) < 1, `two pieces of the flap look in two ways at ${k}`);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, at = (far) => first({ triangles }, [-1.282 + Math.cos(a) * far, 0.816 + Math.sin(a) * far, -3], [0, 0, 1]).piece, mean = (t) => [0, 1, 2].map((k) => t.corners.reduce((sum, c) => sum + c.dir[k] / Math.hypot(...c.dir), 0));
    assert.equal(at(0.06).part, BONE.flap);
    assert.ok(turned(mean(at(0.06)), mean(at(0.075))) < 9, `the flap and the wing beside it at ${i}`);
  }
});
