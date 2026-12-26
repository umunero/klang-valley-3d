// Pintu D of the MRT station Bukit Bintang, on the pavement of Lot 10, as one sees it in the street: a closed house of dark glass, its long
// sides covered with adverts, with a flat dark roof and a slanted edge of glass above it. Inside white panels and a dark ceiling with strips of
// light. From the notes in docs/handover/bukitbintang.md, chapter 13 (photos of 2021, August 2025 and April 2026). Its height is an estimate.
// Nothing here needs three.js. x runs down the stairs, z to the right. The stairs are there already, from -3.3 to 3.8, see `crystal` in parts.js.

import { KIND } from '../../world/build.js';
import { mix } from '../../world/fronts.js';
import { GRANITE, LAMP, YELLOW, board, boardAcross } from '../parts.js';

const X0 = -5.5, X1 = 13.5, W = 2.1, SKIN = 2.28; // the mouth, the back, half the width inside and outside
const CEILING = 4.3, ROOF = 5.4, EDGE = 5.75, TOP = 6.5; // over the pavement
const STAIRS = -3.3, BACK = 4.5; // from the first step to the wall behind the stairs
const DARK = 0x16191c, PANE = 0x1c2a31, WHITE = 0xe9ebea;
// The adverts along a side: [picture, half its width, its middle]. All are our own pictures.
const HIGH = 3.5, LOW = 1.15, ADVERTS = [['festive', 1.3, -3.6], ['cube', 1.75, -0.35], ['bloom', 1.3, 2.9], ['cube', 1.75, 6.15], ['festive', 1.3, 9.4], ['bloom', 1.3, 12.05]];

export function pintuD(t, { name, down }) {
  const { b, g, plain, high } = t, rise = (x) => high(x, 0), n = plain ? 2 : 4;
  // The floor before the stairs follows the pavement.
  for (let i = 0; i < 2; i++) {
    const p = mix(X0, STAIRS - 0.6, i / 2), q = mix(X0, STAIRS - 0.6, (i + 1) / 2), y0 = rise(p) + 0.05, y1 = i ? 0.035 : rise(q) + 0.05;
    b.use(0x55565a, KIND.tile, { night: 0.7 }).face([[p, y0, W], [q, y1, W], [q, y1, -W], [p, y0, -W]]);
    b.use(YELLOW, KIND.bumps, { night: 0.7 }).face([[p, y0 + 0.02, 0.2], [q, y1 + 0.02, 0.2], [q, y1 + 0.02, -0.2], [p, y0 + 0.02, -0.2]]);
  }
  const foot = Math.min(rise(X0), rise(X1), rise(4)) - 0.4;
  for (const k of [-1, 1]) {
    const side = (z0, z1) => [Math.min(k * z0, k * z1), Math.max(k * z0, k * z1)];
    b.use(GRANITE, KIND.tile, { night: 0.35 }).box(X0, X1, foot, 0.5, ...side(W, SKIN + 0.05));
    b.use(PANE, KIND.glass, { night: 0.5, lit: 0.05 }).box(X0, X1, 0.5, ROOF, ...side(SKIN - 0.06, SKIN));
    // White panels inside, a dark strip above them.
    b.use(WHITE, KIND.panel, { night: 0.6, lit: 0.1 }).box(X0, BACK, 0.4, 3.2, ...side(W, W + 0.08));
    b.use(DARK, KIND.paint, { night: 0.5 }).box(X0, BACK, 3.2, CEILING, ...side(W, W + 0.08));
    // Thin posts between the panes, then the adverts.
    if (!plain) for (let i = 0; i <= 10; i++) { const x = mix(X0 + 0.05, X1 - 0.05, i / 10); b.box(x - 0.04, x + 0.04, 0.5, ROOF, ...side(SKIN, SKIN + 0.04)); }
    const d = k * (SKIN + 0.07);
    for (const [picture, half, x] of ADVERTS) board(t, picture, [[x - half * k, LOW, d], [x + half * k, LOW, d], [x + half * k, LOW + HIGH, d], [x - half * k, LOW + HIGH, d]]);
    for (const [u, v] of [[X0, STAIRS], [BACK, X1]]) t.wall(u, k * W, v, k * W, -1.2, ROOF);
    t.wall(X0, k * SKIN, X1, k * SKIN, -1.2, ROOF);
  }
  // The roof: flat and dark, with the slanted glass on its edge. Below it the ceiling with the strips of light.
  b.use(DARK, KIND.panel, { night: 0.4 }).box(X0 - 0.35, X1 + 0.25, ROOF, EDGE, -SKIN - 0.3, SKIN + 0.3);
  b.box(X0, BACK, CEILING, CEILING + 0.1, -W, W, 'y');
  const out = SKIN + 0.25, a = X0 - 0.3, c = X1 + 0.2, y = (x) => mix(TOP, EDGE + 0.15, (x - a) / (c - a));
  for (const k of [-1, 1]) g.use(0x5d7780, KIND.glass, { glow: 0.07 }).face([[a, EDGE, k * out], [c, EDGE, k * out], [c, y(c), k * (out - 0.12)], [a, y(a), k * (out - 0.12)]]);
  g.use(0x5d7780, KIND.glass, { glow: 0.07 }).face([[a, EDGE, -out], [a, EDGE, out], [a, y(a), out - 0.12], [a, y(a), 0.12 - out]]);
  b.use(LAMP, 0, { glow: 0.95 });
  for (let i = 0; i < n; i++) { const x = mix(X0 + 0.9, BACK - 0.9, i / (n - 1)); b.beam([x, CEILING - 0.05, -1.5], [x, CEILING - 0.05, 1.5], 0.1, 0.05); }
  // Behind the stairs a white wall that says where they lead, and the closed end.
  b.use(WHITE, KIND.panel, { night: 0.6, lit: 0.1 }).box(BACK, BACK + 0.14, 0.4, CEILING, -W, W, 'x');
  boardAcross(t, down, BACK - 0.012, 1.64, 0, 2.6, 0.72, -1);
  b.use(GRANITE, KIND.tile, { night: 0.35 }).box(X1 - 0.16, X1, foot, 0.5, -SKIN, SKIN);
  b.use(PANE, KIND.glass, { night: 0.5, lit: 0.05 }).box(X1 - 0.06, X1, 0.5, ROOF, -SKIN, SKIN);
  t.wall(X1, -SKIN, X1, SKIN, -1.2, ROOF);
  // The mouth: a dark frame with the name of the station over it.
  b.use(DARK, KIND.panel, { night: 0.5 }).box(X0 - 0.3, X0 + 0.1, 3.75, ROOF, -SKIN - 0.05, SKIN + 0.05);
  for (const k of [-1, 1]) b.box(X0 - 0.3, X0 + 0.1, foot, ROOF, Math.min(k * W, k * (SKIN + 0.05)), Math.max(k * W, k * (SKIN + 0.05)));
  boardAcross(t, name, X0 - 0.32, 4.35, 0, 3.6, 0.64, -1);
}
