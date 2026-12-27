// What one sees of the escalators of the MRT station Bukit Bintang from beside and from below: a skin of brushed steel with thin joints, and under
// their low ends closed spaces of the same steel on a black foot. In the walls at their ends are doors for the staff and hoses for the fire
// brigade. The steps, the glass and the handrails are in concourse.js, the stairs between the platforms in stairs.js. Measured in two films, see
// docs/places/bukitbintang-mrt.md. Nothing here needs three.js.
//
// s: metres along a flight from its foot, as in ../hall/flights.js. h: metres above the floor of a platform.

import { KIND } from '../../world/build.js';
import { DOWN, UP as ABOVE, flat } from '../../world/fronts.js';
import { DECK, INNER, lay } from '../hall/flights.js';
import { GLASS as CLEAR } from '../parts.js';
import { DOORS, ROOM, TONE, range } from './kit.js';
import { ESCALATOR, ESCALATORS, FLOORS, STAIRS } from './plan.js';
import { OVER, STOP, stairs } from './stairs.js';
import { FOOT, HEAD, end, joints, sheet } from './steel.js';

const BLACK = 0x1b1b1c, SEAM = 0x8b887f, SIGNAL = 0xb52a24, BODY = ESCALATOR.deep;

export const widthAt = (v) => (v < -7 ? 1.8 : ESCALATOR.wide); // two side by side touch each other, the single ones are a little less wide

// Which escalators there are, from v to v: the pairs have a black underside. ends: on which platforms they stand in the way, and what is in the
// wall at the end there: metres from left to right as somebody sees it who stands before it, what, and how high that goes. high: how high the
// closed space is at that end. lamp: a long lamp in that wall.
const half = (i) => widthAt(ESCALATORS[i].v) / 2, across = (i, j = i) => [ESCALATORS[j].v - half(j), ESCALATORS[i].v + half(i)];
const LANES = [
  { of: 0, v: across(0), lamp: 'lower', ends: { lower: [[0.22, 'alarm'], [1.38, 'hose', 1.7]], upper: [] }, high: { lower: 2.8, upper: 1.6 } },
  { of: 1, v: across(1, 2), pair: true, ends: { lower: [], upper: [] }, high: { lower: 2.8, upper: 1.9 } },
  { of: 3, v: across(3), ends: { upper: [] }, high: { upper: 2.6 } },
  { of: 4, v: across(4, 5), pair: true, ends: { upper: [[1.4], [0.8, 'door', 2.05], [0.2], [1.1, 'hose', 1.55]] }, high: { upper: 2.3 } },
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

// For mirror.js. The lamp in the wall under the first escalator; and of all flights, those farther away first: the foot, whether it goes up to the west,
// the floor there, its two sides, whether it is black from below, how high it goes, and how high the closed space below it is on platform 2 and on
// platform 1. The first half of the stairs is one of them, as if it were an escalator whose underside lies where its black ceiling is.
const [UP] = STAIRS.halves;
export const ENDLAMP = { u: endOf(0, 'lower'), v: LANES[0].v[1] - 0.91, half: 0.67, h: LANES[0].high.lower - 0.3 };
export const SEEN = [
  ...[1, 3].map((i) => LANES[i]), [UP.foot + STOP - (OVER + BODY) * Math.sqrt(3), 1, FLOORS[UP.low], UP.v + UP.wide / 2, UP.v - UP.wide / 2, 1, FLOORS[UP.high], OVER, OVER], ...[0, 2].map((i) => LANES[i]),
].map((x) => { if (Array.isArray(x)) return x; const e = ESCALATORS[x.of]; return [e.foot, Math.sign(e.top - e.foot), FLOORS[e.low], x.v[1], x.v[0], +!!x.pair, FLOORS[e.high], x.high.lower ?? 0, x.high.upper]; });

// ---------- the escalators ----------

function* escalators(k, { of, v: [v0, v1], pair, lamp: lit, ends, high: tall }) {
  const { b, plain } = k, f = flight(of), { u, at, meets, to, rise, long } = f, leaves = meets(f.y0);
  // Its sides, from end to end. Along the slope the joints stand square to it: `lean` metres further up at their lower end.
  const from = 0.12 - ESCALATOR.rail, last = long + ESCALATOR.rail - 0.12, lean = ((DECK + BODY) * rise) / (1 + rise * rise), low = f.bends.filter((s) => s < long / 2), high = f.bends.filter((s) => s > long / 2);
  const slope = range(leaves - lean, high[0] - lean - 0.3, 2.4), cuts = [...[from, ...low].map((s) => [s, s]), ...slope.map((s) => [s, s + lean]), ...[...high, last].map((s) => [s, s])];
  const top = (s) => at(s) + DECK, under = (s) => Math.max(f.y0, at(s) - BODY);
  for (const [v, side] of [[v1, DOORS], [v0, ROOM]]) {
    for (let i = 1; i < cuts.length; i++) { const [[p, q], [r, e]] = [cuts[i - 1], cuts[i]]; sheet(k, [[u(q), under(q), v], [u(e), under(e), v], [u(r), top(r), v], [u(p), top(p), v]], side, { same: i > 1 && !slope.includes(p) }); }
    if (plain) continue;
    const o = side[2] * 0.003, d = 0.006 * Math.hypot(1, rise), l = (DECK + BODY) / Math.hypot(1, rise);
    joints(k, () => { for (const s of slope) flat(b, [[u(s + lean - d), under(s + lean - d), v + o], [u(s + lean + d), under(s + lean + d), v + o], [u(s + d), top(s + d), v + o], [u(s - d), top(s - d), v + o]], side, [[0, 0], [0.012, 0], [0.012, l], [0, l]]); });
    b.use(SEAM, KIND.steel, { lit: k.lit });
    const seam = [leaves, ...high, last], edge = v + o * 1.5; // it covers the lower ends of the joints
    for (let i = 1; i < seam.length; i++) { const [s, e] = [seam[i - 1], seam[i]]; flat(b, [[u(s), under(s), edge], [u(e), under(e), edge], [u(e), under(e) + 0.022, edge], [u(s), under(s) + 0.022, edge]], side); }
    yield;
  }
  // Beside the handrails: steel as well, above the steps' sides
  for (const e of ESCALATORS.filter((e) => e.foot === ESCALATORS[of].foot && e.v <= v1 && e.v >= v0)) {
    const line = [from, ...low, ...high, last];
    for (const o of [-1, 1]) {
      const a = e.v + o * INNER, c = e.v + (o * widthAt(e.v)) / 2;
      for (let i = 1; i < line.length; i++) { const [s, t] = [line[i - 1], line[i]]; sheet(k, [[u(s), top(s), a], [u(t), top(t), a], [u(t), top(t), c], [u(s), top(s), c]], ABOVE, { same: i > 1 }); }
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
      b.use(TONE.skirt, KIND.glass, { lit: 0.6 });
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
    if (lit === floor) { b.use(TONE.lamp, KIND.plain, { glow: 1 }); w.face(0.91 - ENDLAMP.half, 0.91 + ENDLAMP.half, ENDLAMP.h - 0.05, ENDLAMP.h + 0.05, 0.004); }
    // Its underside, from there to the next floor
    const next = floors[i + 1] ? [meets(FLOORS[floors[i + 1]])] : [...high, long + ESCALATOR.comb], line = [stop, ...next], y = (s) => at(s) - BODY;
    const piece = (s, e, a, c) => [[u(s), y(s), a], [u(e), y(e), a], [u(e), y(e), c], [u(s), y(s), c]];
    if (pair) {
      b.use(BLACK, KIND.paint, { lit: 0.6 });
      for (let j = 1; j < line.length; j++) flat(b, piece(line[j - 1], line[j], v0 + 0.2, v1 - 0.2), DOWN);
      for (const [a, c] of [[v0, v0 + 0.2], [v1 - 0.2, v1]]) for (let j = 1; j < line.length; j++) sheet(k, piece(line[j - 1], line[j], a, c), DOWN, { same: j > 1 });
    } else for (let j = 1; j < line.length; j++) {
      const list = range(line[j - 1], line[j], 1.5);
      for (let n = 1; n < list.length; n++) sheet(k, piece(list[n - 1], list[n], v0, v1), DOWN, { same: n === 1 && j > 1 });
      joints(k, () => { for (const p of list.slice(1, -1)) flat(b, piece(p - 0.005, p + 0.005, v0, v1).map(([a, h, c]) => [a, h - 0.003, c]), DOWN); });
    }
    yield;
  }
}

export function* under(k) {
  for (const lane of LANES) yield* escalators(k, lane);
  yield* stairs(k);
}
