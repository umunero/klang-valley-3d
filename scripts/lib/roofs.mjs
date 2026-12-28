// Buildings that the map calls a roof. Some who draw the map call whole towers a roof, and others draw every side of a hipped roof, and of the building only
// that. The game makes thin white roofs on posts of all of them, so there the buildings were missing. The pictures from the satellites show which ones are
// high. What is low, or a single roof of up to 20 m, can be a hall without walls and stays a roof. What is small or narrow stays as it was, for beside a high
// building the pictures show everything as high.

import { STYLE } from '../../shared/kinds.js';
import { STEP } from './heights.mjs';
import { CELL, FLOOR, LEVELS, beside, fill, lived, middle, real, room, share, towerOn } from './measure.mjs';
import { bounds, centroid, inRing, inRings, ringArea, united, wallsOf } from './shapes.mjs';

const isRoof = (b) => b.kind === STYLE.canopy, bigFirst = (a, b) => b.area - a.area;

// What is usually measured under the roofs of `mine`, as half. all, x0, z0 and n: as in look() of measure.mjs. Only what no building covers counts (dots),
// and only if most of that is not explained by something as high beside it, for the pictures are not sharp. What is narrower than 6 m explains nothing: it
// looks as high as the roof beside it.
export function under(heights, all, mine, x0, z0, n) {
  const roofs = all.filter(isRoof).sort(bigFirst), solid = all.filter((b) => !isRoof(b)).sort(bigFirst); // where two overlap the smaller one counts
  if (!roofs.some((b) => mine.has(b))) return;
  const field = room(0, Uint8Array, n * n), label = room(1, Int32Array, n * n), roof = room(4, Int32Array, n * n), count = room(2, Uint32Array, (solid.length + 1) * LEVELS), cells = roofs.map(() => []);
  heights.square(x0, z0, n, CELL, field);
  solid.forEach((b, i) => fill(label, n, x0, z0, b.rings, i + 1));
  roofs.forEach((b, i) => fill(roof, n, x0, z0, b.rings, i + 1));
  for (let k = 0; k < roof.length; k++) if (label[k]) count[label[k] * LEVELS + field[k]]++; else if (roof[k]) cells[roof[k] - 1].push(k);
  const usual = solid.map((b, i) => (thick(b) < 6 ? 0 : share(count.subarray((i + 1) * LEVELS, (i + 2) * LEVELS), 0.5) / STEP));
  roofs.forEach((b, i) => {
    if (!mine.has(b)) return;
    const own = cells[i].filter((k) => !beside(k % n, Math.floor(k / n), n, field[k] * STEP > 30 ? 5 : 2, (at) => label[at] && (field[at] > field[k] * 1.05 || usual[label[at] - 1] > field[k] * 0.7)));
    b.dots = cells[i].length;
    b.half = b.dots >= 8 && own.length >= b.dots / 2 ? middle(own.map((k) => field[k])) * STEP : 0;
  });
}

// Is a corner of one in the other, or 1 m beside it?
const corner = (a, b) => {
  for (let [r] = a.rings, i = 0; i < r.length; i += 2) if ([[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([x, z]) => inRings(b.rings, r[i] + x, r[i + 1] + z))) return true;
  return false;
};
const touching = (b, buckets) => [...buckets.in(b.box[0] - 1, b.box[1] - 1, b.box[2] + 1, b.box[3] + 1)].filter((q) => q !== b && (corner(b, q) || corner(q, b)));

// roofs: those that may change, buckets: all buildings. Gives what became a building (solid), what went up (lifted), what is gone, and the new buildings that
// were made of it (made). way: a way leads through below it.
export function walls(roofs, buckets) {
  const solid = [], lifted = [], gone = [], made = [];
  // The map counts four or more floors below it, and nothing beside it is as high. A floor of a roof was 4.5 m high in the game.
  for (const b of roofs) {
    if (b.area < 60 || b.h < 18) continue;
    const near = touching(b, buckets).filter((q) => !isRoof(q)), mosque = buckets.at(b.cx, b.cz).find((q) => q.kind === STYLE.worship && inRing(q.rings[0], b.cx, b.cz));
    if (near.some((q) => q.known && q.h > b.min - 3)) continue;
    const floors = (b.h - 0.4) / 4.5, counted = Math.abs(floors - Math.round(floors)) < 0.02;
    become(Object.assign(b, { half: b.h }), mosque ? [mosque] : near);
    Object.assign(b, { known: true, dome: !!mosque, h: counted ? Math.round(floors) * (FLOOR[b.kind] ?? 5) + 0.4 : b.h });
    solid.push(b);
  }
  // The map knows nothing. Roofs that touch each other are looked at together, and those among them that look equally high belong together.
  const rest = new Set(roofs.filter((b) => isRoof(b) && !b.known && b.dots)), done = new Set(), beside = new Map([...rest].map((b) => [b, touching(b, buckets)]));
  const spread = (b, fits) => { const list = [b]; done.add(b); for (const a of list) for (const q of beside.get(a)) if (rest.has(q) && !done.has(q) && fits(a, q)) { done.add(q); list.push(q); } return list; };
  for (const b of rest) {
    if (done.has(b)) continue;
    const group = spread(b, () => true).sort(bigFirst), drawn = group.length > 3 ? sides(group) : null, parts = []; // drawn: in many parts, so it is a building
    for (const q of group) done.delete(q);
    for (const q of group) if (!done.has(q) && q.half) parts.push(spread(q, (a, c) => a.half && (c.half ? alike(a, c, drawn) : c.dots < 8)));
    for (const q of group) done.add(q);
    const tall = parts.some((part) => size(part) > 60 && usually(part) > 8);
    for (const all of parts) {
      const part = all.filter((q) => !q.roof); // another part can have taken some of it
      if (!part.some((q) => q.half)) continue;
      const half = usually(part), fine = drawn && tall && size(part) > 60 && half > 6;
      const high = part.filter((q) => (fine && !q.way) || (q.area >= 200 && thick(q) > 10 && half > (q.way ? 30 : 20) && (q.area > 1000 || !beside.get(q).some((n) => n.known && n.h > half))));
      if (high.length) {
        const near = high.flatMap((q) => beside.get(q)).filter((q) => !isRoof(q));
        if (fine) for (const q of drawn.belongs(high, group.filter((q) => !q.way && !q.roof && !parts.some((p) => p !== all && p.includes(q) && thick(q) > 9)))) high.push(q);
        for (const q of high) become(Object.assign(q, { half }), near);
        const one = join(high.filter((q) => !q.min), drawn ?? sides(high));
        gone.push(...one.gone);
        made.push(...one.made);
        solid.push(...high.filter((q) => !one.gone.includes(q)));
      } else if (half > 12) lifted.push(...part.filter((q) => q.half && !q.way && q.area > 1000 && thick(q) > 12).map((q) => Object.assign(q, { h: real(half), min: real(half) - 0.7 })));
    }
  }
  return { solid, lifted, gone, made };
}
const size = (list) => list.reduce((all, b) => all + b.area, 0);
const usually = (list) => { // the height that half of the area does not reach
  const own = list.filter((b) => b.half).sort((a, b) => a.half - b.half);
  let left = size(own) / 2;
  return own.find((b) => (left -= b.area) <= 0).half;
};
const thick = (b) => { // metres: as wide as it is, if it is long, and half as wide, if it is square. The pictures show a thin one as high as what is beside it.
  let edge = 0;
  for (let [r] = b.rings, i = 0, k = r.length - 2; i < r.length; k = i, i += 2) edge += Math.hypot(r[i] - r[k], r[i + 1] - r[k + 1]);
  return (2 * b.area) / edge;
};
// Equally high: within a third, or two sides of a hipped roof, of which one is too thin to be measured well
const alike = (a, b, drawn) => {
  const [low, high] = [a.half, b.half].sort((p, q) => p - q);
  return high - low < 0.3 * high || (!!drawn && high < 25 && high < 2.2 * low && Math.min(thick(a), thick(b)) < 10 && drawn.shared(a, b) > 0.25);
};

// Such a roof becomes a building: of the kind of what it touches, otherwise what usually is so high there. A way below it stays free.
function become(b, near) {
  const [like] = near.filter((q) => lived(q) || q.kind === STYLE.office || q.kind === STYLE.civic || q.kind === STYLE.worship).sort(bigFirst);
  b.kind = like ? (like.kind === STYLE.house ? STYLE.flat : like.kind) : b.half > 30 ? towerOn({ ...b, kind: STYLE.shop }, Infinity) : STYLE.civic;
  b.min = b.way ? 5.4 : 0;
  b.roof = true;
}

// The sides of a roof, and which walls they share
function sides(group) {
  const { at, walls } = wallsOf(group.map((b) => b.rings)), of = new Map(group.map((b, i) => [b, walls[i]]));
  const long = ([a, b]) => Math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1]), sum = (list) => list.reduce((all, w) => all + long(w), 0);
  return {
    at, of,
    shared(a, b) { // how much of the edge of the smaller one is a wall of both
      const [p, q] = [of.get(a), of.get(b)], there = new Set(q.map(([m, n]) => `${n} ${m}`));
      return sum(p.filter(([m, n]) => there.has(`${m} ${n}`))) / Math.min(sum(p), sum(q));
    },
    // Of `rest` what belongs to the sides in `list` by its shape. The pictures are not sharp enough for narrow ones. The end of a hipped roof shares two of
    // its three walls, the other half of a saddle roof is as large as the first one, and what is along a wall otherwise is a porch.
    belongs(list, rest) {
      const out = [], there = new Map(list.flatMap((b) => of.get(b).map(([p, q]) => [`${q} ${p}`, b])));
      for (let more = true; more; ) {
        more = false;
        for (const b of rest) {
          if (list.includes(b) || out.includes(b)) continue;
          const own = of.get(b), shared = own.filter(([p, q]) => there.has(`${p} ${q}`)), much = sum(shared) / sum(own), most = Math.max(0, ...shared.map(([p, q]) => there.get(`${p} ${q}`).area));
          if (much < 0.5 && (much < 0.4 || b.area < most * 0.6)) continue;
          out.push(b);
          for (const [p, q] of own) there.set(`${q} ${p}`, b);
          more = true;
        }
      }
      return out;
    },
  };
}
// The sides of a roof as one building. What lies on top of another side goes, too, for example the roof of a window.
function join(list, { at, of }) {
  const flat = [], gone = [], there = new Set();
  for (const b of [...list].sort(bigFirst)) {
    const [r] = b.rings, inner = (q) => { // how much of its edge is in another one
      let n = 0;
      for (let i = 0; i < r.length; i += 2) { const x = r[i] + (b.cx - r[i]) * 0.1, z = r[i + 1] + (b.cz - r[i + 1]) * 0.1; if (inRings(q.rings, x, z)) n++; }
      return n / (r.length / 2);
    };
    const most = Math.max(0, ...flat.map(inner)), own = of.get(b).map(([p, q]) => `${p} ${q}`);
    if (most === 1) gone.push(b);
    else if (!most && !own.some((w) => there.has(w))) {
      flat.push(b);
      for (const w of own) there.add(w);
    }
  }
  const outlines = flat.length > 1 ? united(at, flat.map((b) => of.get(b))) : [];
  if (!outlines.length) return { gone: [], made: [] };
  return { gone: [...gone, ...flat], made: outlines.map(([outer, ...holes]) => {
    const rings = [outer, ...holes.filter((r) => ringArea(r) < -25)], [cx, cz] = centroid(outer);
    return { ...flat[0], rings, cx, cz, area: Math.abs(ringArea(rings[0])), box: bounds(rings[0]) };
  }) };
}

// The dome of a mosque: about as high as it is wide, in steps, for all buildings here are blocks.
export function dome(b) {
  const [r] = b.rings, n = r.length / 2, all = b.h, rise = 1.9 * Math.sqrt(b.area / Math.PI);
  let mx = 0, mz = 0;
  for (let i = 0; i < r.length; i += 2) { mx += r[i] / n; mz += r[i + 1] / n; }
  const steps = [0.3, 0.52, 0.69, 0.82, 0.92, 1].map((up, i, ups) => {
    const wide = Math.sqrt(1 - (((ups[i - 1] ?? 0) + up) / 2) ** 2);
    return { ...b, h: all - rise * (1 - up), area: b.area * wide ** 2, rings: [r.map((v, k) => (k % 2 ? mz : mx) + (v - (k % 2 ? mz : mx)) * wide)] };
  });
  b.h = steps[0].h;
  b.towers = steps.slice(1);
}
