// What one sees of the escalators and stairs of the MRT station Bukit Bintang from beside and from below: a skin of brushed steel with thin
// joints, and under their low ends closed spaces of the same steel on a black foot. In the walls at their ends are doors for the staff and
// hoses for the fire brigade. Under the stairs hangs a black ceiling with round lamps. The steps, the glass and the handrails are in
// concourse.js. Measured in two films, see docs/places/bukitbintang-mrt.md. Nothing here needs three.js.
//
// s: metres along a flight from its foot, as in ../hall/flights.js. h: metres above the floor of a platform.

import { KIND } from '../../world/build.js';
import { DOWN, UP as ABOVE, flat } from '../../world/fronts.js';
import { BODY, DECK, INNER, lay } from '../hall/flights.js';
import { lay as wall } from './ends.js';
import { DOORS, ROOM, TONE, ramp, range } from './kit.js';
import { GLASS as CLEAR } from '../parts.js';
import { ESCALATOR, ESCALATORS, FLOORS, RED, STAIRS } from './plan.js';

const { skirt: SKIRT, frame: FRAME, lamp: LAMP, sheet: SHEET } = TONE, BLACK = 0x1b1b1c, SEAM = 0x8b887f, SIGNAL = 0xb52a24;
const FOOT = 0.24, HEAD = 2.2; // the black foot of a closed space, and up to where people bump into its sides
const LIGHT = [[0, 0.8], [1.2, 0.86], [2.4, 1.06], [3.4, 1.25], [6, 1.1]]; // on weak devices the steel is brighter towards the lamps,
const SHADED = 0xaa8d83; // and the walls at the ends are darker: the red wall and the dark floor show in them

export const widthAt = (v) => (v < -7 ? 1.8 : ESCALATOR.wide); // two side by side touch each other, the single ones are a little less wide

// Which escalators there are, from v to v: the pairs have a black underside. ends: on which platforms they stand in the way, and what is in the
// wall at the end there: metres from left to right as somebody sees it who stands before it, what, and how high that goes. high: how high the
// closed space is at that end. lamp: a long lamp in that wall.
const half = (i) => widthAt(ESCALATORS[i].v) / 2, across = (i, j = i) => [ESCALATORS[j].v - half(j), ESCALATORS[i].v + half(i)];
const LANES = [
  { of: 0, v: across(0), lamp: 'lower', ends: { lower: [[0.22, 'alarm'], [1.38, 'hose', 1.83]], upper: [] }, high: { lower: 3.4, upper: 2 } },
  { of: 1, v: across(1, 2), pair: true, ends: { lower: [], upper: [] }, high: { lower: 3.4, upper: 2.3 } },
  { of: 3, v: across(3), ends: { upper: [] }, high: { upper: 3.1 } },
  { of: 4, v: across(4, 5), pair: true, ends: { upper: [[1.4], [0.8, 'door', 2.24], [0.2], [1.1, 'hose', 1.66]] }, high: { upper: 2.5 } },
];

// One of them: where it is at s, and where its underside is so high above the lower rails.
function flight(i) {
  const e = ESCALATORS[i], to = Math.sign(e.top - e.foot), f = lay({ foot: [e.foot, e.v], top: [e.top, e.v], y0: FLOORS[e.low], y1: FLOORS[e.high] });
  return { ...f, to, rise: (f.y1 - f.y0) / f.long, u: (s) => e.foot + to * s, meets: (y) => ((y + BODY - f.y0) * f.long) / (f.y1 - f.y0) };
}
export const endOf = (i, floor) => { const f = flight(i); return f.u(f.meets(FLOORS[floor] + LANES.find((l) => l.of === i).high[floor])); }; // where on the platform its closed space ends

// The closed spaces under the low ends, where nobody gets in: the platform, from where along it (on the floor) to the wall at the end, and from v to v.
// For the tests.
export const CLOSED = () => [
  ...LANES.flatMap(({ of, v, ends }) => Object.keys(ends).map((floor) => { const f = flight(of); return [floor, f.u(f.meets(FLOORS[floor])), endOf(of, floor), ...v]; })),
  [UP.low, UP.foot, UP.foot + STOP, UP.v - UP.wide / 2, UP.v + UP.wide / 2],
];

// For mirror.js. The first half of the stairs, `DEEP` metres from its steps to the black ceiling below it, that begins `OVER` metres above the platform; the lamp
// in the wall under the first escalator; and of all flights, those farther away first: the foot, whether it goes up to the west, the floor there, its
// two sides, whether it is black from below, how high it goes, and how high the closed space below it is on platform 2 and on platform 1.
const DEEP = 0.75, OVER = 2.15;
const [UP] = STAIRS.halves, climb = lay({ foot: [UP.foot, UP.v], top: [UP.top, UP.v], y0: FLOORS[UP.low], y1: FLOORS[UP.high], steps: UP.steps, flights: UP.flights, rest: STAIRS.rest });
const last = climb.ramps.at(-1), CLIMB = (last.y1 - last.y0) / (last.b - last.a), STOP = last.a + (FLOORS[UP.low] + OVER + DEEP - last.y0) / CLIMB;
export const ENDLAMP = { u: endOf(0, 'lower'), v: LANES[0].v[1] - 0.91, half: 0.67, h: 3.07 };
export const SEEN = [
  ...[1, 3].map((i) => LANES[i]), [UP.foot + STOP - (OVER + BODY) * Math.sqrt(3), 1, FLOORS[UP.low], UP.v + UP.wide / 2, UP.v - UP.wide / 2, 1, FLOORS[UP.high], OVER, OVER], ...[0, 2].map((i) => LANES[i]),
].map((x) => { if (Array.isArray(x)) return x; const e = ESCALATORS[x.of]; return [e.foot, Math.sign(e.top - e.foot), FLOORS[e.low], x.v[1], x.v[0], +!!x.pair, FLOORS[e.high], x.high.lower ?? 0, x.high.upper]; });

// ---------- steel ----------

// A sheet of brushed steel. On strong devices it shows nothing but the room in front of it, and no sheet lies quite like the one beside it: each has a
// number, see mirror.js. Weak devices paint it by its height.
let count = 0;
function sheet(k, points, to, uvs = null, share = 1) {
  const { b, lit, plain } = k;
  b.use(plain && Math.abs(to[0]) > 0.7 ? SHADED : SHEET, plain ? KIND.steel : KIND.gold, { lit, tint: plain ? 0 : (1 + (count++ % 47)) / 255 });
  const draw = () => flat(b, points, to, uvs);
  if (plain) k.shade((u, y) => ramp(y - (y > FLOORS.upper - 0.1 ? FLOORS.upper : FLOORS.lower), LIGHT) * 0.62 * share, draw);
  else draw();
}
const joints = (k, make) => k.joints(SHEET, KIND.steel, 0.3, make);

// A round lamp in a slanted ceiling that rises by `rise` for every metre along the platform.
function lamp(k, u, y, v, rise = 0) {
  const n = k.plain ? 6 : 14, c = 1 / Math.hypot(1, rise);
  const ring = (r, off) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, x = Math.cos(a) * r * c; return [u + x, y + x * rise - off, v + Math.sin(a) * r]; });
  k.b.use(0xdedcd4, KIND.plain, { lit: 0.9 });
  flat(k.b, ring(0.13, 0.005), DOWN);
  k.b.use(LAMP, KIND.plain, { glow: 1 });
  flat(k.b, ring(0.1, 0.01), DOWN);
}

// ---------- the walls at the ends ----------

// Lines around something in a wall that opens. Weak devices have no thin lines: there it is a little darker than the wall.
function around(k, w, s0, s1, top) {
  if (k.plain) sheet(k, [w.p(s0, FOOT, 0.004), w.p(s1, FOOT, 0.004), w.p(s1, top, 0.004), w.p(s0, top, 0.004)], w.to, null, 0.84);
  joints(k, () => { w.face(s0 - 0.006, s0 + 0.006, FOOT, top, 0.003); w.face(s1 - 0.006, s1 + 0.006, FOOT, top, 0.003); w.face(s0, s1, top - 0.006, top + 0.006, 0.003); });
}

const PARTS = {
  // Where one breaks the glass when there is a fire
  alarm(k, w, s0, s1) {
    const m = (s0 + s1) / 2;
    k.b.use(SIGNAL, KIND.paint, { lit: k.lit });
    w.box(m - 0.055, m + 0.055, 1.5, 1.62, 0.04);
    k.b.use(0xe9e7e0, KIND.paint, { lit: k.lit });
    w.face(m - 0.025, m + 0.025, 1.535, 1.585, 0.043);
  },
  hose(k, w, s0, s1, top) {
    const m = (s0 + s1) / 2;
    around(k, w, s0, s1, top);
    joints(k, () => w.face(m - 0.006, m + 0.006, FOOT, top, 0.003));
    k.b.use(FRAME, KIND.steel, { lit: k.lit });
    for (const h of [top - 0.85, top - 0.63]) w.box(m - 0.075, m - 0.035, h, h + 0.04, 0.02);
    w.board('hose', s0 + (s1 - s0) * 0.75, top - 0.56, 0.32, 0.48, 0.008);
  },
  door(k, w, s0, s1, top) {
    around(k, w, s0, s1, top);
    w.board('staff', (s0 + s1) / 2, 1.67, 0.46, 0.123, 0.008);
    k.b.use(FRAME, KIND.steel, { lit: k.lit });
    w.box(s1 - 0.09, s1 - 0.06, 1.08, 1.2, 0.045);
  },
};

function end(k, a, c, parts, high) {
  const { b, F } = k, w = wall(k, a, c), at = [0];
  for (const [long, what, top] of parts) {
    const s = at.at(-1);
    at.push(Math.min(w.long, s + long));
    if (what) PARTS[what](k, w, s, at.at(-1), top);
  }
  const cuts = parts.length ? [...new Set([...at, w.long])] : range(0, w.long, 1.2);
  b.use(SKIRT, KIND.glass, { lit: 0.6 });
  w.face(0, w.long, 0, FOOT);
  for (let i = 1; i < cuts.length; i++) {
    const [s, e] = [cuts[i - 1], cuts[i]];
    sheet(k, [w.p(s, FOOT), w.p(e, FOOT), w.p(e, high), w.p(s, high)], w.to, [[s, FOOT], [e, FOOT], [e, high], [s, high]]);
  }
  joints(k, () => { for (const s of cuts.slice(1, -1)) w.face(s - 0.005, s + 0.005, FOOT, high, 0.002); });
  k.wall(...a, ...c, F - 0.3, F + HEAD);
  return w;
}

// ---------- the escalators ----------

function* escalators(k, { of, v: [v0, v1], pair, lamp: lit, ends, high: tall }) {
  const { b, plain } = k, f = flight(of), { u, at, meets, to, rise, long } = f, leaves = meets(f.y0);
  // Its sides, from end to end. Along the slope the joints stand square to it: `lean` metres further up at their lower end.
  const from = 0.12 - ESCALATOR.rail, last = long + ESCALATOR.rail - 0.12, lean = ((DECK + BODY) * rise) / (1 + rise * rise), low = f.bends.filter((s) => s < long / 2), high = f.bends.filter((s) => s > long / 2);
  const slope = range(leaves - lean, high[0] - lean - 0.3, 2.4), cuts = [...[from, ...low].map((s) => [s, s]), ...slope.map((s) => [s, s + lean]), ...[...high, last].map((s) => [s, s])];
  const top = (s) => at(s) + DECK, under = (s) => Math.max(f.y0, at(s) - BODY);
  for (const [v, side] of [[v1, DOORS], [v0, ROOM]]) {
    for (let i = 1; i < cuts.length; i++) { const [[p, q], [r, e]] = [cuts[i - 1], cuts[i]]; sheet(k, [[u(q), under(q), v], [u(e), under(e), v], [u(r), top(r), v], [u(p), top(p), v]], side); }
    if (plain) continue;
    const o = side[2] * 0.003, d = 0.006 * Math.hypot(1, rise), l = (DECK + BODY) / Math.hypot(1, rise);
    joints(k, () => { for (const s of slope) flat(b, [[u(s + lean - d), under(s + lean - d), v + o], [u(s + lean + d), under(s + lean + d), v + o], [u(s + d), top(s + d), v + o], [u(s - d), top(s - d), v + o]], side, [[0, 0], [0.012, 0], [0.012, l], [0, l]]); });
    b.use(SEAM, KIND.steel, { lit: k.lit });
    const seam = [leaves, ...high, last];
    for (let i = 1; i < seam.length; i++) { const [s, e] = [seam[i - 1], seam[i]]; flat(b, [[u(s), under(s), v + o], [u(e), under(e), v + o], [u(e), under(e) + 0.022, v + o], [u(s), under(s) + 0.022, v + o]], side); }
    yield;
  }
  // Beside the handrails: steel as well, above the steps' sides
  for (const e of ESCALATORS.filter((e) => e.foot === ESCALATORS[of].foot && e.v <= v1 && e.v >= v0)) {
    const line = [from, ...low, ...high, last];
    for (const o of [-1, 1]) {
      const a = e.v + o * INNER, c = e.v + (o * widthAt(e.v)) / 2;
      for (let i = 1; i < line.length; i++) { const [s, t] = [line[i - 1], line[i]]; sheet(k, [[u(s), top(s), a], [u(t), top(t), a], [u(t), top(t), c], [u(s), top(s), c]], ABOVE); }
      // and beyond the last step down to the floor
      for (const [s, t] of [[from, -ESCALATOR.comb], [long + ESCALATOR.comb, last]]) sheet(k, [[u(s), at(s), a], [u(t), at(t), a], [u(t), top(t), a], [u(s), top(s), a]], [0, 0, -o]);
    }
  }
  // Against climbing: where this steel is a metre above the floor a clear plate stands on it, as high as the handrail.
  if (!plain) for (const v of [v1 - 0.1, v0 + 0.1]) {
    const s = (1 - DECK) / rise, ring = [[s, 0], [s, 0.68], [s + 0.42, 0.68], [s + 0.86, 0]].map(([p, h]) => [u(p), top(p) + h, v]);
    k.g.use(CLEAR, KIND.glass, { glow: 0.03, lit: k.lit });
    flat(k.g, ring, v > (v0 + v1) / 2 ? DOORS : ROOM);
    b.use(0xb9bab8, KIND.steel, { lit: k.lit });
    b.box(Math.min(u(s - 0.02), u(s + 0.02)), Math.max(u(s - 0.02), u(s + 0.02)), top(s), top(s) + 0.68, v - 0.02, v + 0.02, 'xXYzZ');
    for (const i of [1, 2]) b.beam(ring[i], ring[i + 1], 0.012, 0.02);
  }
  yield;
  const floors = Object.keys(ends);
  for (const [i, floor] of floors.entries()) {
    const F = FLOORS[floor], q = { ...k, F }, foot = meets(F + FOOT), stop = meets(F + tall[floor]);
    // The closed space: its sides, with an upright joint every 1.2 m from its end
    for (const [v, side] of [[v1, DOORS], [v0, ROOM]]) {
      b.use(SKIRT, KIND.glass, { lit: 0.6 });
      flat(b, [[u(meets(F)), F, v], [u(stop), F, v], [u(stop), F + FOOT, v], [u(foot), F + FOOT, v]], side);
      const at = [];
      for (let s = stop; s > foot + 0.4; s -= 1.2) at.push(s);
      at.forEach((s, j) => { const e = at[j + 1] ?? foot, ring = [[u(s), F + FOOT, v], [u(e), F + FOOT, v], [u(e), under(e), v], [u(s), under(s), v]]; sheet(q, j < at.length - 1 ? ring : ring.slice(0, 3).with(2, ring[3]), side); });
      joints(k, () => { for (const s of at.slice(1)) flat(b, [[u(s) - 0.005, F + FOOT, v + side[2] * 0.002], [u(s) + 0.005, F + FOOT, v + side[2] * 0.002], [u(s) + 0.005, under(s), v + side[2] * 0.002], [u(s) - 0.005, under(s), v + side[2] * 0.002]], side); });
      if (tall[floor] > HEAD) k.wall(u(meets(F + HEAD) - 0.3), v, u(stop), v, F - 0.3, F + HEAD);
      if (!pair || side === ROOM) continue;
      // Beside the end of the pairs: a fire alarm and a plate with writing
      const small = (s, w, h0, h1, color) => { b.use(color, KIND.paint, { lit: k.lit }).box(Math.min(u(s), u(s + w)), Math.max(u(s), u(s + w)), F + h0, F + h1, v, v + 0.035); };
      small(stop - 1.3, 0.1, 1.36, 1.46, SIGNAL);
      small(stop - 0.54, 0.14, 1.52, 1.78, 0xe9e7e0);
    }
    yield;
    const w = end(q, [u(stop), to > 0 ? v1 : v0], [u(stop), to > 0 ? v0 : v1], ends[floor], tall[floor]);
    if (lit === floor) { b.use(LAMP, KIND.plain, { glow: 1 }); w.face(0.91 - ENDLAMP.half, 0.91 + ENDLAMP.half, ENDLAMP.h - 0.05, ENDLAMP.h + 0.05, 0.004); }
    // Its underside, from there to the next floor
    const next = floors[i + 1] ? [meets(FLOORS[floors[i + 1]])] : [...high, long + ESCALATOR.comb], line = [stop, ...next], y = (s) => at(s) - BODY;
    const piece = (s, e, a, c) => [[u(s), y(s), a], [u(e), y(e), a], [u(e), y(e), c], [u(s), y(s), c]];
    for (let j = 1; j < line.length; j++) {
      const [s, e] = [line[j - 1], line[j]];
      if (pair) {
        b.use(BLACK, KIND.paint, { lit: 0.6 });
        flat(b, piece(s, e, v0 + 0.2, v1 - 0.2), DOWN);
        for (const [a, c] of [[v0, v0 + 0.2], [v1 - 0.2, v1]]) sheet(k, piece(s, e, a, c), DOWN);
      } else {
        const list = range(s, e, 1.5);
        for (let n = 1; n < list.length; n++) sheet(k, piece(list[n - 1], list[n], v0, v1), DOWN);
        joints(k, () => { for (const p of list.slice(1, -1)) flat(b, piece(p - 0.005, p + 0.005, v0, v1).map(([a, h, c]) => [a, h - 0.003, c]), DOWN); });
      }
    }
    yield;
  }
}

// ---------- the stairs ----------

// The first half of the stairs, from platform 2 up to the landing: a black ceiling below the steps, and where it gets too low a wall with a door.
function* stairs(k) {
  const { b } = k, h = UP, f = climb, F = f.y0, q = { ...k, F }, u = (s) => h.foot + s, v0 = h.v - h.wide / 2 - 0.005, v1 = h.v + h.wide / 2 + 0.005; // just before the sides of its steps
  const [first] = f.ramps, rise = CLIMB, stop = STOP, high = f.y1 - DEEP, y = (s) => f.at(s) - DEEP;
  end(q, [u(stop), v1 + 0.1], [u(stop), v0], [[0.12], [0.86, 'door', 2.01]], OVER);
  // The side of the closed space towards the red wall, up to the steel beside the steps
  const HIDE = 0.3, begin = (up) => first.a + ((up + HIDE) * (first.b - first.a)) / (first.y1 - first.y0), line = [begin(FOOT), first.b, last.a, stop];
  b.use(SKIRT, KIND.glass, { lit: 0.6 });
  flat(b, [[u(begin(0)), F, v0], [u(stop), F, v0], [u(stop), F + FOOT, v0], [u(line[0]), F + FOOT, v0]], ROOM);
  for (let i = 1; i < line.length; i++) {
    const [s, e] = [line[i - 1], line[i]], ring = [[u(s), F + FOOT, v0], [u(e), F + FOOT, v0], [u(e), f.at(e) - HIDE, v0], [u(s), f.at(s) - HIDE, v0]];
    sheet(q, i === 1 ? ring.slice(0, 3) : ring, ROOM);
    sheet(q, (i === 1 ? ring.slice(0, 3) : ring).map(([p, y1]) => [p, y1, v1]), DOORS); // a hand's breadth beside the escalator
  }
  for (const v of [v0, v1]) k.wall(u(first.b - 0.6), v, u(stop), v, F - 0.3, F + HEAD);
  yield;
  // The steel at both sides of the black ceiling, and around the landing
  const [l0, , , ] = STAIRS.landing, turn = STAIRS.halves[1].foot, side = STAIRS.halves[1].v + STAIRS.halves[1].wide / 2, beam = -5.2, over = f.y1 - HIDE;
  for (const [v, to] of [[v0, ROOM], [v1, DOORS]]) sheet(k, [[u(stop), y(stop), v], [u(last.b), y(last.b), v], [u(last.b), f.at(last.b) - HIDE, v], [u(stop), f.at(stop) - HIDE, v]], to);
  sheet(k, [[u(last.b), high, v1], [beam, high, v1], [beam, over, v1], [u(last.b), over, v1]], DOORS);
  sheet(k, [[l0, high, side], [turn, high, side], [turn, over, side], [l0, over, side]], ROOM);
  for (const [at, a, c] of [[l0, side, v0], [turn, RED, side]]) sheet(k, [[at, high, a], [at, high, c], [at, over, c], [at, over, a]], [-1, 0, 0]);
  b.use(BLACK, KIND.paint, { lit: 0.6 });
  flat(b, [[u(stop), y(stop), v0], [u(last.b), y(last.b), v0], [u(last.b), y(last.b), v1], [u(stop), y(stop), v1]], DOWN);
  k.ceiling(u(last.b), beam, v0, v1, high).ceiling(l0, beam, side, v0, high).ceiling(turn, beam, RED, side, high);
  for (const s of [stop + 0.9, stop + 3.2]) lamp(k, u(s), y(s), h.v, rise);
  lamp(k, (u(last.b) + beam) / 2 + 0.6, high, h.v);
  yield;
}

export function* under(k) {
  for (const lane of LANES) yield* escalators(k, lane);
  yield* stairs(k);
}
