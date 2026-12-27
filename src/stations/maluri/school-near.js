// SMK Yaacob Latiff, what is seen close by: the low coral fence with the gate and its blue name, the guardhouse at the corner, the covered walkway of grey
// zinc along Lorong Peel, the flagpole and two palms. Looked at on 25 December 2026, Street View of May 2024 (Lorong Peel at the south corner, and in front
// of the first block): the coral fence has a panel of pale blue-grey balusters and ends in a pillar of dark red brick with a blue sign; the guardhouse is a
// white box with a window and a flat roof, outside the fence at the corner; the walkway has a corrugated roof that falls to the street on slim grey poles,
// every 4.5 m, in front of the high mustard wall. The sizes are by eye.

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat, front } from '../../world/fronts.js';
import { board, standing } from '../parts.js';
import { A, BRICK, CORAL, D, FENCE, GATE, WALL } from './school-data.js';

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

export const boards = {
  // The blue sign on the pillar of the gate: three lines.
  schoolGate: { w: 200, h: 380, paint(g, w, h) {
    g.fillStyle = '#1f4e9c';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f2f2ee';
    g.lineWidth = 5;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    [['SMK', 0.24, 800, 96], ['Yaacob', 0.5, 700, 52], ['Latiff', 0.72, 700, 52]].forEach(([text, y, weight, size]) => {
      g.font = `${weight} ${size}px ${FONT}`;
      while (g.measureText(text).width > w - 34 && size > 16) g.font = `${weight} ${(size -= 2)}px ${FONT}`;
      g.fillText(text, w / 2, h * y);
    });
    g.fillStyle = '#f2c230';
    g.fillRect(w * 0.2, h * 0.86, w * 0.6, 6);
  } },
  // The flag of Malaysia: 14 stripes, a blue corner with a crescent and a star of 14 points.
  schoolFlag: { w: 280, h: 140, paint(g, w, h) {
    for (let i = 0; i < 14; i++) {
      g.fillStyle = i % 2 ? '#f6f6f2' : '#cc0001';
      g.fillRect(0, (h * i) / 14, w, h / 14 + 1);
    }
    g.fillStyle = '#010066';
    g.fillRect(0, 0, w / 2, (h * 8) / 14);
    const cx = w * 0.2, cy = (h * 4) / 14, r = h * 0.2;
    g.fillStyle = '#ffcc00';
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#010066';
    g.beginPath();
    g.arc(cx + r * 0.28, cy, r * 0.8, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffcc00';
    g.beginPath();
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 - Math.PI / 2, k = i % 2 ? r * 0.38 : r * 0.82;
      g.lineTo(cx + r * 1.05 + Math.cos(a) * k, cy + Math.sin(a) * k);
    }
    g.fill();
  } },
};

const GREY = 0x9aa0a4;

export function* schoolNear(t) {
  walkway(t);
  yield;
  gate(t);
  yield;
  corner(t);
  flagpole(t, 1668.5, 3383, 0.5);
  yield;
  palm(t, 1662.8, 3379.5, 0.3);
  if (!t.plain) palm(t, 1664.5, 3366.5, 1.7);
}

// A pillar of dark red brick on the line of the fence, s metres from A, with a flat cap.
function pillar(t, s, high = 1.7) {
  const w = front(A, D), [x, , z] = w.at(s, 0, 0);
  standing(t, x, t.ground(x, z), z, Math.atan2(w.along[2], w.along[0]), (o) => {
    o.b.use(BRICK, KIND.paint, { night: 0.35 }).box(-0.28, 0.28, -0.1, high, -0.28, 0.28, 'xXzZY');
    if (!t.plain) o.b.use(0xd9d6cf, KIND.paint, { night: 0.5 }).box(-0.36, 0.36, high, high + 0.1, -0.36, 0.36);
    o.wall(-0.3, -0.3, 0.3, -0.3, -0.5, high + 0.1);
    o.wall(0.3, -0.3, 0.3, 0.3, -0.5, high + 0.1);
    o.wall(0.3, 0.3, -0.3, 0.3, -0.5, high + 0.1);
    o.wall(-0.3, 0.3, -0.3, -0.3, -0.5, high + 0.1);
  });
}

// The coral fence at the gate, the gate pillars, the two leaves of the gate swung open, and the blue name on the pillar.
function gate(t) {
  const { b, plain } = t, w = front(A, D), street = w.out.map((v) => -v), ground = (s, o = 0) => { const [x, , z] = w.at(s, 0, o); return t.ground(x, z); };
  const [g0, g1] = GATE;
  // The low fence, from both faces: coral wall, a panel of pale baluster, a rail.
  for (const [s0, s1] of [[FENCE[0][0], g0], [g1, FENCE[0][1]]]) {
    const at = (s, h, o = 0) => { const [x, , z] = w.at(s, 0, o); return [x, ground(s, o) + h, z]; };
    for (const [o, dir] of plain ? [[-0.1, street]] : [[-0.1, street], [0.1, w.out]]) {
      b.use(CORAL, KIND.paint, { night: 0.35 });
      flat(b, [at(s0, 0, o), at(s1, 0, o), at(s1, 0.95, o), at(s0, 0.95, o)], dir);
      if (plain) continue;
      flat(b, [at(s0, 1.45, o), at(s1, 1.45, o), at(s1, 1.6, o), at(s0, 1.6, o)], dir);
      b.use(0xc9d6e0, KIND.louver, { night: 0.35 });
      if (!plain) flat(b, [at(s0, 0.95, o), at(s1, 0.95, o), at(s1, 1.45, o), at(s0, 1.45, o)], dir, [[0.95, s0], [0.95, s1], [1.45, s1], [1.45, s0]]);
    }
    if (!plain) {
      b.use(CORAL, KIND.paint, { night: 0.35 });
      flat(b, [at(s0, 1.6, -0.1), at(s1, 1.6, -0.1), at(s1, 1.6, 0.1), at(s0, 1.6, 0.1)], UP);
    }
    const [x0, , z0] = w.at(s0, 0, 0), [x1, , z1] = w.at(s1, 0, 0);
    t.wall(x0, z0, x1, z1, ground(s0) - 0.5, ground(s0) + 1.6);
  }
  for (const [s, high] of [[FENCE[0][0], 1.7], [g0, 2.3], [g1, 2.3], [FENCE[0][1], 1.9]]) if (!plain || s === g0 || s === g1) pillar(t, s, high);
  // The leaves, open, standing inside at right angles to the fence: dark rails and bars of steel (not on weak devices).
  if (!plain) {
    const mid = (g0 + g1) / 2, [x, , z] = w.at(mid, 0, 0);
    standing(t, x, ground(mid), z, Math.atan2(w.out[2], w.out[0]), (o) => {
      for (const k of [-1, 1]) {
        const z0 = k * 2.62, z1 = z0 + 0.05;
        o.b.use(0x2e3236, KIND.paint, { night: 0.2 });
        o.b.box(0.35, 3.25, 0.15, 0.3, z0, z1, 'zZY');
        o.b.box(0.35, 3.25, 1.7, 1.85, z0, z1, 'zZY');
        o.b.use(0x5d6368, KIND.louver, { night: 0.25 });
        flat(o.b, [[0.35, 0.3, z0 - 0.005], [3.25, 0.3, z0 - 0.005], [3.25, 1.7, z0 - 0.005], [0.35, 1.7, z0 - 0.005]], [0, 0, -1], [[0.3, 0.35], [0.3, 3.25], [1.7, 3.25], [1.7, 0.35]]);
        flat(o.b, [[3.25, 0.3, z1 + 0.005], [0.35, 0.3, z1 + 0.005], [0.35, 1.7, z1 + 0.005], [3.25, 1.7, z1 + 0.005]], [0, 0, 1], [[0.3, 3.25], [0.3, 0.35], [1.7, 0.35], [1.7, 3.25]]);
      }
    });
  }
  // The sign on the street face of the right pillar (the one towards D), read from the street: its left is towards A.
  const s = g1, at = (a, h) => { const [px, , pz] = w.at(s + a, 0, -0.31); return [px, ground(s) + h, pz]; };
  board(t, 'schoolGate', [at(-0.39, 0.5), at(0.39, 0.5), at(0.39, 1.98), at(-0.39, 1.98)]);
}

// A long roof of grey zinc over the pavement, in front of the high wall: it falls from the wall to a row of slim poles every 4.5 m.
function walkway(t) {
  const { b, plain } = t, w = front(A, D), at = (s, h, o) => { const [x, , z] = w.at(s, 0, o); return [x, t.ground(x, z) + h, z]; };
  const WALL_SIDE = -0.12, POLES = -2.5, HIGH = 2.55, LOW = 2.15;
  for (const [s0, s1] of WALL) {
    const n = Math.max(1, Math.round((s1 - s0) / (plain ? 27 : 4.5))), step = (s1 - s0) / n;
    for (let k = 0; k < n; k++) {
      const a = s0 + k * step, c = a + step;
      b.use(GREY, KIND.ribs, { night: 0.1 });
      flat(b, [at(a, HIGH, WALL_SIDE), at(c, HIGH, WALL_SIDE), at(c, LOW, POLES), at(a, LOW, POLES)], UP, [[a, 0], [c, 0], [c, 2.4], [a, 2.4]]);
      if (!plain) {
        b.use(0xf1f2f0, 0, { night: 0.5, lit: 0.2 });
        flat(b, [at(a, HIGH - 0.05, WALL_SIDE), at(c, HIGH - 0.05, WALL_SIDE), at(c, LOW - 0.05, POLES), at(a, LOW - 0.05, POLES)], DOWN);
      }
    }
    b.use(0x6c7378, KIND.steel, { night: 0.4 });
    for (let k = 0; k <= n; k++) {
      const s = s0 + k * step, [x, y0, z] = at(s, -0.1, POLES), [, y1] = at(s, LOW - 0.05, POLES);
      b.tube([x, y0, z], [x, y1, z], 0.05, 0.05, 4, false);
      t.wall(x - 0.08, z, x + 0.08, z, y0 - 0.4, y1);
    }
  }
}

// The guardhouse outside the fence at the south corner: a white box with a flat roof, windows to the street and to the road, a door to the gate.
function corner(t) {
  const w = front(A, D), x = 1667.6, z = 3400.4;
  standing(t, x, t.ground(x, z), z, Math.atan2(w.along[2], w.along[0]), (o) => {
    const { b, g } = o;
    // x runs along the fence (towards D), z to the right: the street.
    b.use(0xf1efe8, KIND.paint, { night: 0.5, lit: 0.04 }).box(-1.0, 1.0, -0.1, 2.5, -0.9, 0.9, 'xXzZ');
    b.use(0xe3e5e5, KIND.paint, { night: 0.5 }).box(-1.25, 1.25, 2.5, 2.65, -1.15, 1.15);
    // The door in the end towards the gate, the windows (a dark frame, then glass) in the street side and in the end towards the road.
    b.use(0x4b3a30, KIND.paint, { night: 0.3 }).box(1.0, 1.02, 0, 2.05, -0.35, 0.35, 'X');
    b.use(0x555b61, KIND.paint, { night: 0.3 });
    flat(b, [[-0.6, 0.95, 0.912], [0.6, 0.95, 0.912], [0.6, 2.05, 0.912], [-0.6, 2.05, 0.912]], [0, 0, 1]);
    flat(b, [[-1.012, 0.95, 0.45], [-1.012, 0.95, -0.45], [-1.012, 2.05, -0.45], [-1.012, 2.05, 0.45]], [-1, 0, 0]);
    g.use(0x6f8ea0, KIND.glass, { glow: 0.05 });
    flat(g, [[-0.5, 1.05, 0.92], [0.5, 1.05, 0.92], [0.5, 1.95, 0.92], [-0.5, 1.95, 0.92]], [0, 0, 1]);
    flat(g, [[-1.02, 1.05, 0.35], [-1.02, 1.05, -0.35], [-1.02, 1.95, -0.35], [-1.02, 1.95, 0.35]], [-1, 0, 0]);
    o.wall(-1.0, -0.9, 1.0, -0.9, -0.5, 2.7);
    o.wall(1.0, -0.9, 1.0, 0.9, -0.5, 2.7);
    o.wall(1.0, 0.9, -1.0, 0.9, -0.5, 2.7);
    o.wall(-1.0, 0.9, -1.0, -0.9, -0.5, 2.7);
  });
}

// A flagpole of white steel with the flag of Malaysia, the flag towards the east.
function flagpole(t, x, z, turn) {
  const y = t.ground(x, z);
  standing(t, x, y, z, turn, (o) => {
    const { b } = o;
    b.use(0xe6e8e8, KIND.steel, { night: 0.5 }).tube([0, -0.2, 0], [0, 10.4, 0], 0.075, 0.05, t.plain ? 4 : 6, false);
    if (!t.plain) {
      b.use(0xf2c230, KIND.gold, { night: 0.5 }).tube([0, 10.4, 0], [0, 10.7, 0], 0.11, 0.11, 6, true);
      b.use(0x8e9296, KIND.concrete, { night: 0.3 }).box(-0.4, 0.4, -0.2, 0.25, -0.4, 0.4, 'xXzZY');
    }
    o.wall(-0.4, -0.4, 0.4, -0.4, -0.5, 1);
    o.wall(0.4, -0.4, 0.4, 0.4, -0.5, 1);
    o.wall(0.4, 0.4, -0.4, 0.4, -0.5, 1);
    o.wall(-0.4, 0.4, -0.4, -0.4, -0.5, 1);
    // Seen from the right of the frame the pole is on the left and the corner with the star at the top left; from the other side it is the other way round.
    board(o, 'schoolFlag', [[0.08, 8.4, 0.03], [2.68, 8.4, 0.03], [2.68, 9.75, 0.03], [0.08, 9.75, 0.03]]);
    board(o, 'schoolFlag', [[2.68, 8.4, -0.03], [0.08, 8.4, -0.03], [0.08, 9.75, -0.03], [2.68, 9.75, -0.03]]);
  });
}

// A coconut palm: a grey trunk that leans a little, and a crown of long fronds that arch up and then droop.
function palm(t, x, z, lean) {
  const { b, plain } = t, y = t.ground(x, z), top = [Math.cos(lean) * 0.8, 8.6, Math.sin(lean) * 0.8], at = (p) => [x + p[0], y + p[1], z + p[2]];
  b.use(0x8a7d6c, KIND.concrete, { night: 0.2 }).tube([x, y - 0.2, z], at(top), 0.26, 0.15, plain ? 4 : 6, false);
  t.wall(x - 0.3, z, x + 0.3, z, y - 0.5, y + 3);
  const fronds = plain ? 4 : 9;
  // How a frond goes out from the top of the trunk: [how far, how high, half width].
  const path = plain ? [[0.2, 0.1, 0.12], [2.4, 0.9, 0.5], [4.2, -0.9, 0]] : [[0.2, 0.1, 0.12], [1.5, 0.8, 0.42], [2.9, 0.75, 0.5], [4.2, -0.4, 0.3], [5, -1.7, 0]];
  b.use(0x3f7a2e, KIND.paint, { night: 0.2 });
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + lean * 2, c = [Math.cos(a), Math.sin(a)], side = [-c[1], c[0]];
    const p = ([r, h], k) => [x + top[0] + c[0] * r + side[0] * k, y + top[1] + h, z + top[2] + c[1] * r + side[1] * k];
    for (let j = 1; j < path.length; j++) {
      const [r0, h0, k0] = path[j - 1], [r1, h1, k1] = path[j];
      const q = k1 ? [p([r0, h0], -k0), p([r0, h0], k0), p([r1, h1], k1), p([r1, h1], -k1)] : [p([r0, h0], -k0), p([r0, h0], k0), p([r1, h1], 0)];
      flat(b, q, UP);
      flat(b, q, DOWN);
    }
  }
}
