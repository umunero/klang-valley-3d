// Where three or more roads meet, each of them stays back from the middle (`ta` and `tb` of the map), and the surface of the junction lies between
// their ends. It is made of triangles that all begin in the middle, and some of them lie on each other. If it only went from corner to corner
// around the ends, a road that leaves at a narrow angle, or one that begins too close to the middle, would cut a notch into the road beside it,
// and the grass would show there.

import { hypot } from './mesh.js';

export const LEAST = 0.6; // metres: so much of a road is drawn at least, however far it stays back
const SHARP = 1.5; // the tangent of half the angle, about 113°, from which on a corner would stick out like the tip of an arrow
const ON = 1.2; // radians, about 69°: two roads that turn by less than this are one way through the junction, which goes on without a notch
const SLACK = 0.12; // metres: so little ground nobody sees
const SAME = 0.01; // metres: of two edges that lie as close as this, only the longer one counts
const NEAR = 2; // metres: a road leaves towards the place where it is after so many. Some begin with a kink of a few centimetres
const SHORT = 0.3; // metres: no rim is as short as this, and none ends so close before a corner
const dot = (v, w) => v[0] * w[0] + v[1] * w[1];

// How long a road is, and how far it stays back at its start and at its end. At least LEAST metres of it are left.
export function lengths({ pts, n, ta, tb }) {
  let total = 0;
  for (let i = 1; i < n; i++) total += hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
  const k = ta + tb > 0 && ta + tb > total - LEAST ? Math.max(0, total - LEAST) / (ta + tb) : 1;
  return { total, ta: ta * k, tb: tb * k };
}

// One of the roads of a junction. e, end: the road, and which of its ends is there, 0 its start or 1 its end. loose: it does not stay back, but
// begins just beside the middle, behind a piece that is too short to be drawn, see joints() in roads.js. Seen from the middle of the junction:
//   angle: the direction in which it leaves, in radians
//   x, z, out: where it ends, and the direction [x, z] in which it goes on from there. a, b: the left and the right corner of that end
//   far: for so many metres at least it goes straight on from there
export function armOf(e, end, loose = false) {
  const at = (i) => (end ? e.n - 1 - i : i) * 2, half = e.width / 2, { total, ta, tb } = lengths(e), back = end ? tb : ta, near = Math.min(NEAR, back);
  const mx = e.pts[at(0)], mz = e.pts[at(0) + 1];
  let x = mx, z = mz, out = null, way = null, far = 5;
  for (let i = 1, run = 0; i < e.n; i++) {
    const dx = e.pts[at(i)] - x, dz = e.pts[at(i) + 1] - z, l = hypot(dx, dz);
    if (l < 0.02) continue;
    out = [dx / l, dz / l];
    const to = (d) => [x + out[0] * (d - run), z + out[1] * (d - run)];
    if (!way && run + l >= near) {
      const [wx, wz] = near > 0.05 ? to(near) : [mx + dx, mz + dz];
      way = [wx - mx, wz - mz];
    }
    if (run + l > back + 0.05 || i === e.n - 1) {
      [x, z] = to(back);
      far = Math.min(run + l - back, total - ta - tb);
      break;
    }
    [x, z] = to(run + l);
    run += l;
  }
  return way && { e, end, half, loose, angle: Math.atan2(way[1], way[0]), x, z, out, far, a: [x + out[1] * half, z - out[0] * half], b: [x - out[1] * half, z + out[0] * half] };
}

// The surface of a junction with its middle at x, z: the outer edges of its triangles, as { p, q, arm, between }, from p to q in the direction in which
// the angles grow.
//   arm: the road that goes on behind this edge, or null. between: else the two roads whose corners it joins
// It gets only those edges without which ground would show: with ramps the triangles lie at different heights, and each one more would be a step.
export function surfaceOf(x, z, arms) {
  const edges = [], at = (angle, r) => [x + Math.cos(angle) * r, z + Math.sin(angle) * r];
  const turn = (p, q) => (q.angle - p.angle + Math.PI * 4) % (Math.PI * 2);
  const has = (p, q) => edges.some((edge) => edge.p === p && edge.q === q);
  const add = (p, q, arm, between) => {
    if ((p[0] - x) * (q[1] - z) - (p[1] - z) * (q[0] - x) > 0.01 && !has(p, q)) edges.push({ p, q, arm, between });
  };
  const covered = (px, pz) => edges.some((edge) => depth(x, z, edge, px, pz) >= 0) || arms.some((arm) => {
    const dx = px - arm.x, dz = pz - arm.z, along = dx * arm.out[0] + dz * arm.out[1];
    return along > -0.05 && along < arm.far && Math.abs(dx * arm.out[1] - dz * arm.out[0]) <= arm.half;
  });
  // Adds those edges of a line on whose inner side ground shows
  const want = (line, between) => {
    for (let i = 1; i < line.length; i++) {
      const p = line[i - 1], q = line[i];
      for (let t = has(p, q) ? 1 : 0.1; t < 1; t += 0.2) {
        const dx = p[0] + (q[0] - p[0]) * t - x, dz = p[1] + (q[1] - p[1]) * t - z, k = Math.max(0, 1 - SLACK / (hypot(dx, dz) || 1));
        if (covered(x + dx * k, z + dz * k)) continue;
        add(p, q, null, between);
        break;
      }
    }
  };
  arms.sort((p, q) => p.angle - q.angle);
  for (const arm of arms) add(arm.a, arm.b, arm, null);
  // From each road to the next one
  const back = arms.filter((arm) => !arm.loose);
  for (const list of back.length < arms.length ? [arms, back] : [arms]) list.forEach((p, i) => {
    const q = list[(i + 1) % list.length];
    if (p !== q) add(p.b, q.a, null, [p, q]);
  });
  // Each road and the one that goes on from it most nearly straight are a way through the junction. It needs room on both sides. bend: by so much it
  // turns away from what lies between p and q, on the way in which the angles grow. There it has a corner. The straightest ways come first.
  const ways = [];
  const way = (p, q, bend) => {
    if (!ways.some((other) => other.p === p && other.q === q)) ways.push({ p, q, bend });
  };
  for (const p of arms) {
    let q = p, bend = -Math.PI;
    for (const arm of arms) if (arm !== p && Math.abs(turn(p, arm) - Math.PI) < Math.abs(bend)) [q, bend] = [arm, turn(p, arm) - Math.PI];
    way(p, q, bend);
    if (q !== p) way(q, p, turn(q, p) - Math.PI);
  }
  for (const { p, q, bend } of ways.sort((m, n) => Math.abs(m.bend) - Math.abs(n.bend))) {
    const h = Math.min(p.half, q.half), side = p.angle + Math.PI / 2;
    // Beside a road that leaves in between, the corner of a sharp bend is round: a square one would stick out there
    const square = bend < 0.5 || (Math.tan(bend / 2) < SHARP && arms[(arms.indexOf(p) + 1) % arms.length] === q);
    if (bend < -ON) { // the inside of a sharp turn: there each of the two reaches the middle by itself
      want([p.b, at(side, p.half)], [p, p]);
      want([at(q.angle - Math.PI / 2, q.half), q.a], [q, q]);
    } else if (bend > -0.35 && bend < 0.01) want([p.b, q.a], [p, q]);
    else want([p.b, ...(square ? [at(side + bend / 2, h / Math.cos(bend / 2))] : (bend < ON ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).map((k) => at(side + bend * k, h))), q.a], [p, q]);
  }
  return edges;
}

// Does a place lie in one of the roads, from the middle of the junction on, or less than `pad` metres beside it?
export function onArm(x, z, arm, px, pz, pad = 0) {
  const dx = px - arm.x, dz = pz - arm.z, along = dx * arm.out[0] + dz * arm.out[1];
  return along > -hypot(arm.x - x, arm.z - z) && along < arm.far && Math.abs(dx * arm.out[1] - dz * arm.out[0]) < arm.half + pad;
}

// How many metres a place lies inside the outer edge of one of these triangles. Below 0: it lies outside.
export function depth(x, z, { p, q }, px, pz) {
  const ax = p[0] - x, az = p[1] - z, bx = q[0] - x, bz = q[1] - z, dx = px - x, dz = pz - z;
  if (ax * dz - az * dx < -0.01 || dx * bz - dz * bx < -0.01) return -1;
  return ((bx - ax) * (dz - az) - (bz - az) * (dx - ax)) / hypot(bx - ax, bz - az);
}

// Where one of these triangles lies higher than the one that goes on beside it, because two raised roads end at the same corner, but not at the same
// height. y: how high a corner is, ground: how high the ground is there. Gives { c, turn, low }: the corner, on which side of it the lower one lies,
// 1 where the angles grow, else -1, and how high that one is there. In the middle all of them have the same height.
export function stepsOf(x, z, edges, y, ground) {
  const over = (c) => y(c) - ground(...c), m = y([x, z]), o = over([x, z]), steps = [];
  for (const edge of edges) for (const [c, turn] of [[edge.p, -1], [edge.q, 1]]) {
    let low = -Infinity;
    for (const { p, q } of edges) {
      const px = p[0] - x, pz = p[1] - z, qx = q[0] - x, qz = q[1] - z, wide = px * qz - pz * qx;
      const u = ((c[0] - x) * qz - (c[1] - z) * qx) / wide, v = (px * (c[1] - z) - pz * (c[0] - x)) / wide; // how much of p and of q is in it
      if (!((turn > 0 ? u : v) > 1e-3 && (turn > 0 ? v : u) > -1e-3)) continue;
      const lies = Math.max(o, over(p), over(q)) < 0.02; // then it follows the ground
      low = Math.max(low, lies ? ground(...c) + o + (over(p) - o) * u + (over(q) - o) * v : m + (y(p) - m) * u + (y(q) - m) * v);
    }
    if (low > -Infinity && y(c) - low > 0.005) steps.push({ c, turn, low });
  }
  return steps;
}

// The rim of this surface where no road goes on: for a pavement or a rail. Gives those parts of the edges that no other triangle and no road
// covers, as { edge, from, to, out, start, stop }. from, to: both as shares of the way from p to q. out: the direction [x, z] square to the edge,
// away from the junction. start, stop: the way out at both of its ends, for each metre of width: there it fits what goes on, a road or another rim.
export function rimsOf(x, z, arms, edges) {
  const long = ({ p, q }) => hypot(q[0] - p[0], q[1] - p[1]), list = [...edges].sort((e, f) => long(f) - long(e)), rims = [];
  list.forEach((edge, n) => {
    if (edge.arm) return;
    const { p, q, between } = edge, ax = p[0] - x, az = p[1] - z, bx = q[0] - x, bz = q[1] - z, short = SHORT / long(edge);
    let free = [[0, 1]];
    // Takes away the part where all of these are above 0. Each is given at p and at q, and changes evenly between them.
    const hide = (...all) => {
      let from = 0, to = 1;
      for (const [u, v] of all) {
        if (u <= 0 && v <= 0) return;
        if (u <= 0) from = Math.max(from, u / (u - v));
        else if (v <= 0) to = Math.min(to, u / (u - v));
      }
      if (to > from) free = free.flatMap(([a, b]) => [[a, Math.min(b, from)], [Math.max(a, to), b]]).filter(([a, b]) => b > a);
    };
    list.forEach((other, m) => {
      if (m === n) return;
      const cx = other.p[0] - x, cz = other.p[1] - z, ex = other.q[0] - x, ez = other.q[1] - z, l = long(other), less = m < n ? -SAME : SAME;
      const inside = (dx, dz) => ((ex - cx) * (dz - cz) - (ez - cz) * (dx - cx)) / l - less;
      hide([cx * az - cz * ax, cx * bz - cz * bx], [ax * ez - az * ex, bx * ez - bz * ex], [inside(ax, az), inside(bx, bz)]);
    });
    for (const arm of arms) {
      if (between.includes(arm)) continue;
      const [ox, oz] = arm.out, px = p[0] - arm.x, pz = p[1] - arm.z, qx = q[0] - arm.x, qz = q[1] - arm.z, u = px * oz - pz * ox, v = qx * oz - qz * ox, half = arm.half - 0.05;
      hide([half - u, half - v], [half + u, half + v], [px * ox + pz * oz, qx * ox + qz * oz]);
    }
    const l = long(edge), out = [(q[1] - p[1]) / l, (p[0] - q[0]) / l], at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    for (const [a, b] of free) if (b - a > short) {
      const from = a < short ? 0 : a, to = b > 1 - short ? 1 : b;
      rims.push({ edge, from, to, out, start: at(from), stop: at(to) });
    }
  });
  // At the corner c of a road, at: the direction from there along the rim. At the outside of a bend it opens as far as the road ends. In a corner
  // between two roads it goes straight out, but not into the road.
  const beside = (arm, c, out, at) => {
    const end = [(c[0] - arm.x) / arm.half, (c[1] - arm.z) / arm.half], k = dot(arm.out, out);
    if (dot(end, at) <= 0) return end;
    return dot(arm.out, at) > 0 && k > 0.3 ? [arm.out[0] / k, arm.out[1] / k] : out;
  };
  const meet = (out, other) => {
    const k = other ? 1 + dot(out, other.out) : 0;
    return k > 0.4 ? [(out[0] + other.out[0]) / k, (out[1] + other.out[1]) / k] : out;
  };
  const same = (c, d) => hypot(c[0] - d[0], c[1] - d[1]) < 0.05;
  return rims.map((rim) => {
    const { edge: { p, q, between: [m, n] }, from, to, out, start, stop } = rim, way = [-out[1], out[0]]; // from p to q
    return {
      ...rim,
      start: from === 0 && p === m.b ? beside(m, p, out, way) : meet(out, rims.find((other) => same(other.stop, start))),
      stop: to === 1 && q === n.a ? beside(n, q, out, [out[1], -out[0]]) : meet(out, rims.find((other) => same(other.start, stop))),
    };
  });
}
