// The way on foot between two stations behind the same gates, from one station to several others, or through a single one whose rooms are all built: rooms, stairs and
// passages as points with links between them. It knows in which part somebody is, where to go next, how long it takes and what to
// say. It needs neither three.js nor the city, so the planner and the lesson use it too. The places themselves
// have files of their own, such as masjidjamek.js, and what they look like is in jamekrooms.js.

import { DOOR, stationLayout, toWorld } from '../../shared/station.js';
import { smooth } from '../core/math.js';
import { MASJID_JAMEK } from './masjidjamek.js';
import { Rooms, floorOf } from './rooms.js';
import { BUKIT_BINTANG } from './walks/bukitbintang.js';
import { KL_SENTRAL } from './walks/klsentral.js';
import { MALURI } from './walks/maluri.js';
import { PASAR_SENI } from './walks/pasarseni.js';
import { nameAt } from './walks/plan.js';
import { PLAZA_RAKYAT } from './walks/plazarakyat.js';

const PACE = 1.35; // metres a second on the flat
const CLIMB = 1.6; // seconds more for each metre up or down
const CLOSE = 0.9; // metres from a point that count as being there
const AHEAD = 45, BEHIND = 135; // degrees: which arrow a sign gets
const SOON = 6.5; // metres: a turn so near behind a sign is the one it shows
const LEVEL = 4; // metres: who is so much higher or lower than a door is not before it, see peek()
const STEEP = 3; // metres to the side for every metre up: from farther away a camera looks over the stairs, not down to their foot, see above()
export const PLACES = [MASJID_JAMEK, PASAR_SENI, PLAZA_RAKYAT, KL_SENTRAL, BUKIT_BINTANG, MALURI];

// One row of a sign as it is painted, in dots. It is as wide as the sign.
export const ROW = { w: 768, h: 118 };

export class Passage extends Rooms {
  constructor(plan, all) {
    // The lowest one comes first: from there lead the ways to the others.
    const joined = plan.codes.map((code) => all.find((st) => Object.values(st.codes).includes(code))), layouts = joined.map(stationLayout);
    const built = plan.build(joined, layouts), { parts, signs, frames = [] } = built;
    super(joined, parts, [...joined, ...frames]);
    this.plan = { ...plan, ...built };
    this.outs = new Map(); // see exitOf()
    this.signed = new Map(Object.entries(plan.signed ?? {}).map(([code, names]) => [all.find((st) => Object.values(st.codes).includes(code))?.id, names])); // another station -> the exits that the signs name for it
    this.layouts = layouts;
    this.stands = []; // see furnish()
    this.outside = []; // see beside()
    this.lay(built);
    this.signs = signs;
    for (const s of signs) {
      s.rows = this.rows(s);
      // On the frame over a door: in the middle between the door and the ceiling before it, and no higher than that
      if (s.strip) s.wide = Math.min(s.wide, (((s.strip - DOOR) / s.lines - 0.06) * ROW.w) / ROW.h);
      const h = (s.lines * s.wide * ROW.h) / ROW.w; // with more rows it hangs higher, or people would knock their heads
      if (s.strip) s.over = (DOOR + s.strip + h) / 2;
      s.top = s.floor + (s.over ?? Math.min(Math.max(3.1, 2.15 + h), this.parts.find((p) => p.id === s.part).high - 0.14));
      s.low = s.top - h;
    }
    this.now = { room: false, dark: 0, deep: false, open: true, view: this.view };
    this.peeks = (built.peeks ?? []).map(([f, u, v, y, r]) => { const [x, z] = toWorld(this.frames[f], u, v); return { x, y, z, r }; }); // see peek()
    this.heard = { x: 0, z: 0, away: Infinity }; // see rolling()
    this.x = joined.reduce((sum, st) => sum + st.x, 0) / joined.length;
    this.z = joined.reduce((sum, st) => sum + st.z, 0) / joined.length;
    this.r = Math.max(...parts.flatMap(({ f, u0, u1, v0, v1 }) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => { const [x, z] = toWorld(this.frames[f], u, v); return Math.max(Math.abs(x - this.x), Math.abs(z - this.z)); })));
  }

  // The points people walk to, and from where one gets to each of them.
  lay({ points, links, oneWay = [] }) {
    this.points = Object.entries(points).map(([id, [f, u, v, y, near = 0.6]], i) => {
      const [x, z] = toWorld(this.frames[f], u, v);
      return { id, i, x, y, z, near };
    });
    this.at = new Map(this.points.map((p) => [p.id, p]));
    this.links = this.points.map(() => []); // from where one gets to each point
    const link = (row, back) => {
      for (let i = 1; i < row.length; i++) {
        const a = this.at.get(row[i - 1]), b = this.at.get(row[i]), g = { metres: Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), seconds: this.time(a, b) };
        this.links[b.i].push({ to: a.i, ...g });
        if (back) this.links[a.i].push({ to: b.i, ...g });
      }
    };
    for (const row of links) link(row, true);
    for (const row of oneWay) link(row, false);
    for (const p of this.parts) {
      p.points = p.at.map((id) => this.at.get(id));
      if (this.within(p)) for (const q of p.points) q.home = this.home(p); // the station in whose rooms it lies
    }
    this.found = new Map();
  }

  // Seconds to walk straight from one place to another.
  time(a, b) {
    return Math.hypot(a.x - b.x, a.z - b.z) / PACE + Math.abs(a.y - b.y) * CLIMB;
  }

  // Does one of its ways lead from one of these stations to the other? They are numbers of stations. All ways begin in the first station: from
  // one raised station to another nobody is led down through the hall below and up again, there one still changes in one step.
  joins(a, b) {
    const [from, to] = [a, b].map((id) => this.stations.findIndex((st) => st.id === id));
    return from >= 0 && to >= 0 && (from === to || !from || !to);
  }

  // The openings that the ways need in the walls of a raised hall: doors in its long walls, ends in the others, as [side, from, to].
  openings(st) {
    const f = this.stations.indexOf(st), mine = ([, , , of = 1]) => of === f, { doors = [], ends = [] } = this.plan;
    return { doors: doors.filter(mine), ends: ends.filter(mine) };
  }

  // The raised station that a part leads to or belongs to. Where a part leads to all of them, the first one.
  raised({ way, f }) {
    return this.stations[way ?? (f || 1)] ?? this.stations[1] ?? this.stations[0];
  }

  // The ways to the street of one of its stations, which only the camera has to know.
  beside(st, rooms) {
    this.outside[this.stations.indexOf(st)] = rooms;
    this.around = [...this.parts, ...this.outside.flat()];
  }

  // What the file of a station puts into its raised hall is only known once that is drawn: from then on the way leads around it.
  furnish(st, stands) {
    this.stands[this.stations.indexOf(st)] = stands;
    const built = this.plan.build(this.stations, this.layouts, this.stands);
    this.parts.forEach((p, i) => (p.at = built.parts[i].at));
    this.lay(built);
  }

  // The station a part belongs to: its trains and exits are the ones that count there.
  home(part) {
    return this.stations[part.home ?? part.f];
  }

  // Is a part one of the rooms of its station, or does it only lead there?
  within({ leg, own = false }) {
    return leg === undefined || own;
  }

  // The part of the way somebody is in, or null.
  part(x, y, z) {
    return Math.abs(x - this.x) > this.r || Math.abs(z - this.z) > this.r ? null : super.part(x, y, z);
  }

  // Where are the ticket gates for somebody in a part? 'behind' them: they went through. 'before' them: outside, in the room where these
  // gates stand. 'far': outside, between the gates of two stations. null: the part does not tell, see OnFoot.
  gates({ f, leg, platform, unpaid, row }, x, z) {
    if (unpaid === undefined && platform === undefined) return null;
    const st = this.frames[f], out = row === undefined ? unpaid : (x - st.x) * st.tx + (z - st.z) * st.tz < row === unpaid;
    if (!out) return 'behind';
    return leg === undefined || row !== undefined ? 'before' : 'far';
  }

  // The nearest place on an escalator that stands in these rooms, for its sound: { x, z, away } in metres, the same object every time.
  // Where there is none, `away` is Infinity.
  rolling(x, y, z) {
    const { heard } = this;
    heard.away = Infinity;
    for (const p of this.parts) {
      if (!p.runs) continue;
      const st = this.frames[p.f], dx = x - st.x, dz = z - st.z, v = (p.v0 + p.v1) / 2, u = Math.max(p.u0, Math.min(p.u1, dx * st.tx + dz * st.tz));
      const px = st.x + st.tx * u - st.tz * v, pz = st.z + st.tz * u + st.tx * v, away = Math.hypot(px - x, floorOf(p, u, v) - y, pz - z);
      if (away >= heard.away) continue;
      heard.x = px;
      heard.z = pz;
      heard.away = away;
    }
    return heard;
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
  // on(p): can one go on to p, or is a railing in between?
  // On an escalator (runs: 1 up, -1 down) nobody is sent back against its steps.
  first(part, goal, x, y, z, clear = null, on = null) {
    const way = this.to(goal);
    let best = null, least = Infinity, spare = null, spared = Infinity;
    for (const p of part.points) {
      if ((p.y - y) * part.runs < -0.3) continue;
      const d = Math.hypot(p.x - x, p.z - z, p.y - y), all = d / PACE + way.seconds[p.i];
      if (all < spared) [spare, spared] = [p, all];
      if (all < least && (!clear || clear(p))) [best, least] = [p, all];
    }
    let p = best ?? spare;
    // On a piece of a way it is enough to be past this point, if one can go straight to the next. In a hall one has to go around things.
    const wide = on && part.leg !== undefined ? Infinity : CLOSE;
    for (let next; (next = this.points[way.next[p.i]]) && (passed(p, next, x, y, z, wide) || (Math.hypot(p.x - x, p.z - z) < CLOSE && Math.abs(p.y - y) < 1)) && (!on || on(next)); ) p = next;
    return p;
  }

  // Stairs with a handrail in the middle (split) have their points on one side of it. The same place on the other side, for those who walk there.
  other({ f, along, u0, u1, v0, v1 }, p) {
    const st = this.frames[f], [dx, dz] = along === 'v' ? [st.tx, st.tz] : [-st.tz, st.tx], m = along === 'v' ? (u0 + u1) / 2 : (v0 + v1) / 2;
    const k = 2 * (m - (p.x - st.x) * dx - (p.z - st.z) * dz);
    return { x: p.x + dx * k, y: p.y, z: p.z + dz * k, i: p.i };
  }

  // Somebody on a piece of a way is past the point p that first() gave, but something beside them hides the next one, a stall, a column
  // or the railing of the stairs: the place to go to before it. Null where p itself is right.
  // clear(p, from): is nothing in between? Without from: from the player on.
  aside(part, p, goal, x, y, z, clear) {
    if (part.leg === undefined) return null;
    const next = this.points[this.to(goal).next[p.i]];
    if (!next || !passed(p, next, x, y, z, Infinity)) return null;
    const dx = next.x - p.x, dz = next.z - p.z, long = Math.hypot(dx, dz), t = ((x - p.x) * dx + (z - p.z) * dz) / (long * long), side = ((x - p.x) * dz - (z - p.z) * dx) / (long * long);
    // Some metres ahead: in the middle of the way, or as far beside it as they are now
    const at = (ahead, beside) => {
      const k = Math.min(1, Math.max(0, t + ahead / long)), q = { x: p.x + dx * k + dz * beside, y: 0, z: p.z + dz * k - dx * beside, i: p.i };
      q.y = this.floor(part, q.x, q.z);
      return q;
    };
    const middle = (ahead) => { const q = at(ahead, 0); return clear(q) ? q : null; };
    // Between a railing or a column and the wall: straight on, to where one can see the next point or the middle.
    const beside = () => {
      for (let ahead = 1; ahead < (1 - t) * long + 1; ahead++) {
        const q = at(ahead, side);
        if (!clear(q)) return null;
        if (clear(next, q) || clear(at(ahead, 0), q)) return q;
      }
      return null;
    };
    return middle(2) ?? middle(1) ?? middle(0) ?? beside() ?? middle(-1) ?? middle(-2);
  }

  // The goal of the exit that is best for a place in the street, of the station a part belongs to. Where the hall below has only one
  // way up to the street, people choose their exit there.
  exitFor(part, x, y, z, to) {
    const f = part.home ?? part.f, { exits } = this.stations[f], { goals } = this.plan, named = this.signed.get(to?.station);
    if (!f && !goals.o0) return 'out';
    if (f && to?.bridge && to.station === this.stations[f].id) return nameAt(`x${to.exit}`, f); // over a footbridge
    let best = null, least = Infinity;
    exits.forEach((e, i) => {
      if (named && !named.includes(e.name)) return;
      const goal = f ? nameAt(`x${i}`, f) : `o${i}`, way = this.to(goal), p = this.first(part, goal, x, y, z), end = f ? this.at.get(goals[goal][0]) : e;
      const t = way.seconds[p.i] + (to ? (Math.hypot(end.x - to.x, end.z - to.z) * 1.3) / PACE : 0);
      if (t < least) [best, least] = [goal, t];
    });
    return best;
  }

  // The exit that a goal means, or null where it is none. The guide asks for it at every picture, so it is made only once.
  exitOf(goal) {
    let exit = this.outs.get(goal);
    if (exit === undefined) {
      const [, side, i, f = side === 'x' ? 1 : 0] = goal.match(/^([ox])(\d+)(?:@(\d+))?$/) ?? [];
      this.outs.set(goal, (exit = side ? { station: this.stations[f].id, exit: Number(i) } : null));
    }
    return exit;
  }

  // Can somebody who comes in there get to a platform without going back below the street?
  suits(station, exit, stop) {
    const f = this.stations.indexOf(station);
    return !f || this.to(this.goalOf(stop)).seconds[this.at.get(nameAt(`x${exit}5`, f)).i] < 60;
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

  // The same for somebody who only wants to come to the other station: from the platform or the hall of one to where the rooms of the
  // other begin.
  over(a, b, platform) {
    const [from, goal] = [a, b].map((st) => this.plan.platforms[this.stations.indexOf(st)][0]), way = this.to(goal), points = this.chain(this.nearestOf(from, goal), goal);
    const halls = this.parts.filter((p) => p.platform === undefined && p.y2 === undefined);
    const i = (platform ? points[0] : points.find((p) => halls.some((q) => q.points.includes(p)))).i, end = points.find((p) => p.home === b).i;
    return { seconds: way.seconds[i] - way.seconds[end], metres: way.metres[i] - way.metres[end] };
  }

  // What to do in a part of the way, in one short sentence. train: 'Ampang Line to Ampang'. Parts with the same name can have words of their own (`said`).
  say(part, goal, train = '') {
    const all = this.plan.words[goal], words = all?.[part.said] ?? all?.[part.id];
    return words ? words.replace('{train}', train) : null;
  }

  // The whole way in the same words, for the lesson.
  tell(from, to, train = '') {
    const goal = this.goalOf(to), start = this.goalOf(from), out = [];
    const ids = this.chain(this.nearestOf(start, goal), goal).map((p) => p.id);
    for (let i = 1; i < ids.length; i++) {
      const [a, b] = [ids[i - 1], ids[i]].map((id) => this.at.get(id)); // the second one may lie behind some gates, in the next room
      const part = this.parts.find((p) => p.at.includes(a.id) && p.at.includes(b.id)) ?? this.part(a.x + (b.x - a.x) * 0.2, a.y + (b.y - a.y) * 0.2, a.z + (b.z - a.z) * 0.2);
      const text = part && this.say(part, goal, train);
      if (text && !out.includes(text)) out.push(text);
    }
    return out;
  }

  nearestOf(start, goal) {
    const { seconds } = this.to(goal);
    return this.plan.goals[start].map((id) => this.at.get(id)).reduce((a, b) => (seconds[b.i] < seconds[a.i] ? b : a));
  }

  // The rows of a sign: a goal and its arrow each, for trains the side of their track.
  rows(sign) {
    return sign.show.map((g) => (typeof g === 'string' ? { goal: g, arrow: this.arrow(sign, g) } : { goal: g[0], arrow: g[1], train: true }));
  }

  // The arrow on a sign: ahead, left, right or back, with up or down where stairs begin. It shows the farthest point of
  // the way that people can walk straight to from there, or the turn that comes soon after the sign.
  arrow(sign, goal) {
    const st = this.frames[sign.f], part = this.parts.find((p) => p.id === sign.part), { next } = this.to(goal), [a, b] = sign.face;
    const from = sign.from ? this.at.get(sign.from) : null, [x, z] = from ? [from.x, from.z] : toWorld(st, sign.u, sign.v);
    const turned = (dx, dz) => {
      const u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx;
      return (Math.atan2(a * v - b * u, a * u + b * v) * 180) / Math.PI;
    };
    let to = this.first(part, goal, x, sign.floor, z, (p) => this.straight(part, x, z, p));
    // It hangs just before this point: what counts is where it goes on.
    while (Math.hypot(to.x - x, to.z - z) < 1.4 && next[to.i] >= 0) to = this.points[next[to.i]];
    const turn = turned(to.x - x, to.z - z), side = (t) => (t > 0 ? 'right' : 'left'), rise = to.y - sign.floor;
    if (Math.abs(turn) >= AHEAD) return Math.abs(turn) > BEHIND ? 'back' : side(turn);
    if (Math.abs(rise) > 1) return rise > 0 ? 'up' : 'down';
    // Both turns together: who turns right to that point, and right again there, goes round to the right.
    const then = this.points[next[to.i]], after = then && part.at.includes(to.id) && Math.hypot(to.x - x, to.z - z) < SOON ? turn + round(turned(then.x - to.x, then.z - to.z) - turn) : 0;
    return Math.abs(after) > AHEAD ? side(after) : 'ahead';
  }

  // Can somebody in a part walk straight to a point of it? Outside of it there are walls, and stairs that begin or end
  // on its floor are in the way.
  straight(part, x, z, p) {
    if (Math.hypot(p.x - x, p.z - z) < 1) return true;
    const st = this.frames[part.f], own = (px, pz) => { const dx = px - st.x, dz = pz - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; };
    const a = own(x, z), b = own(p.x, p.z);
    return inside(part, b) && !this.parts.some((q) => q.y2 !== undefined && q.f === part.f && (Math.abs(q.y - part.y) < 1 || Math.abs(q.y2 - part.y) < 1) && !inside(q, a) && crosses(q, a, b));
  }

  // Does somebody in the street stand so near the door of an entrance that one sees down its stairs into the rooms below? On a bridge high above it, no.
  peek(x, y, z) {
    const { peeks } = this;
    for (let i = 0; i < peeks.length; i++) {
      const dx = peeks[i].x - x, dz = peeks[i].z - z;
      if (dx * dx + dz * dz < peeks[i].r ** 2 && Math.abs(peeks[i].y - y) < LEVEL) return true;
    }
    return false;
  }

  // Or does a camera look down such stairs from high over the street? It can do that from about as far away as the stairs are long for their height.
  above({ x, y, z }) {
    const { peeks } = this;
    for (let i = 0; i < peeks.length; i++) {
      const high = y - peeks[i].y;
      if (high > LEVEL && Math.hypot(peeks[i].x - x, peeks[i].z - z) < high * STEEP) return true;
    }
    return false;
  }

  // What the game has to know about somebody in a part of the way: whether they are below the ground, how
  // dark it is, what has to be drawn and how high the camera may go. The change between the city and the
  // rooms below happens in the closed stairs, where both are drawn. What counts is the step below them, not how high they jump.
  look(part, x, z) {
    const { now } = this, st = this.frames[part.f], dx = x - st.x, dz = z - st.z;
    const u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx, y = floorOf(part, u, v);
    const top = part.top ?? (part.deep ? Infinity : -Infinity); // where the street begins
    now.room = y < top;
    now.dark = part.top ? 1 - smooth(part.top - 6, part.top + 1.5, y) : part.deep ? 1 : 0;
    const through = seesThrough(part, u, v);
    now.deep = part.deep || !!part.top || !!part.hole || through;
    now.open = !part.deep || !!part.top || through;
    this.from(part, x, z);
    return now;
  }
}

// Does one see along stairs from a place in the rooms below into the city, or from above into the rooms below?
function seesThrough({ sees }, u, v) {
  if (sees) for (let i = 0; i < sees.length; i++) if (Math.hypot(u - sees[i][0], v - sees[i][1]) < sees[i][2]) return true;
  return false;
}

const round = (turn) => ((turn + 540) % 360) - 180; // the short way round, in degrees
const inside = (p, [u, v]) => u > p.u0 && u < p.u1 && v > p.v0 && v < p.v1;

// Does a straight line lead through a part? Both ends are [u, v].
function crosses({ u0, u1, v0, v1 }, a, b) {
  let from = 0, to = 1;
  for (const [i, lo, hi] of [[0, u0, u1], [1, v0, v1]]) {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-6) {
      if (a[i] <= lo || a[i] >= hi) return false;
      continue;
    }
    from = Math.max(from, Math.min((lo - a[i]) / d, (hi - a[i]) / d));
    to = Math.min(to, Math.max((lo - a[i]) / d, (hi - a[i]) / d));
  }
  return from < to;
}

// Is somebody already between two points of the way?
function passed(a, b, x, y, z, wide = CLOSE) {
  const dx = b.x - a.x, dz = b.z - a.z, t = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1);
  return t > 0 && t < 1 && Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < wide && Math.abs(a.y + (b.y - a.y) * t - y) < 1.5;
}

// The ways on foot of a network, by station number: all ways of a station are one Passage, see joins() for those between two stations. They
// are worked out once.
const known = new WeakMap(), counted = new WeakMap(); // counted: for each station the numbers of its platforms
export function passages(stations) {
  let out = known.get(stations);
  if (!out) for (const ways of waysOneByOne(stations)) out = ways;
  return out;
}

// The way between two stations, given by their numbers, or null.
export function passageBetween(ways, a, b) {
  const p = ways.get(a);
  return p?.joins(a, b) ? p : null;
}

// The same as passages(), one after the other, for the start of the page: after each of them there can be a break. places: others than those of
// the game, for tests.
export function* waysOneByOne(stations, places = PLACES) {
  const out = new Map();
  for (const plan of places) {
    const p = new Passage(plan, stations);
    p.stations.forEach((st, f) => {
      if (out.has(st.id)) throw new Error(`${st.name} (${plan.codes[f]}) is in two places. All its ways belong into one, see \`more\` in walks/plan.js`);
      out.set(st.id, p);
      counted.set(st, plan.numbers[f]);
    });
    yield out;
  }
  known.set(stations, out);
}

// The number on the sign of a platform. Where nobody looked it up, the directions are only counted.
export function platformNo(st, d) {
  const own = counted.get(st);
  if (own) return own[d];
  for (const { codes, numbers } of PLACES) {
    const f = codes.findIndex((code) => Object.values(st.codes).includes(code));
    if (f >= 0) return numbers[f][d];
  }
  return d + 1;
}
