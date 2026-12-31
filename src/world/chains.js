// All ways on foot of a tile as chains of points. With them a way can get other heights and other parts, one can try whether that works, and take it back. Two jobs that are done when a
// tile is unpacked need this: stairs.js, for the ways that lead on to a raised road, and feet.js, for those that come down in a street.
//
// About a point:
//   i            its number in the way e, -1 for a new one
//   y, was       how high over the sea, and the same before, as long as something is tried
//   road, low    it is at the edge of this road, and the way was so high there before, as long as it does not come down from there yet
//   whole        the end of a way that lies on a road with all its breadth. There it needs no rail: no `part`, see ends.js
//   lean         how it leans there, if it lies on a road that goes up, see reachRoads() in stairs.js
// and about the way from there to the next one: cls: what it is, zebra: is it a crossing, sunk: it lies on a road, gone: it is not there any more.
// No road for cars is changed. New parts of a way come behind all others: the streets of the jams are known by their number, see src/roads/pieces.js.

import { TILE } from '../../shared/geo.js';
import { AREA, STYLE, ZEBRA } from '../../shared/kinds.js';
import { around, follow, heightAt, holds } from './ends.js';
import { HEAD, LEVEL, LOW } from './landings.js';
import { key, lines, sorted, walked } from './nearby.js';

export const SAME = 0.15; // metres: a way begins on a road if its point is so close to the middle line
export const STEP = 0.55; // metres: people get up a step like this. A way goes on from one road over another one beside it if that is no more than this higher or lower
export const LESS = 0.05; // metres: where there is less room than one needs a way takes away no more than this
const STREET = 0.2; // metres beside the asphalt of a street that stay free

export const back = { next: 'prev', prev: 'next' }, long = (p, q) => Math.hypot(q.x - p.x, q.z - p.z);
export const outside = ({ x, z }) => Math.min(x, z) < 0.06 || Math.max(x, z) > TILE - 0.06; // is it at the border of the tile? There a way goes on in the next one
// Is another way that is so much higher, or lower with a minus, too close to pass below it?
export const narrow = (e, off) => Math.abs(off) > STEP && (off < 0 ? -off < HEAD[1] : off < HEAD[walked(e) ? 1 : 0]);

// ground(x, z): how high over the sea the land is
export function chainsOf(tile, ground) {
  const { roads } = tile;
  // How high over the sea a way is at a place of its middle line, see around()
  const floorOf = (e, i, t) => {
    const k = i * 2, { pts } = e;
    return ground(pts[k - 2] + (pts[k] - pts[k - 2]) * t, pts[k - 1] + (pts[k + 1] - pts[k - 1]) * t) + heightAt(e, i, t);
  };

  // log: all that was changed, to take it back, settled: so much of that is no longer only tried
  const chains = new Map(), places = new Map(), log = [];
  let settled = 0, ways = null, streets = null, houses = null; // these are only made where they are needed
  const others = (x, z) => (ways ??= lines(roads.filter((e) => e.lift || walked(e)), SAME))(x, z);
  // Most ways of a tile are never asked for, so the points of a way are made when it is first needed, and so are the lists of all points at a place
  const chain = (e) => {
    if (chains.has(e)) return chains.get(e);
    const list = Array.from({ length: e.n }, (_, i) => ({
      e, i, x: e.pts[i * 2], z: e.pts[i * 2 + 1], y: floorOf(e, i || 1, i ? 1 : 0), was: null, low: null, road: null, prev: null, next: null,
      cls: e.cls, zebra: !!(e.flags & ZEBRA), sunk: !!e.sunk, gone: false, whole: false, lean: e.lean ? [e.lean[i * 2], e.lean[i * 2 + 1]] : null,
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
    const b = a[dir], t = metres / long(a, b), [prev, next] = dir === 'next' ? [a, b] : [b, a], lean = a.lean && a.lean.map((v, k) => v + (b.lean[k] - v) * t);
    const p = { ...prev, i: -1, was: null, low: null, road: null, lean, x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y, prev, next };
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
  const above = (p, y = p.y) => y - ground(p.x, p.z);

  // Is there a street on the ground or a house?
  const onStreet = (x, z) => (streets ??= lines(roads.filter((e) => !walked(e)), STREET))(x, z)
    .some(({ e, from, to }) => around(e, x, z, e.width / 2 + STREET, (_, i, t) => heightAt(e, i, t) <= LOW, from, to));
  // Or water? What the picture of the ground shows on top of that, such as a square, comes later in the list
  const wet = (x, z) => {
    let is = tile.rivers.some((r) => around(r, x, z, r.width / 2, () => true));
    for (const { kind, rings } of tile.areas) if (kind >= AREA.water && holds(rings, x, z)) is = kind === AREA.water || kind === AREA.pool;
    return is;
  };
  const inHouse = (x, z) => (houses ??= sorted(tile.buildings.filter((b) => b.style !== STYLE.canopy), (b) => b.rings[0], () => 0))(x, z).some(({ e }) => holds(e.rings, x, z));
  // Or another way, higher or lower than y, but not so much that one passes below? It does not count if there was no more room before, when this one was as high as `old`.
  // own: all ways that meet there
  const crossed = (x, z, y, old, own) => others(x, z).some(({ e, from, to }) => !own.has(e) && around(e, x, z, e.width / 2, (_, i, t) => {
    const high = floorOf(e, i, t), off = high - y, was = high - old;
    return narrow(e, off) && (!narrow(e, was) || Math.abs(off) < Math.abs(was) - LESS);
  }, from, to));

  // Gives the ways that were changed their new points and heights
  const write = () => {
    for (const e of new Set(log.map(([p]) => p.e))) {
      const points = [], old = { n: e.n, pts: e.pts, lift: e.lift ?? new Float32Array(e.n) }, first = { ...e };
      for (let [p] = chain(e); p; p = p.next) points.push(p);
      const marks = ['shut', 'stop', 'part', 'bare', 'meets'].filter((k) => e[k]).map((k) => [k, k === 'part' ? e[k] & ~((points[0].whole ? 1 : 0) | (points.at(-1).whole ? 2 : 0)) : e[k]]);
      const heights = points.map((p) => Math.max(0, above(p))), way = (from, to) => ({
        n: to - from + 1,
        pts: Float32Array.from(points.slice(from, to + 1).flatMap(({ x, z }) => [x, z])),
        lift: heights.slice(from, to + 1).some((h) => h > LOW) ? Float32Array.from(heights.slice(from, to + 1)) : null,
        ...(e.lean && { lean: Float32Array.from(points.slice(from, to + 1).flatMap(({ lean }) => lean)) }),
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
  };

  return { floorOf, others, log, chain, pointsAt, know, change, takeBack, settle, cut, meeting, armsOf, raise, above, onStreet, inHouse, wet, crossed, write };
}
