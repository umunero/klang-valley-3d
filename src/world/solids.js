// What people and cars bump into and stand on: walls, ground, flyovers and stations.

import { KERB, SHORT, SIDE, wallCell } from './walls.js';
import { TILE } from '../../shared/geo.js';

const STEP = KERB + 0.02; // up to a pavement: the road material draws it 2 cm higher than it is
const OVER = 160; // a building belongs to the tile of its middle and can reach so far into the next one
export const STEEP = 0.7; // more than the steepest stairs
const HOP = 0.6, SOFT = 1.2; // metres, see hurdle(): so much higher at most, and from so far away on
const PARTS = new Float64Array(4 * 80); // see over()
const share = (v) => Math.max(0, Math.min(1, v)); // see hurdle()
const CHINK = 0.01; // metres: so far from each other two edges may end that meet at a corner
// Metres above the ground: a floor as high as this is a high bridge, and the water below it stops nobody. In shores.js the water is open
// under a path up to SOLID (roads.js), 2.45 m. This is less: on the steepest stairs the body touches what lies 0.3 m further on.
const HIGH = 2.15;
const LEG = 0.45; // from the feet to the lower end of the body, see push(): what is lower one steps over

// The body in push() and the line in dry(), and what has been found for them so far. Both are asked several times for every picture, so
// they make nothing new. (Math.hypot() would: it puts its numbers into new objects.)
const BODY = { x: 0, z: 0, r: 0, y0: 0, y1: 0, most: 0, px: 0, pz: 0 }, LINE = { x: 0, z: 0, dx: 0, dz: 0, far: 1 };

// Moves the body away from a line, if it is deeper in that one than in the others.
function off(ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((BODY.x - ax) * dx + (BODY.z - az) * dz) / l2)) : 0;
  const ex = BODY.x - ax - dx * t, ez = BODY.z - az - dz * t, d = Math.sqrt(ex * ex + ez * ez), deep = BODY.r - d;
  if (deep <= BODY.most) return;
  const l = d > 1e-4 ? d : Math.sqrt(l2) || 1;
  BODY.most = deep;
  BODY.px = ((d > 1e-4 ? ex : dz) / l) * deep;
  BODY.pz = ((d > 1e-4 ? ez : -dx) / l) * deep;
}

function atWall(ax, az, bx, bz, lo, hi) {
  if (hi >= BODY.y0 && lo <= BODY.y1) off(ax, az, bx, bz);
}

// Does the line cross this wall? Only one that begins below the knee, as a rail does: what only the head touches, such as the side of a low bridge above, holds nobody
function athwart(ax, az, bx, bz, lo, hi) {
  if (hi < BODY.y0 || lo > BODY.y0) return;
  const px = ax - LINE.x, pz = az - LINE.z, ex = bx - ax, ez = bz - az, det = LINE.dx * ez - LINE.dz * ex, t = (px * ez - pz * ex) / det, s = (px * LINE.dz - pz * LINE.dx) / det;
  if (t > 1e-6 && t <= 1 && s >= 0 && s <= 1) LINE.far = 0; // beside each other: det is 0, and no number is between 0 and 1
}

// The edge of the water stops only who comes from the land: who is in the water gets out.
function atShore(e, i, ox, oz) {
  const ax = e[i] + ox, az = e[i + 1] + oz, bx = e[i + 2] + ox, bz = e[i + 3] + oz;
  if ((BODY.x - ax) * (bz - az) < (BODY.z - az) * (bx - ax)) off(ax, az, bx, bz);
}

// How far the line gets before it crosses an edge into the water. Every edge counts a little further than it reaches: those of two tiles do
// not always meet at the border.
function across(e, i, ox, oz) {
  const ax = e[i] + ox - LINE.x, az = e[i + 1] + oz - LINE.z, ex = e[i + 2] - e[i], ez = e[i + 3] - e[i + 1], det = LINE.dx * ez - LINE.dz * ex;
  if (det <= 1e-9) return; // along the edge, or out of the water
  const t = (ax * ez - az * ex) / det, s = (ax * LINE.dz - az * LINE.dx) / det, more = SHORT / Math.sqrt(ex * ex + ez * ez);
  if (t >= 0 && t < LINE.far && s >= -more && s <= 1 + more) LINE.far = t;
}

// How far the corners in a list are from a place, at most. Each wall or floor has size numbers, with the x and z of a corner every
// apart numbers.
function reach(x, z, list, size, corners, apart) {
  let r = 0;
  for (let i = 0; i < list.length; i += size) {
    for (let k = i; k < i + corners * apart; k += apart) r = Math.max(r, Math.abs(list[k] - x), Math.abs(list[k + 1] - z));
  }
  return r;
}

// The walls or floors of a station by place. A big station has thousands of them, and for every picture somebody asks several times what is
// around a point: with the cells only a few have to be looked at. Each cell knows the pieces that come within some metres of it, in the order of
// their list. It is worked out when somebody asks there for the first time.
class Cells {
  // corners: each piece has so many, with their x and z every `size / corners` numbers. side: of a cell. more: the metres around it.
  constructor({ x, z, r }, list, corners, side, more) {
    Object.assign(this, { x: x - r, z: z - r, list, corners, side, more, known: new Map() });
  }

  // Where in the list the pieces begin that count at a place.
  at(x, z) {
    const i = Math.floor((x - this.x) / this.side), j = Math.floor((z - this.z) / this.side), key = i * 10000 + j;
    let found = this.known.get(key);
    if (!found) this.known.set(key, (found = this.find(this.x + i * this.side, this.z + j * this.side)));
    return found;
  }

  find(x, z) {
    const { list, corners, side, more } = this, size = corners === 2 ? 6 : 9, apart = corners === 2 ? 2 : 3, out = [];
    for (let i = 0; i < list.length; i += size) {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let k = i; k < i + corners * apart; k += apart) {
        x0 = Math.min(x0, list[k]);
        x1 = Math.max(x1, list[k]);
        z0 = Math.min(z0, list[k + 1]);
        z1 = Math.max(z1, list[k + 1]);
      }
      const far = corners === 2 ? more : more + beyond(list, i);
      if (x1 > x - far && x0 < x + side + far && z1 > z - far && z0 < z + side + far) out.push(i);
    }
    return Uint32Array.from(out);
  }
}

// A triangle counts a little beyond its edges, see triangle() and between(): by a share of its size, and by a centimetre from the lines of
// its edges, which is more at a sharp corner. For one that is a line when seen from above there is no limit.
function beyond(f, i) {
  const ux = f[i + 3] - f[i], uz = f[i + 4] - f[i + 1], vx = f[i + 6] - f[i], vz = f[i + 7] - f[i + 1];
  const long = Math.hypot(ux, uz) + Math.hypot(vx, vz) + Math.hypot(ux - vx, uz - vz), wide = long * (0.003 + (0.01 * long) / Math.abs(ux * vz - uz * vx));
  return wide >= 0 ? wide : Infinity;
}

// Which pieces of a list of e, 'walls', 'thin', 'floors', 'raised' or 'steps', can be within r of a place: small cells for somebody's body, bigger ones for a
// look, and all together for what is further away.
const CELLS = [[2, 1], [8, 6], [1e6, 1e6]];
function around(e, what, x, z, r) {
  const n = r <= 1 ? 0 : r <= 6 ? 1 : 2, all = (e.cells ??= { walls: [], thin: [], floors: [], raised: [], steps: [] })[what];
  if (all[n]?.list !== e[what]) all[n] = new Cells(e, e[what], what === 'walls' || what === 'thin' ? 2 : 3, ...CELLS[n]);
  return all[n].at(x, z);
}

// Does a place lie in one of the openings, see pits below?
function lies(p, x, z) {
  const dx = x - p.x, dz = z - p.z, r = p.r ?? 6;
  if (dx > r || dx < -r || dz > r || dz < -r) return false;
  const l = dx * p.c + dz * p.s;
  return l > p.x0 && l < p.x1 && Math.abs(dz * p.c - dx * p.s) < p.w;
}

export class Solids {
  constructor(world) {
    this.world = world;
    this.extras = new Set(); // stations and landmarks: { x, z, r, walls, floors, over, low }
    this.pits = []; // openings in the ground: { x, z, c, s, x0, x1, w, r }. bare: only its pavements are gone, the ground stays
    this.version = 0; // counts what was added, so others notice it
  }

  // walls: x0, z0, x1, z1, bottom, top. floors: triangles as x, z, y three times. over: the walls above doors, which only
  // the camera has to know: x0, z0, x1, z1, bottom. low: those of its walls it looks over, such as those of ticket machines: x0, z0, x1, z1,
  // top. thin: as walls, but only people walk around them, such as posts and handrails: the camera looks past them. If it did not, it would jump
  // whenever one comes between it and the player. raised: the ground that a street, a landmark or an entrance lays itself, for kerb(), and
  // steps: those of its stairs, for tread(): triangles as the floors, see underfoot.js. World positions. r: about how far they reach from x, z.
  add(x, z, r, walls, floors = [], over = [], low = [], thin = [], raised = [], steps = []) {
    r = Math.max(r, reach(x, z, walls, 6, 2, 2), reach(x, z, thin, 6, 2, 2), reach(x, z, floors, 9, 3, 3), reach(x, z, over, 5, 2, 2), reach(x, z, raised, 9, 3, 3), reach(x, z, steps, 9, 3, 3));
    const e = {
      x, z, r, walls: Float64Array.from(walls), floors: Float64Array.from(floors), over: Float64Array.from(over), low: Float64Array.from(low), thin: Float64Array.from(thin),
      raised: raised.length ? Float64Array.from(raised) : null, steps: steps.length ? Float64Array.from(steps) : null, on: true, since: ++this.version,
    };
    this.extras.add(e);
    return e;
  }

  remove(e) {
    this.extras.delete(e);
  }

  // Has anything been added in a rectangle since an earlier version?
  news(version, x0, z0, x1, z1) {
    for (const e of this.extras) if (e.since > version && e.x + e.r > x0 && e.x - e.r < x1 && e.z + e.r > z0 && e.z - e.r < z1) return true;
    return false;
  }

  // Walls of stations, tracks and landmarks that somebody in the street would meet in a rectangle, as
  // x0, z0, x1, z1.
  inStreet(x0, z0, x1, z1) {
    const { terrain } = this.world, out = [];
    for (const e of this.extras) {
      if (!e.on || e.x + e.r < x0 || e.x - e.r > x1 || e.z + e.r < z0 || e.z - e.r > z1) continue;
      const w = e.walls;
      for (let s = 0; s < w.length; s += 6) {
        const y = terrain.at((w[s] + w[s + 2]) / 2, (w[s + 1] + w[s + 3]) / 2);
        if (w[s + 5] > y + 0.5 && w[s + 4] < y + 1.7) out.push(w[s], w[s + 1], w[s + 2], w[s + 3]);
      }
    }
    return Float32Array.from(out);
  }

  // Runs fn on every wall piece near a point. all: also on what is thin, see add().
  near(x, z, r, fn, all = true) {
    for (const t of this.world.tiles.values()) {
      if (!t.walls) continue;
      const lx = x - t.ox, lz = z - t.oz;
      if (lx < -OVER || lz < -OVER || lx > TILE + OVER || lz > TILE + OVER) continue;
      const { segs, start, items } = t.walls;
      const c0 = wallCell(lx - r, lz - r), c1 = wallCell(lx + r, lz + r);
      const x0 = c0 % SIDE, x1 = c1 % SIDE, z0 = (c0 - x0) / SIDE, z1 = (c1 - x1) / SIDE;
      for (let j = z0; j <= z1; j++) {
        for (let i = x0; i <= x1; i++) {
          const c = j * SIDE + i;
          for (let k = start[c]; k < start[c + 1]; k++) {
            const s = items[k] * 6;
            fn(segs[s] + t.ox, segs[s + 1] + t.oz, segs[s + 2] + t.ox, segs[s + 3] + t.oz, segs[s + 4], segs[s + 5]);
          }
        }
      }
    }
    for (const e of this.extras) {
      if (!e.on || Math.abs(e.x - x) > e.r + r || Math.abs(e.z - z) > e.r + r) continue;
      for (let k = 0; k < (all ? 2 : 1); k++) {
        const w = k ? e.thin : e.walls, list = around(e, k ? 'thin' : 'walls', x, z, r);
        for (let n = 0; n < list.length; n++) {
          const s = list[n];
          if (Math.max(w[s], w[s + 2]) < x - r || Math.min(w[s], w[s + 2]) > x + r || Math.max(w[s + 1], w[s + 3]) < z - r || Math.min(w[s + 1], w[s + 3]) > z + r) continue;
          fn(w[s], w[s + 1], w[s + 2], w[s + 3], w[s + 4], w[s + 5]);
        }
      }
    }
  }

  // Runs fn(list, i, ox, oz) on every edge of the water near a point. Its four numbers are in the list from i on, and count from ox, oz.
  edges(x, z, r, fn) {
    for (const t of this.world.tiles.values()) {
      if (!t.shores) continue;
      const lx = x - t.ox, lz = z - t.oz;
      if (lx < -r || lz < -r || lx > TILE + r || lz > TILE + r) continue;
      const { segs, start, items } = t.shores;
      const c0 = wallCell(lx - r, lz - r), c1 = wallCell(lx + r, lz + r);
      const x0 = c0 % SIDE, x1 = c1 % SIDE, z0 = (c0 - x0) / SIDE, z1 = (c1 - x1) / SIDE;
      for (let j = z0; j <= z1; j++) {
        for (let i = x0; i <= x1; i++) {
          const c = j * SIDE + i;
          for (let k = start[c]; k < start[c + 1]; k++) fn(segs, items[k] * 4, t.ox, t.oz);
        }
      }
    }
  }

  // Is a floor as high as a high bridge? f: its height.
  aloft(x, z, f) {
    return f > this.world.terrain.at(x, z) + HIGH;
  }

  // Is a floor above the ground, so that one could fall from it?
  raised(x, z, f) {
    return f > this.world.terrain.at(x, z) + LEG;
  }

  // Can the water stop somebody here? Not in a station below the ground, and not on a high bridge or in the air above it. y0, y1: as
  // for push().
  afoot(x, z, y0, y1) {
    const ground = this.world.terrain.at(x, z);
    return y1 > ground && (y0 < ground + HIGH + LEG || !this.aloft(x, z, this.floor(x, z, y0, 0)));
  }

  // Are the edges of the water known in the tile with this corner?
  knows(ox, oz) {
    for (const t of this.world.tiles.values()) if (t.shores && t.ox === ox && t.oz === oz) return true;
    return false;
  }

  // Is there water at a place, whatever leads over it high above? The nearest edge tells it: the water is on its left. Is the end of an
  // edge the nearest, others end there, too, or pass there. Then it is the one that lies most across the way there, and of two such the
  // nearer one.
  // An edge counts only when everything on the way to it is known. Otherwise there may be another one in between: right after a jump some
  // tiles of the place before are still there. So what counts is the tile of the place and the eight around it, one across a corner only
  // together with the two beside that corner. Null as long as the tile of the place is not known.
  wet(x, z) {
    const { abs, floor } = Math, cx = floor(x / TILE) * TILE, cz = floor(z / TILE) * TILE;
    if (!this.knows(cx, cz)) return null;
    let best = Infinity, px = 0, pz = 0, corner = false, across = 0, water = false;
    for (let round = 0; round < (corner ? 2 : 1); round++) {
      for (const t of this.world.tiles.values()) {
        if (!t.shores || abs(t.ox - cx) > TILE || abs(t.oz - cz) > TILE || !this.knows(t.ox, cz) || !this.knows(cx, t.oz)) continue;
        const e = t.shores.segs, ox = t.ox - x, oz = t.oz - z;
        for (let i = 0; i < e.length; i += 4) {
          const ax = e[i] + ox, az = e[i + 1] + oz, dx = e[i + 2] - e[i], dz = e[i + 3] - e[i + 1], l2 = dx * dx + dz * dz;
          const k = Math.max(0, Math.min(1, -(ax * dx + az * dz) / l2)), end = k === 0 || k === 1, qx = ax + dx * k, qz = az + dz * k, far = qx * qx + qz * qz;
          if (round) {
            const s = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
            if (abs(ax + dx * s - px) > CHINK || abs(az + dz * s - pz) > CHINK) continue;
          } else if (far >= best) continue;
          const side = ax * dz - az * dx, turned = end ? (side * side) / (l2 * far) : 1;
          if (round && (turned < across || (turned === across && far >= best))) continue;
          if (!round) [px, pz, corner] = [qx, qz, end];
          best = far;
          across = turned;
          water = side < 0;
        }
      }
    }
    return water;
  }

  // The nearest place on land for somebody in the water, 1 m from its edge and looking at it. Null on land, and far out at sea.
  bank(x, z) {
    if (!this.wet(x, z)) return null;
    let best = Infinity, spot = null;
    for (const t of this.world.tiles.values()) {
      if (!t.shores) continue;
      const e = t.shores.segs;
      for (let i = 0; i < e.length; i += 4) {
        const ax = e[i] + t.ox, az = e[i + 1] + t.oz, dx = e[i + 2] - e[i], dz = e[i + 3] - e[i + 1], l = Math.hypot(dx, dz);
        const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), px = ax + dx * k, pz = az + dz * k, far = Math.hypot(px - x, pz - z);
        if (far >= best) continue;
        const sx = px - dz / l, sz = pz + dx / l, y = this.world.terrain.at(sx, sz) + 1;
        // Only a narrow strip of land there, or a house or the rail of a bridge. Many a wall stands right on the edge
        if (this.wet(sx, sz) || this.clear(px + (dz / l) * 0.05, y, pz - (dx / l) * 0.05, sx, y, sz) < 1) continue;
        best = far;
        spot = { x: sx, z: sz, turn: Math.atan2(-dx, dz) };
      }
    }
    return spot;
  }

  // Would somebody fall from a high bridge into the water? f: the height of the floor at the place where they would be then. Where the
  // tile is not known yet, they wait: the bridge there is still missing, too.
  sinks(x, z, f) {
    return Math.abs(f - this.world.terrain.at(x, z)) < 0.5 && this.wet(x, z) !== false;
  }

  // Moves a round thing out of the walls, and back from the water. Returns the new place and whether something was hit.
  // from: where it was before. Whatever pushes it, it does not get from there into the water, nor through a wall: where two are closer to each
  // other than it is wide, each one pushes it through the other. There it stays where it was. Only who was caught there from above, see
  // Player.walk(), gets out, and only to where the floor goes on.
  // Walls go first: the water pushes only who touches none, a little less far than a wall would, and is never the last to push. So between
  // a house and the water nobody gets so close to the wall that they, or their next step, end up behind it.
  push(x, z, r, y0, y1, from = null) {
    let hit = false, shore = false;
    BODY.y0 = y0;
    BODY.y1 = y1;
    for (let round = 0; round < (shore ? 4 : 3); round++) {
      BODY.x = x;
      BODY.z = z;
      BODY.r = r;
      BODY.most = BODY.px = BODY.pz = 0;
      this.near(x, z, r, atWall);
      shore = BODY.most < 0.002;
      if (shore) {
        BODY.r -= 0.01;
        if (round < 3) this.edges(x, z, r, atShore);
        if (BODY.most < 0.002 || !this.afoot(x, z, y0, y1)) break;
      }
      x += BODY.px;
      z += BODY.pz;
      hit = true;
    }
    if (!from || (x === from.x && z === from.z)) return { x, z, hit };
    const wall = hit && this.through(from.x, from.z, x, z) && !(from.caught && this.level(from.x, from.z, x, z, y0 - LEG));
    return wall || (this.dry(from.x, from.z, x, z) < 1 && this.afoot(x, z, y0, y1)) ? { x: from.x, z: from.z, hit: true } : { x, z, hit };
  }

  // Does the floor go on from one place to another, without an edge that one could fall off? y: the height of the feet
  level(x0, z0, x1, z1, y) {
    return this.floor(x1, z1, y, 0.3) > this.floor(x0, z0, y, 0.3) - 0.7;
  }

  // Is something round between walls that are closer to each other than it is wide? Then it cannot be pushed free of them, or only through one of them
  tight(x, z, r, y0, y1) {
    const p = this.push(x, z, r, y0, y1);
    return p.hit && (this.through(x, z, p.x, p.z) || this.push(p.x, p.z, r - 0.02, y0, y1).hit);
  }

  // Does the short way of the body from one place to another lead through a wall? After push(), which knows how tall it is
  through(x0, z0, x1, z1) {
    LINE.x = x0;
    LINE.z = z0;
    LINE.dx = x1 - x0;
    LINE.dz = z1 - z0;
    LINE.far = 1;
    this.near((x0 + x1) / 2, (z0 + z1) / 2, Math.sqrt(LINE.dx * LINE.dx + LINE.dz * LINE.dz) / 2, athwart);
    return !LINE.far;
  }

  // How far along a line you get before a wall is in the way, 0 to 1. tall: so many metres above the line have to be free, too.
  clear(x0, y0, z0, x1, y1, z1, tall = 0) {
    let best = 1;
    const dx = x1 - x0, dz = z1 - z0, dy = y1 - y0;
    const l = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.ceil(l / 10));
    const test = (ax, az, bx, bz, lo, hi) => {
      const ex = bx - ax, ez = bz - az;
      const det = dx * ez - dz * ex;
      if (Math.abs(det) < 1e-9) return;
      const t = ((ax - x0) * ez - (az - z0) * ex) / det;
      const s = ((ax - x0) * dz - (az - z0) * dx) / det;
      if (t < 0 || t >= best || s < 0 || s > 1) return;
      const y = y0 + dy * t;
      if (y + tall > lo && y < hi) best = t;
    };
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      if (t - 0.5 / steps > best) break;
      this.near(x0 + dx * t, z0 + dz * t, l / steps / 2 + 0.5, test);
    }
    return best;
  }

  // How far along a line on the ground you get before the water begins, 0 to 1.
  dry(x0, z0, x1, z1) {
    const dx = x1 - x0, dz = z1 - z0, l = Math.sqrt(dx * dx + dz * dz), steps = Math.max(1, Math.ceil(l / 10));
    LINE.x = x0;
    LINE.z = z0;
    LINE.dx = dx;
    LINE.dz = dz;
    LINE.far = 1;
    for (let i = 0; i < steps && i / steps < LINE.far; i++) this.edges(x0 + (dx * (i + 0.5)) / steps, z0 + (dz * (i + 0.5)) / steps, l / steps / 2 + 0.5, across);
    return LINE.far;
  }

  // The same for something round: how far it gets before it touches a wall. r: its radius. all: false for the camera, see add().
  sweep(x0, y0, z0, x1, y1, z1, r, all = true) {
    let best = 1;
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dz);
    if (l < 1e-6) return best;
    const steps = Math.max(1, Math.ceil(l / 10));
    const touch = (t, cross, lo, hi) => {
      const y = y0 + dy * t, there = y0 + dy * Math.min(cross, 1); // where it touches, and where it would go through, or ends before that
      if (t < best && Math.max(y, there) > lo && Math.min(y, there) < hi) best = Math.max(0, t);
    };
    const end = (x, z, lo, hi) => {
      const fx = x0 - x, fz = z0 - z, b = fx * dx + fz * dz, d = b * b - l * l * (fx * fx + fz * fz - r * r);
      if (b < 0 && d > 0) touch((-b - Math.sqrt(d)) / (l * l), -b / (l * l), lo, hi);
    };
    const test = (ax, az, bx, bz, lo, hi) => {
      const long = Math.hypot(bx - ax, bz - az);
      if (long < 1e-6) return end(ax, az, lo, hi);
      const ux = (bx - ax) / long, uz = (bz - az) / long;
      let q = (x0 - ax) * uz - (z0 - az) * ux, dq = dx * uz - dz * ux; // how far from the line of the wall, and how that changes
      if (q < 0) [q, dq] = [-q, -dq];
      if (dq < -1e-9) {
        const t = Math.max(0, (r - q) / dq), at = (x0 + dx * t - ax) * ux + (z0 + dz * t - az) * uz;
        if (at >= 0 && at <= long) return touch(t, -q / dq, lo, hi);
      } else if (q >= r) return;
      end(ax, az, lo, hi);
      end(bx, bz, lo, hi);
    };
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      if (t - 0.5 / steps > best) break;
      this.near(x0 + dx * t, z0 + dz * t, l / steps / 2 + r + 0.1, test, all);
    }
    return best;
  }

  // As clear(), for floors, stairs and ceilings of stations, staying a little away from them. Where the line goes through a
  // triangle, or ends close to it, it gets only as far as where it first is that close to it: to the triangle itself, not to its
  // plane, which goes on beside it.
  between(x0, y0, z0, x1, y1, z1, gap = 0.25) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dz) + 1, before = gap / Math.hypot(dx, dy, dz), half = Math.max(Math.abs(dx), Math.abs(dz)) / 2 + gap;
    let best = 1, was;
    // Is it shorter now, it may end close to another part of the same floor.
    do {
      was = best;
      for (const e of this.extras) {
        if (!e.on || Math.abs(e.x - x0) > e.r + l || Math.abs(e.z - z0) > e.r + l) continue;
        const f = e.floors, list = around(e, 'floors', (x0 + x1) / 2, (z0 + z1) / 2, half);
        for (let m = 0; m < list.length; m++) {
          const i = list[m], ax = f[i] - x0, az = f[i + 1] - z0, ay = f[i + 2] - y0;
          const ux = f[i + 3] - f[i], uz = f[i + 4] - f[i + 1], uy = f[i + 5] - f[i + 2];
          const vx = f[i + 6] - f[i], vz = f[i + 7] - f[i + 1], vy = f[i + 8] - f[i + 2];
          const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          const to = nx * dx + ny * dy + nz * dz, away = nx * ax + ny * ay + nz * az;
          const t = away / to, far = nx * nx + ny * ny + nz * nz, near = Math.max(0, t - (gap * Math.sqrt(far)) / Math.abs(to));
          if (!(t > 0 && near < best)) continue;
          // From near on it is that close to the plane, until it goes through it or ends. Is the place of the plane next to it
          // inside of the triangle then, seen from above, and since when? A centimetre more at each side, so that nothing slips
          // through between two.
          const k = away / far, dk = -to / far, d = ux * vz - uz * vx, more = 0.01 / Math.abs(d), end = Math.min(t, best);
          const px = nx * k - ax, pz = nz * k - az, qx = dx + nx * dk, qz = dz + nz * dk;
          const a = (px * vz - pz * vx) / d, da = (qx * vz - qz * vx) / d, b = (ux * pz - uz * px) / d, db = (ux * qz - uz * qx) / d;
          let from = near;
          for (let j = 0; j < 3; j++) {
            const v = j === 0 ? a + more * Math.hypot(vx, vz) : j === 1 ? b + more * Math.hypot(ux, uz) : 1 - a - b + more * Math.hypot(ux - vx, uz - vz), dv = j === 0 ? da : j === 1 ? db : -da - db;
            if (v + dv * end < 0) from = Infinity;
            else if (dv > 1e-9) from = Math.max(from, -v / dv);
          }
          if (from <= end) best = from > near ? Math.max(near, from - before) : near; // over its edge: a little before that
        }
      }
    } while (best < was);
    return best;
  }

  // How high the end of a line may be, so that all of it passes below the walls above doors. y: where the player stands,
  // for doors on other levels do not count.
  under(x0, y0, z0, x1, z1, y, gap = 0.25) {
    let top = Infinity;
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz);
    for (const e of this.extras) {
      const w = e.over;
      if (!e.on || !w.length || Math.abs(e.x - x0) > e.r + l || Math.abs(e.z - z0) > e.r + l) continue;
      for (let i = 0; i < w.length; i += 5) {
        const low = w[i + 4], ex = w[i + 2] - w[i], ez = w[i + 3] - w[i + 1], det = dx * ez - dz * ex;
        if (low < y || low > y + 4 || Math.abs(det) < 1e-9) continue;
        const t = ((w[i] - x0) * ez - (w[i + 1] - z0) * ex) / det, s = ((w[i] - x0) * dz - (w[i + 1] - z0) * dx) / det;
        if (t > 0 && t <= 1 && s >= 0 && s <= 1) top = Math.min(top, y0 + (low - gap - y0) / t);
      }
    }
    return top;
  }

  // How much higher the end of a line has to be, so that all of it passes over the low walls near it, but no more than HOP. That grows softly
  // while the line comes closer to one: a camera at its end is over it before it gets there, and does not jump. r: as in sweep().
  hurdle(x0, y0, z0, x1, y1, z1, r) {
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), steps = 10;
    let most = 0;
    for (const e of this.extras) {
      const w = e.low;
      if (!e.on || !w.length || Math.abs(e.x - x0) > e.r + l || Math.abs(e.z - z0) > e.r + l) continue;
      for (let i = 0; i < w.length; i += 5) {
        const ex = w[i + 2] - w[i], ez = w[i + 3] - w[i + 1], long = ex * ex + ez * ez, top = w[i + 4] + 0.05, here = share((y0 + 1.1 - top) * 2); // on a floor further up it is not low
        for (let k = 1; k <= steps && here > 0; k++) {
          const t = k / steps, x = x0 + dx * t - w[i], z = z0 + dz * t - w[i + 1], q = share((x * ex + z * ez) / long);
          const near = share(1 - (Math.hypot(x - ex * q, z - ez * q) - r - l / steps / 2) / SOFT) * share((t * l - 0.3) * 2); // what is right beside the beginning is not in the way
          most = Math.max(most, here * near * Math.min(HOP, y0 + (top - y0) / t - y1));
        }
      }
    }
    return most;
  }

  // How low the end of a line may be, so that all of it passes above the floors and stairs that lead there from the
  // player. y: where they stand. It goes along the line on foot, so floors of other levels do not count.
  over(x0, y0, z0, x1, z1, y, gap = 0.32) {
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), top = y + STEP + STEEP * l;
    const left = Math.min(x0, x1), right = Math.max(x0, x1), front = Math.min(z0, z1), back = Math.max(z0, z1);
    let n = 0;
    for (const e of this.extras) {
      if (!e.on || Math.abs(e.x - x0) > e.r + l || Math.abs(e.z - z0) > e.r + l) continue;
      const f = e.floors, list = around(e, 'floors', (x0 + x1) / 2, (z0 + z1) / 2, Math.max(Math.abs(dx), Math.abs(dz)) / 2);
      for (let m = 0; m < list.length && n < PARTS.length; m++) {
        const i = list[m], ax = f[i], az = f[i + 1], ay = f[i + 2], bx = f[i + 3], bz = f[i + 4], by = f[i + 5], cx = f[i + 6], cz = f[i + 7], cy = f[i + 8];
        if ((ay > top && by > top && cy > top) || (ax < left && bx < left && cx < left) || (ax > right && bx > right && cx > right)) continue;
        if ((az < front && bz < front && cz < front) || (az > back && bz > back && cz > back)) continue;
        const ux = bx - ax, uz = bz - az, vx = cx - ax, vz = cz - az, d = ux * vz - uz * vx;
        if (Math.abs(d) < 1e-9) continue;
        // The part of the line above or below the triangle: there p, q and 1 - p - q are not negative.
        const p = ((x0 - ax) * vz - (z0 - az) * vx) / d, dp = (dx * vz - dz * vx) / d;
        const q = (ux * (z0 - az) - uz * (x0 - ax)) / d, dq = (ux * dz - uz * dx) / d;
        let from = 0, to = 1;
        for (let k = 0; k < 3; k++) {
          const v = k === 0 ? p : k === 1 ? q : 1 - p - q, dv = k === 0 ? dp : k === 1 ? dq : -dp - dq;
          if (dv > 1e-9) from = Math.max(from, -v / dv);
          else if (dv < -1e-9) to = Math.min(to, -v / dv);
          else if (v < 0) to = -1;
        }
        if (from > to) continue;
        PARTS[n++] = from - 0.01;
        PARTS[n++] = to + 0.01;
        PARTS[n++] = ay + p * (by - ay) + q * (cy - ay); // its height at the start of the line, and how much it rises along it
        PARTS[n++] = dp * (by - ay) + dq * (cy - ay);
      }
    }
    const steps = Math.ceil(l / 0.4);
    let low = -Infinity, here = y;
    for (let i = 0; i <= steps && n; i++) {
      const t = i / steps, up = here + STEP + (STEEP * l) / steps;
      let floor = -Infinity;
      for (let k = 0; k < n; k += 4) {
        const h = PARTS[k + 2] + PARTS[k + 3] * t;
        if (t >= PARTS[k] && t <= PARTS[k + 1] && h <= up && h > floor) floor = h;
      }
      if (floor === -Infinity) continue;
      here = floor;
      if (i) low = Math.max(low, y0 + (here + gap - y0) / t);
    }
    return low;
  }

  // Is the ground cut open here? stairs: only over stairs that lead down.
  open(x, z, stairs = false) {
    for (const p of this.pits) if (!p.bare && (p.stairs || !stairs) && lies(p, x, z)) return true;
    return false;
  }

  // Is the pavement of the map gone here, because a house has a floor of its own?
  bare(x, z) {
    for (const p of this.pits) if (p.bare && lies(p, x, z)) return true;
    return false;
  }

  // How much higher the drawn ground is than the floor y below it: a pavement of the map, or what a street, a landmark or an entrance has laid. This is
  // not a part of floor(): people and cars go up and down a kerb softly, see up in player.js, crowd.js and drive.js.
  kerb(x, z, y) {
    const { near, terrain } = this.world, land = terrain.at(x, z);
    if (!(Math.abs(y - land) < 0.3) || this.open(x, z)) return 0;
    let top = y;
    for (const e of this.extras) if (e.raised && e.on && Math.abs(e.x - x) <= e.r && Math.abs(e.z - z) <= e.r) top = Math.max(top, highest(e, 'raised', x, z, land + 0.7));
    if (this.bare(x, z)) return top - y;
    for (let i = 0; near && i < near.length; i++) {
      const { ox, oz, pavements: p } = near[i];
      const lx = x - ox, lz = z - oz;
      if (!p || lx < -30 || lz < -30 || lx > TILE + 30 || lz > TILE + 30) continue;
      const c = wallCell(lx, lz);
      for (let k = p.start[c]; k < p.start[c + 1]; k++) {
        const a = p.items[k] * 8;
        if (inside(p.segs, a, a + 2, a + 4, lx, lz) || inside(p.segs, a, a + 4, a + 6, lx, lz)) return Math.max(top, land + STEP) - y;
      }
    }
    return top - y;
  }

  // The same for one foot, which also finds the single steps of a stair. For the body a stair is a slope, or it would go up and down in jerks.
  tread(x, z, y) {
    let top = -Infinity;
    for (const e of this.extras) if (e.steps && e.on && Math.abs(e.x - x) <= e.r && Math.abs(e.z - z) <= e.r) top = Math.max(top, highest(e, 'steps', x, z, y + 0.45));
    const laid = this.kerb(x, z, y), land = this.world.terrain.at(x, z);
    if (!(top > y - 0.2)) return laid;
    // The lowest steps of a stair can lie under the land, or under what is laid on it.
    return Math.max(top - y, laid || (land <= y && !this.open(x, z) ? land - y : top - y));
  }

  // What has laid ground within r metres of a place, in the list out: for who asks for many places there, see grass() in greenery.js.
  laid(x, z, r, out) {
    out.length = 0;
    for (const e of this.extras) if (e.raised && e.on && Math.abs(e.x - x) <= e.r + r && Math.abs(e.z - z) <= e.r + r) out.push(e);
    return out;
  }

  // The highest thing to stand on at a place that is not above y + reach.
  floor(x, z, y, reach = 0.6) {
    const ground = this.world.terrain.at(x, z);
    let best = y > ground - 2.4 && !this.world.underground && !this.open(x, z) ? ground : -Infinity;
    for (const t of this.world.tiles.values()) {
      if (!t.lifts) continue;
      const lx = x - t.ox, lz = z - t.oz;
      if (lx < -40 || lz < -40 || lx > TILE + 40 || lz > TILE + 40) continue;
      const f = t.lifts;
      for (let i = 0; i < f.length; i += 9) {
        const ax = f[i], az = f[i + 1], w = f[i + 6];
        if (Math.abs(ax - x) > 120 || Math.abs(az - z) > 120) continue;
        const dx = f[i + 3] - ax, dz = f[i + 4] - az;
        const l2 = dx * dx + dz * dz;
        const s = l2 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0;
        if (s < -0.02 || s > 1.02) continue;
        const ex = x - ax - dx * s, ez = z - az - dz * s;
        if (ex * ex + ez * ez > w * w) continue;
        // Its four corners are drawn as two triangles, with the fold from the left one at the beginning to the right one at the end. across: 0 at the left edge, 1 at the right.
        const l0 = f[i + 2] + f[i + 7], r1 = f[i + 5] - f[i + 8], across = l2 ? 0.5 - (dz * ex - dx * ez) / (2 * w * Math.sqrt(l2)) : 0.5;
        const h = across > s ? l0 - 2 * f[i + 7] * (across - s) + (r1 - l0) * s : l0 + (f[i + 5] + f[i + 8] - l0) * (s - across) + (r1 - l0) * across;
        // Over stairs that lead down, the low pieces of raised ways are cut away, see cut.js.
        if (h < ground + 2.3 && this.open(x, z, true)) continue;
        // The low part of a ramp is solid: who is in it, because it was not loaded yet, gets on top.
        if (h > best && (h <= y + reach || (h < ground + 2 && y > ground - 0.5))) best = h;
      }
      for (let i = 0, { tops } = t; tops && i < tops.length; i += 9) {
        if (Math.abs(tops[i] - x) > 120 || Math.abs(tops[i + 1] - z) > 120) continue;
        const h = triangle(tops, i, x, z);
        if (h > best && (h <= y + reach || (h < ground + 2 && y > ground - 0.5)) && !(h < ground + 2.3 && this.open(x, z, true))) best = h;
      }
    }
    for (const e of this.extras) {
      if (!e.on || Math.abs(e.x - x) > e.r || Math.abs(e.z - z) > e.r) continue;
      const f = e.floors, list = around(e, 'floors', x, z, 0);
      for (let n = 0; n < list.length; n++) {
        const h = triangle(f, list[n], x, z);
        if (h > best && h <= y + reach) best = h;
      }
    }
    return best;
  }

  // Who runs and jumps on stairs: up them the steps come up faster than the jump, down them the ceiling comes down on the head.
  // Player.walk() calls it after each step of somebody who is in the air. tall: how high their head is.
  jumping(body, tall) {
    const { x, y, z } = body, floor = this.floor(x, z, y, 0.3);
    if (y < floor) body.y = floor;
    const lid = this.lid(x, z, body.y + tall / 2) - tall;
    if (body.y > lid) {
      body.y = Math.max(lid, floor);
      body.vy = Math.min(body.vy, 0);
    }
    if (body.y !== y) body.high = body.y - floor; // the camera follows the floor, not the jump
  }

  // The lowest ceiling above a place that is higher than y.
  lid(x, z, y) {
    let best = Infinity;
    for (const e of this.extras) {
      if (!e.on || Math.abs(e.x - x) > e.r || Math.abs(e.z - z) > e.r) continue;
      const f = e.floors, list = around(e, 'floors', x, z, 0);
      for (let n = 0; n < list.length; n++) {
        const h = triangle(f, list[n], x, z);
        if (h > y && h < best) best = h;
      }
    }
    return best;
  }
}

// The highest piece in a list of e at a place, 'raised' or 'steps', that is not higher than most, or -Infinity.
export function highest(e, what, x, z, most) {
  const p = e[what], list = around(e, what, x, z, 0);
  let top = -Infinity;
  for (let n = 0; n < list.length; n++) {
    const h = triangle(p, list[n], x, z);
    if (h > top && h < most) top = h;
  }
  return top;
}

// Is a point in the triangle of three corners of a list?
function inside(p, a, b, c, x, z) {
  const u = (p[b] - p[a]) * (z - p[a + 1]) - (p[b + 1] - p[a + 1]) * (x - p[a]);
  const v = (p[c] - p[b]) * (z - p[b + 1]) - (p[c + 1] - p[b + 1]) * (x - p[b]);
  const w = (p[a] - p[c]) * (z - p[c + 1]) - (p[a + 1] - p[c + 1]) * (x - p[c]);
  return (u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0);
}

function triangle(f, i, x, z) {
  const ax = f[i], az = f[i + 1], ay = f[i + 2], bx = f[i + 3], bz = f[i + 4], by = f[i + 5], cx = f[i + 6], cz = f[i + 7], cy = f[i + 8];
  const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
  if (Math.abs(det) < 1e-9) return -Infinity;
  const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det;
  const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
  const w = 1 - u - v;
  if (u < -0.001 || v < -0.001 || w < -0.001) return -Infinity;
  return ay * u + by * v + cy * w;
}
