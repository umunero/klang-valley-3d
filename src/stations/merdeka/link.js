// The way on foot from the MRT to the LRT Plaza Rakyat (Entrance C), as it looks: the white corridor of the MRT with its travelator
// and skylight, the portal with the name, the old concourse of the LRT behind it, and the long escalator from the street. Where the
// way runs is in src/transit/walks/plazarakyat.js; what is known of its look, and from where, in docs/places/merdeka.md.
// In a piece's own coordinates: u along it, v to the right of somebody who walks to the LRT, heights in the world.

import { toWorld } from '../../../shared/station.js';
import { LIT } from '../../transit/walks/draw.js';
import { KIND } from '../../world/build.js';
import { flat } from '../../world/fronts.js';
import { boardAcross } from '../parts.js';

// The corridor of the MRT: white panels, black skirting, light granite, a grey ceiling with strips of light across.
const MRT = { wall: 0xf1f3f2, floor: 0xbcbdb9, ceiling: 0x777b7f };
// The old concourse of the LRT: cream walls and columns with brown bands, a darker floor, a dark ceiling with pipes.
const LRT = { wall: 0xe6dcc3, floor: 0x9b9389, ceiling: 0x4b4742 };
const BLACK = 0x17181a, JOINT = 0xa6acb0, STEEL = 0xb6bcc1, YELLOW = 0xdaa21d, BAND = 0x8c5843, DAYLIGHT = 0xe6f1fd, GLASS = 0x8fb9c4;
const CEILING = 0.78; // the light on a ceiling that is always on, as on the usual one
const PANE = { glow: 0.12, lit: LIT }; // a balustrade's glass: lit, so it mirrors the light and not the sky

// The travelator at the right wall of the passage: from where to where, and where its two handrails are. It begins well after the
// bend, so that the sign ahead can be walked to from where people come round it.
export const TRAVELATOR = { leg: 'passage', u0: 24, u1: 88, v0: 1.2, v1: 2.3 };
const SKYLIGHT = { from: 42, to: 70 }; // along the passage, on the left
// In "under the viaduct": 5.8 m behind the sign at its beginning, so that the portal hides little of it from the other side.
const PORTAL = { u: 8, deep: 0.3, jamb: 0.35, high: 2.65 };
const LINE = [-0.75, -0.45]; // the line for blind people, left of the middle

// The portal in front of the old station, seen from the MRT: the name, its numbers on both lines, and a white strip below.
export const boards = {
  plazaRakyat: {
    w: 800, h: 100,
    paint(g, w, h) {
      const words = (text, x, y, size, color, weight = 700, align = 'left') => {
        g.font = `${weight} ${size}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
        g.fillStyle = color;
        g.textAlign = align;
        g.fillText(text, x, y);
      };
      g.fillStyle = '#3b414a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e9ebea';
      g.fillRect(0, h * 0.72, w, h * 0.28);
      words('Plaza Rakyat', h * 0.3, h * 0.39, h * 0.52, '#ffffff');
      words('LRT  Laluan Ampang  ·  Sri Petaling', h * 0.3, h * 0.87, h * 0.2, '#4a4f55', 600);
      for (const [i, [code, color]] of [['AG8', '#fe8e10'], ['SP8', '#8e2434']].entries()) {
        const x = w - h * (2.3 - i * 1.1);
        g.fillStyle = color;
        g.beginPath();
        g.roundRect(x, h * 0.1, h * 0.95, h * 0.52, h * 0.12);
        g.fill();
        words(code, x + h * 0.475, h * 0.375, h * 0.34, '#ffffff', 700, 'center');
      }
    },
  },
};

// From where to where a piece reaches at v: at a bend one side is longer.
const ends = ({ long, start, end }, v) => [v * start, long + v * end];
const level = (u0, u1, v0, v1, y) => [[u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1]];

// A band on the floor (up 1) or under the ceiling (up -1) between v0 and v1, from u = a to u = c, or to the ends of the piece.
function lane(b, leg, y, v0, v1, up, a = null, c = null) {
  const [p, q] = ends(leg, v0), [r, s] = ends(leg, v1);
  flat(b, [[a ?? p, y, v0], [c ?? q, y, v0], [c ?? s, y, v1], [a ?? r, y, v1]], [0, up, 0]);
}

// The same on both walls, off metres in front of them, from y0 to y1.
function onWalls(b, leg, off, y0, y1, a = null, c = null) {
  for (const s of [-1, 1]) {
    const v = s * (leg.half - off), [p, q] = ends(leg, v);
    flat(b, [[a ?? p, y0, v], [c ?? q, y0, v], [c ?? q, y1, v], [a ?? p, y1, v]], [0, 0, -s]);
  }
}

// ---------- the corridor of the MRT ----------

// What the corridor adds to a piece, up to u = to if it is not all of it: skirting, a dark line in the panels, the line for blind
// people, and strips of light across the ceiling instead of the usual ones along it. wide(u): from where to where a strip reaches.
function* corridor(t, leg, to = null, wide = () => [-1.75, 1.75]) {
  const { b, plain } = t, { y, high, long, start, end } = leg, R = y + high;
  b.use(BLACK, KIND.paint, { lit: LIT });
  onWalls(b, leg, 0.012, y, y + 0.17, null, to);
  b.use(BLACK, KIND.plain, { lit: LIT }); // matte: paint on a floor mirrors the lamps in grains
  lane(b, leg, y + 0.006, ...LINE, 1, null, to); // above the floor that is laid before the portal
  b.use(JOINT, KIND.paint, { lit: LIT });
  onWalls(b, leg, 0.008, y + 2.045, y + 2.065, null, to);
  // A flat beam over the usual lamps along the middle
  b.use(MRT.ceiling, KIND.panel, { lit: CEILING }).box(0.9, to === null ? long - 0.5 : to - 0.02, R - 0.06, R - 0.003, -0.13, 0.13, 'xXyzZ');
  b.use(0xfbfaf4, 0, { glow: 0.92 });
  const first = 1.75 * Math.abs(start), last = to ?? long - 1.75 * Math.abs(end);
  for (let u = first + 1; u < last - 0.2; u += plain ? 7.8 : 2.6) flat(b, level(u - 0.05, u + 0.05, ...wide(u), R - 0.066), [0, -1, 0]);
  yield;
}

// Before the portal a piece of the old station still looks like the corridor: floor, walls and ceiling over its own ones.
function* before(t, leg, to) {
  const { b } = t, { y, high, half } = leg;
  b.use(MRT.floor, KIND.tile, { lit: LIT });
  lane(b, leg, y + 0.003, -half, half, 1, null, to);
  b.use(MRT.wall, KIND.panel, { lit: LIT });
  onWalls(b, leg, 0.003, y, y + high, null, to);
  b.use(MRT.ceiling, KIND.panel, { lit: CEILING });
  lane(b, leg, y + high - 0.002, -half, half, -1, null, to);
  yield* corridor(t, leg, to);
}

// Daylight from above, on the left as in the real one: glowing panels between thin beams, set into the ceiling, with a saw-tooth
// edge. No hole in the street above.
function* skylight(t, leg) {
  const { b, plain } = t, { y, high, half } = leg, { from, to } = SKYLIGHT, R = y + high;
  const n = Math.round((to - from) / (plain ? 5.6 : 1.4)), wide = -0.45, narrow = -0.9;
  for (let i = 0; i < n; i++) {
    const u0 = from + ((to - from) * i) / n, u1 = from + ((to - from) * (i + 1)) / n;
    b.use(DAYLIGHT, 0, { glow: 0.9 });
    flat(b, [[u0, R - 0.015, -half + 0.01], [u1 - 0.08, R - 0.015, -half + 0.01], [u1 - 0.08, R - 0.015, narrow], [u0, R - 0.015, wide]], [0, -1, 0]);
    // The beam at its end, and the edge of the opening
    b.use(0x565a60, KIND.steel, { lit: LIT });
    flat(b, level(u1 - 0.08, u1, -half + 0.01, narrow, R - 0.04), [0, -1, 0]);
    b.use(MRT.wall, KIND.panel, { lit: CEILING });
    flat(b, [[u0, R, wide], [u1, R, narrow], [u1, R - 0.14, narrow], [u0, R - 0.14, wide]], [0, 0, 1]);
    flat(b, [[u1, R, narrow], [u1, R, wide], [u1, R - 0.14, wide], [u1, R - 0.14, narrow]], [1, 0, 0]);
    if (i % 8 === 7) yield;
  }
  // It lights the wall below it.
  b.use(MRT.wall, KIND.panel, { lit: 0.96 });
  flat(b, [[from, y + 2.07, -half + 0.004], [to, y + 2.07, -half + 0.004], [to, R - 0.02, -half + 0.004], [from, R - 0.02, -half + 0.004]], [0, 0, 1]);
}

// The round end of a balustrade, where the handrail turns down. k: which way it bulges.
function newel(t, u, v, k, y) {
  const { b, g, plain } = t, top = y + 0.92, r = 0.36, mid = top - r;
  if (plain) {
    b.use(BLACK, KIND.plain, { lit: LIT }).beam([u, y, v], [u, top, v], 0.08);
    return;
  }
  b.use(STEEL, KIND.steel, { lit: LIT }).box(u, u + k * r, y, y + 0.2, v - 0.045, v + 0.045, 'xXYzZ');
  const arc = [0, 1, 2, 3, 4].map((i) => [u + k * r * Math.sin((Math.PI * i) / 4), mid + r * Math.cos((Math.PI * i) / 4), v]);
  g.use(GLASS, KIND.glass, PANE).face(arc);
  b.use(BLACK, KIND.plain, { lit: LIT });
  for (let i = 1; i < arc.length; i++) b.beam(arc[i - 1], arc[i], 0.08, 0.06);
}

// The travelator: a dark belt level with the floor, with thin light stripes across it, a comb plate of steel at both ends, and on
// both sides a glass balustrade with a black handrail. It does not move anybody.
function* travelator(t, leg) {
  const { b, g, wall, plain } = t, { y } = leg, { u0, u1, v0, v1 } = TRAVELATOR, top = y + 0.92;
  b.use(0x2b2e32, KIND.plain, { lit: LIT });
  flat(b, level(u0, u1, v0 + 0.05, v1 - 0.05, y + 0.004), [0, 1, 0]);
  b.use(0x939a9f, KIND.plain, { lit: LIT });
  for (let u = u0 + 0.3, n = 0; u < u1 - 0.1; u += plain ? 2.4 : 0.6) {
    flat(b, level(u, u + 0.045, v0 + 0.05, v1 - 0.05, y + 0.008), [0, 1, 0]);
    if (++n % 50 === 0) yield;
  }
  // The comb plates, with their yellow teeth
  for (const [from, to, teeth] of [[u0 - 0.45, u0, u0 - 0.06], [u1, u1 + 0.45, u1]]) {
    b.use(STEEL, KIND.steel, { lit: LIT });
    flat(b, level(from, to, v0 + 0.045, v1 - 0.045, y + 0.01), [0, 1, 0]);
    b.use(YELLOW, KIND.paint, { lit: LIT });
    flat(b, level(teeth, teeth + 0.06, v0 + 0.05, v1 - 0.05, y + 0.014), [0, 1, 0]);
  }
  yield;
  for (const v of [v0, v1]) {
    b.use(STEEL, KIND.steel, { lit: LIT }).box(u0, u1, y, y + 0.2, v - 0.045, v + 0.045, 'YzZ');
    g.use(GLASS, KIND.glass, PANE).face([[u0, y + 0.2, v], [u1, y + 0.2, v], [u1, top, v], [u0, top, v]]);
    b.use(BLACK, KIND.plain, { lit: LIT }).beam([u0, top, v], [u1, top, v], 0.08, 0.06);
    newel(t, u0, v, -1, y);
    newel(t, u1, v, 1, y);
    // It begins above the 0.5 m at which the arrow looks for its way, which is so not turned back, and still stops people.
    wall(u0 - 0.36, v, u1 + 0.36, v, y + 0.6, y + 1);
    yield;
  }
}

// ---------- the portal and the old concourse ----------

// A white frame around the way with the name "Plaza Rakyat" on it. The camera passes below it, as below a door.
function* portal(t, leg) {
  const { b, wall, lintel } = t, { y, high, half } = leg, { u, deep, jamb, high: H } = PORTAL, w = half - jamb;
  b.use(0xeef0ee, KIND.paint, { lit: LIT });
  for (const s of [-1, 1]) {
    b.box(u, u + deep, y, y + H, s * w, s * half, s > 0 ? 'xXz' : 'xXZ');
    wall(u, s * w, u + deep, s * w, y - 0.2, y + H);
    for (const k of [u, u + deep]) wall(k, s * w, k, s * half, y - 0.2, y + H);
  }
  b.box(u, u + deep, y + H, y + high - 0.002, -half, half, 'xXy');
  for (const k of [u, u + deep]) lintel(k, -half, k, half, y + H);
  // Its top stays under the flat beam that ends just in front of it.
  boardAcross(t, 'plazaRakyat', u - 0.012, y + H + 0.02, 0, 2.9, high - H - 0.09, -1);
  yield;
}

// A colour that is k times as light.
const tone = (hex, k) => [16, 8, 0].reduce((sum, bit) => sum + (Math.min(255, Math.round(((hex >> bit) & 255) * k)) << bit), 0);

// Half a round column against the wall on one side, with bands. It stands 0.31 m out of the wall.
function column(t, leg, u, s) {
  const { b, wall, plain } = t, { y, high, half } = leg, r = 0.3, n = plain ? 3 : 5;
  // Darker on one side than on the other: the light of a room would not show that it is round.
  const round = (y0, y1, radius, hex) => {
    const at = (i) => [u - radius * Math.cos((Math.PI * i) / n), s * (half - radius * Math.sin((Math.PI * i) / n))];
    for (let i = 0; i < n; i++) {
      const [[a, p], [c, q]] = [at(i), at(i + 1)];
      b.use(tone(hex, 0.86 + (0.2 * i) / (n - 1)), KIND.paint, { lit: LIT });
      flat(b, [[a, y0, p], [c, y0, q], [c, y1, q], [a, y1, p]], [(a + c) / 2 - u, 0, (p + q) / 2 - s * half]);
    }
  };
  round(y, y + high, r, LRT.wall);
  for (const [a, c] of plain ? [[0.3, 0.6]] : [[0.3, 0.38], [0.52, 0.6], [2.42, 2.54]]) round(y + a, y + c, r + 0.01, BAND);
  if (!plain) round(y, y + 0.12, r + 0.015, 0x55524d);
  const at = (i) => [u - r * Math.cos((Math.PI * i) / 3), s * (half - r * Math.sin((Math.PI * i) / 3))];
  for (let i = 0; i < 3; i++) wall(...at(i), ...at(i + 1), y - 0.2, y + high);
}

// A round lamp in the ceiling, as a hexagon.
const downlight = (b, u, v, y) => flat(b, [0, 1, 2, 3, 4, 5].map((i) => [u + 0.12 * Math.cos((Math.PI * i) / 3), y, v + 0.12 * Math.sin((Math.PI * i) / 3)]), [0, -1, 0]);

// The old concourse from u = from on (or from the beginning of the piece): a yellow line for blind people, columns along both
// walls, a dark ceiling with a flat middle that has strips of light along its edges, pipes beside it (grey: their colours are not
// known) and round lamps.
function* concourse(t, leg, columns, from = null) {
  const { b, plain } = t, { y, high, long } = leg, R = y + high;
  b.use(YELLOW, KIND.bumps, { lit: LIT });
  lane(b, leg, y + 0.006, ...LINE, 1, from);
  b.use(BLACK, KIND.paint, { lit: LIT });
  onWalls(b, leg, 0.012, y, y + 0.17, from);
  for (const u of plain ? columns.filter((_, i) => i % 2 === 0) : columns) {
    column(t, leg, u, -1);
    column(t, leg, u, 1);
    yield;
  }
  // The boards reach 1.5 m to each side of the middle.
  for (const [v, r, color] of [[-1.93, 0.08, 0x9ba1a5], [-1.7, 0.045, 0x8a9094], [1.82, 0.11, 0x7d848a]]) {
    const [a, c] = ends(leg, v);
    b.use(color, KIND.steel, { lit: LIT }).tube([from ?? a, R - 0.14, v], [c, R - 0.14, v], r, r, plain ? 4 : 6, false);
    if (!plain) for (let u = (from ?? a) + 1.5; u < c - 0.5; u += 6) b.box(u - 0.03, u + 0.03, R - 0.14, R, v - 0.02, v + 0.02, 'xXzZ');
  }
  yield;
  if (plain) return;
  // The flat middle of the ceiling covers the usual lamps. Behind the portal it begins a little later: its end would flicker.
  const first = from === null ? 0.9 : from + 0.01, last = long - 0.5;
  b.use(0x57534c, KIND.panel, { lit: CEILING }).box(first, last, R - 0.06, R - 0.003, -0.55, 0.55, 'xXyzZ');
  b.use(0xfff3da, 0, { glow: 0.92 });
  // On the flat middle itself: lamps beside it on the ceiling would show as thin slivers from the side.
  for (let u = first + 0.2; u < last - 0.3; u += 3) for (const v of [-0.46, 0.46]) flat(b, level(u, Math.min(u + 2.4, last - 0.1), v - 0.05, v + 0.05, R - 0.064), [0, -1, 0]);
  yield;
  for (let u = first + 1.4; u < long - 1.5; u += 4.6) for (const v of [-1.3, 1.3]) downlight(b, u, v, R - 0.006);
}

// ---------- the long escalator from the street ----------

// A plinth of concrete round the walls of the long escalator, as far as these are above the ground.
function plinth(t, leg, ground) {
  const { b, plain } = t, { half, high, long, y, y2, frame } = leg, w = half + 0.17, n = Math.ceil(long / (plain ? 3 : 1.5));
  const height = (u) => y + ((y2 - y) * u) / long, land = (u, v) => ground.at(...toWorld(frame, u, v));
  const top = (u, v) => Math.min(land(u, v) + 0.8, height(u) + high + 0.1), foot = (u, v) => land(u, v) - 0.5;
  b.use(0xa6a298, KIND.concrete, { night: 0.2 });
  for (let i = 0; i < n; i++) {
    const [p, q] = [(long * i) / n, (long * (i + 1)) / n];
    for (const s of [-1, 1]) {
      const v = s * w, [tp, tq] = [top(p, v), top(q, v)];
      if (tq < land(q, v) + 0.05) continue; // still below the ground
      const [lp, lq] = [Math.max(tp, land(p, v)), Math.max(tq, land(q, v))];
      flat(b, [[p, foot(p, v), v], [q, foot(q, v), v], [q, lq, v], [p, lp, v]], [0, 0, s]);
      flat(b, [[p, lp, v], [q, lq, v], [q, lq, v - s * 0.04], [p, lp, v - s * 0.04]], [0, 1, 0]);
    }
  }
  // Across its high end
  flat(b, [[long + 0.03, foot(long, -w), -w], [long + 0.03, foot(long, w), w], [long + 0.03, top(long, w), w], [long + 0.03, top(long, -w), -w]], [1, 0, 0]);
}

// ---------- all of it, for the walk in the station's file ----------

export const walk = {
  legs: {
    up: { wall: MRT.wall },
    landing: { ...MRT, *inside(t, leg) { yield* corridor(t, leg); } },
    passage: {
      ...MRT,
      *inside(t, leg) {
        // Under the skylight the strips of light stay clear of it.
        yield* corridor(t, leg, null, (u) => (u > SKYLIGHT.from - 0.5 && u < SKYLIGHT.to + 0.5 ? [-0.3, 1.75] : [-1.75, 1.75]));
        yield* skylight(t, leg);
        yield* travelator(t, leg);
      },
    },
    bend: { ...MRT, *inside(t, leg) { yield* corridor(t, leg); } },
    'under the viaduct': {
      ...LRT,
      *inside(t, leg) {
        yield* before(t, leg, PORTAL.u);
        yield* portal(t, leg);
        yield* concourse(t, leg, [10.5, 16, 21.5, 27, 32.5], PORTAL.u + PORTAL.deep);
      },
    },
    end: { ...LRT, *inside(t, leg) { yield* concourse(t, leg, [3]); } },
    // No source shows it from outside: pale panels, glass, a grey roof and a plinth, as for the concrete station above.
    'long escalator': {
      wall: LRT.wall, outside: 0xd8d4c9, roof: 0x8c9195,
      *shell(t, leg, ground) {
        yield* t.usual();
        plinth(t, leg, ground);
      },
    },
  },
};
