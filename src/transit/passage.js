// The way on foot between two stations behind the same gates: rooms, stairs and passages as points with
// links between them. It knows in which part somebody is, where to go next, how long it takes and what to
// say. It needs neither three.js nor the city, so the planner and the lesson use it too. What it looks like
// is in passageshape.js; the places themselves have files of their own, such as masjidjamek.js.

import { stationLayout, toWorld } from '../../shared/station.js';
import { smooth } from '../core/math.js';
import { MASJID_JAMEK } from './masjidjamek.js';

const PACE = 1.35; // metres a second on the flat
const CLIMB = 1.6; // seconds more for each metre up or down
const TALL = 2.6; // somebody this far above the floor of a part is not in it
const CLOSE = 0.9; // metres from a point that count as being there
const AHEAD = 27, BEHIND = 150; // degrees: which arrow a sign gets
const PLACES = [MASJID_JAMEK];

export class Passage {
  constructor(plan, stations) {
    this.plan = plan;
    this.stations = plan.codes.map((code) => stations.find((st) => Object.values(st.codes).includes(code)));
    this.layouts = this.stations.map(stationLayout);
    const { parts, points, links, signs } = plan.build(this.stations, this.layouts);
    this.parts = parts;
    this.points = Object.entries(points).map(([id, [f, u, v, y, near = 0.6]], i) => {
      const [x, z] = toWorld(this.stations[f], u, v);
      return { id, i, x, y, z, near };
    });
    this.at = new Map(this.points.map((p) => [p.id, p]));
    this.links = this.points.map(() => []);
    for (const row of links) {
      for (let i = 1; i < row.length; i++) {
        const a = this.at.get(row[i - 1]), b = this.at.get(row[i]), flat = Math.hypot(a.x - b.x, a.z - b.z), high = Math.abs(a.y - b.y);
        const g = { metres: Math.hypot(flat, high), seconds: flat / PACE + high * CLIMB };
        this.links[a.i].push({ to: b.i, ...g });
        this.links[b.i].push({ to: a.i, ...g });
      }
    }
    for (const p of parts) p.points = p.at.map((id) => this.at.get(id));
    this.found = new Map();
    // What is behind the reader does not need a sign, except where people come up facing the wrong way.
    for (const s of signs) s.rows = s.show.map((goal) => ({ goal, arrow: this.arrow(s, goal) })).filter((r) => r.arrow !== 'back' || s.show.length > 1);
    this.signs = signs.filter((s) => s.rows.length);
    this.now = { room: false, dark: 0, deep: false, open: true, view: { roof: 0, max: 0, sides: null } };
    const [a, b] = this.stations;
    this.x = (a.x + b.x) / 2;
    this.z = (a.z + b.z) / 2;
    this.r = Math.hypot(a.x - b.x, a.z - b.z) / 2 + 75;
  }

  // The part of the way somebody is in, or null.
  part(x, y, z) {
    if (Math.abs(x - this.x) > this.r || Math.abs(z - this.z) > this.r) return null;
    for (const p of this.parts) {
      const st = this.stations[p.f], dx = x - st.x, dz = z - st.z;
      const u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx;
      if (u < p.u0 || u > p.u1 || v < p.v0 || v > p.v1) continue;
      const up = y - floorOf(p, u, v);
      if (up > -0.8 && up < TALL) return p;
    }
    return null;
  }

  // From every point the next one on the way to a goal, and what is left from there.
  to(goal) {
    let way = this.found.get(goal);
    if (way) return way;
    const n = this.points.length, seconds = new Float64Array(n).fill(Infinity), metres = new Float64Array(n), next = new Int16Array(n).fill(-1), done = new Uint8Array(n);
    for (const id of this.plan.goals[goal]) seconds[this.at.get(id).i] = 0;
    for (;;) {
      let k = -1;
      for (let i = 0; i < n; i++) if (!done[i] && seconds[i] < Infinity && (k < 0 || seconds[i] < seconds[k])) k = i;
      if (k < 0) break;
      done[k] = 1;
      for (const g of this.links[k]) {
        if (seconds[k] + g.seconds >= seconds[g.to]) continue;
        seconds[g.to] = seconds[k] + g.seconds;
        metres[g.to] = metres[k] + g.metres;
        next[g.to] = k;
      }
    }
    this.found.set(goal, (way = { seconds, metres, next }));
    return way;
  }

  // The point to walk to from a place in a part. clear(p): is nothing in between?
  first(part, goal, x, y, z, clear = null) {
    const way = this.to(goal);
    let best = null, least = Infinity, spare = null, spared = Infinity;
    for (const p of part.points) {
      const d = Math.hypot(p.x - x, p.z - z, p.y - y), all = d / PACE + way.seconds[p.i];
      if (all < spared) [spare, spared] = [p, all];
      if (all < least && (!clear || clear(p))) [best, least] = [p, all];
    }
    let p = best ?? spare;
    for (let next; (next = this.points[way.next[p.i]]) && (passed(p, next, x, y, z) || (Math.hypot(p.x - x, p.z - z) < CLOSE && Math.abs(p.y - y) < 1)); ) p = next;
    return p;
  }

  // The exit of the raised station that is best for a place in the street, as a goal.
  exitFor(part, x, y, z, to) {
    const { exits } = this.stations[1];
    let best = 0, least = Infinity;
    exits.forEach((e, i) => {
      const way = this.to(`x${i}`), p = this.first(part, `x${i}`, x, y, z), end = this.points[this.at.get(this.plan.goals[`x${i}`][0]).i];
      const t = way.seconds[p.i] + (to ? (Math.hypot(end.x - to.x, end.z - to.z) * 1.3) / PACE : 0);
      if (t < least) [best, least] = [i, t];
    });
    return best;
  }

  // Can somebody who comes in there get to a platform without going back below the street?
  suits(station, exit, stop) {
    const f = this.stations.indexOf(station);
    return !f || this.to(this.goalOf(stop)).seconds[this.at.get(`x${exit}5`).i] < 60;
  }

  // The points from one of them to the goal.
  chain(from, goal) {
    const { next } = this.to(goal), out = [];
    for (let i = (typeof from === 'string' ? this.at.get(from) : from).i; i >= 0; i = next[i]) out.push(this.points[i]);
    return out;
  }

  // The goal for a train stop, or for a platform of one of the stations.
  goalOf(stop) {
    const f = this.stations.indexOf(stop.station);
    return this.plan.platforms[f][this.layouts[f].platforms.findIndex((p) => p.edges.includes(stop.track))];
  }

  // Time and length of the walk between two places: a stop, or a station if it does not matter which one.
  walk(from, to) {
    const goal = (q) => (q.station ? this.goalOf(q) : this.plan.platforms[this.stations.indexOf(q)][0]);
    const a = goal(from), b = goal(to);
    if (a === b) return null;
    const way = this.to(b), i = this.plan.goals[a].map((id) => this.at.get(id).i).reduce((p, q) => (way.seconds[q] < way.seconds[p] ? q : p));
    return { seconds: way.seconds[i], metres: way.metres[i] };
  }

  // What to do in a part of the way, in one short sentence. train: 'Ampang Line to Ampang'.
  say(part, goal, train = '') {
    const words = this.plan.words[goal]?.[part.id];
    return words ? words.replace('{train}', train) : null;
  }

  // The whole way in the same words, for the lesson.
  tell(from, to, train = '') {
    const goal = this.goalOf(to), start = this.goalOf(from), out = [];
    const ids = this.chain(this.nearestOf(start, goal), goal).map((p) => p.id);
    for (let i = 1; i < ids.length; i++) {
      const part = this.parts.find((p) => p.at.includes(ids[i - 1]) && p.at.includes(ids[i]));
      const text = part && this.say(part, goal, train);
      if (text && !out.includes(text)) out.push(text);
    }
    return out;
  }

  nearestOf(start, goal) {
    const { seconds } = this.to(goal);
    return this.plan.goals[start].map((id) => this.at.get(id)).reduce((a, b) => (seconds[b.i] < seconds[a.i] ? b : a));
  }

  // The arrow on a sign: ahead, left, right or back, with up or down where stairs begin.
  arrow(sign, goal) {
    const st = this.stations[sign.f], [x, z] = toWorld(st, sign.u, sign.v);
    const part = this.parts.find((p) => p.id === sign.part);
    let to = sign.via ? this.at.get(sign.via) : this.first(part, goal, x, sign.floor, z);
    const { next } = this.to(goal), [a, b] = sign.face;
    let dx = to.x - x, dz = to.z - z;
    let u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx;
    // The sign hangs just before this point: what counts is where it goes on.
    while (Math.hypot(u, v) < 1.4 && next[to.i] >= 0) {
      to = this.points[next[to.i]];
      dx = to.x - x;
      dz = to.z - z;
      u = dx * st.tx + dz * st.tz;
      v = -dx * st.tz + dz * st.tx;
    }
    const turn = (Math.atan2(a * v - b * u, a * u + b * v) * 180) / Math.PI;
    const way = Math.abs(turn) < AHEAD ? 'ahead' : Math.abs(turn) > BEHIND ? 'back' : turn > 0 ? 'right' : 'left';
    const rise = to.y - sign.floor;
    return way === 'ahead' && Math.abs(rise) > 1 ? (rise > 0 ? 'up' : 'down') : way;
  }

  // What the game has to know about somebody in a part of the way: whether they are below the ground, how
  // dark it is, what has to be drawn and how high the camera may go. The change between the city and the
  // rooms below happens in the closed stairs, where both are drawn.
  look(part, x, y, z) {
    const { now } = this, st = this.stations[part.f], dx = x - st.x, dz = z - st.z;
    const u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx;
    const top = part.top ?? (part.deep ? Infinity : -Infinity); // where the street begins
    now.room = y < top;
    now.dark = part.top ? 1 - smooth(part.top - 6, part.top + 1.5, y) : part.deep ? 1 : 0;
    now.deep = part.deep || !!part.top || !!part.hole;
    now.open = !part.deep || !!part.top || seesOut(part, u, v);
    now.view.roof = floorOf(part, u, v) + part.high - 0.35;
    now.view.max = part.max ?? 3.4;
    return now;
  }
}

// Is the city seen from a place in the rooms below, up the stairs that lead there?
function seesOut({ sees }, u, v) {
  if (sees) for (let i = 0; i < sees.length; i++) if (Math.hypot(u - sees[i][0], v - sees[i][1]) < sees[i][2]) return true;
  return false;
}

// Is somebody already between two points of the way?
function passed(a, b, x, y, z) {
  const dx = b.x - a.x, dz = b.z - a.z, t = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1);
  return t > 0 && t < 1 && Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < CLOSE && Math.abs(a.y + (b.y - a.y) * t - y) < 1.5;
}

// Height of the floor in a part. Stairs rise along u or v, from y at the foot to y2 at the head.
export function floorOf(p, u, v) {
  if (p.y2 === undefined) return p.y;
  const at = p.along === 'v' ? v : u;
  return p.y + (p.y2 - p.y) * Math.max(0, Math.min(1, (at - p.foot) / (p.head - p.foot)));
}

// The ways on foot of a network, by station number. They are worked out once.
const known = new WeakMap();
export function passages(stations) {
  let out = known.get(stations);
  if (out) return out;
  known.set(stations, (out = new Map()));
  for (const plan of PLACES) {
    const p = new Passage(plan, stations);
    for (const st of p.stations) out.set(st.id, p);
  }
  return out;
}

// The number on the sign of a platform. Where nobody looked it up, the directions are only counted.
export function platformNo(st, d) {
  for (const { codes, numbers } of PLACES) {
    const f = codes.findIndex((code) => Object.values(st.codes).includes(code));
    if (f >= 0) return numbers[f][d];
  }
  return d + 1;
}
