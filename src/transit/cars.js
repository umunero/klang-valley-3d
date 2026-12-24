// The shape of the train cars, inside and out. Forward is +x, right is +z, y = 0 is the top of
// the rails. End cars have their nose at +x.

import { Build, KIND } from '../world/build.js';
import { DOORWAYS } from './network.js';

export const DECK = 1.05; // floor of the car, level with the platform
export const CEIL = 3.2;
const DOOR = 0.7; // half of a doorway
const HEAD = 2.95; // top of the doorway
const SILL = 1.78, TOPW = 2.74; // windows

// Looks of each family of trains.
export const LOOKS = {
  KJ: { body: 0xe4e8ea, mask: 0x14171b, seat: 0x2d62a6, seat2: 0xb63a44, floor: 0x7f868a, nose: 1.35, high: 3.62 },
  AG: { body: 0xdfe3e6, mask: 0x1a1d22, seat: 0x2f6d86, seat2: 0xd58b2c, floor: 0x8a8781, nose: 1.0, high: 3.72 },
  SA: { body: 0xeceff0, mask: 0x101418, seat: 0x3b7fae, seat2: 0x86b7d3, floor: 0x81878b, nose: 1.7, high: 3.68 },
  MRT: { body: 0xe9ebec, mask: 0x121519, seat: 0x3c4c99, seat2: 0xb7394a, floor: 0x868b90, nose: 1.5, high: 3.82 },
  KT: { body: 0xd7dbde, mask: 0x181b20, seat: 0x6a3352, seat2: 0x46506e, floor: 0x6d6a70, nose: 2.6, high: 3.86 },
  // The monorail sits on its beam: the body reaches down on both sides of it and hides the wheels.
  MR: { body: 0xf0f2f1, mask: 0x14171b, seat: 0x3f7f3a, seat2: 0x8cc63f, floor: 0x7d8488, nose: 1.15, high: 3.62, low: -1.05 },
};
export const familyOf = (id) => ({ KJ: 'KJ', AG: 'AG', SP: 'AG', SA: 'SA', KG: 'MRT', PY: 'MRT', KT: 'KT', MR: 'MR' })[id];

const OUTSIDE = { night: 0.12 };
const INSIDE = { lit: 0.52 };

// The outline of the body from the floor to the middle of the roof, for the right side.
const outline = (W, H, low = 0.34) => [[W * 0.93, low], [W, 0.78], [W, SILL], [W * 0.985, TOPW], [W * 0.95, HEAD + 0.08], [W * 0.82, H - 0.24], [W * 0.5, H - 0.06], [0, H]];

// plain: without straps to hold on to and with benches in place of single seats. far: only what can be seen
// from far away, with painted windows.
export function buildCar({ len, width, doors: n, look, end, plain = false, far = false }) {
  const b = new Build(), g = new Build();
  const W = width / 2, H = look.high, X = len / 2 - 0.16;
  const low = look.low ?? 0.34; // lower edge of the body
  const line = outline(W, H, look.low);
  const nose = end ? look.nose : 0;
  const x1 = X - nose + (end ? 0.16 : 0), x0 = -X;
  b.more = g.more = [0, 0, 0, 0];
  const doorXs = Array.from({ length: n }, (_, k) => (k - (n - 1) / 2) * (len / n));
  // Side by side: s is 1 for the right side, -1 for the left. Points are [x, y, z].
  const side = (s, pts) => b.face(s > 0 ? pts : [...pts].reverse());
  const onWall = (y) => { // how far out the wall is at a height
    for (let i = 1; i < line.length; i++) if (y <= line[i][1] + 1e-6) { const [za, ya] = line[i - 1], [zb, yb] = line[i]; return za + ((zb - za) * (y - ya)) / (yb - ya || 1); }
    return 0;
  };
  const wall = (s, xa, xb, ya, yb, out = 0) => side(s, [[xa, ya, s * (onWall(ya) + out)], [xb, ya, s * (onWall(ya) + out)], [xb, yb, s * (onWall(yb) + out)], [xa, yb, s * (onWall(yb) + out)]]);

  for (const s of [-1, 1]) {
    b.use(look.low ? look.body : 0x3d4247, KIND.paint, OUTSIDE);
    wall(s, x0, x1, low, 0.78);
    if (far) {
      b.use(look.body, KIND.paint, OUTSIDE);
      wall(s, x0, x1, 0.78, SILL);
      b.use(0x8a8f94, KIND.screen, { tint: 0 });
      b.more = [0, 0, 0, 1]; // windows that shine at night
      b.use(0x14181c, KIND.glass, OUTSIDE);
      wall(s, x0, x1, SILL, TOPW);
      b.more = [0, 0, 0, 0];
      b.use(look.body, KIND.paint, OUTSIDE);
      wall(s, x0, x1, TOPW, HEAD + 0.08);
      b.use(0xffffff, KIND.paint, { tint: 1, night: 0.12 });
      wall(s, x0, x1, 1.28, 1.52, 0.012);
    } else {
      // Panels between the doors
      const cuts = [x0, ...doorXs.flatMap((d) => [d - DOOR, d + DOOR]), x1];
      for (let i = 0; i < cuts.length; i += 2) {
        const [xa, xb] = [cuts[i], cuts[i + 1]];
        if (xb - xa < 0.05) continue;
        b.use(look.body, KIND.paint, OUTSIDE);
        wall(s, xa, xb, 0.78, SILL);
        wall(s, xa, xb, TOPW, HEAD + 0.08);
        b.use(0xffffff, KIND.paint, { tint: 1, night: 0.12 });
        wall(s, xa, xb, 1.28, 1.52, 0.006);
        // The black window band with panes in it
        const m = Math.max(1, Math.round((xb - xa - 0.3) / 1.9));
        const pane = (xb - xa - 0.24 - (m - 1) * 0.16) / m;
        let x = xa;
        b.use(look.mask, KIND.glass, OUTSIDE);
        const list = [];
        for (let k = 0; k < m; k++) {
          const p0 = xa + 0.12 + k * (pane + 0.16);
          if (pane < 0.35) continue;
          list.push([p0, p0 + pane]);
        }
        for (const [p0, p1] of list) {
          wall(s, x, p0, SILL, TOPW);
          wall(s, p0, p1, SILL, SILL + 0.07);
          wall(s, p0, p1, TOPW - 0.08, TOPW);
          x = p1;
        }
        wall(s, x, xb, SILL, TOPW);
        // Inside of the wall
        const iw = W - 0.13;
        const inner = (p, q, ya, yb, za = iw, zb = iw) => side(-s, [[p, ya, s * za], [q, ya, s * za], [q, yb, s * zb], [p, yb, s * zb]]);
        b.use(0xd4d8da, KIND.plain, INSIDE);
        inner(xa, xb, DECK, SILL + 0.05);
        inner(xa, xb, TOPW - 0.06, 2.86);
        x = xa;
        for (const [p0, p1] of list) {
          inner(x, p0, SILL + 0.05, TOPW - 0.06);
          x = p1;
          g.use(0x9ab4ba, KIND.glass, { glow: 0.02 });
          const zo = onWall(2.2) - 0.03;
          g.face([[p0, SILL + 0.07, s * zo], [p1, SILL + 0.07, s * zo], [p1, TOPW - 0.08, s * zo], [p0, TOPW - 0.08, s * zo]]);
        }
        inner(x, xb, SILL + 0.05, TOPW - 0.06);
        b.use(0xeef0f0, KIND.plain, INSIDE);
        inner(xa, xb, 2.86, CEIL, iw, iw - 0.34);
        // Door posts
        b.use(0xb9bfc3, KIND.plain, INSIDE);
        for (const [q, k] of [[xa, -1], [xb, 1]]) {
          if (Math.abs(q - x0) < 0.01 || Math.abs(q - x1) < 0.01) continue;
          const f = [[q, DECK, s * iw], [q, DECK, s * W], [q, HEAD, s * onWall(HEAD)], [q, HEAD, s * iw]];
          b.face((k > 0) === (s > 0) ? f.reverse() : f);
        }
        (plain ? bench : seats)(b, look, xa, xb, s, iw, xa > x0 + 0.01, xb < x1 - 0.01);
      }
      for (const d of doorXs) {
        // Above and below the doorway
        b.use(look.body, KIND.paint, OUTSIDE);
        wall(s, d - DOOR, d + DOOR, 0.78, DECK - 0.02);
        wall(s, d - DOOR, d + DOOR, HEAD, HEAD + 0.08);
        b.use(0xc9ced1, KIND.steel, INSIDE).face([[d - DOOR, DECK, s * (W - 0.14)], [d + DOOR, DECK, s * (W - 0.14)], [d + DOOR, DECK, s * W], [d - DOOR, DECK, s * W]].reverse().slice(0, 4));
        const iw = W - 0.13;
        b.use(0xe3e6e6, KIND.plain, INSIDE);
        side(-s, [[d - DOOR, HEAD - 0.1, s * iw], [d + DOOR, HEAD - 0.1, s * iw], [d + DOOR, CEIL, s * (iw - 0.34)], [d - DOOR, CEIL, s * (iw - 0.34)]]);
        // A line map above the door
        b.use(0xffffff, KIND.paint, { tint: 1, lit: 0.6 });
        side(-s, [[d - 0.6, HEAD + 0.02, s * (iw - 0.155)], [d + 0.6, HEAD + 0.02, s * (iw - 0.155)], [d + 0.6, HEAD + 0.07, s * (iw - 0.22)], [d - 0.6, HEAD + 0.07, s * (iw - 0.22)]]);
        // Two leaves that slide apart, in front of the wall
        for (const k of [-1, 1]) {
          b.more = g.more = [k * 0.68, s, 0, 0];
          const a = k < 0 ? d - DOOR : d + 0.004, c = k < 0 ? d - 0.004 : d + DOOR;
          const o = 0.02;
          b.use(look.body, KIND.paint, OUTSIDE);
          wall(s, a, c, DECK - 0.05, SILL - 0.05, o);
          b.use(0xffffff, KIND.paint, { tint: 1, night: 0.12 });
          wall(s, a, c, 1.28, 1.52, o + 0.006);
          b.use(look.mask, KIND.glass, OUTSIDE);
          wall(s, a, a + 0.1, SILL - 0.05, HEAD, o);
          wall(s, c - 0.1, c, SILL - 0.05, HEAD, o);
          wall(s, a + 0.1, c - 0.1, TOPW, HEAD, o);
          wall(s, a + 0.1, c - 0.1, SILL - 0.05, SILL + 0.02, o);
          b.use(0xc2c8cb, KIND.steel, INSIDE);
          const back = (p, q, ya, yb) => side(-s, [[p, ya, s * (W - 0.05)], [q, ya, s * (W - 0.05)], [q, yb, s * (W - 0.06)], [p, yb, s * (W - 0.06)]]);
          back(a, c, DECK, SILL + 0.02);
          back(a, c, TOPW, HEAD);
          back(a, a + 0.1, SILL + 0.02, TOPW);
          back(c - 0.1, c, SILL + 0.02, TOPW);
          const zo = onWall(2.2);
          g.use(0x9ab4ba, KIND.glass, { glow: 0.02 }).face([[a + 0.1, SILL + 0.02, s * zo], [c - 0.1, SILL + 0.02, s * zo], [c - 0.1, TOPW, s * zo], [a + 0.1, TOPW, s * zo]]);
        }
        b.more = g.more = [0, 0, 0, 0];
        // Poles beside the doorway, and one in the middle
        b.use(0xc9ced2, KIND.steel, INSIDE);
        for (const k of [-1, 1]) b.tube([d + k * (DOOR + 0.08), DECK, s * (W - 0.6)], [d + k * (DOOR + 0.08), CEIL - 0.02, s * (W - 0.6)], 0.018, 0.018, plain ? 3 : 6, false);
      }
      b.use(0xc9ced2, KIND.steel, INSIDE);
      b.tube([x0 + 0.5, 2.92, s * 0.52], [x1 - 0.3, 2.92, s * 0.52], 0.016, 0.016, plain ? 3 : 5, false);
      if (!plain) for (let x = x0 + 0.9; x < x1 - 0.5; x += 0.55) {
        // A strap with a triangle to hold on to
        const z = s * 0.52;
        b.use(0x33383d, KIND.cloth, INSIDE).box(x - 0.011, x + 0.011, 2.775, 2.93, z - 0.002, z + 0.002, 'xXzZ');
        b.use(0xd9a92c, KIND.paint, INSIDE);
        for (const k of [-1, 1]) b.beam([x + k * 0.006, 2.782, z], [x + k * 0.05, 2.7, z], 0.011);
        b.beam([x - 0.054, 2.7, z], [x + 0.054, 2.7, z], 0.013);
      }
    }
    // Roof
    b.use(far ? 0xb4babd : 0xb9bfc2, KIND.paint, OUTSIDE);
    for (let i = 4; i < line.length - 1; i++) {
      const [za, ya] = line[i], [zb, yb] = line[i + 1];
      side(s, [[x0, ya, s * za], [x1, ya, s * za], [x1, yb, s * zb], [x0, yb, s * zb]]);
    }
  }

  // Under the floor and on the roof
  b.use(0x2a2d30, KIND.plain);
  b.box(x0 + 0.6, X - 0.6, 0.36, 0.42, -W * 0.92, W * 0.92, 'y');
  if (look.low) {
    // The inner sides of the skirts, and tyres that hold the beam from both sides.
    for (const k of [-1, 1]) {
      const zi = k * (W * 0.93 - 0.3), zo = k * W * 0.93;
      b.use(0x23272a, KIND.plain);
      b.box(x0, x1, low, 0.4, Math.min(zi, zo), Math.max(zi, zo), k > 0 ? 'z' : 'Z');
      b.use(0x3d4247, KIND.paint).box(x0, x1, low, low + 0.01, Math.min(zi, zo), Math.max(zi, zo), 'y');
      if (!far) for (const x of [-len * 0.3, len * 0.3]) for (const q of [-0.5, 0.5]) b.use(0x15171a, KIND.plain).tube([x + q, -0.72, k * 0.63], [x + q, -0.42, k * 0.63], 0.22, 0.22, plain ? 7 : 12);
    }
  } else for (const k of [-1, 1]) {
    const x = k * len * 0.34;
    b.box(x - 1.25, x + 1.25, 0.12, 0.6, -W * 0.72, W * 0.72, 'xXzZy');
    if (!far) for (const q of [-0.9, 0.9]) for (const z of [-0.75, 0.75]) b.tube([x + q, 0.4, z - 0.05], [x + q, 0.4, z + 0.05], 0.4, 0.4, plain ? 8 : 14);
  }
  b.use(0xa2a9ad, KIND.paint);
  for (const k of [-0.27, 0.27]) b.box(k * len - 1.6, k * len + 1.6, H - 0.1, H + 0.14, -0.82, 0.82, 'xXYzZ');
  if (!far) {
    // Floor, ceiling, lamps
    b.use(look.floor, KIND.cloth, INSIDE).box(x0, x1 + nose * 0.55, DECK - 0.02, DECK, -W + 0.13, W - 0.13, 'Y');
    b.use(0xe9ebeb, KIND.plain, INSIDE).box(x0, x1, CEIL, CEIL + 0.01, -(W - 0.47), W - 0.47, 'y');
    b.use(0xfff8ea, 0, { glow: 0.85 });
    for (const z of [-0.42, 0.42]) b.box(x0 + 0.3, x1 - 0.2, CEIL - 0.012, CEIL, z - 0.07, z + 0.07, 'y');
  }
  // Ends
  gangway(b, x0, -1, W, H, line, far);
  if (end) front(b, look, x1, X + 0.16, W, H, line, far, plain);
  else gangway(b, X, 1, W, H, line, far);
  return { solid: b.data(), glass: far ? null : g.data() };
}

// A moulded seat: distance from the wall and height above the floor, from the top of the back
// over the hollow to the rounded front edge.
const SEAT = [[0.035, 0.90], [0.05, 0.72], [0.085, 0.54], [0.135, 0.455], [0.215, 0.428], [0.35, 0.432], [0.43, 0.442], [0.468, 0.428], [0.482, 0.392], [0.47, 0.352]];
const SEAT_UP = SEAT.map(([d, y], i) => {
  const [a, b] = [SEAT[Math.max(0, i - 1)], SEAT[Math.min(SEAT.length - 1, i + 1)]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; // away from the wall, up
});

// How many seats fit between two doors, and how wide each is.
function row(xa, xb) {
  const l = xb - xa - 0.24, n = l < 0.9 ? 0 : Math.max(1, Math.floor(l / 0.46));
  return { n, w: l / n };
}

// The doors of a car, and where the parts between them begin and end: [from, to, from, to, ...], measured along it.
// end: the first or last car, with its nose at +x.
export function layoutOf(line, end) {
  const len = line.carLen, n = DOORWAYS[line.id];
  const doors = Array.from({ length: n }, (_, k) => (k - (n - 1) / 2) * (len / n));
  return { doors, cuts: [0.16 - len / 2, ...doors.flatMap((d) => [d - DOOR, d + DOOR]), len / 2 - (end ? LOOKS[line.family].nose : 0.16)] };
}

// The middles of all seats on one side of such a car.
export function seatsOf(line, end) {
  const { cuts } = layoutOf(line, end), all = [];
  for (let i = 0; i < cuts.length; i += 2) {
    const { n, w } = row(cuts[i], cuts[i + 1]);
    for (let k = 0; k < n; k++) all.push(cuts[i] + 0.12 + (k + 0.5) * w);
  }
  return all;
}

function seats(b, look, xa, xb, s, iw, screenA, screenB) {
  const { n, w } = row(xa, xb);
  if (!n) return;
  for (let i = 0; i < n; i++) {
    const x = xa + 0.12 + i * w;
    b.use(i % 4 === 3 ? look.seat2 : look.seat, KIND.paint, INSIDE);
    // The sides of a seat stand up a little.
    const across = [[x + 0.01, 0.016, -0.35], [x + 0.06, 0, -0.1], [x + w - 0.06, 0, 0.1], [x + w - 0.01, 0.016, 0.35]];
    for (let c = 1; c < across.length; c++) {
      const [p, q] = [across[c - 1], across[c]];
      for (let k = 1; k < SEAT.length; k++) {
        const at = ([px, lift], j) => [px, DECK + SEAT[j][1] + SEAT_UP[j][1] * lift, s * (iw - SEAT[j][0] - SEAT_UP[j][0] * lift)];
        const up = ([, , lean], j) => { const m = Math.hypot(1, lean); return [-lean / m, SEAT_UP[j][1] / m, (-s * SEAT_UP[j][0]) / m]; };
        const f = [at(p, k - 1), at(q, k - 1), at(q, k), at(p, k)], d = [up(p, k - 1), up(q, k - 1), up(q, k), up(p, k)];
        if (s > 0) b.face(f, d);
        else b.face(f.reverse(), d.reverse());
      }
    }
  }
  b.use(0x9aa1a6, KIND.steel, INSIDE).box(xa + 0.12, xb - 0.12, DECK, DECK + 0.36, s * (iw - 0.3), s * (iw - 0.3) + 0.01, s > 0 ? 'z' : 'Z');
  b.use(0x8d959b, KIND.steel, INSIDE).box(xa + 0.1, xb - 0.1, DECK + 0.335, DECK + 0.36, s * (iw - 0.46), s * iw, 'yY');
  // Small screens at the ends of a bench
  b.use(0xd9dddf, KIND.steel, INSIDE);
  for (const [q, on] of [[xa + 0.06, screenA], [xb - 0.06, screenB]]) if (on) b.box(q - 0.012, q + 0.012, DECK + 0.25, DECK + 1.35, s * (iw - 0.5), s * iw, s > 0 ? 'xXzY' : 'xXZY');
}

// The same place taken by one long seat.
function bench(b, look, xa, xb, s, iw) {
  if (!row(xa, xb).n) return;
  const at = ([out, up], x) => [x, DECK + up, s * (iw - out)];
  b.use(look.seat, KIND.paint, INSIDE);
  const line = [SEAT[0], SEAT[3], SEAT[7], SEAT[9]];
  for (let k = 1; k < line.length; k++) {
    const f = [at(line[k - 1], xa + 0.12), at(line[k - 1], xb - 0.12), at(line[k], xb - 0.12), at(line[k], xa + 0.12)];
    b.face(s > 0 ? f : f.reverse());
  }
  b.use(0x9aa1a6, KIND.steel, INSIDE).box(xa + 0.12, xb - 0.12, DECK, DECK + 0.36, s * (iw - 0.3), s * (iw - 0.3) + 0.01, s > 0 ? 'z' : 'Z');
}

// The end of a car that joins the next one: a wall with an opening and dark folds around it.
function gangway(b, x, k, W, H, line, far) {
  const out = (pts) => b.face(k > 0 ? pts : [...pts].reverse());
  b.use(0x33383c, KIND.plain);
  const w = 0.66, top = DECK + 2.02;
  const ring = [...line.map(([z, y]) => [z, y])];
  if (far) {
    out([...ring.map(([z, y]) => [x, y, -z]).reverse(), ...ring.map(([z, y]) => [x, y, z])].reverse().filter((_, i, a) => i !== a.length));
    return;
  }
  for (const s of [-1, 1]) {
    const pts = [[x, ring[0][1], s * w], ...ring.slice(0, -1).map(([z, y]) => [x, y, s * z]), [x, H - 0.03, s * w]];
    b.face((k > 0) === (s > 0) ? [...pts].reverse() : pts);
    // inner side
    b.use(0xd4d8da, KIND.plain, INSIDE);
    const f = [[x - k * 0.02, DECK, s * w], [x - k * 0.02, DECK, s * (W - 0.13)], [x - k * 0.02, CEIL, s * (W - 0.13)], [x - k * 0.02, CEIL, s * w]];
    b.face((k > 0) === (s > 0) ? f : f.reverse());
    b.use(0x24282b, KIND.louver, { lit: 0.4 });
    const g = [[x - k * 0.02, DECK, s * w], [x + k * 0.2, DECK, s * w], [x + k * 0.2, top, s * w], [x - k * 0.02, top, s * w]];
    b.face((k > 0) === (s > 0) ? g.reverse() : g);
    b.face([...g]);
    b.use(0x33383c, KIND.plain);
  }
  out([[x, top, w], [x, top, -w], [x, H - 0.03, -w], [x, H - 0.03, w]]);
  b.use(0xd4d8da, KIND.plain, INSIDE);
  const f = [[x - k * 0.02, top, -w], [x - k * 0.02, top, w], [x - k * 0.02, CEIL, w], [x - k * 0.02, CEIL, -w]];
  b.face(k > 0 ? f.reverse() : f);
  b.use(0x3a3f44, KIND.ribs, { lit: 0.4 }).box(Math.min(x, x + k * 0.2), Math.max(x, x + k * 0.2), DECK - 0.01, DECK, -w, w, 'Y');
  b.use(0x24282b, KIND.plain, { lit: 0.3 }).box(Math.min(x, x + k * 0.2), Math.max(x, x + k * 0.2), top, top + 0.01, -w, w, 'y');
  // Folds around the outside
  b.use(0x17191b, KIND.louver);
  b.box(Math.min(x, x + k * 0.2), Math.max(x, x + k * 0.2), 0.8, H - 0.35, -W * 0.8, W * 0.8, 'zZY');
}

// The rounded nose with the big black window.
function front(b, look, xa, xb, W, H, line, far, plain) {
  const l = xb - xa;
  const N = far ? 2 : plain ? 3 : 5;
  const full = [...line.slice(0, -1).map(([z, y]) => [y, -z]), [H, 0], ...line.slice(0, -1).reverse().map(([z, y]) => [y, z])];
  const ring = (t) => {
    const w = 1 - 0.2 * t ** 2.2, roof = 1 - 0.13 * t ** 2.4;
    return full.map(([y, z]) => {
      const up = y > 2 ? 2 + (y - 2) * (roof - (1 - roof) * 0.9) : y;
      // The nose is longest a little above the floor and leans back above it.
      const lean = l * (t - Math.max(0, up - 1.3) * 0.17 * t ** 1.5 - Math.max(0, 0.9 - up) * 0.22 * t);
      return [xa + lean, up, z * w];
    });
  };
  const rings = Array.from({ length: N + 1 }, (_, i) => ring(i / N));
  const M = full.length;
  for (let r = 1; r <= N; r++) {
    for (let i = 0; i < M - 1; i++) {
      const y = (full[i][0] + full[i + 1][0]) / 2;
      const roofish = y > HEAD;
      if (y < 0.78) b.use(look.low ? look.body : 0x3d4247, KIND.paint, OUTSIDE);
      else if (y > SILL && y < HEAD + 0.05) b.use(look.mask, KIND.glass, OUTSIDE);
      else b.use(roofish ? (r > N * 0.55 ? look.mask : 0xb9bfc2) : look.body, roofish && r > N * 0.55 ? KIND.glass : KIND.paint, OUTSIDE);
      const q = [rings[r - 1][i], rings[r - 1][i + 1], rings[r][i + 1], rings[r][i]];
      b.face(q);
    }
  }
  // The face: body colour below, window above. From inside you look straight through it.
  const last = rings[N];
  const at = (y) => {
    for (let i = 1; i < M / 2; i++) if (last[i][1] >= y) { const p = last[i - 1], q = last[i], t = (y - p[1]) / (q[1] - p[1] || 1); return [p[0] + (q[0] - p[0]) * t, y, Math.abs(p[2] + (q[2] - p[2]) * t)]; }
    return last[Math.floor(M / 2)];
  };
  const rows = [...(look.low ? [look.low, 0] : [0.34]), 0.78, 1.28, 1.52, 1.62, 2.1, 2.55, 2.9, 3.1, Math.max(...last.map((p) => p[1]))];
  for (let i = 1; i < rows.length; i++) {
    const p = at(rows[i - 1]), q = at(rows[i]);
    const y = (rows[i - 1] + rows[i]) / 2;
    if (y < 0.78) b.use(look.low ? (y < 0 ? 0x23272a : look.body) : 0x3d4247, KIND.paint, OUTSIDE);
    else if (y > 1.28 && y < 1.52) b.use(0xffffff, KIND.paint, { tint: 1, night: 0.12 });
    else if (y < 1.62) b.use(look.body, KIND.paint, OUTSIDE);
    else b.use(look.mask, KIND.glass, OUTSIDE);
    const zq = i === rows.length - 1 ? 0.05 : q[2];
    b.face([[p[0], p[1], p[2]], [p[0], p[1], -p[2]], [q[0], q[1], -zq], [q[0], q[1], zq]]);
  }
  // Head lamps (white in front, red at the back) and the orange destination display
  const y = 1.06, p = at(y);
  for (const s of [-1, 1]) {
    b.more = [0, 0, 1, 0];
    b.use(0xffffff, 0, { glow: 1 });
    const z = s * (p[2] - 0.34);
    b.face([[p[0] + 0.03, y - 0.09, z + 0.22], [p[0] + 0.03, y - 0.09, z - 0.22], [p[0] + 0.03, y + 0.09, z - 0.2], [p[0] + 0.03, y + 0.09, z + 0.2]]);
  }
  b.more = [0, 0, 0, 0];
  const d = at(2.72);
  b.use(0xff9d24, 0, { glow: 0.5 }).face([[d[0] + 0.05, 2.66, 0.42], [d[0] + 0.05, 2.66, -0.42], [d[0] + 0.03, 2.8, -0.42], [d[0] + 0.03, 2.8, 0.42]]);
  if (!far) {
    // A little desk below the front window, and the inner walls beside it.
    b.use(0x2b3035, KIND.plain, INSIDE);
    b.box(xa + l * 0.42, xa + l * 0.62, DECK, DECK + 0.62, -W * 0.8, W * 0.8, 'xY');
    for (const s of [-1, 1]) {
      b.use(0xd4d8da, KIND.plain, INSIDE);
      const f = [[xa, DECK, s * (W - 0.13)], [xa + l * 0.62, DECK, s * (W - 0.32)], [xa + l * 0.62, SILL - 0.1, s * (W - 0.32)], [xa, SILL, s * (W - 0.13)]];
      b.face(s > 0 ? f.reverse() : f);
      const c = [[xa, CEIL, 0], [xa + l * 0.5, CEIL - 0.22, 0], [xa + l * 0.5, CEIL - 0.3, s * (W - 0.6)], [xa, CEIL, s * (W - 0.47)]];
      b.use(0xe9ebeb, KIND.plain, INSIDE).face(s > 0 ? c : c.reverse());
    }
  }
}
