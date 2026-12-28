// Sorts the triangles of a shape by where they are: into squares, and these into smaller ones. Then only the squares that can be seen have to be drawn, see
// squares.js. It works in the helpers and on the page, and knows nothing of three.js.

const SIDE = 16; // the smallest squares along each side of a place
const FEW = 200; // so many triangles are not divided any more
const AIR = 0.1; // metres around what is in a square, because streets are lifted a little when they are drawn, see materials.js
const STEP = 4000; // triangles until the page gets a break

// The places of side × side squares on a curve without jumps (by Hilbert): those that follow each other are neighbours. The first quarter of the curve is a
// quarter of the place, the first quarter of that one as well, and so on.
export function curve(side) {
  const order = new Uint16Array(side * side);
  for (let i = 0; i < order.length; i++) {
    let x = i % side, z = (i - x) / side;
    for (let s = side / 2; s >= 1; s /= 2) {
      const right = x & s ? 1 : 0, down = z & s ? 1 : 0;
      order[i] += s * s * ((3 * right) ^ down);
      if (down) continue;
      if (right) [x, z] = [side - 1 - x, side - 1 - z];
      [x, z] = [z, x];
    }
  }
  return order;
}

const ORDER = curve(SIDE);

// The same squares one after the other along the curve: [x, z].
export function along(side) {
  const out = [];
  curve(side).forEach((at, i) => (out[at] = [i % side, Math.floor(i / side)]));
  return out;
}

// The squares as lists. Each one comes before the smaller ones in it, `next` says which one comes after them. from, to: its part of the list of corners.
// box: the middle and half the size of what is in it (x, y, z each).
// starts: where the triangles of every smallest square start in the list of corners, along the curve, and where the last ones end. ends: the lowest and the
// highest x, y, z in each of them.
export function tree(starts, ends, few = FEW) {
  const from = [], to = [], next = [], box = [];
  const put = (a, b) => {
    const quarter = (b - a) >> 2, quarters = [];
    for (let q = a; quarter && q < b; q += quarter) if (starts[q] < starts[q + quarter]) quarters.push(q);
    if (quarters.length === 1) return put(quarters[0], quarters[0] + quarter); // nothing is in the others
    if (starts[a] === starts[b]) return;
    const i = next.push(0) - 1;
    from.push(starts[a]);
    to.push(starts[b]);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let q = a; q < b; q++) {
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], ends[q * 6 + k]);
        hi[k] = Math.max(hi[k], ends[q * 6 + 3 + k]);
      }
    }
    box.push(...lo.map((v, k) => (v + hi[k]) / 2), ...lo.map((v, k) => (hi[k] - v) / 2 + AIR));
    if (starts[b] - starts[a] > few * 3) for (const q of quarters) put(q, q + quarter);
    next[i] = next.length;
  };
  put(0, starts.length - 1);
  return { from: Uint32Array.from(from), to: Uint32Array.from(to), next: Uint16Array.from(next), box: Float32Array.from(box) };
}

// For tree(): the ends of n squares with nothing in them yet, and one point more in the square q.
export const noEnds = (n) => Float32Array.from({ length: n * 6 }, (_, i) => (i % 6 < 3 ? Infinity : -Infinity));

export function widen(ends, q, x, y, z) {
  const e = q * 6;
  if (x < ends[e]) ends[e] = x;
  if (y < ends[e + 1]) ends[e + 1] = y;
  if (z < ends[e + 2]) ends[e + 2] = z;
  if (x > ends[e + 3]) ends[e + 3] = x;
  if (y > ends[e + 4]) ends[e + 4] = y;
  if (z > ends[e + 5]) ends[e + 5] = z;
}

// The place that a shape covers, seen from above.
function placeOf(pos) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], z = pos[i + 2];
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  return { x: x0, z: z0, size: Math.max(x1 - x0, z1 - z0) };
}

// Sorts the list of corners of a shape, or its part from `first` to `last`, and gives the squares. Triangles of one square stay in their order.
// place: the corner and the size of the largest square. What reaches out of it belongs to the squares at its edge.
export function* intoSquares({ pos, idx }, { first = 0, last = idx.length, place } = {}) {
  const { x, z, size } = place ?? placeOf(pos), scale = SIDE / size / 3;
  yield;
  const n = (last - first) / 3, old = idx.slice(first, last), square = new Uint8Array(n), starts = new Uint32Array(SIDE * SIDE + 1);
  for (let t = 0; t < n; t++) {
    if (t % STEP === STEP - 1) yield;
    const a = old[t * 3] * 3, b = old[t * 3 + 1] * 3, c = old[t * 3 + 2] * 3;
    const u = (pos[a] + pos[b] + pos[c] - x * 3) * scale, v = (pos[a + 2] + pos[b + 2] + pos[c + 2] - z * 3) * scale; // where its middle is
    const q = ORDER[(v > 0 ? Math.min(SIDE - 1, Math.floor(v)) : 0) * SIDE + (u > 0 ? Math.min(SIDE - 1, Math.floor(u)) : 0)];
    square[t] = q;
    starts[q + 1] += 3;
  }
  starts[0] = first;
  for (let q = 1; q < starts.length; q++) starts[q] += starts[q - 1];
  const next = starts.slice(), ends = noEnds(SIDE * SIDE);
  for (let t = 0; t < n; t++) {
    if (t % STEP === STEP - 1) yield;
    const q = square[t];
    for (let k = 0; k < 3; k++) {
      const v = old[t * 3 + k];
      idx[next[q]++] = v;
      widen(ends, q, pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
    }
  }
  yield;
  return tree(starts, ends);
}
