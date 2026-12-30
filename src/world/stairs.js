// Footpaths and stairs that lead on to a raised road for cars. On the map they go on to the middle of that road, and the file of a tile lets them come down from there.
// So at the edge of the road they were already up to 5 m lower: one saw stairs that end at the side of a road or below it, and went through the concrete there, or did not
// get up at all. Here they get other heights as soon as a tile is unpacked, so that what is drawn, what one bumps into and the guide all know the same:
//   - Over the road, up to the outside of its rail, such a way lies just below the asphalt, and leans as that does: `sunk` and `lean`, see roads.js.
//   - From there it comes down to where it was down before, as a ramp or as straight stairs. The highest places come first.
//   - If that would be too steep, there is too little room: mostly a pavement passes there, on the ground beside a road that is some metres up. Then the place where they
//     meet becomes a landing, and all ways on foot come down from it as stairs, each along its own line. One that has no room for that begins at the foot of the others.
//   - Between two raised roads a way goes straight from edge to edge if there is no room to come down. If they are too close even for that, the stairs end on the lower one.
//   - Where a street, a house, the border of the tile or a station is in the way of that, it stays as it was. The rail still opens for some of these, see leads() in roads.js.
// No road for cars is changed. New parts of a way come behind all others: the streets of the jams are known by their number, see src/roads/pieces.js.

import { TILE } from '../../shared/geo.js';
import { ROAD, STYLE, ZEBRA } from '../../shared/kinds.js';
import { MEETS } from '../../shared/links.js';
import { around, follow, heightAt, holds } from './ends.js';

const RAIL = 0.3; // metres: so far beyond the floor of a road its rail reaches
const BELOW = 0.03; // metres: so much lower than the asphalt lies what goes on over the road. A crossing is so much higher: its stripes are seen
const LEAST = 0.12; // metres: if a way is no more than this too low or too high at the edge, it stays as it is
const UP = 0.3; // metres: a road that is lower than this is only a step up
const STEP = 0.55; // metres: people get up a step like this. A way goes on from one road over another one beside it if that is no more than this higher or lower
const SAME = 0.15; // metres: a way begins on a road if its point is so close to the middle line
const LEVEL = 0.35; // metres: ways that have a point at the same place meet there, if one is no more than this higher
const LOW = 0.06; // metres: what is no higher than this lies on the ground
const EASY = 0.1, RAMP = 0.28; // so steep is a way that nobody notices, no new one is less, and one without steps, see also emit() in scripts/lib/roads.mjs
const STAIRS = [0.62, 0.7, 0.8], MOST = STAIRS.at(-1); // and one with steps, the steeper ones only where there is no room for the others. See also tests/ramps.test.js
const LANDINGS = 3; // there may be so many on the way down
const EDGE = 0.1; // metres: a landing is so much longer on each side than the stairs that come up to it are wide
const NEAR = 2; // metres: a landing so close to the edge of another road is as high as that
const CLOSED = 2.38, SLIT = 0.45; // metres: up to about this height the sides of a landing go down to the ground, see SOLID in roads.js. One that is only a SLIT higher has narrow gaps at its corners
const ALONG = 1; // metres: a way that goes on for longer than this below the rail of a road lies beside that road
const SHORT = 0.15; // metres: no new part of a way is shorter
const NEXT = 5; // metres: to a point that is no further away the way goes straight, if it needs no steps for that
const FOLD = 0.02; // metres: a way over a road gets one more point where it would be so much too high or too low
const OUT = 0.2; // so steep it comes out of the asphalt if it begins below that
const STREET = 0.2; // metres beside the asphalt of a street that stay free
const HEAD = [2.9, 2.25]; // metres: so much higher is a road for cars, or a way on foot, if somebody gets through below it. See THICK and TALL in roads.js
const LESS = 0.05; // metres: where there is less room than that a way takes away no more than this
const BLIND = 15; // metres: a way that is no longer and leads nowhere is blind
const BEHIND = [0, 1, 2, 3]; // metres behind the foot of stairs: there another way may begin
const SQUARE = 32; // metres, see sorted()

const back = { next: 'prev', prev: 'next' }, long = (p, q) => Math.hypot(q.x - p.x, q.z - p.z), key = (x, z) => Math.round(x * 10) * 20000 + Math.round(z * 10);
const walked = (e) => e.cls > ROAD.service, outside = ({ x, z }) => Math.min(x, z) < 0.06 || Math.max(x, z) > TILE - 0.06, ending = (e, i, t) => (i === 1 && !t) || (i === e.n - 1 && t === 1);
const flush = (p, y) => y + (p.e.flags & ZEBRA ? BELOW : -BELOW); // so high a way lies on a road that is as high as y

// To ask all ways or all houses of a tile at every step would take long. So they are sorted once into squares of the map, and this tells which ones may be near a place, and
// which of their pieces: { e: a way or a house, from: the first one, to: the one after the last }. lineOf: the points of one of them, roomOf: so many metres around it count, too
function sorted(list, lineOf, roomOf) {
  const squares = new Map(), none = [], at = (v) => Math.floor(v / SQUARE);
  for (const e of list) for (let line = lineOf(e), room = roomOf(e), n = line.length / 2, from = 1; from < n;) {
    let x0 = line[from * 2 - 2], z0 = line[from * 2 - 1], x1 = x0, z1 = z0, to = from;
    // Some pieces together, up to about the size of a square. A house stays whole
    for (; to < n && (e.rings || (x1 - x0 < SQUARE && z1 - z0 < SQUARE)); to++) {
      const x = line[to * 2], z = line[to * 2 + 1];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    for (let x = at(x0 - room); x <= at(x1 + room); x++) for (let z = at(z0 - room); z <= at(z1 + room); z++) {
      const k = x * 4096 + z, there = squares.get(k), last = there?.[there.length - 1];
      if (last?.e === e) last.to = to;
      else if (there) there.push({ e, from, to });
      else squares.set(k, [{ e, from, to }]);
    }
    from = to;
  }
  return (x, z) => squares.get(at(x) * 4096 + at(z)) ?? none;
}
const lines = (list, room) => sorted(list, (e) => e.pts, (e) => e.width / 2 + room);

// terrain: the heights of the land, without it the land is flat
export function reachRoads(tile, terrain = null) {
  const { ox, oz, roads } = tile, ground = terrain ? (x, z) => terrain.at(ox + x, oz + z) : () => 0, raised = roads.filter((e) => e.lift && !walked(e));
  if (!raised.length || !roads.some((e) => walked(e) && e.lift)) return tile;
  const decks = lines(raised, RAIL + SAME);
  // How high over the sea a way is at a place of its middle line, see around()
  const floorOf = (e, i, t) => {
    const k = i * 2, { pts } = e;
    return ground(pts[k - 2] + (pts[k] - pts[k - 2]) * t, pts[k - 1] + (pts[k + 1] - pts[k - 1]) * t) + heightAt(e, i, t);
  };

  // The surface of a raised road at a place: [how high, how far from its middle line, the road, on which of its pieces, beyond its end]. Of several roads the one that is closest
  // to the height y, and none that is more than `most` away from that. Beyond the end of a road there is none, only the junction where it ends, or with `cut` the road itself, if it goes
  // on in the next tile: that is as high as the end, if no other road leads through there
  const deckAt = (x, z, y, most, room = RAIL, cut = false) => {
    let best = null;
    for (const { e, from, to } of decks(x, z)) {
      let near = Infinity, i = 0, t = 0;
      around(e, x, z, e.width / 2 + room, (far, k, u) => {
        if (far >= near) return;
        near = far;
        i = k;
        t = u;
      }, from, to);
      if (!i || heightAt(e, i, t) <= LOW) continue;
      const beyond = near > 0.05 && ending(e, i, t), up = floorOf(e, i, t), off = Math.abs(up - y), less = best ? off - Math.abs(best[0] - y) : 0, last = i - 1 + t;
      if (off > most || (beyond && !((last ? e.tb : e.ta) > 0) && !(cut && outside({ x: e.pts[last * 2], z: e.pts[last * 2 + 1] })))) continue;
      if (!best || (beyond === best[4] ? less < -0.001 || (less <= 0.001 && near < best[1]) : best[4])) best = [up, near, e, i, beyond];
    }
    return best;
  };
  // Does a road go on to both sides at a place in its middle, or several that meet there? Else it ends there, and a way on foot goes on from its end
  const goesOn = (x, z, y) => {
    let sides = 0;
    for (const { e, from, to } of decks(x, z)) around(e, x, z, SAME, (_, i, t) => { if (Math.abs(floorOf(e, i, t) - y) < LEVEL) sides += ending(e, i, t) ? 1 : 2; }, from, to);
    return sides > 1;
  };
  // Does a point lie on a road, as high as that? 2: in its middle, 1: beside that, as a pavement on the same bridge
  const under = (x, z, y) => deckAt(x, z, y, LEVEL, RAIL, outside({ x, z }));
  const onRoad = (x, z, y) => {
    const deck = under(x, z, y);
    return deck ? (deck[1] < SAME ? 2 : 1) : 0;
  };

  // The points where ways on foot leave a raised road, the highest ones first. In the middle of a road they always do. y: how high the road is, cut: at the border of the tile
  const starts = [];
  for (const e of roads) if (walked(e) && e.lift && !e.made && !e.steel) {
    const floor = (i) => floorOf(e, i || 1, i ? 1 : 0), on = Array.from(e.lift, (h, i) => (h > UP ? onRoad(e.pts[i * 2], e.pts[i * 2 + 1], floor(i)) : 0));
    for (const [i, where] of on.entries()) if (where) for (const [step, dir] of [[-1, 'prev'], [1, 'next']]) {
      if (on[i + step] !== 0 && !(where === 2 && on[i + step])) continue;
      const x = e.pts[i * 2], z = e.pts[i * 2 + 1];
      starts.push({ e, i, dir, middle: where === 2, y: under(x, z, floor(i))[0], cut: outside({ x, z }) });
    }
  }
  starts.sort((p, q) => q.y - p.y);

  // All ways on foot as chains of points. About a point:
  //   i            its number in the way e, -1 for a new one
  //   y, was       how high over the sea, and the same before, as long as something is tried
  //   road, low    it is at the edge of this road, and the way was so high there before, as long as it does not come down from there yet
  //   whole        the end of a way that lies on a road with all its breadth. There it needs no rail: no `part`, see ends.js
  // and about the way from there to the next one: cls: what it is, zebra: is it a crossing, sunk: it lies on a road, gone: it is not there any more.
  // log: all that was changed, to take it back, settled: so much of that is no longer only tried
  const chains = new Map(), places = new Map(), others = starts.length && lines(roads.filter((e) => e.lift || walked(e)), SAME), log = [];
  let settled = 0;
  // Most ways of a tile are never asked for, so the points of a way are made when it is first needed, and so are the lists of all points at a place
  const chain = (e) => {
    if (chains.has(e)) return chains.get(e);
    const list = Array.from({ length: e.n }, (_, i) => ({
      e, i, x: e.pts[i * 2], z: e.pts[i * 2 + 1], y: floorOf(e, i || 1, i ? 1 : 0), was: null, low: null, road: null, prev: null, next: null,
      cls: e.cls, zebra: !!(e.flags & ZEBRA), sunk: !!e.sunk, gone: false, whole: false,
    }));
    for (let i = 1; i < e.n; i++) [list[i].prev, list[i - 1].next] = [list[i - 1], list[i]];
    chains.set(e, list);
    return list;
  };
  const pointsAt = (x, z) => {
    const k = key(x, z);
    if (places.has(k)) return places.get(k);
    const list = [];
    for (const { e, from, to } of others(x, z)) if (walked(e)) for (let i = from - 1; i < to; i++) if (key(e.pts[i * 2], e.pts[i * 2 + 1]) === k) list.push(chain(e)[i]);
    places.set(k, list);
    return list;
  };
  const know = (p) => {
    const list = pointsAt(p.x, p.z);
    if (list.includes(p)) return;
    list.push(p);
    log.push([p, null, list]);
  };
  const change = (p, values) => {
    const old = {};
    for (const k in values) old[k] = p[k];
    log.push([p, old]);
    Object.assign(p, values);
  };
  const takeBack = (n) => {
    while (log.length > n) {
      const [p, old, list] = log.pop();
      if (old) Object.assign(p, old);
      else list.pop();
    }
    settled = Math.min(settled, n);
  };
  const settle = () => { while (settled < log.length) log[settled++][0].was = null; };
  // A new point of a way, so many metres from its point a in the direction dir
  const cut = (a, dir, metres, y) => {
    const b = a[dir], t = metres / long(a, b), [prev, next] = dir === 'next' ? [a, b] : [b, a];
    const p = { ...prev, i: -1, was: null, low: null, road: null, x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y, prev, next };
    change(prev, { next: p });
    change(next, { prev: p });
    return p;
  };

  // All points that meet at a place, and the ways on from there: [one of these points, 'next' or 'prev']. from: not back this way
  const meeting = (p) => {
    const k = key(p.x, p.z), list = pointsAt(p.x, p.z).filter((q) => Math.abs(q.y - p.y) < LEVEL && key(q.x, q.z) === k);
    return list.includes(p) ? list : [p];
  };
  const armsOf = (p, from) => meeting(p).flatMap((q) => ['next', 'prev'].filter((dir) => q[dir] && (q !== p || dir !== from)).map((dir) => [q, dir]));
  const raise = (p, y) => { for (const q of meeting(p)) change(q, { y, was: q.y }); };
  const above = (p, y = p.y) => y - ground(p.x, p.z), foot = (p) => p.low ?? p.y; // foot: how high it is on the side that leads away from a road
  // How high the way from a to b was so many metres from a, before a got another height. In between it goes up and down with the land
  const before = (a, b) => {
    const l = long(a, b), from = above(a, a.was ?? a.y), to = above(b, foot(b));
    return (s) => ground(a.x + ((b.x - a.x) * s) / l, a.z + ((b.z - a.z) * s) / l) + from + ((to - from) * s) / l;
  };
  // Does it have to stay as high as it is? At the edge of another road, at the border of the tile, on a road, at a station and at a crossing on the ground
  const fixed = (p) => p.road || outside(p) || onRoad(p.x, p.z, p.y) > 0 || MEETS.some(([x, z]) => Math.hypot(ox + p.x - x, oz + p.z - z) < 0.2)
    || meeting(p).some(({ e }) => e.made || e.steel || (e.flags & ZEBRA && !e.lift));

  // Is there a street on the ground or a house?
  let streets = null, houses = null;
  const onStreet = (x, z) => (streets ??= lines(roads.filter((e) => !walked(e)), STREET))(x, z)
    .some(({ e, from, to }) => around(e, x, z, e.width / 2 + STREET, (_, i, t) => heightAt(e, i, t) <= LOW, from, to));
  const inHouse = (x, z) => (houses ??= sorted(tile.buildings.filter((b) => b.style !== STYLE.canopy), (b) => b.rings[0], () => 0))(x, z).some(({ e }) => holds(e.rings, x, z));
  // Or another way, higher or lower than y, but not so much that one passes below? It does not count if there was no more room before, when this one was as high as `old`.
  // own: all ways that meet there
  const narrow = (e, off) => Math.abs(off) > STEP && (off < 0 ? -off < HEAD[1] : off < HEAD[walked(e) ? 1 : 0]);
  const crossed = (x, z, y, old, own) => others(x, z).some(({ e, from, to }) => !own.has(e) && around(e, x, z, e.width / 2, (_, i, t) => {
    const high = floorOf(e, i, t), off = high - y, was = high - old;
    return narrow(e, off) && (!narrow(e, was) || Math.abs(off) < Math.abs(was) - LESS);
  }, from, to));

  // How a way comes down from the edge of a road is one job. What counts for all of it:
  //   slope     so steep
  //   up        1, or -1 if the way was too high: then all is the other way round
  //   landings  there may be so many more on the way. landing: there was one
  //   free      a street stays free where the way was no higher than this, else the foot may lie there as before
  //   tight     there is little room, see levelFor()
  //   own       all ways that meet there, see crossed()
  //   laid      what is new: [point, point, how high here, and there]
  //   feet      where it is down: [point, direction]

  // So far along one of the ways that meet at a landing it stays level: up to the corner between its edge and that of the next one. With little room only to the edge of that one
  const levelFor = ([p, dir], arms, { tight }) => {
    const l = long(p, p[dir]), dx = (p[dir].x - p.x) / l, dz = (p[dir].z - p.z) / l;
    return EDGE + Math.max(0, ...arms.map(([q, to]) => {
      const far = long(q, q[to]), ex = (q[to].x - q.x) / far, ez = (q[to].z - q.z) / far;
      const turn = Math.abs(dx * ez - dz * ex), same = dx * ex + dz * ez; // the sine and the cosine of the angle between them
      return turn > 0.5 ? (q.e.width + (tight || same > 0.71 ? 0 : p.e.width * same)) / 2 / turn : 0;
    }));
  };

  // Gives a way other heights from its point a to the next one, b, or to a place before that. parts: [metres from a, how high it is there]…, in between it is straight.
  // Returns false if there is no room for it
  const lay = (a, dir, parts, job) => {
    const b = a[dir], l = long(a, b), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, w = a.e.width / 2 - 0.1, was = before(a, b);
    for (const p of [a, b]) for (const q of meeting(p)) job.own.add(q.e);
    let p = a, s0 = 0, y0 = a.y;
    for (const [s1, y1] of parts) {
      if (s1 < s0 + 0.01) continue;
      const slope = (y1 - y0) / (s1 - s0), last = s1 > l - 0.01;
      for (let s = s0 + Math.min(0.25, (s1 - s0) / 2); s < s1; s += 0.25) { // is something in the way that was not before?
        const x = a.x + nz * s, z = a.z - nx * s, y = y0 + slope * (s - s0), old = was(s), high = old - ground(x, z);
        const beside = (there) => [0, -w, w].some((side) => there(x + nx * side, z + nz * side));
        if (Math.abs(y - old) > LESS && crossed(x, z, y, old, job.own)) return false;
        if (y < old - LEAST && deckAt(x, z, old, HEAD[0])) return false;
        if ((y > old + LEAST && high <= job.free && beside(onStreet)) || (y > old + LEVEL && high <= LOW && beside(inHouse))) return false;
      }
      const q = last ? b : cut(p, dir, s1 - s0, y1), piece = dir === 'next' ? p : q;
      change(piece, { zebra: false, cls: Math.abs(slope) > RAMP ? ROAD.steps : Math.abs(slope) < 0.01 && piece.e.cls === ROAD.steps ? ROAD.path : piece.cls });
      job.laid.push([p, q, y0, y1]);
      [p, s0, y0] = [q, s1, y1];
      if (last) break;
    }
    if (above(p, y0) <= LOW) job.feet.push([p, dir]);
    return true;
  };

  // From a point that has its new height already down along the way, until that is as high as it was before. flat: it stays level for so many metres. onto: it leads on to another
  // road there. Returns false if something is in the way
  const descend = (a, dir, flat, job, onto = false) => {
    const { slope, up } = job, b = a[dir], l = long(a, b), was = before(a, b), at = (s) => a.y - up * slope * Math.max(0, s - flat), over = (s) => (at(s) - was(s)) * up;
    if (b.was !== null) return false; // a ring
    if (b.low === null && l < NEXT && !flat && !onto && Math.abs(b.y - a.y) <= RAMP * l && lay(a, dir, [[l, b.y]], job)) return true;
    if (b.low === null && job.landing && above(b) - above(a, a.was) > LEVEL) return climb(a, dir, flat, job);
    let s = 0;
    while (s < l && over(s) >= 0.01) s = Math.min(l, s + 0.25);
    if (over(s) < 0.01) {
      for (let from = Math.max(0, s - 0.25), i = 0; i < 6; i++) { // where exactly?
        const m = (from + s) / 2;
        if (over(m) < 0.01) s = m;
        else from = m;
      }
      if (b.low === null || s + Math.abs(b.y - b.low) / slope < l) {
        const [end, y] = s > l - SHORT && b.low === null ? [l, b.y] : [s, was(s)];
        return lay(a, dir, end - flat > SHORT ? [[flat, a.y], [end, y]] : [[end, y]], job);
      }
    }
    if (b.low !== null) return reach(a, dir, flat, job);
    const ways = armsOf(b, back[dir]);
    if (!ways.length || fixed(b)) return false;
    if (ways.length === 1) {
      if (!lay(a, dir, [[Math.min(flat, l), a.y], [l, at(l)]], job)) return false;
      raise(b, at(l));
      return descend(...ways[0], Math.max(0, flat - l), job);
    }
    if (!job.landings--) return false;
    const end = Math.max(Math.min(flat, l), l - levelFor([b, back[dir]], armsOf(b), job));
    const edge = ways.map(([p, to]) => p[to]).find((p) => p.low !== null && long(b, p) < NEAR && p.y > at(end) && p.y <= a.y), from = Math.min(flat, end), closed = ground(b.x, b.z) + CLOSED;
    const lower = up > 0 && at(end) > closed && at(end) < closed + SLIT && a.y - closed <= (end - from) * MOST, y = edge ? edge.y : lower ? closed : at(end);
    return lay(a, dir, [[from, a.y], [end, y], [l, y]], job) && landing(b, y, ways, job);
  };

  // The way comes to the edge of another road before it is down: it goes straight there. If that is too steep, the stairs go on over that road until they meet its surface
  const reach = (a, dir, flat, job) => {
    const b = a[dir], l = long(a, b), from = Math.min(flat, l / 2), room = (l - from) * job.slope, [way] = armsOf(b, back[dir]), { road } = b;
    if (Math.abs(b.y - a.y) <= room + 0.01) {
      if (!lay(a, dir, [[from, a.y], [l, b.y]], job)) return false;
      change(b, { low: null });
      return true;
    }
    if (b.y > a.y || !way || job.up < 0) return false;
    job.own.add(road);
    if (!lay(a, dir, [[from, a.y], [l, a.y - room]], job)) return false;
    change(b, { y: a.y - room, was: b.y, low: null });
    return descend(...way, 0, job, true);
  };

  // A landing at a point where other ways meet: all these ways go on from there
  const landing = (p, y, ways, job) => {
    const all = armsOf(p), left = [];
    job.landing = true;
    raise(p, y);
    for (const [q, dir] of ways) {
      const n = log.length, { landings, laid, feet } = job;
      Object.assign(job, { laid: [...laid], feet: [...feet] });
      if (descend(q, dir, levelFor([q, dir], all, job), job)) continue;
      if (above(q, q.was) > LOW) return false;
      takeBack(n);
      Object.assign(job, { landings, laid, feet });
      left.push([q, dir]);
    }
    return left.every(([q, dir]) => begin(q, dir, job));
  };

  // Stairs that lead up from a new landing are not as steep as before. They go straight to the first of their points that is higher, else to the last one before other ways meet them
  const climb = (a, dir, flat, job) => {
    const parts = [];
    let p = a, to = dir, s = 0;
    for (;;) {
      const b = p[to], ways = armsOf(b, back[to]);
      if (b.was !== null) return false; // a ring
      s += long(p, b);
      parts.push([p, to, s]);
      if (b.y >= a.y || ways.length !== 1 || fixed(b)) break;
      [[p, to]] = ways;
    }
    const top = p[to], ways = armsOf(top, back[to]), stays = top.y >= a.y || !ways.length || fixed(top), y = stays ? top.y : a.y;
    const from = Math.min(flat, s / 2), high = (m) => a.y + ((y - a.y) * Math.max(0, m - from)) / (s - from);
    if (Math.abs(a.y - y) > (s - from) * MOST || (!stays && !job.landings--)) return false;
    let start = 0;
    for (const [q, d, end] of parts) {
      const b = q[d], last = b === top;
      if (!lay(q, d, [[Math.max(0, from - start), a.y], [end - start, last ? y : high(end)]], job)) return false;
      if (!last) raise(b, high(end));
      start = end;
    }
    if (top.low !== null) change(top, { low: null });
    return stays || landing(top, y, ways, job);
  };

  // Does a way soon end without leading anywhere, not to a street and not to a house?
  const blind = (a, dir) => {
    let p = a, to = dir;
    for (let s = 0; s < BLIND; [[p, to]] = armsOf(p[to], back[to])) {
      const b = p[to], { length } = armsOf(b, back[to]);
      if (!length) return !outside(b) && !onStreet(b.x, b.z) && !inHouse(b.x, b.z);
      if (length > 1) return false;
      s += long(p, b);
    }
    return false;
  };

  // A way on the ground that has no room to come down from a landing begins at the foot of other stairs now, or some steps behind that, if one gets from there straight to its
  // next point. A blind one stays, below the landing. Returns false if there is no such place
  const begin = (p, dir, job) => {
    const b = p[dir];
    if (above(b) > LOW) return false;
    const free = (x0, z0) => {
      const l = Math.hypot(b.x - x0, b.z - z0), n = Math.ceil(l * 2);
      for (let k = 1; k < n; k++) {
        const x = x0 + ((b.x - x0) * k) / n, z = z0 + ((b.z - z0) * k) / n;
        if (crossed(x, z, ground(x, z), Infinity, job.own) || inHouse(x, z)) return false;
        for (const [q, r, y0, y1] of job.laid) if (around({ pts: [q.x, q.z, r.x, r.z] }, x, z, p.e.width, (far, _, t) => y0 + (y1 - y0) * t - ground(x, z) > LEVEL)) return false;
      }
      return l > SHORT;
    };
    let best = null;
    for (const [f, to] of job.feet) for (const [q, on] of [[f, to], ...armsOf(f, back[to])]) for (const metres of BEHIND) {
      const r = q[on], l = r ? long(q, r) : 0;
      if (metres && !(l > metres + SHORT && above(r) <= LOW)) continue;
      const t = metres / (l || 1), x = q.x + (r ? (r.x - q.x) * t : 0), z = q.z + (r ? (r.z - q.z) * t : 0), all = metres + Math.hypot(b.x - x, b.z - z);
      if (all < (best?.all ?? Infinity) && free(x, z)) best = { all, q, on, metres };
    }
    if (!best && !blind(p, dir)) return false;
    const at = !best ? { ...p, y: p.was } : best.metres ? cut(best.q, best.on, best.metres, before(best.q, best.q[best.on])(best.metres)) : best.q, { x, z, y } = at;
    if (best) know(at);
    if (!p[back[dir]]) {
      change(p, { x, z, y });
      if (best) know(p);
      return true;
    }
    const [prev, next] = dir === 'next' ? [p, b] : [b, p], start = { ...prev, i: -1, was: null, low: null, road: null, x, z, y, prev, next };
    change(prev, { next: start });
    change(next, { prev: start });
    change(dir === 'next' ? p : start, { gone: true });
    if (best) know(start);
    return true;
  };

  // How steep is it from a point of the height y to the best one of the next points of its way, up to where other ways meet it or it is on the ground? Or to the first one that is
  // hardly lower. up: -1 if the way leads up from there, then only as far as it does: no footbridge comes down for its stairs
  const gentle = (a, dir, y, up) => {
    let p = a, to = dir, s = 0, least = Infinity;
    for (;;) {
      const b = p[to], ways = armsOf(b, back[to]);
      s += long(p, b);
      least = Math.min(least, Math.max(0, ((y - b.y) * up) / s));
      if (least <= EASY || ways.length !== 1 || fixed(b) || above(b) <= LOW) return least;
      [[p, to]] = ways;
      if (up < 0 && p[to].y - p.y < EASY * long(p, p[to])) return least;
    }
  };

  // From a point on a road, whose surface is so high there, along the way to the places where that leaves the road. edges: a new point at each of them. Returns false if the way ends
  // on the road, or rather in its concrete
  const over = (a, dir, y, edges, start) => {
    const b = a[dir], l = long(a, b), many = Math.ceil(l * 10), deck = (t) => deckAt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, y, STEP, RAIL, start.cut);
    const line = [[0, y]], apart = a.y - flush(a, y); // the surface along the way: [metres from a, how high]. apart: the way was so much higher there, as a pavement may be, or lower
    let k = 1, on = 0, off = 1, road = null, far = Infinity, inside = false;
    for (let there; k <= many && (there = deck(k / many)); k++) {
      [on, y, far, road] = [k / many, ...there];
      inside ||= far < road.width / 2;
      line.push([on * l, y]);
    }
    for (let i = 0; k <= many && i < 5; i++) { // where exactly?
      off = i ? off : k / many;
      const t = (on + off) / 2, there = deck(t);
      if (there) [on, y, , road] = [t, ...there];
      else off = t;
    }
    if (road && !inside && off * l > ALONG) [off, y, line.length] = [0, line[0][1], 1]; // it goes along beside the road, there it leaves at once
    const sink = (p) => change(p, { sunk: true, cls: p.cls === ROAD.steps ? ROAD.path : p.cls }); // on a road there are no steps
    // Up to that place the way goes up and down with the road. A pavement comes down to it bit by bit, but what begins below the asphalt comes out of it soon
    const rest = Math.max(0.01, apart > 0 ? line.at(-1)[0] : -apart / OUT), floor = line.map(([s, high]) => flush(a, high) + apart * Math.max(0, 1 - s / rest));
    const bend = (p, from = 0, to = line.length - 1) => {
      if (!to) return;
      const [[s0], [s1]] = [line[from], line[to]], [y0, y1] = [floor[from], floor[to]];
      let most = FOLD, at = 0;
      for (let i = from + 1; i < to; i++) {
        const [s] = line[i], out = Math.abs(floor[i] - y0 - ((y1 - y0) * (s - s0)) / (s1 - s0));
        if (out > most && Math.min(s - s0, s1 - s) > SHORT) [most, at] = [out, i];
      }
      if (!at) return;
      const q = cut(p, dir, line[at][0] - s0, floor[at]);
      bend(p, from, at);
      bend(q, at, to);
    };
    if (off * l < l - SHORT) {
      const metres = Math.max(off * l, SHORT / 2), low = before(a, b)(metres), high = flush(a, y), n = log.length, near = Math.abs(high - low) <= LEAST;
      if ((near && Math.abs(a.y - (a.was ?? a.y)) < FOLD) || (high < low && !near && !start.middle)) return true;
      const p = cut(a, dir, metres, near ? low : high);
      if (!near && high < low && gentle(p, dir, high, -1) > MOST) { // no room for stairs that begin at the edge
        takeBack(n);
        return true;
      }
      if (!near) {
        change(p, { low, road: road ?? deck(0)?.[2] });
        edges.push({ p, dir, start });
      }
      sink(dir === 'next' ? a : p);
      bend(a);
      return true;
    }
    if (b.low !== null && b.y > y) change(b, { low: Math.max(b.low, flush(b, y)) }); // the edge of a higher road, above this one
    if (b.road || y - b.y <= LEAST || b.was !== null) return true; // from where it is as high as the road it begins anew
    const ways = armsOf(b, back[dir]);
    if (!ways.length || outside(b)) return false;
    for (const p of meeting(b)) change(p, { y: flush(p, y), was: p.y });
    sink(dir === 'next' ? a : b);
    bend(a);
    return ways.every(([p, to]) => over(p, to, y, edges, start));
  };

  // Lets a way come down from the edge of a road: as gently as it can, then steeper, then with landings, and only where nothing else is possible on a street
  const comeDown = ({ p, dir }) => {
    const { y, low } = p, up = Math.sign(y - low), least = Math.max(EASY, gentle(p, dir, y, up)), n = log.length;
    const plain = [least, ...[RAMP, ...STAIRS].filter((slope) => slope > least && up > 0)].filter((slope) => slope <= MOST);
    for (const free of up > 0 ? [UP, LOW] : [LOW]) for (const tight of [false, true]) for (let landings = tight ? 1 : 0; landings <= (up > 0 ? LANDINGS : 0); landings++) {
      for (const slope of landings ? STAIRS : plain) {
        change(p, { was: low, low: null });
        if (descend(p, dir, 0, { slope, up, landings, free, tight, own: new Set(meeting(p[back[dir]]).map((q) => q.e)), laid: [], feet: [] })) return true;
        takeBack(n);
      }
    }
    return false;
  };

  // All of them together. Returns the start where it does not work. begun: how much was changed before each start, and how many edges there were
  const edges = [], begun = [];
  const all = () => {
    for (const start of starts.slice(begun.length)) {
      begun.push([log.length, edges.length]);
      const p = chain(start.e)[start.i];
      // Where a road goes on, all ways that meet in its middle lie in it
      if (start.middle && goesOn(p.x, p.z, start.y) && !meeting(p).some(({ e }) => e.made || e.steel)) for (const q of meeting(p)) {
        const y = flush(q, start.y), part = q.e.part & ((q.prev ? 0 : 1) | (q.next ? 0 : 2));
        if (part || Math.abs(q.y - y) > FOLD) change(q, { y, was: q.y, whole: true });
      }
      if (!over(p, start.dir, start.y, edges, start)) return start;
      settle();
    }
    for (const edge of [...edges].sort((p, q) => q.p.y - p.p.y)) if (edge.p.low !== null) {
      if (!comeDown(edge)) return edge.start;
      settle();
    }
    return null;
  };
  for (let wrong; (wrong = all()); ) { // that one stays as it was, and all that came after it begins anew
    const i = starts.indexOf(wrong), [changes, many] = begun[i];
    takeBack(changes);
    edges.length = many;
    begun.length = i;
    starts.splice(i, 1);
  }

  for (const e of new Set(log.map(([p]) => p.e))) {
    const points = [], old = { n: e.n, pts: e.pts, lift: e.lift ?? new Float32Array(e.n) }, first = { ...e };
    for (let [p] = chain(e); p; p = p.next) points.push(p);
    const marks = ['shut', 'stop', 'part', 'bare', 'meets'].filter((k) => e[k]).map((k) => [k, k === 'part' ? e[k] & ~((points[0].whole ? 1 : 0) | (points.at(-1).whole ? 2 : 0)) : e[k]]);
    const heights = points.map((p) => Math.max(0, above(p))), way = (from, to) => ({
      n: to - from + 1,
      pts: Float32Array.from(points.slice(from, to + 1).flatMap(({ x, z }) => [x, z])),
      lift: heights.slice(from, to + 1).some((h) => h > LOW) ? Float32Array.from(heights.slice(from, to + 1)) : null,
    });
    follow(tile, old, way(0, points.length - 1));
    // It becomes several ways where it is another thing now
    const same = (p, q) => p.cls === q.cls && p.zebra === q.zebra && p.sunk === q.sunk && !p.gone && !q.gone;
    for (let from = 0, to, target = e; from < points.length - 1; from = to) {
      for (to = from + 1; to < points.length - 1 && same(points[from], points[to]);) to++;
      const { cls, zebra, sunk, gone } = points[from], bits = (from ? 0 : 1) | (to < points.length - 1 ? 0 : 2);
      if (gone) continue;
      if (!target) roads.push(target = { ...first });
      Object.assign(target, way(from, to), { cls, flags: zebra ? first.flags : first.flags & ~ZEBRA }, sunk && { sunk }, Object.fromEntries(marks.map(([k, v]) => [k, v & bits])));
      target = null;
    }
  }

  // Where they lie on a road they lean as it does: so many metres up for each metre to x and to z. Else a way that is level from side to side sticks out of a road that goes up
  const floor = (x, z, y, most, cut = false) => deckAt(x, z, y, most, RAIL + 0.05, cut);
  for (const e of roads) if (walked(e) && e.lift && !e.made && !e.steel) for (let i = 0; i < e.n; i++) {
    const x = e.pts[i * 2], z = e.pts[i * 2 + 1], deck = e.lift[i] > LOW && floor(x, z, floorOf(e, i || 1, i ? 1 : 0), LEAST, outside({ x, z }));
    if (!deck) continue;
    const [y, , { pts }, k] = deck, dx = pts[k * 2] - pts[k * 2 - 2], dz = pts[k * 2 + 1] - pts[k * 2 - 1], l = Math.hypot(dx, dz) || 1;
    // How high is the road half a breadth of the way before and behind that place? Where it ends sooner that place itself counts
    const [a, b] = [-e.width / 2, e.width / 2].map((s) => {
      const there = floor(x + (dx / l) * s, z + (dz / l) * s, y, LEVEL);
      return there ? [s, there[0]] : [0, y];
    });
    const up = (b[1] - a[1]) / (b[0] - a[0] || 1);
    if (Math.abs(up) > 0.001) (e.lean ??= new Float32Array(e.n * 2)).set([(up * dx) / l, (up * dz) / l], i * 2);
  }
  return tile;
}
