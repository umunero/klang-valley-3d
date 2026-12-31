// The driver of the first Proton Saga on the page that shows one car: models/saga-driver.py and src/life/sagadriver.js. Whether he looks like a person, only an eye can tell.
// This says that he sits in his seat, holds the wheel, has his feet at the pedals and wears his belt, and that nothing of him goes through the car.
// Run: node --test tests/sagadriver.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { C, HAIRLINE, HEAD } from '../src/life/cabinpaint.js';
import { BONE, LOOSE, movingShape } from '../src/life/carparts.js';
import { LEVER } from '../src/life/sagalevers.js';
import { SEAT_Z } from '../src/life/sagaseats.js';
import { dot, first, parts } from './carlook.js';

const { triangles } = parts(movingShape({ id: 'saga' })), of = (wanted) => ({ triangles: triangles.filter(wanted) }), kindOf = (t) => t.corners[0].kind, middleOf = (t) => [0, 1, 2].map((k) => t.corners.reduce((s, { at }) => s + at[k], 0) / 3);
const he = triangles.filter((t) => t.part === BONE.driver), belt = he.filter((t) => kindOf(t) === C.strap), body = he.filter((t) => [C.flesh, C.linen].includes(kindOf(t))), shoes = he.filter((t) => t.corners[0].hex === 0x1c1917);
const car = triangles.filter((t) => t.part !== BONE.driver && t.part !== LOOSE.strap);
const source = fs.readFileSync(new URL('../models/saga-driver.py', import.meta.url), 'utf8'), numbers = (line) => source.match(new RegExp(`^${line} = ([^#\\n]*)`, 'm'))[1].match(/-?\d+(\.\d+)?/g).map(Number);
const inCar = ([x, y, z]) => [x, y, z + SEAT_Z]; // there the places are measured from the middle of his seat
const WINDOW = 9; // glass is only seen from its outer side
const leverOf = (t) => t.corners[0].lever, LEVERED = new Set([LEVER.gas, LEVER.clutch]);
const far = (a, b) => Math.hypot(...a.map((v, k) => v - b[k])), lengthOf = (v) => Math.hypot(...v), points = (list) => list.flatMap((t) => t.corners.map((c) => c.at));

test('Blender and the paint know the same head', () => {
  const [x, y, z] = numbers('HEAD');
  assert.deepEqual([x, y, z + SEAT_Z].map((v) => +v.toFixed(5)), HEAD.at);
  assert.deepEqual([...source.matchAll(/^NOD, TURN = radians\((-?\d+)\), radians\((-?\d+)\)/gm)].map(([, a, b]) => [+a, +b]), [[HEAD.nod, HEAD.turn]]);
  const list = numbers('HAIRLINE');
  assert.deepEqual(list.filter((_, i) => i % 2 === 0).map((v, i) => [v, list[i * 2 + 1]]), HAIRLINE);
});

test('both hands go around the wheel, and both feet are at the pedals', () => {
  const [hx, hy, hz, lean, r] = numbers('HUB, LEAN, RIM'), hub = inCar([hx, hy, hz]), back = [-Math.cos(lean), Math.sin(lean), 0], up = [Math.sin(lean), Math.cos(lean), 0];
  // How far a place is from the line in the middle of the rim: outwards, and towards the driver
  const beside = (p) => { const q = p.map((v, k) => v - hub[k]); return [Math.hypot(dot(q, up), q[2]) - r, dot(q, back)]; };
  const rim = points(triangles.filter((t) => t.part === BONE.steering)).map(beside).map((v) => lengthOf(v)).filter((v) => v < 0.02).sort((a, b) => a - b), thick = rim[Math.floor(rim.length / 2)];
  assert.ok(rim.length > 1000 && thick > 0.011 && thick < 0.016, `the rim is not where Blender has it: ${rim.length} places around its line, half of them nearer than ${thick}`);
  for (const [what, s] of [['right', 1], ['left', -1]]) {
    const hand = points(body.filter((t) => kindOf(t) === C.flesh && middleOf(t)[0] > 0.25)).filter((p) => (p[2] - hub[2]) * s > 0).map(beside), near = hand.filter((v) => lengthOf(v) < 0.034);
    const from = Math.min(...near.map(lengthOf)), ways = new Set(near.map(([a, b]) => Math.floor(((Math.atan2(b, a) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 4))));
    assert.ok(from > thick - 0.006, `the ${what} hand is ${((thick - from) * 1000).toFixed(1)} mm deep in the wheel`);
    assert.ok(ways.size >= 5, `the ${what} hand covers only ${ways.size} of 8 sides of the rim`);
  }
  assert.ok(shoes.length > 100);
  // The sole lies on the pad, not deeper than 3 mm in it: from each place of the pad one looks towards the driver
  const pads = of((t) => LEVERED.has(leverOf(t)) && t.part === BONE.body);
  for (const [what, z] of [['gas', 0.549], ['clutch', 0.326]]) {
    const foot = points(shoes).filter((p) => Math.abs(p[2] - z) < 0.07), tip = Math.max(...foot.map((p) => p[0]));
    assert.ok(tip > 0.77 && tip < 0.81, `the foot at the ${what} ends at ${tip.toFixed(3)}`);
    const pad = pads.triangles.filter((t) => leverOf(t) === LEVER[what] && dot(t.n, [-0.78, 0.62, 0]) > 0.95 * lengthOf(t.n)).map(middleOf), ways = pad.map((p) => first({ triangles: shoes }, [p[0] + 0.0078, p[1] - 0.0062, p[2]], [-0.78, 0.62, 0])).filter(Boolean).map((hit) => hit.away - 0.01);
    assert.ok(ways.length > pad.length * 0.5, `${ways.length} of ${pad.length} places of the ${what} look at his shoe`);
    const near = Math.min(...ways);
    assert.ok(near > -0.003 && near < 0.004, `the shoe is ${(near * 1000).toFixed(1)} mm from the ${what}`);
  }
});

test('nothing of him goes through the car', () => {
  // From each place of his skin and his clothes one looks away from him. Whoever then sees something from behind stands inside it. The seat gives way below him.
  const skin = [...body, ...shoes], edge = (list, k, pick) => list.reduce((e, t) => pick(e, ...t.corners.map((c) => c.at[k])), pick === Math.min ? Infinity : -Infinity);
  const room = [0, 1, 2].map((k) => [edge(skin, k, Math.min) - 0.2, edge(skin, k, Math.max) + 0.2]); // what lies further away cannot hold him
  const list = { triangles: car.filter((t) => kindOf(t) !== WINDOW && room.every(([low, high], k) => edge([t], k, Math.max) > low && edge([t], k, Math.min) < high)) }, wrong = new Map();
  skin.forEach((t) => {
    if (lengthOf(t.n) < 1e-8) return;
    const way = t.n.map((v) => v / lengthOf(t.n)), out = first(list, middleOf(t), way), back = first(list, middleOf(t), way.map((v) => -v));
    if (!out || out.outside || out.away > 0.2) return;
    const deep = Math.min(out.away, back && !back.outside ? back.away : Infinity), part = out.piece.part;
    if (deep < (part === LOOSE.seatRight ? 0.045 : 0.006)) return; // his palms and his soles press on what they touch, and the foam of the seat gives way
    const key = `part ${part}, surface ${kindOf(out.piece)}`;
    wrong.set(key, [...(wrong.get(key) ?? []), `${middleOf(t).map((v) => v.toFixed(2))} ${(deep * 1000).toFixed(0)} mm`]);
  });
  // One or two of his 18000 pieces may lie in something: his knee leans against the door, and his back and his thighs press on the seat
  assert.deepEqual(Object.fromEntries([...wrong].filter(([, v]) => v.length > 2).map(([k, v]) => [k, `${v.length}: ${v.slice(0, 3).join('; ')}`])), {});
  const top = Math.max(...points(body).map((p) => p[1]));
  assert.ok(top > 1.18 && top < 1.24, `his head ends at ${top.toFixed(3)}, the lining of the roof is at 1.346`);
});

test('he wears his belt: from the pillar over his chest to the buckle, and over his lap to the floor', () => {
  const ends = numbers('LOOP, BUCKLE, BOLT'), places = points(belt);
  ['loop', 'buckle', 'bolt'].forEach((name, i) => { const away = Math.min(...places.map((p) => far(p, inCar(ends.slice(i * 3, i * 3 + 3))))); assert.ok(away < 0.045, `it ends ${(away * 1000).toFixed(0)} mm from the ${name}`); });
  // On his chest and his lap it lies close to him, and nothing of him comes through it
  const him = { triangles: he.filter((t) => kindOf(t) !== C.strap) }, on = belt.map((t) => [t, middleOf(t)]).filter(([t, [x, y, z]]) => lengthOf(t.n) > 1e-8 && Math.abs(z - SEAT_Z) < 0.1 && (y > 0.7 ? y < 0.9 : x > 0.02));
  assert.ok(on.length > 60);
  let through = 0, close = 0, seen = 0;
  for (const [t, p] of on) {
    const out = t.n.map((v) => v / lengthOf(t.n)), front = first(him, p, out), behind = first(him, p, out.map((v) => -v));
    if (front && !front.outside && front.away < 0.03) through++;
    if (front?.outside && front.away < 0.08 && !behind) continue; // where it stands off him one sees its back too: that looks at him
    seen++;
    if (behind?.outside && behind.away < 0.03) close++;
  }
  assert.equal(through, 0, `${through} of ${on.length} pieces lie in him`);
  assert.ok(seen > 60 && close > seen * 0.85, `only ${close} of ${seen} pieces lie on him`);
});

test('the belt that hangs at the pillar is a part of its own: it goes when he wears it', () => {
  const hung = triangles.filter((t) => t.part === LOOSE.strap), webbing = hung.filter((t) => kindOf(t) === C.strap);
  assert.ok(webbing.length > 20, 'nothing hangs there');
  assert.ok(points(hung).every(([, , z]) => z > 0.45), 'only the belt of the driver');
  assert.match(fs.readFileSync(new URL('../src/life/movingcar.js', import.meta.url), 'utf8'), /LOOSE\.strap/);
});
