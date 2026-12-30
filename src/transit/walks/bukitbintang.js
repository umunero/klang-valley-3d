// The way on foot through the MRT station Bukit Bintang (KG18A): from the street through the glass house of every Pintu down to the hall, through the gates to
// both platforms, back up, and from one platform to the other, all without a dark moment. The other files here lead from one station to another, this one
// stays in one. Nothing is drawn from it: the files of the station in src/stations/bukitbintang build its rooms. It says in which of them somebody is, how
// high the ceiling is there, where to go and what to do. All sizes and coordinates come from plan.js there.

import { GATE, gateRow } from '../../../shared/station.js';
import { BEHIND, BOX, CEILINGS, CLIMBS, COLUMNS, EDGE, ESCALATOR, ESCALATORS, FLOORS, GATES, HALL, HALL_WALL, MACHINES, OPENINGS, OVER, PLATFORM, RED, ROPES, SHAFT, SHOPS, SIDE_OPENING, SIDE_STAIR, STAIRS } from '../../stations/bukitbintang/plan.js';
import { floorOf } from '../rooms.js';
import { BODY, views } from '../turns.js';

const TURN = ESCALATOR.plate + 0.3; // so far from the slope of an escalator people turn to it, and away from it
const PAST = (EDGE + COLUMNS.v - COLUMNS.wide / 2) / 2; // the middle of the way past the escalators, on both platforms and in the hall
const BEYOND = (COLUMNS.v + COLUMNS.wide / 2 + HALL_WALL) / 2; // and of the other half of the hall, behind the columns
const BACK = Math.min(...BEHIND.lower.map(([, v]) => v)); // the platforms reach back into the niche of the lift
const SLOPE = Math.sqrt(3); // metres forward for every metre up
const FOOT = ESCALATOR.rail; // from the mouth of a way to the street to its first step. With less than that escalators stand out into the hall
const HOUSE = 3; // so high the camera may go in the glass houses at the street, before it is in their roof
const STREET = 0.3; // so far below the level floor in a house the rooms below ground begin
const SEEN = 7; // metres from the mouth of a way in the hall: from there on the camera can see the daylight at its other end
const NEAR = 12; // metres from the door of a house at the street: from there on the camera can see down into the hall
const FAR = 45; // metres: points in the hall that are further apart are not linked, there are others in between

// Where people turn in the hall, besides the points at the escalators, the gates and the ways to the street: inside the gates past the
// escalators and behind the columns, then outside them towards Lot 10 and Pavilion, then towards Low Yat and Jalan Alor.
const SPOTS = [
  ...[-38.6, -33, -26, -20.2, -12.4, -4.7, 0.4, 5.5, 13, 21, 25.4, 29.4].map((u) => [u, PAST]), ...[-38.6, -28.2, -17, -5.6, 5.6, 17, 25].map((u) => [u, BEYOND]),
  [-50.8, -5], [-50.8, 1], [-60, 0.6], [-61, -8], [-70.6, 0.8], [-71.6, 5.4], [-80, 0.8], [-91, 1], [-98.5, -4], [-103, -8], [-108, 0.5], [-116, 1.6], [-118, -7.5], [-125.2, -5.4], [-131, -8], [-133.8, -12.9],
  [34.6, -0.7], [38, -4.5], [41.4, -8.2], [43, -12.5], [42, -0.8], [49, 1], [55.5, 1], [62.4, 0.9], [66.6, 2.4], [69, 6.4],
];

const order = (a, b) => [Math.min(a, b), Math.max(a, b)];
const cross = ([a, b], [c, d], [e, f]) => (c - a) * (f - b) - (d - b) * (e - a);
const beside = ([u, v], [a, b], [c, d]) => {
  const t = Math.min(1, Math.max(0, ((u - a) * (c - a) + (v - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)));
  return Math.hypot(a + (c - a) * t - u, b + (d - b) * t - v);
};
// How close the straight way from p to q comes to a wall from a to b
const apart = (p, q, a, b) => (cross(p, q, a) * cross(p, q, b) < 0 && cross(a, b, p) * cross(a, b, q) < 0 ? 0 : Math.min(beside(p, a, b), beside(q, a, b), beside(a, p, q), beside(b, p, q)));
// Is it more than `more` away from that wall, already by where both begin and end? That is quick, and true for most walls.
const aside = (p, q, a, b, more, k) => Math.min(p[k], q[k]) - Math.max(a[k], b[k]) > more || Math.min(a[k], b[k]) - Math.max(p[k], q[k]) > more;
const keeps = (p, q, a, b, more) => aside(p, q, a, b, more, 0) || aside(p, q, a, b, more, 1) || apart(p, q, a, b) > more;

// The middles of the lanes of a row of gates. Where the plan says which of them are open it is these.
const lanesOf = (gate) => gate.aisles ?? gateRow(gate).lanes;

function build([st]) {
  const at = (level) => st.ys[0] + FLOORS[level], mid = at('hall'), points = {}, links = [], oneWay = [], parts = [], frames = [];
  const goals = {}, starts = {}, words = {}, low = [[], []], arrive = [[], []], hall = [];
  const add = (id, u, v, y) => { points[id] = [0, u, v, y]; return id; };
  const boxes = OPENINGS.hall.map((ring) => { const us = ring.map(([u]) => u); return [Math.min(...us), Math.max(...us), RED, EDGE]; });
  const [[u00, v00], , [u11, v11], [u01], [, v01]] = SIDE_OPENING.hall; // this one has a corner
  boxes.push([u00, u11, v00, v01], [u01, u11, v01, v11]);

  // ---------- escalators ----------

  // Up on some and down on others: from the rooms one gets onto them only past the points before them.
  ESCALATORS.forEach(({ runs, v, low: from, high: to, foot, top }, i) => {
    const k = Math.sign(top - foot), way = [[foot - k * TURN, from], [foot, from], [top, to], [top + k * TURN, to]].map(([u, level], n) => add(`e${i}${'abcd'[n]}`, u, v, at(level)));
    const [u0, u1] = order(foot - k * ESCALATOR.rail, top + k * ESCALATOR.rail), wide = ESCALATOR.wide / 2, platform = from === 'lower' ? 0 : 1;
    oneWay.push(runs === 'up' ? way : [...way].reverse());
    parts.push({ id: `${runs}${platform}`, runs: runs === 'up' ? 1 : -1, f: 0, u0, u1, v0: v - wide, v1: v + wide, along: 'u', foot, head: top, y: at(from), y2: at(to), high: OVER, deep: true, unpaid: false, at: way });
    low[platform].push(way[0]);
    hall.push(way[3]);
    boxes.push([...order(top, top + k * ESCALATOR.rail), v - wide, v + wide]);
    if (runs !== 'down') return;
    arrive[platform].push(way[0]);
    starts[`low${platform}`] = way[1];
  });

  // How high the ceiling is over platform 2: under the slanted ceilings of the open shaft there is more room, and past the escalators it is high.
  const shaft = (u, v) => (Math.abs(u) > SHAFT.u1 ? CEILINGS.lower : v > EDGE ? SHAFT.high - FLOORS.lower : Math.min(SHAFT.high - FLOORS.lower, CEILINGS.lower + (SHAFT.u1 - Math.abs(u)) / SLOPE));

  // ---------- stairs from one platform to the other ----------

  // Over the first half the ceiling is slanted, over the second one flat, and behind that one looks up to the floor of platform 1 and through its opening.
  const [one, two] = STAIRS.halves, [u0, u1, v0, v1] = STAIRS.landing, [[[from]], [, [until]]] = OPENINGS.upper, open = FLOORS.upper + CEILINGS.upper;
  const over = (u, v) => (u > from ? open : v > STAIRS.wall[0] ? FLOORS.lower + shaft(u, v) : u > SHAFT.lane ? SHAFT.high : u > until ? SHAFT.dark : open);
  const half = ({ v, wide, foot, top: head, low: y, high: y2 }) => {
    const p = { id: 'stairs', f: 0, u0: Math.min(foot, head), u1: Math.max(foot, head), v0: v - wide / 2, v1: v + wide / 2, along: 'u', foot, head, y: at(y), y2: at(y2), deep: true, unpaid: false };
    return { ...p, high: (a, c) => st.ys[0] + over(a, c) - floorOf(p, a, c) };
  };
  const climb = [['s0', one.foot - 1.2, one.v, 'lower'], ['s1', one.top + 1.1, one.v, 'middle'], ['s2', two.foot + 1.1, one.v, 'middle'], ['s3', two.foot + 1.1, two.v, 'middle'], ['s4', two.top - 1.2, two.v, 'upper']].map(([id, u, v, level]) => add(id, u, v, at(level)));
  links.push(climb);
  parts.push({ ...half(one), at: climb.slice(0, 2) }, { ...half(two), at: climb.slice(3) }, { id: 'stairs', f: 0, u0, u1, v0, v1, y: at('middle'), high: (u, v) => over(u, v) - FLOORS.middle, max: 2.8, deep: true, unpaid: false, at: climb.slice(1, 4) });
  for (const [i, id] of [[0, 's0'], [1, 's4']]) {
    low[i].push(id);
    arrive[i].push(id);
  }

  // ---------- the stair right behind the gates, from the hall to platform 1 ----------

  // Over its lower half lies the floor of the hall, only over the foot the ceiling of the platform. One comes down through both openings.
  {
    const [lower, middle, upper] = SIDE_STAIR.flights, [turn, head] = SIDE_STAIR.landings, base = st.ys[0], open = FLOORS.hall + CEILINGS.hall, [, [begin]] = SIDE_OPENING.ceiling;
    const over = (u, y) => (y < middle.low ? (u > begin ? FLOORS.upper + CEILINGS.upper : SIDE_STAIR.roof) : u > u00 ? open : SIDE_STAIR.roof), u = (turn[0] + turn[1]) / 2;
    const way = [[upper.at, upper.top + 1.1, FLOORS.hall], [upper.at, middle.at, middle.high], [u, middle.at, lower.high], [u, lower.at, lower.high], [lower.foot + 1.2, lower.at, FLOORS.upper]].map(([p, q, y], n) => add(`t${n}`, p, q, base + y));
    const flight = ({ along, foot, top, at: mid, wide, low: y0, high: y1 }, ids) => {
      const [a, c] = order(foot, top), across = [mid - wide / 2, mid + wide / 2], [[p0, p1], [q0, q1]] = along === 'u' ? [[a, c], across] : [across, [a, c]];
      const y = (p, q) => y0 + ((y1 - y0) * ((along === 'u' ? p : q) - foot)) / (top - foot);
      return { id: 'steps', f: 0, u0: p0, u1: p1, v0: q0, v1: q1, along, foot, head: top, y: base + y0, y2: base + y1, high: (p, q) => over(p, y(p, q)) - y(p, q), max: 2.8, deep: true, unpaid: false, at: ids };
    };
    const landing = ([p0, p1, q0, q1], y, ids) => ({ id: 'steps', f: 0, u0: p0, u1: p1, v0: q0, v1: q1, y: base + y, high: (p) => over(p, y) - y, max: 2.8, deep: true, unpaid: false, at: ids });
    links.push(way);
    hall.push(way[0]);
    parts.push(flight(upper, way.slice(0, 2)), landing(head, middle.high, way.slice(0, 3)), flight(middle, way.slice(1, 3)), landing(turn, lower.high, way.slice(1)), landing([turn[1], middle.foot, turn[2], middle.at + middle.wide / 2], lower.high, way.slice(1, 4)), flight(lower, way.slice(3)));
    low[1].push(way[4]);
    arrive[1].push(way[4]);
  }

  // ---------- platforms ----------

  ['lower', 'upper'].forEach((level, i) => {
    const mine = ESCALATORS.filter((e) => e.low === level), y = at(level), [a, c] = [-1, 1].map((k) => k * (Math.max(...mine.filter((e) => e.foot * k > 0).map((e) => e.foot * k)) + TURN));
    const row = [-42, -33, a, -12, 0, 12, c, 33, 42].map((u, n) => add(`p${i}${n}`, u, PAST, y)), turn = add(`p${i}s`, a, i ? two.v + 1.8 : one.v, y);
    links.push(row, [row[2], turn, i ? 's4' : 's0']);
    if (i) { // past the post that stands before the stair
      row.push(add('p1t', points.t4[1], PAST, y));
      links.push([row[0], 'p1t', row[1]], ['p1t', 't4']);
    }
    ESCALATORS.forEach((e, n) => { if (e.low === level) links.push([row[e.foot < 0 ? 2 : 6], `e${n}a`]); });
    parts.push({ id: `platform${i}`, f: 0, u0: PLATFORM.u0, u1: PLATFORM.u1, v0: BACK, v1: PLATFORM.doors + 1.2, y, high: i ? CEILINGS.upper : shaft, deep: true, unpaid: false, platform: i, at: [...low[i], ...row, turn] });
    goals[`low${i}`] = arrive[i];
  });

  // ---------- the hall ----------

  SPOTS.forEach(([u, v], i) => hall.push(add(`h${i}`, u, v, mid)));
  goals.shop = SHOPS.map(([u, v], i) => add(`m${i}`, u, v, mid)); // at the ticket machines, outside the gates
  hall.push(...goals.shop);
  for (const p of COLUMNS.hall) {
    const [u, v] = Array.isArray(p) ? p : [p, COLUMNS.v];
    boxes.push([u - COLUMNS.long / 2, u + COLUMNS.long / 2, v - COLUMNS.wide / 2, v + COLUMNS.wide / 2]);
  }
  boxes.push(MACHINES, [Math.min(...ROPES.map(([u]) => u)), Math.max(...ROPES.map(([u]) => u)), Math.min(...ROPES.map(([, v]) => v)), HALL_WALL + 4]); // behind the ropes nobody walks
  // Beside the rows of gates railings close the way, up to the walls, the desks and the column.
  const us = HALL.map((p) => p[0]), vs = HALL.map((p) => p[1]), [u0h, u1h, v0h, v1h] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  const [east, west, single] = GATES, [[[, fence], [corner]]] = west.fences, [[[, rail]]] = single.fences;
  boxes.push([east.u - GATE.long, east.u + GATE.long, v0h, v1h], [west.u - GATE.long, west.u + GATE.long, fence, rail], [single.u - GATE.long, single.u + GATE.long, rail, v1h]);
  boxes.push([corner, west.u, fence - 0.05, fence + 0.05], [single.u, west.u, rail - 0.05, rail + 0.05]);
  GATES.forEach((gate, n) => {
    const { u, counter: c } = gate;
    if (c) boxes.push([c.u - c.r, c.u + c.r, c.v - c.r, c.v + c.r]);
    lanesOf(gate).forEach((v, i) => {
      const lane = [-1, 1].map((k) => add(`g${n}${i}${k < 0 ? '-' : '+'}`, u + k * (GATE.long + 0.5), v, mid));
      hall.push(...lane);
      links.push(lane);
    });
  });

  // The ways to the street, each in a frame of its own: from its mouth in the wall of the hall up. People go up on the escalator where there is one, and come in
  // on the stairs or on the one that runs down. At the top they turn on the level floor in the glass house, and the way ends in the street right before its door.
  // Pintu C has stairs of their own besides: nobody is led there, but who is on them goes on up or down.
  // rail: it is narrow there, so the camera stays straight behind people. Past their shoulder a wall was in its way right where the stairs begin, and it came closer all at once.
  const names = st.exits.map((e) => e.name), base = st.ys[0], houses = [], mouths = [], climbs = names.map(() => []), peeks = [];
  for (const way of CLIMBS) {
    const { name, at: [u, v], dir: [a, c], half: wide, foot, flights, landing, street } = way, i = names.indexOf(name), main = way.door !== undefined, o = `o${i}${main ? '' : 's'}`, f = 1 + frames.length;
    const lead = (kind) => flights.find((q) => q.kind === kind) ?? flights.find((q) => q.kind === 'stairs'), up = lead('up'), come = lead('down'), top = base + street, turn = Math.max(...way.top.map((q) => q.ends[1])) + 0.9;
    const out = foot < FOOT && flights.some((q) => q.kind !== 'stairs'), from = out ? foot - FOOT - 1.4 : -1.4; // some escalators stand out into the hall
    const point = (id, s, q, y) => { points[o + id] = [f, s, q, base + y]; return o + id; };
    frames.push({ x: st.x + st.tx * u - st.tz * v, z: st.z + st.tz * u + st.tx * v, tx: st.tx * a - st.tz * c, tz: st.tz * a + st.tx * c });
    mouths.push([u, v, SEEN]);
    climbs[i].push(way);
    // 0: before the first step of the way up, h: on the level floor at its head, k: at the head of the way down, 2: where one comes in, 1: out in the street
    const low = point(0, from, up.q, way.floor), inn = point(2, from - (up === come ? 0.6 : 0), come.q, way.floor), last = way.top[0].q, high = point('h', turn, main ? up.q : last, street), down = up === come ? high : point('k', turn, come.q, street);
    if (out) boxes.push([...order(u, u - a * (FOOT - foot)), ...order(v - wide, v + wide)]); // they lead along the hall
    hall.push(inn);
    const room = (q, more) => ({ id: 'out', rail: true, said: `out${i}`, exit: i, f, home: 0, v0: q.q - q.wide / 2, v1: q.q + q.wide / 2, deep: true, unpaid: true, top: top - STREET, ...more });
    // How high it is over the steps: up to the ceiling, and where that ends to the roof of the house
    const lane = (q, at) => {
      const stairs = q.kind === 'stairs', part = room(q, { u0: q.from === foot ? 0 : q.from, u1: q.y1 === street ? q.head : q.to, along: 'u', foot: q.from, head: q.to, y: base + q.y0, y2: base + q.y1, at });
      if (stairs) part.line = q.f.ramps.flatMap((r) => [[q.from + r.a, base + r.y0], [q.from + r.b, base + r.y1]]);
      else part.runs = q.kind === 'up' ? 1 : -1;
      part.high = (s) => (s < way.tail ? base + way.ceiling(s) : top + HOUSE) - floorOf(part, s, 0);
      parts.push(part);
    };
    if (main) {
      const { porch } = way, end = point(1, ...way.from(...way.goal), street - (porch?.up ?? 0)), door = porch ? point('f', ...way.from(...porch.front), street) : end, [far] = way.from(way.door, 0), [, mid] = way.from(0, 0);
      const house = { id: 'house', rail: true, said: `house${i}`, exit: i, f, home: 0, y: top, high: HOUSE, deep: true, unpaid: true };
      peeks.push([0, ...way.spot(...points[door].slice(1, 3)), top, NEAR]);
      goals[o] = [end];
      starts.both ??= inn;
      hall.push(low);
      links.push([door, high], ...(down === high ? [[low, high, inn]] : [[door, down], [high, down]]));
      if (down !== high) oneWay.push([low, high], [down, inn]);
      for (const q of flights) lane(q, [...new Set([...(q === up ? [low, high] : []), ...(q === come ? [down, inn] : [])])]);
      houses.push({ ...house, u0: Math.min(...way.top.map((q) => q.head)), u1: far, v0: mid - way.w, v1: mid + way.w, top: top - STREET, at: [...new Set([door, high, down])] });
      // An opening in its long side has a floor before it, and steps at both ends of that. They are out in the street already, but people there still go on where they lead.
      if (porch) {
        const { floor: [x0, x1], z: [z0, z1], steps, up: high } = porch, s = (x) => way.from(x, 0)[0], q = (z) => way.from(0, z)[1];
        const part = (a, c, more) => houses.push({ ...house, u0: s(Math.max(a, c)), u1: s(Math.min(a, c)), v0: q(z1), v1: q(z0), top: top - 1, at: [end, door], ...more });
        links.push([end, door]);
        part(x0, x1);
        for (const [a, c] of [[x0 - steps, x0], [x1 + steps, x1]]) part(a, c, { along: 'u', foot: s(a), head: s(c), y: top - high, y2: top });
      }
    } else {
      // Their landing lies between two flights, the upper one beside the lower one.
      const { s0, s1, q0, q1, y } = landing, turning = point('l', (s0 + s1) / 2, (q1 + last) / 2 - 0.35, y), [lower, upper] = flights;
      links.push([turning, high]);
      oneWay.push([low, turning, inn], [high, `o${i}1`]);
      lane(lower, [low, turning, inn]);
      lane(upper, [turning, high]);
      parts.push(room({ q: (q0 + q1) / 2, wide: q1 - q0 }, { u0: s0, u1: s1, y: base + y, high: (s) => way.ceiling(s) - y, at: [turning] }));
    }
  }
  parts.push(...houses);

  // Which of the points in the hall see each other, past the openings, the gates, the columns and the walls
  const place = (id) => {
    const [f, u, v] = points[id], q = frames[f - 1];
    if (!f) return [u, v];
    const dx = q.x + q.tx * u - q.tz * v - st.x, dz = q.z + q.tz * u + q.tx * v - st.z;
    return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx];
  };
  const walls = [HALL, BOX].flatMap((ring) => ring.map((p, i) => [p, ring[(i + 1) % ring.length]])), stands = ([u, v]) => !boxes.some(([a, b, c, d]) => u > a - BODY && u < b + BODY && v > c - BODY && v < d + BODY) && walls.every(([a, b]) => beside([u, v], a, b) > BODY);
  const free = hall.filter((id) => stands(place(id))), spots = free.map(place);
  for (const id of hall) if (!free.includes(id)) delete points[id];
  const known = links.filter((row) => row.every((id) => points[id])); // a lane behind which a column stands is none
  for (const [i, k] of views(spots, boxes)) if (Math.hypot(spots[i][0] - spots[k][0], spots[i][1] - spots[k][1]) < FAR && walls.every(([a, b]) => keeps(spots[i], spots[k], a, b, BODY))) {
    // To a machine, but no further from there: else a way to somewhere else would lead past it.
    const pair = [free[i], free[k]], at = pair.filter((id) => goals.shop.includes(id));
    if (!at.length) known.push(pair);
    else if (at.length < 2) oneWay.push(at[0] === pair[1] ? pair : [pair[1], pair[0]]);
  }

  // Inside the gates one has paid. The line runs from the gates along the railings: aslant to one desk, and round corners before the other.
  // So these halves of the hall are made of pieces, and the first one somebody is in counts.
  const slant = (id, [a, c], n) => Array.from({ length: n }, (_, i) => [id, ...order(...[i, i + 1].map((k) => a[0] + ((c[0] - a[0]) * k) / n)), v0h, a[1] + ((c[1] - a[1]) * (i + 0.5)) / n]);
  const pieces = [...slant('hall', east.fences[1], 4), ['lowyat', corner, west.u, v0h, fence], ['hall', east.u, west.u, v0h, rail], ['hall', east.u, single.u, rail, v1h], ['lot10', u0h, east.u, v0h, v1h], ['lowyat', single.u, u1h, v0h, v1h]];
  const sorted = { hall: [], lot10: [], lowyat: [] };
  free.forEach((id, i) => sorted[pieces.find(([, p0, p1, q0, q1]) => spots[i][0] >= p0 && spots[i][0] <= p1 && spots[i][1] >= q0 && spots[i][1] <= q1)[0]].push(id));
  for (const [id, p0, p1, q0, q1] of pieces) parts.push({ id, f: 0, u0: p0, u1: p1, v0: q0, v1: q1, y: mid, high: CEILINGS.hall, max: 4.2, deep: true, unpaid: id !== 'hall', sees: mouths.filter(([u, v, r]) => u > p0 - r && u < p1 + r && v > q0 - r && v < q1 + r), at: sorted[id] });
  goals.both = ESCALATORS.flatMap((e, i) => (e.runs === 'down' ? [`e${i}d`] : [])); // where the way to a platform begins

  // ---------- what the guide says ----------

  const number = (i) => 2 - i;
  for (const i of [0, 1]) {
    const to = `to platform ${number(i)}: {train}`, down = `Go down the escalator ${to}`, stairs = `Take the stairs ${i ? 'up' : 'down'} ${to}`, turn = `Go up to the hall, then down to platform ${number(i)}`, enter = `Go in through the gates, then down to platform ${number(i)}`, below = `Go down to the hall, in through the gates, then down to platform ${number(i)}`;
    // Down to platform 1 lead an escalator and a stair, whichever is nearer.
    words[`low${i}`] = { hall: i ? `Go down ${to}` : down, [`down${i}`]: down, steps: i ? `Go down the stairs ${to}` : `Go on ${to}`, stairs, [`down${1 - i}`]: stairs, [`platform${1 - i}`]: stairs, up0: turn, up1: turn, out: below, house: below, lot10: enter, lowyat: enter };
  }
  names.forEach((name, i) => {
    const [up, by, steps] = ['to the hall', 'the escalator', 'the stairs'].map((how) => `Go up ${how}, then out by exit ${name}`);
    words[`o${i}`] = { platform0: up, platform1: up, up0: by, up1: by, down0: up, down1: up, stairs: up, steps, hall: `Go out through the gates to exit ${name}`, [`out${i}`]: `Go up to the street by exit ${name}`, [`house${i}`]: `Go out to the street by exit ${name}` };
  });

  const lesson = { y: FLOORS.hall, gates: GATES, shops: SHOPS.map((spot) => ({ at: spot })) }; // see Hall.told()
  return { parts, points, links: known, oneWay, frames, goals, starts, words, lesson, climbs, peeks, hall: [u0h, u1h, v0h, v1h], signs: [], boards: {}, doors: [], ends: [], platforms: [['low0', 'low1']] };
}

export const BUKIT_BINTANG = {
  codes: ['KG18A'],
  numbers: [[2, 1]], // "Platform 2, Kwasa Damansara" is the lower one
  signed: { MR6: ['C', 'D'] }, // the signs in the hall send people to the monorail by these exits, so the guide does it too
  build,
};
