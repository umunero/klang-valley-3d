// Builds roads, pavements, junctions, flyovers with their columns, and street lamp positions.
// Lane markings and paving are drawn by the road material, which gets the position across and
// along the road for every point.

import { AISLE, COVERED, LINK, ONEWAY, ROAD, ZEBRA } from '../../shared/kinds.js';
import { NARROWS, STUB, joints } from './joints.js';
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
const GRID = 62.5; // size of the ground triangles
const PAVEMENT = 2.4; // how wide the pavement of a street in town is
const TAPER = 3, STEEP = 0.7; // for each metre by which a street gets narrower on a side it needs so many, and at least so many. With less room it keeps the corner of the map

// detail 2: everything, 1 and 0: only raised roads, as they look from far away. plain: for weak devices,
// with fewer points and without the smallest kerbs. The triangles of everything that stands up come first, `high` numbers of
// them: only these throw shadows worth drawing.
export function buildRoads(tile, terrain, detail, walls, plain = false) {
  const mesh = new MeshData(Int16Array, 4);
  const flat = mesh.idx, tall = new Grow(Uint32Array, 8192);
  const { ox, oz } = tile;
  const ground = (x, z) => terrain.at(ox + x, oz + z);
  const lamps = [];
  const lifts = [];
  const pavements = []; // the tops of those one can walk on, four corners each
  const near = detail === 2;
  // The rail of a raised road has an outside, a top and an inside. Without a top it is as thin as paper.
  const faces = near && !plain ? [0, 2, 4] : detail ? [0, 4] : [0], deep = faces.length > 2 ? 0.3 : 0;

  // Every road for cars, to find out where a pavement or barrier would block another road, and every
  // raised footpath, to leave an opening in the rails where two of them meet. Those with a roof have a list of their own. flyovers: the
  // raised roads once more.
  const grid = new Map(), flyovers = new Map(), decks = new Map(), roofs = new Map();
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
    for (const e of tile.roads) {
      if (e.cls > ROAD.service ? !e.lift : e.flags & COVERED) continue;
      const maps = e.cls <= ROAD.service ? (e.lift ? [grid, flyovers] : [grid]) : [e.flags & COVERED ? roofs : decks];
      const pad = e.width / 2 + 1;
      for (let i = 1; i < e.n; i++) {
        const k = i * 2;
        const s = [e.pts[k - 2], e.pts[k - 1], e.pts[k], e.pts[k + 1], e.width / 2, e.lift ? e.lift[i - 1] : 0, e.lift ? e.lift[i] : 0, e];
        for (const c of cells(s[0], s[1], s[2], s[3], pad)) {
          for (const map of maps) {
            const list = map.get(c);
            if (list) list.push(s);
            else map.set(c, [s]);
          }
        }
      }
    }
  }
  // line: the own one, if it goes on in others. They are no obstacle on this side of the slant between them, also where they are wider.
  // own: this road is no obstacle, or in a junction all of its roads, a set. node: [x, z] of a junction. No road that begins there lies behind it.
  // rail: for a rail, how high the road is that it belongs to. Another road lies in its way only if it is no step lower and not higher than the rail. Just
  // beyond the end of a road there is none.
  const blocked = (x, z, h, own, pad, line = null, node = null, rail = null) => {
    for (const s of (h < TOUCH ? grid : flyovers).get(cell(x, z)) ?? []) {
      if (s[7] === own || own.has?.(s[7])) continue;
      const dx = s[2] - s[0], dz = s[3] - s[1];
      const l2 = dx * dx + dz * dz;
      const u = l2 ? ((x - s[0]) * dx + (z - s[1]) * dz) / l2 : 0, t = Math.max(0, Math.min(1, u)), k = u < 0 ? 0 : 2;
      if (node && u !== t && s[k] === node[0] && s[k + 1] === node[1]) continue;
      const rx = s[0] + dx * t - x, rz = s[1] + dz * t - z, reach = s[4] + pad, up = s[5] + (s[6] - s[5]) * t;
      if (rx * rx + rz * rz >= reach * reach || Math.abs(up - h) >= TOUCH || (line && goesOn(line, s[7], x, z))) continue;
      if (rail !== null) {
        const y = ground(x + rx, z + rz) + up;
        if (y < rail - STEP || y > rail + RAIL[0] || (u !== t && Math.abs(u - t) * Math.sqrt(l2) > 0.5 && endsAt(s[7], s[k], s[k + 1]))) continue;
      }
      return true;
    }
    return false;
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

  // Is there an opening in the rail at this place of a raised road? 0: no, 1: a footpath leads through it, 2: the road is one for cars, and another
  // one lies in the way of the rail. px, pz: the outside of the rail, ph: metres above the ground, ex, ez, y: the edge of the floor. line: see blocked()
  const gate = (px, pz, ph, e, ex, ez, y, line) => {
    if (joined(px, pz, ph, e) || onward(ex, ez, y, e)) return 1;
    if (e.cls > ROAD.service) return blocked(px, pz, ph, e, 0.2) ? 1 : 0;
    return blocked(px, pz, ph, e, -0.05, line, null, y) || blocked(ex, ez, ph, e, -0.05, line, null, y) ? 2 : 0;
  };

  const put = (x, y, z, nx, ny, nz, across, along, half, code) => {
    const long = Math.max(1, Math.abs(nx), Math.abs(nz)); // in a bend the way to the side is longer than 1, and the mesh cannot store that
    const v = mesh.vert(x, y, z, nx / long, ny / long, nz / long);
    mesh.setA(across * 100, (along % 1600) * 20, half * 100, code);
    return v;
  };

  // How a road is drawn: with fewer points from far away and on weak devices.
  const shapes = new Map();
  const drawn = (e) => {
    if (!shapes.has(e)) shapes.set(e, near ? (plain && !e.lift ? thin(e, 0.2) : e) : thin(e, detail ? 0.5 : 1.5));
    return shapes.get(e);
  };
  const jointsOf = joints(tile, drawn), junctions = new Map();

  for (const e of tile.roads) {
    if (!near && !(e.lift && e.cls <= ROAD.service)) continue;
    if (e.flags & AISLE && !near) continue;
    const ends = jointsOf(e);
    let line = trace(drawn(e), ground, ends, near ? (own, px, pz, ph) => blocked(px, pz, ph, e, 0, own) : null);
    if (!line) continue;
    mesh.idx = e.lift ? tall : flat;
    if (near && e.lift) line = split(e, line);
    const { x, z, h, s, n, left, right, lean, more } = line;
    const half = e.width / 2, along = (i, across) => s[i] + across * lean[across < 0 ? i * 2 : i * 2 + 1];
    const drive = e.cls <= ROAD.service;
    const surface = e.flags & ZEBRA ? SURFACE.zebra : drive ? SURFACE.road : e.cls === ROAD.plaza ? SURFACE.plaza : e.cls === ROAD.steps ? SURFACE.steps : e.cls === ROAD.track ? SURFACE.dirt : SURFACE.path;
    const code = Math.min(e.cls, 15) | (Math.min(e.lanes, 7) << 4) | (e.flags & ONEWAY ? 128 : 0) | (surface << 8);
    const height = (i, px, pz) => (h[i] > 0.02 ? ground(x[i], z[i]) + h[i] : ground(px, pz));

    // The surface itself.
    let prev = -1;
    for (let i = 0; i < n; i++) {
      const lx = x[i] + left[i * 2] * half, lz = z[i] + left[i * 2 + 1] * half;
      const rx = x[i] + right[i * 2] * half, rz = z[i] + right[i * 2 + 1] * half;
      const a = put(lx, height(i, lx, lz), lz, 0, 1, 0, -half, along(i, -half), half, code);
      put(rx, height(i, rx, rz), rz, 0, 1, 0, half, along(i, half), half, code);
      if (prev >= 0) mesh.quad(prev, prev + 1, a + 1, a);
      prev = a;
    }
    if (more) beside(line, half, along, height, code);
    ends.forEach((joint, end) => joint?.sharp && round(line, end, joint.way, half, height, code));
    if (drive) for (const end of [0, 1]) {
      if (!near && e.lift[end ? e.n - 1 : 0] < 0.06) continue; // the streets that it meets there are not drawn
      const i = end ? n - 1 : 0, arm = (end ? e.tb : e.ta) > 0 && armOf(drawn(e), end, ends[1 - end]?.way), node = end ? e.b : e.a;
      if (!arm) continue;
      const corners = [left, right].map((dir) => [x[i] + dir[i * 2] * half, z[i] + dir[i * 2 + 1] * half]);
      if (!junctions.has(node)) junctions.set(node, []);
      // h: metres above the ground. w, w2: how wide its pavements are, at the corners a and b
      junctions.get(node).push({ ...arm, e, x: x[i], z: z[i], h: h[i], a: corners[end], b: corners[1 - end], w: pavementWidth(e, end ? 1 : -1), w2: pavementWidth(e, end ? -1 : 1) });
    }

    if (e.lift) {
      raise(e, line, half, drive);
      if (near) floors(line, half);
      // Where a footbridge that is not steep turns, the two straight floors leave a hole at the outside of the bend. A short piece closes it.
      if (near && !drive) for (let i = 1; i < n - 1; i++) {
        const ax = x[i] - x[i - 1], az = z[i] - z[i - 1], bx = x[i + 1] - x[i], bz = z[i + 1] - z[i], la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1;
        const tx = ax / la + bx / lb, tz = az / la + bz / lb, l = Math.hypot(tx, tz);
        if (h[i] < 2 || l > 1.98 || l < 0.8 || Math.abs(h[i] - h[i - 1]) > la * 0.2 || Math.abs(h[i + 1] - h[i]) > lb * 0.2) continue;
        const q = (half * Math.sqrt(1 - (l * l) / 4) + 0.1) / l, y = ground(x[i], z[i]) + h[i];
        lifts.push(ox + x[i] - tx * q, oz + z[i] - tz * q, y, ox + x[i] + tx * q, oz + z[i] + tz * q, y, (half * 2) / l);
      }
    }
    if (!near || !drive || e.flags & (COVERED | AISLE) || (s[n - 1] < STUB && (e.ta || e.tb))) continue; // a stub in a junction has no kerbs

    // Pavements beside town roads, a kerb beside small streets, rails beside highways.
    for (const side of [-1, 1]) {
      const w = pavementWidth(e, side);
      const dir = side < 0 ? left : right, wide = (i) => half + extra(line, i, side);
      const off = (i, d) => [x[i] + dir[i * 2] * (wide(i) + d), z[i] + dir[i * 2 + 1] * (wide(i) + d)]; // d: metres from the edge
      if (e.cls <= ROAD.trunk) {
        rail(e, line, dir, 0.35, off);
        continue;
      }
      if (!w || (plain && w < 1)) continue;
      let last = -1, lax = 0, laz = 0, lbx = 0, lbz = 0;
      for (let i = 0; i < n; i++) {
        const [mx, mz] = off(i, w * 0.6);
        const node = i === 0 && e.ta > 0 ? e.pts.subarray(0, 2) : i === n - 1 && e.tb > 0 ? e.pts.subarray(e.n * 2 - 2, e.n * 2) : null;
        if (h[i] > 0.1 || blocked(mx, mz, h[i], e, 0.1, line, node)) {
          last = -1;
          continue;
        }
        const [ax, az] = off(i, -0.02), [bx, bz] = off(i, w);
        const v = kerbstone(ax, az, bx, bz, -dir[i * 2], -dir[i * 2 + 1], along(i, side * wide(i)), along(i, side * (wide(i) + w)), w, (w > 1 ? SURFACE.pavement : SURFACE.kerb) << 8);
        if (last >= 0) {
          pave(last, v, side);
          if (w > 1) pavements.push(lax, laz, lbx, lbz, bx, bz, ax, az);
        }
        last = v;
        [lax, laz, lbx, lbz] = [ax, az, bx, bz];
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
        const t = (d - s[i - 1]) / (s[i] - s[i - 1] || 1);
        const dir = side < 0 ? left : right, l = s[i] - s[i - 1];
        const [nx, nz] = lean[side < 0 ? i * 2 : i * 2 + 1] ? [(side * (z[i - 1] - z[i])) / l, (side * (x[i] - x[i - 1])) / l] : [dir[i * 2], dir[i * 2 + 1]]; // a slant does not turn them
        const px = x[i - 1] + (x[i] - x[i - 1]) * t, pz = z[i - 1] + (z[i] - z[i - 1]) * t;
        const lift = h[i - 1] + (h[i] - h[i - 1]) * t;
        const o = half + (lift > 0.5 ? 0.25 : 0.9);
        const lx = px + nx * o, lz = pz + nz * o;
        if (blocked(lx, lz, lift, e, 0.3) || under(lx, lz)) continue;
        lamps.push(lx, (lift > 0.5 ? ground(px, pz) + lift : ground(lx, lz)) + (lift > 0.5 ? 0.6 : 0), lz, Math.atan2(-nz, -nx));
      }
    }
  }

  // The pavement or the kerb at one place: a from the street, b behind it. nx, nz: towards the street, sa, sb: metres along it, w: how wide it is
  function kerbstone(ax, az, bx, bz, nx, nz, sa, sb, w, kind = SURFACE.pavement << 8) {
    const ya = ground(ax, az), yb = ground(bx, bz);
    const v = put(ax, ya - 0.05, az, nx, 0.3, nz, 0, sa, w, SURFACE.kerb << 8);
    put(ax, ya + KERB, az, nx, 0.3, nz, 0.1, sa, w, SURFACE.kerb << 8);
    put(ax, ya + KERB, az, 0, 1, 0, 0, sa, w, kind);
    put(bx, yb + KERB, bz, 0, 1, 0, w, sb, w, kind);
    put(bx, yb + KERB, bz, -nx, 0.2, -nz, 0, sb, w, SURFACE.kerb << 8);
    put(bx, yb - 0.2, bz, -nx, 0.2, -nz, 0.1, sb, w, SURFACE.kerb << 8);
    return v;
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

  // Between two such places, on the side -1 left or 1 right of the way from u to v: the step up, the top, the step down behind it
  function pave(u, v, side) {
    for (const q of plain ? [0, 2] : [0, 2, 4]) {
      if (side > 0) mesh.quad(u + q, u + q + 1, v + q + 1, v + q);
      else mesh.quad(u + q + 1, u + q, v + q, v + q + 1);
    }
  }

  // Where a street gets narrow, the surface goes on out to its slanted edges. Dust and the line at the kerb follow them.
  function beside(line, half, along, height, code) {
    const { x, z, n, left, right } = line;
    for (const [dir, side] of [[left, -1], [right, 1]]) for (let i = 1; i < n; i++) {
      if (!extra(line, i, side) && !extra(line, i - 1, side)) continue;
      const ring = [];
      for (const [m, out] of side > 0 ? [[i - 1, 0], [i - 1, 1], [i, 1], [i, 0]] : [[i - 1, 1], [i - 1, 0], [i, 0], [i, 1]]) {
        const d = extra(line, m, side), w = half + d * out, px = x[m] + dir[m * 2] * w, pz = z[m] + dir[m * 2 + 1] * w;
        if (d || !out) ring.push(put(px, height(m, px, pz), pz, 0, 1, 0, side * (w - d), along(m, side * w), half, code));
      }
      for (let k = 2; k < ring.length; k++) mesh.tri(ring[0], ring[k - 1], ring[k]);
    }
  }

  // The floor of a raised road: a straight piece from each point to the next, and what these leave open where it goes on in another piece.
  function floors(line, half) {
    const { x, z, h, n, left, right, joints } = line;
    const y = (i) => ground(x[i], z[i]) + h[i], lay = (ax, az, ay, bx, bz, by, w) => lifts.push(ox + ax, oz + az, ay, ox + bx, oz + bz, by, w);
    for (const [joint, i, m] of [[joints[0], 0, 1], [joints[1], n - 1, n - 2]]) { // on to the corner at the outside of the bend
      const w = half + Math.max(extra(line, i, -1), extra(line, i, 1)), far = joint ? (joint.bend * w) / (Math.hypot(x[i] - x[m], z[i] - z[m]) || 1) : 0;
      if (h[i] > 0.05 && joint?.bend * w > 0.1) lay(x[i], z[i], y(i), x[i] + (x[i] - x[m]) * far, z[i] + (z[i] - z[m]) * far, y(i), w);
    }
    for (let i = 1; i < n; i++) {
      if (h[i] <= 0.05 && h[i - 1] <= 0.05) continue;
      lay(x[i - 1], z[i - 1], y(i - 1), x[i], z[i], y(i), half);
      for (const [dir, side] of [[left, -1], [right, 1]]) { // where it gets narrow: beside that, along the slanted edge
        const [a, b] = extra(line, i, side) > extra(line, i - 1, side) ? [i, i - 1] : [i - 1, i], da = half + extra(line, a, side), db = half + extra(line, b, side);
        if (da - half < 0.05) continue;
        const ax = x[a] + dir[a * 2] * da, az = z[a] + dir[a * 2 + 1] * da, bx = x[b] + dir[b * 2] * db, bz = z[b] + dir[b * 2 + 1] * db, l = Math.hypot(bx - ax, bz - az);
        const nx = (az - bz) / l, nz = (bx - ax) / l, deep = ((half - da) * (dir[a * 2] * nx + dir[a * 2 + 1] * nz)) / 2;
        lay(ax + nx * deep, az + nz * deep, y(a), bx + nx * deep, bz + nz * deep, y(b), Math.abs(deep) + 0.02);
      }
    }
  }

  // Where a street turns back sharply, each of the two pieces draws its half of a round corner. way: where the street goes on
  function round({ x, z, h, s, n }, end, way, half, height, code) {
    const i = end ? n - 1 : 0, m = end ? n - 2 : 1, l = Math.hypot(x[i] - x[m], z[i] - z[m]);
    if (h[i] > 0.02 || !l) return;
    const dx = (x[i] - x[m]) / l, dz = (z[i] - z[m]) / l, side = dx * way[1] - dz * way[0] > 0 ? -1 : 1; // 1: the outside of the bend is on the right
    const ax = -dz * side, az = dx * side, out = Math.hypot(dx - way[0], dz - way[1]), bx = (dx - way[0]) / out, bz = (dz - way[1]) / out;
    const middle = put(x[i], height(i, x[i], z[i]), z[i], 0, 1, 0, 0, s[i], half, code), rim = [];
    for (const [qx, qz] of [[ax, az], [ax + bx, az + bz], [bx, bz]]) {
      const k = half / Math.hypot(qx, qz), rx = x[i] + qx * k, rz = z[i] + qz * k;
      rim.push(put(rx, height(i, rx, rz), rz, 0, 1, 0, end ? side * half : -side * half, s[i] + (qx * dx + qz * dz) * (end ? k : -k), half, code));
    }
    for (const k of [0, 1]) mesh.tri(middle, rim[side > 0 ? k : k + 1], rim[side > 0 ? k + 1 : k]);
  }

  // ---------- junctions ----------

  for (const arms of junctions.values()) {
    const { e, end } = arms[0], i = end ? e.n - 1 : 0, x = e.pts[i * 2], z = e.pts[i * 2 + 1], up = e.lift ? e.lift[i] : 0; // its middle
    const edges = surfaceOf(x, z, arms), lift = Math.max(up, ...arms.map((arm) => arm.h));
    const rims = lift > 0.06 || (near && arms.some((arm) => arm.w > 1 || arm.w2 > 1)) ? rimsOf(x, z, arms, edges) : [];
    // Each road has its own height where it ends, and between them the surface rises and falls. more: there it lies as high as the road, elsewhere a
    // little higher. The material lifts a junction by a few millimetres more than a road, see `layer` in materials.js.
    const ends = new Map(arms.flatMap((arm) => [arm.a, arm.b].map((c) => [c, { h: arm.h > 0.02 ? ground(arm.x, arm.z) + arm.h : ground(...c), more: -0.0024 - arm.e.cls * 0.00072 }])));
    const level = up > 0.02 ? ground(x, z) + up : null, y = (c) => ends.get(c)?.h ?? level ?? ground(...c), code = SURFACE.junction << 8, known = new Map(), middle = [x, z];
    const corner = (c, h) => {
      if (!known.has(c)) known.set(c, put(c[0], h + (ends.get(c)?.more ?? 0.012), c[1], 0, 1, 0, c[0], c[1], 0, code));
      return known.get(c);
    };
    mesh.idx = lift > 0.06 ? tall : flat;
    for (const { p, q, arm } of edges) {
      const m = y(middle), a = y(p), b = y(q), wide = (p[0] - x) * (q[1] - z) - (p[1] - z) * (q[0] - x), heights = new Map([[middle, m], [p, a], [q, b]]);
      const height = ([cx, cz]) => { // on the ground the surface goes with it, above it is even
        if (lift <= 0.02) return ground(cx, cz);
        const u = ((cx - x) * (q[1] - z) - (cz - z) * (q[0] - x)) / wide, v = ((p[0] - x) * (cz - z) - (p[1] - z) * (cx - x)) / wide;
        return Math.max(m + (a - m) * u + (b - m) * v, ground(cx, cz));
      };
      for (const shape of creased([middle, p, q], heights, height, arm ? p : null)) {
        const ring = shape.map((c) => corner(c, heights.get(c)));
        for (let k = 2; k < ring.length; k++) mesh.tri(ring[0], ring[k], ring[k - 1]);
      }
    }
    // A small wall where it has a step: else one would look through below the higher part. The material lifts concrete by 2 cm less.
    for (const { c, turn, low } of near && lift > 0.02 ? stepsOf(x, z, edges, y) : []) {
      const l = Math.hypot(c[0] - x, c[1] - z), nx = (turn * (z - c[1])) / l, nz = (turn * (c[0] - x)) / l, top = y(c) + (ends.get(c)?.more ?? 0.012) + 0.02, high = top - low + 0.05;
      const v = put(x, y(middle) + 0.032, z, nx, 0, nz, high, 0, high, SURFACE.concrete << 8);
      put(c[0], top - high, c[1], nx, 0, nz, 0, l, high, SURFACE.concrete << 8);
      put(c[0], top, c[1], nx, 0, nz, high, l, high, SURFACE.concrete << 8);
      if (turn > 0) mesh.tri(v, v + 1, v + 2);
      else mesh.tri(v, v + 2, v + 1);
    }
    const over = ({ edge: { p, q } }) => Math.max(y(p) - ground(...p), y(q) - ground(...q)) > 0.06; // there a rail, on the ground a pavement
    const here = new Set(arms.map((arm) => arm.e));
    if (lift > 0.06) bear(x, z, arms, edges, rims, y, lift, over, here);
    for (const rim of near ? rims : []) if (!over(rim)) around(x, z, arms, here, rim);
  }

  // The pavement along a rim of a junction, if one of the two roads there has one. Where another street lies in its way, it has a gap.
  function around(x, z, arms, here, { edge: { p, q, between: [m, n] }, from, to, out, start, stop }) {
    if (!(m.w2 > 1 || n.w > 1)) return;
    const wide = (c) => (c === m.b ? Math.max(m.w2, 0.4) : c === n.a ? Math.max(n.w, 0.4) : (Math.max(m.w2, 0.4) + Math.max(n.w, 0.4)) / 2), l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const at = (t) => { // the corners at the street and behind it, and how wide it is there
      const [dx, dz] = t === from ? start : t === to ? stop : out, w = wide(p) + (wide(q) - wide(p)) * t, ax = p[0] + (q[0] - p[0]) * t, az = p[1] + (q[1] - p[1]) * t;
      return [ax, az, ax + dx * w, az + dz * w, w];
    };
    const others = arms.filter((arm) => arm !== m && arm !== n), shut = ([ax, az, bx, bz]) => {
      const mx = ax + (bx - ax) * 0.6, mz = az + (bz - az) * 0.6;
      return blocked(mx, mz, 0, here, 0.1) || others.some((arm) => onArm(x, z, arm, mx, mz, 0.1));
    };
    const places = bendsOf(...p, ...q, from, to, [from, (from + to) / 2, to]), many = Math.ceil((to - from) * l), more = Array.from({ length: many }, (_, i) => from + ((to - from) * (i + 0.5)) / many);
    if (more.some((t) => shut(at(t)))) places.push(...more);
    let last = null;
    for (const t of places.sort((s, t) => s - t)) {
      const place = at(t), [ax, az, bx, bz, w] = place;
      if (shut(place)) {
        last = null;
        continue;
      }
      const v = kerbstone(ax, az, bx, bz, -out[0], -out[1], t * l, t * l, w);
      if (last) {
        pave(last[0], v, -1);
        pavements.push(last[1], last[2], last[3], last[4], bx, bz, ax, az);
      }
      last = [v, ax, az, bx, bz];
    }
  }

  // What carries a raised junction: rails at its rim, the underside and a floor to stand on.
  function bear(x, z, arms, edges, rims, y, lift, over, here) {
    const high = lift > SOLID[0], thick = THICK[0], top = y([x, z]), known = new Map();
    // The floor below a triangle is a strip from its outer edge to the middle. If the roads have different heights, it gets narrow on the way, in
    // three steps: else it would reach over a road that leads down beside it.
    const steps = arms.some((arm) => Math.abs((y(arm.a) + y(arm.b)) / 2 - top) > 0.1) ? 3 : 1;
    for (const edge of near ? edges : []) {
      if (!edge.arm && !rims.some((rim) => rim.edge === edge)) continue;
      const { p, q } = edge, px = (p[0] + q[0]) / 2 - x, pz = (p[1] + q[1]) / 2 - z, rise = (y(p) + y(q)) / 2 - top, half = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
      const at = (t) => [ox + x + px * t, oz + z + pz * t, top + rise * t];
      for (let k = steps; k > 0; k--) lifts.push(...at(k / steps), ...at((k - 1) / steps), (half * k) / steps);
    }
    if (high) {
      const under = (c) => {
        if (!known.has(c)) known.set(c, put(c[0], y(c) - thick, c[1], 0, -1, 0, c[0] - x, c[1] - z, 5, SURFACE.concrete << 8));
        return known.get(c);
      };
      const middle = under([x, z]);
      for (const { p, q } of edges) mesh.tri(middle, under(p), under(q));
    }
    for (const rim of rims) {
      const { edge: { p, q }, from, to, out, start, stop } = rim, l = Math.hypot(q[0] - p[0], q[1] - p[1]), at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      if (!over(rim)) continue;
      const place = (t, [dx, dz]) => {
        const [px, pz] = at(t), h = y(p) + (y(q) - y(p)) * t, g = ground(px, pz);
        return { t, px, pz, dx, dz, h, g, down: high ? h - thick : g - 0.4 };
      };
      const ends = [place(from, start), place(to, stop)], [first, last] = ends.map(({ h, g }) => Math.max(0.02, Math.min(RAIL[0], (h - g) * 1.6 + 0.12)));
      const most = Math.min(first, last) + (to - from) * l * 0.3; // at the foot of a ramp a short rail would be a spike
      // What is in its way there, as in gate()
      const open = (t) => {
        const { px, pz, h, g } = place(t, out), ex = px + out[0] * 0.3, ez = pz + out[1] * 0.3;
        if (joined(ex, ez, h - g) || onward(px, pz, h)) return 1;
        return blocked(ex, ez, h - g, here, -0.05, null, null, h) || blocked(px, pz, h - g, here, -0.05, null, null, h) ? 2 : 0;
      };
      const pieces = near ? runs(open, from, to, Math.ceil((to - from) * l), 0.03 / l) : [[to, 0]]; // up to where, and what is in its way
      let a = ends[0];
      for (const [t, way] of pieces) {
        const b = t === to ? ends[1] : place(t, out), tops = [a, b].map((c) => (way ? LOW[way] : Math.min(first, most) + ((Math.min(last, most) - Math.min(first, most)) * (c.t - from)) / (to - from)));
        const [u, v] = [a, b].map((c, k) => parapet(c.px, c.pz, c.px + c.dx * deep, c.pz + c.dz * deep, ...out, c.h, tops[k], c.down, c.t * l));
        for (const k of faces) mesh.quad(u + k, u + k + 1, v + k + 1, v + k);
        if (walls && !way) walls.push(a.px, a.pz, b.px, b.pz, Math.min(a.down, b.down), Math.max(a.h + tops[0], b.h + tops[1]));
        a = b;
      }
    }
  }

  // ---------- flyovers and ramps ----------

  // Gives a raised road extra points where such an opening begins and ends, and where the solid part ends. gates: for each point what is in the way of
  // the rails from the one before to it, on the left and three times that on the right, see gate().
  function split(e, line) {
    const { x, z, h, s, n, left, right, lean, more } = line, half = e.width / 2, out = [], solid = SOLID[e.cls > ROAD.service ? 1 : 0], gates = [0];
    const copy = (i) => out.push([x[i], z[i], h[i], s[i], left[i * 2], left[i * 2 + 1], right[i * 2], right[i * 2 + 1], lean[i * 2], lean[i * 2 + 1], extra(line, i, -1), extra(line, i, 1)]);
    copy(0);
    for (let i = 1; i < n; i++) {
      const l = s[i] - s[i - 1], j = i * 2, mx = (z[i] - z[i - 1]) / l, mz = -(x[i] - x[i - 1]) / l;
      const at = (t) => [x[i - 1] + (x[i] - x[i - 1]) * t, z[i - 1] + (z[i] - z[i - 1]) * t, h[i - 1] + (h[i] - h[i - 1]) * t];
      // On the side k, 0 left or 1 right: how far out its edge is there, the way out, and the lean. The edge is a straight line from point to point,
      // also where the road gets narrow or ends at a slant. Footpaths do neither, and stairs turn sharply: they are cut square, so that at a corner
      // the edge is as high as the middle.
      const edge = (t, k) => {
        if (e.cls > ROAD.service) return [half, k ? -mx : mx, k ? -mz : mz, 0];
        const dir = k ? right : left, u = (half + extra(line, i - 1, k * 2 - 1)) * (1 - t), v = (half + extra(line, i, k * 2 - 1)) * t, w = u + v;
        return [w, (dir[j - 2] * u + dir[j] * v) / w, (dir[j - 1] * u + dir[j + 1] * v) / w, (lean[j - 2 + k] * u + lean[j + k] * v) / w];
      };
      const open = (t) => {
        const [px, pz, ph] = at(t), y = ground(px, pz) + ph;
        let sides = 0;
        for (const k of [0, 1]) {
          const [w, nx, nz] = edge(t, k), o = w + 0.3;
          sides += gate(px + nx * o, pz + nz * o, ph, e, px + nx * w, pz + nz * w, y, line) * (k ? 3 : 1);
        }
        return sides;
      };
      const every = e.cls > ROAD.service || crossed(x[i - 1], z[i - 1], x[i], z[i]) ? 0.4 : 1.5; // metres: so close it looks for openings
      const parts = h[i] > 0.06 || h[i - 1] > 0.06 ? runs(open, 0, 1, Math.ceil(l / every), 0.03 / l) : [[1, 0]];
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
        out.push([...at(t), s[i - 1] + l * t, p[1], p[2], q[1], q[2], p[3], q[3], p[0] - half, q[0] - half]);
        gates.push(sides);
      }
      copy(i);
      gates.push(sides);
    }
    if (out.length === n) return { ...line, gates };
    return {
      gates,
      x: out.map((p) => p[0]), z: out.map((p) => p[1]), h: out.map((p) => p[2]), s: Float32Array.from(out, (p) => p[3]), n: out.length,
      left: Float32Array.from(out.flatMap((p) => [p[4], p[5]])), right: Float32Array.from(out.flatMap((p) => [p[6], p[7]])),
      lean: Float32Array.from(out.flatMap((p) => [p[8], p[9]])), more: more && Float32Array.from(out.flatMap((p) => [p[10], p[11]])), joints: line.joints, corners: line.corners,
    };
  }

  function raise(e, line, half, drive) {
    const { x, z, h, s, n, left, right } = line;
    const kind = drive ? 0 : 1, thick = THICK[kind], wall = RAIL[kind], solid = SOLID[kind];
    const code = SURFACE.concrete << 8;
    const own = near && e.steel, wide = own ? 0 : deep; // drawn by the file of a station, only the walls are made here
    for (const [dir, side] of [[left, -1], [right, 1]]) {
      const place = (i) => {
        const g = ground(x[i], z[i]), y = g + h[i], nx = dir[i * 2], nz = dir[i * 2 + 1], reach = half + extra(line, i, side);
        const ox1 = x[i] + nx * (reach + 0.3), oz1 = z[i] + nz * (reach + 0.3);
        const down = h[i] < solid ? Math.min(ground(ox1, oz1), g) - 0.4 : y - thick;
        return { i, y, nx, nz, ox1, oz1, ix: x[i] + nx * reach, iz: z[i] + nz * reach, down };
      };
      // The edge at a point, with a rail or without. Returns the first of its corners.
      const edge = (p, open) => {
        const { i, y, nx, nz, ix, iz, down } = p, ex = ix + nx * wide, ez = iz + nz * wide;
        p.up = open ? LOW[open] : Math.min(wall, h[i] * 1.6 + 0.12);
        return parapet(ix, iz, ex, ez, nx, nz, y, p.up, down, s[i]);
      };
      let last = -1, prev = null, was = 0;
      for (let i = 0; i < n; i++) {
        if (h[i] < 0.06) {
          last = -1;
          continue;
        }
        const p = place(i);
        let open = 0;
        if (last >= 0) {
          // At a sharp corner of a footpath the rail is shorter than the line that split() looked along
          if (near && !drive) open = gate((p.ox1 + prev.ox1) / 2, (p.oz1 + prev.oz1) / 2, (h[i] + h[i - 1]) / 2, e, (p.ix + prev.ix) / 2, (p.iz + prev.iz) / 2, (p.y + prev.y) / 2, line);
          else if (near) open = side < 0 ? line.gates[i] % 3 : Math.floor(line.gates[i] / 3);
          if (open !== was) last = edge(prev, open);
        }
        const v = edge(p, open);
        if (last >= 0) {
          for (const q of own ? [] : faces) {
            if (side > 0) mesh.quad(last + q + 1, last + q, v + q, v + q + 1);
            else mesh.quad(last + q, last + q + 1, v + q + 1, v + q);
          }
          if (walls && !open) walls.push(prev.ix, prev.iz, p.ix, p.iz, Math.min(prev.down, p.down), Math.max(prev.y + prev.up, p.y + p.up));
        }
        last = v;
        prev = p;
        was = open;
      }
    }
    if (own) return;
    if (e.roofed) canopy(e, line, half);
    // The underside.
    let prev = -1;
    const w = half + wide;
    for (let i = 0; i < n; i++) {
      if (i && h[i] < solid !== h[i - 1] < solid) front(h[i] < solid ? i : i - 1, h[i] < solid ? i - 1 : i);
      if (h[i] < solid) {
        prev = -1;
        continue;
      }
      const y = ground(x[i], z[i]) + h[i] - thick, a = w + extra(line, i, -1), b = w + extra(line, i, 1);
      const v = put(x[i] + left[i * 2] * a, y, z[i] + left[i * 2 + 1] * a, 0, -1, 0, -a, s[i], w, code);
      put(x[i] + right[i * 2] * b, y, z[i] + right[i * 2 + 1] * b, 0, -1, 0, b, s[i], w, code);
      if (prev >= 0) mesh.quad(prev + 1, prev, v, v + 1);
      prev = v;
    }

    // The wall under the road where the solid part ends, seen from the higher side.
    function front(i, to) {
      const l = Math.hypot(x[to] - x[i], z[to] - z[i]) || 1, nx = (x[to] - x[i]) / l, nz = (z[to] - z[i]) / l;
      const [ax, az, bx, bz] = [x[i] - nz * w, z[i] + nx * w, x[i] + nz * w, z[i] - nx * w];
      const top = ground(x[i], z[i]) + h[i] - 0.05, low = Math.min(ground(ax, az), ground(bx, bz)) - 0.4;
      const v = put(ax, low, az, nx, 0, nz, 0, 0, top - low, code);
      put(bx, low, bz, nx, 0, nz, 0, w * 2, top - low, code);
      put(bx, top, bz, nx, 0, nz, top - low, w * 2, top - low, code);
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

  function rail(e, line, dir, d, off) {
    const { h, s, n } = line;
    let last = -1;
    for (let i = 0; i < n; i++) {
      const [px, pz] = off(i, d);
      if (h[i] > 0.1 || blocked(px, pz, h[i], e, 0.6, line)) {
        last = -1;
        continue;
      }
      const y = ground(px, pz);
      const nx = -dir[i * 2], nz = -dir[i * 2 + 1];
      const v = put(px, y + 0.42, pz, nx, 0, nz, 0, s[i], 0.4, SURFACE.rail << 8);
      put(px, y + 0.76, pz, nx, 0, nz, 0.34, s[i], 0.4, SURFACE.rail << 8);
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

// Cuts a shape without dents where the ground changes its slope, if one could see that. shape: its corners [x, z]. heights: how high each of them
// is, a map. height: the same for any place. straight: the edge that begins at this corner stays as it is, or null: the end of a road is one straight
// line, and else one would look through between the two. Gives the parts, and puts new corners into `heights`.
// An edge gets a new corner only if it is itself more than a centimetre off there. So two shapes that share an edge always fit together.
function creased(shape, heights, height, straight) {
  const next = shape[(shape.indexOf(straight) + 1) % shape.length];
  let parts = [shape];
  for (let way = 0; way < 3; way++) {
    const at = ([x, z]) => (way ? (way > 1 ? x + z : z) : x) / GRID;
    let from = Infinity, to = -Infinity;
    for (const c of shape) {
      from = Math.min(from, at(c));
      to = Math.max(to, at(c));
    }
    for (let g = Math.floor(from + 1e-4) + 1; g < to - 1e-4; g++) parts = parts.flatMap((part) => {
      const ring = [], cut = []; // the corners with new ones between them, and where the crease comes in and goes out: at a corner, or at one of two
      let bent = null, end = null;
      part.forEach((p, i) => {
        const q = part[(i + 1) % part.length], a = at(p) - g, b = at(q) - g, t = a / (a - b);
        ring.push(p);
        if (a === 0) cut.push([p]);
        if (a * b >= 0) return;
        const c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], h = height(c);
        if (Math.abs(heights.get(p) * (1 - t) + heights.get(q) * t - h) < 0.01) cut.push(t < 0.5 ? [p, q] : [q, p]);
        else {
          heights.set(c, h);
          ring.push(c);
          cut.push([c]);
          bent = [p, c, q];
          if (p === straight && q === next) end = c;
        }
      });
      if (!bent || cut.length < 2) return [part];
      // Where an edge stays, the cut goes to the closer one of its corners, but not along the edge with the new corner
      const [m, n] = cut.map((some) => ring.indexOf(some.find((c) => c === bent[1] || !bent.includes(c)))).sort((i, k) => i - k), sides = [];
      if (end) { // the cut stops half a metre before the end of a road, and from there the surface goes over to its straight line
        const [x, z] = ring[ring[m] === end ? n : m], k = Math.min(0.5, 0.5 / Math.hypot(x - end[0], z - end[1])), c = [end[0] + (x - end[0]) * k, end[1] + (z - end[1]) * k];
        heights.set(c, height(c));
        ring[ring.indexOf(end)] = c;
        sides.push([straight, next, c]);
      }
      sides.push(ring.slice(m, n + 1), [...ring.slice(n), ...ring.slice(0, m + 1)]);
      return sides.filter((side) => side.length > 2);
    });
  }
  return parts;
}

// Is this the first or the last point of a road?
const endsAt = ({ pts, n }, x, z) => (pts[0] === x && pts[1] === z) || (pts[n * 2 - 2] === x && pts[n * 2 - 1] === z);

// Is another piece one of those that go on from an end of a line, and is a place close to that end on this side of the slant between them?
// Not where its corner sticks out beside the line.
function goesOn({ x, z, n, left, right, joints, corners }, other, px, pz) {
  for (const end of [0, 1]) {
    if (!joints[end]?.mates.includes(other)) continue;
    const i = end ? n - 1 : 0, dx = px - x[i], dz = pz - z[i], side = dx * left[i * 2] + dz * left[i * 2 + 1] > 0 ? 0 : 1, dir = side ? right : left;
    if (corners[end * 2 + side]) continue;
    if ((dz * dir[i * 2] - dx * dir[i * 2 + 1]) * (end === side ? -1 : 1) < 0.05 && Math.hypot(dx, dz) < other.width / 2 + 3) return true;
  }
  return false;
}

// How many metres further out than half its width the edge of a line is at a point, on the side -1 left or 1 right: see `more` in trace().
const extra = ({ more }, i, side) => (more ? more[side < 0 ? i * 2 : i * 2 + 1] : 0);

// Follows a road and returns its points with extra ones where the ground changes slope,
// its length so far, and the sideways direction at every point. ends: how the street goes on from it, see joints.js.
// Also returns
//   joints: only those where this piece ends at a slant
//   lean: for every point two numbers, for its left and its right half: how much further along the road a line across it gets there for each
//     metre to the right. In a bend within the piece there is no such number, and it is 0.
//   more: null, or where the piece before or after it is wider, for every point how many metres its left and its right edge are further out
//     than half its own width
//   corners: at the start left and right, at the end left and right: does its corner stick out beside the other piece? It does at the inside
//     of a bend where both end square, `tight` in joints.js, and where it does not get as wide as the other one, because it is too short or
//     another road lies there. taken(line, x, z, height) tells whether a place is on such a road.
function trace(e, ground, ends, taken) {
  const px = [], pz = [], ph = [], crease = [];
  const add = (x, z, h, only) => {
    px.push(x);
    pz.push(z);
    ph.push(h);
    crease.push(only); // is it no point of the map?
  };
  const { total, ta, tb } = lengths(e);
  const joints = ends.map((joint) => (joint?.sharp ? null : joint)), stub = total < STUB;
  const back = joints[0]?.way.map((v) => -v), on = joints[1]?.way; // how the street comes to the start of this piece, and goes on from its end
  const wider = joints.map((joint) => (joint ? Math.max(0, (joint.mates[0].width - e.width) / 2) : 0));
  const tapers = wider.map((d) => Math.min(d * TAPER, NARROWS, (total - ta - tb) * 0.45)), steep = tapers.map((l, end) => l < wider[end] * STEEP);
  const narrow = [tapers[0], total - tapers[1]].filter((_, end) => wider[end] && !steep[end]); // so far along the road it has its own width
  if (stub) {
    if (!back && !on) return null;
    for (const i of [0, e.n - 1]) add(e.pts[i * 2], e.pts[i * 2 + 1], e.lift ? e.lift[i] : 0, false);
  }
  let run = 0;
  for (let i = 1; i < e.n && !stub; i++) {
    const k = i * 2;
    const ax = e.pts[k - 2], az = e.pts[k - 1], bx = e.pts[k], bz = e.pts[k + 1];
    const ha = e.lift ? e.lift[i - 1] : 0, hb = e.lift ? e.lift[i] : 0;
    const l = Math.hypot(bx - ax, bz - az);
    if (l < 0.02) continue;
    const from = Math.max(0, (ta - run) / l), to = Math.min(1, (total - tb - run) / l);
    const cuts = [from, to];
    for (const d of narrow) if ((d - run) / l > from && (d - run) / l < to) cuts.push((d - run) / l);
    run += l;
    if (from >= 1 || to <= 0) continue;
    if (ha < 0.02 || hb < 0.02 || l > 20) bendsOf(ax, az, bx, bz, from, to, cuts);
    for (const t of cuts.sort((a, b) => a - b)) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const m = px.length;
      if (m && Math.hypot(px[m - 1] - x, pz[m - 1] - z) < 0.05) {
        if (t < to || !crease[m - 1]) continue;
        for (const list of [px, pz, ph, crease]) list.pop(); // the point of the map counts more than a crease of the ground beside it
      }
      add(x, z, ha + (hb - ha) * t, t > from && t < to);
    }
  }
  const n = px.length;
  if (n < 2) return null;
  const s = new Float32Array(n), more = narrow.length ? new Float32Array(n * 2) : null, corners = [false, false, false, false];
  const left = new Float32Array(n * 2), right = new Float32Array(n * 2), lean = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    if (i) s[i] = s[i - 1] + Math.hypot(px[i] - px[i - 1], pz[i] - pz[i - 1]);
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let d1x = px[i] - px[a], d1z = pz[i] - pz[a], d2x = px[b] - px[i], d2z = pz[b] - pz[i];
    const l1 = stub ? 0 : Math.hypot(d1x, d1z), l2 = stub ? 0 : Math.hypot(d2x, d2z);
    if (l1) [d1x, d1z] = [d1x / l1, d1z / l1];
    if (l2) [d2x, d2z] = [d2x / l2, d2z / l2];
    if (!l1) [d1x, d1z] = back ?? (l2 ? [d2x, d2z] : on);
    if (!l2) [d2x, d2z] = on ?? [d1x, d1z];
    let mx = d1x + d2x, mz = d1z + d2z;
    const ml = Math.hypot(mx, mz) || 1;
    mx /= ml;
    mz /= ml;
    const stretch = Math.min(1.8, 1 / Math.max(0.2, mx * d1x + mz * d1z));
    left[i * 2] = mz * stretch;
    left[i * 2 + 1] = -mx * stretch;
    right[i * 2] = -mz * stretch;
    right[i * 2 + 1] = mx * stretch;
    const joint = stub ? null : i === 0 ? joints[0] : i === n - 1 ? joints[1] : null;
    if (!joint) continue;
    const [ox, oz] = i ? [d1x, d1z] : [d2x, d2z]; // its own direction
    lean[i * 2] = lean[i * 2 + 1] = (mx * oz - mz * ox) * stretch;
    if (!joint.tight) continue;
    const inside = d1x * d2z - d1z * d2x > 0 ? 1 : 0; // 0 left, 1 right
    if (inside) right.set([-oz, ox], i * 2);
    else left.set([oz, -ox], i * 2);
    lean[i * 2 + inside] = 0;
    corners[(i ? 2 : 0) + inside] = true;
  }
  const line = { x: px, z: pz, h: ph, s, n, left, right, lean, more, joints, corners };
  // A crease of the ground close to a slanted end gets the same slant. If it went straight across there, the edge at the inside of the bend
  // would run back from it to the end.
  joints.forEach((joint, end) => {
    const own = end ? n - 1 : 0, step = end ? -1 : 1;
    for (let i = own + step, k = own; joint && crease[i] && Math.abs(s[i] - s[k]) < joint.bend * (e.width / 2 + wider[end] + PAVEMENT); k = i, i += step) {
      for (const list of [left, right, lean]) list.copyWithin(i * 2, own * 2, own * 2 + 2);
    }
    if (wider[end]) for (const [k, dir] of [left, right].entries()) {
      const at = (i) => wider[end] * (1 - Math.abs(s[i] - s[own]) / tapers[end]), edge = (i, q) => (q ? pz : px)[i] + dir[i * 2 + q] * (e.width / 2 + Math.max(0, at(i)));
      let busy = steep[end], i = own;
      for (; !busy && at(i) > 0.01; i += step) busy = !!taken?.(line, (edge(i, 0) + edge(i + step, 0)) / 2, (edge(i, 1) + edge(i + step, 1)) / 2, (ph[i] + ph[i + step]) / 2);
      if (!busy) for (i = own; at(i) > 0.01; i += step) more[i * 2 + k] = at(i);
      corners[end * 2 + k] ||= busy;
    }
  });
  void ground;
  return line;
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
