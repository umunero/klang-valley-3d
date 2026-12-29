// Builds roads, pavements, junctions, flyovers with their columns, and street lamp positions.
// Lane markings and paving are drawn by the road material, which gets the position across and
// along the road for every point.

import { AISLE, COVERED, LINK, ONEWAY, ROAD, ZEBRA } from '../../shared/kinds.js';
import { armOf, lengths, onArm, rimsOf, stepsOf, surfaceOf } from './junctions.js';
import { Grow, MeshData } from './mesh.js';
import { KERB } from './walls.js';

// Kinds of surface, shared with the road material.
export const SURFACE = { road: 0, junction: 1, pavement: 2, path: 3, steps: 4, concrete: 5, zebra: 6, rail: 7, plaza: 8, kerb: 9, dirt: 10 };

// Raised roads: how thick they are, how high the rail is, and up to which height they are solid below,
// because nobody could walk there. The first number is for roads for cars, the second for footpaths.
const THICK = [1.1, 0.45], RAIL = [0.85, 1.05];
export const SOLID = THICK.map((thick) => thick + 2);
const LOW = [0, 0.02, -0.03]; // metres: so high above the floor its edge is in an opening of the rail, see gate(): a threshold, or below the other road
const TOUCH = 1.6; // metres: two roads whose heights differ by more are not in each other's way
const STEP = 0.4; // metres: beside a road that lies so much lower there is a rail
export const OVER = 0.15; // metres: where a raised road or footpath is no higher than this one gets on and off it at its sides, too
const HUMP = 0.55; // metres: a footpath that is down again without being higher than this has no rail. One steps on to it from anywhere, see solids.js
const GRID = 62.5; // size of the ground triangles
const UNDER = 0.3; // metres that a road goes on below a junction, which lies a little higher: or one would look under its edge and see a thin line of grass
const BEND = 0.01; // metres that a pavement may be off the ground between two of its points: fewer triangles
export const NARROWS = 6; // metres: a road that is less wide than the one that it goes on from begins as wide, and has its own width after so many at the latest
const PAVEMENT = 2.4; // how wide the pavement of a street in town is
const NEXT = 8; // metres: so close to its end the road that this one goes on as is no other road
const TAPER = 3, STEEP = 0.7; // for each metre by which it gets narrower on a side it needs so many, and at least so many. With less room it keeps the corner of the map

// detail 2: everything, 1 and 0: only raised roads, as they look from far away. plain: for weak devices,
// with fewer points and without the smallest kerbs. The triangles of everything that stands up come first, `high` numbers of
// them: only these throw shadows worth drawing.
export function buildRoads(tile, terrain, detail, walls, plain = false) {
  const mesh = new MeshData(Int16Array, 4);
  const flat = mesh.idx, tall = new Grow(Uint32Array, 8192);
  const { ox, oz } = tile;
  const ground = (x, z) => terrain.at(ox + x, oz + z);
  const lamps = [];
  const lifts = []; // floors to walk on, nine numbers each: x, z and height of both ends of its middle line, half the width, and how much higher than the middle the left edge is at both ends
  const tops = []; // more floors, triangles: of raised junctions, and of raised roads where they are drawn higher because the ground is folded there, see lay(). x, z and height of each corner
  const pavements = []; // the tops of those one can walk on, and of the kerb stones where there is none, four corners each
  const near = detail === 2;
  // The rail of a raised road has an outside, a top and an inside. Without a top it is as thin as paper.
  const faces = near && !plain ? [0, 2, 4] : detail ? [0, 4] : [0], deep = faces.length > 2 ? 0.3 : 0;

  // Every road for cars, also those just behind the border of this tile, to find out where a pavement or barrier would block another
  // road, and every raised footpath, to leave an opening in the rails where two of them meet. Those with a roof have a list of their own.
  // flyovers: the raised roads once more, for places high above the ground. trails: the footpaths on the ground. landings: how many raised footpaths
  // come down at a place.
  const grid = new Map(), flyovers = new Map(), decks = new Map(), roofs = new Map(), trails = new Map(), landings = new Map();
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
      if (e.flags & COVERED && e.cls <= ROAD.service) continue;
      const maps = e.cls <= ROAD.service ? (e.lift ? [grid, flyovers] : [grid]) : [e.lift ? (e.flags & COVERED ? roofs : decks) : trails];
      for (let i = 1; i < e.n; i++) {
        const k = i * 2;
        const s = [e.pts[k - 2], e.pts[k - 1], e.pts[k], e.pts[k + 1], e.width / 2, e.lift ? e.lift[i - 1] : 0, e.lift ? e.lift[i] : 0, e];
        s.push(i === 1 && e.ta > 0, i === e.n - 1 && e.tb > 0); // does it end there, at its first or last point, in the middle of a junction?
        if (e.cls > ROAD.service && s[5] < 0.06 !== s[6] < 0.06) {
          const foot = s[5] < 0.06 ? `${s[0]},${s[1]}` : `${s[2]},${s[3]}`;
          landings.set(foot, (landings.get(foot) ?? 0) + 1);
        }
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
  // rail: for a rail, how high the road is that it belongs to. Another road lies in its way only if it is no step lower and not higher than the rail. Just
  // beyond the end of a road there is none.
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
        const y = ground(x + ex, z + ez) + up, past = along < 0 ? -along : Math.max(0, along - l2), k = along < 0 ? 0 : 2;
        if (y < rail - STEP || y > rail + RAIL[0] || (past * past > 0.25 * l2 && endsAt(s[7], s[k], s[k + 1]))) continue;
      }
      return s;
    }
    return null;
  };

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

  // Is a place below a steel footbridge? A street lamp would go through its floor.
  const under = (x, z) => (decks.get(cell(x, z)) ?? []).some((s) => {
    const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1)));
    return s[7].steel && Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z) < 2.6;
  });

  // Is a place on another raised footpath at about the same height?
  const joined = (x, z, h, own) => {
    for (const s of decks.get(cell(x, z)) ?? []) {
      if (s[7] === own) continue;
      const dx = s[2] - s[0], dz = s[3] - s[1], l = Math.hypot(dx, dz);
      if (l < 0.05) continue;
      const along = ((x - s[0]) * dx + (z - s[1]) * dz) / l, beside = Math.abs((x - s[0]) * dz - (z - s[1]) * dx) / l;
      if (along > -0.05 && along < l + 0.05 && beside < s[4] && Math.abs(s[5] + ((s[6] - s[5]) * along) / l - h) < 1.2) return true;
    }
    return false;
  };

  // Does a raised footpath with a roof go on at this place of the edge of another one? y: the height of the edge. Its floor may be lower:
  // stairs begin in the middle of a bridge, and at its edge they are some steps down. But it may be only one step higher, or people
  // would walk off below it and fall.
  const onward = (x, z, y, own) => {
    for (const s of roofs.get(cell(x, z)) ?? []) {
      const dx = s[2] - s[0], dz = s[3] - s[1], l = Math.hypot(dx, dz), t = ((x - s[0]) * dx + (z - s[1]) * dz) / (l * l);
      if (s[7] === own || l < 0.05 || t < 0 || t > 1 || Math.abs((x - s[0]) * dz - (z - s[1]) * dx) / l > s[4]) continue;
      const up = ground(s[0] + dx * t, s[1] + dz * t) + s[5] + (s[6] - s[5]) * t - y;
      if (up < 0.5 && up > -1) return true;
    }
    return false;
  };

  // Does a footpath on the ground lead over this edge of a raised road, where it is only a step high? Not one that runs along it. ex, ez, y: the edge,
  // x, z: a little further out
  const walked = (x, z, ex, ez, y) => {
    if (y - ground(x, z) > STEP) return false;
    const nx = x - ex, nz = z - ez, least = Math.hypot(nx, nz) * 0.35;
    for (const s of trails.get(cell(x, z)) ?? []) {
      const dx = s[2] - s[0], dz = s[3] - s[1], l = Math.hypot(dx, dz), along = (x - s[0]) * dx + (z - s[1]) * dz;
      if (along > 0 && along < l * l && Math.abs((x - s[0]) * dz - (z - s[1]) * dx) < s[4] * l && Math.abs(dx * nx + dz * nz) > least * l) return true;
    }
    return false;
  };

  // Is it beside a foot of this footpath where others come down, too? With rails from the ground on they would close the way on to it for each other.
  const shared = (x, z, { pts, lift, n, width }) => {
    for (let i = 0; i < n; i++) if (lift[i] < 0.06 && Math.hypot(pts[i * 2] - x, pts[i * 2 + 1] - z) < width / 2 + 0.6 && landings.get(`${pts[i * 2]},${pts[i * 2 + 1]}`) > 1) return true;
    return false;
  };

  // Is there an opening in the rail at this place of a raised road? 0: no, 1: a footpath leads through it, 2: the road is one for cars, and another
  // one lies in the way of the rail. px, pz: the outside of the rail, ph: metres above the ground, ex, ez, y: the edge of the floor. next: see blocked()
  const gate = (px, pz, ph, e, ex, ez, y, next = null) => {
    if (joined(px, pz, ph, e) || onward(ex, ez, y, e) || walked(px, pz, ex, ez, y)) return 1;
    if (e.cls > ROAD.service) return blocked(px, pz, ph, e, 0.2) || shared(px, pz, e) ? 1 : 0;
    return blocked(px, pz, ph, e, -0.05, next, y) || blocked(ex, ez, ph, e, -0.05, next, y) ? 2 : 0;
  };

  const put = (x, y, z, nx, ny, nz, across, along, half, code) => {
    const long = Math.max(1, Math.abs(nx), Math.abs(nz)); // in a bend the way to the side is longer than 1, and the mesh cannot store that
    const v = mesh.vert(x, y, z, nx / long, ny / long, nz / long);
    mesh.setA(across * 100, (along % 1600) * 20, half * 100, code);
    return v;
  };

  // Lays a piece on the ground, which is folded along the edges of its triangles: there it is cut, or grass would come through the road.
  // ring: the numbers of its corners in the mesh. FLAT: metres, a fold that lifts it less is left out.
  // high: some of its corners are above the ground. An edge at such a corner is straight, and is lifted only where the ground would come through.
  // floor: one walks on just what is drawn here, see turns()
  const FLAT = plain ? 0.004 : 0.0002;
  const least = new Float64Array(3), most = new Float64Array(3);
  let lifted = false; // does this piece lie higher at a fold than it would without it?
  const lay = (ring, high = false, floor = false) => {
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
          lay([ring[0], ring[1], ring[2]], high, floor);
          lay([ring[0], ring[2], ring[3]], high, floor);
          return;
        }
        parts = (parts ?? [ring]).flatMap((p) => halves(p, k, g * GRID, high));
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
  const halves = (ring, k, line, high) => {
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
    if (cuts.length && !long && !through && (bend * here * there) / (here + there) < FLAT) return [ring];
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
  // of its ends arrives, 0 its start or 1 its end, at: the number of the junction. w, w2: how wide its pavements are, at the corners a and b
  const junctions = new Map();
  const arrive = (e, { x, z, h, left, right, n }, end, at, loose = false) => {
    const arm = armOf(shape(e), end, loose), i = end ? n - 1 : 0, half = e.width / 2, node = spot(at);
    if (!arm) return;
    const [a, b] = (end ? [right, left] : [left, right]).map((dir) => [x[i] + dir[i * 2] * half, z[i] + dir[i * 2 + 1] * half]);
    if (!junctions.has(node)) junctions.set(node, []);
    junctions.get(node).push({ ...arm, e, x: x[i], z: z[i], h: h[i], a, b, w: pavementWidth(e, end ? 1 : -1), w2: pavementWidth(e, end ? -1 : 1) });
  };
  const drawn = (e) => near || (e.lift && e.cls <= ROAD.service && !(e.flags & AISLE));
  const shapes = new Map();
  const shape = (e) => {
    if (near && (!plain || e.lift)) return e;
    if (!shapes.has(e)) shapes.set(e, thin(e, near ? 0.2 : detail ? 0.5 : 1.5));
    return shapes.get(e);
  };
  const { meets, spot, loose } = joints(tile.roads.filter(drawn), (tile.beyond?.roads ?? []).filter(drawn), shape);

  for (const [number, e] of tile.roads.entries()) {
    if (!drawn(e)) continue;
    const meet = meets.get(e) ?? ALONE;
    let line = trace(shape(e), ground, meet, (x, z, h, next) => near && blocked(x, z, h, e, 0, next));
    if (!line) continue;
    mesh.idx = e.lift ? tall : flat;
    const half = e.width / 2;
    const drive = e.cls <= ROAD.service;
    if (e.lift) line = split(e, line);
    if (e.lift && near && !drive) line.rims = corners(line, half);
    const { x, z, h, s, n, left, right, fold } = line;
    const surface = e.flags & ZEBRA ? SURFACE.zebra : drive ? SURFACE.road : e.cls === ROAD.plaza ? SURFACE.plaza : e.cls === ROAD.steps ? SURFACE.steps : e.cls === ROAD.track ? SURFACE.dirt : SURFACE.path;
    const code = Math.min(e.cls, 15) | (Math.min(e.lanes, 7) << 4) | (e.flags & ONEWAY ? 128 : 0) | (surface << 8);
    // Two that lie on each other get a fixed order, or it is chance which one is seen: slip roads, one direction, the other one, and then by
    // their number. All that is about a millimetre, the classes in the road material are as much apart.
    const order = ((e.flags & LINK ? 0 : x[n - 1] - x[0] > 0 ? 8 : 4) + (number % 4)) * 0.0001;
    const height = (i, px, pz) => (h[i] > 0.02 ? ground(x[i], z[i]) + h[i] : ground(px, pz)) + order;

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
        else if (Math.max(h[i - 1], h[i]) > 0.05 && turns(line, i)) wind(prev, a, s[i - 1], s[i], half, code);
        else lay([prev, prev + 1, a + 1, a], !low || !before);
        if (line.more) beside(line, from, i, half, height, code, !low || !before);
      }
      prev = a;
      from = i;
      before = low;
    }
    for (const { last, way, wide } of meet.sharp) slice(line, last ? n - 1 : 0, last, half, way, wide, height, code);
    if (drive) for (const end of [0, 1]) {
      if (!near && e.lift[end ? e.n - 1 : 0] < 0.06) continue; // the streets that it meets there are not drawn
      if ((end ? e.tb : e.ta) > 0) arrive(e, line, end, end ? e.b : e.a);
    }

    if (e.lift) {
      raise(e, line, half, drive, height);
      if (near) floors(line, half, drive);
    }
    if (!near || !drive || e.flags & (COVERED | AISLE)) continue;

    // Pavements beside town roads, a kerb beside small streets, rails beside highways. Those of a ramp are on the ground, too: over the stairs
    // and in the rooms of a station they are cut out like all others, see cut.js.
    mesh.idx = flat;
    for (const [k, dir] of [left, right].entries()) {
      const side = k ? 1 : -1, w = pavementWidth(e, side), highway = e.cls <= ROAD.trunk;
      if (!highway && (!w || (plain && w < 0.4))) continue;
      const next = line.next[k], goes = [meet.before, meet.after];
      let way = { ...outwards(line, k), dir };
      const off = (i, d) => [mid(way.x, i) + mid(way.dir, i, 2) * d, mid(way.z, i) + mid(way.dir, i, 2, 1) * d]; // d metres beside the place i, see parts()
      const out = highway ? 0.35 : w * 0.6; // so far beside the road it is asked for others
      const taken = (i) => { // is another road there, or is this one a bridge there?
        const high = mid(way.h, i), place = off(i, half + out);
        return high > 0.1 || !!blocked(...place, high, e, highway ? 0.6 : 0.1, goesOn(line, k, mid(way.s, i), ...place));
      };
      // The edge of the road at the place i, or `on` metres further on, and the next road beside it, see gap().
      const edgeAt = (i, on = 0, only = null) => {
        const nx = mid(way.dir, i, 2), nz = mid(way.dir, i, 2, 1), [ex, ez] = off(i, half), px = ex + side * nz * on, pz = ez - side * nx * on;
        return { px, pz, nx, nz, v: -1, wide: 0, road: null, ...(mid(way.h, i) > 0.1 ? null : gap(px, pz, nx, nz, e, px + nx * out, pz + nz * out, only)) };
      };
      // Where the next road is so close that there is no room for a pavement, asphalt closes the gap. It is higher than a footpath and lower than both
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
          for (let q = 1; q <= steps; q++) here = add(edgeAt(a + ((b - a) * q) / steps));
        }
        const after = to === way.n - 1 && e.tb > 0 && passes(here, e.b);
        if (after) for (let d = 3; d < e.tb + 3; d += 3) add(edgeAt(to, Math.min(d, e.tb), after));
      };
      // The places that a pavement needs. As high as a kerb, it may leave out what the ground does by less than BEND.
      const even = (part, w) => {
        const up = part.map((i) => [half, half + w].map((d) => ground(...off(i, d)))), at = part.map((i) => mid(way.s, i));
        let from = 0;
        return part.filter((_, k) => {
          let straight = k > 0 && k < part.length - 1; // from the last one that stays to the next one?
          for (let q = from + 1; straight && q <= k; q++) {
            const t = (at[q] - at[from]) / (at[k + 1] - at[from]);
            straight = way.fold[part[q]] && up[q].every((y, j) => Math.abs(up[from][j] + (up[k + 1][j] - up[from][j]) * t - y) < BEND);
          }
          if (!straight) from = k;
          return !straight;
        });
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
      if (highway) {
        for (const part of parts(way, taken, 4, goes)) {
          if (part.taken) fill(part);
          else rail(part, way, half + 0.35, off);
        }
        continue;
      }
      way = shifted(way, dir, half + w / 2);
      const kind = (w > 1 ? SURFACE.pavement : SURFACE.kerb) << 8, edge = SURFACE.kerb << 8;
      for (const part of parts(way, taken, w > 1 ? 4 : 1.5, goes)) {
        if (part.taken) fill(part);
        if (part.taken || (plain && w < 1)) continue;
        let last = -1, lax = 0, laz = 0, lbx = 0, lbz = 0;
        for (const i of even(part, w)) {
          const [ax, az] = off(i, half - 0.02), [bx, bz] = off(i, half + w);
          const nx = -mid(way.dir, i, 2), nz = -mid(way.dir, i, 2, 1), v = kerbstone(ax, az, bx, bz, nx, nz, mid(way.s, i), w, kind);
          if (last >= 0) {
            pave(last, v, side);
            pavements.push(lax, laz, lbx, lbz, bx, bz, ax, az);
          }
          if (w > 1 && !Number.isInteger(i)) { // it ends in front of another road, with a step
            const back = i === part[0] ? -1 : 1, ya = ground(ax, az), yb = ground(bx, bz), ex = -nz * side * back, ez = nx * side * back; // to that road
            const u = put(ax, ya - 0.05, az, ex, 0.3, ez, 0, 0, w, edge);
            put(ax, ya + KERB, az, ex, 0.3, ez, 0.1, 0, w, edge);
            put(bx, yb + KERB, bz, ex, 0.3, ez, 0.1, w, w, edge);
            put(bx, yb - 0.05, bz, ex, 0.3, ez, 0, w, w, edge);
            if (side * back > 0) mesh.quad(u, u + 1, u + 2, u + 3);
            else mesh.quad(u + 3, u + 2, u + 1, u);
          }
          last = v;
          [lax, laz, lbx, lbz] = [ax, az, bx, bz];
        }
      }
    }

    // Street lamps.
    if (e.cls <= ROAD.street && s[n - 1] > 16) {
      const every = 36;
      const two = !(e.flags & ONEWAY) && e.width > 9;
      for (let d = 8, k = 0; d < s[n - 1] - 4; d += every, k++) { // the road material paints the light on the same spots
        const side = two && k % 2 ? 1 : -1;
        let i = 1;
        while (i < n - 1 && s[i] < d) i++;
        const l = s[i] - s[i - 1] || 1, t = (d - s[i - 1]) / l;
        const nx = (-side * (z[i] - z[i - 1])) / l, nz = (side * (x[i] - x[i - 1])) / l; // to this side of the road
        const px = x[i - 1] + (x[i] - x[i - 1]) * t, pz = z[i - 1] + (z[i] - z[i - 1]) * t;
        const lift = h[i - 1] + (h[i] - h[i - 1]) * t;
        const o = half + (lift > 0.5 ? 0.25 : 0.9);
        const lx = px + nx * o, lz = pz + nz * o;
        if (blocked(lx, lz, lift, e, 0.3) || under(lx, lz)) continue;
        lamps.push(lx, (lift > 0.5 ? ground(px, pz) + lift : ground(lx, lz)) + (lift > 0.5 ? 0.6 : 0), lz, Math.atan2(-nz, -nx));
      }
    }
  }

  // The pavement or the kerb at one place: a at the street, b behind it. nx, nz: towards the street, along: metres along it, w: how wide it is
  function kerbstone(ax, az, bx, bz, nx, nz, along, w, kind = SURFACE.pavement << 8) {
    const ya = ground(ax, az), yb = ground(bx, bz), edge = SURFACE.kerb << 8;
    const v = put(ax, ya - 0.05, az, nx, 0.3, nz, 0, along, w, edge);
    put(ax, ya + KERB, az, nx, 0.3, nz, 0.1, along, w, edge);
    put(ax, ya + KERB, az, 0, 1, 0, 0, along, w, kind);
    put(bx, yb + KERB, bz, 0, 1, 0, w, along, w, kind);
    put(bx, yb + KERB, bz, -nx, 0.2, -nz, 0, along, w, edge);
    put(bx, yb - 0.2, bz, -nx, 0.2, -nz, 0.1, along, w, edge);
    return v;
  }

  // Between two such places, on the side -1 left or 1 right of the way from u to v: the step up, the top, the step down behind it
  function pave(u, v, side) {
    for (const q of plain ? [0, 2] : [0, 2, 4]) {
      if (side > 0) mesh.quad(u + q, u + q + 1, v + q + 1, v + q);
      else mesh.quad(u + q + 1, u + q, v + q, v + q + 1);
    }
  }

  // A piece of a raised footpath that turns, from the two corners u and u + 1 to v and v + 1. On stairs one edge is much steeper than the other there. Two triangles
  // would have a fold in the middle, up to 60 cm deep, so it is cut more often, and the steps go round the corner evenly. One walks on just that. from, to: metres along it
  // up: 1 for the steps, -1 for the underside. It goes round in the same way, or it would come through the steps
  function wind(u, v, from, to, half, code, up = 1) {
    const p = (i, k) => mesh.pos.a[i * 3 + k], long = (q) => Math.hypot(p(v + q, 0) - p(u + q, 0), p(v + q, 2) - p(u + q, 2)), a = long(0), b = long(1);
    const cuts = Math.max(1, Math.ceil((Math.abs(p(v, 1) - p(u, 1)) * Math.abs(a - b)) / (a + b) / 0.16)); // so the fold is never deeper than 8 cm
    for (let k = 1, last = u; k <= cuts; k++) {
      const t = k / cuts, at = (q, j) => p(u + q, j) + (p(v + q, j) - p(u + q, j)) * t;
      const next = k < cuts ? put(at(0, 0), at(0, 1), at(0, 2), 0, up, 0, -half, from + (to - from) * t, half, code) : v;
      if (k < cuts) put(at(1, 0), at(1, 1), at(1, 2), 0, up, 0, half, from + (to - from) * t, half, code);
      if (up > 0) lay([last, last + 1, next + 1, next], true, true);
      else mesh.quad(last, next, next + 1, last + 1);
      last = next;
    }
  }

  // Where a road gets narrow, see trace(), its surface goes on out to the slanted edges, from its point i to its point m. Dust and the line at the kerb
  // follow them. high: see lay()
  function beside({ x, z, s, left, right, more }, i, m, half, height, code, high) {
    for (const [k, dir] of [left, right].entries()) {
      if (!more[i * 2 + k] && !more[m * 2 + k]) continue;
      const ring = [];
      for (const [j, out] of k ? [[i, 0], [i, 1], [m, 1], [m, 0]] : [[i, 1], [i, 0], [m, 0], [m, 1]]) {
        const d = more[j * 2 + k], w = half + d * out, px = x[j] + dir[j * 2] * w, pz = z[j] + dir[j * 2 + 1] * w;
        if (d || !out) ring.push(put(px, height(j, px, pz), pz, 0, 1, 0, (k ? 1 : -1) * (w - d), s[j], half, code));
      }
      if (near) lay(ring, high);
      else for (let j = 2; j < ring.length; j++) mesh.tri(ring[0], ring[j - 1], ring[j]);
    }
  }

  // The floor of a raised road: a straight piece from each point to the next, and what these leave open.
  function floors(line, half, drive) {
    const { x, z, h, s, n, left, right, more } = line, y = (i) => ground(x[i], z[i]) + h[i];
    const floor = (ax, az, ay, bx, bz, by, w, la = 0, lb = 0) => lifts.push(ox + ax, oz + az, ay, ox + bx, oz + bz, by, w, la, lb);
    // Where it leaves the land its edges lie on the land, and there it leans like a hillside.
    const edge = (i, dir) => (h[i] > 0.02 ? y(i) : ground(x[i] + dir[i * 2] * half, z[i] + dir[i * 2 + 1] * half));
    for (let i = 1; i < n; i++) {
      if ((h[i] <= 0.05 && h[i - 1] <= 0.05) || turns(line, i)) continue;
      const l0 = edge(i - 1, left), r0 = edge(i - 1, right), l1 = edge(i, left), r1 = edge(i, right);
      floor(x[i - 1], z[i - 1], (l0 + r0) / 2, x[i], z[i], (l1 + r1) / 2, half, (l0 - r0) / 2, (l1 - r1) / 2);
      if (more) for (const [k, dir] of [left, right].entries()) { // where it gets narrow: beside that, along the slanted edge
        const [a, b] = more[i * 2 + k] > more[i * 2 - 2 + k] ? [i, i - 1] : [i - 1, i], da = half + more[a * 2 + k], db = half + more[b * 2 + k];
        if (da - half < 0.05) continue;
        const ax = x[a] + dir[a * 2] * da, az = z[a] + dir[a * 2 + 1] * da, bx = x[b] + dir[b * 2] * db, bz = z[b] + dir[b * 2 + 1] * db, l = Math.hypot(bx - ax, bz - az);
        const nx = (az - bz) / l, nz = (bx - ax) / l, deep = ((half - da) * (dir[a * 2] * nx + dir[a * 2 + 1] * nz)) / 2;
        floor(ax + nx * deep, az + nz * deep, y(a), bx + nx * deep, bz + nz * deep, y(b), Math.abs(deep) + 0.02);
      }
    }
    // Where a road turns and is not steep, the straight floors leave a hole at the outside of the bend. A short piece closes it.
    const steep = (i) => i > 0 && i < n && Math.abs(h[i] - h[i - 1]) > (s[i] - s[i - 1]) * 0.2;
    for (let i = 0; drive && i < n; i++) {
      // k: so many times further from the middle the edge is in the bend
      const [k, dir] = [left, right].map((dir) => [Math.hypot(dir[i * 2], dir[i * 2 + 1]), dir]).sort((p, q) => q[0] - p[0])[0], nx = dir[i * 2], nz = dir[i * 2 + 1];
      if (k < 1.0003 || h[i] < 0.05 || steep(i) || steep(i + 1)) continue;
      const w = half + (more ? Math.max(more[i * 2], more[i * 2 + 1]) : 0), q = (w * Math.sqrt(1 - 1 / (k * k)) + 0.1) / k;
      floor(x[i] + nz * q, z[i] - nx * q, y(i), x[i] - nz * q, z[i] + nx * q, y(i), w * k);
    }
  }

  // ---------- junctions ----------

  for (const { e, last, at } of near ? loose : []) {
    const line = junctions.has(spot(at)) && trace(shape(e), ground, ALONE);
    if (line) arrive(e, line, last ? 1 : 0, at, true);
  }
  for (const arms of junctions.values()) {
    const { e, end } = arms[0], i = end ? e.n - 1 : 0, x = e.pts[i * 2], z = e.pts[i * 2 + 1], up = e.lift ? e.lift[i] : 0, middle = [x, z];
    const edges = surfaceOf(x, z, arms), lift = Math.max(up, ...arms.map((arm) => arm.h)); // how high it is
    const rims = lift > 0.06 || (near && arms.some((arm) => arm.w > 1 || arm.w2 > 1)) ? rimsOf(x, z, arms, edges) : [];
    // Each road has its own height where it ends, and between them the surface rises and falls.
    const ends = new Map(arms.flatMap((arm) => [arm.a, arm.b].map((c) => [c, arm.h > 0.02 ? ground(arm.x, arm.z) + arm.h : ground(...c)])));
    const level = up > 0.02 ? ground(x, z) + up : null, y = (c) => ends.get(c) ?? level ?? ground(...c), over = (c) => y(c) - ground(...c), known = new Map();
    const corner = (c) => known.get(c) ?? known.set(c, put(c[0], y(c) + 0.012, c[1], 0, 1, 0, c[0], c[1], 0, SURFACE.junction << 8)).get(c);
    mesh.idx = lift > 0.06 ? tall : flat;
    for (const { p, q } of edges) {
      lay([corner(middle), corner(q), corner(p)], lift > 0.02);
      // A floor as well, see bear(): the strips there end straight across, and this often slanted. Then a corner of it would have no floor.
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
      const ring = [at(0, y(middle) + 0.032, high), at(1, low - foot, 0), at(1, y(c) + 0.032, high)];
      if (foot > 0.5) ring.splice(1, 0, at(0, y(middle) - foot, 0)); // it stands in the ground, which may be lower in between
      lay(turn > 0 ? ring : ring.reverse(), true);
    }
    // Along its rim a rail, or on the ground a pavement
    const raised = ({ edge: { p, q } }) => Math.max(over(p), over(q)) > 0.06, here = new Set(arms.map((arm) => arm.e));
    if (lift > 0.06) bear(x, z, arms, edges, rims, y, lift, raised, here);
    if (near) for (const rim of rims) {
      const { edge: { p, q, between: [m, n] }, from, to } = rim;
      if (raised(rim)) continue;
      if (p === m.b && q === n.a && !from && to === 1) turning(m, n);
      else around(x, z, arms, here, rim);
    }
  }

  // The pavement at a junction from the road p straight to the next one, q.
  function turning(p, q) {
    const third = (c) => blocked(...c, 0, p.e, -0.2, q.e), on = (arm, c, d) => [c[0] - arm.out[0] * d, c[1] - arm.out[1] * d]; // on: so many metres further on to the junction
    const out = (arm, c, w) => { // so many metres beside the road
      const dx = c[0] - arm.x, dz = c[1] - arm.z, l = Math.hypot(dx, dz) || 1;
      return [c[0] + (dx / l) * w, c[1] + (dz / l) * w];
    };
    const until = (a, b) => { // how far one gets from a to b before a third road is there
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25), at = (k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
      let k = 0;
      while (k < n && !third(at(k + 1))) k++;
      return k === n ? b : at(k);
    };
    // What of a pavement arrives there: all of it, only a kerb, or nothing. How wide is it?
    const wide = (arm, c, w) => (third(c) ? 0 : w > 1 ? (blocked(...out(arm, c, w * 0.6), 0, arm.e, 0.1) ? 0 : w) : plain ? 0 : w);
    const wp = wide(p, p.b, p.w2), wq = wide(q, q.a, q.w), w = Math.max(wp, wq);
    if (w < 1) return;
    const c0 = third(p.b) ? until(q.a, p.b) : p.b, c1 = third(q.a) ? until(p.b, q.a) : q.a, m = [(c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2];
    if (blocked(...m, 0, p.e, -0.4) && blocked(...m, 0, q.e, -0.4)) return;
    const c2 = out(q, c1, wq), c3 = out(p, c0, wp);
    // Where the two pavements run into each other, or one into the other road, only the piece in front of that is missing.
    const cross = crossing(c0, c3, c1, c2) ?? crossing(c0, c3, c1, on(q, c1, -15)) ?? crossing(c1, c2, c0, on(p, c0, -15));
    // Where only one of the roads has a pavement, it goes on as far as the other road, or as far as a third one that leaves close by.
    let far = null;
    if (!cross && (wp < 1 || wq < 1)) {
      const [arm, a, other, b] = wp < 1 ? [q, c2, p, c3] : [p, c3, q, c2], meets = crossing(a, on(arm, a, 15), b, on(other, b, -15));
      const end = meets ?? on(arm, a, Math.max(0, (a[0] - b[0]) * arm.out[0] + (a[1] - b[1]) * arm.out[1]) + 3), free = until(a, end);
      if ((meets || free !== end) && areaOf([c0, c1, free]) < 0) far = free;
    }
    const ring = [c0, c1];
    if (cross) ring.push(cross);
    else {
      if (wq) ring.push(c2);
      if (far) ring.push(far);
      if (wp) ring.push(c3);
    }
    const between = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (areaOf(ring) > -0.01 || third(between(c0, ring[2])) || third(between(ring[2], ring[3] ?? ring[2]))) return;
    // The slabs and their yellow line go on from one pavement to the other one, or straight on.
    const l = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), [arm, c] = wq > 1 ? [q, c1] : [p, c0];
    const both = [[0, 0], [0, l], cross ? [w / 2, l / 2] : [wq, l], [wp, 0]];
    const v = ring.map(([px, pz], k) => {
      const dx = px - c[0], dz = pz - c[1], [across, along] = wp > 1 && wq > 1 ? both[k] : [Math.abs(dx * arm.out[1] - dz * arm.out[0]), -dx * arm.out[0] - dz * arm.out[1]];
      return put(px, ground(px, pz) + KERB, pz, 0, 1, 0, across, along, w, SURFACE.pavement << 8);
    })[0];
    for (let k = 2; k < ring.length; k++) mesh.tri(v, v + k - 1, v + k);
    for (let k = 2; k < ring.length; k += 2) pavements.push(...c0, ...ring[k - 1], ...ring[k], ...(ring[k + 1] ?? ring[k]));
    // Its sides: at the junction, behind it, and at a road that has no kerb.
    const step = (a, b) => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (a[1] - b[1]) / d, nz = (b[0] - a[0]) / d, code = SURFACE.kerb << 8;
      const u = put(a[0], ground(...a) - 0.2, a[1], nx, 0.3, nz, 0, 0, w, code);
      put(b[0], ground(...b) - 0.2, b[1], nx, 0.3, nz, 0, d, w, code);
      put(b[0], ground(...b) + KERB, b[1], nx, 0.3, nz, 0.1, d, w, code);
      put(a[0], ground(...a) + KERB, a[1], nx, 0.3, nz, 0.1, 0, w, code);
      mesh.quad(u, u + 1, u + 2, u + 3);
    };
    step(c0, c1);
    if (cross) {
      if (!wq) step(c1, cross);
      if (!wp) step(cross, c0);
    } else if (far) {
      if (wq > 1 ? !plain : !wq) step(c2, far);
      if (wp > 1 ? !plain : !wp) step(far, c3);
    } else if (!plain) step(c2, c3);
  }

  // The outside of a very sharp bend, like a slice of a cake: from the square end of a road, at its point i, to that of the one that it goes on as.
  // way: the direction in which that one comes there, wide: half its width.
  function slice({ x, z, h, s, left }, i, last, half, way, wide, height, code) {
    const mx = -left[i * 2 + 1], mz = left[i * 2], k = last ? 1 : -1, ux = mx * k, uz = mz * k; // this one runs along m, and comes there along u
    const side = ux * way[1] - uz * way[0] < 0 ? -1 : 1, turn = Math.acos(Math.max(-1, Math.min(1, -ux * way[0] - uz * way[1]))), from = Math.atan2(uz, ux) + (side * Math.PI) / 2;
    const at = (dx, dz) => {
      const px = x[i] + dx, pz = z[i] + dz, y = height(i, px, pz);
      if (code >> 8 === SURFACE.road) return put(px, y, pz, 0, 1, 0, px, pz, 0, SURFACE.junction << 8); // without lines
      return put(px, y, pz, 0, 1, 0, dz * mx - dx * mz, s[i] + dx * mx + dz * mz, half, code);
    };
    const middle = at(0, 0);
    let before = -1; // lay() may add corners of its own, so this is not always the number before the next one
    for (let j = 0; j <= 4; j++) {
      const a = from - (side * turn * j) / 4, r = half + ((wide - half) * j) / 4, v = at(Math.cos(a) * r, Math.sin(a) * r);
      const piece = side > 0 ? [middle, before, v] : [middle, v, before];
      before = v;
      if (!j) continue;
      if (near) lay(piece, h[i] >= 0.02);
      else mesh.tri(...piece);
    }
    if (!near || h[i] < 0.05) return;
    const bx = ux + way[0], bz = uz + way[1], b = half / (Math.hypot(bx, bz) || 1), y = height(i, x[i], z[i]);
    lifts.push(ox + x[i], oz + z[i], y, ox + x[i] + bx * b, oz + z[i] + bz * b, y, half * 0.9, 0, 0);
  }

  // The same along a rim of a junction that is no straight line from one of its roads to the next one, see rimsOf(). Where another road lies in its way,
  // it has a gap.
  function around(x, z, arms, here, { edge: { p, q, between: [m, n] }, from, to, out, start, stop }) {
    if (!(m.w2 > 1 || n.w > 1)) return;
    const wide = (c) => (c === m.b ? Math.max(m.w2, 0.4) : c === n.a ? Math.max(n.w, 0.4) : (Math.max(m.w2, 0.4) + Math.max(n.w, 0.4)) / 2), l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const at = (t) => { // the corners at the street and behind it, and how wide it is there
      const [dx, dz] = t === from ? start : t === to ? stop : out, w = wide(p) + (wide(q) - wide(p)) * t, ax = p[0] + (q[0] - p[0]) * t, az = p[1] + (q[1] - p[1]) * t;
      return [ax, az, ax + dx * w, az + dz * w, w];
    };
    const others = arms.filter((arm) => arm !== m && arm !== n), shut = (t) => {
      const [ax, az, bx, bz] = at(t), mx = ax + (bx - ax) * 0.6, mz = az + (bz - az) * 0.6;
      return !!blocked(mx, mz, 0, here, 0.1) || others.some((arm) => onArm(x, z, arm, mx, mz, 0.1));
    };
    let first = from;
    for (const [last, taken] of runs(shut, from, to, Math.ceil((to - from) * l), 0.1 / l)) {
      let before = null;
      if (!taken) for (const t of bendsOf(...p, ...q, first, last, [first, last]).sort((s, t) => s - t)) {
        const [ax, az, bx, bz, w] = at(t), v = kerbstone(ax, az, bx, bz, -out[0], -out[1], t * l, w);
        if (before) {
          pave(before[0], v, -1);
          pavements.push(before[1], before[2], before[3], before[4], bx, bz, ax, az);
        }
        before = [v, ax, az, bx, bz];
      }
      first = last;
    }
  }

  // What carries a raised junction: rails at its rim, the underside and a floor to stand on.
  function bear(x, z, arms, edges, rims, y, lift, raised, here) {
    const high = lift > SOLID[0], thick = THICK[0], top = y([x, z]), known = new Map();
    // The floor below a triangle is a strip from its outer edge to the middle. If the roads have different heights, it gets narrow on the way, in
    // three steps: else it would reach over a road that leads down beside it.
    const steps = arms.some((arm) => Math.abs((y(arm.a) + y(arm.b)) / 2 - top) > 0.1) ? 3 : 1;
    for (const edge of near ? edges : []) {
      if (!edge.arm && !rims.some((rim) => rim.edge === edge)) continue;
      const { p, q } = edge, px = (p[0] + q[0]) / 2 - x, pz = (p[1] + q[1]) / 2 - z, rise = (y(p) + y(q)) / 2 - top, half = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
      const at = (t) => [ox + x + px * t, oz + z + pz * t, top + rise * t];
      // It leans where the two corners have different heights: so much for each metre to the left on the way to the middle
      const [ux, uz, vx, vz] = [p[0] - x, p[1] - z, q[0] - x, q[1] - z], det = ux * vz - uz * vx, a = y(p) - top, b = y(q) - top;
      const lean = Math.abs(det) < 0.1 ? 0 : ((ux * b - vx * a) * px - (a * vz - b * uz) * pz) / det / Math.hypot(px, pz);
      for (let k = steps; k > 0; k--) lifts.push(...at(k / steps), ...at((k - 1) / steps), (half * k) / steps, (lean * half * k) / steps, (lean * half * k) / steps);
    }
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
      // What is in its way there, as in gate()
      const open = (t) => {
        const { px, pz, h, g } = place(t, out), ex = px + out[0] * 0.3, ez = pz + out[1] * 0.3;
        if (joined(ex, ez, h - g) || onward(px, pz, h) || walked(ex, ez, px, pz, h)) return 1;
        return blocked(ex, ez, h - g, here, -0.05, null, h) || blocked(px, pz, h - g, here, -0.05, null, h) ? 2 : 0;
      };
      const pieces = near ? runs(open, from, to, Math.ceil((to - from) * l), 0.03 / l) : [[to, 0]]; // up to where, and what is in its way
      let a = ends[0];
      for (const [t, way] of pieces) {
        const b = t === to ? ends[1] : place(t, out), tops = [a, b].map((c) => (way ? LOW[way] : Math.min(first, most) + ((Math.min(last, most) - Math.min(first, most)) * (c.t - from)) / (to - from)));
        const [u, v] = [a, b].map((c, k) => parapet(c.px, c.pz, c.px + c.dx * deep, c.pz + c.dz * deep, ...out, c.h, tops[k], c.down, c.t * l));
        for (const k of faces) mesh.quad(u + k, u + k + 1, v + k + 1, v + k);
        if (walls && !way) walls.push(a.px, a.pz, b.px, b.pz, Math.min(a.down, b.down), Math.max(a.h + tops[0], b.h + tops[1]));
        for (const [c, up, dir] of !way && deep ? [[a, tops[0], -1], [b, tops[1], 1]] : []) { // where it ends beside an opening
          if (!ends.includes(c)) stump(c.px, c.pz, c.px + c.dx * deep, c.pz + c.dz * deep, ((q[0] - p[0]) / l) * dir, ((q[1] - p[1]) / l) * dir, c.h, up, c.t * l, -dir);
        }
        a = b;
      }
    }
  }

  // The rail of a raised road at one place: x, z its inside, ex, ez its outside, nx, nz away from the road, y: the height of the floor, up: how
  // high it stands above that, down: the height where the edge below it ends. The corners of its outside, its top and its inside come one after the other.
  function parapet(x, z, ex, ez, nx, nz, y, up, down, along) {
    const code = SURFACE.concrete << 8;
    const v = put(ex, down, ez, nx, 0, nz, 0, along, y - down, code);
    put(ex, y + up, ez, nx, 0, nz, y + up - down, along, y - down, code);
    put(ex, y + up, ez, 0, 1, 0, 0, along, 0, code);
    put(x, y + up, z, 0, 1, 0, 0.3, along, 0, code);
    put(x, y + up, z, -nx, 0, -nz, up, along, 0, code);
    put(x, y - 0.02, z, -nx, 0, -nz, 0, along, 0, code);
    return v;
  }

  // The end of such a rail beside an opening, else one would look into it. dx, dz: the way it faces. left: 1 if the outside of the rail is on the left
  // for somebody who stands in front of this end, -1 if it is on the right
  function stump(x, z, ex, ez, dx, dz, y, up, along, left) {
    const code = SURFACE.concrete << 8, low = y - 0.05; // the edge in an opening may be a little lower than the floor, see LOW
    const v = put(ex, low, ez, dx, 0, dz, 0, along, up, code);
    put(ex, y + up, ez, dx, 0, dz, up, along, up, code);
    put(x, y + up, z, dx, 0, dz, up, along + 0.3, up, code);
    put(x, low, z, dx, 0, dz, 0, along + 0.3, up, code);
    if (left > 0) mesh.quad(v + 3, v + 2, v + 1, v);
    else mesh.quad(v, v + 1, v + 2, v + 3);
  }

  // ---------- flyovers and ramps ----------

  // Gives a raised road extra points where such an opening begins and ends, and where the solid part ends. gates: for each point what is in the way of
  // the rails from the one before to it, on the left and three times that on the right, see gate().
  function split(e, line) {
    const { x, z, h, s, n, left, right, fold, more, next } = line, half = e.width / 2, drive = e.cls <= ROAD.service, solid = SOLID[drive ? 0 : 1], out = [], gates = [0];
    const copy = (i) => out.push([x[i], z[i], h[i], s[i], left[i * 2], left[i * 2 + 1], right[i * 2], right[i * 2 + 1], extra(line, i, 0), extra(line, i, 1), fold[i]]);
    copy(0);
    for (let i = 1; i < n; i++) {
      const l = s[i] - s[i - 1], j = i * 2, mx = (z[i] - z[i - 1]) / l, mz = -(x[i] - x[i - 1]) / l;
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
          sides += gate(qx, qz, ph, e, px + nx * w, pz + nz * w, y, goesOn(line, k, to, qx, qz)) * (k ? 3 : 1);
        }
        return sides;
      };
      const every = () => (!drive || crossed(x[i - 1], z[i - 1], x[i], z[i]) ? 0.4 : 1.5); // metres: so close it looks for openings
      const parts = near && Math.max(h[i - 1], h[i]) > 0.02 ? runs(open, 0, 1, Math.ceil(l / every()), 0.03 / l) : [[1, 0]]; // from far away there are none
      if (h[i] < solid !== h[i - 1] < solid) for (const d of [-0.02, 0.02]) {
        const t = (solid - h[i - 1]) / (h[i] - h[i - 1]) + d / l, k = parts.findIndex((part) => part[0] > t);
        if (t > 0 && k >= 0) parts.splice(k, 0, [t, parts[k][1]]);
      }
      let sides = 0;
      for (const [t, what] of parts) {
        sides = what;
        if ((1 - t) * l < 0.01) break;
        if (t * l < 0.01) continue;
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
  // opening is on the outside or the way ends, that side stays as it is. Returns for the left and for the right side the edge of these points, as rim() does.
  function corners(line, half) {
    const { x, z, n, left, right, gates } = line, rims = [[], []], at = (i, k) => rims[k][i] ?? rim(line, i, k, half);
    for (const k of [0, 1]) {
      const stay = (i, q) => { // q: the point beside it, on the side of the corner
        const [px, pz, nx, nz] = at(i, k), c = at(q, k);
        if (Math.hypot(nx, nz) > 1.0005 || (c[0] - px) * (x[q] - x[i]) + (c[1] - pz) * (z[q] - z[i]) >= 0) return; // a corner itself, or it does not run back
        rims[k][i] = c;
      };
      for (let i = 1; i < n; i++) stay(i, i - 1);
      for (let i = n - 2; i >= 0; i--) stay(i, i + 1);
    }
    for (const [k, o] of [[0, 1], [1, 0]]) { // o: the outside
      const dir = o ? right : left, open = (i) => (o ? Math.floor(gates[i] / 3) : gates[i] % 3), stays = new Set(rims[k].filter((_, i) => i === 0 || i === n - 1 || open(i) || open(i + 1)));
      rims[k].forEach((c, i) => {
        if (!rims[o][i] && !stays.has(c)) rims[o][i] = [2 * x[i] - c[0], 2 * z[i] - c[1], dir[i * 2], dir[i * 2 + 1]];
      });
    }
    return rims;
  }

  // The sides of a raised road with their rails, from where it leaves the ground, and its underside. height: how high its surface is, see above.
  function raise(e, line, half, drive, height) {
    const { x, z, h, s, n } = line;
    const kind = drive ? 0 : 1, thick = THICK[kind], wall = RAIL[kind], solid = SOLID[kind], full = (wall - 0.12) / 1.6; // so high above the ground the rail has its full height
    const code = SURFACE.concrete << 8;
    const own = near && e.steel, wide = own ? 0 : deep; // drawn by the file of a station, only the walls are made here
    const sides = []; // the places at the left and at the right edge. What closes the way below goes from one to the other
    for (const k of [0, 1]) {
      // At a point of the line: its middle, the edge of the floor, and the outside of the rail
      const place = (i) => {
        const [ix, iz, nx, nz] = rim(line, i, k, half + extra(line, i, k));
        return { h: h[i], s: s[i], mx: x[i], mz: z[i], nx, nz, ix, iz, y: height(i, ix, iz), ox1: ix + nx * 0.3, oz1: iz + nz * 0.3 };
      };
      const spots = Array.from({ length: n }, (_, i) => place(i));
      sides.push(spots);
      // The same on the way from one point to the next, where the height is h
      const between = (p, q, h) => {
        const t = (h - p.h) / (q.h - p.h), m = {};
        for (const key in p) m[key] = p[key] + (q[key] - p[key]) * t;
        return m;
      };
      // The edge at such a place, with a rail or without. Returns the first of its corners.
      const edge = (p, open) => {
        const { h, y, nx, nz, ix, iz } = p;
        p.up = open ? LOW[open] : Math.min(wall, h * 1.6 + 0.12, h * 4);
        p.down = h < solid ? Math.min(ground(p.ox1, p.oz1), ground(p.mx, p.mz)) - 0.4 : y - thick;
        return parapet(ix, iz, ix + nx * wide, iz + nz * wide, nx, nz, y, p.up, p.down, p.s);
      };
      // The rail ends at p, or begins there. way: 1 if it looks on to q, -1 if it looks back
      const end = (p, up, q, way) => {
        const l = (Math.hypot(q.mx - p.mx, q.mz - p.mz) || 1) * way;
        stump(p.ix, p.iz, p.ix + p.nx * wide, p.iz + p.nz * wide, (q.mx - p.mx) / l, (q.mz - p.mz) / l, p.y, up, p.s, k ? way : -way);
      };
      // Nobody walks through a rail, but where it is still very low one steps over it.
      const stop = (p, q) => {
        if (Math.max(p.h, q.h) <= OVER || (p.ix === q.ix && p.iz === q.iz)) return;
        const a = p.h < OVER ? between(p, q, OVER) : p, b = q.h < OVER ? between(p, q, OVER) : q;
        walls.push(a.ix, a.iz, b.ix, b.iz, Math.min(a.down, b.down), Math.max(a.y + a.up, b.y + b.up));
      };
      let last = -1, prev = null, was = 0, hump = false;
      for (let i = 0; i < n; i++) {
        const p = spots[i];
        if (i && Math.max(h[i - 1], h[i]) > 0.02) {
          let open = 0;
          if (!drive && h[i - 1] <= 0.02) { // here it leaves the ground: how high does it get before it is down again?
            let to = i, top = 0;
            while (to < n && h[to] > 0.02) top = Math.max(top, h[to++]);
            hump = to < n && top < HUMP;
          }
          // At a sharp corner of a footpath the rail is shorter than the line that split() looked along
          if (hump) open = 1;
          else if (near && !drive) open = gate((p.ox1 + prev.ox1) / 2, (p.oz1 + prev.oz1) / 2, (h[i] + h[i - 1]) / 2, e, (p.ix + prev.ix) / 2, (p.iz + prev.iz) / 2, (p.y + prev.y) / 2);
          else if (near) open = k ? Math.floor(line.gates[i] / 3) : line.gates[i] % 3;
          if (last < 0 || open !== was) {
            const up = prev.up, ends = last >= 0 && !(open && was); // does a rail end here, or begin beside an opening?
            last = edge(prev, open);
            if (ends && deep && !own) end(prev, open ? up : prev.up, p, open ? 1 : -1);
          }
          for (const here of !open && h[i - 1] < full !== h[i] < full ? [between(prev, p, full), p] : [p]) {
            const v = edge(here, open);
            for (const q of own ? [] : faces) {
              if (k) mesh.quad(last + q + 1, last + q, v + q, v + q + 1);
              else mesh.quad(last + q, last + q + 1, v + q + 1, v + q);
            }
            if (walls && !open) stop(prev, here);
            last = v;
            prev = here;
          }
          was = open;
        } else last = -1;
        prev = p;
      }
    }
    if (own) return;
    if (e.roofed) canopy(e, line, half);
    const outer = (k, i) => [sides[k][i].ix + sides[k][i].nx * wide, sides[k][i].iz + sides[k][i].nz * wide];
    // The underside. It is folded along the same line as the surface above it.
    let prev = -1;
    const w = half + wide;
    for (let i = 0; i < n; i++) {
      if (i && h[i] < solid !== h[i - 1] < solid) front(h[i] < solid ? i : i - 1, h[i] < solid ? i - 1 : i);
      if (h[i] < solid) {
        prev = -1;
        continue;
      }
      const y = ground(x[i], z[i]) + h[i] - thick, [ax, az] = outer(0, i), [bx, bz] = outer(1, i);
      const v = put(ax, y, az, 0, -1, 0, -w - extra(line, i, 0), s[i], w, code);
      put(bx, y, bz, 0, -1, 0, w + extra(line, i, 1), s[i], w, code);
      if (prev >= 0 && near && turns(line, i)) wind(prev, v, s[i - 1], s[i], w, code, -1);
      else if (prev >= 0) mesh.quad(prev, v, v + 1, prev + 1);
      prev = v;
    }

    // The wall under the road where the solid part ends, seen from the higher side.
    function front(i, to) {
      const [ax, az, bx, bz] = [...outer(to > i ? 1 : 0, i), ...outer(to > i ? 0 : 1, i)], l = Math.hypot(bx - ax, bz - az), nx = (az - bz) / l, nz = (bx - ax) / l;
      const top = ground(x[i], z[i]) + h[i] - 0.05, low = Math.min(ground(ax, az), ground(bx, bz)) - 0.4;
      const v = put(ax, low, az, nx, 0, nz, 0, 0, top - low, code);
      put(bx, low, bz, nx, 0, nz, 0, l, top - low, code);
      put(bx, top, bz, nx, 0, nz, top - low, l, top - low, code);
      put(ax, top, az, nx, 0, nz, top - low, 0, top - low, code);
      mesh.quad(v, v + 1, v + 2, v + 3);
      if (walls) walls.push(ax, az, bx, bz, low, top - 0.25);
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
          if (gate(px, pz, mh, e, mx, mz, y) || blocked(px, pz, mh, e, -0.2)) continue; // no post where another way joins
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
    let last = -1;
    for (const i of part) {
      const [px, pz] = off(i, d), y = ground(px, pz), along = mid(way.s, i);
      const nx = -mid(way.dir, i, 2), nz = -mid(way.dir, i, 2, 1);
      const v = put(px, y + 0.42, pz, nx, 0, nz, 0, along, 0.4, SURFACE.rail << 8);
      put(px, y + 0.76, pz, nx, 0, nz, 0.34, along, 0.4, SURFACE.rail << 8);
      if (last >= 0) {
        mesh.quad(last, last + 1, v + 1, v);
        mesh.quad(last + 1, last, v, v + 1);
      }
      last = v;
    }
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
    lifts: Float32Array.from(lifts),
    tops: Float32Array.from(tops),
    pavements,
    graph: near ? graph(tile, ground, (e) => e.cls <= ROAD.service && !(e.flags & (COVERED | AISLE))) : null,
    walks: near ? graph(tile, ground, (e) => e.cls >= ROAD.plaza && e.cls <= ROAD.steps && !(e.flags & COVERED)) : null,
  };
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

// The points of a line as trace() gives them, for a strip beside it: `off` metres away in the direction dir the ground has its folds at other places.
function shifted({ x, z, h, s, n, fold }, dir, off) {
  const out = { x: [], z: [], h: [], s: [], dir: [], fold: [], n: 0 };
  const add = (i, j, t) => {
    const mix = (list, a, b) => list[a] + (list[b] - list[a]) * t;
    out.x.push(mix(x, i, j));
    out.z.push(mix(z, i, j));
    out.h.push(mix(h, i, j));
    out.s.push(mix(s, i, j));
    out.dir.push(mix(dir, i * 2, j * 2), mix(dir, i * 2 + 1, j * 2 + 1));
    out.fold.push(t > 0);
    out.n++;
  };
  let last = 0;
  add(0, 0, 0);
  for (let i = 1; i < n; i++) {
    if (fold?.[i]) continue;
    const at = (k, d) => (d ? z : x)[k] + dir[k * 2 + d] * off, l = s[i] - s[last];
    let done = 0;
    for (const t of bendsOf(at(last, 0), at(last, 1), at(i, 0), at(i, 1), 0, 1, []).sort((a, b) => a - b)) {
      if ((t - done) * l < 0.05 || (1 - t) * l < 0.05) continue;
      add(last, i, t);
      done = t;
    }
    add(i, i, 0);
    last = i;
  }
  return out;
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

// Width of the pavement on one side: -1 left, 1 right. Traffic drives on the left, so on a
// one-way road the right side is the middle of the dual carriageway and only gets a kerb.
export function pavementWidth(e, side) {
  if (e.cls <= ROAD.trunk || e.cls > ROAD.street || e.flags & (LINK | COVERED)) return 0;
  if (e.cls === ROAD.street) return 0.35;
  return e.flags & ONEWAY && side > 0 ? 0.45 : PAVEMENT;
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

// Twice the area of a shape on the ground, from its corners. Below 0: seen from above they run against the clock, as those of what is to be seen from there.
function areaOf(ring) {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) sum += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return sum;
}

// Where the line from a to b crosses that from c to d, or null.
function crossing(a, b, c, d) {
  const ux = b[0] - a[0], uz = b[1] - a[1], vx = d[0] - c[0], vz = d[1] - c[1], det = ux * vz - uz * vx;
  if (Math.abs(det) < 1e-6) return null;
  const t = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / det, u = ((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) / det;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + ux * t, a[1] + uz * t] : null;
}

// ---------- where one road goes on as another ----------

// The map cuts a road into pieces, and each is drawn by itself. If they all ended square, a wedge would stay open at the outside of every bend between
// two of them, and one would see the grass in it. So where a road goes on as exactly one other, both end in the same slanted line, like two
// sides of a picture frame. This gives for each road with such an end:
//   from, to       the direction in which the other one comes to its first point, and that in which the other one leaves its last point
//   before, after  these other roads
//   start, end     where they meet, if that is not where this one ends
//   sharp          where both end square, and slice() fills the outside of the bend: if it is too sharp for such a line, or if a path meets steps or stripes
//   tight          at its start and at its end: is one of the two too short to cover what the slanted line takes away from the other one at the inside of the
//                  bend? It would end before that, and there would be grass. Then both end square at the inside
const ALONE = { from: null, to: null, before: null, after: null, start: null, end: null, sharp: [], tight: [false, false] };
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
    const square = e.cls > ROAD.service && (e.cls === ROAD.steps || e.flags & ZEBRA), list = square ? squares : places; // steps and stripes stay square
    for (const last of [false, true]) {
      const key = same.size ? find(place(e, last)) : place(e, last), first = list.get(key), end = { e, last, own: k < roads.length, other: null, many: false };
      if (key === -1) continue;
      if (!first) list.set(key, end);
      else if (first.other) first.many = true;
      else {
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
  for (const p of pairs) {
    const q = p.other;
    if (p.many || (!p.own && !q.own)) continue;
    let a = arrival(shape(p.e), p.last), b = arrival(shape(q.e), q.last);
    const dx = b.x - a.x, dz = b.z - a.z, far = Math.hypot(dx, dz), at = far > 0.02 ? [a.x + dx / 2, a.z + dz / 2] : null;
    if (far > 1 || Math.abs(a.h - b.h) > 0.3) continue;
    if (at) [a, b] = [arrival(shape(p.e), p.last, at), arrival(shape(q.e), q.last, at)];
    const cos = -(a.way[0] * b.way[0] + a.way[1] * b.way[1]), corner = cos >= SHARP;
    if (corner) slants.push([p, q, (Math.sqrt((1 - cos) / (1 + cos)) * Math.max(p.e.width, q.e.width)) / 2]); // so far along the roads the slanted line reaches
    if (!corner) of(p.own ? p.e : q.e).sharp.push({ last: p.own ? p.last : q.last, way: (p.own ? b : a).way, wide: (p.own ? q : p).e.width / 2 });
    for (const [end, other, { way }] of [[p, q, b], [q, p, a]]) {
      const meet = of(end.e);
      if (end.last) Object.assign(meet, { end: at }, corner && { to: [-way[0], -way[1]], after: other.e });
      else Object.assign(meet, { start: at }, corner && { from: way, before: other.e });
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
  while (i > 0 && i < n - 1 && Math.hypot(x - pts[i * 2], z - pts[i * 2 + 1]) < 0.05) i += step;
  const dx = x - pts[i * 2], dz = z - pts[i * 2 + 1], l = Math.hypot(dx, dz) || 1;
  return { x, z, h: lift?.[e] ?? 0, way: [dx / l, dz / l] };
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
    const l = Math.hypot(bx - ax, bz - az);
    if (l < 0.02) continue;
    const from = Math.max(0, (ta - run) / l), to = Math.min(1, (total - tb - run) / l);
    const own = [from, ...narrow.map((d) => (d - run) / l).filter((t) => t > from && t < to), to], cuts = [...own];
    run += l;
    if (from >= 1 || to <= 0) continue;
    if (ha < 0.02 || hb < 0.02 || l > 20) bendsOf(ax, az, bx, bz, from, to, cuts);
    for (const t of cuts.sort((a, b) => a - b)) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const m = px.length;
      [ex, ez, eh] = [x, z, ha + (hb - ha) * t];
      if (m && Math.hypot(px[m - 1] - x, pz[m - 1] - z) < 0.05) {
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
    if (i) s[i] = s[i - 1] + Math.hypot(px[i] - px[i - 1], pz[i] - pz[i - 1]);
    let a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    while (fold[a]) a--; // a fold lies in the straight line between two points of the road, but not if one of these has moved, see `start` and `end`
    while (fold[b]) b++;
    let d1x = px[i] - px[a], d1z = pz[i] - pz[a], d2x = px[b] - px[i], d2z = pz[b] - pz[i];
    const l1 = Math.hypot(d1x, d1z), l2 = Math.hypot(d2x, d2z);
    if (!l1) [d1x, d1z] = meet.from ?? [d2x / l2, d2z / l2];
    else [d1x, d1z] = [d1x / l1, d1z / l1];
    if (!l2) [d2x, d2z] = meet.to ?? [d1x, d1z];
    else [d2x, d2z] = [d2x / l2, d2z / l2];
    let mx = d1x + d2x, mz = d1z + d2z;
    const ml = Math.hypot(mx, mz) || 1;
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
  for (const end of [0, 1]) if (ends[end]) {
    const own = end ? n - 1 : 0, step = end ? -1 : 1, far = Math.sqrt(Math.max(0, left[own * 2] ** 2 + left[own * 2 + 1] ** 2 - 1, right[own * 2] ** 2 + right[own * 2 + 1] ** 2 - 1)) * (e.width / 2 + wider[end] + PAVEMENT);
    for (let i = own + step; fold[i] && Math.abs(s[i] - s[own]) < far; i += step) for (const dir of [left, right]) dir.copyWithin(i * 2, own * 2, own * 2 + 2);
  }
  for (const end of [0, 1]) if (wider[end]) for (const [k, dir] of [left, right].entries()) {
    const own = end ? n - 1 : 0, step = end ? -1 : 1, at = (i) => wider[end] * (1 - Math.abs(s[i] - s[own]) / tapers[end]), edge = (i, q) => (q ? pz : px)[i] + dir[i * 2 + q] * (e.width / 2 + Math.max(0, at(i)));
    let busy = steep[end], i = own;
    for (; !busy && at(i) > 0.01; i += step) busy = !!taken((edge(i, 0) + edge(i + step, 0)) / 2, (edge(i, 1) + edge(i + step, 1)) / 2, (ph[i] + ph[i + step]) / 2, ends[end]);
    if (busy) next[k][end] = null;
    else for (i = own; at(i) > 0.01; i += step) more[i * 2 + k] = at(i);
  }
  void ground;
  return { x: px, z: pz, h: ph, s, n, left, right, fold, more, next };
}

// How many metres further out than half its width the edge of a line is at its point i, on the side k, 0 left or 1 right: see `more` in trace().
const extra = ({ more }, i, k) => (more ? more[i * 2 + k] : 0);
// Where the edge of a line is at its point i, on the side k, so many metres from the middle: [x, z, nx, nz], nx and nz lead outwards. See also corners().
const rim = ({ x, z, left, right, rims }, i, k, reach) => {
  const dir = k ? right : left, nx = dir[i * 2], nz = dir[i * 2 + 1];
  return rims?.[k][i] ?? [x[i] + nx * reach, z[i] + nz * reach, nx, nz];
};
// Does a footpath turn between its points i - 1 and i? There it is not cut square, and a straight strip would be no floor for it, see floors(): its floor is what is
// drawn. So it is where it is very short: its strip would end a hair before the next floor.
const turns = ({ s, left, right, rims }, i) => !!rims && (s[i] - s[i - 1] < 0.3
  || [i - 1, i].some((j) => rims[0][j] || rims[1][j] || Math.max(Math.hypot(left[j * 2], left[j * 2 + 1]), Math.hypot(right[j * 2], right[j * 2 + 1])) > 1.0005));

// The same line for one of its sides: where its edge lies further out there, its points move with it.
function outwards(line, k) {
  const { x, z, left, right, more } = line, dir = k ? right : left;
  return more ? { ...line, x: x.map((v, i) => v + dir[i * 2] * more[i * 2 + k]), z: z.map((v, i) => v + dir[i * 2 + 1] * more[i * 2 + k]) } : line;
}

// Is this the first or the last point of a road?
const endsAt = ({ pts, n }, x, z) => (pts[0] === x && pts[1] === z) || (pts[n * 2 - 2] === x && pts[n * 2 - 1] === z);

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
