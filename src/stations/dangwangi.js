// Dang Wangi (KJ12) on the Kelana Jaya Line, below Jalan Ampang, and the street in front of its east entrance. Looked up on 25 December
// 2026, see docs/places/dangwangi.md for every source. The two exits stand where OpenStreetMap has them: A on Jalan Ampang (the real east
// entrance, with the footbridge over the road), B on the west side towards Jalan Raja Abdullah. The way on foot to the monorail station
// is in dangwangi/link.js and src/transit/walks/dangwangi.js. Simplified: the entrances are the usual glass ones, the hall is not
// measured, and the buildings of the street are those of the map, apart from the building site of Centrix, which this file draws.

import { SITES } from '../../shared/stations.js';
import { KIND } from '../world/build.js';
import { busStop, crystal, nameOn, pylon, signpost, standing, tactile } from './parts.js';
import { boards as hallBoards, hall } from './dangwangi/hall.js';
import { BOARDS as linkBoards, walk } from './dangwangi/link.js';

const LRT = '#e0115f', LRT_DARK = 0xa50c44, NIGHT = '#15181d', WHITE = '#f4f5f3';
const entrance = (letter) => ({ text: letter, sub: ['Pintu', 'Entrance'], ink: NIGHT, back: WHITE, w: 120, h: 300, tall: true });
const arm = (text, back = '#5b4636') => ({ text, back, w: 336, h: 56 });

const boards = {
  trains: { text: '↓  Tren LRT', sub: 'Escalator and stairs to the trains', back: LRT, w: 440, h: 120 },
  postA: entrance('A'), postB: entrance('B'),
  armMonorail: arm('Bukit Nanas monorail', '#4d7c0f'), armTower: arm('KL Tower', '#2e6b43'), armLrt: arm('LRT Dang Wangi', LRT), armRiver: arm('Jalan Raja Abdullah'),
  busAmpang: { text: 'LRT Dang Wangi', sub: 'Bus stop', ink: '#ffffff', back: '#1d4f91', w: 300, h: 80 },
  centrix: { text: 'Centrix', sub: 'The Station KLCC', ink: '#ffffff', back: '#1d4f91', w: 640, h: 128 },
  ...hallBoards, ...linkBoards,
};

// ---------- the entrances ----------

const names = { name: 'station', down: 'trains' };
const entrances = {
  stone: 0x2d2e31,
  // A is as long as its stairs and no longer: behind it, 3 m on, rises the stair of the footbridge.
  A: { w: 2.4, build: (t) => crystal(t, { x0: -5.2, x1: 4.6, tail: 4.2, w: 2.4, h0: 4.4, h1: 3.5, slant: 0.3, frame: 0x6f7880, rim: 0x6f7880, ...names, high: t.high }) },
  B: { w: 2.2, build: (t) => crystal(t, { x0: -5.5, x1: 12, w: 2.2, h0: 4.2, h1: 3.4, slant: -0.3, frame: 0x6f7880, rim: 0x6f7880, ...names, high: t.high }) },
};

// ---------- the street ----------

const EXITS = SITES.find((s) => s.id === 'dangwangi').exits.KJ12;
// A place by an exit: x down the stairs (behind them is negative), z to the right of the mouth.
const byExit = (name, x, z) => {
  const e = EXITS.find((q) => q.name === name), c = Math.cos(e.a), s = Math.sin(e.a);
  return [e.x + c * x - s * z, e.z + s * x + c * z];
};
const foot = [-1028.3, 192.6]; // the foot of the stairs of the footbridge (OpenStreetMap)

// Yellow paving for blind people from the entrances to the crossing. Not known: the real lines, so these are short and straight.
export const PAVING = [[byExit('A', -4, 0), byExit('A', -14, 0)], [byExit('B', -4, 0), byExit('B', -14, 0)]];
// What stands in the way of somebody: [what, x, z, how much room it needs around it].
export const THINGS = [['pylon', ...byExit('A', -7, 3.4), 0.45], ['pylon', ...byExit('B', -7, 3.4), 0.45], ['signpost', ...byExit('A', -12, 6), 0.2], ['signpost', ...byExit('B', -11, -4.6), 0.2]];
const BUS = [[-1019.5, 191.7, 0.86], [-958.1, 184, -1.93]]; // the two stops "LRT Dang Wangi" (OpenStreetMap), each turned to its road

// ---------- the building site of Centrix ----------

// The site as OpenStreetMap has it (building=construction). Centrix is a tower on top of the station: property listings say 47 storeys and 2027
// (marketing pages, not checked). How far it had come in December 2025 is not known: the pictures show green netting and blue hoardings, and
// the game builds a netted block of about 50 m, a guess.
const SITE = [[-1078.2, 173.5], [-1061.2, 181.9], [-1053.1, 189.8], [-1024.9, 164], [-1032.9, 145], [-1037.6, 127.2], [-1046.3, 117.7]];
const HOARDING = 0x2a62b0, POST = 0xe9ecee, NET = 0x467f4b, NET_DARK = 0x2b5736, SLAB = 0x8f918f;

// The long escalators of the walk come up through the line of the hoarding (and the forecourt after them): the fence stops at their walls.
// The numbers are those of the legs 'foot of the escalators' to 'forecourt' in src/transit/walks/dangwangi.js; tests/dangwangi-streets.test.js
// walks the way and finds every wall of this file that has come into it.
const TUBE = { x: -1068.04, z: 159.4, tx: 0.6587, tz: 0.7524, u0: -1, u1: 49, side: 2.4 + 0.14 + 0.3 };

// The parts of a line, from a to c, that lie outside the tube: [[from, to], ...] as shares of the line.
function outside(a, c) {
  const { x, z, tx, tz, u0, u1, side } = TUBE, at = (p) => [(p[0] - x) * tx + (p[1] - z) * tz, (p[1] - z) * tx - (p[0] - x) * tz];
  const [ua, va] = at(a), [uc, vc] = at(c);
  let s0 = 0, s1 = 1;   // the share of the line that lies in the tube: where u and v are inside their limits
  for (const [p, q, lo, hi] of [[ua, uc, u0, u1], [va, vc, -side, side]]) {
    if (Math.abs(q - p) < 1e-9) { if (p < lo || p > hi) return [[0, 1]]; continue; }
    const [e0, e1] = [(lo - p) / (q - p), (hi - p) / (q - p)].sort((m, n) => m - n);
    s0 = Math.max(s0, e0);
    s1 = Math.min(s1, e1);
  }
  return s0 >= s1 ? [[0, 1]] : [[0, s0], [s1, 1]].filter(([m, n]) => n - m > 0.02);
}

function hoarding(t, a, c) {
  for (const [m, n] of outside(a, c)) fence(t, [a[0] + (c[0] - a[0]) * m, a[1] + (c[1] - a[1]) * m], [a[0] + (c[0] - a[0]) * n, a[1] + (c[1] - a[1]) * n]);
}

function fence(t, a, c) {
  const { b, plain } = t, n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / (plain ? 12 : 6)));
  for (let i = 0; i < n; i++) {
    const p = [a[0] + ((c[0] - a[0]) * i) / n, a[1] + ((c[1] - a[1]) * i) / n], q = [a[0] + ((c[0] - a[0]) * (i + 1)) / n, a[1] + ((c[1] - a[1]) * (i + 1)) / n];
    const y = Math.max(t.ground(...p), t.ground(...q));
    b.use(HOARDING, KIND.panel, { night: 0.45 }).beam([p[0], y + 1.2, p[1]], [q[0], y + 1.2, q[1]], 0.12, 2.6);
    if (!plain) b.use(POST, KIND.paint, { night: 0.55 }).beam([p[0], y - 0.1, p[1]], [p[0], y + 2.75, p[1]], 0.2, 0.2);
    t.wall(p[0], p[1], q[0], q[1], y - 1, y + 2.6);
  }
  if (!plain) b.use(POST, KIND.paint, { night: 0.55 }).beam([c[0], t.ground(...c) - 0.1, c[1]], [c[0], t.ground(...c) + 2.75, c[1]], 0.2, 0.2);
}

function* site(t) {
  const { plain } = t;
  // The hoardings along the three sides that face the forecourt, the road and the bridge, a little outside the line of the site.
  const [, B, C, D, E] = SITE, out = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; };
  for (const [p, q] of [[B, C], [C, D], [D, E]]) {
    const [nx, nz] = out(p, q), push = 2.2;
    hoarding(t, [p[0] - nx * push, p[1] - nz * push], [q[0] - nx * push, q[1] - nz * push]);
    yield;
  }
  // The netted block: a frame with a slab every floor, wrapped in green netting. Its upper floors are still bare.
  const turn = Math.atan2(-0.675, 0.738), cx = -1046, cz = 160, H = 50, A = 14, W = 11, floors = Math.floor(H / 3.6);
  const low = Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, k]) => t.ground(cx + Math.cos(turn) * A * i - Math.sin(turn) * W * k, cz + Math.sin(turn) * A * i + Math.cos(turn) * W * k)));
  standing(t, cx, low - 1, cz, turn, (o) => {
    const { b: c } = o, net = H - 7;
    c.use(NET, KIND.cloth, { night: 0.1 }).box(-A, A, 0, net + 1, -W, W, 'xXzZ');
    c.use(NET_DARK, KIND.cloth, { night: 0.08 });
    for (let k = 1; k < floors - 1 && !plain; k++) c.box(-A - 0.03, A + 0.03, 1 + k * 3.6 - 0.2, 1 + k * 3.6 + 0.9, -W - 0.03, W + 0.03, 'xXzZ');
    c.use(SLAB, KIND.concrete, { night: 0.15 }).box(-A, A, net + 1, net + 1.3, -W, W, 'xXyYzZ');
    for (let k = 0; k < floors; k++) if (1 + k * 3.6 > net) c.box(-A, A, 1 + k * 3.6, 1 + k * 3.6 + 0.3, -W, W, 'xXyYzZ');
    for (const [x, z] of plain ? [[-A, -W], [A, W]] : [[-A, -W], [A, -W], [A, W], [-A, W], [0, -W], [0, W]]) c.box(x - 0.35, x + 0.35, net + 1, H + 1, z - 0.35, z + 0.35, 'xXzZ');
    o.wall(-A, -W, A, -W, -2, 6);
    o.wall(A, -W, A, W, -2, 6);
    o.wall(A, W, -A, W, -2, 6);
    o.wall(-A, W, -A, -W, -2, 6);
  });
  yield;
  // Its name on the side that faces the forecourt.
  const a = [Math.cos(turn), Math.sin(turn)], n = [-Math.sin(turn), Math.cos(turn)];
  const from = [cx + n[0] * W - a[0] * A, cz + n[1] * W - a[1] * A], to = [cx + n[0] * W + a[0] * A, cz + n[1] * W + a[1] * A];
  if (!plain) nameOn(t, 'centrix', from, to, [cx, cz], low + 22, 9, 1.8);
}

function* far(t) {
  yield* site(t);
}

function* near(t) {
  const [pa, pb, sa, sb] = THINGS, to = (x, z) => (px, pz) => Math.atan2(pz - z, px - x);
  for (const line of t.plain ? [] : PAVING) {
    tactile(t, line);
    yield;
  }
  pylon(t, pa[1], pa[2], EXITS[0].a, 'postA', LRT_DARK);
  pylon(t, pb[1], pb[2], EXITS[1].a, 'postB', LRT_DARK);
  yield;
  // Where to go from each entrance. The arms point at the real places: the first way to both the monorail and KL Tower is the bridge.
  const a = to(sa[1], sa[2]), b = to(sb[1], sb[2]);
  signpost(t, sa[1], sa[2], [['armMonorail', a(...foot)], ['armTower', a(...foot)], ['armLrt', a(...byExit('A', 0, 0))]]);
  signpost(t, sb[1], sb[2], [['armLrt', b(...byExit('B', 0, 0))], ['armRiver', b(-1150, 40)]]);
  yield;
  for (const [x, z, turn] of t.plain ? BUS.slice(0, 1) : BUS) busStop(t, x, z, turn, 'busAmpang', { shelter: !t.plain });
}

export default {
  id: 'dangwangi', x: -1050, z: 150, r: 150,
  // Strips without trees: [x, z, x, z, width]. The building site of Centrix.
  bare: [[-1055, 175, -1042, 135, 30]],
  boards, entrances, doors: [], hall, walk,
  far, near,
};
