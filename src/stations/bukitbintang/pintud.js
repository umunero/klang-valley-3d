// Pintu D of the MRT station Bukit Bintang, before Lot 10, as the owner's two photos show it (26 December 2026): one long house of dark glass. Its
// wide opening is in the long side and faces the mall. The floor lies higher than the pavement: people sit on its edge, and four steps lead up at
// its ends. The door of the lift is in the end towards Pavilion, and a ramp leads up to it, round a corner. A lower roof of glass on steel beams
// covers all that. Sizes are estimates from the photos, good to about half a metre. Photos of 2017 show the steps at the end towards the monorail too.
// The floor between it and the mall is in passage.js.
// Nothing here needs three.js. x runs down the stairs (towards the monorail), z to the right (towards the road), so Lot 10 is at z < 0.
// y = 0 is the high floor. The stairs and the escalator are there already, from -3.3 to 3.8, see `entrances` in transit/stations.js.

import { KIND } from '../../world/build.js';
import { mix } from '../../world/fronts.js';
import { LAMP, board, boardAcross } from '../parts.js';

const X0 = -13.5, X1 = 13.5, W = 2.1, SKIN = 2.28; // the end with the lift, the end towards the monorail, half the width inside and outside
const OPEN = [-7.7, -3.7], PORTAL = [-8.9, -2.6], HIGH = 2.5; // the opening, the grey metal round it
const FRONT = -3.8, FLOOR = [-8.2, -2.6], STEP = 0.32, STEPS = 4; // the high floor before it, and the steps at both its ends
const CANOPY = 3.35, ROOF = 5.3, REACH = -4.9; // the lower roof, the upper one, and how far the lower one reaches towards Lot 10
const LIFT = -10.9, DOOR = [-0.75, 0.5]; // the wall of the lift inside the house, and its door in the end
const RAMP = { foot: -13.7, turn: -18.6, end: -20.1, top: -15.8, z: [-3.8, -2.28, -0.76], back: 1.3 }; // two runs side by side, and the floor before the lift
const POST = [-14.2, -4.25];
const BLACK = 0x26282b, GREY = 0x8b8f92, STONE = 0x5b5e62, STEEL = 0xb4b9bb, PANE = 0x1f3335, FIN = 0x7d8c8c, WHITE = 0xe9ebea, STUDS = 0xb9bcbb;
const DARK = { glow: 0.55, tint: 0.35 }, half = RAMP.z[1];

// The way in, for the guide, is `mouth` of exit D in shared/stations.js. What stands around it, for the tests:
export const PLACE = { post: POST, x0: RAMP.end, x1: X1, z0: FRONT, z1: SKIN };

export function pintuD(t, { name, down }) {
  const { b, g, plain, high, wall, floor } = t, low = Math.min(...[X0, X1, RAMP.end].flatMap((x) => [high(x, FRONT), high(x, SKIN)])) - 0.3;
  const both = (z0, z1) => [Math.min(z0, z1), Math.max(z0, z1)];
  // A floor to walk on, seen from above: four corners [x, y, z].
  const walk = (p, color = STONE, kind = KIND.tile) => { b.use(color, kind, { night: 0.7, lit: 0.05 }).face(p); floor(p); };
  const flat = (x0, x1, z0, z1, y = 0) => walk([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]);
  const dots = (x0, x1, z0, z1, y) => b.use(STUDS, KIND.bumps, { night: 0.7 }).face([[x0, y(x0), z1], [x1, y(x1), z1], [x1, y(x1), z0], [x0, y(x0), z0]]);
  const rail = (a, c, { ends = true } = {}) => { // from a to c, each [x, y, z]: two bars on posts
    b.use(STEEL, KIND.steel, { night: 0.6 });
    for (const h of plain ? [0.95] : [0.55, 0.95]) b.beam([a[0], a[1] + h, a[2]], [c[0], c[1] + h, c[2]], 0.05);
    const n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[2] - a[2]) / 1.6));
    for (let i = ends ? 0 : 1; i <= n; i++) { const p = a.map((v, k) => mix(v, c[k], i / n)); b.beam(p, [p[0], p[1] + 0.95, p[2]], 0.06); }
  };

  // ---------- the floors ----------
  flat(X0, -3.4, -W, W);
  b.box(-5.41, -5.4, 0, 0.036, -W, W, 'x');
  b.face([[-5.4, 0.036, W], [-3.3, 0.036, W], [-3.3, 0.036, -W], [-5.4, 0.036, -W]]); // over the floor that is there already
  flat(...FLOOR, FRONT, -W);
  b.use(BLACK, KIND.tile, { night: 0.4 }).box(...FLOOR, low, -0.01, FRONT, -W, 'z');
  wall(FLOOR[0], FRONT, FLOOR[1], FRONT, low, 0); // too high to walk up
  for (const [x, to] of [[FLOOR[0], -1], [FLOOR[1], 1]]) {
    const end = x + to * STEPS * STEP, foot = high(end, -3) + 0.05, rise = -foot / STEPS;
    for (let i = 0; i < STEPS - 1; i++) {
      const p = x + to * i * STEP, q = p + to * STEP;
      b.use(STONE, KIND.tile, { night: 0.7 }).box(...both(p, q), low, -rise * (i + 1), FRONT + 0.3, -SKIN, to > 0 ? 'XY' : 'xY');
      b.use(STUDS, KIND.paint, { night: 0.7 }).box(...both(q - to * 0.05, q), -rise * (i + 1), -rise * (i + 1) + 0.006, FRONT + 0.3, -SKIN, 'Y');
    }
    b.use(STONE, KIND.tile, { night: 0.7 }).box(...both(x, x + to * 0.01), low, 0, FRONT + 0.3, -SKIN, to > 0 ? 'X' : 'x');
    const slope = [[x, 0, FRONT], [end, foot, FRONT], [end, foot, -W], [x, 0, -W]];
    floor(slope);
    // The low wall that people sit on goes on beside the steps.
    b.use(BLACK, KIND.tile, { night: 0.4 }).box(...both(x, end - to * 0.3), low, 0, FRONT, FRONT + 0.3);
    wall(x, FRONT, end - to * 0.3, FRONT, low, 0.6);
    wall(x, FRONT + 0.3, end - to * 0.3, FRONT + 0.3, low, 0.6);
    wall(end - to * 0.3, FRONT, end - to * 0.3, FRONT + 0.3, low, 0.6);
    dots(...both(x - to * 0.1, x - to * 0.5), FRONT + 0.4, -SKIN - 0.1, () => 0.012);
  }

  // ---------- the house ----------
  // Its long sides: black stone, dark glass above it, and fins of steel that lean.
  const side = (k, u, v, top = ROOF) => {
    const z = both(k * W, k * SKIN), n = Math.max(1, Math.round((v - u) / (plain ? 2.8 : 1.4)));
    b.use(BLACK, KIND.tile, { night: 0.4 }).box(u, v, low, 0.3, ...z);
    g.use(PANE, KIND.glass, DARK).face([[u, 0.3, k * SKIN], [v, 0.3, k * SKIN], [v, top, k * SKIN], [u, top, k * SKIN]]);
    b.use(FIN, KIND.steel, { night: 0.55 });
    for (let i = 0; i < n; i++) { const x = mix(u, v, (i + 0.2) / n); b.beam([x, 0.3, k * (SKIN - 0.05)], [Math.min(v, x + 0.45), top, k * (SKIN - 0.05)], 0.07, 0.16); }
    wall(u, k * W, v, k * W, low, ROOF);
    wall(u, k * SKIN, v, k * SKIN, low, ROOF);
  };
  side(1, X0, X1);
  side(-1, X0, PORTAL[0]);
  side(-1, PORTAL[1], X1);
  // Over the grey metal the glass goes on, up to the roof.
  g.use(PANE, KIND.glass, DARK).face([[PORTAL[0], CANOPY, -SKIN], [PORTAL[1], CANOPY, -SKIN], [PORTAL[1], ROOF, -SKIN], [PORTAL[0], ROOF, -SKIN]]);
  b.use(FIN, KIND.steel, { night: 0.55 });
  for (let i = 0; i <= 5; i++) { const x = mix(...PORTAL, i / 5); b.beam([x, CANOPY, -SKIN + 0.05], [x, ROOF, -SKIN + 0.05], 0.07, 0.16); }
  // The opening: metal in big plates, and the name of the station over it.
  b.use(GREY, KIND.panel, { night: 0.6, lit: 0.06 });
  for (const [u, v] of [[PORTAL[0], OPEN[0]], [OPEN[1], PORTAL[1]]]) {
    b.box(u, v, low, CANOPY, -SKIN - 0.3, -W + 0.1);
    for (const z of [-SKIN - 0.3, -W + 0.1]) wall(u, z, v, z, low, CANOPY);
  }
  for (const x of [...OPEN, ...PORTAL]) wall(x, -SKIN - 0.3, x, -W + 0.1, low, CANOPY);
  b.box(...OPEN, HIGH, CANOPY, -SKIN - 0.3, -W + 0.1);
  const sign = (h, y, z) => [[-5.7 + h, y, z], [-5.7 - h, y, z], [-5.7 - h, y + h / 3.98, z], [-5.7 + h, y + h / 3.98, z]];
  board(t, name, sign(1.95, HIGH + 0.18, -SKIN - 0.32));
  b.use(LAMP, 0, { glow: 0.95 }).beam([OPEN[0] + 0.2, HIGH - 0.03, -SKIN], [OPEN[1] - 0.2, HIGH - 0.03, -SKIN], 0.08, 0.04);
  // White plates at the foot of the glass across from the opening, adverts on the outside of the same wall, to the road. All are our own pictures.
  b.use(WHITE, KIND.panel, { night: 0.6, lit: 0.1 }).box(X0 + 2.7, -3.4, 0.05, 0.75, W - 0.06, W, 'z');
  // Through the opening one sees the back of such adverts, and a blue screen that hangs before them.
  if (!plain) {
    for (const [picture, h, x] of [['festive', 1.3, -8.4], ['bloom', 1.3, -5.7]]) board(t, picture, [[x + h, 0.8, W - 0.02], [x - h, 0.8, W - 0.02], [x - h, 4.3, W - 0.02], [x + h, 4.3, W - 0.02]]);
    b.use(0x1a1c1e, KIND.paint, { night: 0.4 }).box(-6.75, -5.35, 2.3, 2.85, 1.3, 1.38);
    b.beam([-6.05, 2.85, 1.34], [-6.05, ROOF - 0.2, 1.34], 0.05);
    b.use(0x1f55c4, KIND.paint, { glow: 0.5 }).box(-6.7, -5.4, 2.34, 2.81, 1.29, 1.3, 'z');
  }
  const z = SKIN + 0.05;
  for (const [picture, h, x] of [['festive', 1.3, -11.6], ['cube', 1.75, -8.4], ['bloom', 1.3, -5.2], ['cube', 1.75, -2], ['festive', 1.3, 1.2], ['bloom', 1.3, 4], ['cube', 1.75, 7.2], ['festive', 1.3, 10.4]]) {
    board(t, picture, [[x - h, 0.45, z], [x + h, 0.45, z], [x + h, 3.95, z], [x - h, 3.95, z]]);
  }
  // The end towards the monorail, and the wall behind the stairs that says where they lead.
  b.use(BLACK, KIND.tile, { night: 0.4 }).box(X1 - 0.18, X1, low, 0.3, -SKIN, SKIN);
  g.use(PANE, KIND.glass, DARK).face([[X1, 0.3, SKIN], [X1, 0.3, -SKIN], [X1, ROOF, -SKIN], [X1, ROOF, SKIN]]);
  wall(X1, -SKIN, X1, SKIN, low, ROOF);
  b.use(WHITE, KIND.panel, { night: 0.6, lit: 0.1 }).box(4.5, 4.64, 0.4, 3.1, -W, W, 'xXY');
  boardAcross(t, down, 4.488, 1.5, 0, 2.6, 0.72, -1);
  b.use(0x3a3b3f, KIND.stone, { night: 0.5 }).face([[4.5, 0.32, W], [X1, 0.32, W], [X1, 0.32, -W], [4.5, 0.32, -W]]);
  // The upper roof: glass on beams, with a pale edge.
  g.use(0x5d7780, KIND.glass, { glow: 0.3 }).face([[X0, ROOF, SKIN], [X1, ROOF, SKIN], [X1, ROOF, -SKIN], [X0, ROOF, -SKIN]]);
  b.use(STEEL, KIND.steel, { night: 0.55 });
  for (let i = 0, n = plain ? 7 : 14; i <= n; i++) { const x = mix(X0 + 0.1, X1 - 0.1, i / n); b.beam([x, ROOF - 0.12, -SKIN], [x, ROOF - 0.12, SKIN], 0.1, 0.22); }
  b.use(0xc9ced0, KIND.steel, { night: 0.6 });
  for (const k of [-1, 1]) b.box(X0 - 0.12, X1 + 0.12, ROOF - 0.05, ROOF + 0.16, ...both(k * SKIN, k * (SKIN + 0.12)));
  for (const x of [X0 - 0.12, X1]) b.box(x, x + 0.12, ROOF - 0.05, ROOF + 0.16, -SKIN, SKIN);
  b.use(LAMP, 0, { glow: 0.95 });
  for (const w of plain ? [0] : [-1.2, 1.2]) b.beam([LIFT + 0.4, ROOF - 0.28, w], [4, ROOF - 0.28, w], 0.09, 0.05);

  // ---------- the lift ----------
  // Its steel wall inside the house, and the end of the house with its door.
  b.use(GREY, KIND.steel, { night: 0.6, lit: 0.06 }).box(LIFT, LIFT + 0.12, 0, CANOPY, -W, W, 'XY');
  wall(LIFT + 0.12, -W, LIFT + 0.12, W, low, ROOF);
  b.box(X0, X0 + 0.15, low, CANOPY, -1.45, 1.2, 'xYzZ');
  for (const [z0, z1] of [[-SKIN, -1.45], [1.2, SKIN]]) {
    b.use(BLACK, KIND.tile, { night: 0.4 }).box(X0, X0 + 0.15, low, 0.3, z0, z1, 'xY');
    g.use(PANE, KIND.glass, DARK).face([[X0, 0.3, z0], [X0, 0.3, z1], [X0, ROOF, z1], [X0, ROOF, z0]]);
  }
  g.face([[X0, CANOPY, -1.45], [X0, CANOPY, 1.2], [X0, ROOF, 1.2], [X0, ROOF, -1.45]]);
  wall(X0, -SKIN, X0, SKIN, low, ROOF);
  const mid = (DOOR[0] + DOOR[1]) / 2;
  b.use(0x3c4043, KIND.steel, { night: 0.5 }).box(X0 - 0.03, X0, 0, 2.25, DOOR[0] - 0.1, DOOR[1] + 0.1, 'xYzZ');
  b.use(0xaab0b3, KIND.steel, { night: 0.7, lit: 0.08 });
  for (const [z0, z1] of [[DOOR[0], mid - 0.008], [mid + 0.008, DOOR[1]]]) b.box(X0 - 0.045, X0 - 0.03, 0.02, 2.15, z0, z1, 'x');
  boardAcross(t, 'streetLift', X0 - 0.05, 2.42, mid, 1.5, 0.42, -1);

  // ---------- the ramp ----------
  const { foot, turn, end, top, z: [za, , zc], back } = RAMP, y0 = high(foot, -3) + 0.05, ym = y0 / 2, up = (x) => mix(y0, ym, Math.min(1, Math.max(0, (foot - x) / (foot - turn))));
  const on = (x) => mix(ym, 0, Math.min(1, Math.max(0, (x - turn) / (top - turn))));
  walk([[turn, ym, half], [foot, y0, half], [foot, y0, za], [turn, ym, za]]);
  flat(end, turn, za, zc, ym);
  walk([[turn, ym, zc], [top, 0, zc], [top, 0, half], [turn, ym, half]]);
  flat(top, X0, half, back);
  dots(foot - 0.5, foot - 0.1, za + 0.2, half - 0.2, (x) => up(x) + 0.012);
  dots(turn - 0.5, turn - 0.1, za + 0.2, zc - 0.2, () => ym + 0.012);
  // Black stone holds it up. x, y: from one corner to the next; the top follows the floor.
  const curb = (p, q, h = 0.12) => {
    const [px, py, pz] = p, [qx, qy, qz] = q, dx = pz === qz ? 0 : 0.08, dz = pz === qz ? 0.08 : 0;
    b.use(BLACK, KIND.tile, { night: 0.4 });
    for (const s of [-1, 1]) {
      const f = [[px + s * dx, low, pz + s * dz], [qx + s * dx, low, qz + s * dz], [qx + s * dx, qy + h, qz + s * dz], [px + s * dx, py + h, pz + s * dz]];
      b.face(f); b.face([...f].reverse());
    }
    b.use(BLACK, KIND.stone, { night: 0.4 });
    b.face([[px - dx, py + h, pz - dz], [px + dx, py + h, pz + dz], [qx + dx, qy + h, qz + dz], [qx - dx, qy + h, qz - dz]]);
    b.face([[qx - dx, qy + h, qz - dz], [qx + dx, qy + h, qz + dz], [px + dx, py + h, pz + dz], [px - dx, py + h, pz - dz]]);
    wall(px, pz, qx, qz, low, Math.max(py, qy) + 0.95);
  };
  curb([foot, y0, za], [turn, ym, za]); curb([turn, ym, za], [end, ym, za]);
  curb([X0, 0, half], [top, 0, half]); curb([top, 0, half], [turn, ym, half]);
  curb([end, ym, za], [end, ym, zc], 0.9);
  curb([end, ym, zc], [turn, ym, zc], 0.9); curb([turn, ym, zc], [top, 0, zc], 0.9 + ym);
  curb([top, 0, zc], [top, 0, back], 0.9); curb([top, 0, back], [X0, 0, back], 0.9);
  rail([foot, y0, za], [turn, ym, za]); rail([turn, ym, za], [end, ym, za], { ends: false });
  rail([X0 - 0.2, 0, half], [top, 0, half]); rail([top, 0, half], [turn, on(turn), half], { ends: false });

  // ---------- the lower roof ----------
  const roof = (u, v, za, zb, posts) => {
    const y = (w) => CANOPY + 0.12 - (w - REACH) * 0.02, n = Math.round((v - u) / (plain ? 2.8 : 1.4));
    g.use(0xa9c0be, KIND.glass, { glow: 0.12 }).face([[u, y(zb), zb], [v, y(zb), zb], [v, y(za), za], [u, y(za), za]]);
    b.use(STEEL, KIND.steel, { night: 0.6, lit: 0.05 });
    for (let i = 0; i <= n; i++) { const x = mix(u, v, i / n); b.beam([x, y(zb) - 0.13, zb], [x, y(za) - 0.07, za], 0.09, 0.2); }
    for (const w of [za, zb]) b.beam([u, y(w) - 0.05, w], [v, y(w) - 0.05, w], 0.14, 0.14);
    b.use(LAMP, 0, { glow: 0.95 });
    for (const w of plain ? [(za + zb) / 2] : posts ? [-3.4, -0.6] : [-3.4]) b.beam([u + 0.5, y(w) - 0.25, w], [v - 0.5, y(w) - 0.25, w], 0.08, 0.05);
  };
  roof(X0, 0.2, REACH, -SKIN, false);
  roof(-20.6, X0, REACH, 1.6, true);
  for (const [x, w] of [[top, half], [end + 0.35, half], [end + 0.35, 1.45]]) {
    const y = Math.min(high(x, w), 0) - 0.2;
    b.use(STEEL, KIND.paint, { night: 0.6 }).box(x - 0.1, x + 0.1, y, CANOPY - 0.05, w - 0.1, w + 0.1, 'xXzZ');
    wall(x - 0.1, w, x + 0.1, w, low, CANOPY);
    wall(x, w - 0.1, x, w + 0.1, low, CANOPY);
  }
}
