// The jammed roads around the player, as the cars of jamflow.js drive on them: short pieces, one after the other, each with its lanes.
// They come and go with the tiles of the map. How they are cut stands in src/roads/pieces.js.

import { TILE } from '../../shared/geo.js';
import { clamp } from '../core/math.js';
import { BEYOND, POINT, RISES, SINKS, WORDS, ZIP } from '../roads/streets.js';

const MEET = 1.2; // metres: ends in two tiles that are the same place
const LOOK = 170; // metres that a driver knows in advance: where a lane ends, and where the road goes into the ground
const SIDE = 3; // m/s²: how hard one drives around a bend
const APART = 90; // metres: so far behind a fork its two parts are apart, and so far before the place where two roads become one
const SLANT = 10; // metres of road for each metre that a lane goes to the side
const QUEUE = 40; // metres of a lane behind a crossing in which some can wait until they get out of it. In a shorter one they would stand on the crossing.
const TIGHT = 8, TURNS = 15; // m/s: a bend for which one has to drive slower than this. In a tight one a bus needs the lanes beside it as well.
const ROOM = 0.5; // metres that a lane may be outside of its place
const BESIDE = 2.3; // metres between the middles of two lanes where the cars drive beside each other
const ROUND = 7; // numbers for each point of a piece: x, y, z, how much higher it is a metre further left, metres from the start, a metre to the left as x and z

const W = Object.fromEntries(WORDS.map((w, i) => [w, i]));

export class Piece {
  // about: what pieces.js says, i: where this piece begins in it. pts: the points of all pieces.
  constructor(key, about, i, pts) {
    const is = (word) => about[i + W[word]], sort = is('sort'), at = is('at') * POINT;
    this.key = key; // of its tile
    this.road = is('road');
    this.cls = is('cls');
    this.lanes = is('lanes');
    this.closed = is('closed');
    this.lane = is('lane');
    this.edge = is('edge');
    this.median = is('median');
    this.kerb = is('kerb');
    this.beyond = (sort & BEYOND) > 0;
    this.rises = (sort & RISES) > 0;
    this.sinks = (sort & SINKS) > 0;
    this.gate = is('gate');
    this.before = is('before');
    this.after = is('after');
    this.clear = 0; // metres from its start: up to here it is part of a crossing
    this.light = 0; // the next crossing: in which turn one may drive, and metres from the start to where one waits, and to where it is over
    this.stop = this.over = Infinity;
    this.n = is('n');
    this.p = new Float32Array(this.n * ROUND);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, s = 0;
    for (let k = 0; k < this.n; k++) {
      const q = at + k * POINT, x = pts[q], z = pts[q + 2];
      if (k) s += Math.hypot(x - this.p[k * ROUND - ROUND], z - this.p[k * ROUND - ROUND + 2]);
      this.p.set([x, pts[q + 1], z, pts[q + 3], s], k * ROUND);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
    this.length = s;
    this.x = (x0 + x1) / 2;
    this.z = (z0 + z1) / 2;
    this.r = Math.hypot(x1 - x0, z1 - z0) / 2 + (this.lanes * this.lane) / 2;
    this.next = this.other = null; // the pieces that follow, `other` on the left where the road forks
    this.skip = is('skip');
    this.spare = is('spare');
    this.back = []; // the pieces before it
    this.rival = null; // another one that leads to the same place
    this.left = false; // and does this one come from the left of it?
    this.across = 0; // 1: from the side, at a right angle
    // The last piece before the place where two roads become one, if that is near, how many metres after this one it ends, and what to take off the number of
    // a lane to get its number on the road that both become
    this.join = { on: null, more: 0, skip: 0 };
    // Where two roads become one, behind a fork and where the number of lanes changes, they lie beside their usual place, see meeting() and parting().
    // off: so far to the left is lane 0, wide: how much further each of the others, because the lanes are wider there. meet: where two roads become one,
    // how far away that is, and how many metres before they begin with it. start: at its start, and after how many metres they are where they belong.
    this.meet = { off: 0, wide: 0, away: 0, long: 1 };
    this.start = { off: 0, wide: 0, long: 1 };
    this.from = NaN; // metres along the road, counted from anywhere
    // What a driver at its start knows: metres to where each lane ends, on which side one goes on (-1 right, 1 left), how fast the bends may be driven,
    // and metres to where the road goes into the ground. up: metres back to where it came out of it.
    this.goes = new Float64Array(this.lanes).fill(Infinity);
    this.shut = 0; // lanes that end at a crossing are for those who turn there: nobody of ours, so they stay free. The others: see narrows()
    this.narrow = -1; // where two roads become one and this is the smaller one: the lane there that it shares with the other
    this.both = -1; // where the road forks: the lane from which one may drive either way
    // Behind a fork: the other part, and up to so many metres from the start these two lanes of them lie on each other, because they were one
    this.twin = null;
    this.mine = this.its = -1;
    this.until = 0;
    this.turns = this.tight = false; // does it turn, or the road behind one of its ends, and does it turn sharply?
    this.begin = new Float64Array(this.lanes); // metres from the start where a lane begins that is new on the road
    this.side = new Int8Array(this.lanes);
    this.first = 0; // the first lane that is not closed, and the last one
    this.last = this.lanes - 1;
    while (this.first < this.last && this.closed & (1 << this.first)) this.first++;
    while (this.last > this.first && this.closed & (1 << this.last)) this.last--;
    this.most = Infinity;
    this.bend = 0; // so far the back wheels cut its bends, for each square metre of the distance between the axles
    this.down = this.up = Infinity;
    // What jamflow.js keeps here
    this.cars = []; // the first one in front
    this.active = false;
    this.away = Infinity; // metres to the player
    this.place = this.weight = 0;
    this.go = this.rest = this.ease = this.space = 1;
    this.tail = new Float64Array(this.lanes).fill(Infinity); // where the last car of each lane ends
    this.tailV = new Float64Array(this.lanes); // and how fast it is
    this.ends = new Float64Array(this.lanes).fill(Infinity); // where it would end if everybody stopped now
    this.asks = new Float64Array(this.lanes * 2).fill(Infinity); // for each lane where somebody ends who has to come over into it from the right, then from the left
    this.asker = new Int32Array(this.lanes * 2); // and who that is
    this.due = new Float64Array(this.lanes * 2); // for each lane: how many metres have to be free before a new car comes, then in how many seconds a motorbike
    this.body = NaN; // where the player stands on it
    this.bodyOff = 0;
  }

  // Metres left of the middle line where the middle of a lane is as a rule. A half more: the line between it and the next one.
  middle(lane) {
    return this.edge + (lane + 0.5) * this.lane;
  }

  // And where it is s metres from the start of this piece.
  mid(lane, s) {
    return this.middle(lane) + this.shift(lane, s);
  }

  shift(lane, s) {
    const { start } = this;
    return (start.off || start.wide ? (start.off + start.wide * lane) * clamp(1 - s / start.long, 0, 1) : 0) + this.nears(lane, s);
  }

  nears(lane, s) {
    const { meet } = this;
    return meet.off || meet.wide ? (meet.off + meet.wide * lane) * clamp(1 - (meet.away + this.length - s) / meet.long, 0, 1) : 0;
  }

  open(lane) {
    return lane >= 0 && lane < this.lanes && !((this.closed | this.shut) & (1 << lane));
  }

  // The number of a lane in the piece that follows, or -1. left: in the one on the left, where the road forks.
  onto(lane, left) {
    const to = left ? this.other : this.next, t = lane - (left ? this.spare : this.skip);
    return to && t >= 0 && t < to.lanes ? t : -1;
  }

  // The place s metres from its start and `off` metres left of the middle line, as x, y and z. In front of its ends it goes straight on.
  at(s, off, out) {
    const { p } = this, last = (this.n - 2) * ROUND;
    let i = 0;
    while (i < last && p[i + ROUND + 4] < s) i += ROUND;
    const j = i + ROUND, t = (s - p[i + 4]) / (p[j + 4] - p[i + 4] || 1), u = t < 0 ? 0 : t > 1 ? 1 : t;
    out.x = p[i] + (p[j] - p[i]) * t + (p[i + 5] + (p[j + 5] - p[i + 5]) * u) * off;
    out.y = p[i + 1] + (p[j + 1] - p[i + 1]) * t + (p[i + 3] + (p[j + 3] - p[i + 3]) * u) * off;
    out.z = p[i + 2] + (p[j + 2] - p[i + 2]) * t + (p[i + 6] + (p[j + 6] - p[i + 6]) * u) * off;
    return out;
  }

  // Where on it is somebody? out: s, off, and y, the height of the road there. False if they are beside it.
  find(x, z, out) {
    const { p } = this, half = Math.max(this.edge + this.lanes * this.lane, -this.edge) + 1.5;
    let best = half;
    for (let i = 0; i < (this.n - 1) * ROUND; i += ROUND) {
      const dx = p[i + ROUND] - p[i], dz = p[i + ROUND + 2] - p[i + 2], l = Math.hypot(dx, dz) || 1;
      const along = ((x - p[i]) * dx + (z - p[i + 2]) * dz) / l, left = ((x - p[i]) * dz - (z - p[i + 2]) * dx) / l;
      if (along < -0.5 || along > l + 0.5 || Math.abs(left) >= best) continue;
      best = Math.abs(left);
      out.s = p[i + 4] + along;
      out.off = left;
      out.y = p[i + 1] + (p[i + ROUND + 1] - p[i + 1]) * (along / l) + p[i + 3] * left;
    }
    return best < half;
  }
}

export class Lanes {
  // known: says whether a tile without pieces really has none, or has not arrived yet.
  constructor(known = () => true) {
    this.known = known;
    this.tiles = new Map(); // key -> its pieces
    this.list = [];
  }

  // jams: from pieces.js, or null.
  add(key, jams) {
    const size = WORDS.length, pieces = [];
    this.tiles.set(key, pieces);
    if (jams) {
      const { about, pts } = jams;
      for (let i = 0; i < about.length; i += size) pieces.push(new Piece(key, about, i, pts));
      pieces.forEach((p, i) => {
        p.next = pieces[about[i * size + W.next]] ?? null;
        p.other = pieces[about[i * size + W.other]] ?? null;
        p.next?.back.push(p);
        p.other?.back.push(p);
      });
    }
    this.join(pieces);
  }

  remove(key) {
    const gone = this.tiles.get(key), near = new Set();
    this.tiles.delete(key);
    for (const p of gone ?? []) {
      for (const b of p.back) {
        if (b.key === key) continue;
        b.next = null; // over the edge of a tile there is no fork
        near.add(b);
      }
      if (!p.next || p.next.key === key) continue;
      p.next.back.splice(p.next.back.indexOf(p), 1);
      near.add(p.next);
    }
    this.list = [].concat(...this.tiles.values());
    this.survey(near);
  }

  // Puts the pieces of a new tile to those of its neighbours. At the edge of a tile a road simply goes on in the next one.
  join(fresh) {
    this.list = [].concat(...this.tiles.values());
    const touched = new Set(fresh), starts = this.list.filter((p) => !p.back.length && !p.rises);
    for (const a of this.list) {
      if (a.next || a.sinks) continue;
      const e = (a.n - 1) * ROUND, near = (s) => Math.abs(s.p[0] - a.p[e]) < MEET && Math.abs(s.p[2] - a.p[e + 2]) < MEET && Math.abs(s.p[1] - a.p[e + 1]) < 1.5;
      const b = starts.find((s) => s.key !== a.key && !s.back.length && near(s));
      if (!b) {
        touched.add(a); // it may have waited for this tile
        continue;
      }
      a.skip = 0;
      a.next = b;
      b.back.push(a);
      touched.add(a).add(b);
    }
    for (const s of starts) if (!s.back.length) touched.add(s);
    // The count along the road goes on from what is there already.
    for (const p of [...touched].sort((a, b) => Number.isNaN(a.from) - Number.isNaN(b.from))) this.count(p);
    this.survey(touched);
  }

  count(first) {
    if (Number.isNaN(first.from)) first.from = Math.abs(first.x * 7 + first.z * 3) % 997;
    for (let p = first; p.next && Number.isNaN(p.next.from); p = p.next) p.next.from = p.from + p.length;
    for (let p = first; p.back[0] && Number.isNaN(p.back[0].from); p = p.back[0]) p.back[0].from = p.from - p.back[0].length;
  }

  // Works out what drivers know about the road ahead, for these pieces and for all that see them from further away.
  survey(pieces) {
    const behind = (p, left, set) => {
      for (const b of p.back) {
        set.add(b);
        if (left > b.length) behind(b, left - b.length, set);
      }
    };
    const ahead = (p, left, set) => {
      for (const n of [p.next, p.other]) {
        if (!n) continue;
        set.add(n);
        if (left > n.length) ahead(n, left - n.length, set);
      }
    };
    const all = new Set(pieces);
    for (const p of pieces) {
      behind(p, LOOK, all);
      ahead(p, LOOK, all);
    }
    // Where a lane ends depends on lanes that are closed so far ahead, and these on what comes behind them.
    const more = new Set(all);
    for (const p of pieces) behind(p, LOOK * 2, more);
    for (const p of all) {
      p.rival = p.next?.back.find((b) => b !== p && b.next === p.next) ?? null;
      p.clear = this.crossed(p);
      this.signal(p);
      this.smooth(p);
      p.down = this.sinking(p, LOOK);
      p.up = this.rising(p, LOOK);
    }
    for (const p of all) {
      if (!p.rival) continue;
      p.rival.left = !(p.left = this.fromLeft(p));
      const turn = this.heading(p, true) - this.heading(p.rival, true);
      p.across = p.rival.across = Math.cos(turn) < 0 ? 1 : Math.abs(Math.sin(turn));
    }
    for (const p of all) {
      this.joining(p);
      this.meeting(p);
      p.narrow = this.sharing(p);
    }
    let left = new Set(all);
    for (const p of all) this.parting(p, left);
    for (const p of all) this.beginning(p);
    for (const p of all) this.forking(p);
    for (const p of all) p.turns = p.most < TURNS || [p.next, p.other].some((n) => n && Math.cos(this.heading(n, false) - this.heading(p, true)) < 0.97);
    left = new Set(more);
    for (const p of more) this.shutting(p, left);
    for (const p of more) {
      for (let k = 0; k < p.lanes; k++) p.goes[k] = this.goesOn(p, k, LOOK);
      for (let k = 0; k < p.lanes; k++) p.side[k] = this.aside(p, k);
    }
  }

  // A road that comes to the edge of a tile goes nowhere if nothing is there. While the next tile has not arrived nobody knows.
  loose(p, atEnd) {
    if (atEnd ? p.next || p.sinks : p.back.length || p.rises) return false;
    const i = atEnd ? (p.n - 1) * ROUND : 0, j = atEnd ? i - ROUND : ROUND, dx = p.p[i] - p.p[j], dz = p.p[i + 2] - p.p[j + 2], l = Math.hypot(dx, dz) || 1;
    return this.known(`${Math.floor((p.p[i] + (dx / l) * 2) / TILE)}_${Math.floor((p.p[i + 2] + (dz / l) * 2) / TILE)}`);
  }

  sinking(p, left) {
    if (p.sinks || this.loose(p, true)) return p.length;
    return p.next && left > p.length ? p.length + this.sinking(p.next, left - p.length) : Infinity;
  }

  rising(p, left) {
    if (p.rises || this.loose(p, false)) return 0;
    const b = p.back[0];
    return b && left > b.length ? b.length + this.rising(b, left - b.length) : Infinity;
  }

  // Does this lane end at a crossing, or right behind one?
  turning(p, lane, left) {
    if (!p.next || p.other || left <= 0) return false;
    const on = p.onto(lane, false);
    return on < 0 ? this.crossing(p, QUEUE) : this.turning(p.next, on, left - p.length);
  }

  // Is there a crossing at the end of this piece, or less than `room` metres before that?
  crossing(p, room) {
    return p.gate > 0 || p.back.some((b) => p.length < room + (b.gate ? b.after : 0) && this.crossing(b, room - p.length));
  }

  // Which lanes are for those who turn at a crossing? left: the pieces that wait for this, because the ones ahead have to be ready first.
  shutting(p, left) {
    if (!left.delete(p)) return;
    if (p.next) this.shutting(p.next, left);
    if (p.other) this.shutting(p.other, left);
    p.shut = 0;
    // Nobody gets out of a lane on the left of these either, unless it goes on.
    for (let k = 0; k < p.lanes; k++) if (this.turning(p, k, LOOK) || (p.shut & (1 << (k - 1)) && this.goesOn(p, k, LOOK) < Infinity)) p.shut |= 1 << k;
    const all = p.shut | p.closed;
    let more = 0;
    for (let k = 0; k < p.lanes; k++) if (this.narrows(p, k, ZIP)) more |= 1 << k;
    if ((all | more) !== (1 << p.lanes) - 1) p.shut |= more;
  }

  // Where two roads become one, everybody lets one in from the other road. That works for one lane: if they shared two, one of these would have to cross
  // the other. So the smaller road has only one there that both share, as slip roads do. Is this lane one that has to go? left: metres to look ahead.
  narrows(p, lane, left) {
    if (p.narrow >= 0) return p.left ? lane - p.skip < p.narrow : lane - p.skip > p.narrow;
    const on = p.next && !p.other ? p.onto(lane, false) : -1;
    return on >= 0 && left > p.next.length && this.narrows(p.next, on, left - p.next.length);
  }

  // Which lane do both share there, if this is the smaller road and they would share more than one?
  sharing(p) {
    const { rival: r } = p;
    if (!r || p.other || r.other) return -1;
    const ends = (q) => {
      const on = [...Array(q.lanes).keys()].filter((k) => !(q.closed & (1 << k)) && q.onto(k, false) >= 0).map((k) => k - q.skip);
      return [Math.min(...on), Math.max(...on)];
    };
    const [low, high] = ends(p), [first, last] = ends(r);
    if (Math.min(high, last) - Math.max(low, first) < 1) return -1;
    const smaller = p.beyond !== r.beyond ? p.beyond : p.lanes !== r.lanes ? p.lanes < r.lanes : p.left;
    return smaller ? (p.left ? Math.min(high, last) : Math.max(low, first)) : -1;
  }

  // Does it come from the left of the other road, where the two become one?
  fromLeft(p) {
    const { rival: r } = p;
    if (p.skip !== r.skip) return p.skip < r.skip;
    const [a, b, c] = [[p, 30], [r, 30], [r, 20]].map(([on, s]) => this.before(on, s));
    return (a.x - b.x) * (c.z - b.z) - (a.z - b.z) * (c.x - b.x) > 0;
  }

  goesOn(p, lane, left) {
    if (!p.open(lane)) return 0;
    if (left <= p.length || (!p.next && !p.other)) return Infinity;
    const a = p.onto(lane, false), b = p.onto(lane, true);
    if (a < 0 && b < 0) return p.length;
    return p.length + Math.max(a < 0 ? 0 : this.goesOn(p.next, a, left - p.length), b < 0 ? 0 : this.goesOn(p.other, b, left - p.length));
  }

  // Where is the next lane that goes on longer?
  aside(p, lane) {
    if (p.goes[lane] === Infinity) return 0;
    for (let d = 1; d < p.lanes; d++) for (const side of [-1, 1]) if (p.goes[lane + side * d] > p.goes[lane] + 20) return side;
    return 0;
  }

  // Up to where this piece is part of a crossing. Less than 0: so far before its start the last one was over.
  crossed(p, more = 3) {
    return p.back.reduce((most, b) => Math.max(most, b.gate ? b.after : -Infinity, more ? this.crossed(b, more - 1) - b.length : -Infinity), p.gate && p.before > p.length ? p.length : -Infinity);
  }

  signal(p) {
    p.light = 0;
    p.stop = p.over = Infinity;
    for (let q = p, way = 0; q && way < LOOK; way += q.length, q = q.next) {
      const stop = way + q.length - q.before;
      if (!q.gate || stop < 0) continue; // one is on it already
      p.light = q.gate;
      p.stop = stop;
      p.over = way + q.length + q.after;
      return;
    }
  }

  joining(p) {
    let on = p, more = 0, { skip } = p;
    for (; !on.rival && !on.other && on.next && more < ZIP; more += on.length) {
      on = on.next;
      skip += on.skip;
    }
    Object.assign(p.join, { on: on.rival ? on : null, more, skip });
  }

  // Two roads that become one end at the same point, so their lanes would lie on each other there. So the lanes go to the place that they will have on
  // that road, while the two come closer to each other.
  meeting(p) {
    const { meet } = p;
    meet.off = meet.wide = meet.away = 0;
    let q = p;
    for (; !q.rival; meet.away += q.length) if (!(q = q.next) || q.other || meet.away > APART) return;
    const road = q.next, aside = (t) => road.middle(-t.skip) - t.middle(0);
    meet.off = aside(q);
    meet.wide = road.lane - q.lane;
    meet.long = this.apart(q, q.rival, -q.skip, -q.rival.skip, Math.abs(meet.off - aside(q.rival)), true);
  }

  // Every lane begins where it was on the road before, and goes to its own place little by little. At a fork, where both parts begin at the same
  // point, while these go away from each other. left: the pieces that wait for this, because the one before has to be ready first.
  parting(p, left) {
    if (!left.delete(p)) return;
    const { start } = p, b = p.back[0];
    start.off = start.wide = 0;
    if (!b) return;
    this.parting(b, left);
    const first = b.other === p ? b.spare : b.skip, aside = (t, skip, k = 0) => b.mid(k + skip, b.length) - t.middle(k) - t.nears(k, 0);
    const off = aside(p, first), wide = aside(p, first, 1) - off, far = (k) => Math.abs(off + wide * k);
    const most = Math.max(far(Math.max(0, -first)), far(Math.min(p.lanes, b.lanes - first) - 1)); // of the lanes that are on both
    if (most < 0.05) return;
    start.off = off;
    start.wide = wide;
    start.long = Math.max(4, most * SLANT, b.start.off || b.start.wide ? b.start.long - b.length : 0);
    if (!b.other || !b.next) return;
    const twin = b.other === p ? b.next : b.other, its = b.other === p ? b.skip : b.spare;
    start.long = Math.max(start.long, this.apart(p, twin, first, its, Math.abs(off - aside(twin, its)), false));
  }

  // A lane that is new on the road would begin beside the road, where others drive. So it begins where there is room for it.
  beginning(p) {
    p.begin.fill(0);
    const { start } = p, from = p.back.flatMap((b) => [b.next === p && b.skip, b.other === p && b.spare].filter((skip) => skip !== false).map((skip) => [-skip, b.lanes - skip]));
    if (!from.length) return;
    const first = Math.min(...from.map(([a]) => a)), last = Math.max(...from.map(([, b]) => b)) - 1;
    for (let k = 0; k < p.lanes; k++) {
      const out = (start.off + start.wide * k) * (k < first ? -1 : k > last ? 1 : 0); // so many metres too far outside
      if (out > ROOM) p.begin[k] = start.long * (1 - ROOM / out);
    }
  }

  // Where a road forks, one lane may lead both ways, not more, or some would have to cross the way of others. Behind the fork the two parts of that lane lie on
  // each other for a while. The lanes that nobody can come to from there begin where they are beside the other part.
  forking(p) {
    const { next: a, other: b } = p;
    p.both = -1;
    if (!a || !b) return;
    const low = Math.max(p.skip, p.spare, 0), high = Math.min(p.skip + a.lanes, p.spare + b.lanes, p.lanes) - 1;
    if (low > high) return;
    p.both = a.beyond === b.beyond ? (low + high) >> 1 : b.beyond ? high : low; // most lanes for the road itself
    const i = p.both - p.skip, j = p.both - p.spare, most = Math.min(a.length, b.length), s = {}, t = {};
    const apart = (metres, far) => {
      for (; far < most; far++) {
        a.at(far, a.mid(i, far), s);
        b.at(far, b.mid(j, far), t);
        if (Math.hypot(s.x - t.x, s.z - t.z) > metres) break;
      }
      return Math.min(far, most);
    };
    a.twin = b;
    b.twin = a;
    [a.mine, a.its, b.mine, b.its] = [i, j, j, i];
    a.until = b.until = apart(BESIDE, 1);
    for (let k = i + 1; k < a.lanes; k++) a.begin[k] = Math.max(a.begin[k], apart(BESIDE + (k - i) * a.lane, 1));
    for (let k = j - 1; k >= 0; k--) b.begin[k] = Math.max(b.begin[k], apart(BESIDE + (j - k) * b.lane, 1));
  }

  // Which way does it go at its start, or at its end?
  heading({ p, n }, atEnd) {
    const i = atEnd ? (n - 2) * ROUND : 0;
    return Math.atan2(p[i + ROUND + 2] - p[i + 2], p[i + ROUND] - p[i]);
  }

  // How far from the place where they meet do two parts of a road have room for all lanes? i, j: the number that the first lane of each has on the road
  // that is one. gap: how far their middle lines have to be apart so that these lanes are side by side. ahead: they meet at their ends.
  apart(a, b, i, j, gap, ahead) {
    const need = gap + Math.max(0, Math.min(i + a.lanes, j + b.lanes) - Math.max(i, j)) * a.lane;
    let far = 4;
    while (far < APART && this.wide(a, b, far, ahead) < need) far += 2;
    return far;
  }

  // How far two parts are from each other, so many metres from the place where they meet.
  wide(a, b, far, ahead) {
    const [p, q] = [a, b].map((on) => this.before(on, far, ahead));
    return Math.hypot(p.x - q.x, p.z - q.z);
  }

  // The place so many metres before the end of a piece, or behind its start.
  before(on, s, end = true) {
    for (let to; s > on.length && (to = end ? on.back[0] : on.next); on = to) s -= on.length;
    return on.at(end ? on.length - s : s, 0, {});
  }

  // Finds for every point of a piece what is a metre to the left, so that the lanes run side by side through a bend. Where two pieces meet, both have
  // the same answer, or the cars would jump there. And how fast its bends may be driven.
  smooth(p) {
    const { p: a, n } = p, before = p.back[0]?.next === p ? p.back[0] : null, after = p.next?.back[0] === p ? p.next : null;
    const way = (q, i) => Math.atan2(q[i + ROUND + 2] - q[i + 2], q[i + ROUND] - q[i]), long = (q, i) => q[i + ROUND + 4] - q[i + 4];
    p.most = Infinity;
    for (let k = 0; k < n; k++) {
      const i = k * ROUND, j = before ? (before.n - 2) * ROUND : 0;
      const to = k < n - 1 ? way(a, i) : after ? way(after.p, 0) : way(a, i - ROUND), from = k ? way(a, i - ROUND) : before ? way(before.p, j) : to;
      const turn = Math.atan2(Math.sin(to - from), Math.cos(to - from)), mid = from + turn / 2, wide = Math.min(1.5, 1 / Math.max(0.3, Math.cos(turn / 2)));
      a[i + 5] = Math.sin(mid) * wide;
      a[i + 6] = -Math.cos(mid) * wide;
      if (Math.abs(turn) < 0.05) continue;
      const l = ((k ? long(a, i - ROUND) : before ? long(before.p, j) : 20) + (k < n - 1 ? long(a, i) : after ? long(after.p, 0) : 20)) / 2;
      p.most = Math.min(p.most, Math.max(3.5, Math.sqrt((SIDE * Math.min(40, Math.max(6, l))) / Math.abs(turn))));
    }
    p.bend = SIDE / (2 * p.most ** 2);
    p.tight = p.most < TIGHT;
  }
}
