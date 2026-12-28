// Joins the pieces of a road, as they lie in the map, into long lines that run with the traffic.

const SAME = 3; // metres: ends closer than this are one point
const lengthOf = (p) => {
  let l = 0;
  for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  return l;
};
const turned = (p) => {
  const out = [];
  for (let i = p.length - 2; i >= 0; i -= 2) out.push(p[i], p[i + 1]);
  return out;
};

// Which way a line goes at its start or its end, looked at over 40 m
function heading(p, atEnd) {
  const step = atEnd ? -2 : 2, a = atEnd ? p.length - 2 : 0;
  let b = a;
  while (b + step >= 0 && b + step < p.length && Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1]) < 40) b += step;
  const sign = atEnd ? -1 : 1, dx = (p[b] - p[a]) * sign, dz = (p[b + 1] - p[a + 1]) * sign, l = Math.hypot(dx, dz) || 1;
  return [dx / l, dz / l];
}

// Puts lines together whose end and start are at most "reach" metres apart and look the same way, the best pairs first.
function join(lines, reach) {
  const starts = lines.map((p) => ({ x: p[0], z: p[1], way: heading(p, false) }));
  const ends = lines.map((p) => ({ x: p.at(-2), z: p.at(-1), way: heading(p, true) }));
  const near = new Map(), key = (x, z) => `${Math.floor(x / reach)},${Math.floor(z / reach)}`;
  starts.forEach((s, i) => near.set(key(s.x, s.z), [...(near.get(key(s.x, s.z)) ?? []), i]));
  const pairs = [];
  ends.forEach((e, a) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const b of near.get(key(e.x + i * reach, e.z + j * reach)) ?? []) {
        const s = starts[b], dx = s.x - e.x, dz = s.z - e.z, gap = Math.hypot(dx, dz), touching = gap < 6;
        const straight = e.way[0] * s.way[0] + e.way[1] * s.way[1];
        const along = touching ? 1 : Math.min(dx * e.way[0] + dz * e.way[1], dx * s.way[0] + dz * s.way[1]) / gap;
        if (a === b || gap > reach || straight < (touching ? 0.2 : 0.75) || along < 0.8) continue;
        pairs.push({ a, b, cost: gap * 0.02 + 2 - straight - along });
      }
    }
  });
  const next = new Map(), taken = new Set();
  for (const { a, b } of pairs.sort((p, q) => p.cost - q.cost)) {
    if (next.has(a) || taken.has(b)) continue;
    let last = b;
    while (next.has(last)) last = next.get(last);
    if (last === a) continue; // it would bite its own tail
    next.set(a, b);
    taken.add(b);
  }
  return lines.flatMap((line, i) => {
    if (taken.has(i)) return [];
    const out = [...line];
    for (let j = next.get(i); j !== undefined; j = next.get(j)) {
      const p = lines[j], again = Math.hypot(p[0] - out.at(-2), p[1] - out.at(-1)) < 1;
      out.push(...(again ? p.slice(2) : p));
    }
    return [out];
  });
}

// pieces: [{ pts: [x, z, x, z, ...], one }], one: the traffic goes only from the first point to the last. A piece for both ways gives two lines.
// Gaps up to 200 m are closed, for example at a roundabout. Crumbs are left out.
export function chains(pieces) {
  let lines = pieces.flatMap(({ pts, one }) => (one ? [pts] : [pts, turned(pts)])).filter((p) => p.length >= 4);
  for (const reach of [SAME, SAME, 25, 200]) lines = join(lines, reach);
  const all = lines.reduce((sum, p) => sum + lengthOf(p), 0);
  return lines.filter((p) => lengthOf(p) > Math.min(300, all / 5)).sort((p, q) => lengthOf(q) - lengthOf(p));
}

// The points that are needed to stay within "tolerance" metres of a line (Douglas and Peucker)
export function thin(p, tolerance) {
  const n = p.length / 2, keep = new Uint8Array(n), stack = [0, n - 1];
  keep[0] = keep[n - 1] = 1;
  while (stack.length) {
    const b = stack.pop(), a = stack.pop(), dx = p[b * 2] - p[a * 2], dz = p[b * 2 + 1] - p[a * 2 + 1], long = dx * dx + dz * dz || 1;
    let worst = -1, far = tolerance;
    for (let i = a + 1; i < b; i++) {
      const px = p[i * 2] - p[a * 2], pz = p[i * 2 + 1] - p[a * 2 + 1], t = Math.max(0, Math.min(1, (px * dx + pz * dz) / long));
      const d = Math.hypot(px - t * dx, pz - t * dz);
      if (d > far) [worst, far] = [i, d];
    }
    if (worst < 0) continue;
    keep[worst] = 1;
    stack.push(a, worst, worst, b);
  }
  return p.filter((_, i) => keep[i >> 1]);
}

export { lengthOf };
