// What one sees when a door or the petrol flap of the first Proton Saga from 1990 is open: src/life/sagaedge.js, sagaframe.js, sagaflap.js.
// The owner had found flat bands at the end of a door and a hole with twelve corners. Whether it looks like the photos, only an eye can tell. This says that the hole is round, that the ends of the doors are, and that nothing has a crack.
// Run: node --test tests/sagaopen.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { C, LACQUER } from '../src/life/cabinpaint.js';
import { bonesOf, restPose } from '../src/life/carmoves.js';
import { BONE, movingShape } from '../src/life/carparts.js';
import { K } from '../src/life/carshapes.js';
import { STRIP } from '../src/life/outsidepaint.js';
import { NOTHING, caster, close, dot, first, parts, photo } from './carlook.js';

const shape = movingShape({ id: 'saga' }), { triangles } = parts(shape), of = (wanted) => ({ triangles: triangles.filter(wanted) }), lengthOf = (v) => Math.hypot(...v);
const PETROL = [-1.282, 0.816], AT = 0.0714; // the middle of the hole in the wing, and where its edge begins to roll in
const around = (r, n, [x, y] = PETROL) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r]);

test('the hole for the petrol is round, and the wing around it has no crack', () => {
  const wing = of((t) => t.part === BONE.body && t.corners.some(({ at: [x, y, z] }) => z < 0 && Math.abs(x - PETROL[0]) < 0.35 && Math.abs(y - PETROL[1]) < 0.3)), look = ([x, y]) => first(wing, [x, y, -1.2], [0, 0, 1]);
  const skin = (r, n) => around(r, n).map(look);
  // Past its edge one sees paint everywhere, without a jump
  for (const r of [0.0722, 0.075, 0.08, 0.09, 0.1]) {
    const hits = skin(r, 720);
    hits.forEach((hit, i) => {
      assert.equal(hit?.what, 'body', `${r} from the middle, ${i / 2} degrees`);
      const [far, next] = [hit.away, hits[(i + 1) % 720].away];
      assert.ok(Math.abs(far - next) < 0.0006, `a step of ${((far - next) * 1000).toFixed(2)} mm at ${i / 2} degrees, ${r} from the middle`);
    });
  }
  // Within it one looks into the bowl, all around at the same distance from the middle
  const edge = around(1, 72, [0, 0]).map(([c, s]) => { let r = 0.074; while (look([PETROL[0] + c * r, PETROL[1] + s * r])?.what === 'body') r -= 0.0002; return r; });
  assert.ok(Math.max(...edge) - Math.min(...edge) < 0.0007, `the hole is ${(Math.min(...edge) * 1000).toFixed(1)} to ${(Math.max(...edge) * 1000).toFixed(1)} mm big`);
  close(Math.max(...edge), AT, 0.001, 'how big the hole is');
});

test('the petrol flap closes the hole, and swings out of it without going through the wing', () => {
  const wing = of((t) => t.part === BONE.body && t.what === 'body' && t.corners.some(({ at: [x, y, z] }) => z < 0 && Math.abs(x - PETROL[0]) < 0.45 && Math.abs(y - PETROL[1]) < 0.3));
  const flap = triangles.filter((t) => t.part === BONE.flap), places = [...new Map(flap.flatMap((t) => t.corners).map(({ at }) => [Array.from(at, (v) => v.toFixed(4)).join(), Array.from(at)])).values()], disc = places.filter(([x, y]) => lengthOf([x - PETROL[0], y - PETROL[1]]) < 0.067);
  const shut = around(0.0652, 72).map(([x, y]) => first({ triangles: flap }, [x, y, -1.2], [0, 0, 1]));
  assert.ok(shut.every((hit) => hit?.what === 'body'), 'it is painted up to its edge');
  const wide = Math.max(...disc.map(([x, y]) => lengthOf([x - PETROL[0], y - PETROL[1]])));
  assert.ok(AT - 0.0026 - wide > 0.0015 && AT - 0.0026 - wide < 0.0035, `the gap around it is ${((AT - 0.0026 - wide) * 1000).toFixed(1)} mm wide`);
  let last = 0;
  for (let t = 0.05; t <= 1.001; t += 0.05) {
    const bones = bonesOf(shape.joints, { ...restPose(), flap: t }), [body, own] = [BONE.body, BONE.flap].map((b) => bones.subarray(b * 16, b * 16 + 16));
    // Where the flap is now, as a place on the car
    const there = ([x, y, z]) => { const p = [0, 1, 2].map((k) => own[k] * x + own[k + 4] * y + own[k + 8] * z + own[k + 12] - body[k + 12]); return [0, 1, 2].map((k) => body[k * 4] * p[0] + body[k * 4 + 1] * p[1] + body[k * 4 + 2] * p[2]); };
    const now = disc.map(there), behind = now.filter((p) => { const hit = first(wing, p, [0, 0, -1]); return hit && !hit.outside && hit.away > 0.001; });
    assert.deepEqual(behind.slice(0, 4).map((p) => p.map((v) => v.toFixed(4)).join()), [], `${Math.round(t * 100)} % open: behind the skin of the wing`);
    const out = Math.max(...now.map((p) => -p[2]));
    assert.ok(out > last - 0.002, 'it goes on outwards'); last = Math.max(last, out);
  }
  assert.ok(last > 0.86, `open it stands out to ${last.toFixed(3)}`);
});

test('with all doors shut one sees no daylight from the seats, and nowhere the bare back of the paint', () => {
  const look = caster(triangles.filter((t) => t.part !== BONE.driver)), bare = [];
  for (const eye of [[0.1, 1.05, 0.36], [0.1, 1.05, -0.36], [0.15, 0.85, 0], [-0.62, 1, 0.36], [-0.62, 1, -0.36], [-0.5, 0.75, 0], [0.36, 1, 0.3], [0.36, 1, -0.3]]) {
    for (let up = -89.5; up < 90; up++) {
      const n = Math.max(4, Math.round(360 * Math.cos((up * Math.PI) / 180)));
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.31) / n) * Math.PI * 2, b = (up * Math.PI) / 180, way = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], hit = look(eye, way);
        if (!hit || (hit.piece.corners[0].kind === K.paint && !hit.outside)) bare.push(`from ${eye} at ${hit ? eye.map((v, k) => (v + way[k] * hit.away).toFixed(2)) : `nothing towards ${way.map((v) => v.toFixed(2))}`}`);
      }
    }
  }
  assert.deepEqual(bare.slice(0, 8), [], `${bare.length} rays`);
});

test('behind the rear window the paint of the door meets that of the body at one height', () => {
  const skin = caster(triangles.filter((t) => t.corners[0].kind === K.paint)), [from, to] = [[-1.1385, 0.997], [-0.8155, 1.297]], far = lengthOf([to[0] - from[0], to[1] - from[1]]), side = [(to[1] - from[1]) / far, -(to[0] - from[0]) / far];
  for (const s of [1, -1]) for (let t = 0.03; t < 0.97; t += 0.02) {
    const [in2, in1, out1, out2] = [0.012, 0.004, -0.004, -0.012].map((d) => skin([from[0] + (to[0] - from[0]) * t + side[0] * d, from[1] + (to[1] - from[1]) * t + side[1] * d, s * 1.2], [0, 0, -s]));
    assert.ok(in1.piece.part === BONE.door + (s > 0 ? 2 : 3) && out1.piece.part === BONE.body, `${t.toFixed(2)}: part ${in1.piece.part} beside part ${out1.piece.part}`);
    // The car leans in there, on both sides of the line and across it alike
    const step = out1.away - in1.away - (in1.away - in2.away + out2.away - out1.away) / 2;
    assert.ok(Math.abs(step) < 0.0008, `${t.toFixed(2)}: a step of ${(step * 1000).toFixed(1)} mm`);
  }
});

// All pieces of a list that hang together, the biggest first
function together(list) {
  const up = new Map(), root = (k) => { while (up.get(k) !== k) k = up.get(k); return k; }, key = ({ at }) => Array.from(at, (v) => Math.round(v * 10000)).join(), out = new Map();
  for (const { corners } of list) { const keys = corners.map(key); for (const k of keys) if (!up.has(k)) up.set(k, k); for (const k of keys) up.set(root(k), root(keys[0])); }
  for (const t of list) { const k = root(key(t.corners[0])); if (!out.has(k)) out.set(k, []); out.get(k).push(t); }
  return [...out.values()].sort((a, b) => b.length - a.length);
}

// Each opening has a tube, and a thin lip that goes around with it. Both are of the same black rubber
const RUBBER = 0x0c0d0e, rubber = (s) => triangles.filter((t) => t.part === BONE.body && t.corners[0].kind === C.hide && t.corners[0].hex === RUBBER && t.a[2] * s > 0.4 && t.a[0] > -1.2 && t.a[0] < 0.9);
test('one tube of rubber goes around the opening of each door, in one piece', () => {
  for (const s of [1, -1]) {
    const pieces = together(rubber(s)).map((piece) => [0, 1].map((k) => { const v = piece.flatMap((t) => t.corners.map((c) => c.at[k])); return [Math.min(...v), Math.max(...v)]; }));
    for (const [name, from, to] of [['front', -0.2, 0.8], ['rear', -1.07, -0.22]]) assert.ok(pieces.some(([x, y]) => x[0] < from && x[1] > to && y[0] < 0.33 && y[1] > 1.31), `the ${name} opening, ${s > 0 ? 'right' : 'left'}`);
  }
});

test('beside the pillar between the doors the tube runs in one even curve, as two photos show it', () => {
  // How far forward its middle lies at a height, and how far out. Measured on the photos, for the right side
  const places = [[1.04, -0.1604, 0.6545], [0.96, -0.1502, 0.6794], [0.88, -0.1407, 0.6894], [0.8, -0.1241, 0.6942], [0.72, -0.1068, 0.6959], [0.64, -0.0944, 0.6947], [0.56, -0.0857, 0.6921]], tube = { triangles: rubber(1) };
  const seen = places.map(([y, x, z]) => { const hit = first(tube, [x, y, 1], [0, 0, -1]); return { y, x, out: 1 - hit.away, z }; });
  for (const { y, out, z } of seen) close(out, z + 0.0094, 0.0025, `the front of the tube at the height ${y}`);
});

test('while the doors are shut nobody sees that rubber from outside', () => {
  const { solid, glass } = shape, all = () => true, found = [];
  for (const [degrees, up] of [[15, 0.12], [45, 0.35], [80, 0.12], [90, 0], [100, 0.3], [135, 0.35], [165, 0.12], [-30, 0.12], [-100, 0.12], [-150, 0.12]]) {
    const [turn, high] = [(degrees * Math.PI) / 180, up], { near, who } = photo(solid, all, turn, high), pane = photo(glass, all, turn, high).near; let dots = 0;
    for (let i = 0; i < near.length; i++) {
      if (near[i] === NOTHING || pane[i] > near[i]) continue;
      const v = solid.idx[who[i]], hex = [0, 1, 2].reduce((sum, k) => sum * 256 + Math.round(solid.paint[v * 4 + k]), 0);
      if (Math.floor(solid.more[v * 4 + 3] + 0.0005) === BONE.body && solid.info[v * 4] === C.hide && hex === RUBBER) dots++;
    }
    if (dots > 4) found.push(`${degrees} degrees: ${dots} dots`); // of 5 mm each
  }
  assert.deepEqual(found, []);
});

test('the end of an open door is a pressed sheet with bends, no flat wall', () => {
  const unit = (v) => Array.from(v, (x) => x / lengthOf(v));
  for (const [i, from, heights] of [[0, -0.6, [0.42, 0.5, 0.56, 0.72, 0.8]], [1, -0.6, [0.42, 0.5, 0.56, 0.72, 0.8]], [2, -1.5, [0.6, 0.7, 0.8]], [3, -1.5, [0.6, 0.7, 0.8]]]) {
    const door = of((t) => t.part === BONE.door + i && t.a[0] < from + 0.8), s = i % 2 ? -1 : 1;
    for (const y of heights) {
      const row = [];
      for (let z = 0.81; z > 0.685; z -= 0.001) { const hit = first(door, [from, y, z * s], [1, 0, 0]); if (hit && hit.piece.corners[0].kind === LACQUER) row.push({ z, x: from + hit.away, light: hit.u, look: unit([0, 1, 2].map((k) => hit.piece.corners.reduce((sum, c, j) => sum + unit(c.dir)[k] * hit.share[j], 0))) }); }
      const name = `door ${i}, ${y} m up`, xs = row.map((r) => r.x);
      assert.ok(row.length > 60, `${name}: only ${row.length} mm of painted sheet`);
      // It begins at the edge of the door and goes in deep, to the strip on which the seal lies
      assert.ok(Math.max(...xs) - Math.min(...xs) > 0.03, `${name}: ${((Math.max(...xs) - Math.min(...xs)) * 1000).toFixed(0)} mm deep`);
      // It looks into many directions, and in its corners less light arrives
      const ways = row.reduce((list, { look }) => (list.length && dot(list.at(-1), look) > 0.94 ? list : [...list, look]), []), light = row.map((r) => r.light);
      assert.ok(ways.length >= 3, `${name}: ${ways.length} directions`);
      assert.ok(Math.max(...light) - Math.min(...light) > 0.3, `${name}: the light is the same everywhere`);
    }
  }
});

test('the sheet that is folded in at the edge of a door meets its paint', () => {
  const key = (p) => Array.from(p, (v) => Math.round(v * 1e5)).join(), less = (a, b) => a.map((v, k) => v - b[k]);
  const far = (p, [a, b]) => { const way = less(b, a), t = Math.max(0, Math.min(1, dot(less(p, a), way) / dot(way, way))); return lengthOf(less(p, a.map((v, k) => v + way[k] * t))); };
  for (const part of [BONE.door, BONE.door + 2]) {
    // The free edges of a layer: those sides that only one of its triangles has
    const edges = (wanted) => {
      const sides = new Map();
      for (const t of triangles) if (t.part === part && wanted(t)) t.corners.forEach(({ at }, k) => { const [a, b] = [at, t.corners[(k + 1) % 3].at].map((p) => Array.from(p)), name = [key(a), key(b)].sort().join('|'); if (key(a) !== key(b)) sides.set(name, sides.has(name) ? null : [a, b]); });
      return [...sides.values()].filter(Boolean);
    };
    const paint = edges((t) => t.what === 'body'), sheet = edges((t) => t.corners[0].kind === LACQUER);
    // Beside the windows the frame covers the edge of the paint, and somewhere else than at the end of the door there is nothing folded in
    const gaps = paint.flat().filter((p) => p[1] < 0.88).map((p) => [Math.min(...sheet.map((side) => far(p, side))), p]).filter(([d]) => d < 0.004);
    assert.ok(gaps.length > 60, `${gaps.length} places`);
    const [most, at] = gaps.reduce((a, b) => (b[0] > a[0] ? b : a));
    assert.ok(most < 0.0005, `part ${part}: ${(most * 1000).toFixed(2)} mm at ${at.map((v) => v.toFixed(3))}`);
  }
});

test('nothing comes through that sheet: neither the feet of the strips outside nor the lining of the window', () => {
  for (const [part, name] of [[BONE.door, 'front'], [BONE.door + 2, 'rear']]) {
    const door = triangles.filter((t) => t.part === part), sheet = caster(door.filter((t) => t.corners[0].kind === LACQUER)), hidden = caster(door.filter((t) => [STRIP.kind, K.vinyl, C.lining].includes(Math.round(t.corners[0].kind)))), found = [];
    // Straight through the door from the seats, all over both of its ends: whatever lies less than 12 mm before the sheet has come through it
    let met = 0;
    for (const [from, to] of [[-1.17, -0.68], [-0.27, -0.06], [0.76, 0.875]]) for (let x = from; x < to; x += 0.0015) for (let y = 0.315; y < 1.07; y += 0.003) {
      const wall = sheet([x, y, 0.4], [0, 0, 1], 0.5);
      if (!wall) continue;
      met++;
      const before = hidden([x, y, 0.4], [0, 0, 1], 0.5);
      if (before && before.away < wall.away - 0.0005 && before.away > wall.away - 0.012) found.push(`${x.toFixed(4)} ${y.toFixed(3)}: ${((wall.away - before.away) * 1000).toFixed(1)} mm`);
    }
    assert.ok(met > 9000, `${met} rays met the sheet`);
    assert.equal(found.length, 0, `${name} door, ${found.length} places, first ${found.slice(0, 4).join(', ')}`);
  }
});
