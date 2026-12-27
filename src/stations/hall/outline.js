// Floors, ceilings and walls of rooms with any outline: slanted walls, openings for escalators, blocks that stand in the room.
// A shape is a list of rings, a ring a list of corners [u, v]. The first one is the outline, the others are openings or blocks
// in it. They must not cross each other, but may touch. Nothing here needs three.js.

const TINY = 1e-6;

// Is a place in a shape, and not in one of its openings?
export function within(rings, u, v) {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) {
      const [a, b] = ring[i], [c, d] = ring[k];
      if (b > v !== d > v && u < a + ((c - a) * (v - b)) / (d - b)) inside = !inside;
    }
  }
  return inside;
}

// The part of a ring between two lines along each direction, all of them can be left out. Where the ring has several arms there, a line
// without any width joins them: nothing of it is seen in the pieces.
export function clip(ring, { u0 = -Infinity, u1 = Infinity, v0 = -Infinity, v1 = Infinity }) {
  let out = ring;
  for (const [k, limit, to] of [[0, u0, 1], [0, u1, -1], [1, v0, 1], [1, v1, -1]]) {
    if (Math.abs(limit) === Infinity) continue;
    const from = out, inside = (p) => (p[k] - limit) * to >= 0;
    out = [];
    from.forEach((p, i) => {
      const q = from[(i + 1) % from.length];
      if (inside(p)) out.push(p);
      if (inside(p) === inside(q)) return;
      const t = (limit - p[k]) / (q[k] - p[k]), c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      c[k] = limit;
      out.push(c);
    });
  }
  return out;
}

// From wall to wall across a shape at one place along it: [from, to] of each part.
export function spans(rings, u) {
  const vs = [];
  for (const ring of rings) {
    ring.forEach(([a, b], i) => {
      const [c, d] = ring[(i + 1) % ring.length];
      if (a > u !== c > u) vs.push(b + ((d - b) * (u - a)) / (c - a));
    });
  }
  vs.sort((p, q) => p - q);
  return vs.flatMap((v, i) => (i % 2 && v - vs[i - 1] > TINY ? [[vs[i - 1], v]] : []));
}

// Cuts a shape into pieces with four corners, all counter-clockwise with u to the right and v up. lap: so far they reach over
// each other along u, or one could see through the joint where one piece meets two.
export function pieces(rings, lap = 0) {
  const lines = [], cuts = new Set();
  for (const ring of rings) {
    ring.forEach(([u, v], i) => {
      const [p, q] = ring[(i + 1) % ring.length];
      cuts.add(u);
      if (u !== p) lines.push(u < p ? { u0: u, v0: v, u1: p, v1: q } : { u0: p, v0: q, u1: u, v1: v });
    });
  }
  const at = (line, u) => line.v0 + ((line.v1 - line.v0) * (u - line.u0)) / (line.u1 - line.u0);
  const us = [...cuts].sort((a, b) => a - b), done = [];
  let open = [];
  for (let i = 1; i < us.length; i++) {
    const [from, to] = [us[i - 1], us[i]], m = (from + to) / 2, next = [];
    const here = lines.filter((l) => l.u0 <= from && l.u1 >= to).sort((a, b) => at(a, m) - at(b, m));
    for (let k = 1; k < here.length; k += 2) {
      const [low, high] = [here[k - 1], here[k]];
      if (at(high, m) - at(low, m) < TINY) continue;
      // Between the same two lines it is still the piece before.
      const same = open.find((q) => q.low === low && q.high === high);
      next.push(same ? Object.assign(same, { to }) : { low, high, from, to });
    }
    done.push(...open.filter((q) => !next.includes(q)));
    open = next;
  }
  return [...done, ...open].map(({ low, high, from, to }) => {
    const [a, b] = [from - lap, to + lap];
    return [[a, at(low, a)], [b, at(low, b)], [b, at(high, b)], [a, at(high, a)]];
  });
}

// The walls around a shape: from a to b, n: the way they look, into the room, and ring: the number of the ring they belong to. turn: how that ring goes on
// at a and at b: round a corner that stands out into the room (1), into a corner of the room (-1), or not (0): straight on, or there is a gap or another wall.
// gaps: { at: [u, v], half }, a door or a way out in the wall nearest to that place, so wide to both sides of it.
export function edges(rings, gaps = []) {
  const out = [];
  for (const [of, ring] of rings.entries()) {
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (long < TINY) return;
      const along = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], far = ([u, v]) => (u - a[0]) * along[0] + (v - a[1]) * along[1];
      // The room is inside the outline and around the others, also where one of them stands right there.
      const beside = (list, [p, q], k) => within(list, (p[0] + q[0]) / 2 - along[1] * k * 0.01, (p[1] + q[1]) / 2 + along[0] * k * 0.01), k = beside([ring], [a, b], 1) === !of ? 1 : -1;
      const n = [-along[1] * k + 0, along[0] * k + 0];
      // An opening may end at a wall of the room, or a part of its side does: from or to a corner of the outline.
      const corners = of ? rings[0].filter((p) => far(p) > TINY && far(p) < long - TINY && Math.abs((p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]) < 1e-3).sort((p, q) => far(p) - far(q)) : [], ends = [a, ...corners, b];
      for (let j = 1; j < ends.length; j++) if (!of || beside(rings, [ends[j - 1], ends[j]], k)) out.push({ a: ends[j - 1], b: ends[j], n, along, long: far(ends[j]) - far(ends[j - 1]), ring: of });
    });
  }
  const cuts = new Map(out.map((e) => [e, []]));
  for (const { at: [u, v], half } of gaps) {
    const far = ({ a, along, long }) => {
      const t = Math.min(long, Math.max(0, (u - a[0]) * along[0] + (v - a[1]) * along[1]));
      return [Math.hypot(a[0] + along[0] * t - u, a[1] + along[1] * t - v), t];
    };
    const [wall, [, t]] = out.map((e) => [e, far(e)]).reduce((p, q) => (q[1][0] < p[1][0] ? q : p));
    cuts.get(wall).push([t - half, t + half]);
  }
  const all = out.flatMap((wall) => {
    const { a, n, along, long, b, ring } = wall, list = cuts.get(wall).sort((p, q) => p[0] - q[0]), parts = [], on = (t) => [a[0] + along[0] * t, a[1] + along[1] * t];
    let from = 0;
    for (const [lo, hi] of [...list, [long, long]]) {
      if (lo - from > 0.001) parts.push({ a: from ? on(from) : a, b: lo >= long ? b : on(lo), n, ring });
      from = Math.max(from, hi);
    }
    return parts;
  });
  const close = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-3;
  const turn = (one, p) => {
    const next = all.find((e) => e !== one && e.ring === one.ring && (close(e.a, p) || close(e.b, p))), q = next && (close(next.a, p) ? next.b : next.a);
    return next ? -Math.sign(Math.round(((q[0] - p[0]) * one.n[0] + (q[1] - p[1]) * one.n[1]) * 1000)) + 0 : 0;
  };
  return all.map((e) => ({ ...e, turn: [turn(e, e.a), turn(e, e.b)] }));
}

// Where blocks stand at the outline of a room, as gaps for edges(): behind them there is nothing to see of its wall.
export function behind([outline, ...blocks]) {
  const on = (p) => outline.some((a, i) => {
    const b = outline[(i + 1) % outline.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.min(1, Math.max(0, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (l * l)));
    return Math.hypot(a[0] + (b[0] - a[0]) * t - p[0], a[1] + (b[1] - a[1]) * t - p[1]) < 0.01;
  });
  return blocks.flatMap((ring) => ring.flatMap((a, i) => {
    const b = ring[(i + 1) % ring.length], at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    return [a, at, b].every(on) ? [{ at, half: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 }] : [];
  }));
}
