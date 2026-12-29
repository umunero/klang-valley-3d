// Builds roads, pavements, junctions, flyovers with their columns, and street lamp positions.
// Lane markings and paving are drawn by the road material, which gets the position across and
// along the road for every point.

import { AISLE, COVERED, LINK, ONEWAY, ROAD, ZEBRA } from '../../shared/kinds.js';
import { Grow, MeshData } from './mesh.js';
import { KERB } from './walls.js';

// Kinds of surface, shared with the road material.
export const SURFACE = { road: 0, junction: 1, pavement: 2, path: 3, steps: 4, concrete: 5, zebra: 6, rail: 7, plaza: 8, kerb: 9, dirt: 10 };

// Raised roads: how thick they are, how high the rail is, and up to which height they are solid below,
// because nobody could walk there. The first number is for roads for cars, the second for footpaths.
const THICK = [1.1, 0.45], RAIL = [0.85, 1.05];
export const SOLID = THICK.map((thick) => thick + 2);
const GRID = 62.5; // size of the ground triangles
const UNDER = 0.3; // metres that a road goes on below a junction, which lies a little higher: or one would look under its edge and see a thin line of grass
const BEND = 0.01; // metres that a pavement may be off the ground between two of its points: fewer triangles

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
  const pavements = []; // the tops of those one can walk on, and of the kerb stones where there is none, four corners each
  const near = detail === 2;

  // Every road for cars, also those just behind the border of this tile, to find out where a pavement or barrier would block another
  // road, and every raised footpath, to leave an opening in the rails where two of them meet. Those with a roof have a list of their own.
  const grid = new Map(), decks = new Map(), roofs = new Map();
  const cell = (x, z) => Math.floor(x / 30) * 4096 + Math.floor(z / 30);
  if (near) {
    for (const e of [...tile.roads, ...(tile.beyond?.roads ?? []).filter((e) => e.cls <= ROAD.service)]) {
      if (e.cls > ROAD.service ? !e.lift : e.flags & COVERED) continue;
      const map = e.cls <= ROAD.service ? grid : e.flags & COVERED ? roofs : decks;
      const pad = e.width / 2 + 1;
      for (let i = 1; i < e.n; i++) {
        const k = i * 2;
        const s = [e.pts[k - 2], e.pts[k - 1], e.pts[k], e.pts[k + 1], e.width / 2, e.lift ? e.lift[i - 1] : 0, e.lift ? e.lift[i] : 0, e];
        for (let x = Math.floor((Math.min(s[0], s[2]) - pad) / 30); x <= Math.floor((Math.max(s[0], s[2]) + pad) / 30); x++) {
          for (let z = Math.floor((Math.min(s[1], s[3]) - pad) / 30); z <= Math.floor((Math.max(s[1], s[3]) + pad) / 30); z++) {
            const c = x * 4096 + z;
            const list = map.get(c);
            if (list) list.push(s);
            else map.set(c, [s]);
          }
        }
      }
    }
  }
  // Is another road there? Returns the piece of it, or null. next: the road that this one goes on as, see joints(). Where they meet it is no other road.
  const blocked = (x, z, h, own, pad, next = null) => {
    const list = grid.get(cell(x, z));
    if (!list) return null;
    for (let i = 0; i < list.length; i++) { // it is asked very often
      const s = list[i], dx = s[2] - s[0], dz = s[3] - s[1], px = x - s[0], pz = z - s[1], reach = s[4] + pad;
      const l2 = dx * dx + dz * dz, along = px * dx + pz * dz, t = along <= 0 ? 0 : along >= l2 ? 1 : along / l2;
      const ex = dx * t - px, ez = dz * t - pz;
      if (ex * ex + ez * ez < reach * reach && s[7] !== own && s[7] !== next && Math.abs(s[5] + (s[6] - s[5]) * t - h) < 1.6) return s;
    }
    return null;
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

  // Is there an opening in the rail at this place of a raised road? Raised footpaths join there. px, pz: the outside of the rail,
  // ph: metres above the ground, ex, ez, y: the edge of the floor.
  const gate = (px, pz, ph, e, ex, ez, y) => joined(px, pz, ph, e) || onward(ex, ez, y, e) || (e.cls > ROAD.service && !!blocked(px, pz, ph, e, 0.2));

  const put = (x, y, z, nx, ny, nz, across, along, half, code) => {
    const v = mesh.vert(x, y, z, nx, ny, nz);
    mesh.setA(across * 100, (along % 1600) * 20, half * 100, code);
    return v;
  };

  // Lays a piece on the ground, which is folded along the edges of its triangles: there it is cut, or grass would come through the road.
  // ring: the numbers of its corners in the mesh. FLAT: metres, a fold that lifts it less is left out.
  const FLAT = plain ? 0.004 : 0.0002;
  const least = new Float64Array(3), most = new Float64Array(3);
  const lay = (ring) => {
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
          lay([ring[0], ring[1], ring[2]]);
          lay([ring[0], ring[2], ring[3]]);
          return;
        }
        parts = (parts ?? [ring]).flatMap((p) => halves(p, k, g * GRID));
      }
    }
    if (!parts) for (let k = 2; k < ring.length; k++) mesh.tri(ring[0], ring[k - 1], ring[k]);
    else for (const p of parts) for (let k = 2; k < p.length; k++) mesh.tri(p[0], p[k - 1], p[k]);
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
  const halves = (ring, k, line) => {
    const one = [], other = [], cuts = [], { a } = mesh.pos, over = (v) => a[v * 3 + 1] - ground(a[v * 3], a[v * 3 + 2]);
    let here = 0, there = 0; // how far it reaches to both sides
    ring.forEach((v, i) => {
      const w = ring[(i + 1) % ring.length], p = place(v, k) - line, q = place(w, k) - line;
      here = Math.max(here, -p);
      there = Math.max(there, p);
      if (p < 0.005) one.push(v);
      if (p > -0.005) other.push(v);
      if (Math.min(p, q) > -0.005 || Math.max(p, q) < 0.005) return;
      const t = p / (p - q), x = a[v * 3] + (a[w * 3] - a[v * 3]) * t, z = a[v * 3 + 2] + (a[w * 3 + 2] - a[v * 3 + 2]) * t, y = ground(x, z);
      cuts.push({ v, w, t, x, y: y + over(v) + (over(w) - over(v)) * t, z });
      one.push(null);
      other.push(null);
    });
    // How much the ground bends there, for each metre. Close to a corner of the ground's triangles that is only right close to the fold.
    const d = Math.max(0.02, Math.min(1, here, there)), sx = k < 2 ? d / (k + 1) : 0, sz = k ? d / (3 - k) : 0;
    const bend = Math.max(...cuts.map(({ x, z }) => Math.abs(ground(x + sx, z + sz) + ground(x - sx, z - sz) - 2 * ground(x, z)) / d));
    const long = cuts.length > 1 && Math.hypot(cuts[0].x - cuts[1].x, cuts[0].z - cuts[1].z) > 40; // there it may bend more in between
    if (cuts.length && !long && (bend * here * there) / (here + there) < FLAT) return [ring];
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

  // One more road at a junction. i: the point of its line where it arrives, at: the number of the junction, flip: is that the end of the line?
  const junctions = new Map();
  const arrive = (e, { x, z, h, left, right, n }, i, at, flip, loose = false) => {
    const c = junctions.get(spot(at)) ?? junctions.set(spot(at), []).get(spot(at)), half = e.width / 2;
    const l = [x[i] + left[i * 2] * half, z[i] + left[i * 2 + 1] * half], r = [x[i] + right[i * 2] * half, z[i] + right[i * 2 + 1] * half];
    const m = Math.max(0, Math.min(n - 1, i === 0 ? 1 : i - 1));
    const dx = x[i] - x[m], dz = z[i] - z[m];
    const d = Math.hypot(dx, dz) || 1;
    c.push({ e, loose, a: flip ? r : l, b: flip ? l : r, x: x[i], z: z[i], h: h[i], top: e.lift ? e.lift[flip ? e.n - 1 : 0] : 0, dx: dx / d, dz: dz / d, w: pavementWidth(e, flip ? 1 : -1), w2: pavementWidth(e, flip ? -1 : 1) });
  };
  const drawn = (e) => near || (e.lift && e.cls <= ROAD.service && !(e.flags & AISLE));
  const shape = (e) => (near ? (plain && !e.lift ? thin(e, 0.2) : e) : thin(e, detail ? 0.5 : 1.5));
  const { meets, spot, loose } = joints(tile.roads.filter(drawn), (tile.beyond?.roads ?? []).filter(drawn), shape);

  for (const [number, e] of tile.roads.entries()) {
    if (!drawn(e)) continue;
    const meet = meets.get(e) ?? ALONE;
    let line = trace(shape(e), ground, meet);
    if (!line) continue;
    mesh.idx = e.lift ? tall : flat;
    if (near && e.lift) line = split(e, line);
    const { x, z, h, s, n, left, right, fold } = line;
    const half = e.width / 2;
    const drive = e.cls <= ROAD.service;
    const surface = e.flags & ZEBRA ? SURFACE.zebra : drive ? SURFACE.road : e.cls === ROAD.plaza ? SURFACE.plaza : e.cls === ROAD.steps ? SURFACE.steps : e.cls === ROAD.track ? SURFACE.dirt : SURFACE.path;
    const code = Math.min(e.cls, 15) | (Math.min(e.lanes, 7) << 4) | (e.flags & ONEWAY ? 128 : 0) | (surface << 8);
    // Two that lie on each other get a fixed order, or it is chance which one is seen: slip roads, one direction, the other one, and then by
    // their number. All that is about a millimetre, the classes in the road material are as much apart.
    const order = ((e.flags & LINK ? 0 : x[n - 1] - x[0] > 0 ? 8 : 4) + (number % 4)) * 0.0001;
    const height = (i, px, pz) => (h[i] > 0.02 ? ground(x[i], z[i]) + h[i] : ground(px, pz)) + order;

    // The surface itself. The points where only the ground has a fold are not needed for that, see lay().
    let prev = -1, before = false;
    for (let i = 0; i < n; i++) {
      const low = near && h[i] < 0.02;
      if (low && fold?.[i] && h[i - 1] < 0.02 && h[i + 1] < 0.02) continue;
      const on = i === 0 && e.ta > 0 ? -UNDER : i === n - 1 && e.tb > 0 ? UNDER : 0, ox1 = -left[i * 2 + 1] * on, oz1 = left[i * 2] * on;
      const lx = x[i] + left[i * 2] * half + ox1, lz = z[i] + left[i * 2 + 1] * half + oz1;
      const rx = x[i] + right[i * 2] * half + ox1, rz = z[i] + right[i * 2 + 1] * half + oz1;
      const a = put(lx, height(i, lx, lz), lz, 0, 1, 0, -half, s[i] + on, half, code);
      put(rx, height(i, rx, rz), rz, 0, 1, 0, half, s[i] + on, half, code);
      if (prev >= 0) {
        if (low && before) lay([prev, prev + 1, a + 1, a]);
        else mesh.quad(prev, prev + 1, a + 1, a);
      }
      prev = a;
      before = low;
    }
    for (const { last, way, wide } of meet.sharp) slice(line, last ? n - 1 : 0, last, half, way, wide, height, code);
    if (drive && near) {
      if (e.ta > 0) arrive(e, line, 0, e.a, false);
      if (e.tb > 0) arrive(e, line, n - 1, e.b, true);
    }

    if (e.lift) {
      raise(e, line, half, drive, meet);
      // Where it leaves the land its edges lie on the land, and there it leans like a hillside.
      const edge = (i, dir) => height(i, x[i] + dir[i * 2] * half, z[i] + dir[i * 2 + 1] * half);
      if (near) for (let i = 1; i < n; i++) if (h[i] > 0.05 || h[i - 1] > 0.05) {
        const [l0, r0, l1, r1] = [edge(i - 1, left), edge(i - 1, right), edge(i, left), edge(i, right)];
        lifts.push(ox + x[i - 1], oz + z[i - 1], (l0 + r0) / 2, ox + x[i], oz + z[i], (l1 + r1) / 2, half, (l0 - r0) / 2, (l1 - r1) / 2);
      }
      // Where a bridge that is not steep turns, the two straight floors leave a hole at the outside of the bend. A short piece closes it.
      const steep = (i) => i > 0 && i < n && Math.abs(h[i] - h[i - 1]) > (s[i] - s[i - 1]) * 0.2;
      if (near) for (let i = 0; i < n; i++) {
        const nx = left[i * 2], nz = left[i * 2 + 1], k = Math.hypot(nx, nz); // so many times further from the middle the edge is in the bend
        if (k < 1.0003 || h[i] < 2 || steep(i) || steep(i + 1)) continue;
        const q = (half * Math.sqrt(1 - 1 / (k * k)) + 0.1) / k, y = ground(x[i], z[i]) + h[i];
        lifts.push(ox + x[i] + nz * q, oz + z[i] - nx * q, y, ox + x[i] - nz * q, oz + z[i] + nx * q, y, half * k, 0, 0);
      }
    }
    if (!near || !drive || e.flags & (COVERED | AISLE)) continue;

    // Pavements beside town roads, a kerb beside small streets, rails beside highways. Those of a ramp are on the ground, too: over the stairs
    // and in the rooms of a station they are cut out like all others, see cut.js.
    mesh.idx = flat;
    for (const side of [-1, 1]) {
      const w = pavementWidth(e, side), highway = e.cls <= ROAD.trunk;
      if (!highway && (!w || (plain && w < 0.4))) continue;
      const next = [meet.before, meet.after], goes = [...next];
      let way = { x, z, h, s, n, dir: side < 0 ? left : right };
      const off = (i, d) => [mid(way.x, i) + mid(way.dir, i, 2) * d, mid(way.z, i) + mid(way.dir, i, 2, 1) * d]; // d metres beside the place i, see parts()
      const out = highway ? 0.35 : w * 0.6; // so far beside the road it is asked for others
      const taken = (i) => { // is another road there, or is this one a bridge there?
        const high = mid(way.h, i), to = mid(way.s, i), back = way.s[way.n - 1] - to;
        return high > 0.1 || !!blocked(...off(i, half + out), high, e, highway ? 0.6 : 0.1, Math.min(to, back) > 8 ? null : to < back ? next[0] : next[1]);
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
      for (const k of [0, 1]) {
        const i = k ? n - 1 : 0, l = s[i || 1] - s[i ? i - 1 : 0] || 1;
        if (!next[k] || !taken(i)) continue;
        next[k] = null;
        way.dir[i * 2] = (-side * (z[i || 1] - z[i ? i - 1 : 0])) / l;
        way.dir[i * 2 + 1] = (side * (x[i || 1] - x[i ? i - 1 : 0])) / l;
      }
      if (highway) {
        for (const part of parts(line, taken, 4, goes)) {
          if (part.taken) fill(part);
          else rail(part, way, half + 0.35, off);
        }
        continue;
      }
      way = shifted(line, way.dir, half + w / 2);
      const kind = (w > 1 ? SURFACE.pavement : SURFACE.kerb) << 8, edge = SURFACE.kerb << 8;
      for (const part of parts(way, taken, w > 1 ? 4 : 1.5, goes)) {
        if (part.taken) fill(part);
        if (part.taken || (plain && w < 1)) continue;
        let last = -1, lax = 0, laz = 0, lbx = 0, lbz = 0;
        for (const i of even(part, w)) {
          const [ax, az] = off(i, half - 0.02), [bx, bz] = off(i, half + w);
          const ya = ground(ax, az), yb = ground(bx, bz);
          const nx = -mid(way.dir, i, 2), nz = -mid(way.dir, i, 2, 1), d = mid(way.s, i);
          const v = put(ax, ya - 0.05, az, nx, 0.3, nz, 0, d, w, edge);
          put(ax, ya + KERB, az, nx, 0.3, nz, 0.1, d, w, edge);
          put(ax, ya + KERB, az, 0, 1, 0, 0, d, w, kind);
          put(bx, yb + KERB, bz, 0, 1, 0, w, d, w, kind);
          put(bx, yb + KERB, bz, -nx, 0.2, -nz, 0, d, w, edge);
          put(bx, yb - 0.2, bz, -nx, 0.2, -nz, 0.1, d, w, edge);
          if (last >= 0) {
            for (const q of plain ? [0, 2] : [0, 2, 4]) { // the step up, the top, the step down behind it
              if (side > 0) mesh.quad(last + q, last + q + 1, v + q + 1, v + q);
              else mesh.quad(last + q + 1, last + q, v + q, v + q + 1);
            }
            pavements.push(lax, laz, lbx, lbz, bx, bz, ax, az);
          }
          if (w > 1 && !Number.isInteger(i)) { // it ends in front of another road, with a step
            const back = i === part[0] ? -1 : 1, ex = -nz * side * back, ez = nx * side * back; // to that road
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

  // ---------- junctions ----------

  for (const { e, last, at } of near ? loose : []) {
    const line = junctions.has(spot(at)) && trace(shape(e), ground, ALONE);
    if (line) arrive(e, line, last ? line.n - 1 : 0, at, last, true);
  }
  for (const all of junctions.values()) {
    if (all.length < 2) continue;
    let jx = 0, jz = 0;
    for (const a of all) {
      jx += a.x;
      jz += a.z;
    }
    jx /= all.length;
    jz /= all.length;
    for (const a of all) a.t = Math.atan2(a.z - jz, a.x - jx);
    all.sort((p, q) => p.t - q.t);
    // One that begins inside of it does not count, or its edge would go inwards there.
    const arms = all.filter(({ loose, a, b }, i) => {
      const from = all[(i || all.length) - 1].b, to = all[(i + 1) % all.length].a;
      return !loose || areaOf([from, to, a]) < 0 || areaOf([from, to, b]) < 0;
    });
    const lift = Math.max(...arms.map((a) => a.h)), low = arms.some((a) => a.h < 0.06); // how high it is, and whether roads leave it on the ground
    mesh.idx = lift > 0.06 ? tall : flat;
    const yAt = (px, pz) => ground(px, pz) + 0.012, y = yAt(jx, jz) + arms[0].top;
    const code = SURFACE.junction << 8;
    const middle = put(jx, y, jz, 0, 1, 0, jx, jz, 0, code);
    const ring = [];
    for (const a of arms) {
      a.y = a.h > 0.02 ? ground(a.x, a.z) + a.h + 0.012 : null;
      for (const [px, pz] of [a.a, a.b]) ring.push(put(px, a.y ?? yAt(px, pz), pz, 0, 1, 0, px, pz, 0, code));
    }
    for (let i = 0; i < ring.length; i++) {
      const piece = [middle, ring[(i + 1) % ring.length], ring[i]];
      if (low) lay(piece);
      else mesh.tri(...piece);
    }
    if (lift > 0.06) bear(arms, jx, jz, y, lift, yAt);
    if (lift > 0.4) continue;
    // Pavement around the corners, and straight on where no road leaves.
    for (let i = 0; i < arms.length; i++) {
      const p = arms[i], q = arms[(i + 1) % arms.length], turn = (q.t - p.t + Math.PI * 2) % (Math.PI * 2);
      if (p !== q && (p.w2 > 1 || q.w > 1) && turn < 3.4 && turn > 0.25) corner(p, q);
    }
  }

  // The pavement at a junction from the road p to the next one, q.
  function corner(p, q) {
    const third = (c) => blocked(...c, 0, p.e, -0.2, q.e), on = (arm, c, d) => [c[0] + arm.dx * d, c[1] + arm.dz * d]; // on: so many metres further on to the junction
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
      const end = meets ?? on(arm, a, Math.max(0, (b[0] - a[0]) * arm.dx + (b[1] - a[1]) * arm.dz) + 3), free = until(a, end);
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
      const dx = px - c[0], dz = pz - c[1], [across, along] = wp > 1 && wq > 1 ? both[k] : [Math.abs(dx * arm.dz - dz * arm.dx), dx * arm.dx + dz * arm.dz];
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
    for (let j = 0; j <= 4; j++) {
      const a = from - (side * turn * j) / 4, r = half + ((wide - half) * j) / 4, v = at(Math.cos(a) * r, Math.sin(a) * r);
      if (!j) continue;
      const piece = [middle, side > 0 ? v - 1 : v, side > 0 ? v : v - 1];
      if (near && h[i] < 0.02) lay(piece);
      else mesh.tri(...piece);
    }
    if (!near || h[i] < 0.05) return;
    const bx = ux + way[0], bz = uz + way[1], b = half / (Math.hypot(bx, bz) || 1), y = height(i, x[i], z[i]);
    lifts.push(ox + x[i], oz + z[i], y, ox + x[i] + bx * b, oz + z[i] + bz * b, y, half * 0.9, 0, 0);
  }

  // What carries a raised junction: rails between its roads, the underside and a floor to stand on.
  function bear(arms, jx, jz, y, lift, yAt) {
    const high = lift > SOLID[0], thick = THICK[0], concrete = SURFACE.concrete << 8;
    const middle = high ? put(jx, y - thick, jz, 0, -1, 0, 0, 0, 5, concrete) : 0, under = [];
    arms.forEach((p, i) => {
      const q = arms[(i + 1) % arms.length], [ax, az] = p.b, [bx, bz] = q.a;
      const ay = p.y ?? yAt(ax, az), by = q.y ?? yAt(bx, bz), mx = (ax + bx) / 2, mz = (az + bz) / 2, l = Math.hypot(bx - ax, bz - az);
      const floor = (x, z, h, half) => near && lifts.push(ox + x, oz + z, h, ox + jx, oz + jz, y, half, 0, 0);
      floor(p.x, p.z, p.y ?? yAt(p.x, p.z), Math.hypot(ax - p.a[0], az - p.a[1]) / 2);
      floor(mx, mz, (ay + by) / 2, l / 2);
      if (high) for (const [x, z, h] of [[...p.a, p.y ?? yAt(...p.a)], [ax, az, ay]]) under.push(put(x, h - thick, z, 0, -1, 0, x - jx, z - jz, 5, concrete));
      if (l < 0.3 || (p.h < 0.06 && q.h < 0.06) || blocked(mx, mz, lift, p.e, -0.4) || blocked(mx, mz, lift, q.e, -0.4)) return; // no rail on the ground
      const out = (mx - jx) * (bz - az) - (mz - jz) * (bx - ax) > 0 ? 1 : -1, nx = ((bz - az) / l) * out, nz = ((ax - bx) / l) * out;
      const rail = ([x, z, h], along) => {
        const up = Math.min(RAIL[0], (h - ground(x, z)) * 1.6 + 0.12), down = high ? h - thick : ground(x, z) - 0.4, wx = x + nx * 0.3, wz = z + nz * 0.3;
        const v = put(wx, down, wz, nx, 0, nz, 0, along, h - down, concrete);
        put(wx, h + up, wz, nx, 0, nz, h + up - down, along, h - down, concrete);
        put(wx, h + up, wz, 0, 1, 0, 0, along, 0, concrete);
        put(x, h + up, z, 0, 1, 0, 0.3, along, 0, concrete);
        put(x, h + up, z, -nx, 0, -nz, up, along, 0, concrete);
        put(x, h - 0.02, z, -nx, 0, -nz, 0, along, 0, concrete);
        return v;
      };
      const u = rail([ax, az, ay], 0), v = rail([bx, bz, by], l);
      for (const k of [0, 2, 4]) {
        if (out > 0) mesh.quad(u + k, u + k + 1, v + k + 1, v + k);
        else mesh.quad(u + k + 1, u + k, v + k, v + k + 1);
      }
      if (walls) walls.push(ax, az, bx, bz, high ? Math.min(ay, by) - thick : Math.min(ground(ax, az), ground(bx, bz)) - 0.4, Math.max(ay, by) + RAIL[0]);
    });
    if (high) under.forEach((v, i) => mesh.tri(middle, v, under[(i + 1) % under.length]));
  }

  // ---------- flyovers and ramps ----------

  // Gives a raised road extra points where such an opening begins and ends, and where the solid part ends.
  function split(e, line) {
    const { x, z, h, s, n, left, right } = line, half = e.width / 2, reach = half + 0.3, out = [], solid = SOLID[e.cls > ROAD.service ? 1 : 0];
    const copy = (i) => out.push([x[i], z[i], h[i], s[i], left[i * 2], left[i * 2 + 1], right[i * 2], right[i * 2 + 1]]);
    copy(0);
    for (let i = 1; i < n; i++) {
      const l = s[i] - s[i - 1], nx = (z[i] - z[i - 1]) / l, nz = -(x[i] - x[i - 1]) / l;
      const at = (t) => [x[i - 1] + (x[i] - x[i - 1]) * t, z[i - 1] + (z[i] - z[i - 1]) * t, h[i - 1] + (h[i] - h[i - 1]) * t];
      const open = (t) => {
        const [px, pz, ph] = at(t), y = ground(px, pz) + ph;
        return (gate(px + nx * reach, pz + nz * reach, ph, e, px + nx * half, pz + nz * half, y) ? 1 : 0) + (gate(px - nx * reach, pz - nz * reach, ph, e, px - nx * half, pz - nz * half, y) ? 2 : 0);
      };
      const cuts = h[i] < solid !== h[i - 1] < solid ? [-0.02, 0.02].map((d) => (solid - h[i - 1]) / (h[i] - h[i - 1]) + d / l) : [];
      const steps = h[i] < 0.06 && h[i - 1] < 0.06 ? 0 : Math.ceil(l / 0.4);
      let before = steps ? open(0) : 0;
      for (let k = 1; k <= steps; k++) {
        const now = open(k / steps);
        if (now === before) continue;
        let a = (k - 1) / steps, b = k / steps;
        while ((b - a) * l > 0.03) {
          const m = (a + b) / 2;
          if (open(m) === before) a = m;
          else b = m;
        }
        cuts.push(a);
        before = now;
      }
      for (const t of cuts.sort((p, q) => p - q)) if (t * l > 0.01 && (1 - t) * l > 0.01) out.push([...at(t), s[i - 1] + l * t, nx, nz, -nx, -nz]);
      copy(i);
    }
    if (out.length === n) return line;
    return {
      x: out.map((p) => p[0]), z: out.map((p) => p[1]), h: out.map((p) => p[2]), s: Float32Array.from(out, (p) => p[3]), n: out.length,
      left: Float32Array.from(out.flatMap((p) => [p[4], p[5]])), right: Float32Array.from(out.flatMap((p) => [p[6], p[7]])),
    };
  }

  function raise(e, { x, z, h, s, n, left, right }, half, drive, meet) {
    const kind = drive ? 0 : 1, thick = THICK[kind], wall = RAIL[kind], solid = SOLID[kind];
    const code = SURFACE.concrete << 8;
    // The rail has an outside, a top and an inside. Without a top it is as thin as paper.
    const own = near && e.steel; // drawn by the file of a station, only the walls are made here
    const faces = own ? [] : near && !plain ? [0, 2, 4] : detail ? [0, 4] : [0], wide = faces.length > 2 ? 0.3 : 0;
    for (const [dir, side] of [[left, -1], [right, 1]]) {
      const place = (i) => {
        const g = ground(x[i], z[i]), y = g + h[i], nx = dir[i * 2], nz = dir[i * 2 + 1];
        const ox1 = x[i] + nx * (half + 0.3), oz1 = z[i] + nz * (half + 0.3);
        const down = h[i] < solid ? Math.min(ground(ox1, oz1), g) - 0.4 : y - thick;
        return { i, y, nx, nz, ox1, oz1, ix: x[i] + nx * half, iz: z[i] + nz * half, down, cars: near && drive && blocked(ox1, oz1, h[i], e, 0.2, i === 0 ? meet.before : i === n - 1 ? meet.after : null) };
      };
      // The edge at a point, with a rail or without. Returns the first of its corners.
      const edge = (p, open) => {
        const { i, y, nx, nz, ix, iz, down } = p, ex = ix + nx * wide, ez = iz + nz * wide;
        p.up = open || p.cars ? 0.02 : Math.min(wall, h[i] * 1.6 + 0.12);
        const v = put(ex, down, ez, nx, 0, nz, 0, s[i], y - down, code);
        put(ex, y + p.up, ez, nx, 0, nz, y + p.up - down, s[i], y - down, code);
        put(ex, y + p.up, ez, 0, 1, 0, 0, s[i], 0, code);
        put(ix, y + p.up, iz, 0, 1, 0, 0.3, s[i], 0, code);
        put(ix, y + p.up, iz, -nx, 0, -nz, p.up, s[i], 0, code);
        put(ix, y - 0.02, iz, -nx, 0, -nz, 0, s[i], 0, code);
        return v;
      };
      let last = -1, prev = null, was = false;
      for (let i = 0; i < n; i++) {
        if (h[i] < 0.06) {
          last = -1;
          continue;
        }
        const p = place(i);
        let open = false;
        if (last >= 0) {
          open = near && gate((p.ox1 + prev.ox1) / 2, (p.oz1 + prev.oz1) / 2, (h[i] + h[i - 1]) / 2, e, (p.ix + prev.ix) / 2, (p.iz + prev.iz) / 2, (p.y + prev.y) / 2);
          if (open !== was) last = edge(prev, open);
        }
        const v = edge(p, open);
        if (last >= 0) {
          for (const q of faces) {
            if (side > 0) mesh.quad(last + q + 1, last + q, v + q, v + q + 1);
            else mesh.quad(last + q, last + q + 1, v + q + 1, v + q);
          }
          if (walls && !open && !p.cars) walls.push(prev.ix, prev.iz, p.ix, p.iz, Math.min(prev.down, p.down), Math.max(prev.y + prev.up, p.y + p.up));
        }
        last = v;
        prev = p;
        was = open;
      }
    }
    if (own) return;
    if (e.roofed) canopy(e, { x, z, h, s, n, left, right }, half);
    // The underside.
    let prev = -1;
    const w = half + wide;
    for (let i = 0; i < n; i++) {
      if (i && h[i] < solid !== h[i - 1] < solid) front(h[i] < solid ? i : i - 1, h[i] < solid ? i - 1 : i);
      if (h[i] < solid) {
        prev = -1;
        continue;
      }
      const y = ground(x[i], z[i]) + h[i] - thick;
      const v = put(x[i] + left[i * 2] * w, y, z[i] + left[i * 2 + 1] * w, 0, -1, 0, -w, s[i], w, code);
      put(x[i] + right[i * 2] * w, y, z[i] + right[i * 2 + 1] * w, 0, -1, 0, w, s[i], w, code);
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
  return e.flags & ONEWAY && side > 0 ? 0.45 : 2.4;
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
const ALONE = { from: null, to: null, before: null, after: null, start: null, end: null, sharp: [] };
const SHARP = -0.38; // the cosine of 112 degrees: up to there the corner is less than 1.8 times as far out as the edge, see stretch in trace()
const SHORT = 0.3; // metres: shorter roads are not drawn, and what they lead to meets

// around: the roads of the tiles around, some go on there. shape(e): a road as it is drawn.
function joints(roads, around, shape) {
  const places = new Map(), squares = new Map(), pairs = [], same = new Map(), out = new Map(), bits = [], loose = [];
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
    if (Math.abs(e.pts[0] - e.pts[e.n * 2 - 2]) > SHORT || Math.abs(e.pts[1] - e.pts[e.n * 2 - 1]) > SHORT || lengthOf(e) >= SHORT) return true;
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
  const of = (e) => out.get(e) ?? out.set(e, { ...ALONE, sharp: [] }).get(e);
  for (const [key, q] of squares) {
    const p = places.get(key);
    if (!p?.own || p.other || q.other || p.e.lift || q.e.lift) continue;
    const { way } = arrival(shape(q.e), q.last), own = arrival(shape(p.e), p.last).way;
    if (own[0] * way[0] + own[1] * way[1] > -0.999) of(p.e).sharp.push({ last: p.last, way, wide: q.e.width / 2 });
  }
  for (const p of pairs) {
    const q = p.other;
    if (p.many || (!p.own && !q.own)) continue;
    const a = arrival(shape(p.e), p.last), b = arrival(shape(q.e), q.last), dx = b.x - a.x, dz = b.z - a.z, far = Math.hypot(dx, dz);
    if (far > 1 || Math.abs(a.h - b.h) > 0.3) continue;
    const at = far > 0.02 ? [a.x + dx / 2, a.z + dz / 2] : null, corner = -(a.way[0] * b.way[0] + a.way[1] * b.way[1]) >= SHARP;
    if (!corner) of(p.own ? p.e : q.e).sharp.push({ last: p.own ? p.last : q.last, way: (p.own ? b : a).way, wide: (p.own ? q : p).e.width / 2 });
    for (const [end, other, { way }] of [[p, q, b], [q, p, a]]) {
      const meet = of(end.e);
      if (end.last) Object.assign(meet, { end: at }, corner && { to: [-way[0], -way[1]], after: other.e });
      else Object.assign(meet, { start: at }, corner && { from: way, before: other.e });
    }
  }
  return { meets: out, spot: find, loose };
}

const lengthOf = ({ pts, n }) => {
  let total = 0;
  for (let i = 1; i < n; i++) total += Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
  return total;
};

// Where a road comes to its last point (or, on the way back, to its first one), how high, and in which direction.
function arrival({ pts, n, lift }, last) {
  const e = last ? n - 1 : 0, step = last ? -1 : 1, x = pts[e * 2], z = pts[e * 2 + 1];
  let i = e + step;
  while (i > 0 && i < n - 1 && Math.hypot(x - pts[i * 2], z - pts[i * 2 + 1]) < 0.05) i += step;
  const dx = x - pts[i * 2], dz = z - pts[i * 2 + 1], l = Math.hypot(dx, dz) || 1;
  return { x, z, h: lift?.[e] ?? 0, way: [dx / l, dz / l] };
}

// Follows a road and returns its points with extra ones where the ground changes slope,
// its length so far, and the sideways direction at every point. meet: how it goes on at its ends, see joints().
function trace(e, ground, meet) {
  const px = [], pz = [], ph = [], fold = [], total = lengthOf(e); // fold: is a point only there because the ground has a fold?
  let ex = 0, ez = 0, eh = 0;
  if (total < SHORT) return null;
  let ta = e.ta, tb = e.tb;
  if (ta + tb > 0 && ta + tb > total - 0.6) {
    const k = Math.max(0, total - 0.6) / (ta + tb);
    ta *= k;
    tb *= k;
  }
  let run = 0;
  for (let i = 1; i < e.n; i++) {
    const k = i * 2;
    const ax = e.pts[k - 2], az = e.pts[k - 1], bx = e.pts[k], bz = e.pts[k + 1];
    const ha = e.lift ? e.lift[i - 1] : 0, hb = e.lift ? e.lift[i] : 0;
    const l = Math.hypot(bx - ax, bz - az);
    if (l < 0.02) continue;
    const from = Math.max(0, (ta - run) / l), to = Math.min(1, (total - tb - run) / l);
    run += l;
    if (from >= 1 || to <= 0) continue;
    const cuts = [from, to];
    if (ha < 0.02 || hb < 0.02 || l > 20) bendsOf(ax, az, bx, bz, from, to, cuts).sort((a, b) => a - b);
    for (const t of cuts) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t, own = t === from || t === to;
      const m = px.length;
      [ex, ez, eh] = [x, z, ha + (hb - ha) * t];
      if (m && Math.hypot(px[m - 1] - x, pz[m - 1] - z) < 0.05) {
        if (own) fold[m - 1] = false;
        continue;
      }
      fold.push(!own);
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
  const s = new Float32Array(n);
  const left = new Float32Array(n * 2), right = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    if (i) s[i] = s[i - 1] + Math.hypot(px[i] - px[i - 1], pz[i] - pz[i - 1]);
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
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
  }
  void ground;
  return { x: px, z: pz, h: ph, s, n, left, right, fold };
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
