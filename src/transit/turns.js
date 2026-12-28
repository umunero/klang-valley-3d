// The way through the ticket hall of a station above the ground: where to turn to get around its gates and stairs. Places are
// [along the platform, across it], as in shared/station.js.

import { EXIT, GATES, STAIR, hallEnd } from '../../shared/station.js';

// The gates behind a door, across its middle: railings on both sides, between them three machines with two lanes.
export const RAIL = EXIT / 2 + 0.05, MACHINES = [-1.5, 0, 1.5], THICK = 0.13, HALF = 0.75; // half as thick and as long as a machine
export const LANE = 0.75; // from the middle of the gates to that of a lane
const END = GATES + HALF; // from the door to the end of the railings

export const BODY = 0.36; // people keep this far from things: a little more than they are wide
const TURN = 0.45; // and turn this far from a corner
const EACH = 0.3; // a way with one turn less may be this much longer
const PASS = 1.3; // so much room stays beside gates and stairs
const FOOT = 0.6; // and before the lowest step: nobody turns right at the end of the railing

// The doors of a hall to bridges: those of its own file, and those where a footbridge of the map ends, see DOORWAYS in shared/links.js.
export const bridgeDoors = ({ own, st }) => [...(own?.file.doors ?? []), ...(st?.doors ?? [])];

// The doors of a hall that have gates: to the street, to bridges of its own and to the galleries. at(a, d): the place a metres
// along the wall from the middle of the door and d metres into the hall.
export function gatesOf({ L, exits, galleries, own, st }) {
  const sides = [...exits, ...bridgeDoors({ own, st })].filter((e) => !e.shape?.gallery).map((e) => {
    const wall = e.side > 0 ? L.v1 : L.v0;
    return { exits: [e], axis: 'z', at: (a, d) => [e.u + a, wall - e.side * d] };
  });
  return [...sides, ...galleries.map((g) => ({ exits: g.exits, axis: 'x', at: (a, d) => [g.u0 - Math.sign(g.u0) * d, g.v + a] }))];
}

// The ticket machines stand before the gates, as in reality: beside one of the two railings, with their backs to the hall. Metres into
// the hall, and along the wall from the middle of the door.
export const SHOP = { from: 0.22, to: 1.5, front: RAIL - 0.07, back: 2.15 };
const TRAY = 0.07; // so far the tickets come out of them

// Where they stand, one place for each door with gates. k: on which side of the door, box: what people walk around, stand: where they buy.
export function ticketsOf(s) {
  if (s.own?.file.inside?.tickets === false) return [];
  const stairs = s.L.raised ? s.L.stairs.map(({ u0, u1, v }) => [u0 - Math.sign(u1 - u0) * FOOT, u1, v]) : [];
  return gatesOf(s).map((door) => {
    const place = (k) => around(door.at(k * (SHOP.front - TRAY), SHOP.from), door.at(k * SHOP.back, SHOP.to));
    const free = (k) => Math.min(Infinity, ...stairs.map(([a, b, v]) => apart(place(k), around([a, v - STAIR / 2], [b, v + STAIR / 2]))));
    let k = free(1) < 1.2 && free(-1) > free(1) ? -1 : 1; // on the right, unless the stairs are too close there
    // A door may be so close to the end wall that they would stand in it: then on the other side.
    if (s.L.raised && (place(k)[1] > s.L.hall.u1 || place(k)[0] < s.L.hall.u0)) k = -k;
    return { ...door, k, box: place(k), stand: door.at(k * 0.95, (SHOP.from + SHOP.to) / 2) };
  });
}

// The door of an exit: the place of its machines if there are some, else only the gates.
export const doorOf = (s, exit) => [...ticketsOf(s), ...gatesOf(s)].find(({ exits }) => exits.includes(exit));

// The place of the machines for somebody at u, v between a door and its gates, still outside them. Else undefined.
export const shopAt = (s, u, v) => ticketsOf(s).find(({ at }) => {
  const [u0, v0] = at(-RAIL, -0.5), [u1, v1] = at(RAIL, GATES - HALF);
  return (u - u0) * (u - u1) < 0 && (v - v0) * (v - v1) < 0;
});

const around = ([u0, v0], [u1, v1]) => [Math.min(u0, u1), Math.max(u0, u1), Math.min(v0, v1), Math.max(v0, v1)];
const apart = ([a0, a1, c0, c1], [b0, b1, d0, d1]) => Math.hypot(Math.max(0, b0 - a1, a0 - b1), Math.max(0, d0 - c1, c0 - d1));

// The free places along the end walls of a hall, the widest one first, where posters, a map or a counter can stand. k: at which end,
// from, to: across the platforms, deep: so far they may reach into the hall.
export function endsOf(s) {
  const { hall, stairs, raised, v0, v1 } = s.L, deep = s.own?.file.inside?.deep ?? (raised ? 2.4 : 1.2), out = []; // how far a counter may reach into the hall
  const gates = [...gatesOf(s).map(({ at }) => [...at(-RAIL, 0), ...at(RAIL, END)]), ...ticketsOf(s).map(({ box: [u0, u1, a, b] }) => [u0, a, u1, b])];
  for (const k of [-1, 1]) {
    const taken = gates.filter(([a, , b]) => Math.max(a * k, b * k) > hallEnd(hall, k) - deep - PASS).map(([, a, , b]) => [Math.min(a, b) - PASS, Math.max(a, b) + PASS]);
    if (!raised) for (const { u0, v } of stairs) if (u0 * k > 0) taken.push([v - STAIR / 2 - PASS, v + STAIR / 2 + PASS]);
    if (s.passage?.plan.split) taken.push([-0.1, 0.1]); // the wall between the two halves of that hall
    for (const [side, a, b] of s.passage?.openings(s.st).ends ?? []) if (side === k) taken.push([a - PASS, b + PASS]); // the door of a way on foot
    let from = v0 + 0.12;
    for (const [a, b] of [...taken.sort((p, q) => p[0] - q[0]), [v1 - 0.12, Infinity]]) {
      if (a - from >= 1.2) out.push({ k, from, to: a, deep });
      from = Math.max(from, b);
    }
  }
  return out.sort((p, q) => q.to - q.from - (p.to - p.from));
}

// What people walk around in a hall, as [u0, u1, v0, v1], the gates of its doors alone, and the places where they turn.
export function planOf(s) {
  const { L } = s, boxes = [], turns = [];
  const box = ([u0, v0], [u1, v1]) => boxes.push([Math.min(u0, u1), Math.max(u0, u1), Math.min(v0, v1), Math.max(v0, v1)]);
  for (const { at } of gatesOf(s)) {
    const [, middle, last] = MACHINES;
    box(at(middle - THICK, GATES - HALF), at(middle + THICK, END));
    for (const k of [-1, 1]) {
      box(at(k * (last - THICK), 0), at(k * (RAIL + 0.05), END)); // the railing with the machine beside it
      turns.push(at(k * (RAIL + TURN), END + TURN), at(k * LANE, END + TURN), at(k * LANE, GATES - HALF - TURN));
    }
  }
  const gates = [...boxes];
  // Up to raised platforms the stairs stand in the hall, open only at their foot. On the ground they begin outside.
  if (L.raised) {
    for (const { u0, u1, v } of L.stairs) {
      const k = Math.sign(u1 - u0), foot = u0 - k * FOOT;
      box([u0, v - STAIR / 2], [u1, v + STAIR / 2]);
      box([foot, v - STAIR / 2], [u0, v + STAIR / 2]);
      for (const side of [-1, 1]) for (const u of [foot - k * TURN, u1 + k * TURN]) turns.push([u, v + side * (STAIR / 2 + TURN)]);
    }
  }
  // What a station or a line puts there itself.
  for (const [u0, u1, v0, v1] of s.stands ?? []) {
    boxes.push([u0, u1, v0, v1]);
    for (const u of [u0 - TURN, u1 + TURN]) for (const v of [v0 - TURN, v1 + TURN]) turns.push([u, v]);
  }
  for (const { at, k, box } of ticketsOf(s)) {
    boxes.push(box);
    turns.push(at(k * (SHOP.back + TURN), SHOP.to + TURN));
  }
  const room = [L.hall.u0 + BODY, L.hall.u1 - BODY, L.v0 + BODY, L.v1 - BODY];
  return { boxes, gates, turns: turns.filter((p) => within(room, p, 0) && !boxes.some((b) => within(b, p, BODY))) };
}

const within = ([u0, u1, v0, v1], [u, v], more) => u > u0 - more && u < u1 + more && v > v0 - more && v < v1 + more;

// Does the straight way from p to q keep clear of a box? more: by how much.
function clear(box, p, q, more) {
  let from = 0, to = 1;
  for (let k = 0; k < 2; k++) if (Math.max(p[k], q[k]) <= box[2 * k] - more || Math.min(p[k], q[k]) >= box[2 * k + 1] + more) return true; // all of it on one side
  for (let k = 0; k < 2; k++) {
    const low = box[2 * k] - more, high = box[2 * k + 1] + more, d = q[k] - p[k];
    if (Math.abs(d) < 1e-9) {
      if (p[k] <= low || p[k] >= high) return true;
      continue;
    }
    const a = (low - p[k]) / d, c = (high - p[k]) / d;
    from = Math.max(from, Math.min(a, c));
    to = Math.min(to, Math.max(a, c));
  }
  return from >= to;
}

// Which of these places see each other, for somebody as wide as people are: the numbers of both. places: [u, v] each.
export function views(places, boxes) {
  const out = [];
  for (let i = 1; i < places.length; i++) for (let k = 0; k < i; k++) if (boxes.every((b) => clear(b, places[i], places[k], BODY))) out.push([k, i]);
  return out;
}

const metres = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);

// Does nothing stand in the way of somebody who walks from point to point, and back? points: [u, v, how close they come to it before
// they turn to the next one]. more: so far they have to keep from it.
export function passes(boxes, points, more = BODY) {
  return !boxes.length || [points, [...points].reverse()].every(([at, ...rest]) => rest.every(([u, v, near]) => {
    const p = at, d = metres(p, [u, v]), t = Math.max(0, 1 - near / d);
    if (d > 0) at = [p[0] + (u - p[0]) * t, p[1] + (v - p[1]) * t];
    return boxes.every((b) => clear(b, p, at, more));
  }));
}

// The places to turn on the shortest way from one place in the hall of a station to another.
export function turnsBetween(s, from, to) {
  const { boxes, turns } = (s.plan ??= planOf(s)), at = [from, ...turns, to], last = at.length - 1;
  // Whoever stands right beside a box only has to get past the box itself, and whoever stands before the lowest step may leave.
  const near = (b, p, q, more) => within(b, p, more) || within(b, q, more);
  const free = (p, q) => boxes.every((b) => near(b, p, q, 0) || clear(b, p, q, near(b, p, q, BODY) ? 0 : BODY));
  const far = at.map((_, i) => (i ? Infinity : 0)), rest = at.map((p) => metres(p, to)), before = [], done = [];
  for (;;) {
    let i = -1; // the next one: where the whole way over it would be the shortest
    for (let k = 0; k <= last; k++) if (!done[k] && far[k] + rest[k] < (i < 0 ? Infinity : far[i] + rest[i])) i = k;
    if (i < 0 || i === last) break;
    done[i] = true;
    for (let k = 1; k <= last; k++) {
      const d = far[i] + metres(at[i], at[k]) + EACH;
      if (d < far[k] && free(at[i], at[k])) [far[k], before[k]] = [d, i];
    }
  }
  const out = [];
  for (let k = before[last]; k > 0; k = before[k]) out.unshift(at[k]);
  return out;
}
