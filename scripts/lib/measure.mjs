// From measured heights (heights.mjs) to buildings: how high each one is, and where towers stand on a wide lower part that the map draws as one outline.
//
// A building here is one of mapfiles.mjs, in metres of the world. known: the map has its height, it stays. told: its height was published (published.mjs), and
// this is its kind. look() adds what was measured inside its outline (dots, upper, top) and its `towers`, decide() gives it a new height `to` and perhaps a
// new `kind`.

import { STYLE } from '../../shared/kinds.js';
import { STEP } from './heights.mjs';
import { Buckets, centroid, clean, inRing, inRings, meets, ringArea } from './shapes.mjs';

export const FLOOR = { [STYLE.house]: 3.1, [STYLE.shop]: 3.9, [STYLE.flat]: 3.1, [STYLE.office]: 4, [STYLE.civic]: 3.7, [STYLE.parking]: 3, [STYLE.condo]: 3.2 };
const UNSEEN = 2.4; // metres: where less is measured there was no building yet, or it stands below trees

// What is measured is not what is real. Low buildings fit, towers are measured too high, and from 98 m on everything looks the same: then this is the
// usual height of such towers. The numbers come from the 48,000 buildings of the Klang Valley whose real height the map has: [measured, real] in metres,
// measured is what a tenth of the building is higher than.
const REAL = [
  [0, 1], [6, 6.6], [8, 8.5], [10, 11], [12, 13.5], [14, 15], [20, 16.3], [25, 18.5], [30, 22.5], [35, 26], [40, 30], [45, 33.5], [50, 37], [60, 40.5], [70, 47], [80, 54.5], [90, 65],
  [94, 73], [96, 79], [97, 84], [98, 101], [99, 118], [99.5, 131], [128, 131],
];
export function real(measured) {
  const i = Math.max(1, REAL.findIndex(([m]) => m >= measured)), [a, x] = REAL[i - 1], [b, y] = REAL[i];
  return x + ((y - x) * (measured - a)) / (b - a);
}

// Houses and shops: from so many metres on (what a quarter of the building is higher than) they have 2, 3, 4 ... floors.
const LIMITS = { [STYLE.house]: [4.9, 11.6, 15.6], [STYLE.shop]: [5, 10.2, 16.2, 21.5, 26] };
const floorsOf = (kind, measured) => 1 + LIMITS[kind].filter((m) => measured >= m).length;

const isRow = (b) => (b.kind === STYLE.house || b.kind === STYLE.shop) && b.area < 900;
// Beside something much higher a house looks higher than it is: it has at most one floor more than its lowest quarter shows.
const atMost = (b) => (b.vague && b.upper >= UNSEEN ? floorsOf(b.kind, b.upper) + 1 : Infinity);
const isBlock = (b) => b.kind === STYLE.flat || b.kind === STYLE.condo || b.kind === STYLE.office || (b.kind === STYLE.shop && b.area >= 900);
// The height that a share of all cells does not reach. count: how many cells have which height.
export function share(count, f) {
  let left = Math.floor(sum(count) * f), i = 0;
  while (i < count.length && left >= count[i]) left -= count[i++];
  return i < count.length ? i * STEP : 0;
}
export const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

// ---------- looking ----------

export const CELL = 2; // metres

// Fills all cells whose middle lies inside of a building. label: n × n cells from x0, z0 on.
export function fill(label, n, x0, z0, rings, value) {
  let lo = Infinity, hi = -Infinity;
  for (let i = 1; i < rings[0].length; i += 2) {
    lo = Math.min(lo, rings[0][i]);
    hi = Math.max(hi, rings[0][i]);
  }
  for (let j = Math.max(0, Math.ceil((lo - z0) / CELL - 0.5)), last = Math.min(n - 1, Math.floor((hi - z0) / CELL - 0.5)); j <= last; j++) {
    const z = z0 + (j + 0.5) * CELL, cuts = [];
    for (const r of rings) for (let i = 0, k = r.length - 2; i < r.length; k = i, i += 2) if (r[i + 1] > z !== r[k + 1] > z) cuts.push(r[i] + ((r[k] - r[i]) * (z - r[i + 1])) / (r[k + 1] - r[i + 1]));
    cuts.sort((a, b) => a - b);
    for (let c = 1; c < cuts.length; c += 2) {
      const from = Math.max(0, Math.ceil((cuts[c - 1] - x0) / CELL - 0.5)), to = Math.min(n - 1, Math.floor((cuts[c] - x0) / CELL - 0.5));
      if (to >= from) label.fill(value, j * n + from, j * n + to + 1); // a building beside the square has nothing in it
    }
  }
}

// What was measured in the buildings of `mine`. all: these and what lies around them, in a square of n × n cells from x0, z0 on. Where two overlap the
// smaller one counts: the map draws towers on top of the lower part that they stand on. free(ring): may a new tower stand there?
export const LEVELS = 256;
const memory = [];
export const room = (i, Kind, length) => { // the same memory for every square
  if (!(memory[i]?.length >= length)) memory[i] = new Kind(Math.ceil(length * 1.3));
  return memory[i].subarray(0, length).fill(0);
};
export function look(heights, all, mine, x0, z0, n, free = () => true) {
  const order = [null, ...all.filter((b) => b.kind !== STYLE.canopy).sort((a, b) => b.area - a.area)], usual = new Uint8Array(order.length);
  const field = room(0, Uint8Array, n * n), label = room(1, Int32Array, n * n), count = room(2, Uint32Array, order.length * LEVELS), clear = room(3, Uint32Array, order.length * LEVELS);
  const of = (list, i) => list.subarray(i * LEVELS, (i + 1) * LEVELS);
  const below = new Int32Array(order.length); // on which building each one stands
  heights.square(x0, z0, n, CELL, field);
  for (let i = 1; i < order.length; i++) {
    const { cx, cz, rings } = order[i], x = Math.floor((cx - x0) / CELL), z = Math.floor((cz - z0) / CELL);
    if (x >= 0 && z >= 0 && x < n && z < n) below[i] = label[z * n + x];
    fill(label, n, x0, z0, rings, i);
  }
  // How many cells of each building have which height. clear: without those beside something much higher, for the pictures are not sharp. Towers of more than
  // 100 m look no higher than others of 80 m there, but the map knows many of them.
  const full = room(5, Uint8Array, n * n);
  for (let k = 0; k < label.length; k++) {
    if (label[k]) count[label[k] * LEVELS + field[k]]++;
    full[k] = label[k] && order[label[k]].known && order[label[k]].h > 100 ? LEVELS - 1 : field[k];
  }
  for (let i = 1; i < order.length; i++) usual[i] = share(of(count, i), 0.5) / STEP;
  // The map draws some towers on top of their lower part. Close to them that part looks as high as they are, so there it is not measured. What covers less
  // than a fifth of a building is no tower of it, but its stairs or lifts.
  const under = new Uint8Array(order.length), towers = new Float64Array(order.length), high = (i) => usual[i] * STEP > 30;
  for (let i = 1; i < order.length; i++) if (below[i] && high(i)) towers[below[i]] += order[i].area;
  for (let i = 1; i < order.length; i++) under[i] = !order[i].known && !order[i].roof && towers[i] > 0.2 * order[i].area;
  const close = [];
  for (let k = 0; k < label.length; k++) if (under[label[k]] && beside(k % n, Math.floor(k / n), n, 5, (at) => below[label[at]] === label[k] && high(label[at]))) close.push(k);
  for (const k of close) { count[label[k] * LEVELS + field[k]]--; label[k] = 0; }
  for (let i = 1; i < order.length; i++) if (under[i]) usual[i] = share(of(count, i), 0.5) / STEP;
  const { most, w } = highest(full, n);
  for (let z = 0, k = 0; z < n; z++) {
    for (let x = 0; x < n; x++, k++) {
      const i = label[k], limit = usual[i] * 1.3 + 6 / STEP;
      if (i && (most[((z >> 3) + 1) * w + (x >> 3) + 1] <= limit || !beside(x, z, n, 3, (at) => full[at] > limit && label[at] !== i))) clear[i * LEVELS + field[k]]++;
    }
  }
  const cells = new Map();
  for (let i = 1; i < order.length; i++) {
    const b = order[i], own = of(clear, i), every = of(count, i);
    if (!mine.has(b)) continue;
    b.dots = sum(every);
    if (under[i] && (b.dots < 12 || real(usual[i] * STEP) > 27)) { // hardly anything of it can be seen, or only the towers: the guess stays
      Object.assign(b, { dots: 0, half: 0, upper: 0, top: 0, vague: true });
      continue;
    }
    b.half = usual[i] * STEP;
    b.vague = sum(own) < Math.max(6, b.dots * 0.15); // all of it is beside something higher: at most as high as its lowest parts look
    [b.upper, b.top] = b.vague ? [share(every, 0.25), share(every, 0.25)] : [share(own, 0.75), share(own, 0.9)];
    // The map says that it has a few floors, but its middle looks as high as a tower: then only its lower part was counted, or it was built anew.
    b.wrong = b.known && !b.keep && !b.vague && b.h < 26 && b.min === 0 && b.area > 300 && share(own, 0.5) > 60 && !skirt(b, order);
    if (wide(b, share(every, 0.2))) cells.set(i, []);
  }
  if (cells.size) for (let k = 0; k < label.length; k++) if (label[k]) cells.get(label[k])?.push(k);
  for (const [i, list] of cells) carve(order[i], { field, n, x0, z0, free, own: (k) => !label[k] || label[k] === i, higher: (k) => beside(k % n, Math.floor(k / n), n, 5, (at) => label[at] && label[at] !== i && usual[label[at]] > field[k] * 0.9) }, list);
  for (const b of mine) if (b.wrong && !b.towers) b.known = false;
  // The highest cells of a lower part are always close to its towers: there the middle says more.
  for (let i = 1; i < order.length; i++) if (under[i] && mine.has(order[i]) && !order[i].towers) order[i].upper = order[i].top = order[i].half;
}

const sum = (count) => { let all = 0; for (const v of count) all += v; return all; };

// Does it touch towers that the map knows and that are larger than it? Then it is their lower part, and they lean over it in the pictures.
const skirt = (b, all) => sum(all.map((q) => (q && q !== b && q.known && q.h > 60 && meets(q, b) ? q.area : 0))) > b.area;

// The highest cell around each square of 8 × 8 cells, w squares in a line. There is one more on every side.
function highest(field, n) {
  const w = Math.ceil(n / 8) + 2, squares = new Uint8Array(w * w), most = new Uint8Array(w * w);
  for (let z = 0, k = 0; z < n; z++) for (let x = 0; x < n; x++, k++) { const s = ((z >> 3) + 1) * w + (x >> 3) + 1; if (field[k] > squares[s]) squares[s] = field[k]; }
  for (let s = w + 1; s < squares.length - w - 1; s++) for (const j of [-w, 0, w]) for (let i = -1; i <= 1; i++) most[s] = Math.max(most[s], squares[s + j + i]);
  return { most, w };
}

// Is there such a cell up to so many cells away?
export function beside(x, z, n, reach, is) {
  for (let j = Math.max(0, z - reach); j <= Math.min(n - 1, z + reach); j++) for (let i = Math.max(0, x - reach); i <= Math.min(n - 1, x + reach); i++) if (is(j * n + i)) return true;
  return false;
}

// ---------- towers on a wide lower part ----------

const LEAST = 240; // square metres of a tower
const tower = (area, top, low) => (area > 800 ? top > 36 && top - low > 17 : top > 45 && top - low > 24); // small ones have to be clearly higher than the rest
const wide = (b, low) => b.area > 900 && b.min === 0 && b.kind !== STYLE.worship && !b.keep && tower(b.area, b.top, low) && (!b.known || b.wrong || (b.area > 4000 && b.h > 40));

function carve(b, piece, cells) {
  const { field, n, higher } = piece, measured = (list, f) => {
    const count = new Uint32Array(LEVELS);
    for (const k of list) count[field[k]]++;
    return share(count, f);
  };
  const low = measured(cells, 0.2), own = cells.filter((k) => field[k] * STEP < low + 8 || !higher(k));
  const groups = (list, metres) => apart(list.filter((k) => field[k] * STEP > metres), n).flatMap((g) => sturdy(g, n)).filter((g) => g.length * CELL ** 2 > LEAST);
  // A tower begins half way up between the lower part and its top. What is left beside a higher one can be one, too.
  const split = (list, metres) => groups(list, metres).flatMap((g) => {
    const half = (low + measured(g, 0.9)) / 2, high = half > metres + 2 ? split(g, half) : [];
    if (!high.length) return [g];
    const close = grown(high.flat(), n, 5);
    return [...high, ...split(g.filter((k) => !close.has(k)), metres)];
  });
  let towers = split(own, low + 8).map((g) => ({ cells: g, top: measured(g, 0.9) })).filter((t) => tower(t.cells.length * CELL ** 2, t.top, low)).map((t) => ({ ...t, ring: outline(b, t.cells, piece) })).filter((t) => t.ring && piece.free(t.ring));
  // Of a height that the map knows only half is taken away: whoever wrote it down most likely drew the tower.
  if (towers.reduce((all, t) => all + Math.abs(ringArea(t.ring)), 0) > (b.known && !b.wrong ? 0.5 : 0.8) * b.area) return;
  const lowest = () => { // the lower part is what is not close to a tower
    const close = grown(towers.flatMap((t) => t.cells), n, 3), rest = own.filter((k) => !close.has(k));
    return b.wrong ? b.h : real(b.below = rest.length > 12 ? measured(rest, 0.5) : low);
  };
  for (let count = -1; count !== towers.length; ) { // a few floors more are no tower
    const least = lowest();
    count = towers.length;
    towers = towers.filter((t) => real(t.top) > Math.max(least * 1.5, least + 12));
  }
  if (!towers.length) return;
  if (!carries(cells, own, towers, piece, measured, (low + Math.min(...towers.map((t) => t.top))) / 2)) return;
  b.towers = towers.map(({ cells: own, top, ring }) => {
    const [cx, cz] = centroid(ring);
    return { tile: b.tile, kind: towerOn(b, real(top)), known: false, h: 0, min: 0, rings: [ring], area: Math.abs(ringArea(ring)), cx, cz, dots: own.length, half: measured(own, 0.5), upper: measured(own, 0.75), top };
  });
  // The map knows how high all of it is: that is its highest tower.
  if (b.known && !b.wrong) {
    const best = Math.max(...b.towers.map((t) => t.top));
    for (const t of b.towers) Object.assign(t, t.top === best ? { known: true, h: b.h, kind: b.told ?? t.kind } : { to: Math.round((b.h * real(t.top)) / real(best)) });
    b.known = false;
  }
}

// Is there really a lower part? The pictures are not sharp, and a tall tower stands up to 20 m beside its outline in them, so often only half of the outline
// looks high though all of it is the tower. A real lower part is wide and flat, less than 0.4 times as high as the tower, and the outline does not fit on what
// is high, however one moves it. Small outlines have none. Tried with 1,116 towers whose height the map knows (61 are cut, without this it was nearly
// every second one) and with 166 lower parts on which the map draws the towers itself (116 are found).
function carries(cells, own, towers, { field, n, own: mine }, measured, half) {
  const all = new Set(cells), close = grown(towers.flatMap((t) => t.cells), n, 4), most = Math.max(...towers.map((t) => t.top));
  // without its edge, as far as something is left then
  const inner = [3, 2, 1, 0].map((r) => cells.filter((k) => [r, -r, r * n, -r * n].every((d) => all.has(k + d)))).find((list) => list.length > cells.length / 4);
  const rest = [inner, own].map((list) => list.filter((k) => !close.has(k))).find((list) => list.length > 12);
  if (!rest || real(measured(rest, 0.5)) > 0.4 * real(most)) return false;
  let best = 0;
  for (let j = -10; j <= 10; j += 2) for (let i = -10; i <= 10; i += 2) best = Math.max(best, inner.reduce((sum, k) => { const at = k + j * n + i; return sum + (field[at] * STEP > half && mine(at)); }, 0));
  const area = cells.length * CELL ** 2;
  return best < inner.length * (area < 2500 ? 0.6 : area < 4000 ? 0.8 : 0.9);
}

// Cells that hang together, as lists
function apart(list, n) {
  const left = new Set(list), out = [];
  for (const k of left) {
    const group = [k];
    left.delete(k);
    for (const at of group) for (const next of [at - 1, at + 1, at - n, at + n]) if (left.delete(next)) group.push(next);
    out.push(group);
  }
  return out;
}

// These cells and those that are up to so many steps away
function grown(list, n, reach) {
  const out = new Set(list);
  for (let edge = [...out]; reach--; ) {
    const more = [];
    for (const k of edge) for (const next of [k - 1, k + 1, k - n, k + n]) if (!out.has(next)) { out.add(next); more.push(next); }
    edge = more;
  }
  return out;
}

// A group without what is narrower than 10 m. It can fall apart.
function sturdy(group, n) {
  let inner = new Set(group);
  const all = new Set(group);
  for (let i = 0; i < 2; i++) { const now = inner; inner = new Set([...now].filter((k) => now.has(k - 1) && now.has(k + 1) && now.has(k - n) && now.has(k + n))); }
  return apart([...inner], n).filter((g) => g.length > 5).map((core) => [...grown(core, n, 3)].filter((k) => all.delete(k)));
}

// What a tower on such a lower part is, or one that is higher than its kind can be: then somebody built it after the map was drawn. In the middle of the
// city there are offices, elsewhere people live there.
const HIGHEST = { [STYLE.civic]: 45, [STYLE.factory]: 40, [STYLE.mall]: 46, [STYLE.parking]: 38, [STYLE.worship]: 36 }; // metres
export function towerOn({ kind, cx, cz }, h) {
  if (kind === STYLE.office || h < (HIGHEST[kind] ?? 0)) return kind;
  const city = Math.hypot(cx, cz) < 3200 || Math.hypot(cx + 700, cz - 2000) < 2600; // as in buildings.mjs
  return city && kind !== STYLE.flat && kind !== STYLE.condo && kind !== STYLE.house ? STYLE.office : STYLE.flat;
}

// The outline of a tower: as straight as its building. A rectangle if it nearly is one, otherwise steps of 5 m.
function outline(b, group, { n, x0, z0 }) {
  const points = group.map((k) => [x0 + ((k % n) + 0.5) * CELL, z0 + (Math.floor(k / n) + 0.5) * CELL]), main = direction(b.rings[0]);
  const frame = (angle, points) => {
    const c = Math.cos(angle), s = Math.sin(angle), us = Float64Array.from(points, ([x, z]) => x * c + z * s).sort(), vs = Float64Array.from(points, ([x, z]) => z * c - x * s).sort();
    const cut = Math.floor(points.length * 0.015), box = [us[cut] - CELL / 2, us[us.length - 1 - cut] + CELL / 2, vs[cut] - CELL / 2, vs[vs.length - 1 - cut] + CELL / 2];
    return { c, s, box, angle, full: (group.length * CELL ** 2) / ((box[1] - box[0]) * (box[3] - box[2])) };
  };
  const some = points.filter((_, i) => i % Math.ceil(points.length / 400) === 0), straight = frame(main, points);
  let best = straight;
  for (let i = 1; i < 30; i++) {
    const f = frame(main + (i * Math.PI) / 60, some);
    if (f.full > best.full) best = f;
  }
  const f = best.full > straight.full * 1.12 ? frame(best.angle, points) : straight, world = (u, v) => [u * f.c - v * f.s, u * f.s + v * f.c];
  let ring;
  if (f.full > 0.74) {
    // A side that is close to a wall of the building stands on that wall.
    const outer = b.rings[0], REACH = 5, box = [...f.box], open = (at) => {
      let out = 0, all = 0;
      for (let i = 0.1; i < 1; i += 0.1, all++) if (!inRing(outer, ...world(...at(i)))) out++;
      return out > 0.65 * all;
    };
    const [u0, u1, v0, v1] = box, between = (a, c, i) => a + (c - a) * i;
    if (open((i) => [u0 - REACH, between(v0, v1, i)])) box[0] -= REACH;
    if (open((i) => [u1 + REACH, between(v0, v1, i)])) box[1] += REACH;
    if (open((i) => [between(u0, u1, i), v0 - REACH])) box[2] -= REACH;
    if (open((i) => [between(u0, u1, i), v1 + REACH])) box[3] += REACH;
    ring = within(outer, f, box) ?? [world(u0, v0), world(u1, v0), world(u1, v1), world(u0, v1)].flat();
    let out = 0;
    for (let i = 0.1; i < 1; i += 0.2) for (let k = 0.1; k < 1; k += 0.2) if (!inRings(b.rings, ...world(between(u0, u1, i), between(v0, v1, k)))) out++;
    if (out > 3) ring = null; // it would stick out
  }
  ring ??= steps(points, f)?.flatMap(([u, v]) => world(u, v));
  if (!ring) return null;
  ring = shrink(clean(ring, 0.4), 0.3); // so that its walls do not lie on those of the lower part
  return ring.length >= 6 && Math.abs(ringArea(ring)) > LEAST * 0.7 ? ring : null;
}

// The direction of most walls. Those across count the same.
function direction(r) {
  let x = 0, z = 0;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const dx = r[i] - r[j], dz = r[i + 1] - r[j + 1], a = 4 * Math.atan2(dz, dx), l = Math.hypot(dx, dz);
    x += l * Math.cos(a);
    z += l * Math.sin(a);
  }
  return Math.atan2(z, x) / 4;
}

// The part of an outline inside of a box, or null if it falls apart
function within(outer, { c, s }, [u0, u1, v0, v1]) {
  let ring = [...outer];
  for (const [a, b, d] of [[c, s, u1], [-c, -s, -u0], [-s, c, v1], [s, -c, -v0]]) {
    const out = [], away = (i) => a * ring[i] + b * ring[i + 1] - d;
    for (let i = 0; i < ring.length; i += 2) {
      const k = (i + 2) % ring.length, p = away(i), q = away(k);
      if (p <= 0) out.push(ring[i], ring[i + 1]);
      if (p * q < 0) out.push(ring[i] + ((ring[k] - ring[i]) * p) / (p - q), ring[i + 1] + ((ring[k + 1] - ring[i + 1]) * p) / (p - q));
    }
    ring = out;
    if (ring.length < 6) return null;
  }
  return Math.abs(ringArea(ring)) > 0.75 * (u1 - u0 - 5) * (v1 - v0 - 5) ? ring : null;
}

// An outline with steps around some points, in the directions of a frame
function steps(points, { c, s, box: [u0, u1, v0, v1] }) {
  const SIDE = 5, w = Math.max(1, Math.round((u1 - u0) / SIDE)), h = Math.max(1, Math.round((v1 - v0) / SIDE)), du = (u1 - u0) / w, dv = (v1 - v0) / h, count = new Float32Array((w + 2) * (h + 2)), at = (i, j) => (j + 1) * (w + 2) + i + 1;
  for (const [x, z] of points) {
    const i = Math.floor((x * c + z * s - u0) / du), j = Math.floor((z * c - x * s - v0) / dv);
    if (i >= 0 && j >= 0 && i < w && j < h) count[at(i, j)] += CELL ** 2 / (du * dv);
  }
  const on = Uint8Array.from(count, (v) => (v > 0.5 ? 1 : 0));
  // No two squares that meet only at a corner
  for (let again = true; again; ) {
    again = false;
    for (let j = -1; j < h; j++) {
      for (let i = -1; i < w; i++) {
        const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1);
        if (on[a] && on[e] && !on[b] && !on[d]) on[count[b] > count[d] ? b : d] = again = 1;
        if (on[b] && on[d] && !on[a] && !on[e]) on[count[a] > count[e] ? a : e] = again = 1;
      }
    }
  }
  // Around it: each side of a square with nothing beside it leads on to the next one.
  const next = new Map(), key = (i, j) => j * (w + 1) + i;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      if (!on[at(i, j)]) continue;
      if (!on[at(i, j - 1)]) next.set(key(i, j), key(i + 1, j));
      if (!on[at(i + 1, j)]) next.set(key(i + 1, j), key(i + 1, j + 1));
      if (!on[at(i, j + 1)]) next.set(key(i + 1, j + 1), key(i, j + 1));
      if (!on[at(i - 1, j)]) next.set(key(i, j + 1), key(i, j));
    }
  }
  let best = null;
  while (next.size) {
    const loop = [];
    for (let k = next.keys().next().value; next.has(k); ) {
      loop.push([u0 + (k % (w + 1)) * du, v0 + Math.floor(k / (w + 1)) * dv]);
      const to = next.get(k);
      next.delete(k);
      k = to;
    }
    if (!best || Math.abs(ringArea(loop.flat())) > Math.abs(ringArea(best.flat()))) best = loop;
  }
  return best;
}

// Every wall so many metres further in
function shrink(r, by) {
  const n = r.length, sign = Math.sign(ringArea(r)), side = (i) => {
    const dx = r[(i + 2) % n] - r[i % n], dz = r[(i + 3) % n] - r[(i + 1) % n], l = Math.hypot(dx, dz) || 1;
    return [(-dz / l) * sign, (dx / l) * sign];
  };
  return Array.from({ length: n / 2 }, (_, k) => {
    const [ax, az] = side((k * 2 + n - 2) % n), [bx, bz] = side(k * 2), m = by / Math.max(0.4, 1 + ax * bx + az * bz);
    return [r[k * 2] + (ax + bx) * m, r[k * 2 + 1] + (az + bz) * m];
  }).flat();
}

// ---------- deciding ----------

const ROW = 45, ESTATE = 170; // metres around a house and around a block
const like = (a, b, much) => a.area < b.area * much && b.area < a.area * much;
// What is up to `reach` metres away. The buckets are as wide as that.
function near(buckets, b, reach) {
  const out = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of buckets.at(b.cx + i * reach, b.cz + j * reach)) if (Math.hypot(q.cx - b.cx, q.cz - b.cz) <= reach) out.push(q);
  return out;
}

const height = (b) => (b.known ? b.h : b.to);

// list: all buildings, and their towers
export function decide(list) {
  const rows = new Buckets(ROW), blocks = new Buckets(ESTATE), seen = (b) => b.dots > 2 && b.upper >= UNSEEN && !b.vague;
  for (const b of list) {
    b.first = b.kind;
    if (isRow(b) && b.min === 0 && (seen(b) || b.known)) rows.add(b, b.cx, b.cz, b.cx, b.cz);
    else if (isBlock(b) && seen(b) && !b.towers) blocks.add(b, b.cx, b.cz, b.cx, b.cz);
  }
  const groups = touching(list.filter(isRow));
  for (const group of groups) {
    const tops = group.filter(seen).map((b) => b.top).sort((a, b) => a - b);
    // A tower at one end makes the houses beside it look higher, never lower. Between shops there are narrow hotels, between houses there is nothing like that.
    const at = (f) => tops[Math.floor(tops.length * f)], slope = tops.at(-1) > 2 * at(0.25);
    if (tops.length > 2) for (const b of group) b.row = at(slope && b.kind === STYLE.house ? 0.25 : 0.4);
  }
  // Houses and shops with floors like their neighbours. Only what is much higher than the row that it stands in is looked at alone.
  const inRow = (b) => isRow(b) && (!seen(b) || b.top <= 26 || (b.row <= 26 && (b.kind === STYLE.house || b.top < b.row * 1.8 || b.area < 150)));
  for (const b of list) {
    if (b.known || b.keep || b.to || b.kind === STYLE.canopy || b.min > 8) continue;
    if (b.towers) {
      if (lived(b) && real(b.below) > 6 && real(b.below) < 27) b.kind = STYLE.parking; // what flats stand on here is nearly always their car park
      b.to = whole(b, b.below);
    } else if (inRow(b)) b.to = row(b, rows, seen(b));
    else if (b.upper >= UNSEEN) b.to = isBlock(b) ? block(b, blocks) : whole(b, b.kind === STYLE.factory || b.kind === STYLE.mall || b.kind === STYLE.worship ? b.upper : b.top);
  }
  slices(list);
  pieces(list);
  // Houses that touch each other are equally high, shops are if they look nearly so: as most of them that are seen well, or like the middle one if they are all
  // different. A tower in the row is a matter of its own, and so is a block of flats.
  for (const group of groups) {
    const rows = group.filter((b) => height(b) && (b.known || isRow(b)));
    for (const part of [rows.filter((b) => height(b) < 27), rows.filter((b) => height(b) >= 27)]) {
      const clear = part.filter((b) => b.known || seen(b)), voters = clear.length ? clear : part, count = new Map();
      for (const b of voters) count.set(height(b), (count.get(height(b)) ?? 0) + b.area);
      if (!count.size) continue;
      const [first, area] = [...count].sort((a, b) => b[1] - a[1])[0], same = area > 0.4 * sum(count.values()) ? first : middle(voters.map(height)), usual = middle(part.map((b) => b.upper ?? 0));
      for (const b of part) {
        if (b.known || b.keep) continue;
        if (b.kind === STYLE.house) b.to = same;
        else if (!seen(b) || Math.abs(b.upper - usual) < 8) b.to = Math.min(same, floored(b.kind, atMost(b)));
      }
    }
  }
  twins(list);
  for (const b of list) if (b.to) limits(b);
}

// Some outlines are in the map twice, and that is one building. What was measured is mostly the one on top: the other one shows only in its courtyards.
function twins(list) {
  const at = new Map(), like = (a, b) => a.min === b.min && Math.abs(a.area - b.area) < 0.5;
  for (const b of list) {
    if (b.kind === STYLE.canopy) continue;
    const key = Math.round(b.cx * 10) * 1e7 + Math.round(b.cz * 10);
    if (at.has(key)) at.get(key).push(b); else at.set(key, [b]);
  }
  for (const group of at.values()) {
    if (group.length < 2) continue;
    for (const b of group) {
      if (b.known || b.keep) continue;
      const same = group.filter((q) => q !== b && like(q, b)), sure = same.find((q) => q.known) ?? same.find((q) => q.to && q.dots > b.dots);
      if (sure) Object.assign(b, { kind: sure.kind, to: sure.known ? sure.h : sure.to });
    }
  }
}

// Pieces of a building that the map calls a roof: those that touch each other and look about equally high are equally high.
function slices(list) {
  const close = (a, b, much) => Math.abs(a - b) < much * Math.max(a, b);
  for (const group of touching(list.filter((b) => b.roof && !b.dome && !b.towers && (b.to || b.known)), (a, b) => close(a.half, b.half, 0.3), 2)) {
    const [sure] = group.filter((b) => b.known).sort((a, b) => b.area - a.area), [first, ...rest] = group.filter((b) => !b.known).sort((a, b) => b.area - a.area);
    if (!first) continue;
    let sum = 0;
    const half = [first, ...rest].reduce((all, b) => all + b.area, 0) / 2, { top } = [first, ...rest].sort((a, b) => a.top - b.top).find((b) => (sum += b.area) >= half);
    for (const b of [first, ...rest]) {
      if (sure && close(b.top, sure.top, 0.12)) Object.assign(b, { kind: sure.kind, to: sure.h });
      else b.to = whole(Object.assign(b, { kind: first.kind }), top);
    }
  }
}

// The map draws some towers in pieces, most of them without a height. At its edge a tower is measured too low, for the pictures are not sharp. So a small
// piece that touches a bigger one and looks more than half as high belongs to it, and one of about the same height does, too.
function pieces(list) {
  const high = list.filter((b) => b.half > 20 && b.min < 3 && b.kind !== STYLE.canopy && b.kind !== STYLE.worship).sort((a, b) => b.area - a.area), corners = new Map();
  const at = ({ rings: [r] }) => Array.from({ length: r.length / 2 }, (_, i) => `${Math.round(r[i * 2] * 5)} ${Math.round(r[i * 2 + 1] * 5)}`);
  for (const b of high) {
    const keys = at(b);
    if (!b.known && !b.keep && !b.towers) {
      const whole = keys.flatMap((k) => corners.get(k) ?? []).filter((q) => q.half > 30 && !q.vague && q.half > b.half * 0.95 && (b.area < q.area * 0.6 ? b.half > q.half * 0.55 : Math.abs(b.top - q.top) < q.top * 0.12)).sort((p, q) => q.half - p.half)[0];
      if (whole) {
        b.to = whole.known ? whole.h : whole.to ?? whole.h;
        if (b.area < whole.area * 0.6 || b.kind === STYLE.house || b.kind === STYLE.shop) b.kind = whole.kind;
      }
    }
    if (!b.towers) for (const k of keys) if (corners.has(k)) corners.get(k).push(b); else corners.set(k, [b]);
  }
  // Of a tower in pieces the map sometimes knows only a small one: if the large one looks as high, it is. The strip on its roof says nothing.
  for (const b of high) {
    if (b.known || b.keep || b.towers || b.vague || b.half < 30) continue;
    const [sure] = at(b).flatMap((k) => corners.get(k) ?? []).filter((q) => q.known && !q.vague && q.area > 60 && q.h > 30 && q.h < 1.35 * real(b.top) && Math.abs(b.top - q.top) < 0.12 * b.top).sort((p, q) => q.area - p.area);
    if (sure) b.to = sure.h;
  }
}

const floored = (kind, floors) => floors * FLOOR[kind] + 0.4;

// A house or a shop: as many floors as its neighbours of about the same size
function row(b, rows, seen) {
  const close = []; // the nearest nine: [how far, squared, which]
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      for (const q of rows.at(b.cx + i * ROW, b.cz + j * ROW)) {
        const far = (q.cx - b.cx) ** 2 + (q.cz - b.cz) ** 2;
        if (far > ROW ** 2 || q.kind !== b.kind || !like(q, b, 1.7) || (close.length === 9 && far >= close[8][0])) continue;
        let at = close.length;
        while (at && close[at - 1][0] > far) at--;
        close.splice(at, 0, [far, q]);
        if (close.length > 9) close.pop();
      }
    }
  }
  const votes = close.flatMap(([, q]) => (q.known ? Array(3).fill(typical(q)) : [q.upper]));
  if (!seen && b.area < 45) return 0; // sheds and garages below trees
  if (!votes.length) return b.upper >= UNSEEN ? floored(b.kind, floorsOf(b.kind, b.upper)) : b.kind === STYLE.house ? floored(b.kind, Math.min(2, Math.round(b.h / 3.1))) : 0;
  const all = middle(votes), own = seen && Math.abs(b.upper - all) > 6 && b.area > 100 ? b.upper : all, floors = Math.min(floorsOf(b.kind, own), atMost(b));
  if (b.kind === STYLE.house && floors > 3 && b.area > 150) b.kind = STYLE.flat;
  return floored(b.kind, floors);
}
// What is usually measured for a height that is known
const typical = (b) => { const floors = Math.max(1, Math.round((b.h - 0.4) / FLOOR[b.kind])), l = LIMITS[b.kind]; return floors > l.length ? l[l.length - 1] + 1 : ((l[floors - 2] ?? 3) + l[floors - 1]) / 2; };

// A block of flats or an office: like the other blocks of the estate that have the same size and look equally high
function block(b, blocks) {
  const same = near(blocks, b, ESTATE).filter((q) => like(q, b, 1.25) && Math.abs(q.top - b.top) < 0.15 * Math.max(b.top, q.top));
  // One of the same type close by, whose height the map has, says more than any measuring. The most similar one counts.
  const sure = same.filter((q) => q.known && like(q, b, 1.12) && lived(q) === lived(b) && Math.hypot(q.cx - b.cx, q.cz - b.cz) < 120 && Math.abs(q.top - b.top) < 0.1 * b.top && q.h < 1.35 * real(b.top)).sort((p, q) => unlike(p, b) - unlike(q, b))[0];
  return whole(b, same.length ? middle(same.map((q) => q.top)) : b.top, sure?.h);
}

export const lived = ({ kind }) => kind === STYLE.flat || kind === STYLE.condo || kind === STYLE.house;
const unlike = (a, b) => Math.abs(Math.log(a.area / b.area)) + Math.hypot(a.cx - b.cx, a.cz - b.cz) / 1000;

// A kind that can be so high
export function suit(b, h = b.h) {
  if (b.kind === STYLE.house && h > 11.5) b.kind = STYLE.flat;
  if (b.kind === STYLE.shop && h > 40) b.kind = STYLE.office;
  if (b.kind !== STYLE.civic && h > HIGHEST[b.kind] && !b.roof) b.kind = towerOn(b, h);
}

function whole(b, measured, sure) {
  let h = sure ?? real(measured);
  suit(b, h);
  if (b.kind === STYLE.factory || b.kind === STYLE.mall || b.kind === STYLE.worship) return Math.max(4, Math.round(h * 2) / 2);
  if (b.kind === STYLE.civic && h < 30) h -= 0.6;
  return floored(b.kind, Math.max(1, Math.round((h - 0.4) / FLOOR[b.kind])));
}

// What stands on a building or leads into it, and what leads over it. most: metres below a track, bridge: below a road or a footbridge, which may also
// lead into a tower.
function limits(b) {
  b.to = Math.max(b.to, b.least ?? 0, b.min ? b.min + 4 : 0);
  const most = Math.max(Math.min(b.most ?? Infinity, b.to < 26 ? b.bridge ?? Infinity : Infinity), b.h);
  if (b.to > most) Object.assign(b, { to: most, kind: b.first });
}

// Buildings that share a corner and are alike, as lists. near: metres, if their corners only have to be close.
function touching(list, alike = (a, b) => a.kind === b.kind, near = 0) {
  const first = new Map(), up = new Map(list.map((b) => [b, b])), root = (b) => { while (up.get(b) !== b) b = up.get(b); return b; }, one = near || 0.1;
  const next = near ? [-1, 0, 1] : [0];
  for (const b of list) {
    const [r] = b.rings;
    for (let i = 0; i < r.length; i += 2) {
      const x = Math.round(r[i] / one), z = Math.round(r[i + 1] / one), key = `${x} ${z}`;
      for (const p of next) for (const o of next) for (const q of first.get(`${x + p} ${z + o}`) ?? []) if (q !== b && alike(q, b)) up.set(root(b), root(q));
      if (first.has(key)) first.get(key).push(b); else first.set(key, [b]);
    }
  }
  const out = new Map();
  for (const b of list) { const r = root(b); if (out.has(r)) out.get(r).push(b); else out.set(r, [b]); }
  return [...out.values()].filter((g) => g.length > 1);
}
