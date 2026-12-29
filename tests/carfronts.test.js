// The fronts of the 15 real cars, near by: what used to be flat patches goes in like the real ones, see mouth(), nook(), socket() and emblem() in src/life/carshapes.js.
// How such a front is made: docs/handover/moving-cars.md. What is a guess stands in the note of each car.
// Run: node --test tests/carfronts.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MODELS, carPaint } from '../src/life/carshapes.js';
import { carLight, plainLight } from '../src/life/carshine.js';
import { NOTHING, dotAt, first, look, photo } from './carlook.js';

// openings: a place in each of them (how far from the middle, how high), what one sees there, where the paint beside it is, and how many millimetres in front of that place it lies at least.
// bars: so many lie on a line that goes up at this place, from here to there, and what they are made of. The line ends below the upper wall, which slopes in some grilles. badge: the height of its middle, half its width and half its height.
const FRONTS = {
  kancil: {
    openings: [['the slot', 0.2, 0.597, 'black', 'below', 30], ['the opening in the bumper', 0.33, 0.41, 'black', 'above', 60], ['the indicator', 0.5, 0.455, 'amber', 'above', 4]],
    bars: [[0.2, 0.597, 0.636, 3, 'black'], [0.32, 0.33, 0.475, 1, 'black']], badge: [0.617, 0.046, 0.046],
  },
  saga: {
    openings: [['the lower slits', 0.2, 0.612, 'black', 'below', 45], ['the upper slits', 0.2, 0.64, 'black', 'above', 18], ['the opening in the bumper', 0.34, 0.375, 'black', 'below', 20], ['the indicator', 0.53, 0.46, 'amber', 'above', 12]],
    bars: [[0.3, 0.362, 0.42, 1, 'black']],
  },
  wira: {
    openings: [['the upper slits', 0.2, 0.617, 'black', 'below', 30], ['the lower slits', 0.2, 0.576, 'black', 'below', 40], ['the openings in the bumper', 0.4, 0.345, 'black', 'below', 50]],
    bars: [[0.4, 0.34, 0.46, 2, 'body']],
  },
  myvi: { openings: [], bars: [[0.2, 0.645, 0.68, 1, 'metal'], [0.2, 0.332, 0.44, 2, 'black']] }, // its openings and its badge, which is flatter: myvi.test.js
  bezza: {
    openings: [['the grille', 0.25, 0.63, 'black', 'below', 50], ['the opening in the bumper', 0.3, 0.31, 'black', 'below', 40], ['the hollow beside it', 0.5, 0.33, 'black', 'above', 18], ['the fog lamp', 0.6, 0.41, 'head lamp', 'above', 9]],
    bars: [[0.25, 0.62, 0.74, 2, 'metal'], [0.3, 0.3, 0.44, 2, 'black']], badge: [0.683, 0.062, 0.047],
  },
  axia: {
    openings: [['the grille', 0.25, 0.645, 'black', 'below', 50], ['the opening in the bumper', 0.3, 0.31, 'black', 'below', 45], ['the hollow beside it', 0.65, 0.42, 'black', 'above', 10]],
    bars: [[0.25, 0.64, 0.758, 3, 'black'], [0.3, 0.298, 0.46, 2, 'black']], badge: [0.702, 0.062, 0.047],
  },
  viva: {
    openings: [['the grille', 0.25, 0.645, 'black', 'below', 60], ['the opening in the bumper', 0.3, 0.32, 'black', 'below', 40], ['the hollow beside it', 0.57, 0.38, 'black', 'above', 14]],
    bars: [[0.25, 0.64, 0.715, 1, 'metal'], [0.3, 0.306, 0.44, 1, 'shaded']], badge: [0.716, 0.056, 0.041],
  },
  savvy: {
    openings: [['the grille', 0.25, 0.63, 'black', 'above', 30], ['the opening in the bumper', 0.25, 0.3, 'black', 'below', 45], ['the fog lamp', 0.455, 0.345, 'head lamp', 'above', 9]],
    bars: [[0.25, 0.61, 0.706, 2, 'black'], [0.25, 0.296, 0.408, 1, 'black']], badge: [0.675, 0.062, 0.047],
  },
  gen2: {
    openings: [['the grille', 0.15, 0.605, 'black', 'below', 80], ['the opening in the bumper', 0.25, 0.27, 'black', 'below', 30], ['the fog lamp', 0.6, 0.34, 'head lamp', 'above', 18], ['the slit below it', 0.55, 0.264, 'black', 'above', 9]],
    bars: [[0.15, 0.6, 0.67, 2, 'metal'], [0.25, 0.256, 0.36, 1, 'black']], badge: [0.634, 0.062, 0.047],
  },
  waja: {
    openings: [['the grille', 0.3, 0.65, 'black', 'below', 80], ['the opening in the bumper', 0.25, 0.34, 'black', 'below', 20], ['the hollow beside it', 0.6, 0.39, 'black', 'above', 30], ['the indicator', 0.6, 0.47, 'amber', 'above', 10]],
    bars: [[0.3, 0.63, 0.762, 6, 'metal'], [0.3, 0.33, 0.47, 2, 'black']], badge: [0.727, 0.054, 0.04],
  },
  inspira: {
    openings: [['the grille', 0.2, 0.6, 'black', 'below', 30], ['the opening in the bumper', 0.2, 0.28, 'black', 'below', 35], ['the hollow beside it', 0.47, 0.33, 'black', 'above', 14], ['the fog lamp', 0.6, 0.33, 'head lamp', 'above', 10]],
    bars: [[0.2, 0.58, 0.672, 1, 'metal'], [0.2, 0.272, 0.38, 2, 'black']], badge: [0.625, 0.062, 0.047],
  },
  kenari: {
    openings: [['the grille', 0.3, 0.65, 'black', 'below', 75], ['the opening in the bumper', 0.3, 0.375, 'black', 'below', 45], ['the hollow beside it', 0.52, 0.41, 'black', 'below', 10], ['the indicator', 0.55, 0.48, 'amber', 'below', 2]],
    bars: [[0.3, 0.635, 0.77, 2, 'metal'], [0.3, 0.37, 0.53, 2, 'black']], badge: [0.735, 0.062, 0.047],
  },
  neo: {
    openings: [['the opening in the bumper', 0.25, 0.27, 'black', 'below', 30], ['the hollow beside it', 0.47, 0.37, 'black', 'above', 18], ['the fog lamp', 0.55, 0.375, 'head lamp', 'above', 12], ['the hollow below it', 0.5, 0.26, 'black', 'above', 20]],
    bars: [[0.2, 0.26, 0.36, 2, 'black']], badge: [0.695, 0.062, 0.047],
  },
  rusa: {
    openings: [['the opening in the bumper', 0.4, 0.44, 'black', 'below', 60], ['the indicator', 0.5, 0.625, 'amber', 'below', 25]],
    bars: [[0.4, 0.432, 0.565, 3, 'black']], badge: [0.768, 0.062, 0.047],
  },
  arena: {
    openings: [['the grille in the middle', 0.05, 0.62, 'black', 'below', 40], ['the grille beside it', 0.2, 0.615, 'black', 'below', 40], ['the opening in the bumper', 0.4, 0.38, 'black', 'below', 30], ['the fog lamp', 0.715, 0.44, 'head lamp', 'above', 15]],
    bars: [[0.2, 0.61, 0.678, 2, 'metal'], [0.4, 0.372, 0.49, 2, 'black']], badge: [0.65, 0.056, 0.042],
  },
};
const IDS = Object.keys(FRONTS), PAINT = 20, DEEP = 39, FINS = 38; // surfaces by their numbers in carshapes.js: the paint, what lies in an opening, and the radiator behind it

// Straight from the front: how far ahead lies the first piece, in metres, and how much does it look up?
const ahead = (id, z, y, lod = 0, all) => {
  const hit = first(look(id, lod), [6, y, z], [-1, 0, 0], all);
  return hit ? { ...hit, kind: hit.piece.corners[0].kind, x: 6 - hit.away, up: hit.piece.n[1] / Math.hypot(...hit.piece.n) } : { what: 'nothing', x: NaN, up: 0 };
};
const mm = (metres) => `${(metres * 1000).toFixed(0)} mm`;

test('what is open at the front goes in, and its edge turns inwards', () => {
  const wrong = [], STEP = 0.0005;
  for (const id of IDS) for (const [what, z, y, is, side, least] of FRONTS[id].openings) for (const s of [-1, 1]) {
    // From the place to the paint. The last strip before that is the edge: it looks up below an opening and down above it. Only the Inspira has a frame of chrome instead.
    const way = side === 'above' ? 1 : -1, passed = [ahead(id, s * z, y)], [place] = passed, name = `${id}, ${what}, ${s * z} ${y}`;
    while (passed.at(-1).what !== 'body' && passed.length < 400) passed.push(ahead(id, s * z, y + way * passed.length * STEP));
    const beside = ahead(id, s * z, y + way * (passed.length * STEP + 0.012)), deep = beside.x - place.x, turns = ({ kind, up, what: w }) => (kind === DEEP && up * way < -0.3) || w === 'metal';
    const wide = (passed.length - 2 - passed.findLastIndex((at, i) => i < passed.length - 1 && !turns(at))) * STEP;
    if (place.what !== is || beside.what !== 'body') wrong.push(`${name}: ${place.what}, and ${beside.what} ${side}`);
    if (!(deep >= least / 1000)) wrong.push(`${name}: ${mm(deep)} behind the paint`);
    if (!(wide > 0.0015 && wide < 0.028)) wrong.push(`${name}: its edge is ${mm(wide)} wide`);
  }
  assert.deepEqual(wrong, []);
});

test('each opening has its bars: so many, and of this', () => {
  const wrong = [];
  for (const id of IDS) for (const [z, from, to, many, is] of FRONTS[id].bars) for (const s of [-1, 1]) {
    const line = Array.from({ length: Math.round((to - from) / 0.0005) }, (_, i) => ahead(id, s * z, from + i * 0.0005)), deep = Math.min(...line.map(({ x }) => x)), on = line.map(({ x, what }) => x > deep + 0.012 && what !== 'plate');
    const bars = on.flatMap((bar, i) => (bar && !on[i - 1] ? [line[i + 4]?.what ?? 'an end'] : []));
    if (bars.length !== many || bars.some((what) => what !== is) || on[0] || on.at(-1)) wrong.push(`${id} at ${s * z} from ${from} to ${to}: ${bars.join(', ') || 'none'}`);
  }
  assert.deepEqual(wrong, []);
});

// A slat in a hollow beside the lower opening: where it begins and where it ends, how far from the middle and how high.
const SLATS = [['bezza', 0.405, 0.348, 0.54, 0.367], ['bezza', 0.405, 0.406, 0.54, 0.425], ['axia', 0.588, 0.419, 0.703, 0.445], ['axia', 0.624, 0.467, 0.713, 0.4905], ['inspira', 0.43, 0.307, 0.54, 0.307], ['inspira', 0.43, 0.35, 0.53, 0.35]];

test('the slats in the hollows stand out of the floor from end to end: they bend where the floor does', () => {
  const wrong = [], slat = ({ corners, what }) => what === 'black' && corners[0].kind === DEEP && corners.every(({ uv }) => uv[0] === 0);
  for (const [id, z0, y0, z1, y1] of SLATS) for (const s of [-1, 1]) for (let i = 0; i <= 12; i++) {
    const z = s * (z0 + ((z1 - z0) * i) / 12), y = y0 + ((y1 - y0) * i) / 12;
    const out = Math.max(...Array.from({ length: 9 }, (_, k) => { const at = y + (k - 4) * 0.001, here = ahead(id, z, at); return slat(here.piece) ? here.x - ahead(id, z, at, 0, (piece) => !slat(piece)).x : 0; }));
    if (!(out > 0.006)) wrong.push(`${id} at ${z.toFixed(3)} ${y.toFixed(3)}: ${(out * 1000).toFixed(1)} mm`);
  }
  assert.deepEqual(wrong, []);
});

test('the badges stand out: a ring, and what it holds bulges', () => {
  const wrong = [];
  for (const id of IDS) if (FRONTS[id].badge) {
    // Many fronts lean back or are round. So the mean of two places that lie opposite each other is compared. The bull bar of the Rusa stands before its badge, so it is left out.
    const [y, a, b] = FRONTS[id].badge, free = ({ what, corners }) => !(id === 'rusa' && what === 'metal' && corners[0].at[0] > 1.88), on = (share, t) => ahead(id, a * share * Math.cos(t), y + b * share * Math.sin(t), 0, free);
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * Math.PI + 0.01, [out, ring, inner, middle] = [1.12, 0.855, 0.71, 0.02].map((share) => [on(share, t), on(share, t + Math.PI)]), x = (pair) => (pair[0].x + pair[1].x) / 2, name = `${id} at ${((t * 180) / Math.PI).toFixed(0)} degrees`;
      const pieces = [ring, inner, middle].flat().map(({ what }) => what), [before, bulge, edge] = [x(ring) - x(out), x(middle) - x(inner), x(ring) - x(inner)];
      if (pieces.some((what) => what !== 'metal')) wrong.push(`${name}: ${pieces.join(', ')}`);
      else if (!(before > 0.007 && bulge > 0.001 && edge > 0.0004)) wrong.push(`${name}: the ring ${mm(before)} before what is beside it and ${(edge * 1000).toFixed(1)} mm before the field in it, which bulges ${(bulge * 1000).toFixed(1)} mm`);
    }
  }
  assert.deepEqual(wrong, []);
});

// The front of a car three times as big for a photo, so that one dot is 1.7 mm wide. Only what lies less than 90 cm behind the nose: the rest is in nobody's way.
const TIMES = 3, large = new Map();
function front(id, lod) {
  const key = `${id}${lod}`;
  if (!large.has(key)) {
    const nose = MODELS[id].length / 2, pieces = look(id, lod).triangles.filter(({ corners }) => corners.every(({ at }) => at[0] > nose - 0.9 && at[1] < 0.95));
    large.set(key, { pieces, idx: Uint32Array.from({ length: pieces.length * 3 }, (_, i) => i), pos: Float32Array.from(pieces.flatMap(({ corners }) => corners.flatMap(({ at }) => Array.from(at, (v, k) => (v - [nose, 0.4, 0][k]) * TIMES)))) });
  }
  return large.get(key);
}
const seen = (shape, [turn, up], wanted = () => true) => photo(shape, (i) => wanted(shape.pieces[i / 3 | 0]), (turn * Math.PI) / 180, (up * Math.PI) / 180);

// A wall or the radiator that is too long stands in front of the paint beside the opening. Where both meet they are equally far away.
test('nothing of an opening comes through the paint around it', () => {
  const wrong = [];
  let looked = 0;
  for (const id of IDS) for (const way of [[0, 0], [0, 15], [0, 35], [25, 8], [-25, 8]]) {
    const shape = front(id, 0), all = seen(shape, way), paint = seen(shape, way, ({ what }) => what === 'body');
    let dots = 0;
    all.who.forEach((t, i) => {
      if (t < 0 || shape.pieces[t / 3].what !== 'black' || ![DEEP, FINS].includes(shape.pieces[t / 3].corners[0].kind)) return;
      looked++;
      const before = (all.near[i] - paint.near[i]) / TIMES;
      if (paint.near[i] !== NOTHING && before > 0.0004 && before < 0.15) dots++;
    });
    if (dots) wrong.push(`${id} from ${way.join(' and ')} degrees: ${dots} dots`);
  }
  assert.ok(looked > 1e6, `${looked} dots`);
  assert.deepEqual(wrong, []);
});

// Where two pieces do not meet, one looks past an edge into the car or through it: far behind the flat patch that the simpler shape has there.
test('in what is open at the front one never sees past an edge', () => {
  const wrong = [], FLAT = ['black', 'head lamp', 'metal', 'amber'], FAR = 0.3, ROW = 1080;
  let looked = 0;
  for (const id of IDS) {
    const nose = MODELS[id].length / 2, [near, simple] = [0, 1].map((lod) => front(id, lod));
    const flat = simple.pieces.map(({ what, corners }) => FLAT.includes(what) && corners.every(({ at }) => at[0] > nose - 0.32 && at[1] > 0.22 && at[1] < 0.85 && Math.abs(at[2]) < 0.75));
    for (const way of [[-40, 15], [-20, 5], [0, -10], [0, 10], [0, 30], [0, 55], [20, 5], [40, 15], [35, 40], [-35, 40]]) {
      const [a, b] = [near, simple].map((shape) => seen(shape, way));
      let dots = 0;
      b.who.forEach((t, i) => {
        if (t < 0 || !flat[t / 3]) return;
        looked++;
        if (b.near[i] - a.near[i] < FAR * TIMES) return;
        // Not where the car ends: there the simpler shape reaches a little further
        for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (!(b.near[i] - b.near[i + y * ROW + x] < 0.2 * TIMES)) return;
        // What lies exactly on the line between two pieces belongs to none of them. So look again a hair beside it.
        const [turn, up] = way.map((v) => (v * Math.PI) / 180), [c, s, cu, su] = [Math.cos(turn), Math.sin(turn), Math.cos(up), Math.sin(up)], back = [-c * cu, -su, -s * cu];
        const past = ([dr, dh]) => {
          const [right, high] = dotAt(i).map((v, k) => v / TIMES + [dr, dh][k]), from = [right * s - high * su * c - back[0] * 6 + nose, high * cu - back[1] * 6 + 0.4, -right * c - high * su * s - back[2] * 6];
          return !(first(look(id, 0), from, back)?.away < 6 - b.near[i] / TIMES + FAR);
        };
        if ([[0.0003, 0.0001], [-0.0001, -0.0003]].every(past)) dots++;
      });
      if (dots) wrong.push(`${id} from ${way.join(' and ')} degrees: ${dots} dots`);
    }
  }
  assert.ok(looked > 5e6, `${looked} dots`);
  assert.deepEqual(wrong, []);
});

// An outline may end in the middle of an edge of a piece of paint that it does not cut. Without a corner there both sides of that edge are not drawn alike, and single dots of it stay open.
test('where the outline of an opening ends on an edge of the paint, both sides of that edge have a corner', () => {
  const wrong = [], key = (at) => Array.from(at, Math.fround).join(), far = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
  for (const id of IDS) {
    const edges = new Map(), ends = new Map(), of = (kind) => look(id, 0).triangles.filter(({ corners }) => corners[0].kind === kind && corners.every(({ at }) => at[0] > MODELS[id].length / 2 - 0.6)).map(({ corners }) => corners.map(({ at }) => at));
    for (const t of of(PAINT)) t.forEach((a, k) => { const b = t[(k + 1) % 3], name = [key(a), key(b)].sort().join('|'); edges.set(name, edges.has(name) ? null : [a, b]); }); // null: it has a piece on both sides
    const painted = new Set(of(PAINT).flat().map(key));
    for (const at of of(DEEP).flat()) if (painted.has(key(at))) ends.set(key(at), at);
    for (const [a, b] of [...edges.values()].filter(Boolean)) for (const at of ends.values()) {
      const way = b.map((v, k) => v - a[k]), t = way.reduce((s, v, k) => s + v * (at[k] - a[k]), 0) / far(a, b) ** 2;
      if (t > 0 && t < 1 && far(at, a.map((v, k) => v + way[k] * t)) < 2e-5 && far(at, a) > 2e-6 && far(at, b) > 2e-6) wrong.push(`${id} at ${Array.from(at, (v) => v.toFixed(4)).join(' ')}`);
    }
    assert.ok(ends.size > 20, `${id}: only ${ends.size} corners`);
  }
  assert.deepEqual(wrong, []);
});

// The upper edge of a bumper is joined to the body piece by piece. A piece that turns over there lies on the wing or on a lamp, and the dark line between them is gone.
test('nothing lies on the dark lines around the bumpers', () => {
  const wrong = [], unit = (v) => v.map((n) => n / Math.hypot(...v)), far = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
  for (const id of IDS) {
    // An edge with a dark line on it, and which way both pieces of paint beside it look
    const lines = new Map();
    for (const { what, n, corners } of look(id, 0).triangles) if (what === 'body') corners.forEach((a, i) => {
      const b = corners[(i + 1) % 3], name = [a, b].map(({ at }) => at.map(Math.fround).join()).sort().join('|');
      if (![a, b].every(({ at, uv }) => Math.abs(uv[0]) < 1e-3 && at[1] < 0.95 && at[2] >= 0) || far(Array.from(a.at), Array.from(b.at)) < 0.01) return;
      if (!lines.has(name)) lines.set(name, { a: a.at, b: b.at, ways: [] });
      lines.get(name).ways.push(unit(n));
    });
    let looked = 0;
    for (const { a, b, ways: [one, other] } of lines.values()) if (other) for (const t of [0.12, 0.37, 0.62, 0.87]) {
      const out = unit(one.map((v, k) => v + other[k])), at = Array.from(a, (v, k) => v + (b[k] - v) * t), hit = first(look(id, 0), at.map((v, k) => v + out[k] * 0.02), out.map((v) => -v));
      looked++;
      if (hit?.away < 0.0197) wrong.push(`${id} at ${at.map((v) => v.toFixed(3)).join(' ')}: ${hit.what} ${mm(0.02 - hit.away)} before it`);
    }
    if (looked < 60) wrong.push(`${id}: only ${looked} places`);
  }
  assert.deepEqual(wrong, []);
});

// Only strong devices draw a soft shade in corners. On all others an opening would look like a grey strip, so its pieces are painted darker the deeper they lie.
test('the deeper a piece lies in an opening, the darker it is', () => {
  const wrong = [];
  for (const id of IDS) {
    // How far behind the flat front of the simpler shape
    const flat = new Map(), deep = ([x, y, z]) => {
      const key = `${z} ${y}`;
      if (!flat.has(key)) flat.set(key, ahead(id, z, y, 1, ({ what }) => what !== 'plate').x);
      return flat.get(key) - x;
    };
    let looked = 0;
    for (const { corners } of look(id, 0).triangles) {
      if (corners[0].kind !== DEEP) continue;
      looked++;
      const places = corners.map(({ at, uv }) => ({ deep: deep(at), shade: uv[0] })), name = `${id} at ${Array.from(corners[0].at, (v) => v.toFixed(3)).join(' ')}`;
      if (places.some(({ shade }) => shade < 0 || shade > 1)) wrong.push(`${name}: ${places.map(({ shade }) => shade.toFixed(2)).join(' ')}`);
      if (places.some((p) => p.deep > 0.045 && p.shade < 0.6)) wrong.push(`${name}: light in the depth`);
      if (places.some((p) => p.deep > 0.025 && places.some((q) => p.deep > q.deep + 0.01 && p.shade < q.shade - 0.1))) wrong.push(`${name}: lighter than what lies before it`);
    }
    if (looked < 100) wrong.push(`${id}: only ${looked} pieces`);
  }
  assert.deepEqual(wrong, []);
});

test('paint that turns into an opening gets dark towards its inner side', () => {
  // It looks up to the sky there, but the car itself is in the way. In the light silver paint had a bright blue line around every opening.
  const wrong = [], key = (at) => at.map(Math.fround).join();
  for (const id of IDS) {
    const all = look(id, 0).triangles, painted = new Set(all.filter(({ what }) => what === 'body').flatMap(({ corners }) => corners.map(({ at }) => key(at))));
    let looked = 0;
    for (const { what, corners } of all) {
      const inner = corners.filter(({ at }) => !painted.has(key(at)));
      if (what !== 'shaded' || !inner.length || inner.length === 3) continue; // three: a bar in the colour of the car
      looked++;
      for (const { at, uv } of inner) if (uv[0] < 0.6) wrong.push(`${id} at ${Array.from(at, (v) => v.toFixed(3)).join(' ')}: ${uv[0].toFixed(2)}`);
    }
    if (looked < 10) wrong.push(`${id}: only ${looked} pieces`);
  }
  assert.deepEqual(wrong, []);
});

test('paint that turns into an opening has the metal and the dust of the paint around it, but no clear coat', () => {
  // With the coat the sun would be a row of white dots on so small an edge, without metal and dust the edge would be a bright line around the opening.
  const paint = carPaint('STATE', 'METALLIC', 'SKIN'), from = paint.indexOf(`k == ${DEEP})`), part = paint.slice(from, paint.indexOf('} else if', from));
  assert.ok(from > 0 && part.includes('own = vInfo.w / 255.0') && part.includes('flake = METALLIC * own;') && part.includes('dustAt(SKIN.y) * own'));
  assert.ok(!/\b(coat|mirror|lens) =/.test(part), part);
  for (const light of [carLight('SKIN', 'WAY', 'BOWL'), plainLight('SKIN', 'BOWL')]) assert.ok(light.includes('if (coat + mirror + flake > 0.001)'), 'metal without a coat gets its light too');
});
