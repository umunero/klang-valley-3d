// The rooms of a station, as far as the camera behind somebody has to know them (see Follow in src/life/player.js): where they
// are, how high the ceiling is, and where stairs lead from one to the next. roomsOf() makes them for every station. A way on
// foot between two stations has its own, see passage.js.
//
// A room is { id, f, u0, u1, v0, v1, y, high }. f: in which frame its coordinates are, a station or a piece of a passage, y: the floor, high: from there up to
// the ceiling, in metres or as a function of u and v. Stairs rise along 'u' or 'v', from y at the foot to y2 at the head. What only some have:
//   max: the camera is no further away there
//   shaft: stairs without a ceiling of their own, open up to that of the room above
//   cap: here the ceiling of the stairs ends and that of the room above begins
//   rail: a handrail leads down the middle, or the edges of two escalators, or it is narrow: the camera stays straight behind people, not at their shoulder
//   line: stairs with landings: [along, height] wherever their slope changes, from the foot up

import { EXIT, FLOOR, STAIR } from '../../shared/station.js';

const TALL = 2.6; // somebody this far above a floor is not in that room
const STOREY = 2.9; // rooms further up or down are on another level
const UNDER = 0.35; // between the camera and a ceiling
const EAVES = 0.3; // so far the roofs over stairs and ways to the street reach over their ends
export const ROOF = 2.75; // from the floor of these ways up to their roof

// So far from the middle of a station on the ground the roof over its platforms begins: there the stairs up to the hall are low
// enough to pass below it. Up to there they have a roof of their own.
export const roofFrom = (L) => Math.max(...L.stairs.map((q) => Math.abs(q.u1))) - 1;
export const stairRoofFrom = (L) => roofFrom(L) + EAVES; // and here that of the stairs

export class Rooms {
  constructor(stations, parts, frames = stations) {
    this.stations = stations;
    this.frames = frames; // each with x, z, tx and tz
    this.parts = parts;
    this.around = parts; // also those next to them, which only the camera has to know
    this.spot = { ceiling: Infinity, rail: false, outside: true };
    this.view = { roof: 0, max: 0, sides: null, rooms: this };
  }

  // The one somebody is in, or null.
  part(x, y, z) {
    for (const p of this.parts) {
      const st = this.frames[p.f], dx = x - st.x, dz = z - st.z;
      const u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx;
      if (u < p.u0 || u > p.u1 || v < p.v0 || v > p.v1) continue;
      const up = y - floorOf(p, u, v);
      if (up > -0.8 && up < TALL) return p;
    }
    return null;
  }

  // How high the floor of a part is at a place.
  floor(p, x, z) {
    const st = this.frames[p.f], dx = x - st.x, dz = z - st.z;
    return floorOf(p, dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx);
  }

  // What the camera behind somebody at height y has to know about its own place: how high the ceiling is there, and
  // whether something leads down the middle of the stairs.
  place(x, z, y) {
    const { spot } = this;
    spot.ceiling = Infinity;
    spot.rail = false;
    spot.outside = true;
    for (const p of this.around) {
      const st = this.frames[p.f], dx = x - st.x, dz = z - st.z, u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx;
      if (u < p.u0 || u > p.u1 || v < p.v0 || v > p.v1) continue;
      const floor = floorOf(p, u, v);
      if (Math.abs(floor - y) > STOREY) continue;
      const high = highOf(p, u, v);
      if (!p.shaft && !(floor + high > p.cap)) spot.ceiling = floor + high;
      spot.rail = !!p.rail;
      spot.outside = false;
      break;
    }
    return spot;
  }

  // The same for somebody in a room: how high the camera may go, and how far away it may be.
  from(p, x, z) {
    const { view } = this, st = this.frames[p.f], dx = x - st.x, dz = z - st.z, u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx;
    view.roof = floorOf(p, u, v) + highOf(p, u, v) - UNDER;
    view.max = p.max ?? 3.4;
    return view;
  }
}

// Height of the floor in a part. Stairs rise along u or v, from y at the foot to y2 at the head.
export function floorOf(p, u, v) {
  if (p.y2 === undefined) return p.y;
  const at = p.along === 'v' ? v : u, { line } = p;
  if (line) {
    let i = 1;
    while (i < line.length - 1 && at > line[i][0]) i++;
    const a = line[i - 1], c = line[i];
    return a[1] + (c[1] - a[1]) * Math.max(0, Math.min(1, (at - a[0]) / (c[0] - a[0])));
  }
  return p.y + (p.y2 - p.y) * Math.max(0, Math.min(1, (at - p.foot) / (p.head - p.foot)));
}

const highOf = ({ high }, u, v) => (typeof high === 'function' ? high(u, v) : high);

const between = (a, b, more = 0) => [Math.min(a, b) - more, Math.max(a, b) + more];

// The covered ways from the hall of a station to the street: a bridge and stairs each, see walkwayShell() in stations.js, and
// the galleries to those farther away.
export function waysOut({ st, L, exits, galleries }, f = 0) {
  const hall = st.y + L.hall.y, w = EXIT / 2;
  const along = galleries.map(({ u0, u1, v }) => {
    const [a, c] = between(u0, u1 + Math.sign(u0) * (w + EAVES));
    return { id: 'gallery', f, u0: a, u1: c, v0: v - w - EAVES, v1: v + w + EAVES, y: hall, high: ROOF };
  });
  return [...exits.flatMap(({ u, side, dir, drop, shape: { start, corner, top, foot } }) => {
    const [v0, v1] = between(start[1], corner[1] + side * w), bridge = { id: 'bridge', f, u0: u - w - EAVES, u1: u + w + EAVES, v0, v1, y: hall, high: ROOF };
    if (drop < 0.4) return [bridge];
    const k = dir ? 0 : 1, long = between(top[k], foot[k] + Math.sign(foot[k] - top[k]) * EAVES), wide = between(corner[1 - k], corner[1 - k], w + EAVES);
    const [[a0, a1], [c0, c1]] = dir ? [long, wide] : [wide, long];
    return [{ id: 'down', f, u0: a0, u1: a1, v0: c0, v1: c1, along: dir ? 'u' : 'v', foot: foot[k], head: top[k], y: hall - drop, y2: hall, high: ROOF }, bridge];
  }), ...along];
}

export function roomsOf(s) {
  const { st, L, kind } = s, long = kind === 'under' ? L.end : L.long + 5, platform = { id: 'platform', f: 0, u0: -long, u1: long, v0: L.v0, v1: L.v1, y: st.y + FLOOR, high: s.own?.file.shell?.high ?? 3.35, max: 3.8 };
  if (kind === 'under') return (st.stacked ? st.ys : [st.y]).map((y) => ({ ...platform, y: y + FLOOR, high: s.own?.file.room?.high ?? 3.9, max: 3.4 }));
  const raised = kind === 'high', y = st.y + L.hall.y, hall = { id: 'hall', f: 0, u0: L.hall.u0, u1: L.hall.u1, v0: L.v0, v1: L.v1, y, high: raised ? 3.35 : 3.28, max: 3.2 };
  // Stairs come before the rooms at their ends, where they begin.
  const stairs = L.stairs.map(({ v, u0, u1 }) => {
    const [a, b] = between(u0, u1), up = raised ? { foot: u0, head: u1, y, y2: platform.y, high: 3.3, shaft: true } : { foot: u1, head: u0, y: platform.y, y2: y, high: ROOF };
    const part = { id: 'stairs', f: 0, u0: a, u1: b, v0: v - STAIR / 2, v1: v + STAIR / 2, along: 'u', ...up };
    // Over the first steps up from a platform on the ground there is the roof of the platform.
    if (!raised) part.high = (u) => (Math.abs(u) > stairRoofFrom(L) ? platform.y + platform.high - floorOf(part, u) : ROOF);
    return part;
  });
  const rooms = [...stairs, ...waysOut(s), hall];
  if (raised) return [...rooms, platform];
  // On the ground the platforms have no roof in the middle, below the hall.
  const from = roofFrom(L);
  return [...rooms, { ...platform, u1: -from }, { ...platform, u0: from }, { ...platform, u0: -from, u1: from, high: L.hall.y - 0.45 - FLOOR }];
}
