// The LRT station of Maluri (AG13, raised) where it looks different from the other old stations of the Ampang Line (lines/ampang.js): its roof, and
// white columns instead of blue ones. Looked at on 27 December 2026 on photos of 2019 (KL Walk Guide, see docs/places/maluri.md): the roof from the
// hall of glass over the long escalator, and a column of the ticket hall. The sizes come from their perspective and are good to 20 cm.
// No photo shows the platform: its floor, its wall and its benches are the ones of the line. North of the station stands a pale tower with a small
// roof. Where exactly is not known, so it is not here.

import { FLOOR } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';
import { DOWN, UP, flat } from '../../world/fronts.js';
import ampang, { beamsOf, moreOf } from '../lines/ampang.js';

const PALE = 0xd9dee0, ABOVE = 0xb3babe, BELOW = 0x72726f, CAP = 0x6d7479, LIGHTER = 0xaaa496, LAMP = 0xfff4dc;
const UNDER = { night: 0.45, lit: 0.16 }, STEEL = { night: 0.45, lit: 0.12 };

// Lines across the station: [from the middle between the tracks, over the platform]. Over each platform is a low arc, which ends in a gutter far
// outside the columns, and over both tracks a higher one, the cap. In the middle of the station, where the stairs are, the low arcs reach farther.
const INNER = 4, OUTER = 10.25, FARTHER = 11.9, MIDDLE = 19.6, THICK = 0.14, EAVE = 3.1;
const arc = (out) => [[INNER, 4.42], [out - 4.25, 4.34], [out - 2.85, 4.12], [out - 1.45, 3.72], [out, EAVE]];
const cap = [[-5.1, 4.76], [-3.4, 5.11], [-1.7, 5.32], [0, 5.4], [1.7, 5.32], [3.4, 5.11], [5.1, 4.76]];
// The lower tubes of the trusses under them. Over a platform they hang lowest at the column.
const COLUMN = { at: 8.36, r: 0.31, neck: 0.16, high: 2.65 }, STEP = 1.3; // STEP: from joint to joint
const bow = (out) => [[INNER, 4.25], [5.4, 3.55], [7, 3.02], [COLUMN.at, 2.85], [out - 0.1, EAVE - 0.1]];
const tie = [[-INNER, 4.3], [0, 4.6], [INNER, 4.3]];
const HEAD = 4, FOOT = 1.3; // from the head of a stair, and from the other end of its opening, to the next column: the camera is behind who walks

const side = (k, line) => (k > 0 ? line : line.map(([v, h]) => [-v, h]).reverse());
const lower = (line, by) => line.map(([v, h]) => [v, h - by]);
// The height of such a line at a place across
const at = (line, v) => {
  const i = Math.max(1, line.findIndex(([w]) => w >= v - 1e-6)), [[a, h], [c, k]] = [line[i - 1], line[i]];
  return h + ((k - h) * (v - a)) / (c - a);
};

function* roof({ b, g, L, posts, plain, wall, post }) {
  const end = L.long - 1.5, p = (u, v, h) => [u, FLOOR + h, v];
  // A sheet from one place along the station to another, seen from above and from below. along: do its folds run along the station?
  const sheet = (line, from, to, [above, below], along) => {
    let far = 0;
    for (let i = 1; i < line.length; i++) {
      const [[a, h], [c, k]] = [line[i - 1], line[i]], wide = Math.hypot(c - a, k - h);
      const piece = (lift) => [p(from, a, h + lift), p(from, c, k + lift), p(to, c, k + lift), p(to, a, h + lift)];
      const uvs = [[from, far], [from, far + wide], [to, far + wide], [to, far]].map(([u, w]) => (along ? [w, u] : [u, w]));
      flat(b.use(above, KIND.ribs, { night: 0.06 }), piece(THICK), UP, uvs);
      flat(b.use(below, KIND.ribs, UNDER), piece(0), DOWN, uvs);
      far += wide;
    }
  };
  // The band that closes the end of a sheet and hangs so far below it. to: the way it looks, 1 or -1 along the station
  const band = (line, u, to, deep) => {
    for (let i = 1; i < line.length; i++) {
      const [[a, h], [c, k]] = [line[i - 1], line[i]], lip = u - to * 0.06, face = (x) => [p(x, a, h - deep), p(x, c, k - deep), p(x, c, k + THICK), p(x, a, h + THICK)];
      flat(b, face(u), [to, 0, 0]);
      flat(b, face(lip), [-to, 0, 0]);
      flat(b, [p(u, a, h - deep), p(u, c, k - deep), p(lip, c, k - deep), p(lip, a, h - deep)], DOWN);
    }
  };

  for (const [from, to, out] of [[-end, -MIDDLE, OUTER], [-MIDDLE, MIDDLE, FARTHER], [MIDDLE, end, OUTER]]) {
    for (const k of [-1, 1]) {
      const line = side(k, arc(out)), v = k * out;
      sheet(line, from, to, [ABOVE, BELOW], true);
      b.use(PALE, KIND.paint, { night: 0.35 });
      if (from < 0) band(line, from, -1, 0.36);
      if (to > 0) band(line, to, 1, 0.36);
      b.box(from, to, FLOOR + EAVE - 0.2, FLOOR + EAVE + 0.1, v - 0.03, v + 0.03, 'yzZ'); // along the edge, and on it the thick round gutter
      b.tube(p(from - 0.08, v + k * 0.04, EAVE + 0.2), p(to + 0.08, v + k * 0.04, EAVE + 0.2), 0.17, 0.17, plain ? 5 : 8);
    }
    yield;
  }
  b.use(PALE, KIND.paint, STEEL);
  for (const k of [-1, 1]) b.beam(p(-end, k * INNER, 4.38), p(end, k * INNER, 4.38), 0.14, 0.34);

  // A column that would stand over the opening of a stair moves along the platform to the floor beside it. Between two that are far apart then the
  // roof has a truss more, without columns.
  const spots = [...new Set(posts.map((u) => {
    for (const { u0, u1 } of L.stairs) {
      const k = Math.sign(u1 - u0), foot = u0 - k * FOOT, head = u1 + k * HEAD;
      if ((u - foot) * k > 0 && (head - u) * k > 0) return Math.abs(u - foot) < Math.abs(u - head) ? foot : head;
    }
    return u;
  }))].sort((a, c) => a - c);
  const trusses = spots.flatMap((u, i) => (i && u - spots[i - 1] > 12 ? [(u + spots[i - 1]) / 2, u] : [u]));

  let from = -end;
  for (const u of plain ? [] : trusses) { // beside each truss the cap has a strip that lets the light through
    sheet(cap, from, u - 1.6, [CAP, LIGHTER], false);
    for (let i = 1; i < cap.length; i++) {
      const [[a, h], [c, k]] = lower([cap[i - 1], cap[i]], -THICK / 2);
      g.use(0xf3efdf, KIND.glass, { glow: 0.3 }).face([p(u - 1.6, a, h), p(u - 1.6, c, k), p(u - 0.6, c, k), p(u - 0.6, a, h)]);
    }
    from = u - 0.6;
    yield;
  }
  sheet(cap, from, end, [CAP, LIGHTER], false);
  b.use(CAP, KIND.paint, { night: 0.2 });
  for (const k of [-1, 1]) {
    band(cap, k * end, k, 0.03);
    b.box(-end, end, FLOOR + 4.73, FLOOR + 4.92, k * 5.1 - 0.02, k * 5.1 + 0.02);
  }
  yield;

  // A truss: two lines of tubes, struts from joint to joint between them, and a post at every joint of the first line
  const truss = (u, first, second, joints) => {
    const row = (line, r, sides) => { for (let i = 1; i < line.length; i++) b.tube(p(u, ...line[i - 1]), p(u, ...line[i]), r, r, sides, false); };
    row(first, 0.075, plain ? 3 : 5);
    if (plain) return;
    row(second, 0.06, 3);
    joints.forEach((v, i) => {
      const [here, there] = i % 2 ? [second, first] : [first, second], next = joints[i + 1];
      if (i % 2 === 0) b.tube(p(u, v, at(first, v)), p(u, v, at(second, v)), 0.035, 0.035, 3, false);
      if (next !== undefined) b.tube(p(u, v, at(here, v)), p(u, next, at(there, next)), 0.035, 0.035, 3, false);
    });
  };
  const nearStair = (u, k) => L.stairs.some((q) => Math.sign(q.v) === k && u >= Math.min(q.u0, q.u1) - 4 && u <= Math.max(q.u0, q.u1) + 4);
  for (const [i, u] of trusses.entries()) {
    const out = Math.abs(u) < MIDDLE ? FARTHER : OUTER, joints = [];
    for (let v = COLUMN.at - 3 * STEP; v < out - 0.3; v += STEP) joints.push(v);
    b.use(PALE, KIND.paint, STEEL);
    if (!plain) truss(u, lower(cap, 0.08), tie, [-2.67, -1.33, 0, 1.33, 2.67]);
    for (const k of [-1, 1]) {
      const v = k * COLUMN.at, top = arc(out);
      if (!plain || i % 2) truss(u, side(k, bow(out)), side(k, lower(top, 0.08)), joints.map((w) => k * w));
      if (!spots.includes(u)) continue;
      b.tube(p(u, v, 0), p(u, v, COLUMN.high), COLUMN.r, COLUMN.r, plain ? 6 : 10, !plain).tube(p(u, v, COLUMN.high), p(u, v, at(top, COLUMN.at)), COLUMN.neck, COLUMN.neck, plain ? 4 : 8, false);
      // Solid up to 1.2 m (the camera stops at higher walls), but not within 4 m of the head or the foot of a stair: there people walk.
      if (nearStair(u, k)) {
        post(u, v, COLUMN.r); // there only people stop at it
        continue;
      }
      wall(u - COLUMN.r, v, u + COLUMN.r, v, FLOOR, FLOOR + 1.2);
      wall(u, v - COLUMN.r, u, v + COLUMN.r, FLOOR, FLOOR + 1.2);
      if (plain || Math.abs(u) > end - 4) continue;
      const pipe = [[out - 0.05, EAVE - 0.2], [COLUMN.at + 0.14, 2.72], [COLUMN.at + 0.14, 0]]; // the rain runs from the gutter to the column, and down beside it
      for (let j = 1; j < pipe.length; j++) b.tube(p(u + 0.42, k * pipe[j - 1][0], pipe[j - 1][1]), p(u + 0.42, k * pipe[j][0], pipe[j][1]), 0.055, 0.055, 5, false);
    }
    yield;
  }
  b.use(LAMP, 0, { glow: 0.9 });
  const high = FLOOR + at(arc(OUTER), 6.2);
  for (let u = -end + 1.5; u < end - 2; u += plain ? 9 : 4.5) for (const v of [-6.2, 6.2]) b.box(u, u + 1.2, high - 0.1, high - 0.02, v - 0.07, v + 0.07, 'yzZ');
}

export const lrt = {
  // White thick columns under a pale ceiling
  inside: { ...ampang.inside, ceiling: beamsOf({ sheet: 0xcfcec9, beam: 0xeceae5 }), more: moreOf({ color: 0xe6e5e1, wide: 0.9, plate: null }) },
  shell: { ...ampang.shell, roof },
};
