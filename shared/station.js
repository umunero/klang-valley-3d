// The shape of a station. The data script uses it to keep the space clear, the game to build it.
// Station coordinates: u along the platforms (first direction of travel), v to the right of it,
// y in metres above the rails.

export const FLOOR = 1.05; // platform floor, level with the train floor
export const SIDE = 4.8; // width of a platform beside the track
export const STAIR = 2.6; // width of the stairs between ticket hall and platform
export const STEPS = -0.5; // from their middle to where one walks: the other half is an escalator
export const LANE = 0.55; // below ground two escalators stand side by side: from their middle to where one walks up, and as far to the other side down
export const RUN = 1.6; // length of a stair per metre climbed
export const WELL = { foot: 17.5, head: 8.4, half: 1.1 }; // the escalators up from an island platform below ground, on both sides of its middle
export const UPPER = FLOOR + (WELL.foot - WELL.head) / RUN; // and the floor of a ticket hall they lead to
export const OUT = { rise: 4.2, half: 1.45 }; // stairs from such a hall towards the street, up to where the game goes on in the street
export const GATE = { long: 0.75, half: 0.13, each: 1.6, shut: 0.8 }; // ticket gates in a hall below ground: half as long and half as wide as a post, metres from one to the next, and the closed side at a wall
export const EXIT = 3.2; // width of a walkway to the street
export const GATES = 2.3; // from a door of the ticket hall to the middle of its gates
export const DOOR = 2.55; // height of the doors of a raised ticket hall
export const HALL = 21; // half the length of the usual ticket hall of a raised station
export const CUT = 5.2; // half-sunken stations: how far the rails lie below the street

const LANE_STEP = 6;
const COLUMN = 0.72; // half the width of the columns below a raised station
const CLEAR = EXIT / 2 + COLUMN + 0.1; // from the middle of a walkway to that of a column beside it

// Where a post of a roof can stand that would stand over the opening of a stair, on nothing: it moves along the platform to the floor beside it.
// head: from the opening to the middle of the post, where people come up.
const BESIDE = 0.35; // and at the other end; it is 0.3 thick at most
export function onFloor(stairs, platform, u, head = BESIDE) {
  for (const q of stairs) {
    const from = q.u0 < q.u1 ? q.u0 - BESIDE : q.u1 - head, to = q.u0 < q.u1 ? q.u1 + head : q.u0 + BESIDE;
    if (q.platform === platform && u > from && u < to) return u - from < to - u ? from : to;
  }
  return u;
}

// Between two tracks the posts stand in the middle, right before those who come up the stairs. There one keeps so many metres away from their head.
const BEFORE = 4.15;
export function pastHead(stairs, platform, u) {
  for (const q of stairs) {
    const up = Math.sign(q.u1 - q.u0), away = (u - q.u1) * up;
    if (q.platform === platform && away > 0 && away < BEFORE) return q.u1 + up * BEFORE;
  }
  return u;
}

// Below ground: how far from the middle of a station the space for the trains reaches. There the round tubes begin.
export const tubesAt = (st) => st.platform / 2 + 8;

export function stationLayout(st) {
  // Platforms reach a little past the train. Below ground the walls at their ends stand 5 m further out, or where the station says.
  const long = st.walls ? st.walls.u : st.platform / 2 + 3, end = st.walls ? st.walls.u : long + 5;
  const edge = st.width / 2 + 0.1; // middle of the track to the platform edge
  const flip = st.gap < 0;
  const lanes = st.lanes;
  const left = lanes[flip ? lanes.length - 1 : 0];
  const right = lanes[flip ? 0 : lanes.length - 1];
  const mid = (left.length - 1) / 2;
  const at = (lane, u) => {
    const f = Math.max(0, Math.min(lane.length - 1.001, u / LANE_STEP + mid));
    const i = Math.floor(f);
    return lane[i] + (lane[i + 1] - lane[i]) * (f - i);
  };
  const inside = (lane) => lane.filter((_, i) => Math.abs((i - mid) * LANE_STEP) <= long + LANE_STEP);
  const min = Math.min(...inside(left)), max = Math.max(...inside(right));

  const raised = st.kind === 'high';
  // The ticket hall goes from u0 to u1 along the platforms. A raised station may have a longer one than the usual 42 m, see `halls` in
  // stations.js. u: how far it reaches from the middle, to whichever end is farther.
  const [u0, u1] = raised ? st.hall ?? [-HALL, HALL] : [-5, 5];
  const hall = { u: Math.max(-u0, u1), u0, u1, y: raised ? -5.4 : st.sunken ? CUT + 0.25 : 6.9 };
  const from = raised ? 4 : hall.u;
  const run = Math.abs(FLOOR - hall.y) * RUN;

  // Each platform is the area between two lines, given as functions of u.
  const platforms = [];
  let v0, v1;
  if (st.island) {
    platforms.push({ a: (u) => at(left, u) + edge, b: (u) => at(right, u) - edge, edges: flip ? [1, 0] : [0, 1] });
    v0 = min - edge - 1.2;
    v1 = max + edge + 1.2;
  } else if (st.walls) {
    // One above the other, and both on the same side of the tracks: from the wall behind them to the track of each.
    v0 = st.walls.v;
    v1 = max + edge + 1.6;
    for (const [i, lane] of [left, right].entries()) platforms.push({ a: () => v0, b: (u) => at(lane, u) - edge, edges: [-1, i] });
  } else {
    v0 = min - edge - SIDE;
    platforms.push({ a: () => v0, b: (u) => at(left, u) - edge, edges: [-1, flip ? 1 : 0] });
    if (st.single) v1 = max + edge + 1.6;
    else {
      v1 = max + edge + SIDE;
      const far = v1;
      platforms.push({ a: (u) => at(right, u) + edge, b: () => far, edges: [flip ? 0 : 1, -1] });
    }
  }

  // Stairs: from the ticket hall (u0) to the platform (u1), one pair per platform.
  const centre = (at(left, 0) + at(right, 0)) / 2;
  const stairs = platforms.flatMap((p, i) => {
    const v = st.island ? centre : i === 0 ? v0 + STAIR / 2 : v1 - STAIR / 2;
    return [1, -1].map((s) => ({ platform: i, v, u0: s * from, u1: s * (from + run) }));
  });
  return { long, end, edge, at, left, right, platforms, stairs, hall, v0, v1, raised, columns: st.columns ?? [], doors: raised ? [0, -17.5, 17.5] : [0] };
}

// Turns station coordinates into world x and z.
// The middles of the posts in a row of such gates and of the lanes between them, across the hall.
export function gateRow({ v0, v1 }) {
  const n = Math.round((v1 - v0) / GATE.each), at = (i) => v0 + ((v1 - v0) * i) / n;
  return { posts: Array.from({ length: n }, (_, i) => at(i + 0.5)), lanes: Array.from({ length: n - 1 }, (_, i) => at(i + 1)) };
}

export const toWorld = (st, u, v) => [st.x + st.tx * u - st.tz * v, st.z + st.tz * u + st.tx * v];

// The end of the hall on the side of u, as metres from the middle.
export const hallEnd = ({ u0, u1 }, u) => (u < 0 ? -u0 : u1);

// The place between lo and hi closest to x where a walkway passes between these columns, or x if there is none.
function between(x, columns, lo, hi) {
  const free = [x, ...columns.flatMap((c) => [c - CLEAR, c + CLEAR])].filter((p) => p >= lo && p <= hi && columns.every((c) => Math.abs(c - p) > CLEAR - 0.001));
  return free.length ? free.reduce((a, p) => (Math.abs(p - x) < Math.abs(a - x) ? p : a)) : Math.max(lo, Math.min(hi, x));
}

// A door in the side wall of a raised hall, as close to u as the stairs along that wall allow: they need room at their foot,
// and behind their head there is a door again.
function aside({ stairs, v0, v1 }, u, side) {
  const q = stairs.find((p) => p.u0 > 0 && Math.abs(p.v - (side > 0 ? v1 : v0)) < STAIR), a = Math.abs(u), k = Math.sign(u);
  if (!q) return u;
  const before = q.u0 - EXIT / 2 - 1.5, behind = q.u1 + EXIT / 2 + 0.13;
  return a <= before || a >= behind ? u : k * (a - before < behind - a ? before : behind);
}

// Where along the platform an exit leaves. Beyond the ends of the hall of a raised station a gallery leads there from the end
// wall, below the platforms: lane is where it lies across them, or null for a door in the side of the hall. Both keep away
// from the columns. Close to the end of the hall it may be nearer to take the last door inside.
function leave(layout, { u, v, side, out }) {
  const { raised, hall, columns, v0, v1 } = layout, w = EXIT / 2, k = Math.sign(u), end0 = hallEnd(hall, u), last = end0 - w - 0.12, first = end0 + w + 0.4;
  if (!raised) return { u, lane: null };
  if (Math.abs(u) <= last) return { u: aside(layout, u, side), lane: null };
  const behind = columns.filter((c) => c[0] * k > end0), across = behind.map((c) => c[1]), mid = (v0 + v1) / 2;
  const taken = across.some((c) => Math.abs(c - mid) < CLEAR); // with columns in the middle it goes beside them, on the side of the exit
  const lane = v ?? between(taken ? mid + side * CLEAR : mid, across, v0 + w + 0.3, v1 - w - 0.3);
  const end = (side > 0 ? v1 : v0) + side * (out + EXIT + COLUMN), beside = behind.filter((c) => (c[1] - lane) * side > 0 && (c[1] - end) * side < 0).map((c) => c[0]);
  const far = between(u, beside, k > 0 ? first : -Infinity, k > 0 ? Infinity : -first);
  return Math.abs(far - u) < Math.abs(k * last - u) ? { u: far, lane } : { u: k * last, lane: null };
}

// The walkway from the ticket hall to the street, as station coordinates. An exit is
// { u, side, out, dir }: it leaves the hall at u, goes out metres sideways, then the stairs
// go down along the platforms (dir 1 or -1) or straight on (dir 0). Where the hall does not reach that far, the walkway
// begins at the side of a gallery { u0, u1, v }: from the end of the hall to where the walkway leaves, and its middle across.
// Such an exit may say with v where that is, if the free lane closest to the middle is not the right one.
export function exitShape(layout, exit, drop) {
  const { u, lane } = leave(layout, exit), wall = exit.side > 0 ? layout.v1 : layout.v0;
  const start = lane === null ? wall : lane + (exit.side * EXIT) / 2;
  const end = wall + exit.side * (exit.out + EXIT / 2);
  const run = drop * RUN;
  const top = exit.dir ? [u + (exit.dir * EXIT) / 2, end] : [u, end + (exit.side * EXIT) / 2];
  const step = exit.dir ? [exit.dir, 0] : [0, exit.side];
  const foot = [top[0] + step[0] * run, top[1] + step[1] * run];
  return { start: [u, start], corner: [u, end], top, foot, step, run, gallery: lane === null ? null : { u0: Math.sign(u) * hallEnd(layout.hall, u), u1: u, v: lane } };
}

// Does somebody at u, v stand on the way of an exit between the hall and the street: on its gallery, its bridge or its stairs? up:
// metres above the floor of the hall. more: how far beyond the foot of the stairs that still counts. The first half metre of the hall
// counts, too: the game asks for the hall before a step and for the way of an exit after it.
export function onWay({ start, corner, top, step: [a, c], run, gallery }, u, v, up, more = 0) {
  const W = EXIT / 2, along = (u - top[0]) * a + (v - top[1]) * c;
  if (along > 0 && along < run + more && Math.abs((v - top[1]) * a - (u - top[0]) * c) < W) return Math.abs(up + Math.min(along, run) / RUN) < 1;
  if (Math.abs(up) > 1) return false;
  const side = Math.sign(corner[1] - start[1]);
  if (Math.abs(u - corner[0]) < W && (v - start[1]) * side > -0.5 && (corner[1] - v) * side > -W) return true;
  // The floor of the gallery goes on up to the far side of the bridge.
  const k = gallery && Math.sign(gallery.u0);
  return !!gallery && Math.abs(v - gallery.v) < W && (u - gallery.u0 + k * 0.5) * (u - gallery.u1 - k * W) < 0;
}

// The galleries of a station. Exits behind the same door share one: it reaches to the one farthest away.
export function galleriesOf(exits) {
  const out = [];
  for (const e of exits) {
    const { gallery } = e.shape;
    if (!gallery) continue;
    let mine = out.find((g) => g.u0 === gallery.u0 && Math.abs(g.v - gallery.v) < 0.01);
    if (!mine) out.push((mine = { ...gallery, exits: [] }));
    mine.exits.push(e);
    if (Math.abs(gallery.u1) > Math.abs(mine.u1)) mine.u1 = gallery.u1;
  }
  return out;
}

// Did somebody who went from one place in the ticket hall to another one pass its gates?
export function passedGates({ L, exits, galleries, st }, u0, v0, u1, v1) {
  for (const e of st?.doors ?? []) {
    const line = (e.side > 0 ? L.v1 : L.v0) - e.side * GATES;
    if (Math.abs(u1 - e.u) < 2.2 && (v0 - line) * (v1 - line) < 0) return true;
  }
  for (const e of exits) {
    const line = (e.side > 0 ? L.v1 : L.v0) - e.side * GATES;
    if (!e.shape.gallery && Math.abs(u1 - e.u) < 2.2 && (v0 - line) * (v1 - line) < 0) return true;
  }
  for (const g of galleries) {
    const line = g.u0 - Math.sign(g.u0) * GATES;
    if (Math.abs(v1 - g.v) < 2.2 && (u0 - line) * (u1 - line) < 0) return true;
  }
  return false;
}
