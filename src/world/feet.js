// Stairs and ramps that come down in a street. The map joins all ways on the middle line of a street, so most of those that come across it had their foot in its lanes, and some that go
// along beside it stood in it with a part of their breadth. Here they end beside the asphalt as soon as a tile is unpacked, so that what is drawn, what one bumps into and the guide all
// know the same:
//   - Back: the foot goes back along its way until it is out of the street, and if there is room the pavement stays free, too. What is left of the way lies on the ground, below the asphalt:
//     nobody sees it, but the guide still knows that one gets from there to the other side.
//   - Aside: stairs that go along the street move away from it, and the bridge gets longer or shorter. If something is in the way of that, only the foot moves, and the stairs turn.
//   - Corner: if there is no room for all steps they turn at a landing beside the street, and the last ones go along it.
//   - Up: the foot is beside the street, but the way was too low over it. So it is steeper there, from the same foot.
//   - A bridge that comes down over a street and goes up again at once stays up.
// Where houses, water, other ways, a station or the border of the tile are in the way of all that they stay as they were, see docs/handover/stairs-in-streets.md.
// How a way gets other heights and parts: see chains.js.

import { ROAD } from '../../shared/kinds.js';
import { MEETS } from '../../shared/links.js';
import { back, chainsOf, long, narrow, outside } from './chains.js';
import { around, heightAt } from './ends.js';
import { LEVEL, LOW, RAIL } from './landings.js';
import { lines, walked } from './nearby.js';
import { pavementWidth } from './roads.js';

const STANDS = 3; // metres: a way that is lower than this over a street stands in it
const CLEAR = 4.9; // metres: and one that was higher than this over a street does not get lower
const FLAT = 0.3; // metres: a street lies on the ground if it is no higher, and a way that is lower everywhere is left alone
const KERB = 0.1; // metres: so much of the breadth may lie on the asphalt of a street, but no new foot does that
const BEAT = 0.25; // metres between two places that are looked at, and four times as many on ways that only turn a bit
const FAR = 60; // metres: no longer way up is looked at
const DROP = 0.1; // metres: and it ends where it comes down again
const RAMP = 0.28, STAIRS = [0.62, 0.7, 0.8]; // so steep is a new ramp, and so are new stairs, see stairs.js
const DEAR = [0, 3, 6]; // so much worse are the steeper stairs. All that can be tried has a number like that, and the lowest one that works is taken
const ROOMS = [0, 0.5, 1]; // metres that stay free between the street and the foot, if there is no room for all of the pavement
const MORE = 0.5; // metres: something may be in the way beside the street, but not so much further away, or twice as much…
const WIDE = 7; // metres: so far stairs move to the side
const BESIDE = 3; // metres: stairs that are no further away go along beside a street
const TURN = [0.35, 0.5]; // radians: so much turns a bridge at most when its stairs move, and so much turn the stairs
const BODY = 0.5; // metres: somebody who walks on a footpath on the ground needs so much room beside its middle
const NEAR = 5; // metres: a piece of a way that is shorter moves together with the stairs that it meets
const FLIGHT = 12; // metres: and so does one that goes up, if it is shorter than this
const MANY = 60; // points: no more than these move together
const EDGE = 0.1; // metres: a landing is so much longer than the stairs that come up to it are wide
const SHORT = 0.15; // metres: no new part of a way is shorter

// terrain: the heights of the land, without it the land is flat
export function leaveStreets(tile, terrain = null) {
  const { ox, oz, roads } = tile, ground = terrain ? (x, z) => terrain.at(ox + x, oz + z) : () => 0, feet = [], sags = [];
  for (const e of roads) if (walked(e) && e.lift && !e.made && !e.steel) for (let i = 0; i < e.n; i++) {
    if (e.lift[i] <= LOW) {
      for (const [step, dir] of [[-1, 'prev'], [1, 'next']]) if (e.lift[i + step] > LOW) feet.push([e, i, dir]);
    } else if (e.lift[i] < STANDS && Math.min(e.lift[i - 1], e.lift[i + 1]) > CLEAR) sags.push([e, i]);
  }
  if (!feet.length && !sags.length) return tile;
  const { floorOf, others, log, chain, know, change, takeBack, settle, cut, meeting, armsOf, raise, above, inHouse, wet, write } = chainsOf(tile, ground);
  const streets = lines(roads.filter((e) => !walked(e)), BESIDE);

  // The street on the ground at a place, or no more than `room` beside it. Of several the one in which it lies deepest: [so many metres from its edge, the way out: x, z, along it: x, z,
  // how wide the pavement is on this side, how high the street is]
  const streetAt = (x, z, room = 0) => {
    let best = null;
    for (const { e, from, to } of streets(x, z)) around(e, x, z, e.width / 2 + room, (far, i, t) => {
      const deep = e.width / 2 - far, { pts } = e, k = i * 2, high = heightAt(e, i, t);
      if (high > FLAT || deep <= (best ? best[0] : -Infinity)) return;
      const dx = pts[k] - pts[k - 2], dz = pts[k + 1] - pts[k - 1], l = Math.hypot(dx, dz) || 1, side = Math.sign((z - pts[k - 1]) * dx - (x - pts[k - 2]) * dz) || 1;
      best = [deep, (-dz / l) * side, (dx / l) * side, dx / l, dz / l, pavementWidth(e, side), high];
    }, from, to);
    return best;
  };
  const deepAt = (x, z) => streetAt(x, z)?.[0] ?? -1;
  const dirOf = (a, b) => { const l = long(a, b) || 1; return [(b.x - a.x) / l, (b.z - a.z) / l]; };
  const slopeOf = ([a, to]) => Math.abs(above(a) - above(a[to])) / long(a, a[to]);
  const first = ([a, to]) => (to === 'next' ? a : a[to]); // the point that says what kind of way a piece is

  // Does a point have to stay where it is? At the border of the tile, on a road and at its edge, at a station
  const fixed = (p) => outside(p) || MEETS.some(([x, z]) => Math.hypot(ox + p.x - x, oz + p.z - z) < 0.2) || meeting(p).some(({ e, sunk, prev }) => e.made || e.steel || sunk || prev?.sunk)
    || (above(p) > LOW && others(p.x, p.z).some(({ e, from, to }) => !walked(e) && around(e, p.x, p.z, e.width / 2 + RAIL, (_, i, t) => Math.abs(floorOf(e, i, t) - p.y) < LEVEL, from, to)));

  // The way up from a foot, as far as no other way meets it: { p: a point, s: so many metres from the foot, h: how high above the ground, on: [point, direction] of the piece that goes on }…
  const lineUp = (p, dir) => {
    const line = [{ p, s: 0, h: Math.max(0, above(p)), on: null }];
    for (let a = p, to = dir, s = 0; ;) {
      const b = a[to], h = above(b), last = line.at(-1);
      if (h < last.h - DROP) return line;
      last.on = [a, to];
      s += long(a, b);
      line.push({ p: b, s, h, on: null });
      const ways = armsOf(b, back[to]);
      if (s > FAR || ways.length !== 1 || fixed(b)) return line;
      [[a, to]] = ways;
    }
  };
  const legsOf = (line) => line.slice(0, -1).map(({ on }) => on);
  const ownOf = (line) => new Set(line.flatMap(({ p }) => meeting(p).map(({ e }) => e)));

  // Does it stand in a street?
  const stands = (line) => {
    for (let k = 1; k < line.length && line[k - 1].h < STANDS; k++) {
      const { p: a, h: h0, on } = line[k - 1], { p: b, h: h1 } = line[k], w = on[0].e.width / 2, [dx, dz] = dirOf(a, b), many = Math.ceil(long(a, b) / BEAT);
      for (let i = 0; i < many; i++) {
        const t = (i + 0.5) / many, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, h = h0 + (h1 - h0) * t;
        if (h >= STANDS) break;
        if (h > LOW) for (const side of [0, -w, w]) {
          const street = streetAt(x - dz * side, z + dx * side);
          if (street && street[0] > KERB && h > street[6] + LOW) return true;
        }
      }
    }
    return false;
  };

  // Some pieces of ways, place by place: s: so many metres from the first one, l: it stands for so many metres, x, z, h: how high the way is above the ground, nx, nz: from its middle to
  // its edge, deep: so far one of its sides lies in the asphalt, floor: how high that is, mid: the street at its middle, house: is there a house, ways: the others there: [way, how high
  // above the ground]… own: ways that do not count, beat: so many metres from one place to the next, far: only as far as this
  const look = (pieces, own, beat = BEAT, far = Infinity) => {
    const list = [];
    let from = 0;
    for (const [a, to] of pieces) {
      const b = a[to], l = long(a, b), many = Math.ceil(l / beat), [dx, dz] = dirOf(a, b), w = a.e.width / 2, h0 = above(a), h1 = above(b);
      for (let k = 0; k < many; k++) {
        const t = (k + 0.5) / many, s = from + l * t, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, base = ground(x, z), mid = streetAt(x, z), ways = [];
        if (s > far) return list;
        let deep = mid ? mid[0] : -1, floor = mid ? mid[6] : 0, house = inHouse(x, z), before = null;
        for (const side of [-1, 1]) {
          const px = x - dz * w * side, pz = z + dx * w * side, there = others(px, pz), street = streetAt(px, pz);
          if (street && street[0] > deep) [deep, floor] = [street[0], street[6]];
          house ||= inHouse(px - dz * RAIL * side, pz + dx * RAIL * side);
          if (there !== before) for (const { e, from: i0, to: i1 } of there) if (!own.has(e)) around(e, x, z, w + Math.max(e.width / 2, RAIL + BODY), (metres, i, u) => {
            if (metres < w + (heightAt(e, i, u) > LOW ? e.width / 2 : RAIL + BODY)) ways.push([e, floorOf(e, i, u) - base]);
          }, i0, i1);
          before = there;
        }
        list.push({ s, l: l / many, x, z, h: Math.max(0, h0 + (h1 - h0) * t), nx: -dz * w, nz: dx * w, deep, floor, mid, house, ways });
      }
      from += l;
    }
    return list;
  };
  // What is in the way there, in metres: stands: in a street, low: lower than CLEAR over one, house, water. shut: the ways that are too close above or below. high: how high the way is
  const sum = (places, high = (q) => q.h) => {
    const all = { stands: 0, low: 0, house: 0, water: 0, shut: new Set() };
    for (const q of places) {
      const h = high(q);
      if (h > q.floor + LOW && q.deep > 0 && h < CLEAR) all[h < STANDS ? 'stands' : 'low'] += q.l;
      if (q.house) all.house += q.l;
      if (h <= LOW && q.deep <= 0 && wet(q.x, q.z)) all.water += q.l;
      for (const [e, up] of q.ways) if (narrow(e, up - h)) all.shut.add(e);
    }
    return all;
  };
  const fits = (now, was) => !now.stands && now.low <= was.low + was.stands + BEAT && now.house <= was.house + BEAT && now.water <= was.water + BEAT && [...now.shut].every((e) => was.shut.has(e));

  // Where a line turns its stairs have a landing: [so many metres from the foot, half as long as the landing]…
  const bendsOf = (line) => line.slice(1, -1).flatMap(({ p, s }, i) => {
    const [ux, uz] = dirOf(line[i].p, p), [vx, vz] = dirOf(p, line[i + 2].p), turn = Math.acos(Math.max(-1, Math.min(1, ux * vx + uz * vz)));
    return turn > 0.6 ? [[s, (line[i].on[0].e.width / 2) * Math.min(1.2, Math.tan(turn / 2)) + EDGE]] : [];
  });
  // The heights of a line that goes up only from so many metres behind its foot, until it is as high as the line `as`: [metres from the foot, how high]…, or null if it does not get there
  const profile = (as, start, slope, bends) => {
    const out = [[0, 0], [start, 0]], end = as.at(-1).s;
    let s = start, h = 0;
    const go = (to, up) => { // up to there, or to where it meets the other line
      for (let k = 1; k < as.length && s < to; k++) {
        const { s: s0, h: h0 } = as[k - 1], { s: s1, h: h1 } = as[k], old = (h1 - h0) / (s1 - s0 || 1), last = Math.min(to, s1);
        if (last <= s) continue;
        const meets = up > old ? s + (h0 + old * (s - s0) - h) / (up - old) : Infinity, next = Math.min(last, Math.max(s, meets));
        h += up * (next - s);
        s = next;
        if (meets > last) continue;
        out.push([s, h]);
        return true;
      }
      out.push([s, h]);
      return false;
    };
    for (const [at, half] of bends) if (at > start && at - half < end && (go(at - half, slope) || go(at + half, 0))) return out;
    return go(end, slope) ? out : null;
  };
  const heightIn = (prof, s) => {
    let k = 1;
    while (k < prof.length - 1 && prof[k][0] < s) k++;
    const [[s0, h0], [s1, h1]] = [prof[k - 1], prof[k]];
    return h0 + (h1 - h0) * (s1 > s0 ? (s - s0) / (s1 - s0) : 1);
  };
  // Gives a line these heights where they are lower, or higher
  const lay = (line, prof, higher = false) => {
    const [end] = prof.at(-1);
    for (let k = 1; k < line.length && line[k - 1].s < end - SHORT; k++) {
      const { on: [a, to], s: from } = line[k - 1], { p: b, s: till, h: old } = line[k];
      let p = a, s0 = from;
      const piece = (q, r, s1) => {
        const slope = (heightIn(prof, s1) - heightIn(prof, s0)) / (s1 - s0), one = to === 'next' ? q : r;
        change(one, { zebra: one.zebra && slope < 0.01, cls: slope > RAMP + 0.01 ? ROAD.steps : one.cls === ROAD.steps ? ROAD.path : one.cls });
      };
      for (const [s1, h] of prof) if (s1 > s0 + SHORT && s1 < till - SHORT) {
        const q = cut(p, to, s1 - s0, 0);
        change(q, { y: ground(q.x, q.z) + h });
        piece(p, q, s1);
        [p, s0] = [q, s1];
      }
      if (s0 < end - SHORT) piece(p, b, till);
      if (till < end + SHORT) raise(b, ground(b.x, b.z) + (higher ? Math.max : Math.min)(old, heightIn(prof, till)));
    }
  };

  // Each of these returns what can be tried: cost: how bad it is, make(): does it and tells whether it fits

  const goBack = (line, own) => {
    const legs = legsOf(line), top = line.find(({ h }) => h > line.at(-1).h - LOW).s, places = look(legs, own, BEAT, top + WIDE), tries = [];
    // How far does the street reach? Only out of it, not into the next one
    let least = Infinity, k = 0, pave = 0;
    for (; k < places.length && places[k].deep > 0; k++) {
      const { mid } = places[k];
      if (mid && mid[0] > least + FLAT) return tries;
      if (mid) [least, pave] = [Math.min(least, mid[0]), mid[5]];
    }
    if (!k || k === places.length) return tries;
    const edge = places[k].s, deep = Math.max(0, places[0].mid?.[0] ?? 0), was = sum(places), bends = bendsOf(line);
    const ramp = legs[0][0].cls === ROAD.steps ? 0 : Math.max(0.05, Math.min(RAMP, line[1].h / line[1].s)); // so steep it was, if it was not stairs
    const slopes = [...(ramp ? [[ramp, 0], [RAMP, 1]] : []), ...STAIRS.map((slope, i) => [slope, DEAR[i] + (ramp ? 6 : 0)])];
    for (const room of [...ROOMS, ...(pave > 1 ? [pave] : [])]) {
      const start = edge + room;
      if (places.some(({ s, deep: d }) => s > edge && s < start + BEAT && d > 0)) break;
      for (const [slope, dear] of slopes) for (const flats of bends.length ? [bends, []] : [bends]) {
        const prof = profile(line, start, slope, flats);
        if (!prof) continue;
        const [end] = prof.at(-1), turns = flats.length ? 0 : bends.filter(([s]) => s > start && s < end).length;
        tries.push({
          cost: dear + (pave > 1 && room < pave ? 1.5 : 0) + Math.max(0, 1 - room) + turns * 2 + start * 0.1 + 0.7 * Math.max(0, start - deep - 2.5),
          make: () => fits(sum(places, (q) => (q.s < end ? heightIn(prof, q.s) : q.h)), was) && (lay(line, prof), true),
        });
      }
    }
    return tries;
  };

  const up = (line, own) => {
    const most = Math.max(...line.map(({ h }) => h)), high = most < CLEAR + 1 ? most : CLEAR, { s: top, h: till } = line.find(({ h }) => h > high - LOW), [{ p }] = line;
    if (high < STANDS || deepAt(p.x, p.z) > 0) return [];
    const legs = legsOf(line), bends = bendsOf(line), places = look(legs, own), was = sum(places), steps = legs.some(([a]) => a.cls === ROAD.steps);
    return [RAMP, ...STAIRS].slice(steps ? 1 : 0).flatMap((slope) => {
      const prof = profile([{ s: 0, h: high }, { s: top, h: high }], 0, slope, bends);
      if (!prof || prof.at(-1)[0] > top - SHORT) return [];
      prof.push([top, till]);
      const make = () => fits(sum(places, (q) => (q.s < top ? Math.max(q.h, heightIn(prof, q.s)) : q.h)), was) && (lay(line, prof, true), true);
      return [{ cost: 4 + (slope === RAMP ? -1 : DEAR[STAIRS.indexOf(slope)]), make }];
    });
  };

  const aside = (line, own) => {
    // Along which street does it go?
    const tries = [], along = (q, r) => {
      const there = Math.min(above(q), above(r)) < CLEAR && streetAt((q.x + r.x) / 2, (q.z + r.z) / 2, BESIDE), [dx, dz] = dirOf(q, r);
      return there && Math.abs(dx * there[3] + dz * there[4]) > 0.7 ? there : null;
    };
    let street = null, top = 0;
    for (let k = 1; k < line.length; k++) {
      const there = along(line[k - 1].p, line[k].p);
      if (there) [street, top] = [street && street[0] > there[0] ? street : there, k];
      else if (street && line[k].s - line[k - 1].s > NEAR) break;
    }
    if (!street || fixed(line[0].p)) return tries;
    // All stairs and ramps that hang together there move together
    const group = new Set();
    for (const todo = line.slice(0, top + 1).flatMap(({ p }) => meeting(p)); todo.length && group.size < MANY;) {
      const q = todo.pop();
      if (group.has(q)) continue;
      group.add(q);
      for (const dir of ['next', 'prev']) {
        const r = q[dir], high = r ? Math.max(above(q), above(r)) : 0;
        if (high > LOW && !group.has(r) && !fixed(r) && (long(q, r) < (Math.abs(above(q) - above(r)) > LEVEL ? FLIGHT : NEAR) || along(q, r))) todo.push(...meeting(r));
      }
    }
    const flight = line.slice(0, line.findIndex(({ p }) => !group.has(p)) >>> 0), end = flight.at(-1).s, [, nx, nz] = street;
    if (flight.length < 2) return tries;
    // Which way? The bridge stays in its line if it gets longer or shorter
    const ways = [[nx, nz, false]];
    if (group.size < MANY && ![...group].some(fixed)) {
      let straight = false;
      for (const q of group) if (above(q) > LOW) for (const dir of ['next', 'prev']) if (q[dir] && !group.has(q[dir])) {
        const [ux, uz] = dirOf(q, q[dir]), c = ux * nx + uz * nz;
        if (Math.abs(c) > 0.5) ways.push([ux / c, uz / c, true]);
        straight ||= Math.abs(c) > 0.98;
      }
      if (!straight) ways.push([nx, nz, true]);
    }
    for (const [vx, vz, all] of ways) {
      // So much of the way each point moves
      const moves = new Map(all ? [...group].map((q) => [q, 1]) : flight.flatMap(({ p, s }) => (s < end - 0.01 ? meeting(p).map((q) => [q, 1 - s / end]) : [])));
      const ours = [], rest = [];
      for (const q of moves.keys()) for (const dir of ['next', 'prev']) if (q[dir] && (dir === 'next' || !moves.has(q[dir]))) (group.has(q[dir]) && Math.max(above(q), above(q[dir])) > LOW ? ours : rest).push([q, dir]);
      const pieces = [...ours, ...rest];
      const low = ours.flatMap(([q, dir]) => {
        const from = moves.get(q), by = (moves.get(q[dir]) ?? 0) - from, l = long(q, q[dir]);
        return look([[q, dir]], own).filter(({ h }) => h < STANDS).map((there) => [there, from + (by * there.s) / l]);
      });
      const state = () => {
        const [a, b] = [sum(look(ours, own)), sum(look(rest, own, BEAT * 4))];
        return { stands: a.stands + b.stands, low: a.low + b.low, house: a.house + b.house, water: a.water + b.water, shut: new Set([...a.shut, ...b.shut]) };
      };
      let was = null;
      for (const side of [1, -1]) {
        // So far at least they have to go: always as far as they still lie in the street
        let d = 0.1;
        for (let deep = 1; deep > 0 && d <= WIDE; d += deep > 0 ? Math.max(0.1, deep) : 0) {
          deep = -1;
          for (const [q, part] of low) for (const k of [-1, 1]) deep = Math.max(deep, deepAt(q.x + q.nx * k + vx * d * side * part, q.z + q.nz * k + vz * d * side * part));
        }
        let over = false;
        for (let far = d; far <= WIDE; far += MORE) tries.push({
          cost: 2 + far + (side < 0 ? 3 : 0) + (all ? 0 : 1),
          make: () => {
            if (over) return false;
            was ??= state();
            const before = pieces.map((one) => {
              const [q, dir] = one, up = Math.max(above(q), above(q[dir])) > LOW && long(q, q[dir]) > SHORT;
              return [...dirOf(q, q[dir]), up, Math.max(slopeOf(one), first(one).cls === ROAD.steps ? STAIRS[1] : RAMP) + 0.01];
            });
            for (const [q, part] of moves) {
              const y = above(q), x = q.x + vx * far * side * part, z = q.z + vz * far * side * part;
              change(q, { x, z, y: ground(x, z) + y });
            }
            for (const q of moves.keys()) know(q);
            const turns = pieces.some((one, i) => {
              const [ux, uz, up, most] = before[i], [wx, wz] = dirOf(one[0], one[0][one[1]]);
              return up && (ux * wx + uz * wz < Math.cos(TURN[all ? 0 : 1]) || slopeOf(one) > most);
            });
            if (turns || [...moves.keys()].some(outside)) return !(over = true);
            const now = state();
            over = now.house > was.house + BEAT;
            return fits(now, was);
          },
        });
      }
    }
    return tries;
  };

  const corner = (line, own) => {
    const tries = [], { p, on: [{ e }, dir] } = line[0], w = e.width / 2, half = w + EDGE, street = streetAt(p.x, p.z), end = line.at(-1).s;
    if (!street) return tries;
    const [, nx, nz, dx, dz] = street, on = (s) => { // the place on the line so many metres from the foot: [x, z, its direction, the number of the point after it]
      const k = Math.max(1, line.findIndex((q) => q.s > s)), { p: a, s: s0 } = line[k - 1], [ux, uz] = dirOf(a, line[k].p);
      return [a.x + ux * (s - s0), a.z + uz * (s - s0), ux, uz, k];
    };
    let edge = 0, was = null;
    while (edge < end && deepAt(...on(edge)) > 0) edge += 0.1;
    if (edge >= end) return tries;
    const [, , ux, uz] = on(edge), out = Math.abs(ux * nx + uz * nz), high = Math.max(...line.map((q) => q.h));
    if (out < 0.66) return tries;
    for (let more = 0; more <= 2; more += MORE) for (const side of [1, -1]) {
      const at = edge + (w + KERB) / out + more, last = at + half;
      if (last > end - SHORT) break;
      const [x, z, , , k] = on(at), h = heightIn(line.map((q) => [q.s, q.h]), last), foot = half + h / STAIRS[0], [vx, vz] = [dx * side, dz * side], room = line[k].s - last;
      if (room < -0.01 || h <= LEVEL || h > high - LEVEL) continue; // a bend of the line would lie on the landing, or it would be on the bridge
      tries.push({
        cost: 10 + more + foot * 0.1,
        make: () => {
          was ??= sum(look(legsOf(line), own));
          for (let i = 1; i < k; i++) raise(line[i].p, ground(line[i].p.x, line[i].p.z));
          // A place beside the foot, so that the way there does not lead through the rail, the foot, both ends of the landing, and where the stairs go on: all first on the line, then at their places
          const [a, to] = line[k - 1].on, points = [], cuts = room < SHORT ? 4 : 5;
          for (let q = a, s = line[k - 1].s, i = 1; i <= cuts; i++) {
            const next = line[k - 1].s + ((last - line[k - 1].s) * i) / 5;
            points.push(q = cut(q, to, next - s, 0));
            s = next;
          }
          const [g, f, m, c, u = line[k].p] = points, far = foot + ROOMS[2];
          for (const [q, qx, qz, y] of [[g, x + vx * far - nx * w, z + vz * far - nz * w, 0], [f, x + vx * foot, z + vz * foot, 0], [m, x + vx * half, z + vz * half, h], [c, x, z, h], ...(cuts > 4 ? [[u, u.x, u.z, h]] : [])]) {
            change(q, { x: qx, z: qz, y: ground(qx, qz) + y });
          }
          const parts = [[a, ROAD.path], [g, ROAD.path], [f, ROAD.steps], [m, ROAD.path], [c, ROAD.path]].map(([q, cls]) => [[q, to], cls]);
          for (const [one, cls] of [...legsOf(line).slice(0, k - 1).map((leg) => [leg, ROAD.path]), ...parts]) change(first(one), { zebra: false, cls });
          return !points.some(outside) && fits(sum(look(legsOf(lineUp(p, dir)), own)), was);
        },
      });
    }
    return tries;
  };

  // Tries one after the other until one fits
  const mend = (tries) => tries.sort((q, r) => q.cost - r.cost).some(({ make }) => {
    const n = log.length;
    if (make()) return true;
    takeBack(n);
    return false;
  });

  // A bridge that comes down over a street and goes up again at once: the stairs that begin there come down too early. It stays up, and they go on as far as their way does, also over a
  // footpath that crosses it
  const stayUp = (p) => {
    const high = Math.min(...['prev', 'next'].map((dir) => Math.max(above(p[dir]), above(p[dir][dir] ?? p[dir])))), bridge = [p, p.prev, p.next], ways = armsOf(p).filter(([q]) => q !== p);
    for (const q of bridge) if (above(q) < high) raise(q, ground(q.x, q.z) + high);
    for (const one of bridge.flatMap((q) => armsOf(q))) if (slopeOf(one) < RAMP) change(first(one), { cls: ROAD.path });
    if (ways.length !== 1) return !ways.length;
    const [[top, dir]] = ways, down = [top];
    while (down.at(-1)[dir]) down.push(down.at(-1)[dir]);
    const foot = down.at(-1), far = down.map((q, i) => (i ? long(down[i - 1], q) : 0)), all = far.reduce((metres, l) => metres + l, 0);
    if (above(foot) > LOW || all > FAR || down.slice(1).some(fixed)) return false;
    for (let i = 1, s = all - far[1]; i < down.length - 1; s -= far[++i]) change(down[i], { y: ground(down[i].x, down[i].z) + (high * s) / all });
    const line = lineUp(foot, back[dir]);
    return mend(up(line, ownOf(line)));
  };
  for (const [e, i] of sags) {
    const p = chain(e)[i], n = log.length;
    if (deepAt(p.x, p.z) < 0 || [p, p.prev, p.next].some(fixed)) continue;
    if (stayUp(p)) settle();
    else takeBack(n);
  }

  for (const [e, i, dir] of feet) {
    const p = chain(e)[i];
    if (outside(p) || above(p) > LOW || !p[dir] || above(p[dir]) <= LOW) continue;
    const line = lineUp(p, dir);
    if (line.length < 2 || line.every(({ h }) => h < FLAT) || !stands(line)) continue; // some are only as high as a kerb
    const own = ownOf(line);
    if (mend([goBack, up, aside, corner].flatMap((way) => way(line, own)))) settle();
  }
  if (log.length) write();
  return tile;
}
