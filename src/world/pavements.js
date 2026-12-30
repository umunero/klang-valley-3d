// Where the pavements and kerbs lie. Beside its street each of them is a strip, but it ends exactly where the asphalt of another road begins, and where two
// strips would lie on each other only one of them stays. This only works out shapes, seen from above, and draws nothing: that is in roads.js.
//
// Every tile has some thousand shapes, and most of them are in nobody's way. So they are numbers in long lists. Only a pavement that has to be cut gets
// lists of its own: rings of corners [x, z, metres across it, metres along it, how wide it is there, what the edge from there to the next corner is], in
// the direction in which the angles grow. No shape has a dent.

import { Grow, hypot } from './mesh.js';

const CELL = 20, MANY = 1000 / CELL + 2; // metres, and how many of them there are in a row, with one beyond each border
const LEAST = 0.03; // metres: two shapes that lie on each other by no more than this only touch
const UNDER = 0.02; // metres: so far a pavement goes on over the edge of the asphalt, so that no ground shows between the two
const THIN = 0.06; // metres: a part of a pavement that is less wide is left out
const CRACK = 0.045; // metres: but between two roads asphalt closes everything that is wider than this. So much of it lies below their edges, see UNDER
const SMALL = 0.3; // square metres: also what is not bigger than this and stands alone, it would look like litter on the road
const LITTER = 1; // square metres: the same for a kerb that a zebra crossing cuts, about 2 m of it
const NARROW = 0.25; // metres: between two roads that are so close there is no pavement, but only this asphalt
const NOTHING = [];
const SAME = 1e-3; // metres: a corner as close to a line as this lies on it

// The edges of a pavement. inside: it was cut there, and another part or another pavement follows, if nothing took that away. step: up from a road. back: down
// behind it. start, end: of a piece of the strip, where another one may go on
export const EDGE = { inside: 0, step: 1, back: 2, start: 3, end: 4 };
const { inside, step, back, start, end } = EDGE;
const RIGHT = [step, end, back, start], LEFT = [step, start, back, end]; // those of a whole piece, on the right and on the left of its street, see piece()

// One place of a strip, as so many numbers: four for its corner at the street, x, z, and how many metres across and along the strip that is, four for its
// corner behind, how wide it is, the way out from the street, x and z, and how high above the ground the street is
export const PLACE = 12;
export const LEVEL = 0.101; // metres: a street that is higher above the ground has no pavement. The map gives heights in steps of 0.1 m

const cellOf = (v) => Math.max(0, Math.min(MANY - 1, Math.floor(v / CELL) + 1)); // what lies further away counts to the cells at the border

// The cells that a shape may touch: puts their numbers into `cells` and gives how many there are. xz: its corners, from k on, x0, x1, z0, z1: from where to
// where it reaches. A long road that leads across the tile touches only few of the cells in between.
const cells = new Int32Array(MANY * MANY);
function touched(xz, k, x0, x1, z0, z1) {
  const from = cellOf(x0), to = cellOf(x1), low = cellOf(z0), high = cellOf(z1), long = to - from > 1 && high - low > 1;
  let n = 0, nx = 0, nz = 0, far = 0, most = 0;
  if (long) { // the way across it, how far out its middle lies in that direction, and how far the middle of a cell may be away from there
    const ax = (xz[k] + xz[k + 6]) / 2, az = (xz[k + 1] + xz[k + 7]) / 2, dx = (xz[k + 2] + xz[k + 4]) / 2 - ax, dz = (xz[k + 3] + xz[k + 5]) / 2 - az, l = Math.sqrt(dx * dx + dz * dz) || 1;
    nx = dz / l;
    nz = -dx / l;
    far = ax * nx + az * nz;
    for (let i = k; i < k + 8; i += 2) most = Math.max(most, Math.abs(xz[i] * nx + xz[i + 1] * nz - far));
    most += CELL * 0.71;
  }
  for (let x = from; x <= to; x++) for (let z = low; z <= high; z++) {
    if (long && x > 0 && z > 0 && x < MANY - 1 && z < MANY - 1 && Math.abs((x - 0.5) * CELL * nx + (z - 0.5) * CELL * nz - far) > most) continue;
    cells[n++] = x * MANY + z;
  }
  return n;
}

// Puts the edges of a ring with n corners, x and z in `xz` from k on, into `list` from m on, three numbers each: the way out, x and z, and how far out it lies
function edgesOf(xz, k, n, list, m) {
  for (let i = 0; i < n; i++, m += 3) {
    const a = k + i * 2, b = i + 1 < n ? a + 2 : k, dx = xz[b] - xz[a], dz = xz[b + 1] - xz[a + 1], l = Math.sqrt(dx * dx + dz * dz);
    if (l > SAME) {
      list[m] = dz / l;
      list[m + 1] = -dx / l;
      list[m + 2] = (xz[a] * dz - xz[a + 1] * dx) / l;
    } else { // two corners at the same place: there is no edge
      list[m] = list[m + 1] = 0;
      list[m + 2] = Infinity;
    }
  }
}

// How deep a ring reaches in over so many edges, where it reaches in least. 0: all of it lies beyond one of them, or hardly reaches in
function depth(list, m, edges, xz, k, n) {
  let least = Infinity;
  for (const last = m + edges * 3; m < last; m += 3) {
    const nx = list[m], nz = list[m + 1], far = list[m + 2];
    let deep = 0;
    for (let i = k; i < k + n * 2; i += 2) {
      const d = far - nx * xz[i] - nz * xz[i + 1];
      if (d > deep) deep = d;
    }
    if (deep < LEAST) return 0;
    if (deep < least) least = deep;
  }
  return least;
}

// Divides a ring along a line. nx, nz, far: the way out and how far out it lies. Adds what lies beyond it to `parts`, with a new edge of this kind, and gives
// what lies before it. null: nothing
function divide(ring, nx, nz, far, kind, parts) {
  const beyond = [], before = [], n = ring.length;
  const over = (p) => {
    const d = nx * p[0] + nz * p[1] - far;
    return Math.abs(d) < SAME ? 0 : d;
  };
  for (let i = 0, a = over(ring[0]); i < n; i++) {
    const p = ring[i], q = ring[i + 1 < n ? i + 1 : 0], b = over(q);
    if (a >= 0) beyond.push(a || b >= 0 ? p : [p[0], p[1], p[2], p[3], p[4], kind]);
    if (a <= 0) before.push(a || b <= 0 ? p : [p[0], p[1], p[2], p[3], p[4], inside]);
    if (a * b < 0) {
      const t = a / (a - b), x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, across = p[2] + (q[2] - p[2]) * t, along = p[3] + (q[3] - p[3]) * t, wide = p[4] + (q[4] - p[4]) * t;
      beyond.push([x, z, across, along, wide, a > 0 ? kind : p[5]]);
      before.push([x, z, across, along, wide, a > 0 ? p[5] : inside]);
    }
    a = b;
  }
  if (beyond.length > 2) parts.push(beyond);
  return before.length > 2 ? before : null;
}

// Is a place in a shape? k: where its four corners are in `xz`
function holds(xz, k, x, z) {
  let left = false, right = false;
  for (let i = 0; i < 8; i += 2) {
    const j = (i + 2) % 8, side = (xz[k + j] - xz[k + i]) * (z - xz[k + i + 1]) - (xz[k + j + 1] - xz[k + i + 1]) * (x - xz[k + i]);
    if (side > 1e-6) left = true;
    else if (side < -1e-6) right = true;
  }
  return !(left && right);
}

// Which of two zebra crossings has the stripes where both lie? In all tiles the same one: the one that begins further west, or else further north
const earlier = ({ pts: p }, { pts: q }) => (p[0] - q[0] || p[1] - q[1] || p[2] - q[2] || p[3] - q[3]) < 0;

// How big a ring is, and about how wide
function area(ring) {
  let sum = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const p = ring[i], q = ring[i + 1 < n ? i + 1 : 0];
    sum += p[0] * q[1] - p[1] * q[0];
  }
  return sum / 2;
}
function width(ring) {
  let around = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const p = ring[i], q = ring[i + 1 < n ? i + 1 : 0];
    around += hypot(q[0] - p[0], q[1] - p[1]);
  }
  return (area(ring) * 2) / around;
}
const has = (ring, edge) => ring.some((p) => p[5] === edge);

// Does a ring lie between roads, with nothing else beside it than what comes before and behind it on the strip?
function shut(ring) {
  let open = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const p = ring[i], q = ring[i + 1 < n ? i + 1 : 0];
    if (p[5] === inside || p[5] === back) open += hypot(q[0] - p[0], q[1] - p[1]);
  }
  return open < NARROW;
}
// Adds to `parts` what of a ring lies between two roads: all of it, or what comes before and behind the edges where it is open. Those lead along the strip: at
// one across it only another part begins
function closed(ring, parts) {
  let most = NARROW, p = null, q = null;
  for (let i = 0, n = ring.length; i < n; i++) {
    const a = ring[i], b = ring[i + 1 < n ? i + 1 : 0], l = hypot(b[0] - a[0], b[1] - a[1]);
    if (l > most && (a[5] === back || (a[5] === inside && Math.abs(b[3] - a[3]) > Math.abs(b[2] - a[2])))) [most, p, q] = [l, a, b];
  }
  if (!p) {
    if (width(ring) > CRACK) parts.push(ring);
    return;
  }
  const nx = (q[0] - p[0]) / most, nz = (q[1] - p[1]) / most, rest = [];
  divide(ring, nx, nz, q[0] * nx + q[1] * nz, end, rest);
  divide(ring, -nx, -nz, -p[0] * nx - p[1] * nz, end, rest);
  for (const part of rest) closed(part, parts);
}
// How much room there is: how wide a ring is on the average, along or across the strip, where that is less
function room(ring) {
  let long = 0;
  for (const k of [2, 3]) {
    let least = Infinity, most = -Infinity;
    for (const p of ring) {
      if (p[k] < least) least = p[k];
      if (p[k] > most) most = p[k];
    }
    long = Math.max(long, most - least);
  }
  return area(ring) / long;
}

// Places to work, so that no new ones are needed
const shares = new Float64Array(4), partXZ = new Float64Array(128), partEdges = new Float64Array(192), found = [], deeps = [];

// All asphalt and all pavements of a tile. A strip is { e, side, rank, on, first, n, … }:
//   e, side: its road, and on which side of that it lies, -1 left or 1 right. rank: how wide it is, or less, see before()
//   on: where it starts and where it ends: does a pavement go on there? hidden: weak devices do not draw it. crossed: a zebra crossing cuts it
//   first, n: where its first place begins in `places`, and how many it has
export class Laid {
  constructor() {
    this.places = new Grow(Float64Array, 6000 * PLACE);
    this.next = new Float64Array(8); // for add(): x and z of the four corners of a new shape, a triangle has the last one twice
    // For every shape: these corners, its edges as soon as somebody asks for them, and from where to where it reaches, x and z
    this.count = 0;
    this.xz = new Grow(Float64Array, 8192 * 8);
    this.edges = new Grow(Float64Array, 8192 * 12);
    this.box = new Grow(Float64Array, 8192 * 4);
    this.ready = new Grow(Uint8Array, 8192); // are its edges worked out?
    this.asked = new Grow(Int32Array, 8192); // the last question that came to it
    this.roads = []; // its road, that crossing, or null
    this.nth = []; // which piece of that it is, or -1: a zebra crossing
    this.strips = []; // its strip, or null: it is asphalt
    this.head = new Int32Array(MANY * MANY).fill(-1); // for every cell: where in `links` its first shape is
    this.links = new Grow(Int32Array, 32768); // the number of a shape, and where the next one of this cell is
    this.questions = 0;
  }

  // Empties everything for the next tile, see clear() in mesh.js
  clear() {
    for (const list of [this.places, this.xz, this.edges, this.box, this.ready, this.asked, this.links]) list.n = 0;
    this.count = this.roads.length = this.nth.length = this.strips.length = 0;
    this.head.fill(-1);
  }

  // Adds the shape in `next` and gives its number
  add(e = null, i = 0, strip = null) {
    const { next, xz, edges, box, ready, asked, head, links } = this, n = this.count++;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    xz.room(8);
    for (let k = 0; k < 8; k += 2) {
      const x = next[k], z = next[k + 1];
      xz.a[xz.n++] = x;
      xz.a[xz.n++] = z;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    box.room(4);
    box.a[box.n++] = x0;
    box.a[box.n++] = x1;
    box.a[box.n++] = z0;
    box.a[box.n++] = z1;
    edges.room(12);
    edges.n += 12;
    ready.room(1);
    ready.a[ready.n++] = 0;
    asked.room(1);
    asked.n++;
    this.roads.push(e);
    this.nth.push(i);
    this.strips.push(strip);
    for (let k = touched(next, 0, x0, x1, z0, z1) - 1; k >= 0; k--) {
      links.room(2);
      links.a[links.n] = n;
      links.a[links.n + 1] = head[cells[k]];
      head[cells[k]] = links.n;
      links.n += 2;
    }
    return n;
  }

  // What is at a place of the zebra crossing e? 0: no street, 1: asphalt, 2: asphalt that another crossing has its stripes on, and that one goes first.
  // before, after: the crossings that it goes on as at both ends, or null. They are not in its way.
  street(x, z, e, before, after) {
    const { head, links, strips, nth, roads, xz } = this, box = this.box.a;
    let asphalt = false, other = false;
    for (let k = head[cellOf(x) * MANY + cellOf(z)]; k >= 0; k = links.a[k + 1]) {
      const n = links.a[k], b = n * 4, zebra = nth[n] < 0;
      if (strips[n] || x < box[b] || x > box[b + 1] || z < box[b + 2] || z > box[b + 3] || (zebra ? other || !earlier(roads[n], e) : asphalt)) continue;
      if ((zebra && (roads[n] === before || roads[n] === after)) || !holds(xz.a, n * 8, x, z)) continue;
      if (zebra) other = true;
      else asphalt = true;
    }
    return asphalt ? (other ? 2 : 1) : 0;
  }

  // The four corners in `next` are a, b, c, d, and the edges from a to b and from d to c lead about the same way, [dx, dz]. In a tight bend one of the two runs
  // back: then the sides cross each other, and the shape ends there, at a tip. Gives how far from a to d and from b to c that is, 0: there is none, or -1: both
  // run back, there is nothing.
  tip(dx, dz) {
    const { next: p } = this, near = (p[2] - p[0]) * dx + (p[3] - p[1]) * dz > 0, far = (p[4] - p[6]) * dx + (p[5] - p[7]) * dz > 0;
    if (near && far) return 0;
    const ux = p[6] - p[0], uz = p[7] - p[1], vx = p[4] - p[2], vz = p[5] - p[3], cross = ux * vz - uz * vx;
    if ((!near && !far) || Math.abs(cross) < 1e-9) return -1;
    const t = ((p[2] - p[0]) * vz - (p[3] - p[1]) * vx) / cross;
    if (near) {
      p[4] = p[6] = p[0] + ux * t;
      p[5] = p[7] = p[1] + uz * t;
    } else {
      p[0] = p[2] = p[0] + ux * t;
      p[1] = p[3] = p[1] + uz * t;
    }
    return t;
  }

  // Adds the piece of a strip between its places i - 1 and i. Gives its number, or -1: there is none, because the street is raised or in a tight bend
  piece(strip, i) {
    const { next } = this, p = this.places.a, u = strip.first + (i - 1) * PLACE, v = u + PLACE, right = strip.side > 0, a = right ? u : v, b = right ? v : u;
    if (Math.max(p[u + 11], p[v + 11]) > LEVEL + 1e-9) return -1;
    next[0] = p[a];
    next[1] = p[a + 1];
    next[2] = p[b];
    next[3] = p[b + 1];
    next[4] = p[b + 4];
    next[5] = p[b + 5];
    next[6] = p[a + 4];
    next[7] = p[a + 5];
    return this.tip(p[u + 10] + p[v + 10], -p[u + 9] - p[v + 9]) < 0 ? -1 : this.add(strip.e, i, strip); // so the way out tells the way along the street
  }

  // Is it a piece with a tip?
  folded(n) {
    const p = this.xz.a, k = n * 8;
    return (p[k] === p[k + 2] && p[k + 1] === p[k + 3]) || (p[k + 4] === p[k + 6] && p[k + 5] === p[k + 7]);
  }

  // A piece as a ring
  ring(n) {
    const { side, first } = this.strips[n], p = this.places.a, u = first + (this.nth[n] - 1) * PLACE, v = u + PLACE, a = side > 0 ? u : v, b = side > 0 ? v : u, ring = [];
    for (let i = 0; i < 4; i++) {
      const k = n * 8 + i * 2, x = this.xz.a[k], z = this.xz.a[k + 1], place = i === 0 || i === 3 ? a : b, m = i < 2 ? place : place + 4;
      let across = p[m + 2], along = p[m + 3];
      if (x !== p[m] || z !== p[m + 1]) { // a tip, on the way from a to the corner behind it
        const t = hypot(x - p[a], z - p[a + 1]) / hypot(p[a + 4] - p[a], p[a + 5] - p[a + 1]);
        across = p[a + 2] + (p[a + 6] - p[a + 2]) * t;
        along = p[a + 3] + (p[a + 7] - p[a + 3]) * t;
      }
      ring.push([x, z, across, along, p[place + 8], (side > 0 ? RIGHT : LEFT)[i]]);
    }
    return ring.filter((c, i) => c[0] !== ring[(i + 1) % 4][0] || c[1] !== ring[(i + 1) % 4][1]); // a tip counts once, with the edge that goes on from there
  }

  // Which of two pieces of pavement stays where both would lie? Below 0: p. It is the one of the higher rank, else the one beside the more important road.
  // After that it only has to be the same one in both tiles at a border.
  before(p, q) {
    const { roads, nth, strips } = this, s = strips[p], t = strips[q], d = roads[p], e = roads[q];
    return t.rank - s.rank || d.cls - e.cls || d.a - e.a || d.b - e.b || d.n - e.n || (d === e ? s.side - t.side || nth[p] - nth[q] : d.pts[2] - e.pts[2] || d.pts[3] - e.pts[3]);
  }

  // How deep the shape m lies on a ring with n corners. 0: they only touch
  common(m, list, k, n, xz, l) {
    const { ready, edges } = this;
    const deep = depth(list, k, n, this.xz.a, m * 8, 4);
    if (!deep) return 0;
    if (!ready.a[m]) {
      edgesOf(this.xz.a, m * 8, 4, edges.a, m * 12);
      ready.a[m] = 1;
    }
    return Math.min(deep, depth(edges.a, m * 12, 4, xz, l, n));
  }

  // Takes the shape m out of a ring and adds what is left to `parts`. First it is cut along the edge that takes the smallest share of it: so it falls into
  // few parts, and not into long thin ones. Where the ring hardly reaches over an edge, only a part would be left there that is too thin.
  without(ring, m, parts) {
    const list = this.edges.a, [kind, under, thin] = this.strips[m] ? [inside, 0, THIN] : [step, UNDER, CRACK];
    for (let k = 0; k < 4; k++) { // which share of the ring lies before the edge, times -1
      const nx = list[m * 12 + k * 3], nz = list[m * 12 + k * 3 + 1], far = list[m * 12 + k * 3 + 2] - under;
      let least = Infinity, most = -Infinity;
      for (let i = 0; i < ring.length; i++) {
        const p = ring[i], d = nx * p[0] + nz * p[1] - far;
        if (d < least) least = d;
        if (d > most) most = d;
      }
      shares[k] = most > thin ? least / (most - least) : -Infinity;
    }
    for (let rest = ring; rest;) {
      let k = 0;
      for (let i = 1; i < 4; i++) if (shares[i] > shares[k]) k = i;
      if (shares[k] === -Infinity) return;
      shares[k] = -Infinity;
      const nx = list[m * 12 + k * 3], nz = list[m * 12 + k * 3 + 1], far = list[m * 12 + k * 3 + 2] - under;
      if (rest.some((p) => nx * p[0] + nz * p[1] - far > thin)) rest = divide(rest, nx, nz, far, kind, parts);
    }
  }

  // What is left of the piece n of a pavement: null if nothing lies on it, else its parts, as rings
  rest(n) {
    const { nth, strips, head, ready, xz, edges } = this, box = this.box.a, links = this.links.a, asked = this.asked.a, turn = ++this.questions, i = nth[n], strip = strips[n];
    const x0 = box[n * 4] + LEAST, x1 = box[n * 4 + 1] - LEAST, z0 = box[n * 4 + 2] + LEAST, z1 = box[n * 4 + 3] - LEAST;
    // found: the shapes that lie on it. First asphalt: what it leaves over begins with a step. Then the one that takes away most: after that much of the others
    // is in its way no more
    let many = 0;
    for (let c = touched(xz.a, n * 8, x0, x1, z0, z1) - 1; c >= 0; c--) {
      for (let k = head[cells[c]]; k >= 0; k = links[k + 1]) {
        const m = links[k], at = m * 4;
        if (box[at] > x1 || box[at + 1] < x0 || box[at + 2] > z1 || box[at + 3] < z0 || asked[m] === turn) continue;
        asked[m] = turn;
        if (nth[m] < 0 && strip.rank >= 1) continue; // a zebra crossing is only in the way of a kerb
        if (strips[m] && ((strips[m] === strip && Math.abs(nth[m] - i) < 2) || this.before(m, n) >= 0)) continue; // it only touches the pieces before and behind it
        if (!ready.a[n]) {
          edgesOf(xz.a, n * 8, 4, edges.a, n * 12);
          ready.a[n] = 1;
        }
        const common = this.common(m, edges.a, n * 12, 4, xz.a, n * 8), deep = strips[m] ? common - 1000 : common;
        if (!common) continue;
        if (nth[m] < 0) strip.crossed = true;
        let l = many++;
        for (; l && deeps[l - 1] < deep; l--) [found[l], deeps[l]] = [found[l - 1], deeps[l - 1]];
        [found[l], deeps[l]] = [m, deep];
      }
    }
    if (!many) return null;
    let parts = [this.ring(n)];
    for (let k = 0; k < many; k++) {
      const left = [];
      for (const part of parts) {
        const corners = Math.min(64, part.length);
        for (let l = 0; l < corners; l++) [partXZ[l * 2], partXZ[l * 2 + 1]] = part[l];
        edgesOf(partXZ, 0, corners, partEdges, 0);
        if (!k || this.common(found[k], partEdges, 0, corners, partXZ, 0)) this.without(part, found[k], left);
        else left.push(part);
      }
      parts = left;
    }
    return parts;
  }

  // What is left of all pieces of a strip. `pieces`: their numbers, -1: there is none. Gives { rests, gaps }: what is left of each one, see rest(), and the parts
  // between two roads that have too little room for a pavement
  left(strip) {
    const { on, pieces } = strip, gaps = [], sift = (parts, fits) => parts && parts.filter((part) => {
      const stays = fits(part);
      if (!stays && shut(part) && width(part) > CRACK) gaps.push(part);
      return stays;
    });
    const rests = pieces.map((n) => (n < 0 ? NOTHING : sift(this.rest(n), (part) => (shut(part) ? room(part) > NARROW : width(part) > THIN))));
    // How big is all that hangs together with a part of the piece i? to: only further on in this direction, end or start. It stops where that is enough
    const small = strip.crossed ? LITTER : SMALL, size = (part, i, to = 0) => {
      let sum = has(part, inside) ? Infinity : area(part);
      for (const edge of [start, end]) {
        if (sum > small || (to && to !== edge) || !has(part, edge)) continue;
        const next = edge === end ? i + 1 : i - 1;
        if (next < 0 || next === pieces.length) sum += on[edge === end ? 1 : 0] ? Infinity : 0;
        else for (const other of rests[next] ?? [this.ring(pieces[next])]) if (has(other, start + end - edge)) sum += size(other, next, edge);
      }
      return sum;
    };
    return { rests: rests.map((parts, i) => sift(parts, (part) => size(part, i) > small)), gaps };
  }

  // For a strip that nobody sees: all of it that lies between two roads
  gaps({ pieces }) {
    const parts = [];
    for (const n of pieces) if (n >= 0) for (const part of this.rest(n) ?? NOTHING) closed(part, parts);
    return parts;
  }
}
