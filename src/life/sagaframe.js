// What one sees on the body of the first Proton Saga around its open doors, below the windows: the wide painted frame, the thick black seal that goes around each opening in one piece, and on the pillar between the doors the hinges, the gold striker and the cable to the rear door.
// It follows photos of a restored one from 1990, see docs/handover/saga.md. Without photos: what the pillar in front looks like behind the hinges of the front door.
// Only sagaparts.js loads this. Places are those of the car: x forward, y up, z to the right. All is drawn for the right side, and mirrored for the left one. The tables of the lines are in sagaedge.js.

import { add, cross, dot, mix, mix3, soft, sub, unit } from './carshapes.js';
import { feltOf, hideOf } from './cabinpaint.js';
import { SHEET } from './sagaboot.js';
import { APART, DEEP, GOLD, LEAN, SEAL, SOOT, STEEL, away, between, onto, placesOf, screw, spared, taken, to2 } from './sagaedge.js';
import { LEFT, RIGHT, Twin, UP, arcs, bar, loft, pebble, plane, spline, thin, turned } from './shaping.js';

const TRIM = hideOf(0x353230), VELOUR = feltOf(0x574c47);

// ---------- the painted frame ----------

// From the edge of the paint in to the seal, twelve places. SHADE: how dark it is there, POCKET: the same behind the front wing, where the edge of the open door goes in
const SHADE = [0.4, 0.3, 0.26, 0.2, 0.16, 0.14, 0.13, 0.15, 0.2, 0.22, 0.2, 0.3], POCKET = [0.4, 0.45, 0.5, 0.72, 0.8, 0.82, 0.74, 0.56, 0.4, 0.3, 0.24, 0.3];
const SHOULDER = [[0.5, 0.05], [0.78, 0.24], [0.93, 0.58], [1, 1]], ARCH = [[0.42, 0.03], [0.475, 0.1], [0.72, 0.56], [1, 0.9]], VALLEY = [[0, 1], [0.13, 0.9], [0.26, 0.34], [0.44, 0]];
const HOLLOW = [[0, 0], [0.0007, 0.0025], [-0.001, 0.0062], [-0.046, 0.0125], [-0.064, 0.031], [-0.061, 0.058], [-0.032, 0.078], [-0.002, 0.0865]];
// Beside the windows the pillar is a flat strip, see post() in sagacabin.js: there this one ends in it
const STRIP = [[0, 0.03], [0.006, 0.03], [0.013, 0.03], [0.02, 0.03], [0.026, 0.03], [0.031, 0.03], [0.0352, 0.0302], [0.0365, 0.0315], [0.0367, 0.036], [0.0369, 0.0405], [0.0372, 0.044]];
const inFront = (i, [x, y]) => (!i && x > 0.6 ? soft(0.35, 0.44, y) * (1 - soft(0.8, 0.868, y)) : 0);
// Where the seal runs: on the inner side of the door, beside its board
const sealAt = ({ e, b }) => between(b, e, 0.62);

function frameOf(place, i) {
  const { p, q, w } = place, [x, y, z] = p, L = away(p, q), D = z - w, clear = Math.max(0.005, L - 0.0075), S = [...sealAt(place), w + 0.002], on = (t, d) => [...to2(p, q, t), z - d];
  const middle = i ? x > -0.24 : x < -0.1, pillar = middle ? soft(0.312, 0.36, y) : 0, front = inFront(i, p), below = y < 0.312 ? 1 : 0, arch = i ? 1 - soft(-0.74, -0.68, x) : 0;
  const top = mix(below ? D * 0.56 : Math.min(0.03, D * 0.5), i ? 0.05 : 0.034, pillar), H = Math.max(0.004, Math.min(0.042, D - top - 0.02)), start = Math.min(clear * 0.4, 0.012);
  // From the paint, or from the valley between both doors, to the flat part. Beside the hinges and the cable it is wider
  const valley = 0.03 + (i ? 0 : [[0.757, 0.018], [0.668, 0.012], [0.455, 0.018]].reduce((s, [h, more]) => s + more * Math.exp(-(((y - h) / 0.036) ** 2)), 0));
  const first = [[0, 0], [0.0007, 0.0028], [Math.min(0.003, clear * 0.2), top - Math.min(0.012, top * 0.4)], [Math.max(0.0035, start * 0.6), top - 0.002]].map(([t, d], k) => [mix(t, VALLEY[k][0] * Math.min(clear, valley), pillar), mix(d, mix(top, 0.056, VALLEY[k][1]), pillar)]);
  const last = on(clear, D - 0.016), rest = [[0.12, D - 0.015], [0.3, D - 0.0065], [0.6, D - 0.003]].map(([t, d]) => [...between(last, S, t), z - d]);
  const all = [...first, ...SHOULDER.map(([a, h], k) => [mix(a, ARCH[k][0], arch) * clear, top + mix(h, ARCH[k][1], arch) * H])].map(([t, d]) => on(t, d)).concat(rest, [S]);
  const up = middle ? soft(0.8, 0.868, y) : 0;
  if (up) return all.map((o, k) => (k < STRIP.length ? mix3(o, [x + (i ? -1 : 1) * STRIP[k][0], y, z - STRIP[k][1]], up) : o));
  if (!front) return all;
  const pocket = [...HOLLOW.map(([t, d]) => [x - t, y, z - Math.min(d, D * 0.86)]), ...[0.3, 0.55, 0.8].map((t) => [...between([x, y], S, t), z - D * mix(0.87, 0.975, t)]), S];
  return all.map((o, k) => mix3(o, pocket[k], front));
}

// ---------- the seal ----------

const BULB = [[-0.0052, -0.004], [-0.0066, 0.0015], [-0.0052, 0.0072], [-0.0006, 0.0108], [0.0052, 0.0112], [0.0102, 0.0082], [0.0124, 0.0028], [0.0118, -0.0035], [0.0086, -0.0082], [0.003, -0.0104], [-0.0022, -0.0092]]; // seen along it: so far into the opening, so far out of the car
const BESIDE = 0.017, POST = 0.0405; // how far from the edge of the opening it runs beside the windows, and on the pillar between the doors
// Where the line through a and b meets the one through c and d
const meet = (a, b, c, d) => { const [p, q, r, s] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]], t = ((c[0] - a[0]) * s - (c[1] - a[1]) * r) / (p * s - q * r); return [a[0] + p * t, a[1] + q * t]; };

// Its middle line, once around the opening: below along those places, and above beside the edge of the door. The answer: at each place where it is, which way is in, and which way is out of the car
export function wayOf(i, ring, places, belt, wall) {
  const n = ring.length, area = ring.reduce((s, [x, y], k) => { const [a, b] = ring[(k + 1) % n]; return s + x * b - a * y; }, 0), sense = Math.sign(area), low = places.map((r) => sealAt(r));
  const start = ring.findIndex((p, k) => !taken(i, p, belt) && taken(i, ring.at(k - 1), belt)), high = [];
  for (let k = start; !taken(i, ring[k % n], belt); k++) high.push(ring[k % n]);
  const lines = high.slice(1).flatMap((b, k) => {
    const a = high[k], l = away(a, b), post = i ? a[0] > -0.24 && a[1] < 1.33 : a[0] < -0.18 && a[1] < 1.33, off = post ? POST : BESIDE, m = [(-(b[1] - a[1]) / l) * sense * off, ((b[0] - a[0]) / l) * sense * off];
    return l < 0.02 ? [] : [[a, b].map(([x, y]) => [x + m[0], y + m[1]])];
  });
  const all = [low.slice(-2), ...lines, low.slice(0, 2)], corners = all.slice(1).flatMap(([c, d], k) => {
    const [a, b] = all[k], turn = Math.abs(Math.atan2((b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]), (b[0] - a[0]) * (d[0] - c[0]) + (b[1] - a[1]) * (d[1] - c[1])));
    return turn < 0.2 ? (k === 0 || k === all.length - 2 ? [k ? b : c] : [between(b, c, 0.5)]) : [[...meet(a, b, c, d), turn > 0.5 ? 0.03 : 0]];
  });
  const line = arcs([...low.map(([x, y]) => [x, y, 0]), ...corners], 6), m = line.length;
  // It starts on the sill, where it is straight: there its end meets its beginning
  const from = line.findIndex(([x], k) => k > 2 && k < low.length - 2 && (i ? x > -0.45 : x > 0.35)), turnedLine = Array.from({ length: m + 1 }, (_, k) => line[(from + k) % m]);
  const depth = ([x, y]) => {
    let best = [Infinity, 0];
    for (let k = 0; k < high.length - 1; k++) { const [a, b] = [high[k], high[k + 1]], l = away(a, b) || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (l * l))), o = mix3(a, b, t), d = away(o, [x, y]); if (d < best[0]) best = [d, o[2] + LEAN * (o[1] - y) - DEEP]; }
    return best[1];
  };
  return turnedLine.map(([x, y], k) => {
    const [a, b] = [k ? turnedLine[k - 1] : line[(from + m - 1) % m], k < m ? turnedLine[k + 1] : line[(from + 1) % m]], l = away(a, b), up = soft(-0.005, 0.06, y - belt(x)), out = unit([0, 0.5 * up, 1]), far = [(-(b[1] - a[1]) / l) * sense, ((b[0] - a[0]) / l) * sense, 0];
    return { o: [x, y, up ? mix(wall(x), depth([x, y]), up) : wall(x)], n: unit(sub(far, out.map((v) => v * dot(far, out)))), out, up };
  });
}

// ---------- what is on it ----------

// A hinge of the rear door: a pressed plate with two bolts, and in its middle a rounded channel that runs out to the pin
function hinge(pen, on, y, out) {
  const x = -0.1735, o = on(x, y), way = unit([0.12, 0, 1]), face = plane(add(o, way, 0.0012), unit([1, 0, -0.12]), UP);
  out.dim = () => 0.16;
  pebble(pen, SHEET, face, arcs([[-0.018, -0.0215, 0.004], [-0.012, -0.033, 0.005], [0.0115, -0.0335, 0.005], [0.0185, -0.026, 0.004], [0.0185, 0.0255, 0.004], [0.0125, 0.0335, 0.005], [-0.0115, 0.033, 0.005], [-0.018, 0.0215, 0.004]], 3), [[0, -0.004], [0, 0.0016], [0.0007, 0.0028], [0.002, 0.0032]], { across: () => APART });
  const line = spline([[0.0135, 0.0028], [0.006, 0.0036], [-0.004, 0.0068], [-0.013, 0.0112]], 3).map(([u, h]) => [u, h]), half = 0.0122, arch = [[-1, 0], [-0.86, 0.34], [-0.55, 0.66], [0, 0.78], [0.55, 0.66], [0.86, 0.34], [1, 0]];
  const rings = line.map(([u, h], k) => arch.map(([v, w]) => face(u, v * half * mix(0.62, 1, soft(0, 0.5, k / (line.length - 1))), h * mix(0.35, 1, k / (line.length - 1)) + w * 0.0062 * soft(-0.1, 0.4, k / (line.length - 1)))));
  loft(pen, SHEET, [arch.map(() => face(0.0148, 0, 0.0028)), ...rings], { closed: false, out: way, across: () => APART });
  for (const v of [-0.0232, 0.0232]) {
    out.dim = () => 0.12;
    turned(pen, STEEL, face(0.0052, v, 0.0028), way, [[0, 0.0072], [0.0012, 0.007], [0.0013, 0.0052]], 16, 0);
    turned(pen, STEEL, face(0.0052, v, 0.0038), way, [[0, 0.0055, true], [0.0036, 0.0055, true], [0.0046, 0.0042], [0.0043, 0.0026], [0.0043, 0]], 6, 0);
  }
}

// The striker, in which the latch of a door closes: a gold plate with two screws and between them a black loop that lies across. o: its middle on the sheet, way: which way that looks, along: the way in which the plate is long
function striker(pen, o, way, along, out) {
  const across = unit(cross(along, way)), face = plane(o, across, along), high = 0.0235;
  out.dim = () => 0.1;
  pebble(pen, GOLD, face, arcs([[-0.0105, -high, 0.0095], [0.0105, -high, 0.0095], [0.0148, 0, 0.02], [0.0105, high, 0.0095], [-0.0105, high, 0.0095], [-0.0148, 0, 0.02]], 5), [[0, -0.004], [0, 0.0012], [0.0008, 0.0022]]);
  for (const v of [-0.0142, 0.0142]) screw(pen, face(0, v, 0.0022), way, 0.0062, out);
  out.dim = () => 0.25;
  const loop = spline([[-0.0098, 0, 0.001], [-0.0098, 0, 0.013], [-0.0082, 0, 0.0185], [-0.004, 0, 0.0212], [0.004, 0, 0.0212], [0.0082, 0, 0.0185], [0.0098, 0, 0.013], [0.0098, 0, 0.001]], 2);
  bar(pen, SOOT, loop.map(([u, v, h]) => face(u, v, h)), 0.0031, { n: 9 });
  for (const u of [-0.0098, 0.0098]) turned(pen, GOLD, face(u, 0, 0.002), way, [[0, 0.0048], [0.0028, 0.0046], [0.0034, 0.0036]], 12, 0);
}

function pillar(pen, on, wayAt, out) {
  for (const y of [0.757, 0.455]) hinge(pen, on, y, out);
  const o = on(-0.1262, 0.6165), way = wayAt(-0.1262, 0.6165);
  striker(pen, o, way, unit(sub(UP, way.map((v) => v * way[1]))), out);
  // The cable to the rear door in its sleeve of rubber, and the stop of the front door further down
  const c = on(-0.17, 0.668), at = plane(c, unit([1, 0, -0.35]), UP);
  out.dim = () => 0.3;
  turned(pen, SOOT, c, unit([0.35, 0, 1]), [[-0.002, 0.0128], [0.0022, 0.0126], [0.0042, 0.0108], [0.0046, 0.0082], [0.0032, 0.0062], [0.0048, 0.0052]], 18, 0);
  bar(pen, SOOT, spline([at(0, 0, 0.001), at(-0.004, -0.002, 0.009), at(-0.014, -0.012, 0.0135), at(-0.021, -0.034, 0.013), at(-0.026, -0.07, 0.011), at(-0.034, -0.1, 0.008)], 4), 0.0042, { n: 8 });
}

// ---------- all of it ----------

// rings: the edges of both doors. belt, wall: how high the windows begin, and how far from the middle the inner side is
export function frames({ out, BONE, rings, belt, wall }) {
  const { dim } = out;
  rings.forEach((ring, i) => {
    const twin = new Twin(out, BONE.body), places = placesOf(ring, i, belt, wall).filter((r) => !r.high), all = places.map((r) => frameOf(r, i)), light = new Map();
    all.forEach((list, k) => list.forEach((o, m) => light.set(o, mix(SHADE[m], POCKET[m], inFront(i, places[k].p)))));
    const kept = spared(all, places.map((r) => ({ ...r, slot: 0 })));
    out.dim = (o) => light.get(o) ?? 0.14;
    loft(twin, SHEET, kept, { closed: false, out: RIGHT, across: () => APART });
    // Below the seal the sheet goes on, flat, to under the plate on the sill, and down to the carpet. Beside the pillar the seal goes up: there one would look down past it to the bare back of the paint
    out.dim = () => 0.4;
    loft(twin, SHEET, thin(places.filter(({ p }) => p[1] < 0.312).map(({ p: [x, y, z], w }) => [[x, y + 0.0004, z - 0.006], [x, y + 0.0015, w - 0.004], [x, 0.297, w - 0.005]]), 0.0005, 0.15), { closed: false, out: [0, 1, -0.3], across: () => APART });
    const way = wayOf(i, ring, places, belt, wall);
    out.dim = () => 0.55;
    loft(twin, SEAL, thin(way.map(({ o, n, out: far }) => BULB.map(([u, v]) => add(add(o, n, u), far, v))), 0.0005, 0.07));
    // Behind it the brown cover that one sees from the seats, below the windows
    const cover = places.filter((r) => !r.above).map((r) => { const s = sealAt(r), z = r.w, l = away(r.p, s), n = [(s[0] - r.p[0]) / l, (s[1] - r.p[1]) / l], far = Math.min(0.045, l - 0.002), step = (d) => [s[0] + n[0] * d, s[1] + n[1] * d]; return [[...step(0.0035), z - 0.0085], [...step(-0.003), z - 0.0112], [...step(-far * 0.5), z - 0.0095], [...step(-far), z - 0.003]]; });
    out.dim = dim;
    loft(twin, TRIM, thin(cover, 0.0006, 0.09), { closed: false, out: LEFT });
    // Behind the rear door brown velour runs from there in to the seat
    if (i) loft(twin, VELOUR, thin(places.filter((r) => !r.above && r.p[0] < -0.7 && r.b[1] > 0.4).map((r) => { const s = sealAt(r), l = away(r.p, s), n = [(s[0] - r.p[0]) / l, (s[1] - r.p[1]) / l]; return [[0.0035, 0.0085], [0.0052, 0.02], [0.004, 0.05], [-0.006, 0.09], [-0.022, 0.13]].map(([u, d]) => [s[0] + n[0] * u, s[1] + n[1] * u, r.w - d]); }), 0.0006, 0.09), { closed: false, out: [1, 0.6, 0] });
    const on = onto(kept, SHADE, 0, 9), wayAt = (x, y) => { const d = 0.006, [a, b, c, e] = [on(x + d, y), on(x - d, y), on(x, y + d), on(x, y - d)]; return a && b && c && e ? unit([-(a[2] - b[2]) / (2 * d), -(c[2] - e[2]) / (2 * d), 1]) : RIGHT; };
    if (!i) pillar(twin, (x, y) => on(x, y) ?? [x, y, 0.735], wayAt, out);
    else {
      const o = on(-1.068, 0.812) ?? [-1.068, 0.812, 0.72], look = wayAt(-1.068, 0.812);
      striker(twin, o, look, unit(sub([0.42, 0.9, 0], look.map((v) => v * dot([0.42, 0.9, 0], look)))), out);
      out.dim = () => 0.3;
      // Two small pips and a round mark that are pressed into the flat part
      out.dim = () => 0.14;
      for (const [x, y, r] of [[-0.93, 0.662, 0.0042], [-0.945, 0.673, 0.0042], [-1.03, 0.672, 0.0085]]) { const at = on(x, y); if (at) turned(twin, SHEET, at, wayAt(x, y), r > 0.005 ? [[-0.0002, r], [0.0007, r * 0.9], [0.0002, r * 0.74], [0.0002, 0]] : [[-0.0002, r], [0.0009, r * 0.62], [0.0012, 0]], 12, 0); }
    }
    out.dim = dim;
  });
}
