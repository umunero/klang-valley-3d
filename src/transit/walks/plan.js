// Puts the ways on foot from one station to one or more others together: up from a platform below the ground into its ticket hall, along a passage with
// stairs, and into the hall of a raised station. The file of a place, such as pasarseni.js, says only what is special there. Rooms,
// points, links, signs and sentences come from here, as passage.js reads them. It needs neither three.js nor the city.
//
// What such a file gives to walk():
//   codes: of the two stations, the lower one first
//   numbers: of the platforms, for each station and direction of travel
//   names, lines, ends: how each of the two is called on the signs, its line numbers, and where its trains go, for each direction
//   hall: the plan of the ticket hall below, see src/stations/README.md. Its first link is where the passage begins
//   half: half as wide as the passage is
//   way(line, { stations, layouts, top }): lays the passage from there into the raised hall, see corridor.js. Its pieces also say
//     deep: below the ground, top: the height from which on the street begins, in stairs that come up out of the ground
//     home: 0 or 1, the station they belong to, words: what to do there, [on the way up, on the way down, on the way up to `others`]
//     gates: so many metres along a level piece stands a row of ticket gates
//     box: [u from, to, v from, to] of a level piece, where people may walk farther than its way is wide: its walls are drawn by the station's file
//     others: [u, v] on a level piece: there people change to the lines of this place that have no way on foot yet
//   paid: is it all behind the gates?
//   begins: the piece with which the raised station itself begins, where that is not only its hall: who wants to come there has arrived
//   say: what to do in other rooms than its pieces, by their names: [on the way up, on the way down], where the usual words do not fit
//   near: so far from the middle of the platform below hang the signs that show to one of its escalators (6.4 m). At that place both
//     escalators must not be about as good, or the signs on the two sides contradict each other
//   by: so far beyond the foot of the escalators hang the signs beside them (1.7 m), null: there are none. On a narrow platform (an island of 7 m)
//     the board over the foot hides them, and the header boards at the end leave no place for them
//   signs: the signs in the hall below, [room, u, v, [the way people walk who read them], goals in front, goals on the back, [from, back]].
//     A piece of the passage that is named there gets only these signs
//   others: { lines, title, text } of those lines, as the signs name them: one more row on every sign on the way there
//
// From the hall below more than one way can lead away, each to a raised station of its own (Titiwangsa: to the LRT and to the monorail). Then
// codes, numbers, names, lines and ends have one entry more for each, the hall one link more, in the same order, and beside that there is
//   more: [{ way, half, begins, bridges }], what is said above about the first way, for each of the others. No piece has the name of another
// In `say` the third text is for the way to the second raised station, and so on. What belongs to the second one ends with @2: its goals
// 'high@2' and 'high0@2' for `signs`, its rooms 'upper@2', 'stairs1@2', 'platform1@2'. Between two raised stations nobody is led through
// the hall below, see Passage.joins().

import { FLOOR, GATE, LANE, OUT, RUN, STAIR, STEPS, UPPER, WELL, exitShape, galleriesOf, gateRow, toWorld } from '../../../shared/station.js';
import { areas, between, boxOf, endsOf, lanesIn, spotAt } from '../../stations/hall/lines.js';
import { planOf, views } from '../turns.js';
import { APART, Corridor, WIDE } from './corridor.js';

const SIDES = [['w', -1], ['e', 1]]; // the two escalators from the platform below, by where along it they are
const CORNER = 0.5; // people turn this far beside the railing of an opening
const FRONT = 1.2; // and so far before the open side of the escalators
const EVERY = 38; // metres between two signs in a long passage
const SEES = 11; // so far from their foot one looks up stairs into the city, and from their head down into the rooms below it
const SEAM = 0.02; // the rooms of two pieces overlap by this, or somebody could be in neither of them for one picture

export const walk = (place) => ({ ...place, build: (stations, layouts, stands) => build(place, stations, layouts, stands) });

// The names of what belongs to a station: those of the first raised one are plain, the others have its number.
export const nameAt = (id, f) => (f > 1 ? `${id}@${f}` : id);
const keyOf = (f, id = '') => (f ? nameAt(`high${id}`, f) : `low${id}`);

// stands: what the files of the raised stations put into their halls, for each station, as [u from, to, v from, to]
function build(place, stations, layouts, stands = []) {
  const [k] = stations;
  const p = {
    place, stations, layouts, stands, parts: [], points: {}, links: [], oneWay: [], signs: [], frames: [], legs: [], doors: [], ends: [], platforms: stations.map(() => []),
    goals: {}, starts: {}, words: {}, boards: {}, trains: {},
    low: k.y + FLOOR, mid: k.y + UPPER,
  };
  // One for each raised station. f: its number among the stations, legs: the pieces that lead there
  p.ways = [place, ...(place.more ?? [])].map(({ way, half = place.half, begins, bridges }, i) => {
    const f = i + 1, st = stations[f], link = place.hall.links[i];
    if (!st || !link) throw new Error(`Way ${f} from ${k.name} needs a station and a link in the hall`);
    return { f, st, L: layouts[f], link, lay: way, half, begins, bridges, top: st.y + layouts[f].hall.y, high: st.y + FLOOR, legs: [] };
  });
  platformBelow(p);
  for (const way of p.ways) passage(p, way);
  const twice = p.legs.find(({ id }, i) => p.legs.findIndex((leg) => leg.id === id) < i);
  if (twice) throw new Error(`Two pieces of the ways from ${k.name} are called ${twice.id}`);
  hallBelow(p);
  for (const way of p.ways) raised(p, way);
  for (const way of p.ways) openings(p, way);
  // Stairs come before the rooms at their ends, where they begin.
  p.parts.sort((q, r) => (r.y2 === undefined ? 0 : 1) - (q.y2 === undefined ? 0 : 1));
  boards(p);
  signs(p);
  sentences(p);
  delete p.place;
  delete p.stands;
  return p;
}

const order = (a, b) => [Math.min(a, b), Math.max(a, b)];
const middle = (a, b) => (a + b) / 2;
// A place in the world, in the coordinates of a station.
const into = (st, [x, z]) => [(x - st.x) * st.tx + (z - st.z) * st.tz, -(x - st.x) * st.tz + (z - st.z) * st.tx];

// ---------- the platform below ----------

// Along both sides of it, past benches and columns, and up on one escalator and down on the other. From the rooms one gets onto them
// only past the points before them, or somebody would be led over the edge between the two.
function platformBelow({ layouts: [L], low, mid, points, links, oneWay, parts, goals, platforms }) {
  const { foot, head, half } = WELL, { a, b } = L.platforms[0], end = L.long + 5, flat = [];
  const aside = (u, k) => middle(a(u), b(u)) + k * 0.275 * (b(u) - a(u)); // half way between the escalators and the edge
  for (const [id, s] of SIDES) {
    points[`${id}0`] = [0, s * (foot + 1.7), 0, low];
    points[`${id}1`] = [0, s * (head - FRONT), 0, mid];
    for (const [way, v] of [['up', LANE], ['down', -LANE]]) {
      points[`${id}0${way}`] = [0, s * (foot + 0.4), v, low];
      points[`${id}1${way}`] = [0, s * (head - 0.4), v, mid];
    }
    oneWay.push([`${id}0`, `${id}0up`, `${id}1up`, `${id}1`], [`${id}1`, `${id}1down`, `${id}0down`, `${id}0`]);
    flat.push(`${id}0`);
    for (const k of [-1, 1]) {
      const row = [7, foot + 2, 24, 33, 42].filter((u) => u < L.long - 2).map((u) => {
        const name = `${id}${k < 0 ? '-' : '+'}${Math.round(u)}`;
        points[name] = [0, s * u, aside(s * u, k), low];
        flat.push(name);
        return name;
      });
      links.push(row, [`${id}0`, row[1]]);
    }
    const [u0, u1] = order(s * foot, s * head);
    parts.push({ id: 'escalator', f: 0, u0, u1, v0: -half, v1: half, y: low, y2: mid, foot: s * foot, head: s * head, high: 3.2, along: 'u', deep: true, shaft: true, rail: true, unpaid: false,
      at: ['0', '1', '0up', '1up', '0down', '1down'].map((q) => id + q) });
  }
  for (const k of ['-', '+']) links.push([`w${k}7`, `e${k}7`]);
  const us = Array.from({ length: 21 }, (_, i) => end * (i / 10 - 1));
  parts.push({ id: 'platform', f: 0, u0: -end, u1: end, v0: Math.min(...us.map(a)) - 1.2, v1: Math.max(...us.map(b)) + 1.2, y: low, high: 3.9, deep: true, unpaid: false, at: flat, platform: 0 });
  goals.low = goals.low0 = ['w0', 'e0'];
  platforms[0] = ['low0'];
}

// ---------- the ticket hall below ----------

// The walls around rooms that lie side by side, as boxes without thickness.
function wallsOf(rooms) {
  const edges = (k) => [...new Set(rooms.flatMap((r) => [r[k], r[k + 1]]))].sort((p, q) => p - q), out = [];
  const inside = (u, v) => rooms.some((r) => u > r[0] && u < r[1] && v > r[2] && v < r[3]);
  // Along each edge: from where to where is there a room on one side only?
  const along = (lines, cuts, room, box) => {
    for (const at of lines) {
      let from = null;
      for (let i = 1; i <= cuts.length; i++) {
        const m = middle(cuts[i - 1], cuts[i] ?? cuts[i - 1]), wall = i < cuts.length && room(at - 0.01, m) !== room(at + 0.01, m);
        if (wall) from ??= cuts[i - 1];
        else if (from !== null) {
          out.push(box(at, from, cuts[i - 1]));
          from = null;
        }
      }
    }
  };
  along(edges(0), edges(2), inside, (u, a, c) => [u, u, a, c]);
  along(edges(2), edges(0), (v, u) => inside(u, v), (v, a, c) => [a, c, v, v]);
  return out;
}

const holds = ([u0, u1, v0, v1], u, v) => u > u0 && u < u1 && v > v0 && v < v1;
// The number of the room from which an exit or a passage leads away.
const roomAt = ({ rooms }, { at: [u, v], dir: [du, dv] }) => rooms.findIndex((r) => holds(r, u - du * 0.1, v - dv * 0.1));

// Which rooms lie outside the gates: all one cannot get to from over the platform without passing a row of them.
function outside(hall) {
  const all = areas(hall), paid = all[hall.rooms.findIndex((r) => holds(r, 0, 0))];
  return all.map((n) => n !== paid);
}

function hallBelow({ place: { hall }, stations: [st], mid, points, links, parts, goals, ways }) {
  const unpaid = outside(hall), { rooms, names = [], gates = [], fences = [], exits, corners = [], posts = [] } = hall, lines = [...gates, ...fences], { foot, head, half } = WELL, spots = [['w1', points.w1], ['e1', points.e1], ...ways.map(({ f }) => nameAt('c0-', f)).map((id) => [id, points[id]])];
  const add = (id, u, v) => { points[id] = [0, u, v, mid]; spots.push([id, points[id]]); };
  const boxes = [...SIDES.map(([, s]) => [...order(s * head, s * foot), -half, half]), ...posts.map(([u, v, a, c = a]) => [u - a, u + a, v - c, v + c]), ...fences.map(boxOf), ...wallsOf(rooms)];
  corners.forEach(([u, v], i) => add(`h${i}`, u, v));
  // Around the openings over the escalators
  for (const [id, s] of SIDES) for (const [n, u] of [[1, head - FRONT], [2, foot + CORNER]]) for (const k of [-1, 1]) add(`${id}w${n}${k < 0 ? '-' : '+'}`, s * u, k * (half + CORNER));
  gates.forEach((g, n) => {
    const { shut = 0 } = g, [from, to] = endsOf(g), { posts: machines, lanes } = lanesIn(g);
    // What stands in the row from a to c along it
    const box = (a, c) => { const [p, q] = [spotAt(g, a, -GATE.long), spotAt(g, c, GATE.long)]; boxes.push([p[0], q[0], p[1], q[1]]); };
    for (const s of machines) box(s - GATE.half, s + GATE.half);
    if (shut) for (const [a, c] of [[from, from + shut], [to - shut, to]]) box(a, c);
    for (const [i, s] of lanes.entries()) for (const k of [-1, 1]) if (s > from + shut + 0.3 && s < to - shut - 0.3) add(`g${n}${i}${k < 0 ? '-' : '+'}`, ...spotAt(g, s, k * (GATE.long + CORNER)));
  });
  // Where two rooms meet and neither gates nor a fence stand, on both sides of that opening
  rooms.forEach((r, i) => rooms.slice(0, i).forEach((q, k) => {
    const [u0, u1, v0, v1] = [Math.max(r[0], q[0]), Math.min(r[1], q[1]), Math.max(r[2], q[2]), Math.min(r[3], q[3])];
    if (u1 - u0 < -0.01 || v1 - v0 < -0.01 || lines.some((g) => between(g, r, q))) return;
    if (u1 - u0 < 0.01 && v1 - v0 > 1) for (const s of [-1, 1]) add(`r${k}${i}${s < 0 ? '-' : '+'}`, u0 + s, middle(v0, v1));
    else if (v1 - v0 < 0.01 && u1 - u0 > 1) for (const s of [-1, 1]) add(`r${k}${i}${s < 0 ? '-' : '+'}`, middle(u0, u1), v0 + s);
  }));
  // Up to the street: the city goes on where these stairs end, see Travel.
  goals.out = [];
  const run = OUT.rise * RUN, right = 0.65; // the steps are on the right, beside an escalator
  for (const exit of exits) {
    const { name, at: [u, v], dir: [du, dv] } = exit;
    const i = st.exits.findIndex((e) => e.name === name), on = (x, z) => [u + du * x - dv * z, v + dv * x + du * z];
    add(`o${i}0`, ...on(-APART, right));
    points[`o${i}1`] = [0, ...on(3.1, right), mid + 3.1 / RUN]; // a little behind the place where the city goes on
    links.push([`o${i}0`, `o${i}1`]);
    const [a, c] = [on(0, -OUT.half), on(run, OUT.half)], [u0, u1] = order(a[0], c[0]), [v0, v1] = order(a[1], c[1]);
    parts.push({ id: 'out', exit: i, f: 0, u0, u1, v0, v1, along: du ? 'u' : 'v', foot: du ? u : v, head: du ? u + du * run : v + dv * run, y: mid, y2: mid + OUT.rise, high: hall.high - 0.3, deep: true, unpaid: unpaid[roomAt(hall, exit)], at: [`o${i}0`, `o${i}1`] });
    goals[`o${i}`] = [`o${i}1`];
    goals.out.push(`o${i}1`);
  }
  const fits = ([, [, u, v]]) => !boxes.some(([u0, u1, v0, v1]) => u > u0 - 0.35 && u < u1 + 0.35 && v > v0 - 0.35 && v < v1 + 0.35) && rooms.some((r) => u > r[0] && u < r[1] && v > r[2] && v < r[3]);
  for (const s of spots) if (!fits(s)) delete points[s[0]];
  const free = spots.filter(([id]) => points[id]), places = free.map(([, [, u, v]]) => [u, v]);
  for (const pair of views(places, boxes)) links.push(pair.map((i) => free[i][0]));
  rooms.forEach(([u0, u1, v0, v1], i) => {
    const mine = free.filter(([, [, u, v]]) => u > u0 - 0.01 && u < u1 + 0.01 && v > v0 - 0.01 && v < v1 + 0.01).map(([id]) => id), sees = ways.filter(({ link, legs: [first] }) => first.top !== undefined && roomAt(hall, link) === i).map(({ link }) => [...link.at, SEES]);
    parts.push({ id: names[i] ?? `room ${i}`, f: 0, u0, u1, v0, v1, y: mid, high: hall.high, deep: true, unpaid: unpaid[i], at: mine, room: i, ...(u0 < 0 && u1 > 0 && v0 < 0 && v1 > 0 ? { change: true } : {}), ...(sees.length ? { sees } : {}) });
  });
}

// ---------- the passage ----------

function passage({ place, stations, layouts, mid, points, links, oneWay, parts, frames, legs: all, goals }, way) {
  const { f, link, half, top, begins: first, legs } = way, line = new Corridor(toWorld(stations[0], ...link.at), mid, half), start = all.length, at0 = stations.length + start;
  way.lay(line, { stations, layouts, top });
  legs.push(...line.bends());
  all.push(...legs);
  const last = legs.length, own = (id) => nameAt(id, f);
  // The points at every joint. Before and behind stairs people turn a little away from their first and last step.
  const joints = Array.from({ length: last + 1 }, (_, i) => {
    const before = legs[i - 1], after = legs[i], put = (id, n, u, v, y) => { points[own(id)] = [at0 + n, u, v, y]; return own(id); };
    if (!before) { // the first point lies in the hall below
      const v = after.stairs ? Corridor.lane(after) : 0;
      points[own('c0-')] = [0, ...into(stations[0], toWorld(after.frame, -APART, v)), after.y];
      return after.stairs ? [own('c0-')] : [own('c0-'), put('c0+', 0, APART, 0, after.y)];
    }
    if (after?.stairs) return [put(`c${i}-`, i, -APART, Corridor.lane(after), after.y)];
    if (!after && before.stairs) return [own('d0')]; // behind the door, see raised()
    if (before?.stairs) return [put(`c${i}+`, i - 1, before.long + APART, Corridor.lane(before), before.y2)];
    if (!after) return [put(`c${i}-`, i - 1, before.long - APART, 0, before.y2)];
    return [put(`c${i}`, i, 0, 0, after.y)];
  });
  // On a short landing between two stairs one point is enough.
  legs.forEach((leg, i) => {
    if (leg.stairs || leg.long > 2 * APART + 0.3 || !legs[i - 1]?.stairs || !legs[i + 1]?.stairs) return;
    const [a, c] = [joints[i][0], joints[i + 1][0]];
    points[a] = [at0 + i, leg.long / 2, middle(Corridor.lane(legs[i - 1]), Corridor.lane(legs[i + 1])), leg.y];
    delete points[c];
    joints[i + 1] = [a];
  });
  const begins = legs.findIndex((leg) => leg.id === first);
  // Is it outside the gates where a piece begins? That changes behind every row of them.
  let unpaid = outside(place.hall)[roomAt(place.hall, link)];
  for (const leg of legs) {
    leg.unpaid = unpaid;
    if (leg.gates !== undefined) unpaid = !unpaid;
  }
  // Through ticket gates there are as many ways as lanes.
  const lanes = legs.map((leg, i) => (leg.gates === undefined ? [] : gateRow({ v0: -leg.half, v1: leg.half }).lanes.filter((v) => Math.abs(v) < leg.half - GATE.shut - 0.3)
    .map((v, n) => [-1, 1].map((k) => { const name = own(`k${i}${n}${k < 0 ? '-' : '+'}`); points[name] = [at0 + i, leg.gates + k * (GATE.long + CORNER), v, leg.y]; return name; }))));
  const rows = [[]];
  joints.forEach((at, i) => {
    const before = rows.at(-1).at(-1), through = lanes[i - 1] ?? [];
    for (const lane of through) links.push([before, ...lane, at[0]]);
    if (through.length) rows.push([]);
    rows.at(-1).push(...at.filter((id) => !rows.at(-1).includes(id)));
  });
  if (!legs[last - 1].stairs) rows.at(-1).push(own('d0'));
  links.push(...rows);
  // No other way leads over this point, so nothing leads away from it.
  legs.forEach(({ others, y }, i) => {
    if (!others) return;
    if (points.others) throw new Error(`The ways from ${stations[0].name} have two places for the other lines`);
    points.others = [at0 + i, ...others, y];
    oneWay.push(...[joints[i].at(-1), joints[i + 1][0]].map((id) => [id, 'others']));
    goals.others = ['others'];
  });
  legs.forEach((leg, i) => {
    const { id, frame, half, high, long, y, y2, stairs, deep = false, top: street, home = deep ? 0 : f, max } = leg, up = y2 >= y, wide = (bend) => Math.abs(bend) * half + SEAM;
    const [u0, u1, v0, v1] = leg.box ?? [-wide(leg.start), long + wide(leg.end), -half, half];
    frames.push(frame);
    leg.f = at0 + i;
    const at = [...new Set([...joints[i], ...lanes[i].flat(), ...joints[i + 1], ...(i === last - 1 ? [own('d0')] : []), ...(leg.others ? ['others'] : [])])];
    parts.push({ id, f: leg.f, home, way: f, u0, u1, v0, v1, y: Math.min(y, y2), high, at, leg: start + i, unpaid: leg.unpaid, ...(leg.gates === undefined ? {} : { row: leg.gates }),
      ...(stairs ? { y2: Math.max(y, y2), along: 'u', foot: up ? 0 : long, head: up ? long : 0, rail: true, split: half * 2 > WIDE } : {}),
      ...(deep ? { deep } : {}), ...(street === undefined ? {} : { top: street }), ...(max ? { max } : {}), ...(leg.others ? { change: true } : {}), ...(begins >= 0 && i >= begins ? { own: true } : {}) });
  });
}

// Where stairs come up out of the ground: from near their foot one sees what is above it, and from their head what is below.
function openings({ parts }, { f, st, legs }) {
  const part = (n) => parts.find((q) => (legs[n] ? q.f === legs[n].f : q.id === nameAt('upper', f)));
  const near = (n, x, z) => (part(n).sees ??= []).push([...into(legs[n]?.frame ?? st, [x, z]), SEES]);
  // The whole piece behind them, and of the hall there only what is near.
  const behind = (n) => { if (legs[n]) part(n).hole = true; else near(n, ...toWorld(legs[n - 1].frame, legs[n - 1].long, 0)); };
  legs.forEach((leg, i) => {
    if (leg.top === undefined) return;
    for (let n = i - 1, far = 0; n >= 0 && far < SEES && !legs[n].stairs; far += legs[n--].long) near(n, leg.frame.x, leg.frame.z);
    behind(i + 1);
    // From more stairs behind a short landing one looks down there, too, and still from where these end.
    if (!(legs[i + 1]?.long < SEES && legs[i + 2]?.stairs)) return;
    behind(i + 2);
    near(i + 3, ...toWorld(legs[i + 2].frame, legs[i + 2].long, 0));
  });
}

// ---------- the raised station ----------

// On which sides of a raised platform a track is: -1 where v is lower, 1 where it is higher.
const besides = (edges) => [-1, 1].filter((k) => edges[k < 0 ? 0 : 1] >= 0);

function raised({ stands, points, links, parts, goals, starts, doors, ends, platforms }, { f, st, L, bridges = [], top, high, legs }) {
  const own = (id) => nameAt(id, f), key = (id) => keyOf(f, id);
  const exits = st.exits.map((e) => { const shape = exitShape(L, e, 7); return { ...e, u: shape.corner[0], shape }; }), galleries = galleriesOf(exits), spots = [];
  const add = (id, u, v, near) => { points[own(id)] = [f, u, v, top, near]; spots.push(own(id)); };
  // The door: where the passage ends, in the wall it comes to.
  const { frame, long, half } = legs.at(-1), [du, dv] = into(st, toWorld(frame, long, 0)), U = L.hall.u, off = [[Math.abs(dv - L.v0), 'v', -1], [Math.abs(dv - L.v1), 'v', 1], [Math.abs(du + U), 'u', -1], [Math.abs(du - U), 'u', 1]].sort((p, q) => p[0] - q[0])[0];
  if (off[0] > 0.5) throw new Error(`The passage to ${st.name} ends ${off[0].toFixed(1)} m from its hall, at ${du.toFixed(1)}, ${dv.toFixed(1)}`);
  if (off[1] === 'v') doors.push([off[2], du - half, du + half, f]);
  else ends.push([off[2], dv - half, dv + half, f]);
  add('d0', ...into(st, toWorld(frame, long + 1.3, legs.at(-1).stairs ? Corridor.lane(legs.at(-1)) : 0)));
  // Around the gates and the stairs, and whatever else stands there
  const { boxes, turns } = planOf({ L, exits, galleries, own: { file: { doors: bridges } }, st, stands: stands[f] });
  turns.forEach(([u, v], i) => add(`t${i}`, u, v));
  // The ways to the street, as in Stations.way().
  exits.forEach(({ u, shape: { start, corner, top: edge, step, gallery } }, i) => {
    const way = [[edge[0] - step[1] * STEPS, edge[1] + step[0] * STEPS], corner, start, ...(gallery ? [[u, gallery.v]] : [])], door = gallery ? [gallery.u0, gallery.v] : way.pop();
    way.forEach(([a, c], n) => (points[own(`x${i}${n}`)] = [f, a, c, top]));
    add(`x${i}5`, ...door);
    links.push([...way.map((_, n) => own(`x${i}${n}`)), own(`x${i}5`)]);
    goals[own(`x${i}`)] = [own(`x${i}0`)];
  });
  // On from the door of an exit over a footbridge, see shared/footways.js: as further exits behind those. Only the length counts here.
  (st.footways ?? []).forEach(({ u, side, way }, n) => {
    const i = exits.length + n, door = exits.findIndex((e) => e.u === u && e.side === side), ids = way.map((_, k) => own(k ? `x${i}${k === way.length - 1 ? 0 : `-${k}`}` : `x${i}5`));
    way.forEach(([x, z], k) => (points[ids[k]] = [f, ...into(st, [x, z]), top]));
    links.push([...ids.reverse(), own(`x${door}5`)]);
    goals[own(`x${i}`)] = [own(`x${i}0`)];
  });
  goals[own('exits')] = exits.map((_, i) => own(`x${i}0`));
  // Up to the platforms
  const heads = L.platforms.map(() => []);
  L.stairs.forEach(({ platform, v, u0, u1 }, i) => {
    const k = Math.sign(u1 - u0), [a, c] = order(u0, u1);
    add(`f${i}`, u0 - k * 1.3, v + STEPS);
    points[own(`a${i}`)] = [f, u1 + k * 0.9, v + STEPS, high];
    links.push([own(`f${i}`), own(`a${i}`)]);
    heads[platform].push(own(`a${i}`));
    parts.push({ id: own(`stairs${platform + 1}`), f, u0: a, u1: c, v0: v - STAIR / 2, v1: v + STAIR / 2, y: top, y2: high, foot: u0, head: u1, along: 'u', high: 3.3, shaft: true, unpaid: false, at: [own(`f${i}`), own(`a${i}`)] });
  });
  const free = views(spots.map((id) => points[id].slice(1, 3)), boxes);
  for (const pair of free) links.push(pair.map((i) => spots[i]));
  // Its gates stand close behind the doors to the street, wherever these are: on which side of them somebody is, it does not say.
  parts.push({ id: own('upper'), f, u0: -U, u1: U, v0: L.v0, v1: L.v1, y: top, high: 3.35, max: 3.2, side: 0, at: spots });
  L.platforms.forEach(({ a, b, edges }, i) => {
    const at = [...heads[i]], flights = L.stairs.map((q, n) => ({ ...q, n })).filter((q) => q.platform === i), end = L.long + 5;
    // Beside the stairs, where the tracks are
    for (const k of besides(edges)) {
      const beside = (u) => middle(flights[0].v + (k * STAIR) / 2, k < 0 ? a(u) : b(u)), row = [];
      for (const q of flights) {
        const u = q.u1 + Math.sign(q.u1) * 1.9, name = own(`a${q.n}${k < 0 ? '-' : '+'}`);
        points[name] = [f, u, beside(u), high];
        links.push([own(`a${q.n}`), name]);
        row.push(name);
      }
      const mid = own(`m${i}${k < 0 ? '-' : '+'}`);
      points[mid] = [f, 0, beside(0), high];
      links.push([row[0], mid, row[1]]);
      at.push(...row, mid);
    }
    const us = Array.from({ length: 21 }, (_, n) => end * (n / 10 - 1));
    parts.push({ id: own(`platform${i + 1}`), f, u0: -end, u1: end, v0: Math.min(...us.map(a)) - 1.2, v1: Math.max(...us.map(b)) + 1.2, y: high, high: 3.35, max: 3.8, unpaid: false, at, platform: i });
    goals[key(i)] = heads[i];
    starts[key(i)] = own('d0');
    platforms[f].push(key(i));
  });
  goals[key()] = L.platforms.length > 1 ? [own('d0')] : goals[key(0)];
}

// ---------- what is written there ----------

const and = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} or ${list.at(-1)}` : `${list[0]}`);

// What each goal is called on the signs. A platform with trains in both directions has the numbers of both.
function boards({ place, stations, layouts, boards: out, trains }) {
  const { names, lines, ends, numbers } = place;
  for (const f of stations.keys()) {
    const all = { lines: lines[f], title: names[f], text: ends[f].join('  ·  ') };
    out[keyOf(f)] = all;
    layouts[f].platforms.forEach((q, i) => {
      const mine = [...new Set(stations[f].stops.filter((s) => q.edges.includes(s.track)).map((s) => s.d))];
      out[keyOf(f, i)] = layouts[f].platforms.length > 1 ? { lines: lines[f], title: `Platform ${mine.map((d) => numbers[f][d]).join(' & ')}`, text: mine.map((d) => ends[f][d]).join('  ·  ') } : all;
      for (const s of stations[f].stops.filter((e) => q.edges.includes(e.track))) {
        const name = keyOf(f, `${i}to${s.d}`), code = stations[f].stops.filter((e) => e.d === s.d).map((e) => e.l);
        out[name] = { lines: lines[f], title: `Platform ${numbers[f][s.d]}`, text: ends[f][s.d] };
        trains[name] = [f, Math.min(...code), s.d];
      }
    });
  }
  stations[0].exits.forEach((e, i) => (out[`o${i}`] = { exit: e.name, lines: [], title: 'Keluar', text: 'Exit' }));
  stations.forEach((st, f) => { if (f) st.exits.forEach((e, i) => (out[nameAt(`x${i}`, f)] = { exit: e.name, lines: [], title: 'Keluar', text: 'Exit' })); });
  for (let f = 1; f < stations.length; f++) out[nameAt('exits', f)] = { lines: [], title: 'Keluar', text: 'Exit' };
  out.out = out.exits;
  if (place.others) out.others = place.others;
}

// face: which way people walk who read the front, as [along u, along v] of the frame. from: the point where people turn who read it.
function signs(p) {
  const { place, stations, layouts, parts, ways, doors, ends, signs: out } = p, { foot } = WELL, [K] = layouts;
  const narrow = (part, lines) => (part.leg !== undefined && (part.v1 - part.v0 < 4 || (lines > 1 && part.high < 3.3))) || part.side !== undefined || (part.platform !== undefined && !part.deep);
  // Up to where one changes to the other lines, the way to the other station is the way to them, too.
  const to = ways.find(({ legs }) => legs.some((leg) => leg.others)), there = to?.legs.findIndex((leg) => leg.others), theirs = to && [keyOf(to.f), ...to.L.platforms.map((_, i) => keyOf(to.f, i))];
  const both = ({ f, way }, goals) => {
    if (!to || (way ?? (f || to.f)) !== to.f) return goals;
    const here = way ? to.legs.findIndex((leg) => leg.f === f) : f ? to.legs.length : -1, at = goals.findLastIndex((g) => (g === 'low' ? here >= there : theirs.includes(g) && here <= there));
    return at < 0 ? goals : [...goals.slice(0, at + 1), 'others', ...goals.slice(at + 1)];
  };
  const hang = (id, u, v, [a, c], front, back = [], [from, turn] = [], more = {}) => {
    const part = parts.find((q) => q.id === id);
    [front, back] = [both(part, front), both(part, back)];
    const lines = Math.max(front.length, back.length), base = { part: id, f: part.f, u, v, floor: part.y, lines, wide: narrow(part, lines) ? 2.3 : 2.9, ...more };
    if (front.length) out.push({ ...base, face: [a, c], show: front, from });
    if (back.length) out.push({ ...base, face: [-a + 0, -c + 0], show: back, from: turn, ...(front.length ? { back: true } : {}) });
  };
  // For people who walk along u (s): is a track with higher or lower v (k) to their right or left?
  const hand = (s, k) => (s * k > 0 ? 'right' : 'left');
  // The trains at the two edges of a platform for people who walk along u (s), at v.
  const trains = (f, i, s, v, u) => {
    const q = layouts[f].platforms[i];
    return q.edges.flatMap((track, n) => {
      const here = stations[f].stops.filter((e) => e.track === track), stop = here.find((e) => e.edge !== 'last') ?? here[0]; // at the end of a line: the train that leaves
      return stop ? [[keyOf(f, `${i}to${stop.d}`), hand(s, Math.sign((n ? q.b(u) : q.a(u)) - v))]] : [];
    });
  };

  // The platform below: over both ways along it, and before the escalators
  const q = K.platforms[0], up = ways.map(({ f }) => keyOf(f)), aside = (u, k) => middle(q.a(u), q.b(u)) + k * (0.3 + 0.275 * (q.b(u) - q.a(u)));
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      const [near, by] = [s * (place.near ?? 6.4), place.by === null ? null : s * (foot + (place.by ?? 1.7))]; // where one turns to the escalator
      hang('platform', near, aside(near, k), [s, 0], up, trains(0, 0, -s, aside(near, k), near).filter(([, side]) => side === hand(-s, k)));
      if (by !== null) hang('platform', by, aside(by, k), [s, 0], up, up, [], { over: up.length > 1 ? undefined : 3.36 });
    }
    hang('platform', s * (foot + 0.5), 0, [-s, 0], [...up, 'out'], trains(0, 0, s, 0, s * foot));
  }

  // The hall below
  for (const [id, ...rest] of place.signs) hang(id, ...rest);

  for (const way of ways) onWay(way);

  function onWay({ f, L, legs }) {
    const high = keyOf(f), upper = nameAt('upper', f);
    // The passage: where it begins, before every turn and all stairs, and now and then in between
    legs.forEach((leg, i) => {
      if (leg.stairs || place.signs.some(([id]) => id === leg.id)) return;
      const { id, long } = leg, before = legs[i - 1], after = legs[i + 1], at = [];
      if (!before || before.stairs) at.push(0.7);
      else if (Math.abs(leg.turn) > 45) at.push(0.7 + leg.half * Math.abs(leg.start));
      const end = !after || after.stairs ? long - 0.7 : Math.abs(after.turn) > 45 ? long - 0.7 - leg.half * Math.abs(leg.end) : null;
      if (end !== null && after && (!at.length || end - at[0] > 4)) at.push(end);
      const [from, to] = [at[0] ?? 0, at.length > 1 ? at.at(-1) : long], n = Math.floor((to - from) / EVERY);
      for (let k = 1; k <= n; k++) at.push(from + ((to - from) * k) / (n + 1));
      for (const u of at) hang(id, u, 0, [1, 0], [high], ['low']);
    });

    // The raised hall: a board on each side of the frame of its door, outside for those who come and inside for those who go. One
    // that hangs in the hall would be hidden behind the frame for those who come. thick: from the middle of the wall
    const frame = (u, v, [a, c], thick) => {
      for (const [k, goal, strip] of [[1, high, legs.at(-1).high], [-1, 'low', parts.find((q) => q.id === upper).high]]) hang(upper, u + a * k * thick, v + c * k * thick, [-a * k + 0, -c * k + 0], [goal], [], [], { flat: true, strip });
    };
    for (const [side, u0, u1, g] of doors) if (g === f) frame(middle(u0, u1), (side < 0 ? L.v0 : L.v1) - side * 0.06, [0, side], 0.08);
    for (const [side, v0, v1, g] of ends) if (g === f) frame(side * (L.hall.u - 0.06), middle(v0, v1), [side, 0], 0.02);
    // Where the stairs begin, and opposite the gates
    const all = nameAt(stations[f].exits.length > 1 ? 'exits' : 'x0', f);
    for (const { platform, v, u0, u1 } of L.stairs) {
      const s = Math.sign(u1);
      hang(upper, u0 - s * 0.6, v, [s, 0], [keyOf(f, platform)], ['low', all]);
      // On the platforms: down to the other line and the street on one side, the trains on the other
      const id = nameAt(`platform${platform + 1}`, f), edges = L.platforms[platform];
      hang(id, u1 + s * 0.3, v, [-s, 0], ['low', all], trains(f, platform, s, v, u1));
      for (const k of besides(edges.edges)) {
        const by = (u) => middle(v + (k * STAIR) / 2, k < 0 ? edges.a(u) : edges.b(u)), mine = (dir, u) => trains(f, platform, dir, by(u), u).filter(([, side]) => side === hand(dir, k));
        const far = Math.min(30, L.long - 5); // a monorail platform is short
        hang(id, s * far, by(s * far), [-s, 0], ['low'], mine(s, s * far));
        hang(id, s * 13, by(s * 13), [s, 0], ['low'], mine(-s, s * 13)); // just before the head of the stairs
      }
    }
  }
}

// ---------- what the guide says ----------

function sentences({ place: { names, lines, numbers, paid = true, say: own = {} }, stations, layouts, parts, legs, ways, words }) {
  const follow = (f) => `Follow number ${and(lines[f])}`, short = (f) => names[f].replace(/ Lines?$/, '');
  const goals = layouts.flatMap((L, f) => L.platforms.map((_, i) => [f, i]));
  for (const [f, i] of goals) {
    const say = (words[keyOf(f, i)] = {});
    const mine = [...new Set(stations[f].stops.filter((s) => layouts[f].platforms[i].edges.includes(s.track)).map((s) => numbers[f][s.d]))];
    const last = `Go ${f ? 'up' : 'down'} to ${mine.length > 1 ? 'the platform' : `platform ${mine[0]}`}: {train}`;
    for (const part of parts) {
      const { id, leg, y2 } = part;
      // Down to the hall below, also for those who came up another way than theirs
      const down = !f || (part.way ?? (part.f || f)) !== f, words = own[id] ? own[id][f ? (f === 1 ? 0 : f) : 1] : legs[leg]?.words?.[down ? 1 : 0];
      if (part.exit !== undefined) say[id] = follow(f);
      else if (words) say[id] = words;
      else if (leg !== undefined) say[id] = y2 === undefined ? `Go along the passage. ${follow(f)}` : `Go ${down ? 'down' : 'up'} the stairs. ${follow(f)}`;
      else if (part.room !== undefined && part.unpaid) say[id] = `Go in through the gates. ${follow(f)}`;
      else if (part.f === 0) say[id] = !f ? last : id === 'platform' || id === 'escalator' ? `Go up the escalator. ${follow(f)}` : `${paid ? 'Stay inside the gates' : `Go through the gates to the ${short(f)}`}. ${follow(f)}`;
      else if (!down && ['upper', `stairs${i + 1}`, `platform${i + 1}`].some((name) => id === nameAt(name, f))) say[id] = last;
      else if (part.side !== undefined) say[id] = `${paid ? 'Stay inside the gates' : 'Go out through the gates'}. ${follow(f)}`;
      else say[id] = down ? `Go down the stairs. ${follow(f)}` : `Go down and cross over to platform ${mine.join(' or ')}`;
    }
  }
  // To the lines without a way of their own. Everywhere else it is enough to say to which one they change.
  const { legs: there } = ways.find((way) => way.legs.some((leg) => leg.others)) ?? { legs: [] };
  words.others = Object.fromEntries(there.slice(0, Math.max(0, there.findIndex((leg) => leg.others))).map(({ id, words: own }) => [id, own?.[2] ?? own?.[0]]));
}
