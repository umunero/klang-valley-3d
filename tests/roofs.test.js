// The roofs over the ways on foot: the sun must not shine through them. In the picture of the shadows only what looks away from the sun counts, so
// over every ceiling a surface has to look down, and higher than the tolerance of the shadows, or the sun comes in below it.
// Run: node --test tests/roofs.test.js

import './known.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { toWorld } from '../shared/station.js';
import { joined, stations, terrain } from './place.js';

// `bias` in sky.js is a part of the depth of that picture
const sky = fs.readFileSync(new URL('../src/world/sky.js', import.meta.url), 'utf8'), number = (name) => +sky.match(new RegExp(`${name} = (-?[\\d.]+)`))[1];
const TOLERANCE = -number('shadow\\.bias') * (number('cam\\.far') - number('cam\\.near'));
const HIGHEST = 20; // metres over a ceiling: what is higher is not its own roof

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// All that throws shadows at some stations. It gives how far one gets from a place towards the sun until each surface that counts.
function shadows(places) {
  const all = [];
  for (const { outer } of places) {
    for (const { geometry: { attributes: { position: at }, index }, material, position: o } of outer.objects) {
      if (material.transparent || !index || !at) continue;
      for (let i = 0; i < index.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => index.getX(i + k)).map((n) => [at.getX(n) + o.x, at.getY(n) + o.y, at.getZ(n) + o.z]), u = minus(b, a), v = minus(c, a);
        all.push({ a, u, v, n: cross(u, v), uu: dot(u, u), uv: dot(u, v), vv: dot(v, v) });
      }
    }
  }
  return (p, sun) => all.flatMap(({ a, u, v, n, uu, uv, vv }) => {
    const k = dot(n, sun);
    if (k > -1e-9) return []; // it looks towards the sun
    const t = dot(n, minus(a, p)) / k, q = [0, 1, 2].map((i) => p[i] + sun[i] * t - a[i]), qu = dot(q, u), qv = dot(q, v), d = uu * vv - uv * uv, x = (qu * vv - qv * uv) / d, y = (qv * uu - qu * uv) / d;
    return x > -1e-6 && y > -1e-6 && x + y < 1 + 1e-6 ? [t] : [];
  });
}

// Places on the floor or on the steps of a piece, as far as it is drawn with the city: along it, across it, and in the world
function placesOn({ long, half, frame, y, y2 = y, stairs, deep, top }, step) {
  const places = [];
  for (let u = 0.6; u < long; u += step) {
    const floor = stairs ? y + ((y2 - y) * u) / long : y;
    if (deep && floor < top) continue;
    for (const v of [-half + 0.35, 0, half - 0.35]) { const [x, z] = toWorld(frame, u, v); places.push({ u, v, x, z, floor }); }
  }
  return places;
}
// Towards the sun, as in sky.js
const sunAt = (hour) => { const turn = ((hour - 13.25) / 24) * Math.PI * 2, d = [-Math.sin(turn), Math.cos(turn), 0.42 * Math.max(0.2, Math.cos(turn))], l = Math.hypot(...d); return d.map((k) => k / l); };
const few = (bad, n) => assert.equal(bad.length, 0, `${bad.length} of ${n} places, such as ${bad.slice(0, 4).join(' | ')}`);

test('the shadows are as good as the roofs are made for', () => {
  assert.ok(TOLERANCE > 0.1 && TOLERANCE < 0.29, `${TOLERANCE.toFixed(3)} m: SHADE in src/transit/walks/rooms.js is made for 0.28 m`);
});

for (const [lower, upper] of [['KG16', 'KJ14'], ['KG15', 'KJ15'], ['KG17', 'AG8'], ['KG22', 'AG13']]) {
  const { low, high, passage } = joined(lower, upper), towards = shadows([low, high].map((st) => stations.list[st.id])), raised = passage.plan.legs.filter((leg) => !leg.deep || leg.top !== undefined);

  test(`${low.name} (${lower} and ${upper}): every raised piece has a roof that throws a shadow`, () => {
    const bad = [];
    let n = 0;
    for (const leg of raised) {
      for (const { u, v, x, z, floor } of placesOn(leg, 1.5)) {
        if (floor < terrain.at(x, z) + 0.5) continue; // where it comes out of the ground
        const ceiling = floor + leg.high, up = Math.max(0, ...towards([x, ceiling, z], [0, 1, 0]).filter((t) => t < HIGHEST));
        n++;
        if (up < TOLERANCE + 0.04) bad.push(`${leg.id} ${u.toFixed(1)}, ${v.toFixed(1)}: ${up.toFixed(2)} m over the ceiling`);
      }
    }
    assert.ok(n > 14, `${n} places`);
    few(bad, n);
  });

  if (lower !== 'KG22') continue;
  test('the long escalator of Maluri lies in a house without windows: no sun at any hour', () => {
    const places = placesOn(raised.find((leg) => leg.id === 'up'), 1), bad = [];
    assert.ok(places.length > 30, `${places.length} places`);
    for (let hour = 7; hour <= 19; hour++) {
      for (const { u, v, x, z, floor } of places) for (const h of [0.05, 2]) if (!towards([x, floor + h, z], sunAt(hour)).some((t) => t > TOLERANCE)) bad.push(`${hour} o'clock at ${u.toFixed(1)}, ${v.toFixed(1)}, ${h} m high`);
    }
    few(bad, places.length * 26);
  });
}
