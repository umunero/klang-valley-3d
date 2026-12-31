// Builds roads, pavements, junctions, flyovers with their columns, and street lamp positions.
// Lane markings and paving are drawn by the road material, which gets the position across and
// along the road for every point.

import { onCrossing } from '../../shared/crossing.js';
import { AISLE, COVERED, LINK, ONEWAY, ROAD, ZEBRA } from '../../shared/kinds.js';
import { layCrossing } from './crossing.js';
import { armOf, lengths, rimsOf, stepsOf, surfaceOf } from './junctions.js';
import { Grow, MeshData, hypot } from './mesh.js';
import { EDGE, LEVEL, Laid, PLACE } from './pavements.js';
import { KERB } from './walls.js';

// Kinds of surface, shared with the road material.
export const SURFACE = { road: 0, junction: 1, pavement: 2, path: 3, steps: 4, concrete: 5, zebra: 6, rail: 7, plaza: 8, kerb: 9, dirt: 10, made: 11 }; // made: of a crossing that was measured, see crossing.js

// Raised roads: how thick they are, how high the rail is, and up to which height they are solid below,
// because nobody could walk there. The first number is for roads for cars, the second for footpaths.
const THICK = [1.1, 0.45], RAIL = [0.85, 1.05];
export const SOLID = THICK.map((thick) => thick + 2);
// The same for one way. `solid`: stairs beside a road that still has walls below it get them as far up, see closeSides() in landings.js
export const solidOf = (e) => e.solid ?? SOLID[e.cls > ROAD.service ? 1 : 0];
const LOW = [0, 0.02, -0.03], SUNK = -0.35; // metres: so high above the floor its edge is in an opening of the rail, see gate(): a threshold, or below the other road. Or where a footpath lies on a road, see `sunk` in stairs.js: so deep, because beside a crossing the asphalt may fall away
const UP = 0.5, DOWN = 1.2; // metres: from a raised footpath one gets on to a floor that is so much higher (a step, see solids.js), and on to stairs that are already so much lower at its edge
const DROP = 1.3; // metres: the same from a raised road for cars. On the map stairs begin in its middle, so at its edge they are lower
const KNEE = 0.42; // metres: a wall that begins so high above a floor still holds those who stand there, see LEG in solids.js. Who is more than DROP lower passes below it, see stop()
const TALL = 1.8; // metres: who walks below something that is so much higher does not touch it
const LAMP = 8.2, ASIDE = [0, 3, -3, 6, -6]; // metres: so high is a street lamp, see lamps.js. If a footbridge or stairs are in its way it stands so much further along the road
const TOUCH = 1.6; // metres: two roads whose heights differ by more are not in each other's way
const STEP = 0.4; // metres: beside a road that lies so much lower there is a rail
const AGREE = 0.3; // metres: two ends of ways at the same place of the map meet there if one is no more than this higher
export const OVER = 0.15; // metres: where a raised road or footpath is no higher than this one gets on and off it at its sides, too
const MORE = 0.09; // metres: the wall behind the rail of a road is so much higher than one sees. Somebody on a road beside it that is a STEP higher would step over it else, see LEG in solids.js
const NARROW = 0.6; // metres: nobody fits through between two rails that end so close to each other, see knit()
const HUMP = 0.55; // metres: a footpath that is down again without being higher than this has no rail. One steps on to it from anywhere, see solids.js
const GRID = 62.5; // size of the ground triangles
const ATOP = 0.012; // metres: so much higher than the roads the surface of a junction is built. The stripes of a crossing, too, or it would hide them. LIFT in life/darkspots.js has to be more
const UNDER = 0.3; // metres that a road goes on below a junction, which lies a little higher: or one would look under its edge and see a thin line of grass
const BEND = 0.01; // metres that a pavement may be off the ground between two of its points: fewer triangles
export const NARROWS = 6; // metres: a road that is less wide than the one that it goes on from begins as wide, and has its own width after so many at the latest
const PAVEMENT = 2.4, MIDDLE = 0.45; // how wide the pavement of a street in town is, and the kerb of the strip between its two halves
const ISLAND = 12; // metres: a road is no longer than this where it only leads through the strip between the two halves of another one
const LITTLE = 0.6; // metres: a shorter part of a zebra crossing without asphalt is a gap between two lanes, and a shorter one with asphalt is none
const ENTRY = 3; // metres: at both ends of a zebra crossing there may be a kerb, one steps up there
const SAME = Math.SQRT1_2; // two zebra crossings that meet end to end are one, if the way turns by less than 45 degrees there. This is the cosine
const OVERLAP = 0.01; // metres: so much too far both go there, or one would see a fine line of dots between them
const REACH = 0.3, FAR = 8; // metres: so much further than its road a pavement goes at a junction, and at most, until it gets to the other road. What lies on that is cut off, see pavements.js
const NEXT = 8; // metres: so close to its end the road that this one goes on as is no other road
const TAPER = 3, STEEP = 0.7; // for each metre by which it gets narrower on a side it needs so many, and at least so many. With less room it keeps the corner of the map

let lists = null; // in these a tile is put together, one tile after the other
const newest = new Float64Array(PLACE); // the next place of a strip, before it comes into the list, see pavements.js

// detail 2: everything, 1 and 0: only raised roads, as they look from far away. plain: for weak devices,
// with fewer points and without the smallest kerbs. The triangles of everything that stands up come first, `high` numbers of
// them: only these throw shadows worth drawing.
export function buildRoads(tile, terrain, detail, walls, plain = false) {
  if (!lists) {
    lists = { mesh: new MeshData(Int16Array, 4), tall: new Grow(Uint32Array, 8192), laid: new Laid() };
    lists.flat = lists.mesh.idx;
  }
  const { mesh, tall, flat, laid } = lists;
  mesh.idx = flat;
  mesh.clear();
  tall.n = 0;
  laid.clear();
  const { ox, oz } = tile;
  const ground = (x, z) => terrain.at(ox + x, oz + z);
  const lamps = [];
  const lifts = []; // floors to walk on, nine numbers each: x, z and height of both ends of its middle line, half the width, and how much higher than the middle the left edge is at both ends
  const tops = []; // more floors, triangles: of raised junctions, and of raised roads where they are drawn higher because the ground is folded there, see lay(). x, z and height of each corner
  const rails = []; // the rails of raised roads for cars, see knit()
  const pavements = []; // the tops of those one can walk on, and of the kerb stones where there is none, four corners each
  const near = detail === 2;
  const measured = (near && tile.crossings) || []; // the crossings that are not made from the roads of the map, see shared/crossing.js
  // The rail of a raised road has an outside, a top and an inside. Without a top it is as thin as paper. Near by its outside still stands a little further out
  // than the edge of the floor: in one plane with it, bright dots of the floor shine through the wall.
  const faces = near && !plain ? [0, 2, 4] : detail ? [0, 4] : [0], deep = faces.length > 2 ? 0.3 : 0, rind = near && !deep ? 0.02 : deep;
  const slit = deep ? faces : [0, 2]; // the same in an opening between two roads: weak devices draw its top, too, as one walks on it, see ledge()

  // Every road for cars, also those just behind the border of this tile, to find out where a pavement or barrier would block another
  // road, and every raised footpath, to leave an opening in the rails where two of them meet. Those with a roof have a list of their own.
  // flyovers: the raised roads once more, for places high above the ground. trails: the footpaths on the ground. landings: how many raised footpaths
  // come down at a place. flights: all pieces of the raised footpaths.
  const grid = new Map(), flyovers = new Map(), decks = new Map(), roofs = new Map(), trails = new Map(), landings = new Map(), footways = [decks, roofs], raisedWays = [decks, roofs, flyovers], flatWays = [trails], flights = [];
  const cell = (x, z) => Math.floor(x / 30) * 4096 + Math.floor(z / 30);
  const cells = (ax, az, bx, bz, pad) => { // all that a line touches, with some metres around it
    const list = [];
    for (let x = Math.floor((Math.min(ax, bx) - pad) / 30); x <= Math.floor((Math.max(ax, bx) + pad) / 30); x++) {
      for (let z = Math.floor((Math.min(az, bz) - pad) / 30); z <= Math.floor((Math.max(az, bz) + pad) / 30); z++) list.push(x * 4096 + z);
    }
    return list;
  };
  const crossed = (ax, az, bx, bz) => cells(ax, az, bx, bz, 12).some((c) => decks.has(c) || roofs.has(c)); // may a raised footpath lead over this line?
  if (near) {
    for (const e of [...tile.roads, ...(tile.beyond?.roads ?? []).filter((e) => e.cls <= ROAD.service)]) {
      if (e.flags & COVERED && e.cls <= ROAD.service && !e.lift) continue; // below a house, not a ramp or a bridge with a roof
      const maps = e.cls <= ROAD.service ? (e.lift ? [grid, flyovers] : [grid]) : [e.lift ? (e.flags & COVERED ? roofs : decks) : trails], { total, ta, tb } = lengths(e);
      for (let i = 1, run = 0; i < e.n; i++) {
        const k = i * 2;
        const s = [e.pts[k - 2], e.pts[k - 1], e.pts[k], e.pts[k + 1], e.width / 2, e.lift ? e.lift[i - 1] : 0, e.lift ? e.lift[i] : 0, e];
        const l = Math.hypot(s[2] - s[0], s[3] - s[1]);
        s.push(i === 1 && e.ta > 0, i === e.n - 1 && e.tb > 0, i, l); // does it end there, at its first or last point, in the middle of a junction? Its number and its length
        if (e.cls > ROAD.service && s[5] < 0.06 !== s[6] < 0.06) {
          const foot = s[5] < 0.06 ? `${s[0]},${s[1]}` : `${s[2]},${s[3]}`;
          landings.set(foot, (landings.get(foot) ?? 0) + 1);
        }
        if (e.cls > ROAD.service && e.lift) flights.push(s);
        if (e.cls <= ROAD.service) s.push(ta - run, total - tb - run); // from where to where it is drawn, in metres from its first point: before and behind that lies the junction
        run += l;
        for (const c of cells(s[0], s[1], s[2], s[3], e.width / 2 + 1)) {
          for (const map of maps) {
            const list = map.get(c);
            if (list) list.push(s);
            else map.set(c, [s]);
          }
        }
      }
    }
  }
  // Is another road there? Returns the piece of it, or null. Around the end of a road there is road, too, because it goes on there, but not behind the
  // middle of a junction. own: this road is no other one, or in a junction all of its roads, a set. next: the road that this one goes on as, see joints().
  // Where they meet it is no other road.
  // rail: for a rail, how high the road is that it belongs to. Another road lies in its way only if it is no step lower and not higher than the rail. More than a metre inside of
  // the other road it may be a whole step: a rail there would stand in the middle of the road. Just beyond the end of a road there is none: half a metre, because the next one
  // may begin at a slant, or none at all where a rail stands across the end
  const blocked = (x, z, h, own, pad, next = null, rail = null) => {
    const list = (h < TOUCH ? grid : flyovers).get(cell(x, z));
    if (!list) return null;
    for (let i = 0; i < list.length; i++) { // it is asked very often
      const s = list[i], dx = s[2] - s[0], dz = s[3] - s[1], px = x - s[0], pz = z - s[1], reach = s[4] + pad;
      const l2 = dx * dx + dz * dz, along = px * dx + pz * dz, t = along <= 0 ? 0 : along >= l2 ? 1 : along / l2;
      if (along < 0 ? s[8] : along > l2 && s[9]) continue;
      const ex = dx * t - px, ez = dz * t - pz, up = s[5] + (s[6] - s[5]) * t;
      if (ex * ex + ez * ez >= reach * reach || s[7] === own || s[7] === next || Math.abs(up - h) >= TOUCH || own.has?.(s[7])) continue;
      if (rail !== null) {
        const past = along < 0 ? -along : Math.max(0, along - l2), k = along < 0 ? 0 : 2, last = past > 0 && endsAt(s[7], s[k], s[k + 1]);
        const u = past > 0 && !last ? along / l2 : t, y = ground(s[0] + dx * u, s[1] + dz * u) + s[5] + (s[6] - s[5]) * u; // beyond a piece it goes on, about as steep: a wide road is 2 m higher 11 m further on
        if (y < rail - (ex * ex + ez * ez < (s[4] - 1) ** 2 ? UP : STEP) || y > rail + RAIL[0] || (last && past * past > (narrows(s[7], k) ? 0.0025 : 0.25) * l2)) continue;
        const run = t * s[11], crossing = run < s[12] - 0.05 ? s[7].a : run > s[13] + 0.05 ? s[7].b : null;
        if (crossing !== null && plateAt(crossing, x, z) === -Infinity) continue; // it is not drawn there, and the junction is narrower
      }
      return s;
    }
    return null;
  };

  // Does only something narrower go on from this end of a road? Then a rail may stand across it, see partly(). last: 0 at its first point, else at its last one
  const narrows = (e, last) => (e.part & (last ? 2 : 1)) > 0 || (last ? meets.get(e)?.after : meets.get(e)?.before)?.width < e.width - 0.2;

  // The road that a line goes on as, if a place beside it is close to where they meet, and not behind the slanted line between the two: there it is no other
  // road, see blocked(). k: which side of the line it is, 0 left or 1 right, to: so many metres along the line, px, pz: the place
  const goesOn = ({ x, z, s, n, left, right, next }, k, to, px, pz) => {
    const end = to < s[n - 1] - to ? 0 : 1, i = end ? n - 1 : 0, dir = k ? right : left;
    if (!next[k][end] || Math.abs(to - s[i]) > NEXT) return null;
    return ((pz - z[i]) * dir[i * 2] - (px - x[i]) * dir[i * 2 + 1]) * (end === k ? -1 : 1) < 0.05 ? next[k][end] : null;
  };

  // The next road that runs on the ground beside the edge of another one, and how far it is from (x, z) to it, or null. nx, nz: the direction to that
  // side, own: the road itself, mx, mz: a place a little further out, only: it has to be this one. There is no gap where a road lies on this edge.
  const gap = (x, z, nx, nz, own, mx, mz, only) => {
    let wide = 3, road = null;
    for (const s of grid.get(cell(mx, mz)) ?? []) {
      const dx = s[2] - s[0], dz = s[3] - s[1], l = Math.hypot(dx, dz);
      if (s[7] === own || (only && s[7] !== only) || l < 0.05) continue;
      const along = ((x - s[0]) * dx + (z - s[1]) * dz) / l, t = Math.max(0, Math.min(1, along / l)), slant = Math.abs(dx * nx + dz * nz) / l;
      if (Math.abs(s[5] + (s[6] - s[5]) * t) > 0.5) continue;
      const far = Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z) - s[4];
      if (far < (slant < 0.6 ? -0.25 : 0)) return null; // one that lies there only a little may end before that, at a junction
      if (slant > 0.6 || along < -1 || along > l + 1) continue;
      const to = Math.max(0, far) / Math.sqrt(1 - slant * slant);
      if (to < wide) [wide, road] = [to, s[7]];
    }
    return road && { wide, road };
  };

  // Is a place below a footbridge, or on stairs or right before their foot? A street lamp would go through the floor or stand in the way. h: how high the foot of the lamp is
  const under = (x, z, h) => footways.some((map) => (map.get(cell(x, z)) ?? []).some((s) => {
    const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1)));
    const far = Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z), up = s[5] + (s[6] - s[5]) * t - h;
    return far < (s[7].steel ? 2.6 : s[4] + 0.3) && up > -0.06 && up < LAMP && Math.max(s[5], s[6]) - h > 0.06;
  }));

  // Does a footpath that lies on the ground lead over this edge of a raised road, where it is only a step high? Not one that runs along it. ex, ez, y: the edge, x, z: a little
  // further out. own: for the edge of this raised footpath the foot of another one is meant, as far up as people still get down, and a little behind the foot, too
  const walked = (x, z, ex, ez, y, own = null) => {
    if (y - ground(x, z) > (own ? DOWN : STEP)) return false;
    const nx = x - ex, nz = z - ez, least = Math.hypot(nx, nz) * 0.35, past = own ? 0.35 : 0, here = cell(x, z);
    for (const map of own ? footways : flatWays) for (const s of map.get(here) ?? []) {
      const dx = s[2] - s[0], dz = s[3] - s[1], l = s[11], along = ((x - s[0]) * dx + (z - s[1]) * dz) / l;
      if (l < 0.05 || s[7] === own || along <= -past || along >= l + past || Math.abs((x - s[0]) * dz - (z - s[1]) * dx) >= s[4] * l || Math.abs(dx * nx + dz * nz) <= least * l) continue;
      if (s[5] + (s[6] - s[5]) * Math.max(0, Math.min(1, along / l)) < OVER) return true;
    }
    return false;
  };

  // The stairs that lead up on to a road for cars from below its edge: how high above y, the height of the edge, are they there? A number below 0, or null: there are none, or they are
  // no more than DOWN lower, or more than `most`, or they only touch the edge and do not go on below the road. nx, nz: the way out
  const leads = (x, z, nx, nz, y, most) => {
    const low = y - most + DOWN, up = floorAt(x, z, low, null, 0, 0, false, footways), k = 0.5 / Math.hypot(nx, nz);
    return up !== null && low + up < y - DOWN && floorAt(x - nx * k, z - nz * k, low, null, 0, 0, false, footways) !== null ? low + up - y : null;
  };

  // Is it beside a foot of this footpath where others come down, too? With rails from the ground on they would close the way on to it for each other.
  const shared = (x, z, { pts, lift, n, width }) => {
    for (let i = 0; i < n; i++) if (lift[i] < 0.06 && Math.hypot(pts[i * 2] - x, pts[i * 2 + 1] - z) < width / 2 + 0.6 && landings.get(`${pts[i * 2]},${pts[i * 2 + 1]}`) > 1) return true;
    return false;
  };

  // The floor of another raised way at a place, or of another flight of the same one: so many metres higher than y, the floor of a raised footpath. If there are several,
  // the highest one that one gets on to from there, else the lowest one above that. null: there is none, or it is far below. Where another footpath lies on the ground beside
  // the footpath `own`, more than a step lower counts as far below: a rail stands there, see walked(). from, to: of `own` the flights with these numbers do not count. lid: only
  // one that is more than a step higher. ways: only those in these lists
  const floorAt = (x, z, y, own, from, to, lid = false, ways = raisedWays) => {
    let best = null;
    for (const map of ways) for (const s of map.get(cell(x, z)) ?? []) {
      const ax = x - s[0], az = z - s[1], dx = s[2] - s[0], dz = s[3] - s[1], l = s[11];
      if (l < 0.05 || Math.abs(ax * dz - az * dx) > (s[4] + 0.002) * l || (s[7] === own && s[10] >= from && s[10] <= to)) continue; // it is asked very often
      const along = (ax * dx + az * dz) / l, path = s[7].cls > ROAD.service;
      if (path ? ax * s[12] + az * s[13] < -0.05 || (x - s[2]) * s[14] + (z - s[3]) * s[15] > 0.05 : along < -0.05 || along > l + 0.05) continue;
      const t = Math.max(0, Math.min(1, along / l)), h = s[5] + (s[6] - s[5]) * t, crossing = path ? null : along < s[12] - 0.05 ? s[7].a : along > s[13] + 0.05 ? s[7].b : null;
      const up = (crossing === null ? ground(s[0] + dx * t, s[1] + dz * t) + h : plateAt(crossing, x, z) ?? -Infinity) - y;
      if (lid ? up <= UP : path ? up < (s[7] === own || (h < OVER && own?.cls > ROAD.service) ? -UP : -DOWN) : h < OVER || up < -UP) continue;
      if (best === null || (up > UP ? up < best : best > UP || up > best)) best = up;
    }
    return best;
  };

  // Does another raised way lead past this piece of an edge, or over or below it, more than a step higher or lower? a, b: its ends
  const passed = (a, b, own) => {
    const steps = Math.ceil(Math.hypot(b.ix - a.ix, b.iz - a.iz)), at = (p, q, k) => p + ((q - p) * k) / steps;
    for (let k = 0; k <= steps; k++) {
      const x = at(a.ix, b.ix, k), z = at(a.iz, b.iz, k), here = cell(x, z);
      for (const map of raisedWays) for (const s of map.get(here) ?? []) {
        if (s[7] === own) continue;
        const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))), px = s[0] + dx * t, pz = s[1] + dz * t;
        if (Math.hypot(px - x, pz - z) < s[4] + 0.4 && Math.abs(ground(px, pz) + s[5] + (s[6] - s[5]) * t - at(a.y, b.y, k)) > UP) return true;
      }
    }
    return false;
  };

  // How high the surface of a raised junction is at a place, -Infinity beside it, or null if it lies in the next tile. at: the number of the junction. Its roads stay back
  // from its middle, and what is drawn between them is narrower. Worked out only where another way comes close to one
  const plates = new Map();
  const plateAt = (at, x, z) => {
    const node = spot(at);
    if (!plates.has(node)) {
      const list = new Map();
      for (const e of tile.roads) if (e.cls <= ROAD.service && drawn(e)) for (const end of [0, 1]) {
        const line = (end ? e.tb : e.ta) > 0 && spot(end ? e.b : e.a) === node && lineOf(e);
        if (line) arrive(e, line, end, at, false, list);
      }
      loosely(list);
      const arms = list.get(node), middle = arms && middleOf(arms), { y } = arms ? levelOf(arms) : {};
      plates.set(node, arms ? surfaceOf(...middle, arms).map(({ p, q }) => [middle, p, q].map((c) => [...c, y(c)])) : []);
    }
    if (!plates.get(node).length) return null;
    for (const [[ax, az, ay], [bx, bz, by], [cx, cz, cy]] of plates.get(node)) {
      const all = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), b = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / all, c = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / all;
      if (b > -0.002 && c > -0.002 && b + c < 1.002) return ay + (by - ay) * b + (cy - ay) * c;
    }
    return -Infinity;
  };

  // Does somebody walk there on another raised footpath that is lower than y, but not so low that they pass below a rail at this height? Returns how high it is above y,
  // a number below 0, or -Infinity
  const beneath = (x, z, y) => {
    let best = -Infinity;
    for (const map of raisedWays) for (const s of map.get(cell(x, z)) ?? []) {
      if (s[7].cls <= ROAD.service) continue;
      const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)), px = s[0] + dx * t, pz = s[1] + dz * t;
      const up = ground(px, pz) + s[5] + (s[6] - s[5]) * t - y;
      if (up < -UP && up > -TALL - THICK[1] && up > best && Math.hypot(px - x, pz - z) < 0.4) best = up;
    }
    return best;
  };

  // Is there an opening in the rail at this place of a raised road? 0: no, 1: a footpath leads through it, or for a footpath any other raised way, 2: the road is one for cars, and
  // another one lies in the way of the rail, 3: there is a floor, but more than a step higher. Who walked on below it would fall. A whole rail would come up through it, so it
  // is only as high as that floor. A footpath leads through only where its floor goes on right at the edge and still does at the outside of the rail, or people would fall through
  // the slit between the two. A road does not ask for the outside where the footpath is no more than a step lower: its own rail is high enough there. Between two roads for cars
  // there is no room for a rail in the slit, see ledge(). A street on the ground opens none: the rail of stairs and ramps begins at their foot. px, pz: the outside of the rail,
  // ph: metres above the ground, ex, ez, y: the edge of the floor. e: the road, or at the rim of a junction all of its roads, a set. flight: the number of the piece of e that has
  // this edge. next: see blocked()
  const gate = (px, pz, ph, e, ex, ez, y, flight = 0, next = null) => {
    const walk = e.cls > ROAD.service, ways = walk ? raisedWays : footways, from = flight - 1, to = flight + 1;
    const here = floorAt(ex, ez, y, e, from, to, false, ways) ?? (walk ? null : leads(ex, ez, px - ex, pz - ez, y, DROP)), reached = here !== null && here <= UP, on = reached && (walk || here < -UP) ? floorAt(px, pz, y + here, e, from, to, false, ways) : here;
    if ((on !== null && on <= UP) || walked(px, pz, ex, ez, y)) return 1;
    if (walk && (walked(px, pz, ex, ez, y, e) || shared(px, pz, e))) return 1;
    if (!walk && (blocked(px, pz, ph, e, -0.05, next, y) || blocked(ex, ez, ph, e, -0.05, next, y))) return 2;
    const lid = (reached ? floorAt(ex, ez, y, e, from, to, true, ways) : here) ?? floorAt(px, pz, y, e, from, to, true, ways);
    return lid !== null && lid < RAIL[walk ? 1 : 0] + 0.1 ? 3 : 0;
  };

  // The floor above such an edge, or just beyond it, that is more than a step higher
  const lidOver = (ex, ez, px, pz, y, own, from, to, ways = raisedWays) => floorAt(ex, ez, y, own, from, to, true, ways) ?? floorAt(px, pz, y, own, from, to, true, ways);

  // Where two raised roads part, there is a slit between their floors before there is room for a rail. In it one sees the edge of the road, where else its rail stands, a bit
  // lower than the asphalt, and walks on that. a, b: two places of the edge, [x, z, y], and from there [dx, dz] to the outside. h: how high above the ground
  const ledge = (a, b, u, v, h, own) => {
    const steps = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
    let k = 0;
    while (k <= steps && blocked(a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps, h, own, -0.02, null, a[2] + ((b[2] - a[2]) * k) / steps)) k++;
    if (k > steps) return; // the other road goes on right at the edge all the way
    const at = ([x, z, y], [dx, dz], k) => [ox + x + dx * k, oz + z + dz * k, y + LOW[2]], p = at(a, u, -0.05), q = at(b, v, -0.05), r = at(b, v, 1);
    tops.push(...p, ...q, ...r, ...p, ...r, ...at(a, u, 1));
  };

  const put = (x, y, z, nx, ny, nz, across, along, half, code) => {
    const long = Math.max(1, Math.abs(nx), Math.abs(nz)); // in a bend the way to the side is longer than 1, and the mesh cannot store that
    const v = mesh.vert(x, y, z, nx / long, ny / long, nz / long);
    mesh.setA(across * 100, (along % 1600) * 20, half * 100, code);
    return v;
  };

  // Lays a piece on the ground, which is folded along the edges of its triangles: there it is cut, or grass would come through the road.
  // ring: the numbers of its corners in the mesh. flat: metres, a fold that lifts it less is left out.
  // high: some of its corners are above the ground. An edge at such a corner is straight, and is lifted only where the ground would come through.
  // floor: one walks on just what is drawn here, see turns()
  const FLAT = plain ? 0.004 : 0.0002;
  const least = new Float64Array(3), most = new Float64Array(3);
  let lifted = false; // does this piece lie higher at a fold than it would without it?
  const lay = (ring, high = false, floor = false, flat = FLAT) => {
    lifted = false;
    least.fill(Infinity);
    most.fill(-Infinity);
    for (const v of ring) {
      for (let k = 0; k < 3; k++) {
        const d = place(v, k);
        if (d < least[k]) least[k] = d;
        if (d > most[k]) most[k] = d;
      }
    }
    let parts = null;
    for (let k = 0; k < 3; k++) {
      for (let g = Math.floor((least[k] + 0.005) / GRID) + 1; g * GRID < most[k] - 0.005; g++) {
        if (!parts && ring.length > 3 && !convex(ring)) {
          lay([ring[0], ring[1], ring[2]], high, floor, flat);
          lay([ring[0], ring[2], ring[3]], high, floor, flat);
          return;
        }
        parts = (parts ?? [ring]).flatMap((p) => halves(p, k, g * GRID, high, flat));
      }
    }
    for (const p of parts ?? [ring]) for (let k = 2; k < p.length; k++) {
      mesh.tri(p[0], p[k - 1], p[k]);
      if (near && (lifted || floor)) for (const v of [p[0], p[k - 1], p[k]]) tops.push(ox + mesh.pos.a[v * 3], oz + mesh.pos.a[v * 3 + 2], mesh.pos.a[v * 3 + 1]);
    }
  };
  // Where a corner is, across the edges of one of the three directions: along z, slanted, along x.
  const place = (v, k) => {
    const { a } = mesh.pos;
    return k === 0 ? a[v * 3] : k === 2 ? a[v * 3 + 2] : a[v * 3] + a[v * 3 + 2];
  };
  const convex = (ring) => {
    const { a } = mesh.pos;
    return ring.every((v, k) => {
      const p = v * 3, q = ring[(k + 1) % ring.length] * 3, r = ring[(k + 2) % ring.length] * 3;
      return (a[q] - a[p]) * (a[r + 2] - a[p + 2]) - (a[q + 2] - a[p + 2]) * (a[r] - a[p]) < 1e-3;
    });
  };
  // Both sides of a piece that goes over the fold at `line`, k: its direction. If the fold is too flat to be seen the piece stays whole.
  const halves = (ring, k, line, high, flat) => {
    const one = [], other = [], cuts = [], { a } = mesh.pos, over = (v) => a[v * 3 + 1] - ground(a[v * 3], a[v * 3 + 2]);
    let here = 0, there = 0; // how far it reaches to both sides
    let follows = false, through = false; // does an edge follow the ground, and does the ground come through a straight one?
    ring.forEach((v, i) => {
      const w = ring[(i + 1) % ring.length], p = place(v, k) - line, q = place(w, k) - line;
      here = Math.max(here, -p);
      there = Math.max(there, p);
      if (p < 0.005) one.push(v);
      if (p > -0.005) other.push(v);
      if (Math.min(p, q) > -0.005 || Math.max(p, q) < 0.005) return;
      const t = p / (p - q), x = a[v * 3] + (a[w * 3] - a[v * 3]) * t, z = a[v * 3 + 2] + (a[w * 3 + 2] - a[v * 3 + 2]) * t, y = ground(x, z), up = over(v), up2 = over(w);
      const straight = a[v * 3 + 1] + (a[w * 3 + 1] - a[v * 3 + 1]) * t, even = high && Math.max(up, up2) > 0.03;
      if (!even) follows = true;
      else if (straight < y) through = true;
      const top = even ? Math.max(straight, y + 0.01) : y + up + (up2 - up) * t;
      cuts.push({ v, w, t, x, y: top, z, more: top - straight });
      one.push(null);
      other.push(null);
    });
    if (cuts.length && !follows && !through) return [ring];
    // How much the ground bends there, for each metre. Close to a corner of the ground's triangles that is only right close to the fold.
    const d = Math.max(0.02, Math.min(1, here, there)), sx = k < 2 ? d / (k + 1) : 0, sz = k ? d / (3 - k) : 0;
    const bend = Math.max(...cuts.map(({ x, z }) => Math.abs(ground(x + sx, z + sz) + ground(x - sx, z - sz) - 2 * ground(x, z)) / d));
    const long = cuts.length > 1 && Math.hypot(cuts[0].x - cuts[1].x, cuts[0].z - cuts[1].z) > 40; // there it may bend more in between
    if (cuts.length && !long && !through && (bend * here * there) / (here + there) < flat) return [ring];
    lifted ||= high && cuts.some((c) => c.more > 0.01);
    const made = cuts.map(({ v, w, t, x, y, z }) => {
      const m = mesh.vert(x, y, z, 0, 1, 0), of = (i) => mesh.a.a[v * 4 + i] + (mesh.a.a[w * 4 + i] - mesh.a.a[v * 4 + i]) * t;
      mesh.setA(of(0), of(1), of(2), mesh.a.a[v * 4 + 3]);
      return m;
    });
    return [one, other].map((r) => {
      let i = 0;
      return r.map((v) => v ?? made[i++]);
    }).filter((r) => r.length > 2);
  };

  // One more road at a junction, see armOf(), with the place, the height and the corners that it has as it is drawn. line: as trace() gives it, end: which
  // of its ends arrives, 0 its start or 1 its end, at: the number of the junction. w, w2: how wide its pavements are, at the corners a and b. list: the junctions
  const junctions = new Map();
  const arrive = (e, { x, z, h, left, right, n }, end, at, loose = false, list = junctions) => {
    const arm = armOf(shape(e), end, loose), i = end ? n - 1 : 0, half = e.width / 2, node = spot(at);
    if (!arm) return;
    const [a, b] = (end ? [right, left] : [left, right]).map((dir) => [x[i] + dir[i * 2] * half, z[i] + dir[i * 2 + 1] * half]);
    if (!list.has(node)) list.set(node, []);
    list.get(node).push({ ...arm, e, x: x[i], z: z[i], h: h[i], a, b, w: wideAt(e, end ? 1 : -1), w2: wideAt(e, end ? -1 : 1) });
  };
  const drawn = (e) => near || (e.lift && e.cls <= ROAD.service && !(e.flags & AISLE));
  const shapes = new Map();
  const shape = (e) => {
    if (near && (!plain || e.lift)) return e;
    if (!shapes.has(e)) shapes.set(e, thin(e, near ? 0.2 : detail ? 0.5 : 1.5));
    return shapes.get(e);
  };
  const seams = new Map(); // the ends of the rails of raised footpaths that wait for the way that goes on there, see seam()
  const { meets, spot, loose } = joints(tile.roads.filter(drawn), (tile.beyond?.roads ?? []).filter(drawn), shape);
  for (const s of flights) for (const i of [s[10] - 1, s[10]]) s.push(...facing(s[7], i, meets.get(s[7]) ?? ALONE)); // in which lines their floor ends, see floorAt()
  const wideAt = near ? widthsOf([...tile.roads, ...(tile.beyond?.roads ?? [])], spot) : pavementWidth;
  const lineOf = (e) => trace(shape(e), ground, meets.get(e) ?? ALONE, (x, z, h, next) => near && blocked(x, z, h, e, 0, next));
  // The pavements come at the end, when all asphalt on the ground is known. strips: one for each side of a road that has a pavement or a kerb
  const strips = [], zebras = [], tips = new Map(); // zebras: the crossings on the ground, for them the asphalt has to be known, too. tips: which ones end at a place, see tipsOf()

  for (const [number, e] of tile.roads.entries()) {
    if (!drawn(e)) continue;
    const meet = meets.get(e) ?? ALONE;
    const drive = e.cls <= ROAD.service;
    let line = lineOf(e);
    if (!line) continue;
    if (near && drive) asphalt(e, line);
    if (near && drive && e.cls > ROAD.trunk) stripsOf(e, line, true);
    mesh.idx = e.lift ? tall : flat;
    const half = e.width / 2;
    if (e.lift) line = split(e, line);
    if (e.lift && near && !drive) Object.assign(line, cutCorners(line, half), e.lean && { lean: leanOf(e, line) });
    const { x, z, h, s, n, left, right, fold } = line;
    const surface = e.flags & ZEBRA ? SURFACE.zebra : drive ? SURFACE.road : e.cls === ROAD.plaza ? SURFACE.plaza : e.cls === ROAD.steps ? SURFACE.steps : e.cls === ROAD.track ? SURFACE.dirt : SURFACE.path;
    const code = Math.min(e.cls, 15) | (Math.min(e.lanes, 7) << 4) | (e.flags & ONEWAY ? 128 : 0) | (surface << 8);
    // Two that lie on each other get a fixed order, or it is chance which one is seen: slip roads, one direction, the other one, and then by
    // their number. All that is about a millimetre, the classes in the road material are as much apart.
    const order = ((e.flags & LINK ? 0 : x[n - 1] - x[0] > 0 ? 8 : 4) + (number % 4)) * 0.0001;
    if (near && surface === SURFACE.zebra && !e.lift) {
      if (!e.measured) zebras.push({ e, line, order });
      continue;
    }
    const over = surface === SURFACE.zebra ? order + ATOP : order, height = (i, px, pz) => (h[i] > 0.02 ? ground(x[i], z[i]) + h[i] + leaning(line, i, px - x[i], pz - z[i]) : ground(px, pz)) + over;

    // The surface itself. The points where only the ground has a fold are not needed for that, see lay().
    let prev = -1, from = 0, before = false;
    for (let i = 0; i < n; i++) {
      const low = near && h[i] < 0.02;
      if (low && fold?.[i] && h[i - 1] < 0.02 && h[i + 1] < 0.02) continue;
      const on = h[i] > 0.02 ? 0 : i === 0 && e.ta > 0 ? -UNDER : i === n - 1 && e.tb > 0 ? UNDER : 0, ox1 = -left[i * 2 + 1] * on, oz1 = left[i * 2] * on;
      const [ax, az] = rim(line, i, 0, half), [bx, bz] = rim(line, i, 1, half), lx = ax + ox1, lz = az + oz1, rx = bx + ox1, rz = bz + oz1;
      const a = put(lx, height(i, lx, lz), lz, 0, 1, 0, -half, s[i] + on, half, code);
      put(rx, height(i, rx, rz), rz, 0, 1, 0, half, s[i] + on, half, code);
      if (prev >= 0) {
        if (!near) mesh.quad(prev, prev + 1, a + 1, a);
        else if (Math.max(h[i - 1], h[i]) > 0.05 && line.posts?.[i]) wind(...round(line, i, half, (j, px, pz, w) => put(px, height(j, px, pz), pz, 0, 1, 0, w, s[j], half, code)), s[i - 1], s[i], [-half, half], code);
        else if (Math.max(h[i - 1], h[i]) > 0.05 && turns(line, i)) wind(prev, a, s[i - 1], s[i], [-half, half], code);
        else lay([prev, prev + 1, a + 1, a], !low || !before);
        if (line.more) beside(line, from, i, half, height, code, !low || !before);
      }
      prev = a;
      from = i;
      before = low;
    }
    for (const bend of meet.sharp) slice(line, half, bend, height, code);
    if (drive) for (const end of [0, 1]) {
      if (!near && e.lift[end ? e.n - 1 : 0] < 0.06) continue; // the streets that it meets there are not drawn
      if ((end ? e.tb : e.ta) > 0) arrive(e, line, end, end ? e.b : e.a);
    }

    if (e.lift) {
      raise(e, line, half, drive, height, meet);
      if (near) floors(line, half, drive, e.part);
    }
    if (!near || !drive || e.flags & (COVERED | AISLE)) continue;

    // Rails beside highways. Pavements and kerbs beside the others: see below
    mesh.idx = flat;
    if (e.cls <= ROAD.trunk) for (const [k, dir] of [left, right].entries()) {
      const side = k ? 1 : -1, next = line.next[k], goes = [meet.before, meet.after], out = 0.35; // out: so far beside the road it stands
      let way = { ...outwards(line, k), dir };
      const off = (i, d) => [mid(way.x, i) + mid(way.dir, i, 2) * d, mid(way.z, i) + mid(way.dir, i, 2, 1) * d]; // d metres beside the place i, see parts()
      const taken = (i) => { // is another road there, or is this one a bridge there?
        const high = mid(way.h, i), place = off(i, half + out);
        return high > 0.1 || !!blocked(...place, high, e, 0.6, goesOn(line, k, mid(way.s, i), ...place));
      };
      // The edge of the road at the place i, or `on` metres further on, and the next road beside it, see gap().
      const edgeAt = (i, on = 0, only = null) => {
        const nx = mid(way.dir, i, 2), nz = mid(way.dir, i, 2, 1), [ex, ez] = off(i, half), px = ex + side * nz * on, pz = ez - side * nx * on;
        return { px, pz, nx, nz, v: -1, wide: 0, road: null, ...(mid(way.h, i) > 0.1 ? null : gap(px, pz, nx, nz, e, px + nx * out, pz + nz * out, only)) };
      };
      // Where the next road is so close that there is no room for a rail, asphalt closes the gap. It is higher than a footpath and lower than both
      // roads, and goes on below them, see UNDER. At a junction it goes on up to the middle, if the next road does not leave there, too.
      const fill = (part) => {
        let last = null;
        const add = (here) => {
          if (last?.road || (last && here.road)) {
            for (const q of [last, here]) {
              if (q.v >= 0) continue;
              for (const d of side < 0 ? [q.wide + UNDER, -UNDER] : [-UNDER, q.wide + UNDER]) {
                const x = q.px + q.nx * d, z = q.pz + q.nz * d, v = put(x, ground(x, z) - 0.011, z, 0, 1, 0, x, z, 0, SURFACE.junction << 8);
                if (q.v < 0) q.v = v;
              }
            }
            lay([last.v, last.v + 1, here.v + 1, here.v]);
          }
          last = here;
          return here;
        };
        const passes = ({ road }, at) => (road && spot(road.a) !== spot(at) && spot(road.b) !== spot(at) ? road : null);
        const from = part[0], to = part[part.length - 1], before = from === 0 && e.ta > 0 && passes(edgeAt(0), e.a);
        if (before) for (let d = -e.ta; d < 0; d += 3) add(edgeAt(0, d, before));
        let here = add(edgeAt(from));
        for (let k = 1; k < part.length; k++) {
          const a = part[k - 1], b = part[k], steps = Math.ceil((mid(way.s, b) - mid(way.s, a)) / 5);
          for (let q = 1; q <= steps; q++) here = add(edgeAt(q === steps ? b : a + ((b - a) * q) / steps)); // b itself: by rounding the last place could lie a hair beyond the end of the road
        }
        const after = to === way.n - 1 && e.tb > 0 && passes(here, e.b);
        if (after) for (let d = 3; d < e.tb + 3; d += 3) add(edgeAt(to, Math.min(d, e.tb), after));
      };
      // In a bend the edge reaches further out. If that is on a third road, it ends square instead.
      for (const end of [0, 1]) {
        const i = end ? n - 1 : 0, l = s[i || 1] - s[i ? i - 1 : 0] || 1;
        if (!next[end] || !taken(i)) continue;
        next[end] = null;
        dir[i * 2] = (-side * (z[i || 1] - z[i ? i - 1 : 0])) / l;
        dir[i * 2 + 1] = (side * (x[i || 1] - x[i ? i - 1 : 0])) / l;
      }
      way = { ...outwards(line, k), dir };
      for (const part of parts(way, taken, 4, goes)) {
        if (part.taken) fill(part);
        else rail(part, way, half + out, off);
      }
    }

    // Street lamps.
    if (e.cls <= ROAD.street && s[n - 1] > 16) {
      const every = 36;
      const two = !(e.flags & ONEWAY) && e.width > 9;
      for (let d = 8, k = 0; d < s[n - 1] - 4; d += every, k++) { // the road material paints the light on the same spots
        const side = two && k % 2 ? 1 : -1;
        for (const on of ASIDE) {
          const at = d + on;
          if (at < 2 || at > s[n - 1] - 2) continue;
          let i = 1;
          while (i < n - 1 && s[i] < at) i++;
          const l = s[i] - s[i - 1] || 1, t = (at - s[i - 1]) / l;
          const nx = (-side * (z[i] - z[i - 1])) / l, nz = (side * (x[i] - x[i - 1])) / l; // to this side of the road
          const px = x[i - 1] + (x[i] - x[i - 1]) * t, pz = z[i - 1] + (z[i] - z[i - 1]) * t;
          const lift = h[i - 1] + (h[i] - h[i - 1]) * t;
          const o = half + (lift > 0.5 ? 0.25 : 0.9);
          const lx = px + nx * o, lz = pz + nz * o;
          const none = blocked(lx, lz, lift, e, 0.3) || (lift < 0.5 && measured.some((site) => onCrossing(site, ox + lx, oz + lz))) || tile.unlit?.some(([x, z, r]) => Math.hypot(lx - x, lz - z) < r); // or it does not stand there in reality
          if (none && !on) break;
          if (none || under(lx, lz, lift)) continue;
          lamps.push(lx, (lift > 0.5 ? ground(px, pz) + lift : ground(lx, lz)) + (lift > 0.5 ? 0.6 : 0), lz, Math.atan2(-nz, -nx));
          break;
        }
      }
    }
  }
  mesh.idx = tall;
  for (const ends of seams.values()) for (const end of ends) seam(end, end.alone, end.hand); // the way that goes on there belongs to the next tile
  mesh.idx = flat;

  // The corners of a piece that goes round a post, from the point i - 1 of its line to the point i, see cutCorners(). half: from the middle to its edge, add(j, x, z, w)
  // makes a corner at the point j, w: how far it is from the middle. Returns the first one at both ends
  function round(line, i, half, add) {
    const post = line.posts[i];
    return [i - 1, i].map((j) => [0, 1].map((k) => add(j, ...(k === post.k ? [post.x, post.z] : rim(line, j, k, half)).slice(0, 2), k ? half : -half))[0]);
  }

  // A piece of a raised footpath that turns, from the corners u, u + 1 and so on to v, v + 1 and so on. On stairs one edge is much steeper than the other there. Two triangles
  // would have a fold in the middle, up to 60 cm deep, so it is cut more often, and the steps go round the corner evenly. One walks on just that. from, to: metres along it
  // edges: how far these corners are from the middle. up: 1 for the steps, -1 for the underside. It goes round in the same way, or it would come through the steps
  function wind(u, v, from, to, edges, code, up = 1) {
    const p = (i, k) => mesh.pos.a[i * 3 + k], long = (q) => Math.hypot(p(v + q, 0) - p(u + q, 0), p(v + q, 2) - p(u + q, 2)), a = long(0), b = long(edges.length - 1), half = edges.at(-1);
    const cuts = Math.max(1, Math.ceil((Math.abs(p(v, 1) - p(u, 1)) * Math.abs(a - b)) / (a + b) / 0.16)); // so the fold is never deeper than 8 cm
    for (let k = 1, last = u; k <= cuts; k++) {
      const t = k / cuts, at = (q, j) => p(u + q, j) + (p(v + q, j) - p(u + q, j)) * t;
      const next = k < cuts ? edges.map((o, q) => put(at(q, 0), at(q, 1), at(q, 2), 0, up, 0, o, from + (to - from) * t, half, code))[0] : v;
      for (let q = 0; q < edges.length - 1; q++) {
        if (up > 0) lay([last + q, last + q + 1, next + q + 1, next + q], true, true);
        else mesh.quad(last + q, next + q, next + q + 1, last + q + 1);
      }
      last = next;
    }
  }

  // Where a road gets narrow, see trace(), its surface goes on out to the slanted edges, from its point i to its point m. Dust and the line at the kerb
  // follow them. high: see lay(). In the air one walks on just that
  function beside({ x, z, h, s, left, right, more }, i, m, half, height, code, high) {
    for (const [k, dir] of [left, right].entries()) {
      if (!more[i * 2 + k] && !more[m * 2 + k]) continue;
      const ring = [];
      for (const [j, out] of k ? [[i, 0], [i, 1], [m, 1], [m, 0]] : [[i, 1], [i, 0], [m, 0], [m, 1]]) {
        const d = more[j * 2 + k], w = half + d * out, px = x[j] + dir[j * 2] * w, pz = z[j] + dir[j * 2 + 1] * w;
        if (d || !out) ring.push(put(px, height(j, px, pz), pz, 0, 1, 0, (k ? 1 : -1) * (w - d), s[j], half, code));
      }
      if (near) lay(ring, high, Math.max(h[i], h[m]) > 0.05);
      else for (let j = 2; j < ring.length; j++) mesh.tri(ring[0], ring[j - 1], ring[j]);
    }
  }

  // The floor of a raised road: a straight piece from each point to the next, and what these leave open. part: the ends where only a part of the breadth goes on, see ends.js
  function floors(line, half, drive, part = 0) {
    const { x, z, h, s, n, left, right } = line, y = (i) => ground(x[i], z[i]) + h[i];
    const floor = (ax, az, ay, bx, bz, by, w, la = 0, lb = 0) => lifts.push(ox + ax, oz + az, ay, ox + bx, oz + bz, by, w, la, lb);
    // Where it leaves the land its edges lie on the land, and there it leans like a hillside.
    const edge = (i, dir) => (h[i] > 0.02 ? y(i) + leaning(line, i, dir[i * 2] * half, dir[i * 2 + 1] * half) : ground(x[i] + dir[i * 2] * half, z[i] + dir[i * 2 + 1] * half));
    // Where it turns only so little that it counts as straight, see turns(), it is a hair too short at the outside: so much longer it is there
    const longer = (i) => { const k = left[i * 2] ** 2 + left[i * 2 + 1] ** 2 - 1; return k > 1e-7 && k < 0.0011 ? half * Math.sqrt(k) : 0; };
    // Such a piece counts for 2 % of its length beyond both its ends, see floor() in solids.js. At the end of a road with a rail beside narrower stairs it has to end with the
    // road: who is on the stairs would get up on it, outside of the rail
    const rail = (i) => drive && ((!i && part & 1) || (i === n - 1 && part & 2) ? 1 : 0);
    for (let i = 1; i < n; i++) {
      if ((h[i] <= 0.05 && h[i - 1] <= 0.05) || turns(line, i)) continue;
      const l0 = edge(i - 1, left), r0 = edge(i - 1, right), l1 = edge(i, left), r1 = edge(i, right), y0 = (l0 + r0) / 2, y1 = (l1 + r1) / 2;
      const dx = x[i] - x[i - 1], dz = z[i] - z[i - 1], dy = y1 - y0, l = s[i] - s[i - 1], less = (0.02 * l - 0.01) / (1 + 0.02 * (rail(i - 1) + rail(i))); // so it counts for 1 cm there
      const [p, q] = [i - 1, i].map((j) => (rail(j) ? -less : longer(j)) / l); // parts of its length
      floor(x[i - 1] - dx * p, z[i - 1] - dz * p, y0 - dy * p, x[i] + dx * q, z[i] + dz * q, y1 + dy * q, half, (l0 - r0) / 2, (l1 - r1) / 2);
    }
    // Where a road turns, the straight floors leave a hole at the outside of the bend, between their square ends and the corner. It gets no floor beyond its edges: somebody
    // who comes off it there, on to stairs, would walk on air
    for (let i = 0; drive && i < n; i++) for (const [k, dir] of [left, right].entries()) {
      const nx = dir[i * 2], nz = dir[i * 2 + 1];
      if (h[i] < 0.05 || Math.hypot(nx, nz) < 1.0003) continue;
      for (const j of [i - 1, i + 1]) {
        if (j < 0 || j >= n || nx * (x[j] - x[i]) + nz * (z[j] - z[i]) >= 0) continue; // the inside
        const w = (half / Math.hypot(x[j] - x[i], z[j] - z[i])) * (j > i === !k ? 1 : -1), corners = [[0, 0], [(z[j] - z[i]) * w, (x[i] - x[j]) * w], [nx * half, nz * half]];
        for (const [dx, dz] of corners) tops.push(ox + x[i] + dx, oz + z[i] + dz, y(i));
      }
    }
  }

  // ---------- junctions ----------

  function loosely(list) {
    for (const { e, last, at } of loose) {
      const line = list.has(spot(at)) && trace(shape(e), ground, ALONE);
      if (line) arrive(e, line, last ? 1 : 0, at, true, list);
    }
  }
  function middleOf([{ e, end }]) {
    return end ? [e.pts[e.n * 2 - 2], e.pts[e.n * 2 - 1]] : [e.pts[0], e.pts[1]];
  }
  if (near) loosely(junctions);
  // For the four corners of a road, at its start left and right, at its end left and right: so many metres further goes its pavement at a junction, to the next
  // road. Or the strip that goes on around the corner
  const further = new Map();
  for (const [node, arms] of junctions) {
    const middle = middleOf(arms), [x, z] = middle, edges = surfaceOf(x, z, arms), { lift, y, raised } = levelOf(arms), known = new Map();
    const rims = lift > 0.06 || (near && arms.some((arm) => Math.max(arm.w, arm.w2) > (plain ? 0.4 : 0))) ? rimsOf(x, z, arms, edges) : [];
    const corner = (c) => known.get(c) ?? known.set(c, put(c[0], y(c) + ATOP, c[1], 0, 1, 0, c[0], c[1], 0, SURFACE.junction << 8)).get(c);
    mesh.idx = lift > 0.06 ? tall : flat;
    for (const { p, q } of edges) {
      lay([corner(middle), corner(q), corner(p)], lift > 0.02);
      // One walks on just that. A floor that reached further would lead people beyond the rail
      if (near && lift > 0.02) for (const c of [middle, p, q]) tops.push(ox + c[0], oz + c[1], y(c) + 0.012);
    }
    // A raised road goes on below it, too, see UNDER, but only between its own two corners: there may be a lower road beside them.
    for (const arm of arms) {
      if (arm.h <= 0.02 || arm.loose) continue;
      const k = Math.min(1, UNDER / Math.hypot(arm.x - x, arm.z - z)), plainly = Math.min(arm.e.cls, 15) | (1 << 4) | 128 | (SURFACE.road << 8); // a lane of 20 m, without lines
      const below = (c, k) => put(c[0] + (x - c[0]) * k, y(c) + (y(middle) - y(c)) * k, c[1] + (z - c[1]) * k, 0, 1, 0, 0, 0, 10, plainly);
      lay([below(arm.b, 0), below(arm.a, 0), below(arm.a, k), below(arm.b, k)], true);
    }
    // A small wall where it has a step: else one would look through below the higher part. The material lifts concrete by 2 cm less.
    for (const { c, turn, low } of near && lift > 0.02 ? stepsOf(x, z, edges, y, ground) : []) {
      const l = Math.hypot(c[0] - x, c[1] - z), nx = (turn * (z - c[1])) / l, nz = (turn * (c[0] - x)) / l, foot = low - ground(...c) < 0.05 ? 0.6 : 0.05, high = y(c) + 0.032 - low + foot;
      const at = (d, y, up) => put(x + (c[0] - x) * d, y, z + (c[1] - z) * d, nx, 0, nz, up, l * d, high, SURFACE.concrete << 8);
      const drop = y(c) - low;
      if (walls && drop > 1) walls.push(x + (c[0] - x) / drop, z + (c[1] - z) / drop, ...c, low - foot, y(c) + RAIL[0]); // from where it is a metre high nobody gets over it
      const ring = [at(0, y(middle) + 0.032, high), at(1, low - foot, 0), at(1, y(c) + 0.032, high)];
      if (foot > 0.5) ring.splice(1, 0, at(0, y(middle) - foot, 0)); // it stands in the ground, which may be lower in between
      lay(turn > 0 ? ring : ring.reverse(), true);
    }
    // Along its rim a rail, or on the ground a pavement
    if (lift > 0.06) bear(x, z, arms, edges, rims, y, lift, raised, new Set(arms.map((arm) => arm.e)));
    if (near) crossing(node, arms, edges, rims, true);
  }

  // How high a junction is. Each road has its own height where it ends, and between them the surface rises and falls. lift: how high it gets above the ground,
  // y and over: how high the middle or a corner is, and how high above the ground, raised: is a rim, see rimsOf(), above the ground?
  function levelOf(arms) {
    const { e, end } = arms[0], [x, z] = middleOf(arms), up = e.lift ? e.lift[end ? e.n - 1 : 0] : 0;
    const ends = new Map(arms.flatMap((arm) => [arm.a, arm.b].map((c) => [c, arm.h > 0.02 ? ground(arm.x, arm.z) + arm.h : ground(...c)])));
    const level = up > 0.02 ? ground(x, z) + up : null, y = (c) => ends.get(c) ?? level ?? ground(...c), over = (c) => y(c) - ground(...c);
    return { lift: Math.max(up, ...arms.map((arm) => arm.h)), y, over, raised: ({ edge: { p, q } }) => Math.max(over(p), over(q)) > 0.06 };
  }

  // The outside of a very sharp bend, see sliceOf(). The rail of a raised footpath goes round it, see raise()
  function slice(line, half, bend, height, code) {
    const { x, z, h, s, left } = line, { i, side, ux, uz, rim } = sliceOf(line, half, bend), mx = -left[i * 2 + 1], mz = left[i * 2], walk = code >> 8 !== SURFACE.road && h[i] >= 0.05;
    const at = (px, pz) => {
      const dx = px - x[i], dz = pz - z[i], y = height(i, px, pz);
      if (code >> 8 === SURFACE.road) return put(px, y, pz, 0, 1, 0, px, pz, 0, SURFACE.junction << 8); // without lines
      return put(px, y, pz, 0, 1, 0, dz * mx - dx * mz, s[i] + dx * mx + dz * mz, half, code);
    };
    const middle = at(x[i], z[i]), corners = rim.map((c) => at(...c));
    for (let j = 1; j < 5; j++) {
      const piece = side > 0 ? [middle, corners[j - 1], corners[j]] : [middle, corners[j], corners[j - 1]];
      if (near) lay(piece, h[i] >= 0.02, walk);
      else mesh.tri(...piece);
    }
    if (!near || h[i] < 0.05 || walk) return;
    const bx = ux + bend.way[0], bz = uz + bend.way[1], b = half / (Math.hypot(bx, bz) || 1), y = height(i, x[i], z[i]);
    lifts.push(ox + x[i], oz + z[i], y, ox + x[i] + bx * b, oz + z[i] + bz * b, y, half * 0.9, 0, 0);
  }

  // One triangle of a junction or of such a slice, as a shape for the pavements
  function triangle(x, z, p, q) {
    laid.next.set([x, z, p[0], p[1], q[0], q[1], q[0], q[1]]);
    laid.add();
  }

  // All of a junction that lies about as high as the ground, as shapes for the pavements, and those that lead around its corners. Where a parking lane comes
  // out of a house they go on, as if it was not there, see housed()
  function crossing(node, arms, edges, rims, own) {
    const middle = middleOf(arms), [x, z] = middle, open = arms.filter((arm) => !housed(arm.e)), { lift, over, raised } = levelOf(arms);
    if (open.length > 1 && open.length < arms.length) {
      arms = open;
      edges = surfaceOf(x, z, arms);
      rims = null;
    }
    for (const { p, q } of edges) if (lift < TOUCH || (over(p) + over(q) + over(middle)) / 3 < TOUCH) triangle(x, z, p, q);
    rims ??= rimsOf(x, z, arms, edges);
    corners(node, arms, lift > 0.06 ? rims.filter((rim) => !raised(rim)) : rims, own);
  }

  // The pavements at the corners of a junction on the ground, between each road and the next one. own: does this tile draw them?
  function corners(node, arms, rims, own) {
    const at = (arm, side) => arm.end * 2 + (side > 0 === !arm.end ? 1 : 0); // which corner of its road that is. side: -1 the corner a of the arm, 1 its corner b
    const go = (arm, side, metres) => {
      if (!further.has(arm.e)) further.set(arm.e, []);
      further.get(arm.e)[at(arm, side)] = metres;
    };
    // Where only one of two neighbours has a pavement, that one goes straight on to the other road
    for (let i = 0; i < arms.length && arms.length > 1; i++) {
      const m = arms[i], n = arms[(i + 1) % arms.length], one = m.w2 > 1;
      if (one === n.w > 1) continue;
      const metres = one ? toRoad(m, 1, n.a, n.out) : toRoad(n, -1, m.b, m.out);
      if (metres > REACH) go(one ? m : n, one ? 1 : -1, metres);
    }
    for (let k = 0; k < rims.length; k++) {
      const { edge: { p, q, between: [m, n] }, from, to, out, start, stop } = rims[k];
      // Then only a kerb goes on around the corner. If it never gets to the other road, it gets narrow on the way
      const paved = m.w2 > 1 ? n.w > 1 || !(further.get(m.e)?.[at(m, 1)] > 0) : n.w > 1 && !(further.get(n.e)?.[at(n, -1)] > 0);
      if (!paved && !(Math.max(m.w2, n.w) > (plain ? 0.4 : 0))) continue;
      const width = (w) => (paved ? Math.max(w, 0.4) : w > 1 || w < 0.35 ? 0.35 : w), wp = width(m.w2), wq = width(n.w), l = hypot(q[0] - p[0], q[1] - p[1]);
      const w0 = p === m.b ? wp : (wp + wq) / 2, w1 = q === n.a ? wq : (wp + wq) / 2; // how wide it is at p and at q
      const on = [from === 0 && p === m.b && m.w2 > 0 && (paved || m.w2 < 1), to === 1 && q === n.a && n.w > 0 && (paved || n.w < 1)];
      const cuts = bendsOf(p[0], p[1], q[0], q[1], from, to, paved ? [from, (from + to) / 2, to] : [from, to]).sort((s, t) => s - t), { places } = laid;
      const strip = { e: { cls: ROAD.service, a: node, b: k, n: 0, pts: p }, side: -1, rank: paved ? 1 : 0, kind: (paved ? SURFACE.pavement : SURFACE.kerb) << 8, hidden: plain && !paved, on, own, first: places.n, n: cuts.length };
      strips.push(strip);
      for (const t of cuts) {
        const way = t === from ? start : t === to ? stop : out, w = w0 + (w1 - w0) * t, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t;
        places.room(PLACE);
        places.a.set([x, z, 0, t * l, x + way[0] * w, z + way[1] * w, w, t * l, w, out[0], out[1], 0], places.n);
        places.n += PLACE;
      }
      if (on[0]) go(m, 1, strip);
      if (on[1]) go(n, -1, strip);
    }
  }

  // How far the pavement of an arm goes on beyond the end of its road until its outer edge gets to the next road. side: -1 at its corner a, 1 at its corner b.
  // d, way: the corner of the next road, and the direction in which that leads away. 0: never, or it is too far away
  function toRoad({ out: [ox, oz], a, b, w, w2 }, side, d, way) {
    const c = side < 0 ? a : b, wide = side < 0 ? w : w2, px = c[0] - oz * side * wide, pz = c[1] + ox * side * wide; // the outer edge begins there
    let best = 0;
    for (const [[x, z], [vx, vz], long] of [[c, [d[0] - c[0], d[1] - c[1]], 1], [d, way, Infinity]]) { // along the junction to the next road, and along that
      const cross = ox * vz - oz * vx, t = ((x - px) * oz - (z - pz) * ox) / cross, metres = ((z - pz) * vx - (x - px) * vz) / cross;
      if (Math.abs(cross) > 0.05 && t > -0.01 && t <= long && metres > 0 && metres < FAR && (!best || metres < best)) best = metres;
    }
    return best && best + 0.1;
  }

  // What carries a raised junction: rails at its rim and the underside.
  function bear(x, z, arms, edges, rims, y, lift, raised, here) {
    const high = lift > SOLID[0], thick = THICK[0], known = new Map();
    if (high) {
      const under = (c) => known.get(c) ?? known.set(c, put(c[0], y(c) - thick, c[1], 0, -1, 0, c[0] - x, c[1] - z, 5, SURFACE.concrete << 8)).get(c), middle = under([x, z]);
      for (const { p, q } of edges) mesh.tri(middle, under(p), under(q));
    }
    for (const { edge: { p, q }, from, to, out, start, stop } of rims.filter(raised)) {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const place = (t, [dx, dz]) => {
        const px = p[0] + (q[0] - p[0]) * t, pz = p[1] + (q[1] - p[1]) * t, h = y(p) + (y(q) - y(p)) * t, g = ground(px, pz);
        return { t, px, pz, dx, dz, h, g, down: high ? h - thick : g - 0.4 };
      };
      const ends = [place(from, start), place(to, stop)], [first, last] = ends.map(({ h, g }) => Math.max(0.02, Math.min(RAIL[0], (h - g) * 1.6 + 0.12)));
      const most = Math.min(first, last) + (to - from) * l * 0.3; // at the foot of a ramp a short rail would be a spike
      // What is in its way there
      const open = (t) => {
        const { px, pz, h, g } = place(t, out);
        return gate(px + out[0] * 0.3, pz + out[1] * 0.3, h - g, here, px, pz, h);
      };
      const pieces = near ? runs(open, from, to, Math.ceil((to - from) * l), 0.03 / l) : [[to, 0]]; // up to where, and what is in its way
      let a = ends[0];
      for (const [t, way] of pieces) {
        const b = t === to ? ends[1] : place(t, out), closed = way % 3 === 0;
        const ups = [a, b].map((c, k) => {
          const up = Math.min(first, most) + ((Math.min(last, most) - Math.min(first, most)) * (c.t - from)) / (to - from), m = way === 3 && place(a.t + (b.t - a.t) * (k ? 0.96 : 0.04), out);
          return !closed ? LOW[way] : m ? Math.max(LOW[1], Math.min(up, (lidOver(m.px, m.pz, m.px + out[0] * 0.3, m.pz + out[1] * 0.3, m.h, here, 0, 0, footways) ?? up) - 0.05)) : up;
        });
        const wide = way === 2 ? 0.3 : deep, [u, v] = [a, b].map((c, k) => parapet(c.px, c.pz, c.px + c.dx * wide, c.pz + c.dz * wide, ...out, c.h, ups[k], c.down, c.t * l));
        for (const k of way === 2 ? slit : faces) mesh.quad(u + k, u + k + 1, v + k + 1, v + k);
        if (deep && high) { // the underside of the junction ends at the edge of its floor, and the rail stands beyond that. From below one would look into it, and through it at the sky
          const low = (c, out) => put(c.px + c.dx * out, c.down - (out < 0 ? 0.002 : 0), c.pz + c.dz * out, 0, -1, 0, out, c.t * l, 5, SURFACE.concrete << 8);
          mesh.quad(low(a, -0.05), low(a, deep), low(b, deep), low(b, -0.05)); // a little further in than the edge, and below the other one: light would shine through between them
        }
        if (walls && closed) rails.push([walls.length, here]), walls.push(a.px, a.pz, b.px, b.pz, Math.min(a.down, b.down), Math.max(a.h + ups[0], b.h + ups[1]) + (way || Math.max(...ups) === RAIL[0] ? MORE : 0));
        if (walls && way === 2) ledge([a.px, a.pz, a.h], [b.px, b.pz, b.h], [out[0] * 0.3, out[1] * 0.3], [out[0] * 0.3, out[1] * 0.3], a.h - a.g, here);
        for (const [c, up, dir] of closed && deep ? [[a, ups[0], -1], [b, ups[1], 1]] : []) { // where it ends beside an opening
          if (!ends.includes(c)) stump(c.px, c.pz, c.px + c.dx * deep, c.pz + c.dz * deep, ((q[0] - p[0]) / l) * dir, ((q[1] - p[1]) / l) * dir, c.h - 0.05, c.h + up, c.t * l);
        }
        a = b;
      }
    }
  }

  // The rail of a raised road at one place: x, z its inside, ex, ez its outside, nx, nz away from the road, y: the height of the floor, up: how
  // high it stands above that, down: the height where the edge below it ends, foot: so far its inside goes down below the floor. The corners of its outside, its top
  // and its inside come one after the other.
  function parapet(x, z, ex, ez, nx, nz, y, up, down, along, foot = 0.02) {
    const code = SURFACE.concrete << 8;
    const v = put(ex, down, ez, nx, 0, nz, 0, along, y - down, code);
    put(ex, y + up, ez, nx, 0, nz, y + up - down, along, y - down, code);
    put(ex, y + up, ez, 0, 1, 0, 0, along, 0, code);
    put(x, y + up, z, 0, 1, 0, 0.3, along, 0, code);
    put(x, y + up, z, -nx, 0, -nz, up, along, 0, code);
    put(x, y - foot, z, -nx, 0, -nz, 0.02 - foot, along, 0, code);
    return v;
  }

  // The end of such a rail where nothing hides it, else one would look into it. dx, dz: the way it faces, low and top: from which height to which one sees it
  function stump(x, z, ex, ez, dx, dz, low, top, along) {
    const code = SURFACE.concrete << 8, up = top - low;
    const v = put(ex, low, ez, dx, 0, dz, 0, along, up, code);
    put(ex, top, ez, dx, 0, dz, up, along, up, code);
    put(x, top, z, dx, 0, dz, up, along + 0.3, up, code);
    put(x, low, z, dx, 0, dz, 0, along + 0.3, up, code);
    if ((ez - z) * dx > (ex - x) * dz) mesh.quad(v + 3, v + 2, v + 1, v); // its outside is on the left for somebody who stands in front of it
    else mesh.quad(v, v + 1, v + 2, v + 3);
  }

  // The rail of a raised way goes on as the next piece of it or as the one of the next footpath, and both pieces end along the same line. Of each end one sees what the other one
  // does not hide: at the inside of a corner stairs go down at one place, so behind it the rail is lower. A rail may end beside an opening. And paths and stairs are not equally
  // wide, so one of them stands a little further out. a, b: both ends, see raise(). top: how high it is, rail: or is it only the edge in an opening? hand: on which side of the way out
  // of a it stands, -1 left or 1 right. bare: beside that nothing is drawn, not below the floor either
  function seam(a, b, hand, bare = false) {
    const l = Math.hypot(a.ex - a.ix, a.ez - a.iz), nx = (a.ex - a.ix) / l, nz = (a.ez - a.iz) / l, [from, to] = [[b.ix, b.iz], [b.ex, b.ez]].map(([x, z]) => (x - a.ix) * nx + (z - a.iz) * nz);
    if (Math.abs((b.ix - a.ix) * nz - (b.iz - a.iz) * nx) > 0.02) return; // not along the same line
    const show = (end, p, q, low) => {
      const way = end === a ? hand : -hand; // straight over that line
      if (q - p > 0.005 && end.top - low > 0.005) stump(a.ix + nx * p, a.iz + nz * p, a.ix + nx * q, a.iz + nz * q, nz * way, -nx * way, low, end.top, end.s);
    };
    const [high, less] = a.top > b.top ? [a, b] : [b, a];
    show(high, Math.max(0, from), Math.min(l, to), high.rail === less.rail ? less.top : bare ? Math.min(a.down, b.down) - 0.004 : Math.min(a.y, b.y) - 0.05); // the edge in an opening may be a little lower than the floor, see LOW
    show(a, 0, Math.min(l, from), a.down);
    show(a, Math.max(0, to), l, a.down);
    show(b, from, Math.min(0, to), b.down);
    show(b, Math.max(l, from), to, b.down);
  }

  // ---------- pavements ----------

  if (near) {
    // Close to the border the roads of the neighbours lie in the way too
    const far = new Map();
    for (const e of tile.beyond?.roads ?? []) {
      const line = e.cls <= ROAD.service && lineOf(e);
      if (!line) continue;
      asphalt(e, line);
      stripsOf(e, line, false);
      for (const end of [0, 1]) if ((end ? e.tb : e.ta) > 0) arrive(e, line, end, end ? e.b : e.a, false, far);
    }
    loosely(far);
    for (const [node, arms] of far) {
      const [x, z] = middleOf(arms);
      if (x > -40 && z > -40 && x < 1040 && z < 1040) crossing(node, arms, surfaceOf(x, z, arms), null, false);
    }
    for (const strip of strips) if (strip.e.n) reach(strip);
    stripes([...tile.roads, ...(tile.beyond?.roads ?? [])]);
    mesh.idx = flat;
    for (const site of measured) {
      const [x, z] = site.around, tools = { put, lay, mesh, ground, laid, pavements, fold: (ax, az, bx, bz) => bendsOf(ax, az, bx, bz, 0, 1, []), over: ATOP, made: SURFACE.made, zebra: SURFACE.zebra, kerb: SURFACE.kerb, plain };
      layCrossing(tools, site, ox, oz, x >= ox && z >= oz && x < ox + 1000 && z < oz + 1000);
    }
    for (const strip of strips) {
      strip.pieces = [];
      for (let i = 1; i < strip.n; i++) strip.pieces.push(laid.piece(strip, i));
    }
    // Also those of a ramp are on the ground: over the stairs and in the rooms of a station they are cut out like all others, see cut.js.
    mesh.idx = flat;
    for (const zebra of zebras) cross(zebra);
    for (const strip of strips) if (strip.own && !strip.hidden) Object.assign(strip, laid.left(strip));
    for (const strip of strips) {
      if (!strip.own) continue;
      for (const ring of strip.gaps ?? laid.gaps(strip)) close(ring);
      if (!strip.hidden) pave(strip);
    }
  }

  // All of a road that lies about as high as the ground, as shapes for the pavements. It is straight where only the ground has a fold
  function asphalt(e, line) {
    if (housed(e)) return;
    const { x, z, h, n, left, right, fold, more } = line, half = e.width / 2, { next } = laid;
    for (let i = 1, j = 0; i < n; i++) {
      if (fold[i]) continue;
      if (h[i] < TOUCH || h[j] < TOUCH) {
        const t = (TOUCH - h[j]) / (h[i] - h[j]), from = h[j] > TOUCH ? t : 0, to = h[i] > TOUCH ? t : 1; // of a ramp only the lower part
        for (let k = 0; k < 4; k++) {
          const side = k < 2 ? 0 : 1, dir = side ? right : left, s = k === 0 || k === 3 ? from : to, u = j * 2, v = i * 2;
          const du = half + (more ? more[u + side] : 0), dv = half + (more ? more[v + side] : 0);
          next[k * 2] = (x[j] + dir[u] * du) * (1 - s) + (x[i] + dir[v] * dv) * s;
          next[k * 2 + 1] = (z[j] + dir[u + 1] * du) * (1 - s) + (z[i] + dir[v + 1] * dv) * s;
        }
        if (laid.tip(x[i] - x[j], z[i] - z[j]) >= 0) laid.add(e, i);
      }
      j = i;
    }
    for (const bend of meets.get(e)?.sharp ?? []) {
      const { i, side, rim } = sliceOf(line, half, bend);
      if (h[i] < TOUCH) for (let k = 1; k < 5; k++) triangle(x[i], z[i], ...(side > 0 ? [rim[k], rim[k - 1]] : [rim[k - 1], rim[k]]));
    }
  }

  // The zebra crossings as shapes for the kerbs: where people cross there is none in the middle of a street. The map often makes one crossing of two pieces.
  // So only where nothing goes on it ends, and one steps up.
  function stripes(roads) {
    const all = roads.filter((e) => e.flags & ZEBRA && !e.lift && !e.measured);
    for (const e of all) for (const i of [0, e.n - 1]) tipsOf(e, i).push({ e, i });
    for (const e of all) for (let i = 1; i < e.n; i++) {
      const [ax, az, bx, bz] = e.pts.slice(i * 2 - 2, i * 2 + 2), l = hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, half = e.width / 2;
      const from = i === 1 && tipsOf(e, 0).length === 1 ? ENTRY : 0, to = l - (i === e.n - 1 && tipsOf(e, i).length === 1 ? ENTRY : 0);
      if (!(to > from)) continue;
      laid.next.set([[from, 1], [to, 1], [to, -1], [from, -1]].flatMap(([d, side]) => [ax + dx * d + dz * half * side, az + dz * d - dx * half * side]));
      laid.add(e, -1);
    }
  }

  // The ends of all zebra crossings at the place where e has its first point (i = 0) or its last one
  function tipsOf({ pts }, i) {
    const key = `${Math.round(pts[i * 2] * 10)} ${Math.round(pts[i * 2 + 1] * 10)}`;
    return tips.get(key) ?? tips.set(key, []).get(key);
  }

  // Where another piece of the same crossing goes on both end on the line between them, like the two sides of a bend, or a wedge would stay open there. Gives that piece
  function join(e, { left, right, n }, i) {
    const list = tipsOf(e, i), other = list.length === 2 && list.find((tip) => tip.e !== e), k = i ? n * 2 - 2 : 0;
    if (!other) return null;
    const way = ({ pts }, i) => { // that leads to this place
      const j = i ? i - 1 : 1, dx = pts[i * 2] - pts[j * 2], dz = pts[i * 2 + 1] - pts[j * 2 + 1], l = hypot(dx, dz) || 1;
      return [dx / l, dz / l];
    };
    const [ux, uz] = way(e, i), [vx, vz] = way(other.e, other.i), bx = uz - vz, bz = vx - ux; // b: along that line
    if (ux * vx + uz * vz > -SAME) return null;
    for (const dir of [left, right]) {
      const much = 1 / (bx * dir[k] + bz * dir[k + 1]), on = OVERLAP / (e.width / 2);
      dir[k] = bx * much + ux * on;
      dir[k + 1] = bz * much + uz * on;
    }
    return other.e;
  }

  // A zebra crossing. The map leads it from the middle of one pavement to that of the other one, but its stripes lie only on the street, up to its edge. Before
  // and behind that, and between the two halves of a street, the footpath goes on. Not where the file of the station lays the ground, see `yellow` and `stones` in shared/stations.js.
  function cross({ e, line, order }) {
    const { x, z, s, n, left, right, fold } = line, half = e.width / 2, long = s[n - 1], code = Math.min(e.cls, 15) | (Math.min(e.lanes, 7) << 4) | (e.flags & ONEWAY ? 128 : 0);
    const place = (d, o = 0) => { // so far along it, and so far beside its middle: below 0 to the left
      const dir = o < 0 ? left : right;
      let i = 1;
      while (i < n - 1 && s[i] < d) i++;
      i += (d - s[i]) / (s[i] - s[i - 1]);
      return [mid(x, i) + mid(dir, i, 2) * Math.abs(o), mid(z, i) + mid(dir, i, 2, 1) * Math.abs(o)];
    };
    const before = join(e, line, 0), after = join(e, line, e.n - 1), what = (d, o) => laid.street(...place(d, o), e, before, after), parts = [];
    for (const [to, kind] of runs(what, 0, long, Math.ceil(long / 0.5), 0.02)) {
      const last = parts[parts.length - 1], from = last ? last.to : 0;
      if (last && to - from < LITTLE && to < long) last.to = to; // a gap between two lanes
      else if (last?.kind === kind) last.to = to;
      else parts.push({ to, kind });
    }
    // Where a part ends at a side: the edge of the street may lead slanted across the crossing. null: not near the place where it ends in the middle
    const side = ({ to, kind }, o) => {
      const way = what(to, o) === kind ? 1 : -1, most = Math.min(e.width, way > 0 ? long - to : to);
      const d = most > 0.05 ? runs((d) => (what(to + d * way, o) === kind) === (way > 0), 0, most, Math.ceil(most / 0.3), 0.02)[0][0] : most;
      return d < most ? to + d * way : null;
    };
    let from = [0, 0];
    for (const [i, part] of parts.entries()) {
      const { to: end, kind } = part, found = i < parts.length - 1 ? [side(part, -half), side(part, half)] : [end, end], striped = kind === 1;
      const to = found.map((d, k) => d ?? Math.max(0, Math.min(long, 2 * end - (found[1 - k] ?? end)))); // as far on the other way as at the other side
      if (striped || (!kind && !e.laid)) { // the footpath goes on below the edge of the street, which is higher
        const a = from.map((d) => (striped ? d : Math.max(0, d - UNDER))), b = to.map((d) => (striped ? d : Math.min(long, d + UNDER))), w = [b[0] - a[0], b[1] - a[1]];
        const share = w[0] / (w[0] - w[1]), tip = [a[0] + (a[1] - a[0]) * share, half * (2 * share - 1)]; // where its two ends meet, if one of its sides is gone
        const chain = (k) => (w[k] > 0 ? [a[k], ...s.filter((d, j) => !fold[j] && d > a[k] + 0.05 && d < b[k] - 0.05), b[k]].map((d) => [d, k ? half : -half]) : [tip]);
        const at = ([d, o]) => {
          const [px, pz] = place(d, o);
          return put(px, ground(px, pz) + order + (striped ? ATOP : 0), pz, 0, 1, 0, o, d, half, code | ((striped ? SURFACE.zebra : SURFACE.path) << 8));
        };
        const [p, q] = [chain(0), chain(1)];
        if (w[0] > 0 || w[1] > 0) for (let i = 1, j = 1, u = at(p[0]), v = at(q[0]); i < p.length || j < q.length;) {
          const l = j === q.length || (i < p.length && p[i][0] <= q[j][0]), r = i === p.length || (j < q.length && q[j][0] <= p[i][0]); // which side goes on, or both
          const c = l ? at(p[i++]) : u, d = r ? at(q[j++]) : v;
          lay(l && r ? [u, v, d, c] : l ? [u, v, c] : [u, v, d]);
          [u, v] = [c, d];
        }
      }
      from = to;
    }
    for (const bend of meets.get(e)?.sharp ?? []) {
      const striped = what(s[bend.i]) === 1;
      if (striped || !e.laid) slice(line, half, bend, (i, px, pz) => ground(px, pz) + order + (striped ? ATOP : 0), code | ((striped ? SURFACE.zebra : SURFACE.path) << 8));
    }
  }

  // The strips at both sides of a road: a pavement beside town roads, a kerb beside small streets. own: does this tile draw them?
  function stripsOf(e, line, own) {
    if (e.flags & (COVERED | AISLE)) return;
    const { x, z, h, s, n, left, right, fold, next } = line, half = e.width / 2, { places } = laid;
    // Does the road that this one goes on as have a pavement on that side, too, and as wide? For a junction see reach()
    const followed = (k, end, w) => {
      const other = next[k][end];
      if (!other || other.flags & (COVERED | AISLE)) return false;
      const same = meets.get(other)[end ? 'before' : 'after'] === e; // does it lead in the same direction?
      return wideAt(other, same === (k === 1) ? 1 : -1) >= w;
    };
    for (let k = 0; k < 2; k++) {
      const side = k ? 1 : -1, w = wideAt(e, side), dir = k ? right : left;
      if (!w || (plain && w < 0.4)) continue;
      const first = places.n, strip = { e, side, rank: w, kind: (w > 1 ? SURFACE.pavement : SURFACE.kerb) << 8, hidden: plain && w < 1, on: [followed(k, 0, w), followed(k, 1, w)], own, first, n: 0 };
      strips.push(strip);
      for (let i = 0; i < n; i++) {
        if (fold[i]) continue;
        const d = half + extra(line, i, k), nx = dir[i * 2], nz = dir[i * 2 + 1];
        newest[0] = x[i] + nx * (d - 0.02);
        newest[1] = z[i] + nz * (d - 0.02);
        newest[2] = 0;
        newest[4] = x[i] + nx * (d + w);
        newest[5] = z[i] + nz * (d + w);
        newest[6] = newest[8] = w;
        newest[3] = newest[7] = s[i];
        newest[9] = nx;
        newest[10] = nz;
        newest[11] = e.bare & (s[i] * 2 < s[n - 1] ? 1 : 2) ? Math.max(h[i], 2 * LEVEL) : h[i]; // it came down in the open, see ends.js: no pavement for its last half metre
        if (i) between(places.n - PLACE);
        places.room(PLACE);
        places.a.set(newest, places.n);
        places.n += PLACE;
      }
      strip.n = (places.n - first) / PLACE;
    }
  }

  // Adds what a strip needs between its last place, at `last` in the list, and the newest one: a place where a ramp gets too high, and those where the ground
  // has a fold below the middle of the strip, but not if the strip is off the ground by less than BEND without them
  function between(last) {
    const { places } = laid, from = places.a[last + 11], to = newest[11];
    if (from >= LEVEL && to >= LEVEL) return;
    const at = (t, k) => places.a[last + k] + (newest[k] - places.a[last + k]) * t, foot = from > LEVEL !== to > LEVEL ? (LEVEL - from) / (to - from) : 0;
    const ax = (at(0, 0) + at(0, 4)) / 2, az = (at(0, 1) + at(0, 5)) / 2, bx = (at(1, 0) + at(1, 4)) / 2, bz = (at(1, 1) + at(1, 5)) / 2, cuts = bendsOf(ax, az, bx, bz, 0, 1, foot ? [foot] : []);
    if (!cuts.length) return;
    cuts.push(0, 1);
    cuts.sort((p, q) => p - q);
    const near = 0.05 / hypot(bx - ax, bz - az), up = cuts.map((t) => [0, 4].map((k) => ground(at(t, k), at(t, k + 1)))); // at the street and behind
    for (let k = 1, was = 0; k < cuts.length - 1; k++) {
      const t = cuts[k];
      let even = t !== foot;
      for (let q = was + 1; even && q <= k; q++) {
        const share = (cuts[q] - cuts[was]) / (cuts[k + 1] - cuts[was]);
        even = up[q].every((y, m) => Math.abs(up[was][m] + (up[k + 1][m] - up[was][m]) * share - y) < BEND);
      }
      if (even || t - cuts[was] < near || 1 - t < near) continue;
      places.room(PLACE);
      for (let m = 0; m < PLACE; m++) places.a[places.n + m] = at(t, m);
      places.n += PLACE;
      was = k;
    }
  }

  // At a junction a pavement goes a little further than its road, or as far as `further` says, or the one around the corner goes on there, on the same line
  function reach(strip) {
    const { e, side, on, first, n } = strip, a = laid.places.a;
    for (let end = 0; end < 2; end++) {
      if (!((end ? e.tb : e.ta) > 0)) continue;
      const more = further.get(e)?.[end * 2 + (side > 0 ? 1 : 0)] ?? REACH, metres = more.on ? 0 : more, k = first + (end ? n - 1 : 0) * PLACE, way = end ? metres : -metres;
      const dx = a[k + 10] * side * way, dz = -a[k + 9] * side * way; // square to the way out
      for (const m of [k, k + 4]) {
        a[m] += dx;
        a[m + 1] += dz;
        a[m + 3] += way;
      }
      on[end] = more.on ? more : false;
      if (!more.on) continue;
      const last = side > 0 === !end ? 0 : 1, m = more.first + (last ? more.n - 1 : 0) * PLACE;
      more.on[last] = strip;
      if (!dented(k, last ? m - PLACE : m + PLACE)) for (const c of [0, 1, 4, 5]) a[m + c] = a[k + c];
    }
  }

  // Would a piece between the places k and m have a dent, because the corner behind at k lies below the line from the street at k to the corner behind at m?
  // Then the one around the corner keeps its own line, and what of it lies on the other pavement is cut off.
  function dented(k, m) {
    const { a } = laid.places, x = a[k], z = a[k + 1], ux = a[m] - x, uz = a[m + 1] - z, px = a[k + 4] - x, pz = a[k + 5] - z, qx = a[m + 4] - x, qz = a[m + 5] - z;
    return (qx * pz - qz * px) * (qx * uz - qz * ux) > 0 && px * ux + pz * uz < ux * ux + uz * uz; // further on than m it only gets a tip, see tip()
  }

  // Does the pavement go on over the whole width at the place k of a strip? The next piece is number i of this strip or of another one
  function covered(k, { rests, pieces }, i) {
    if (!rests[i] && !laid.folded(pieces[i])) return true;
    const { a } = laid.places, x = a[k], z = a[k + 1], dx = a[k + 4] - x, dz = a[k + 5] - z, l = hypot(dx, dz);
    const there = (p) => Math.abs((p[0] - x) * dz - (p[1] - z) * dx) < 0.05 * l; // is this corner on the line across the strip?
    let open = l - 0.1;
    for (const ring of rests[i] ?? [laid.ring(pieces[i])]) for (let m = 0; m < ring.length; m++) {
      const p = ring[m], q = ring[(m + 1) % ring.length];
      if (p[5] !== EDGE.step && there(p) && there(q)) open -= hypot(q[0] - p[0], q[1] - p[1]);
    }
    return open <= 0;
  }

  // The same at an end of a strip, 0 its start or 1 its end. on: the strip that goes on there, if it is known, else true or false. Those that are not `own`
  // are in the neighbour's tile
  function goesOnAt(strip, end) {
    const other = strip.on[end];
    if (!other?.on || !other.own) return !!other;
    return !other.hidden && covered(strip.first + (end ? strip.n - 1 : 0) * PLACE, other, other.on[0] === strip ? 0 : other.pieces.length - 1);
  }

  // Draws what is left of a strip
  function pave(strip) {
    const { side, first, pieces, kind, rests } = strip, { places } = laid;
    // A part between two places. It shares its corners with the part before, if that ends there
    let v = -1, was = -1;
    const part = (from, to) => {
      const a = places.a, shared = was === from || (was >= 0 && a[was] === a[from] && a[was + 1] === a[from + 1] && a[was + 4] === a[from + 4] && a[was + 5] === a[from + 5]);
      const u = shared ? v : kerbstone(from, kind);
      v = kerbstone(to, kind);
      was = to;
      for (let f = 0; f < (plain ? 4 : 6); f += 2) { // the step up, the top, the step down behind it
        if (side > 0) mesh.quad(u + f, u + f + 1, v + f + 1, v + f);
        else mesh.quad(u + f + 1, u + f, v + f, v + f + 1);
      }
      pavements.push(a[from], a[from + 1], a[from + 4], a[from + 5], a[to + 4], a[to + 5], a[to], a[to + 1]);
    };
    // The side of the pavement at a place where it stops. last: it goes on before that, else behind
    const stop = (k, last) => {
      const a = places.a, street = [a[k], a[k + 1], a[k + 2], a[k + 3], a[k + 8]], behind = [a[k + 4], a[k + 5], a[k + 6], a[k + 7], a[k + 8]];
      if (side > 0 === last) lid(street, behind);
      else lid(behind, street);
    };
    // A new place, with a corner at the street and one behind. i: it may be this place of the strip. nx, nz: else the way out
    const place = (p, q, i, nx, nz) => {
      const k = first + i * PLACE, m = places.n, there = places.a[k] === p[0] && places.a[k + 1] === p[1];
      places.room(PLACE);
      places.a.set([p[0], p[1], p[2], p[3], q[0], q[1], q[2], q[3], p[4], there ? places.a[k + 9] : nx, there ? places.a[k + 10] : nz, 0], m);
      places.n += PLACE;
      return m;
    };
    for (let i = 0; i < pieces.length; i++) {
      if (rests[i]?.length === 0) continue;
      const from = first + i * PLACE, before = i ? covered(from, strip, i - 1) : goesOnAt(strip, 0), after = i + 1 < pieces.length ? covered(from + PLACE, strip, i + 1) : goesOnAt(strip, 1);
      if (!rests[i] && !laid.folded(pieces[i])) {
        part(from, from + PLACE);
        if (!before) stop(from, false);
        if (!after) stop(from + PLACE, true);
        continue;
      }
      // Does the pavement stop at this edge? Where it was cut it gets a side in any case: if more of it follows, nobody sees that
      const stops = (edge) => edge === EDGE.step || edge === EDGE.inside || (edge === EDGE.start && !before) || (edge === EDGE.end && !after);
      for (const ring of rests[i] ?? [laid.ring(pieces[i])]) {
        const k = ring.length === 4 ? ring.findIndex((p, m) => p[5] === EDGE.step && ring[(m + 2) % 4][5] === EDGE.back) : -1;
        if (k < 0) {
          slab(ring, stops, kind);
          continue;
        }
        // It still goes from one place of the street to another one: from a to b, and behind that from d to c
        const a = ring[k], b = ring[(k + 1) % 4], c = ring[(k + 2) % 4], d = ring[(k + 3) % 4], l = hypot(b[0] - a[0], b[1] - a[1]), nx = (a[1] - b[1]) / l, nz = (b[0] - a[0]) / l;
        const p = place(a, d, side > 0 ? i : i + 1, nx, nz), q = place(b, c, side > 0 ? i + 1 : i, nx, nz);
        if (side > 0) part(p, q);
        else part(q, p);
        if (stops(b[5])) lid(b, c);
        if (stops(d[5])) lid(d, a);
      }
    }
  }

  // The pavement or the kerb at one place, see PLACE
  function kerbstone(k, kind) {
    const a = laid.places.a, ax = a[k], az = a[k + 1], sa = a[k + 3], bx = a[k + 4], bz = a[k + 5], sb = a[k + 7], w = a[k + 8], nx = -a[k + 9], nz = -a[k + 10], ya = ground(ax, az), yb = ground(bx, bz);
    const v = put(ax, ya - 0.05, az, nx, 0.3, nz, 0, sa, w, SURFACE.kerb << 8);
    put(ax, ya + KERB, az, nx, 0.3, nz, 0.1, sa, w, SURFACE.kerb << 8);
    put(ax, ya + KERB, az, 0, 1, 0, a[k + 2], sa, w, kind);
    put(bx, yb + KERB, bz, 0, 1, 0, a[k + 6], sb, w, kind);
    if (plain) return v;
    // Black and white is only the side to the road. The material paints a kerb like that where the pavement is wider than 1 m.
    const back = Math.min(w, 1);
    put(bx, yb + KERB, bz, -nx, 0.2, -nz, 0, sb, back, SURFACE.kerb << 8);
    put(bx, yb - 0.2, bz, -nx, 0.2, -nz, 0.1, sb, back, SURFACE.kerb << 8);
    return v;
  }

  // Another part of a pavement, of any form, see pavements.js. stops: see pave()
  function slab(ring, stops, kind) {
    const n = ring.length, v = mesh.count;
    for (const p of ring) put(p[0], ground(p[0], p[1]) + KERB, p[1], 0, 1, 0, p[2], p[3], p[4], kind);
    for (let k = 2; k < n; k++) mesh.tri(v, v + k, v + k - 1);
    for (let k = 0; k < n; k++) {
      if (stops(ring[k][5])) lid(ring[k], ring[(k + 1) % n]);
      else if (ring[k][5] === EDGE.back && !plain) lid(ring[k], ring[(k + 1) % n], true);
    }
    for (let k = 2; k < n; k += 2) { // four corners each: a triangle gets one more in the middle of an edge
      const a = ring[0], b = ring[k - 1], c = ring[k], d = ring[k + 1];
      if (d) pavements.push(a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]);
      else pavements.push(a[0], a[1], b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2, c[0], c[1]);
    }
  }

  // The side of a pavement below its edge from p to q: a step up from a road, or the one down behind it
  function lid(p, q, behind = false) {
    const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.sqrt(dx * dx + dz * dz);
    if (l < 0.02) return;
    const nx = dz / l, nz = -dx / l, ny = behind ? 0.2 : 0.3, down = behind ? 0.2 : 0.05, low = behind ? 0.1 : 0, high = 0.1 - low, code = SURFACE.kerb << 8;
    const long = Math.abs(q[3] - p[3]) > l * 0.7, sp = long ? p[3] : 0, sq = long ? q[3] : l, yp = ground(p[0], p[1]), yq = ground(q[0], q[1]); // metres along the street, or across it
    const wp = behind ? Math.min(p[4], 1) : p[4], wq = behind ? Math.min(q[4], 1) : q[4]; // plain behind, see kerbstone()
    const v = put(p[0], yp - down, p[1], nx, ny, nz, low, sp, wp, code);
    put(p[0], yp + KERB, p[1], nx, ny, nz, high, sp, wp, code);
    put(q[0], yq + KERB, q[1], nx, ny, nz, high, sq, wq, code);
    put(q[0], yq - down, q[1], nx, ny, nz, low, sq, wq, code);
    mesh.quad(v, v + 1, v + 2, v + 3);
  }

  // Between two roads that are so close that there is no room for a pavement asphalt closes the gap. It is higher than a footpath and lower than both roads,
  // and goes on below them, see UNDER
  function close(ring) {
    const at = (x, z) => put(x, ground(x, z) - 0.011, z, 0, 1, 0, x, z, 0, SURFACE.junction << 8);
    lay(ring.map((p) => at(p[0], p[1])).reverse());
    for (let k = 0; k < ring.length; k++) {
      const p = ring[k], q = ring[(k + 1) % ring.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.sqrt(dx * dx + dz * dz) / UNDER;
      if (p[5] === EDGE.step && l > 0.1) lay([at(p[0], p[1]), at(q[0], q[1]), at(q[0] + dz / l, q[1] - dx / l), at(p[0] + dz / l, p[1] - dx / l)]);
    }
  }

  // ---------- flyovers and ramps ----------

  // Gives a raised road extra points where such an opening begins and ends, and where the solid part ends. gates: for each point what is in the way of
  // the rails from the one before to it, on the left and four times that on the right, see gate().
  function split(e, line) {
    const { x, z, h, s, n, left, right, fold, more, next } = line, half = e.width / 2, drive = e.cls <= ROAD.service, solid = solidOf(e), out = [], gates = [0];
    const copy = (i) => out.push([x[i], z[i], h[i], s[i], left[i * 2], left[i * 2 + 1], right[i * 2], right[i * 2 + 1], extra(line, i, 0), extra(line, i, 1), fold[i]]);
    copy(0);
    for (let i = 1; i < n; i++) {
      const l = s[i] - s[i - 1], j = i * 2, mx = (z[i] - z[i - 1]) / l, mz = -(x[i] - x[i - 1]) / l, flight = drive ? 0 : flightAt(e, s[i] - l / 2);
      const at = (t) => [x[i - 1] + (x[i] - x[i - 1]) * t, z[i - 1] + (z[i] - z[i - 1]) * t, h[i - 1] + (h[i] - h[i - 1]) * t];
      // On the side k, 0 left or 1 right: how far out its edge is there, and the way out. The edge is a straight line from point to point, also where the
      // road gets narrow or ends at a slant. Footpaths are cut square: stairs turn sharply, and at a corner their edge has to be as high as the middle.
      const edge = (t, k) => {
        if (!drive) return [half, k ? -mx : mx, k ? -mz : mz];
        const dir = k ? right : left, u = (half + extra(line, i - 1, k)) * (1 - t), v = (half + extra(line, i, k)) * t, w = u + v;
        return [w, (dir[j - 2] * u + dir[j] * v) / w, (dir[j - 1] * u + dir[j + 1] * v) / w];
      };
      const open = (t) => {
        const [px, pz, ph] = at(t), y = ground(px, pz) + ph, to = s[i - 1] + l * t;
        let sides = 0;
        for (const k of [0, 1]) {
          const [w, nx, nz] = edge(t, k), o = w + 0.3, qx = px + nx * o, qz = pz + nz * o;
          sides += gate(qx, qz, ph, e, px + nx * w, pz + nz * w, y, flight, goesOn(line, k, to, qx, qz)) * (k ? 4 : 1);
        }
        return sides;
      };
      const every = () => (!drive || crossed(x[i - 1], z[i - 1], x[i], z[i]) ? 0.4 : 1.5); // metres: so close it looks for openings
      const parts = near && Math.max(h[i - 1], h[i]) > 0.02 ? runs(open, 0, 1, Math.ceil(l / every()), 0.03 / l) : [[1, 0]]; // from far away there are none
      if (h[i] < solid !== h[i - 1] < solid) for (const d of [-0.02, 0.02]) {
        const t = (solid - h[i - 1]) / (h[i] - h[i - 1]) + d / l, k = parts.findIndex((part) => part[0] > t);
        if (t > 0 && k >= 0) parts.splice(k, 0, [t, parts[k][1]]);
      }
      const sinks = (t) => { // does the land come up to one of the edges of a level point there?
        const [px, pz, ph] = at(t);
        return [0, 1].some((k) => { const [w, nx, nz] = edge(t, k); return ground(px + nx * w, pz + nz * w) > ground(px, pz) + ph - 0.03; });
      };
      let sides = 0;
      for (const [k, [t, what]] of parts.entries()) {
        sides = what;
        // Close to the ground a rail stops nobody, so a footpath needs no opening. A point more lies level from side to side: where the land leans so much that it would come through the road, it gets none
        const high = at(t)[2], spare = drive && high > 0.02 && high < OVER && ![what, parts[k + 1]?.[1] ?? 0].some((sides) => sides % 4 === 2 || sides >> 2 === 2) && sinks(t);
        if ((1 - t) * l < 0.01 || (spare && h[i] < h[i - 1])) break;
        if (t * l < 0.01 || spare) continue;
        const [p, q] = [edge(t, 0), edge(t, 1)];
        out.push([...at(t), s[i - 1] + l * t, p[1], p[2], q[1], q[2], p[0] - half, q[0] - half, false]);
        gates.push(sides);
      }
      copy(i);
      gates.push(sides);
    }
    if (out.length === n) return { ...line, gates };
    const list = (...ks) => Float32Array.from(out.flatMap((p) => ks.map((k) => p[k])));
    return { x: out.map((p) => p[0]), z: out.map((p) => p[1]), h: out.map((p) => p[2]), s: list(3), n: out.length, left: list(4, 5), right: list(6, 7), more: more && list(8, 9), fold: out.map((p) => p[10]), next, gates };
  }

  // A footpath is cut square between its corners. Close to the inside of a sharp one its edge would run back a bit, and its steps, sides and rail would stick
  // out over the steps before or behind it. There it is cut from the inside of the corner through its middle instead, as the steps of real stairs turn. Where an
  // opening is on the outside or the way ends, that side stays as it is. Is a flight so short that the insides of both its corners reach over it, its steps turn evenly.
  // Returns
  //   rims    for the left and for the right side the edge of these points, as rim() does
  //   posts   where both corners turn to the same side, the inside of the second one, q, lies before that of the first one, p, then. The edge on this side, k, would run
  //           back, across the flights before and after it. As on real winding stairs all steps end at one place there instead, where the ends of the flight meet: x, z.
  //           Kept for each point after p, up to q
  function cutCorners(line, half) {
    const { x, z, n, left, right, gates } = line, rims = [[], []], posts = [], at = (i, k) => rims[k][i] ?? rim(line, i, k, half);
    for (const k of [0, 1]) {
      const stay = (i, q) => { // q: the point beside it, on the side of the corner
        const [px, pz, nx, nz] = at(i, k), c = at(q, k), near = Math.hypot(c[2], c[3]) > 1.0005 ? 0.04 * Math.hypot(x[q] - x[i], z[q] - z[i]) : 0; // split() is exact to 3 cm
        if (Math.hypot(nx, nz) > 1.0005 || (c[0] - px) * (x[q] - x[i]) + (c[1] - pz) * (z[q] - z[i]) >= near) return; // a corner itself, or it does not run back
        rims[k][i] = c;
      };
      for (let i = 1; i < n; i++) stay(i, i - 1);
      for (let i = n - 2; i >= 0; i--) stay(i, i + 1);
    }
    for (const [k, o] of [[0, 1], [1, 0]]) { // o: the outside
      const dir = o ? right : left, open = (i) => (o ? Math.floor(gates[i] / 4) : gates[i] % 4), stays = new Set(rims[k].filter((_, i) => i === 0 || i === n - 1 || open(i) || open(i + 1)));
      rims[k].forEach((c, i) => {
        if (!rims[o][i] && !stays.has(c)) rims[o][i] = [2 * x[i] - c[0], 2 * z[i] - c[1], dir[i * 2], dir[i * 2 + 1]];
      });
    }
    for (let p = -1, q = 0, before = null; q < n; q++) {
      const here = [0, 1].map((k) => rim(line, q, k, half));
      if (here.every(([, , nx, nz]) => Math.hypot(nx, nz) <= 1.0005)) continue; // no corner
      const dx = x[q] - x[p], dz = z[q] - z[p], l = Math.hypot(dx, dz), reach = (c, i) => ((c[0] - x[i]) * dx + (c[1] - z[i]) * dz) / l; // of the inside, along the flight
      if (before && Math.max(...before.map((c) => reach(c, p))) - Math.min(...here.map((c) => reach(c, q))) > l + 0.01) for (const k of [0, 1]) {
        const a = before[k], b = here[k], [ax, az, bx, bz] = [a[0] - x[p], a[1] - z[p], b[0] - x[q], b[1] - z[q]];
        const t = Math.max(0, Math.min(1, (dx * bz - dz * bx) / (ax * bz - az * bx || 1))), post = reach(a, p) - reach(b, q) > l + 0.001 && { k, p, q, x: x[p] + ax * t, z: z[p] + az * t };
        for (let i = p + 1; i <= q; i++) {
          const u = (line.s[i] - line.s[p]) / (line.s[q] - line.s[p]), dir = k ? right : left;
          if (post) posts[i] = post;
          if (i < q) rims[k][i] = [post ? post.x : a[0] + (b[0] - a[0]) * u, post ? post.z : a[1] + (b[1] - a[1]) * u, dir[i * 2], dir[i * 2 + 1]];
        }
      }
      [p, before] = [q, here];
    }
    return { rims, posts };
  }

  // The sides of a raised road with their rails, from where it leaves the ground, and its underside. height: how high its surface is, see above. meet: see joints()
  function raise(e, line, half, drive, height, meet) {
    const { x, z, h, s, n } = line;
    const kind = drive ? 0 : 1, thick = THICK[kind], wall = RAIL[kind], solid = solidOf(e), full = (wall - 0.12) / 1.6; // so high above the ground the rail has its full height
    const code = SURFACE.concrete << 8;
    const own = near && e.steel, wide = own ? 0 : rind; // drawn by the file of a station, only the walls are made here
    const over = wide && !deep ? wide : 0.005; // the rail across an end stands so much further out than the floor ends, see shut(). In one plane with it, the floor would shine through
    const slices = near && !drive ? meet.sharp.map((bend) => ({ last: bend.last, ...sliceOf(line, half, bend) })) : [];
    const sides = []; // the places at the left and at the right edge. What closes the way below goes from one to the other
    for (const k of [0, 1]) {
      const about = (ix, iz, nx, nz) => ({ nx, nz, ix, iz, ex: ix + nx * wide, ez: iz + nz * wide, ox1: ix + nx * 0.3, oz1: iz + nz * 0.3 });
      // At a point of the line: its middle, the edge of the floor, the outside of the rail (ex, ez), and where it is asked what lies beside it (ox1, oz1)
      const place = (i) => {
        let [ix, iz, nx, nz] = rim(line, i, k, half + extra(line, i, k));
        if (e.shut & (i ? 2 : 1) && (!i || i === n - 1)) { // to the rail across the end
          const j = i ? i - 1 : 1, l = Math.hypot(x[i] - x[j], z[i] - z[j]) || 1;
          ix += ((x[i] - x[j]) / l) * over;
          iz += ((z[i] - z[j]) / l) * over;
        }
        return { h: h[i], s: s[i], mx: x[i], mz: z[i], y: height(i, ix, iz), ...about(ix, iz, nx, nz) };
      };
      const spots = Array.from({ length: n }, (_, i) => place(i));
      // Where a place is close to the inside of a corner, the outside of its rail must not run back either
      if (near && !drive) for (const step of [-1, 1]) for (let i = step < 0 ? 1 : n - 2; i >= 0 && i < n; i -= step) {
        const p = spots[i], q = spots[i + step];
        if (Math.hypot(p.nx, p.nz) < 1.0005 && (q.ex - p.ex) * (x[i + step] - x[i]) + (q.ez - p.ez) * (z[i + step] - z[i]) < 0) [p.ex, p.ez] = [q.ex, q.ez];
      }
      let shift = 0; // so many are added before them
      sides.push(spots.slice());
      // Around the outside of a very sharp bend, see slice()
      for (const { last, i, side, rim: corners } of slices) {
        if (k !== (side > 0 === last ? 1 : 0)) continue;
        const from = sides[k][i], more = corners.slice(1).map(([ix, iz], j) => {
          const l = Math.hypot(ix - x[i], iz - z[i]) || 1, nx = (ix - x[i]) / l, nz = (iz - z[i]) / l;
          return { ...from, s: from.s + (last ? j + 1 : -j - 1) * 0.5, ...about(ix, iz, nx, nz) };
        });
        if (last) spots.push(...more);
        else shift = spots.unshift(...more.reverse()) - n;
      }
      const between = (p, q, h) => mix(p, q, (h - p.h) / (q.h - p.h)); // the same on the way from one point to the next, where the height is h
      const way = []; // the edge with its rail, from place to place. open: how it is on the way to there, see gate() and arm(), mine and lids: see lead()
      // Goes on from p to q. mine: the flights of this way whose floor does not count there, from which number to which. ask(): how open is the edge at a place? even: it is the
      // same all the way. lids: so high above both ends is another floor, where the rail ends just below that
      const lead = (p, q, mine, ask, even = false) => {
        const l = Math.hypot(q.ix - p.ix, q.iz - p.iz), skip = Math.min(0.5, 0.04 / l), at = (t) => ask(mix(p, q, t), mine);
        const parts = even ? [[1, at(0.5)]] : runs(at, skip, 1 - skip, Math.ceil(l / 0.4), 0.03 / l);
        parts.forEach(([to, open], i) => {
          const a = i && parts[i - 1][0], b = i < parts.length - 1 ? to : 1, spot = Object.assign(b < 1 ? mix(p, q, b) : q, { open, mine });
          if (open === 3) spot.lids = [Math.min(a + skip, (a + b) / 2), Math.max(b - skip, (a + b) / 2)].map((t) => lidAt(mix(p, q, t), mine) ?? RAIL[1] + 0.1);
          way.push(spot);
        });
      };
      const usual = (m, mine) => gate(m.ox1, m.oz1, m.h, e, m.ix, m.iz, m.y, mine[0] + 1), gateOf = (i) => (k ? Math.floor(line.gates[i] / 4) : line.gates[i] % 4);
      // Goes on from the end of an arm to such a place, where the edge has the same height
      const from = (q) => {
        const { open, mine, lids } = way.at(-1);
        way.push(Object.assign(q, { open: open % 3 ? 4 : open, mine, lids: [lids?.[1], lids?.[1]] }));
      };
      // Across an end from the middle to this side, where only a part of the breadth goes on: see `part` in ends.js, or the next way is narrower. Returns the place where the
      // rail begins, or null. Not at a bridge that the file of a station draws: it draws a rail there, too, along the edge of the floor. A road for cars begins as wide as the
      // one before it, see trace(). Only where it has no room for that a rail leads from its edge to that of the wider one
      const partly = (i) => {
        const next = i ? meet.after : meet.before, narrow = next?.width < e.width - 0.2;
        if (!near || own || h[i] <= UP || slices.some((slice) => slice.i === i)) return null;
        if (e.part & (i ? 2 : 1) || (narrow && !drive)) return [x[i], z[i]];
        const line = narrow && lineOf(next), last = line && Math.hypot(line.x[0] - x[i], line.z[0] - z[i]) > 0.02; // does that one come here with its last point?
        return line && !extra(line, last ? line.n - 1 : 0, last === !!i ? 1 - k : k) ? rim(line, last ? line.n - 1 : 0, last === !!i ? 1 - k : k, next.width / 2) : null;
      };
      const [first, final] = [partly(0), partly(n - 1)];
      if (first) arm(0, first, [spots[0].ix, spots[0].iz]);
      const head = way.length;
      for (const [i, q] of spots.entries()) {
        const p = spots[i - 1], post = near && !drive && line.posts[i - shift];
        if (post?.k === k) {
          if (post.q === i - shift) newel(post);
        } else if (p && near && drive) lead(p, q, [0, 0], () => gateOf(i), true);
        else if (p && near && Math.max(p.h, q.h) > 0.02 && (p.ix !== q.ix || p.iz !== q.iz)) {
          const flight = flightAt(e, (p.s + q.s) / 2), long = Math.hypot(q.ix - p.ix, q.iz - p.iz) - Math.abs(q.s - p.s);
          lead(p, q, [flight - 1, flight + 1], usual, Math.abs(long) < 0.01); // split() cut it where an opening begins or ends. At a corner the edge is shorter or longer than its line: there it has to look again
        } else if (!i && way.length) from(q);
        else way.push(Object.assign(q, { open: 0 }));
      }
      const foot = way.length;
      if (final) arm(n - 1, [way.at(-1).ix, way.at(-1).iz], final);
      // No stump of a rail stays between two openings where one can step down as well
      if (near && !drive) for (let i = 2; i < way.length; i++) if (way[i].open === 0 && way[i - 1].open === 1) {
        let to = i, long = 0, high = way[i - 1].h;
        for (; way[to]?.open === 0; to++) [long, high] = [long + Math.hypot(way[to].ix - way[to - 1].ix, way[to].iz - way[to - 1].iz), Math.max(high, way[to].h)];
        if (way[to]?.open === 1 && long < NARROW && high < HUMP) for (let k = i; k < to; k++) way[k].open = 1;
        i = to;
      }
      // The rail round a post, see cutCorners(). From there an arm leads to the end of the rail before the short flight, at the height of its first point, and one to the
      // beginning of the rail after it, at the height of its last point: without the lower arm people would walk on below the upper flight, and without the upper one they
      // would drop on to the lower flight. The next flight may be as short, then there is one post after the other
      function newel({ p, q, x: px, z: pz }) {
        const [a, b] = [spots[p + shift], spots[q + shift]], before = line.posts[p];
        arm(p, before?.k === k ? [before.x, before.z] : [a.ix, a.iz], [px, pz]);
        if (line.posts[q + 1]?.k === k) return;
        arm(q, [px, pz], [b.ix, b.iz]);
        from(b);
      }
      // One of its arms, at the height of the point i. It is left out where one can step on to the other flight, and where it would be in the way of those who walk on a flight
      // below it: there is a wall that only people on this one bump into
      function arm(i, [ax, az], [bx, bz]) {
        const l = Math.hypot(bx - ax, bz - az), side = k ? 1 : -1, nx = (-side * (bz - az)) / l, nz = (side * (bx - ax)) / l, mine = [flightAt(e, s[i] - 0.01), flightAt(e, s[i] + 0.01)];
        if (l < 0.03) return;
        const [a, b] = [[ax, az], [bx, bz]].map(([ix, iz]) => ({ ...spots[i + shift], ...about(ix, iz, nx, nz), open: 4 })), at = way.push(a), was = way[at - 2]?.open;
        lead(a, b, mine, (m) => {
          const out = [m.ix + nx * 0.08, m.iz + nz * 0.08], on = floorAt(...out, m.y, e, ...mine), lid = lidAt(m, mine); // so far out this way itself does not count any more
          if (on !== null && Math.abs(on) <= UP) return 4;
          if (drive && (floorAt(...out, m.y - DOWN + UP, e, ...mine, false, [flyovers]) ?? Infinity) <= DOWN) return 4; // one gets down to another road, too
          return beneath(m.ix, m.iz, m.y) > -Infinity ? 5 : lid !== null && lid < RAIL[1] + 0.1 ? 3 : 0;
        });
        if (was % 3 === 0 && way[at].open % 3 === 0) way[at - 1] = { ...a, open: way[at].open, lids: [0, 0].map((i) => way[at].lids?.[i]) }; // the corner between two rails, or the step from one to the next
        // Through the opening the floor of a road goes on a hand's breadth, because the next one may begin so much later. Only there: see floors()
        if (drive && e.part & (i ? 2 : 1)) for (let j = at; j < way.length; j++) if (way[j].open === 4) {
          const [c, d] = [way[j - 1], way[j]].map((m) => [m.ix, m.iz, m.y]), [c2, d2] = [c, d].map(([ix, iz, y]) => [ix + nx * 0.15, iz + nz * 0.15, y]);
          for (const [px, pz, y] of [c, d, d2, c, d2, c2]) tops.push(ox + px, oz + pz, y);
        }
      }
      // The edge at such a place, with a rail or without. Returns the first of its corners. lid: so high above it is another floor, the rail ends just below that
      const edge = (p, open, lid = 0) => {
        const { h, y, nx, nz, ix, iz } = p, [ex, ez] = deep || open % 3 === 0 ? [p.ex, p.ez] : drive && open === 2 ? [p.ox1, p.oz1] : [ix, iz];
        p.up = open === 1 || open === 2 ? (e.sunk ? SUNK : LOW[open]) : Math.min(wall, h * 1.6 + 0.12, h * 4);
        if (open === 3) p.up = Math.max(LOW[1], Math.min(p.up, lid - 0.05));
        if (open > 3) p.up = 0;
        p.down = h < solid ? Math.min(ground(p.ox1, p.oz1), ground(p.mx, p.mz)) - 0.4 : y - thick;
        return parapet(ix, iz, ex, ez, nx, nz, y, p.up, p.down - (open % 3 ? 0 : 0.004), p.s); // a rail goes a hair further down than the underside, that has other points along this edge: light would shine through between them
      };
      // Nobody walks through a rail, but where it is still very low one steps over it. Its wall is as high all the way as at its upper end, and goes down as far as at its lower one: on a
      // slope people on another way above or below would bump into that, so there it is cut into short pieces. Where stairs come up that are too low at the edge for an opening, see
      // leads(), it holds only those who are on the road. Who comes up there passes below it
      const stop = (p, q) => {
        if (Math.max(p.h, q.h) <= OVER || (p.ix === q.ix && p.iz === q.iz)) return;
        const a = p.h < OVER ? between(p, q, OVER) : p, b = q.h < OVER ? between(p, q, OVER) : q, more = drive && Math.max(a.h, b.h) > full ? MORE : 0;
        const l = Math.hypot(b.ix - a.ix, b.iz - a.iz), rise = Math.abs(b.y - a.y), often = rise > 0.3 && passed(a, b, e) ? 3 : 0;
        const at = (t) => (t === 0 ? a : t === 1 ? b : mix(a, b, t)), stairs = (t) => {
          const m = at(t);
          return leads(m.ix, m.iz, m.nx, m.nz, m.y, TOUCH) !== null;
        };
        let from = 0;
        for (const [to, below] of drive && crossed(a.ix, a.iz, b.ix, b.iz) ? runs(stairs, 0, 1, Math.ceil(l / 0.4), 0.03 / l) : [[1, false]]) {
          const pieces = Math.ceil(rise * (to - from) * (below ? 20 : often)) || 1; // so many for each metre that it goes up
          for (let k = 0; k < pieces; k++) {
            const [c, d] = [k, k + 1].map((k) => at(from + ((to - from) * k) / pieces));
            if (drive) rails.push([walls.length, e]);
            walls.push(c.ix, c.iz, d.ix, d.iz, below ? Math.max(c.y, d.y) + KNEE : Math.min(c.down, d.down), Math.max(c.y + c.up, d.y + d.up) + more);
          }
          from = to;
        }
      };
      const same = (p, q) => p.ix === q.ix && p.iz === q.iz && p.ex === q.ex && p.ez === q.ez;
      const ends = [null, null]; // the first and the last place where one sees the edge: the place, how high it was there, how far down it went, was it a rail? See seam()
      const seen = ([p, top, down, rail]) => ({ ...p, top, down, rail });
      let last = -1, prev = null, was = 0, hump = false;
      for (let i = 0; i < way.length; i++) {
        const p = way[i];
        if (i && Math.max(prev.h, p.h) > 0.02) {
          let { open } = p;
          if (!drive && prev.h <= 0.02) { // here it leaves the ground: how high does it get before it is down again?
            let to = i, most = 0;
            while (to < way.length && way[to].h > 0.02) most = Math.max(most, way[to++].h);
            hump = to < way.length && most < HUMP;
          }
          if (hump && open < 4) open = 1;
          let before = last < 0 ? null : ends[1]; // the last piece of it that one sees
          if (last < 0 || open !== was) last = edge(prev, open, p.lids?.[0]);
          for (const here of !open && prev.h < full !== p.h < full ? [between(prev, p, full), p] : [p]) {
            const v = edge(here, open, p.lids?.[1]);
            if (!same(prev, here)) {
              if (deep && !own) {
                const top = prev.y + prev.up, rail = open % 3 === 0;
                if (before && Math.abs(before[1] - top) > 0.005) seam(seen(before), { ...prev, top, rail }, k ? 1 : -1, drive && Math.max(was, open) > 3);
                ends[0] ??= [prev, top, prev.down, rail];
                ends[1] = before = [here, here.y + here.up, here.down, rail];
              }
              for (const q of own || open > 3 ? [] : drive && open === 2 ? slit : faces) { // 4 and 5: nothing at all, see arm()
                if (k) mesh.quad(last + q + 1, last + q, v + q, v + q + 1);
                else mesh.quad(last + q, last + q + 1, v + q + 1, v + q);
              }
              if (deep && !own && open % 3 === 0 && here.h >= solid && (i >= foot || (head && i <= head))) { // a rail across an end stands out beyond the underside of the way
                const low = (p, out) => put(out ? p.ex : p.ix - p.nx * 0.005, p.down - 0.004, out ? p.ez : p.iz - p.nz * 0.005, 0, -1, 0, out * deep, p.s, deep, code);
                const [a, b, c, d] = [low(prev, 0), low(here, 0), low(here, 1), low(prev, 1)];
                if (k) mesh.quad(a, b, c, d);
                else mesh.quad(d, c, b, a);
              }
            }
            if (walls && !open) stop(prev, here);
            else if (walls && (open === 3 || open === 5)) held(prev, here);
            else if (walls && drive && open === 2 && !same(prev, here)) ledge(...[prev, here].map((p) => [p.ix, p.iz, p.y]), ...[prev, here].map((p) => [p.ox1 - p.ix, p.oz1 - p.iz]), Math.max(prev.h, here.h), e);
            last = v;
            prev = here;
          }
          was = open;
        } else last = -1;
        prev = p;
      }
      // The same where another footpath goes on that is about as wide: who of the two comes second closes both. Without it the rail goes on to the height at the very end of the way
      if (near && deep && !drive && !own) for (const last of [0, 1]) {
        const end = way.at(-last), other = way.at(last - 1), next = last ? meet.after : meet.before;
        const p = ends[last] ? seen(ends[last]) : next && { ...other, top: other.y + other.up, rail: way.at(last ? 1 : -1).open % 3 === 0 }; // or is it so short that all of it lies at the inside of a corner?
        if (!p || !same(p, end) || !Number.isFinite(p.top)) continue;
        const down = Math.min(p.down, end.down); // where stairs go up at one place, at the inside of a corner, one sees the way below them from its end up
        const mine = { ...p, down, next, hand: last === k ? 1 : -1, alone: { ...p, top: next ? end.y + end.up : down } }, list = seams.get(next) ?? [], at = list.findIndex((q) => q.next === e && Math.hypot(q.ix - p.ix, q.iz - p.iz) < 0.3);
        if (!next || Math.abs(next.width - e.width) > 0.21) seam(mine, mine.alone, mine.hand);
        else if (at >= 0) seam(mine, list.splice(at, 1)[0], mine.hand);
        else if (seams.has(e)) seams.get(e).push(mine);
        else seams.set(e, [mine]);
      }
    }
    // The same at an end that is cut square: there may be the steps of another way above it
    if (walls && !drive) for (const i of [0, n - 1]) {
      const j = i ? i - 1 : 1, l = Math.hypot(x[i] - x[j], z[i] - z[j]), nx = (x[i] - x[j]) / l, nz = (z[i] - z[j]) / l;
      const mine = i ? [e.n - 2, e.n - 1] : [1, 2], [p, q] = [0, 1].map((k) => ({ ...sides[k][i], nx, nz, ox1: sides[k][i].ix + nx * 0.3, oz1: sides[k][i].iz + nz * 0.3, mine }));
      if (h[i] > OVER && !(i ? meet.after : meet.before)) held(p, q);
    }
    if (own) return;
    if (e.roofed) canopy(e, line, half);
    const outer = (k, i) => [sides[k][i].ex, sides[k][i].ez];
    if (e.shut & 1) shut(0, 1);
    if (e.shut & 2) shut(n - 1, n - 2);
    if (walls && e.stop) for (const i of [0, n - 1]) if (e.stop & (i ? 2 : 1)) walls.push(...outer(0, i), ...outer(1, i), sides[0][i].y - 0.4, sides[0][i].y + 2); // one sees the wall of a house there
    // The underside. It is folded along the same line as the surface above it. Where it turns it has to go round the same place as the steps: at the inside of a corner they go
    // down by more than it is thick, and would come through it if it went round the outside of the rail. So it has an edge below each edge of the floor, too
    let prev = -1;
    const w = half + wide, edges = near && deep && x.some((_, i) => i && turns(line, i)) ? [-w, -half, half, w] : [-w, w];
    const under = (i, o) => (Math.abs(o) === w ? outer(o < 0 ? 0 : 1, i) : [sides[o < 0 ? 0 : 1][i].ix, sides[o < 0 ? 0 : 1][i].iz]);
    // Where more than two footpaths meet they end square, side by side: there the underside goes on a hair further, or light would shine through between them. So it does where
    // something narrower goes on from a road
    const alone = [0, n - 1].filter((i) => near && h[i] > 0.02 && (drive ? e.part & (i ? 2 : 1) : !(i ? meet.after : meet.before)) && !(e.shut & (i ? 2 : 1)));
    const past = (i, j = i ? i - 1 : 1, l = Math.hypot(x[i] - x[j], z[i] - z[j]) / 0.005) => (alone.includes(i) ? [(x[i] - x[j]) / l, (z[i] - z[j]) / l] : [0, 0]);
    for (let i = 0; i < n; i++) {
      if (i && h[i] < solid !== h[i - 1] < solid) front(h[i] < solid ? i : i - 1, h[i] < solid ? i - 1 : i);
      if (h[i] < solid) {
        prev = -1;
        continue;
      }
      const y = ground(x[i], z[i]) + h[i] - thick, [mx, mz] = past(i), [v] = edges.map((o) => {
        const [px, pz] = under(i, o);
        return put(px + mx, y, pz + mz, 0, -1, 0, Math.abs(o) === w ? o + Math.sign(o) * extra(line, i, o < 0 ? 0 : 1) : o, s[i], w, code);
      });
      if (prev >= 0 && near && line.posts?.[i]) wind(...round(line, i, w, (j, px, pz, o) => {
        const k = o < 0 ? 0 : 1, [cx, cz] = k === line.posts[i].k ? [px, pz] : outer(k, j);
        return put(cx, ground(x[j], z[j]) + h[j] - thick, cz, 0, -1, 0, o, s[j], w, code);
      }), s[i - 1], s[i], [-w, w], code, -1);
      else if (prev >= 0 && near && turns(line, i)) wind(prev, v, s[i - 1], s[i], edges, code, -1);
      else if (prev >= 0) for (let q = 0; q < edges.length - 1; q++) mesh.quad(prev + q, v + q, v + q + 1, prev + q + 1);
      prev = v;
    }
    if (near && !e.sunk) for (const i of alone) cap(i);
    for (const { i, side, rim: corners } of slices) if (h[i] >= solid) { // and that of a slice
      const y = ground(x[i], z[i]) + h[i] - thick, at = (dx, dz) => put(x[i] + dx, y, z[i] + dz, 0, -1, 0, dx, dz, w, code), middle = at(0, 0);
      const outside = corners.map(([px, pz]) => {
        const dx = px - x[i], dz = pz - z[i], k = 1 + wide / (Math.hypot(dx, dz) || 1);
        return at(dx * k, dz * k);
      });
      for (let j = 1; j < outside.length; j++) mesh.tri(middle, outside[side > 0 ? j : j - 1], outside[side > 0 ? j - 1 : j]);
    }

    // How high the floor of another flight is above such a place at the edge of a footpath, or just beyond it, if it is more than a step higher. mine: see lead()
    function lidAt(p, mine) {
      return lidOver(p.ix + p.nx * 0.02, p.iz + p.nz * 0.02, p.ox1, p.oz1, p.y, e, ...mine, drive ? footways : raisedWays);
    }

    // On the way from p to q along the edge of a footpath there is a floor that is more than a step higher: who walks below it bumps into it. But no higher than that, or
    // nobody could walk on it. Or, where the edge is open for those on a flight below, see arm(), only who is up here bumps into something
    function held(p, q) {
      const steps = Math.ceil(Math.hypot(q.ix - p.ix, q.iz - p.iz) / 0.2);
      for (let k = 0; k < steps; k++) {
        const [a, m, b] = [k, k + 0.5, k + 1].map((k) => mix(p, q, k / steps));
        const low = q.open === 5 ? beneath(m.ix, m.iz, m.y) : 0, up = q.open === 5 ? null : lidAt(m, q.mine);
        if (low < 0 && low > -Infinity) walls.push(a.ix, a.iz, b.ix, b.iz, m.y + low + TALL, m.y + Math.max(wall, low + TALL + 0.1));
        else if (up !== null && up < RAIL[1] + HUMP) walls.push(a.ix, a.iz, b.ix, b.iz, p.down ? Math.min(p.down, q.down) : m.y - thick, m.y + Math.min(up + 0.04, RAIL[1]));
      }
    }

    // Such an end may lie over the first steps of stairs beside it, or below them, and there one would look into the road itself. Between its rails, and only where no floor goes
    // on at its height: single points of what is hidden there would show from below. But a road is thicker than a footpath that goes on there, one always sees its end
    function cap(i) {
      const [a, b] = i ? [sides[1][i], sides[0][i]] : [sides[0][i], sides[1][i]], dx = b.ix - a.ix, dz = b.iz - a.iz, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, y = ground(x[i], z[i]) + h[i];
      const mine = i ? [e.n - 2, e.n - 1] : [1, 2], level = (t) => !drive && Math.abs(floorAt(a.ix + dx * t + nx * 0.01, a.iz + dz * t + nz * 0.01, y, e, ...mine) ?? 1) < 0.015;
      let from = 0;
      for (const [to, hidden] of runs(level, 0, 1, Math.ceil(l / 0.2), 0.01 / l)) {
        if (!hidden) stump(a.ix + dx * from, a.iz + dz * from, a.ix + dx * to, a.iz + dz * to, nx, nz, Math.min(a.down, b.down), y - 0.01, l * from);
        from = to;
      }
    }

    // The wall under the road where the solid part ends, seen from the higher side. It has the same edges as the underside, or there would be a gap between them.
    function front(i, to) {
      const line = edges.map((o) => under(i, o)), top = ground(x[i], z[i]) + h[i] - 0.05, low = Math.min(...line.map(([px, pz]) => ground(px, pz))) - 0.4;
      if (to > i) line.reverse();
      for (let q = 1, along = 0; q < line.length; q++) {
        const [ax, az, bx, bz] = [...line[q - 1], ...line[q]], l = Math.hypot(bx - ax, bz - az), nx = (az - bz) / l, nz = (bx - ax) / l;
        const v = put(ax, low, az, nx, 0, nz, 0, along, top - low, code);
        put(bx, low, bz, nx, 0, nz, 0, along + l, top - low, code);
        put(bx, top, bz, nx, 0, nz, top - low, along + l, top - low, code);
        put(ax, top, az, nx, 0, nz, top - low, along, top - low, code);
        mesh.quad(v, v + 1, v + 2, v + 3);
        if (walls) walls.push(ax, az, bx, bz, low, top - 0.25);
        along += l;
      }
    }

    // The way stops in the air at its point i, see ends.js. `from` is the point before it. The rail goes round the end, and so does what closes the way below it.
    function shut(i, from) {
      const l = Math.hypot(x[i] - x[from], z[i] - z[from]) || 1, dx = (x[i] - x[from]) / l, dz = (z[i] - z[from]) / l, turned = i ? 0 : 1; // dx, dz: the way out
      const ends = [turned, 1 - turned].map((k) => [...outer(k, i), sides[k][i]]); // on the left and on the right for somebody who looks out
      const up = Math.min(wall, h[i] * 1.6 + 0.12, h[i] * 4), long = Math.hypot(ends[1][0] - ends[0][0], ends[1][1] - ends[0][1]);
      const [a, b] = ends.map(([ex, ez, { y, down }], k) => parapet(ex - dx * deep, ez - dz * deep, ex, ez, dx, dz, y, up + 0.004, down, 1 + long * k, 0.3)); // a little higher than the rails at the sides: they lie on each other at the corners
      for (const q of faces) mesh.quad(a + q, a + q + 1, b + q + 1, b + q);
      if (deep) ends.forEach(([ex, ez, side]) => { // beside an opening in the rail at the side one would look into it
        if (side.up < 0.1) stump(ex - dx * deep, ez - dz * deep, ex, ez, side.nx, side.nz, side.y - 0.05, side.y + up, 0);
      });
      if (!walls) return;
      const [[ax, az, p], [bx, bz, q]] = ends, low = Math.min(p.down, q.down), top = Math.max(p.y, q.y) + up;
      if (drive) rails.push([walls.length, e]);
      walls.push(ax - dx * deep, az - dz * deep, bx - dx * deep, bz - dz * deep, low, top);
      if (h[i] < solid) walls.push(ax, az, bx, bz, low, top); // for who comes from outside
    }
  }

  // A roof over a raised footpath (`covered` in shared/stations.js), on posts at both rails: a thin slab with a top and an underside.
  // The rails are the walls below it. Like the footpath, it is not drawn from far away.
  function canopy(e, { x, z, h, s, n, left, right }, half) {
    const code = SURFACE.concrete << 8, high = 2.75, thick = 0.14, out = half + 0.45, every = plain ? 6 : 3;
    const at = (i, dir, d, up) => [x[i] + dir[i * 2] * d, ground(x[i], z[i]) + h[i] + up, z[i] + dir[i * 2 + 1] * d];
    const slab = (p, q, ny) => {
      const v = put(...p[0], 0, ny, 0, -out, s[q], out, code);
      put(...p[1], 0, ny, 0, out, s[q], out, code);
      put(...p[2], 0, ny, 0, out, s[q + 1], out, code);
      put(...p[3], 0, ny, 0, -out, s[q + 1], out, code);
      if (ny > 0) mesh.quad(v, v + 1, v + 2, v + 3);
      else mesh.quad(v + 3, v + 2, v + 1, v);
    };
    for (let i = 0; i + 1 < n; i++) {
      if (h[i] < 0.06 || h[i + 1] < 0.06) continue;
      for (const [up, ny] of [[high + thick, 1], [high, -1]]) slab([at(i, left, out, up), at(i, right, out, up), at(i + 1, right, out, up), at(i + 1, left, out, up)], i, ny);
      for (const [dir, side] of [[left, -1], [right, 1]]) { // the edge of the slab
        const [a, b, c, d] = [at(i, dir, out, high), at(i + 1, dir, out, high), at(i + 1, dir, out, high + thick), at(i, dir, out, high + thick)], nx = dir[i * 2], nz = dir[i * 2 + 1];
        const v = put(...a, nx, 0, nz, 0, s[i], thick, code);
        put(...b, nx, 0, nz, 0, s[i + 1], thick, code);
        put(...c, nx, 0, nz, thick, s[i + 1], thick, code);
        put(...d, nx, 0, nz, thick, s[i], thick, code);
        if (side > 0) mesh.quad(v, v + 1, v + 2, v + 3);
        else mesh.quad(v + 3, v + 2, v + 1, v);
      }
    }
    for (let i = 0, next = s[0] + 0.3; i + 1 < n; i++) {
      for (; next <= s[i + 1]; next += every) {
        const t = (next - s[i]) / (s[i + 1] - s[i] || 1);
        const mx = x[i] + (x[i + 1] - x[i]) * t, mz = z[i] + (z[i + 1] - z[i]) * t, mh = h[i] + (h[i + 1] - h[i]) * t, y = ground(mx, mz) + mh;
        if (mh < 0.06) continue;
        for (const dir of [left, right]) {
          const nx = dir[i * 2], nz = dir[i * 2 + 1], px = mx + nx * (half + 0.15), pz = mz + nz * (half + 0.15);
          if (gate(px, pz, mh, e, mx + nx * half, mz + nz * half, y, flightAt(e, next)) || blocked(px, pz, mh, e, -0.2)) continue; // no post where another way joins
          const w = 0.06, around = [[-w, -w], [w, -w], [w, w], [-w, w]];
          around.forEach(([ax, az], k) => {
            const [bx, bz] = around[(k + 1) % 4], fx = Math.sign(ax + bx), fz = Math.sign(az + bz);
            const v = put(px + ax, y - 0.02, pz + az, fx, 0, fz, 0, 0, high, code);
            put(px + bx, y - 0.02, pz + bz, fx, 0, fz, 0, w * 2, high, code);
            put(px + bx, y + high, pz + bz, fx, 0, fz, high, w * 2, high, code);
            put(px + ax, y + high, pz + az, fx, 0, fz, high, 0, high, code);
            mesh.quad(v + 3, v + 2, v + 1, v);
          });
        }
      }
    }
  }

  function rail(part, way, d, off) {
    const places = part.map((i) => [mid(way.s, i), ...off(i, d), -mid(way.dir, i, 2), -mid(way.dir, i, 2, 1)]); // how far along the road, x and z, and where it looks to
    const at = (s) => {
      let i = 1;
      while (i < places.length - 1 && places[i][0] < s) i++;
      const [p, q] = [places[i - 1], places[i]], t = (s - p[0]) / (q[0] - p[0] || 1);
      return p.map((v, k) => v + (q[k] - v) * t);
    };
    const ends = [places[0][0], ...gaps(places).flat(), places.at(-1)[0]]; // it stands from the first to the second one, from the third to the fourth one…
    for (let k = 0; k < ends.length; k += 2) {
      const [from, to] = [ends[k], ends[k + 1]];
      let last = -1;
      if (to - from > 0.01) for (const [along, x, z, nx, nz] of [at(from), ...places.filter(([s]) => s > from + 0.01 && s < to - 0.01), at(to)]) {
        const y = ground(x, z), v = put(x, y + 0.42, z, nx, 0, nz, 0, along, 0.4, SURFACE.rail << 8);
        put(x, y + 0.76, z, nx, 0, nz, 0.34, along, 0.4, SURFACE.rail << 8);
        if (last >= 0) {
          mesh.quad(last, last + 1, v + 1, v);
          mesh.quad(last + 1, last, v, v + 1);
        }
        last = v;
      }
    }
  }

  // Where footpaths on the ground and the feet of stairs lead through such a rail: from how many metres along it to how many, one after the other. One that runs along it does not
  function gaps(places) {
    const list = [], open = [];
    for (let i = 1; i < places.length; i++) {
      const [from, ax, az] = places[i - 1], [to, bx, bz] = places[i], ex = bx - ax, ez = bz - az, steep = Math.hypot(ex, ez) / 2, at = (t) => from + (to - from) * Math.max(0, Math.min(1, t));
      for (const c of cells(ax, az, bx, bz, 0)) for (const map of [trails, decks, roofs]) for (const s of map.get(c) ?? []) {
        const ux = (s[2] - s[0]) / s[11], uz = (s[3] - s[1]) / s[11], turn = ez * ux - ex * uz; // so far one gets away from the middle of the way
        if (!(Math.abs(turn) > steep)) continue;
        const middle = ((ax - s[0]) * uz - (az - s[1]) * ux) / turn, wide = Math.abs((s[4] + 0.15) / turn), room = 0.1 / s[11];
        if (middle - wide > 1 || middle + wide < 0) continue;
        const t = Math.max(0, Math.min(1, middle)), along = ((ax + ex * t - s[0]) * ux + (az + ez * t - s[1]) * uz) / s[11];
        if (along > -room && along < 1 + room && s[5] + (s[6] - s[5]) * along < 0.8) list.push([at(middle - wide), at(middle + wide)]);
      }
    }
    for (const [a, b] of list.sort((p, q) => p[0] - q[0])) {
      const last = open.at(-1);
      if (last && a < last[1] + NARROW) last[1] = Math.max(last[1], b); // no stump stays between two of them
      else open.push([a, b]);
    }
    return open;
  }

  // Columns under flyovers and train tracks.
  const concrete = SURFACE.concrete << 8, ways = tall.n, wayWalls = walls?.length ?? 0; // what comes after these is no way
  mesh.idx = tall;
  for (let i = 0; i < tile.columns.length; i += 6) {
    const x = tile.columns[i] / 10, z = tile.columns[i + 1] / 10, h = tile.columns[i + 2] / 10;
    const a = tile.columns[i + 3] / 100, width = tile.columns[i + 4] / 10, legs = tile.columns[i + 5] / 10;
    const g = ground(x, z);
    const top = g + h;
    const dx = Math.cos(a), dz = Math.sin(a);
    const r = thickness(width);
    const sides = near ? (plain ? 6 : 10) : detail ? 5 : 3;
    for (const o of feet(legs)) {
      const px = x - dz * o, pz = z + dx * o;
      const y0 = ground(px, pz) - 0.5;
      let first = -1;
      for (let k = 0; k <= sides; k++) {
        const t = (k / sides) * Math.PI * 2;
        const c = Math.cos(t), q = Math.sin(t);
        const v = put(px + c * r, y0, pz + q * r, c, 0, q, 0, t * r, h, concrete);
        put(px + c * r, top - 1, pz + q * r, c, 0, q, h, t * r, h, concrete);
        if (first >= 0) mesh.quad(first, first + 1, v + 1, v);
        first = v;
      }
      if (walls) {
        const w = r * 0.9;
        for (const [p, q, m, k] of [[-w, -w, w, -w], [w, -w, w, w], [w, w, -w, w], [-w, w, -w, -w]]) walls.push(px + p, pz + q, px + m, pz + k, y0, top);
      }
    }
    const reach = legs > 0 ? legs + r + 0.4 : Math.max(r + 0.2, width / 2 - 0.5);
    beam(x, z, dx, dz, r * 1.1, -reach, Math.max(reach, r - legs), top - 1.35, top, legs ? 1 : 0.55);
  }

  // A cross beam, narrower at the bottom.
  function beam(x, z, dx, dz, thick, from, to, y0, y1, taper) {
    const at = (p, q) => [x + dx * p - dz * q, z + dz * p + dx * q];
    const low = [[-thick, from * taper], [thick, from * taper], [thick, to * taper], [-thick, to * taper]].map(([p, q]) => at(p, q));
    const high = [[-thick, from], [thick, from], [thick, to], [-thick, to]].map(([p, q]) => at(p, q));
    for (let k = 0; k < 4; k++) {
      if (!detail && k % 2 === 0) continue; // from far away only the long sides
      const m = (k + 1) % 4;
      const ex = high[m][0] - high[k][0], ez = high[m][1] - high[k][1];
      const l = Math.hypot(ex, ez) || 1;
      const v = put(low[m][0], y0, low[m][1], ez / l, -0.2, -ex / l, 0, 0, 1, concrete);
      put(low[k][0], y0, low[k][1], ez / l, -0.2, -ex / l, 0, l, 1, concrete);
      put(high[k][0], y1, high[k][1], ez / l, -0.2, -ex / l, 1, l, 1, concrete);
      put(high[m][0], y1, high[m][1], ez / l, -0.2, -ex / l, 1, 0, 1, concrete);
      mesh.quad(v, v + 1, v + 2, v + 3);
    }
    if (!detail) return;
    const v = low.map(([px, pz]) => put(px, y0, pz, 0, -1, 0, 0, 0, 1, concrete));
    mesh.quad(v[0], v[1], v[2], v[3]);
  }

  if (walls) knit(walls, rails);
  const high = tall.n;
  tall.room(flat.n);
  tall.a.set(flat.a.subarray(0, flat.n), high);
  tall.n += flat.n;
  const out = mesh.done();
  if (out) Object.assign(out, { high, ways });
  return {
    mesh: out,
    wayWalls,
    lamps: Float32Array.from(lamps),
    lifts: Float64Array.from(lifts), // with short numbers a place far out is 2 to 4 mm off: gaps between two pieces, and the edge of a short one stands askew
    tops: Float64Array.from(tops),
    pavements,
    graph: near ? graph(tile, ground, (e) => e.cls <= ROAD.service && !(e.flags & (COVERED | AISLE))) : null,
    walks: near ? graph(tile, ground, (e) => e.cls >= ROAD.plaza && e.cls <= ROAD.steps && !(e.flags & COVERED)) : null,
  };
}

// Where several raised roads meet, the rail of one may end a little before that of the next one begins. Nobody fits through there, but who runs would slip through: a wall goes from
// one end to the other, as high as the higher rail. Not across an opening in the rail of one road: there a footpath may come, however little of it is open.
// rails: where each of them begins in the list of walls, and whose it is
function knit(walls, rails) {
  const ends = [];
  rails.forEach(([r, own], i) => {
    for (const [k, next, last] of [[r, rails[i - 1], 2], [r + 2, rails[i + 1], 0]]) {
      const goesOn = next && Math.hypot(walls[k] - walls[next[0] + last], walls[k + 1] - walls[next[0] + last + 1]) < 0.01;
      if (!goesOn) ends.push({ own, x: walls[k], z: walls[k + 1], low: walls[r + 4], top: walls[r + 5] });
    }
  });
  ends.forEach((a, i) => {
    for (const b of ends.slice(i + 1)) {
      const far = Math.hypot(b.x - a.x, b.z - a.z), low = Math.max(a.low, b.low);
      if (far < NARROW && far > 0.01 && a.own !== b.own && Math.min(a.top, b.top) - low > 0.5) walls.push(a.x, a.z, b.x, b.z, low, Math.max(a.top, b.top));
    }
  });
}

// Columns: half as thick as this, and how far beside the middle they stand. legs above 0: one on each
// side. Below 0: a single one beside the beams, with an arm.
const thickness = (width) => Math.max(0.55, Math.min(1.25, width * 0.085 + 0.25));
const feet = (legs) => (legs > 0 ? [-legs, legs] : [-legs]);

// Where the columns of a tile stand, as x, z, r three times.
export function columnSpots(tile) {
  const out = [], c = tile.columns;
  for (let i = 0; i < c.length; i += 6) {
    const a = c[i + 3] / 100;
    for (const o of feet(c[i + 5] / 10)) out.push(c[i] / 10 - Math.sin(a) * o, c[i + 1] / 10 + Math.cos(a) * o, thickness(c[i + 4] / 10));
  }
  return out;
}

// A road with fewer points: without those that lie this close to the line between their neighbours, in metres.
function thin(e, near) {
  const { pts, n } = e, lift = e.lift ?? new Uint8Array(n), keep = new Uint8Array(n), todo = [[0, n - 1]];
  keep[0] = keep[n - 1] = 1;
  while (todo.length) {
    const [a, b] = todo.pop();
    const ax = pts[a * 2], az = pts[a * 2 + 1], ay = lift[a], dx = pts[b * 2] - ax, dz = pts[b * 2 + 1] - az, dy = lift[b] - ay, l2 = dx * dx + dy * dy + dz * dz || 1;
    let far = near, at = -1;
    for (let i = a + 1; i < b; i++) {
      const x = pts[i * 2] - ax, z = pts[i * 2 + 1] - az, y = lift[i] - ay, t = Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) / l2));
      const d = Math.hypot(x - dx * t, y - dy * t, z - dz * t);
      if (d > far) [far, at] = [d, i];
    }
    if (at > 0) {
      keep[at] = 1;
      todo.push([a, at], [at, b]);
    }
  }
  const left = Array.from(keep.keys()).filter((i) => keep[i]);
  if (left.length === n) return e;
  return { ...e, n: left.length, pts: left.flatMap((i) => [pts[i * 2], pts[i * 2 + 1]]), lift: e.lift && left.map((i) => lift[i]) };
}

// What stands in a list for the place i of a way: 3.5 is half way from its point 3 to its point 4. The list has `size` numbers for each point.
function mid(list, i, size = 1, k = 0) {
  const a = Math.floor(i), v = list[a * size + k];
  return i === a ? v : v + (list[(a + 1) * size + k] - v) * (i - a);
}

// Cuts a way where another road begins or ends beside it. taken(i): is one at the place i? It is asked every few metres, and where the answer
// changes the exact place is looked for. Returns the parts, each as the list of its places, and whether it is taken. Free parts shorter than
// `least` metres are left out, if they do not go on at the end of the way; between two others they belong to these.
// goes: is there anything at its beginning, and at its end?
function parts({ s, n }, taken, least, goes) {
  const out = [], add = (from, to, now) => {
    if (to <= from) return;
    const part = [from];
    for (let i = Math.floor(from) + 1; i < to; i++) part.push(i);
    part.push(to);
    out.push(Object.assign(part, { taken: now }));
  };
  let from = 0, now = taken(0);
  for (let i = 1; i < n; i++) {
    const l = s[i] - s[i - 1], steps = Math.ceil(l / 4);
    for (let k = 1; k <= steps; k++) {
      const here = i - 1 + k / steps;
      if (taken(here) === now) continue;
      let a = i - 1 + (k - 1) / steps, b = here;
      while ((b - a) * l > 0.15) {
        const m = (a + b) / 2;
        if (taken(m) === now) a = m;
        else b = m;
      }
      const to = now ? b : a; // the free part is the shorter one
      add(from, to, now);
      from = to;
      now = !now;
    }
  }
  add(from, n - 1, now);
  return out.filter((part, k) => {
    const first = part[0] === 0, last = part[part.length - 1] === n - 1;
    if (part.taken || (first && last) || (first && goes[0]) || (last && goes[1]) || mid(s, part[part.length - 1]) - mid(s, part[0]) >= least) return true;
    part.taken = !first && !last;
    return part.taken;
  });
}

// A parking lane with a roof is in a house or below it: a pavement does not end there, but goes on over it
const housed = (e) => (e.flags & (AISLE | COVERED)) === (AISLE | COVERED);

// Width of the pavement on one side: -1 left, 1 right. Traffic drives on the left, so on a
// one-way road the right side is the middle of the dual carriageway and only gets a kerb.
export function pavementWidth(e, side) {
  if (e.cls <= ROAD.trunk || e.cls > ROAD.street || e.flags & (LINK | COVERED)) return 0;
  if (e.cls === ROAD.street) return 0.35;
  return e.flags & ONEWAY && side > 0 ? MIDDLE : PAVEMENT;
}

// The same for roads that lie together. The strip between the two halves of a street has only a thin kerb around it, and so has a short road that leads
// through it, on the sides where the strip is. spot: the number of the junction for that of a node, see joints()
export function widthsOf(roads, spot = (node) => node) {
  const strips = new Map(); // the ends of all halves of streets by their junction, each with the direction to the strip
  for (const e of roads) if (pavementWidth(e, 1) === MIDDLE) for (const end of [0, 1]) {
    const arm = armOf(e, end), node = spot(end ? e.b : e.a), k = end ? 1 : -1;
    if (arm) (strips.get(node) ?? strips.set(node, []).get(node)).push([arm.x, arm.z, arm.out[1] * k, -arm.out[0] * k]);
  }
  return (e, side) => {
    const w = pavementWidth(e, side), { pts, n, a, b, ta, tb } = e;
    if (w !== PAVEMENT || !ta || !tb) return w;
    const dx = pts[n * 2 - 2] - pts[0], dz = pts[n * 2 - 1] - pts[1], l = hypot(dx, dz), out = (side * (e.width + w)) / 2 / (l || 1), x = pts[0] + dx / 2 - dz * out, z = pts[1] + dz / 2 + dx * out;
    return l < ISLAND + ta + tb && [a, b].every((node) => strips.get(spot(node))?.some(([px, pz, nx, nz]) => (x - px) * nx + (z - pz) * nz > 1)) ? MIDDLE : w;
  };
}

// How wide the strip of grass on each side of a road is. Roads in town, on bridges and with a roof have none.
export function vergeWidth(e) {
  if (e.lift || e.town || e.cls > ROAD.street || e.cls === ROAD.primary || e.flags & COVERED) return 0;
  return e.cls === ROAD.street ? 2.25 : 4;
}

// Where the ground changes its slope on the way from a to b, as shares of this way. Adds what lies between from and to.
export function bendsOf(ax, az, bx, bz, from, to, out) {
  const cross = (a, b) => {
    const lo = Math.min(a, b), hi = Math.max(a, b);
    for (let g = Math.floor(lo / GRID) + 1; g * GRID < hi; g++) {
      const t = (g * GRID - a) / (b - a);
      if (t > from + 0.001 && t < to - 0.001) out.push(t);
    }
  };
  cross(ax, bx);
  cross(az, bz);
  cross(ax + az, bx + bz);
  return out;
}

// ---------- where one road goes on as another ----------

// The map cuts a road into pieces, and each is drawn by itself. If they all ended square, a wedge would stay open at the outside of every bend between
// two of them, and one would see the grass in it. So where a road goes on as exactly one other, both end in the same slanted line, like two
// sides of a picture frame. This gives for each road with such an end:
//   from, to       the direction in which the other one comes to its first point, and that in which the other one leaves its last point
//   leaves, comes  its own directions there. Both use the same four, or a gap as thin as a hair stays open between them
//   before, after  these other roads
//   start, end     where they meet, if that is not where this one ends
//   sharp          where both end square, and slice() fills the outside of the bend: if it is too sharp for such a line, or if a path meets steps or stripes on the ground
//   tight          at its start and at its end: is one of the two too short to cover what the slanted line takes away from the other one at the inside of the
//                  bend? It would end before that, and there would be grass. Then both end square at the inside
const ALONE = { from: null, to: null, leaves: null, comes: null, before: null, after: null, start: null, end: null, sharp: [], tight: [false, false] };
const SHARP = -0.38; // the cosine of 112 degrees: up to there the corner is less than 1.8 times as far out as the edge, see stretch in trace()
// Metres: shorter roads are not drawn, and what they lead to meets. The points of the map lie 0.1 m apart, and no two of them exactly this far: so
// two tiles that share such a piece agree on it.
export const SHORT = 0.35;

// around: the roads of the tiles around, some go on there. shape(e): a road as it is drawn.
export function joints(roads, around, shape) {
  const places = new Map(), squares = new Map(), pairs = [], same = new Map(), out = new Map(), bits = [], loose = [], slants = [];
  // Roads for cars know the number of the place where they end, footpaths only where it is.
  const place = (e, last) => {
    if (e.cls <= ROAD.service) return last ? e.b : e.a;
    const i = last ? e.n * 2 - 2 : 0;
    return -2 - (Math.round(e.pts[i] * 10) + 10000) * 32768 - (Math.round(e.pts[i + 1] * 10) + 10000);
  };
  const find = (key) => {
    while (same.has(key)) key = same.get(key);
    return key;
  };
  const all = [...roads, ...around].filter((e) => {
    if (Math.abs(e.pts[0] - e.pts[e.n * 2 - 2]) > SHORT || Math.abs(e.pts[1] - e.pts[e.n * 2 - 1]) > SHORT || lengths(e).total >= SHORT) return true;
    const a = find(place(e, false)), b = find(place(e, true));
    if (e.cls <= ROAD.service && e.ta > 0 !== e.tb > 0) bits.push(e.ta > 0 ? [e.a, e.b] : [e.b, e.a]);
    if (a !== b && a !== -1 && b !== -1) same.set(a, b);
    return false;
  });
  all.forEach((e, k) => {
    for (const last of [false, true]) {
      // On the ground steps and stripes stay square. In the air stairs turn like a path, or there would be neither floor nor rail at the outside of the bend
      const square = (e.cls === ROAD.steps || (e.cls > ROAD.service && e.flags & ZEBRA)) && !(e.lift?.[last ? e.n - 1 : 0] > 0.02), list = square ? squares : places;
      const key = same.size ? find(place(e, last)) : place(e, last), first = list.get(key), end = { e, last, own: k < roads.length, other: null, many: false };
      if (key === -1) continue;
      if (!first) list.set(key, end);
      else if (first.other) {
        first.many = true;
        (first.rest ??= []).push(end);
      } else {
        first.other = end;
        if (!square) pairs.push(first);
      }
      if ((last ? e.tb : e.ta) > 0) (first ?? end).many = true; // more roads meet there, see junctions
    }
  });
  // Such a short piece may be all there is between a junction and the road that goes on after it. Then this one belongs to the junction.
  for (const [at, end] of bits) {
    for (const e of all) for (const last of [false, true]) if (e.cls <= ROAD.service && !((last ? e.tb : e.ta) > 0) && place(e, last) === end) loose.push({ e, last, at });
  }
  const of = (e) => out.get(e) ?? out.set(e, { ...ALONE, sharp: [], tight: [false, false] }).get(e);
  for (const [key, q] of squares) {
    const p = places.get(key);
    if (!p?.own || p.other || q.other || p.e.lift || q.e.lift) continue;
    const { way } = arrival(shape(q.e), q.last), own = arrival(shape(p.e), p.last).way;
    if (own[0] * way[0] + own[1] * way[1] > -0.999) of(p.e).sharp.push({ last: p.last, way, wide: q.e.width / 2 });
  }
  // Where more than two raised footpaths meet there is no surface of its own, as at a junction of roads. If there is more than half a turn between one of them and the
  // next one, a wedge would stay open there: these two go on as each other, and the others end square between them.
  const outer = (ends) => {
    if (!ends.every(({ e }) => e.lift && e.cls > ROAD.service)) return null;
    const ways = ends.map((end) => [end, arrival(shape(end.e), end.last).way]).map(([end, way]) => ({ end, turn: Math.atan2(way[1], way[0]) })).sort((a, b) => a.turn - b.turn);
    for (const [k, { end, turn }] of ways.entries()) {
      const next = ways[(k + 1) % ways.length], gap = next.turn - turn + (k + 1 < ways.length ? 0 : 2 * Math.PI);
      if (gap > Math.PI + 0.02) return [end, next.end];
    }
    return null;
  };
  // Only those that are about as high meet there: below a landing another way may end on the ground, see stairs.js
  const twos = (ends) => {
    const floors = [], high = ({ e, last }) => e.lift?.[last ? e.n - 1 : 0] ?? 0;
    for (const end of [...ends].sort((p, q) => high(p) - high(q))) if (floors.length && high(end) - high(floors.at(-1).at(-1)) < AGREE) floors.at(-1).push(end);
    else floors.push([end]);
    if (floors.length < 2 || !ends.every(({ e }) => e.cls > ROAD.service)) return [outer(ends)];
    return floors.map((list) => (list.length === 2 && high(list[0]) > OVER ? list : outer(list)));
  };
  for (const two of pairs.flatMap((first) => (first.many ? (first.rest ? twos([first, first.other, ...first.rest]) : []) : [[first, first.other]]))) {
    if (!two) continue;
    const [p, q] = two;
    let a = arrival(shape(p.e), p.last), b = arrival(shape(q.e), q.last);
    const dx = b.x - a.x, dz = b.z - a.z, far = Math.hypot(dx, dz), at = far > 0.02 ? [a.x + dx / 2, a.z + dz / 2] : null;
    if (far > 1 || Math.abs(a.h - b.h) > AGREE) continue;
    if (at) [a, b] = [arrival(shape(p.e), p.last, at), arrival(shape(q.e), q.last, at)];
    const cos = -(a.way[0] * b.way[0] + a.way[1] * b.way[1]), corner = cos >= SHARP;
    if (corner) slants.push([p, q, (Math.sqrt((1 - cos) / (1 + cos)) * Math.max(p.e.width, q.e.width)) / 2]); // so far along the roads the slanted line reaches
    if (!corner) of(p.own ? p.e : q.e).sharp.push({ last: p.own ? p.last : q.last, way: (p.own ? b : a).way, wide: (p.own ? q : p).e.width / 2 });
    for (const [end, other, { way }, own] of [[p, q, b, a.way], [q, p, a, b.way]]) {
      const meet = of(end.e);
      if (end.last) Object.assign(meet, { end: at }, corner && { to: [-way[0], -way[1]], comes: own, after: other.e });
      else Object.assign(meet, { start: at }, corner && { from: way, leaves: [-own[0], -own[1]], before: other.e });
    }
  }
  const short = ({ e, last }, metres) => { // if it goes on at its other end, too, the next one covers the rest
    const { total, ta, tb } = lengths(shape(e));
    return total - ta - tb < metres && !out.get(e)[last ? 'before' : 'after'];
  };
  for (const [p, q, metres] of slants) if (short(p, metres) || short(q, metres)) for (const { e, last } of [p, q]) out.get(e).tight[last ? 1 : 0] = true;
  return { meets: out, spot: find, loose };
}

// Where a road comes to its last point (or, on the way back, to its first one), how high, and in which direction. at: it is drawn to this place instead.
export function arrival({ pts, n, lift }, last, at = null) {
  const e = last ? n - 1 : 0, step = last ? -1 : 1, [x, z] = at ?? [pts[e * 2], pts[e * 2 + 1]];
  let i = e + step;
  while (i > 0 && i < n - 1 && hypot(x - pts[i * 2], z - pts[i * 2 + 1]) < 0.05) i += step;
  const dx = x - pts[i * 2], dz = z - pts[i * 2 + 1], l = hypot(dx, dz) || 1;
  return { x, z, h: lift?.[e] ?? 0, way: [dx / l, dz / l] };
}

// The direction straight over the line in which a road is cut at its point i, see trace(): between that in which one comes there, and that in which one goes on.
function facing({ pts, n }, i, { from, to, leaves, comes }) {
  const way = (step) => {
    for (let k = i + step; k >= 0 && k < n; k += step) {
      const dx = (pts[k * 2] - pts[i * 2]) * step, dz = (pts[k * 2 + 1] - pts[i * 2 + 1]) * step, l = hypot(dx, dz);
      if (l > 0.05) return [dx / l, dz / l];
    }
    return null;
  };
  const here = way(-1), on = way(1), [a, b] = here && on ? [here, on] : here ? [comes ?? here, to ?? here] : on ? [from ?? on, leaves ?? on] : [[0, 0], [0, 0]];
  const x = a[0] + b[0], z = a[1] + b[1], l = hypot(x, z) || 1;
  return [x / l, z / l];
}

// Follows a road and returns its points with extra ones where the ground changes slope,
// its length so far, and the sideways direction at every point. meet: how it goes on at its ends, see joints(). Also returns
//   more: null, or where the road that it goes on as is wider, for every point how many metres its left and its right edge are further out than half its
//     own width. It gets narrow on the way, or there would be a step in the kerb. taken(x, z, height, next) tells whether another road lies there: then it does not
//   next: [at its start, at its end] for its left side and for its right side, the road that it goes on as. null: there is none, or on this side its corner
//     sticks out beside the end of this one, and it is in the way of a pavement or a rail like any other road
function trace(e, ground, meet, taken) {
  const px = [], pz = [], ph = [], fold = [], { total, ta, tb } = lengths(e); // fold: is a point only there because the ground has a fold?
  let ex = 0, ez = 0, eh = 0;
  if (total < SHORT) return null;
  const ends = [meet.before, meet.after], wider = ends.map((other) => (other && e.cls <= ROAD.service ? Math.max(0, (other.width - e.width) / 2) : 0));
  const tapers = wider.map((d) => Math.min(d * TAPER, NARROWS, (total - ta - tb) * 0.45)), steep = tapers.map((l, end) => l < wider[end] * STEEP);
  const narrow = [tapers[0], total - tapers[1]].filter((_, end) => wider[end] && !steep[end]); // so far along the road it has its own width
  let run = 0;
  for (let i = 1; i < e.n; i++) {
    const k = i * 2;
    const ax = e.pts[k - 2], az = e.pts[k - 1], bx = e.pts[k], bz = e.pts[k + 1];
    const ha = e.lift ? e.lift[i - 1] : 0, hb = e.lift ? e.lift[i] : 0;
    const l = hypot(bx - ax, bz - az);
    if (l < 0.02) continue;
    const from = Math.max(0, (ta - run) / l), to = Math.min(1, (total - tb - run) / l);
    const own = narrow.length ? [from, ...narrow.map((d) => (d - run) / l).filter((t) => t > from && t < to), to] : [from, to], cuts = [...own];
    run += l;
    if (from >= 1 || to <= 0) continue;
    if (ha < 0.02 || hb < 0.02 || l > 20) bendsOf(ax, az, bx, bz, from, to, cuts);
    if (cuts.length > 2) cuts.sort((a, b) => a - b);
    for (const t of cuts) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const m = px.length;
      [ex, ez, eh] = [x, z, ha + (hb - ha) * t];
      if (m && hypot(px[m - 1] - x, pz[m - 1] - z) < 0.05) {
        if (own.includes(t)) fold[m - 1] = false;
        continue;
      }
      fold.push(!own.includes(t));
      px.push(x);
      pz.push(z);
      ph.push(eh);
    }
  }
  const n = px.length;
  if (n < 2) return null;
  // It ends where it ends, also if the ground bends just before that.
  [px[n - 1], pz[n - 1]] = meet.end ?? [ex, ez];
  ph[n - 1] = eh;
  fold[n - 1] = false;
  if (meet.start) [px[0], pz[0]] = meet.start;
  const s = new Float32Array(n), more = narrow.length ? new Float32Array(n * 2) : null, next = [[...ends], [...ends]];
  const left = new Float32Array(n * 2), right = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    if (i) s[i] = s[i - 1] + hypot(px[i] - px[i - 1], pz[i] - pz[i - 1]);
    let a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    while (fold[a]) a--; // a fold lies in the straight line between two points of the road, but not if one of these has moved, see `start` and `end`
    while (fold[b]) b++;
    let d1x = px[i] - px[a], d1z = pz[i] - pz[a], d2x = px[b] - px[i], d2z = pz[b] - pz[i];
    const l1 = hypot(d1x, d1z), l2 = hypot(d2x, d2z);
    if (!l1) [[d1x, d1z], [d2x, d2z]] = [meet.from ?? [d2x / l2, d2z / l2], meet.leaves ?? [d2x / l2, d2z / l2]];
    else if (!l2) [[d1x, d1z], [d2x, d2z]] = [meet.comes ?? [d1x / l1, d1z / l1], meet.to ?? [d1x / l1, d1z / l1]];
    else [d1x, d1z, d2x, d2z] = [d1x / l1, d1z / l1, d2x / l2, d2z / l2];
    let mx = d1x + d2x, mz = d1z + d2z;
    const ml = hypot(mx, mz) || 1;
    mx /= ml;
    mz /= ml;
    const stretch = Math.min(1.8, 1 / Math.max(0.2, mx * d1x + mz * d1z));
    left[i * 2] = mz * stretch;
    left[i * 2 + 1] = -mx * stretch;
    right[i * 2] = -mz * stretch;
    right[i * 2 + 1] = mx * stretch;
    const end = i === 0 ? 0 : 1;
    if ((i && i < n - 1) || !meet.tight[end]) continue;
    const inside = d1x * d2z - d1z * d2x > 0 ? 1 : 0, [ox, oz] = end ? [d1x, d1z] : [d2x, d2z]; // 0 left, 1 right, and its own direction
    if (inside) right.set([-oz, ox], i * 2);
    else left.set([oz, -ox], i * 2);
    next[inside][end] = null;
  }
  // A fold close to a slanted end gets the same slant. If it went straight across there, the edge at the inside of the bend would run back from it to the end.
  // A raised footpath does not need that, see cutCorners(): its rail would get a step there
  for (const end of [0, 1]) if (ends[end] && !(e.lift && e.cls > ROAD.service)) {
    const own = end ? n - 1 : 0, step = end ? -1 : 1, far = Math.sqrt(Math.max(0, left[own * 2] ** 2 + left[own * 2 + 1] ** 2 - 1, right[own * 2] ** 2 + right[own * 2 + 1] ** 2 - 1)) * (e.width / 2 + wider[end] + PAVEMENT);
    for (let i = own + step; fold[i] && Math.abs(s[i] - s[own]) < far; i += step) for (const dir of [left, right]) dir.copyWithin(i * 2, own * 2, own * 2 + 2);
  }
  for (const end of [0, 1]) if (wider[end]) for (const [k, dir] of [left, right].entries()) {
    const own = end ? n - 1 : 0, step = end ? -1 : 1, at = (i) => wider[end] * (1 - Math.abs(s[i] - s[own]) / tapers[end]), edge = (i, q) => (q ? pz : px)[i] + dir[i * 2 + q] * (e.width / 2 + Math.max(0, at(i)));
    let busy = steep[end], i = own;
    for (; !busy && at(i) > 0.01; i += step) busy = !!taken((edge(i, 0) + edge(i + step, 0)) / 2, (edge(i, 1) + edge(i + step, 1)) / 2, (ph[i] + ph[i + step]) / 2, ends[end]);
    if (busy && ph[own] <= UP) next[k][end] = null; // in the air a rail stands across the end of the wider one there, see partly()
    else if (!busy) for (i = own; at(i) > 0.01; i += step) more[i * 2 + k] = at(i);
  }
  void ground;
  return { x: px, z: pz, h: ph, s, n, left, right, fold, more, next };
}

// How many metres further out than half its width the edge of a line is at its point i, on the side k, 0 left or 1 right: see `more` in trace().
const extra = ({ more }, i, k) => (more ? more[i * 2 + k] : 0);
// Where the edge of a line is at its point i, on the side k, so many metres from the middle: [x, z, nx, nz], nx and nz lead outwards. See also cutCorners().
const rim = ({ x, z, left, right, rims }, i, k, reach) => {
  const dir = k ? right : left, nx = dir[i * 2], nz = dir[i * 2 + 1];
  return rims?.[k][i] ?? [x[i] + nx * reach, z[i] + nz * reach, nx, nz];
};
// Does a footpath turn between its points i - 1 and i? There it is not cut square, and a straight strip would be no floor for it, see floors(): its floor is what is
// drawn. So it is where it is very short: its strip would end a hair before the next floor.
const turns = ({ s, left, right, rims }, i) => !!rims && (s[i] - s[i - 1] < 0.3
  || [i - 1, i].some((j) => rims[0][j] || rims[1][j] || Math.max(Math.hypot(left[j * 2], left[j * 2 + 1]), Math.hypot(right[j * 2], right[j * 2 + 1])) > 1.0005));

// How a footpath leans at the points of its line, where it lies on a raised road: so many metres up for each metre to x and to z, see reachRoads() in stairs.js. In between it changes evenly.
function leanOf({ pts, lean, n }, { s, n: many }) {
  const out = new Float32Array(many * 2), long = (j) => Math.hypot(pts[j * 2] - pts[j * 2 - 2], pts[j * 2 + 1] - pts[j * 2 - 1]);
  for (let i = 0, j = 1, from = 0; i < many; i++) {
    while (j < n - 1 && s[i] > from + long(j)) from += long(j++);
    const t = Math.min(1, (s[i] - from) / (long(j) || 1));
    for (const q of [0, 1]) out[i * 2 + q] = lean[j * 2 - 2 + q] * (1 - t) + lean[j * 2 + q] * t;
  }
  return out;
}
// So much higher than the middle is a place there, dx and dz metres away from the point i.
const leaning = ({ lean }, i, dx, dz) => (lean ? lean[i * 2] * dx + lean[i * 2 + 1] * dz : 0);

// The same line for one of its sides: where its edge lies further out there, its points move with it.
function outwards(line, k) {
  const { x, z, left, right, more } = line, dir = k ? right : left;
  return more ? { ...line, x: x.map((v, i) => v + dir[i * 2] * more[i * 2 + k]), z: z.map((v, i) => v + dir[i * 2 + 1] * more[i * 2 + k]) } : line;
}

// The outside of a very sharp bend is like a slice of a cake: from the square end of a road to that of the one that it goes on as. bend: last: is it at its
// last point, way: the direction in which the other one comes there, wide: half the width of that one. Gives { i, side, ux, uz, rim }: its tip is the point i
// of the line, it lies on this side, -1 left or 1 right for somebody who comes there along u, and these are five corners of its rim.
function sliceOf({ x, z, left }, half, { last, way, wide }) {
  const i = last ? x.length - 1 : 0, k = last ? 1 : -1, ux = -left[i * 2 + 1] * k, uz = left[i * 2] * k;
  const side = ux * way[1] - uz * way[0] < 0 ? -1 : 1, turn = Math.acos(Math.max(-1, Math.min(1, -ux * way[0] - uz * way[1]))), from = Math.atan2(uz, ux) + (side * Math.PI) / 2;
  const rim = [0, 1, 2, 3, 4].map((j) => {
    const a = from - (side * turn * j) / 4, r = half + ((wide - half) * j) / 4;
    return [x[i] + Math.cos(a) * r, z[i] + Math.sin(a) * r];
  });
  return { i, side, ux, uz, rim };
}

// Is this the first or the last point of a road?
const endsAt = ({ pts, n }, x, z) => (pts[0] === x && pts[1] === z) || (pts[n * 2 - 2] === x && pts[n * 2 - 1] === z);

// The number of the piece of a way that lies so many metres from its start.
function flightAt({ pts, n }, to) {
  let i = 1;
  for (let s = 0; i < n - 1; i++) if ((s += Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1])) > to) break;
  return i;
}

// What is known about a place at the edge of a raised road, see raise(), so far on the way from p to q: t from 0 to 1.
function mix(p, q, t) {
  const at = (a, b) => a + (b - a) * t;
  return {
    h: at(p.h, q.h), s: at(p.s, q.s), mx: at(p.mx, q.mx), mz: at(p.mz, q.mz), nx: at(p.nx, q.nx), nz: at(p.nz, q.nz), ix: at(p.ix, q.ix), iz: at(p.iz, q.iz), ex: at(p.ex, q.ex), ez: at(p.ez, q.ez),
    y: at(p.y, q.y), ox1: at(p.ox1, q.ox1), oz1: at(p.oz1, q.oz1), up: at(p.up, q.up), down: at(p.down, q.down),
  };
}

// Goes along a line from one place to another and asks at every step what is there. Gives the parts where it is the same, as [up to where, what].
// fine: so exactly it finds the places where that changes.
function runs(what, from, to, steps, fine) {
  const parts = [];
  let last = from, was = what(from);
  for (let k = 1; k <= steps; k++) {
    const next = from + ((to - from) * k) / steps, now = what(next);
    if (now !== was) {
      let a = last, b = next;
      while (b - a > fine) {
        const m = (a + b) / 2;
        if (what(m) === was) a = m;
        else b = m;
      }
      parts.push([a, was]);
      was = now;
    }
    last = next;
  }
  parts.push([to, was]);
  return parts;
}

// The network of roads for traffic, or of footpaths for people, in world positions.
function graph(tile, ground, wanted) {
  const edges = [], pts = [];
  for (const e of tile.roads) {
    if (!wanted(e)) continue;
    edges.push(e.a, e.b, e.cls, e.flags, e.lanes, e.width * 10, e.name, pts.length / 3, e.n);
    for (let i = 0; i < e.n; i++) {
      const x = e.pts[i * 2], z = e.pts[i * 2 + 1];
      pts.push(tile.ox + x, tile.oz + z, ground(x, z) + (e.lift ? e.lift[i] : 0));
    }
  }
  return { edges: Int32Array.from(edges), pts: Float32Array.from(pts) };
}
