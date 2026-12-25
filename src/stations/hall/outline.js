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

// The walls around a shape: from a to b, and n: the way they look, into the room. gaps: { at: [u, v], half }, a door or a way out
// in the wall nearest to that place, so wide to both sides of it.
export function edges(rings, gaps = []) {
  const out = [];
  for (const ring of rings) {
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (long < TINY) return;
      const along = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      let n = [-along[1], along[0]];
      if (!within(rings, m[0] + n[0] * 0.01, m[1] + n[1] * 0.01)) n = [along[1], -along[0]];
      out.push({ a, b, n, along, long });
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
  return out.flatMap(({ a, n, along, long, b }) => {
    const list = cuts.get(out.find((e) => e.a === a && e.b === b)).sort((p, q) => p[0] - q[0]), parts = [], on = (t) => [a[0] + along[0] * t, a[1] + along[1] * t];
    let from = 0;
    for (const [lo, hi] of [...list, [long, long]]) {
      if (lo - from > 0.001) parts.push({ a: from ? on(from) : a, b: lo >= long ? b : on(lo), n });
      from = Math.max(from, hi);
    }
    return parts;
  });
}
