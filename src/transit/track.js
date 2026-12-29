// Builds the tracks: viaducts, walls beside cuttings, tunnels, rails and overhead wires. The line
// is cut into pieces of a few hundred metres that appear when you come near.

import * as THREE from 'three';
import { clamp, sum } from '../core/math.js';
import { resting } from '../core/settle.js';
import { stationLayout, toWorld } from '../../shared/station.js';
import { KIND } from '../world/build.js';
import { CAST } from '../world/citylight.js';
import { richMaterial } from '../world/materials.js';
import { Grow } from '../world/mesh.js';
import { fixed } from '../world/shortway.js';
import { intoSquares } from '../world/sorting.js';
import { squared, watch } from '../world/squares.js';

const DECK = -0.35; // top of the concrete, below the top of the rails
const OPEN = 2.15; // from the middle of a track to its parapet
export const BED = 1.7; // the same in a tube, whose round wall begins there. A wider bed comes out through it and is seen from other tunnels
const ROOF = 5.4; // rails this deep are in a tunnel
const PIECE = 36; // points per piece

// Colour and surface of every part.
const C = {
  deck: [150, 148, 142, KIND.concrete], side: [188, 186, 179, KIND.concrete], under: [152, 151, 146, KIND.concrete], rail: [104, 88, 76, 0], shiny: [190, 190, 190, KIND.steel],
  tube: [104, 106, 108, KIND.concrete], dark: [58, 60, 63, 0], wall: [172, 169, 160, KIND.concrete], steel: [120, 126, 130, 0], plate: [168, 172, 174, KIND.steel], stones: [140, 130, 120, KIND.ballast],
  red: [196, 38, 32, 0], white: [236, 234, 228, 0], lid: [157, 154, 146, KIND.concrete],
};
const LID = -1.6, UNDER = -2.0; // the top of the slab under the beams of a monorail station, as the ring round its hall has it, and its bottom

// The tube round a track: how far to the right and how high over the rails its wall is at an angle. nb: how far to the right another track lies
// beside this one, 0 for none. Where the two are nearer than their tubes are wide, each has a wall of its own just before
// the middle.
export function tubeWall(angle, nb = 0) {
  return [beforeTwin(Math.cos(angle) * 2.75, nb, 0.1), Math.max(DECK - 0.05, 1.95 + Math.sin(angle) * 2.805)];
}
const beforeTwin = (v, nb, room) => (nb > 0 ? Math.min(v, nb / 2 - room) : nb < 0 ? Math.max(v, nb / 2 + room) : v);

// Where the other track is from point i to the next: how far to the right at both, and on which side. Zeros if it is too far away to share the bed.
function twin(t, i) {
  const a = t.nb[i], b = t.nb[i + 1];
  return a && b && Math.abs(a) < 7 ? [a, b, Math.sign(a) === Math.sign(b) ? Math.sign(a) : 0] : [0, 0, 0];
}

// Flat pieces with four corners. Their numbers go into lists that can be drawn as they are, because turning long lists
// into such ones at the end held up a picture on weak phones.
export class Shape {
  constructor(ox, oy, oz) {
    Object.assign(this, { ox, oy, oz });
    this.pos = new Grow(Float32Array);
    this.dir = new Grow(Int8Array);
    this.paint = new Grow(Uint8Array);
    this.info = new Grow(Uint8Array);
    this.uv = new Grow(Float32Array);
    this.idx = new Grow(Uint16Array);
    this.count = 0;
    this.s0 = this.s1 = 0; // where along the line the next pieces start and end
    this.lit = 0;
  }

  corner(p, nx, ny, nz, color, glow, s, w) {
    const { pos, dir, paint, info, uv, lit } = this;
    pos.a[pos.n++] = p[0] - this.ox;
    pos.a[pos.n++] = p[1] - this.oy;
    pos.a[pos.n++] = p[2] - this.oz;
    dir.a[dir.n++] = nx * 127;
    dir.a[dir.n++] = ny * 127;
    dir.a[dir.n++] = nz * 127;
    dir.a[dir.n++] = 0;
    paint.a[paint.n++] = color[0];
    paint.a[paint.n++] = color[1];
    paint.a[paint.n++] = color[2];
    paint.a[paint.n++] = glow * 255;
    info.a[info.n++] = color[3];
    info.a[info.n++] = 0;
    info.a[info.n++] = lit * 255;
    info.a[info.n++] = 0;
    uv.a[uv.n++] = s;
    uv.a[uv.n++] = w;
  }

  quad(a, b, c, d, color, glow = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const { idx, s0, s1, count: n } = this;
    const w = Math.sqrt(ux * ux + uy * uy + uz * uz) / 2;
    this.pos.room(12);
    this.dir.room(16);
    this.paint.room(16);
    this.info.room(16);
    this.uv.room(8);
    this.corner(a, nx, ny, nz, color, glow, s0, -w);
    this.corner(b, nx, ny, nz, color, glow, s0, w);
    this.corner(c, nx, ny, nz, color, glow, s1, w);
    this.corner(d, nx, ny, nz, color, glow, s1, -w);
    idx.room(6);
    idx.a[idx.n++] = n;
    idx.a[idx.n++] = n + 1;
    idx.a[idx.n++] = n + 2;
    idx.a[idx.n++] = n;
    idx.a[idx.n++] = n + 2;
    idx.a[idx.n++] = n + 3;
    this.count += 4;
  }

  *mesh(material) {
    if (!this.count) return null;
    const g = fixed(new THREE.BufferGeometry()), pos = this.pos.done(), idx = this.idx.done();
    const squares = yield* intoSquares({ pos, idx });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.dir.done(), 4, true));
    g.setAttribute('aPaint', new THREE.BufferAttribute(this.paint.done(), 4, true));
    g.setAttribute('aInfo', new THREE.BufferAttribute(this.info.done(), 4));
    g.setAttribute('aUv', new THREE.BufferAttribute(this.uv.done(), 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = watch(new THREE.Mesh(squared(g, squares), material));
    m.position.set(this.ox, this.oy, this.oz);
    m.updateMatrix();
    m.matrixAutoUpdate = false;
    return m;
  }
}

// The surfaces of tracks. Their programs take long, so city.js begins with them before there is a track.
export const trackSurfaces = () => ({ material: richMaterial('track'), inside: richMaterial('tunnel', { options: { side: THREE.DoubleSide } }) });

export class Tracks {
  constructor(network, world, quality, surfaces = trackSurfaces()) {
    this.world = world;
    this.quality = quality;
    this.shadows = quality.shadows;
    this.beam = network.lines.findIndex((l) => l.type === 'Monorail');
    Object.assign(this, surfaces);
    this.open = resting(new THREE.Group()); // seen from outside
    this.deep = resting(new THREE.Group()); // seen only underground
    this.dark = resting(new THREE.Group()); // seen only while the tunnels are not
    world.surface.add(this.open, this.dark);
    world.group.add(this.deep);
    this.deep.visible = false;
    this.pieces = [];
    this.at = { x: Infinity, z: Infinity }; // where the pieces were last looked at from
    this.tracks = network.tracks.map((t) => {
      const track = { l: t.l, d: t.d, x: sum(t.x), y: sum(t.y), z: sum(t.z), nb: t.nb.map(() => 0), deep: t.deep };
      let v = 0;
      t.nb.forEach((k, i) => (track.nb[i] = (v += k) / 10));
      const n = track.x.length;
      track.s = new Float64Array(n);
      track.dx = new Float32Array(n);
      track.dz = new Float32Array(n);
      for (let i = 1; i < n; i++) track.s[i] = track.s[i - 1] + Math.hypot(track.x[i] - track.x[i - 1], track.z[i] - track.z[i - 1]);
      for (let i = 0; i < n; i++) {
        const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
        const l = Math.hypot(track.x[b] - track.x[a], track.z[b] - track.z[a]) || 1;
        track.dx[i] = (track.x[b] - track.x[a]) / l;
        track.dz[i] = (track.z[b] - track.z[a]) / l;
      }
      track.kind = new Uint8Array(n); // 0 raised, 1 cutting, 2 tunnel
      track.ground = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        track.ground[i] = world.terrain.at(track.x[i], track.z[i]);
        const h = track.y[i] - track.ground[i];
        track.kind[i] = h < -ROOF ? 2 : h < 0.15 ? 1 : 0;
      }
      // A tunnel that is less deep in its last metres is still a tunnel, not a pit in the street. The map has an
      // opening there, which gets a lid.
      track.lids = [];
      for (const [end, step] of [[0, 1], [n - 1, -1]]) {
        let k = end;
        while (track.kind[k] === 1 && track.y[k] - track.ground[k] < -4) k += step;
        if (track.kind[k] !== 2) continue;
        for (let q = end; q !== k; q += step) track.kind[q] = 2;
        if (Math.abs(k - end) > 1) track.lids.push([Math.min(end, k - step), Math.max(end, k - step)]);
      }
      return track;
    });
    // Tunnels leave room for the station halls.
    this.halls = network.stations.filter((s) => s.kind === 'under').map((s) => ({ ...s, long: s.platform / 2 + 8 }));
    // Half-sunken stations bring their own walls.
    this.cuts = network.stations.filter((s) => s.sunken).map((s) => ({ x: s.x, z: s.z, tx: s.tx, tz: s.tz, long: stationLayout(s).long + 1.4 }));
    for (const t of this.tracks) {
      for (let i = 0; i < t.x.length - 1; i += PIECE) {
        const to = Math.min(t.x.length - 1, i + PIECE);
        const m = (i + to) >> 1;
        this.pieces.push({ t, from: i, to, x: t.x[m], z: t.z[m], r: (t.s[to] - t.s[i]) / 2, deep: t.kind.subarray(i, to + 1).includes(2) });
      }
    }
    // The monorail has one beam for each track and nothing between them, so from above one would look through the track into the
    // ticket hall of a raised station. The piece of track nearest to it brings a lid.
    for (const st of network.stations) {
      if (!('MR' in st.codes) || st.kind !== 'high') continue;
      let best = null, near = Infinity;
      for (const p of this.pieces) {
        const d = p.t.l === this.beam ? Math.hypot(p.x - st.x, p.z - st.z) : Infinity;
        if (d < near) [best, near] = [p, d];
      }
      if (best) (best.covers ??= []).push(st);
    }
    // Trees keep away from the tracks.
    for (const t of this.tracks) {
      for (let i = 1; i < t.x.length; i++) {
        if (t.kind[i] === 2) continue;
        this.keepClear(t.x[i - 1], t.z[i - 1], t.x[i], t.z[i], 11);
      }
    }
  }

  // Metres up to which tracks are there.
  get reach() {
    return Math.min(3200, this.quality.view * 0.45) * this.quality.lines;
  }

  keepClear(...strip) {
    this.world.keepClear(...strip);
  }

  inHall(x, y, z) {
    for (const h of this.halls) {
      const dx = x - h.x, dz = z - h.z;
      if (Math.abs(dx) > 90 || Math.abs(dz) > 90) continue;
      if (Math.abs(dx * h.tx + dz * h.tz) > h.long) continue;
      if (h.ys.some((v) => Math.abs(v - y) < 3)) return true;
    }
    return false;
  }

  inCut(x, z) {
    return this.cuts.some((c) => {
      const dx = x - c.x, dz = z - c.z;
      return Math.abs(dx * c.tx + dz * c.tz) < c.long && Math.abs(dz * c.tx - dx * c.tz) < 20;
    });
  }

  // Looks what is near now and then, and builds the closest piece that is missing.
  update(x, z) {
    this.deep.visible = this.world.showDeep;
    this.dark.visible = !this.world.showDeep;
    if (this.job && !this.job.over) return;
    if (!this.missing && Math.hypot(x - this.at.x, z - this.at.z) < 40) return;
    this.at = { x, z };
    let best = null, near = this.reach;
    for (const p of this.pieces) {
      const d = Math.hypot(p.x - x, p.z - z) - p.r;
      if (p.built) {
        if (d > this.reach + 300) this.drop(p);
      } else if (d < near) [best, near] = [p, d];
    }
    this.missing = !!best;
    if (best) this.job = this.world.chores.add(this.build(best), { rank: near < 300 ? 0 : 3 });
  }

  drop(p) {
    for (const m of p.built) {
      m.parent?.remove(m);
      m.geometry.dispose();
    }
    if (p.walls) this.world.solids.remove(p.walls);
    p.walls = p.built = null;
  }

  *build(p) {
    const { t, from, to } = p;
    const m = (from + to) >> 1;
    const [open, deep, dark] = [0, 1, 2].map(() => new Shape(t.x[m], t.y[m], t.z[m]));
    p.built = [];
    const walls = []; // nobody walks onto tracks at street level
    // A place beside the track: v metres to the right, y above the rails.
    const at = (i, v, y) => [t.x[i] - t.dz[i] * v, t.y[i] + y, t.z[i] + t.dx[i] * v];
    const land = (i, v, y) => {
      const x = t.x[i] - t.dz[i] * v, z = t.z[i] + t.dx[i] * v;
      return [x, this.world.terrain.at(x, z) + y, z];
    };
    const band = (g, i, a0, b0, a1, b1, color, glow) => g.quad(a0, b0, b1, a1, color, glow);
    deep.lit = 0.2;
    for (let i = from; i < to; i++) {
      const j = i + 1;
      if ((i - from) % 4 === 3) yield;
      for (const g of [open, deep]) [g.s0, g.s1] = [t.s[i], t.s[j]];
      if (t.l === this.beam) {
        this.monorail(open, i, at, band);
        continue;
      }
      const kind = Math.max(t.kind[i], t.kind[j]);
      const g = kind === 2 ? deep : open;
      const [n0, n1, side] = twin(t, i), nb = [n0, n1];
      const tube = kind === 2 && !this.inHall((t.x[i] + t.x[j]) / 2, t.y[i], (t.z[i] + t.z[j]) / 2);
      const edge = (k, s) => (tube ? BED : side === s ? Math.abs(nb[k]) / 2 : kind === 1 ? 2.7 : OPEN);
      const L = [-edge(0, -1), -edge(1, -1)], R = [edge(0, 1), edge(1, 1)];
      const stones = (t.l === 1 || t.l === 2 || t.l === 6) && kind !== 2 && t.y[i] - t.ground[i] < 2.6;
      band(g, i, at(i, L[0], DECK), at(i, R[0], DECK), at(j, L[1], DECK), at(j, R[1], DECK), stones ? C.stones : C.deck);
      if (kind === 1) {
        // The two tracks do not meet everywhere. Through the gap one would see the sky, because the ground has an opening here.
        const wide = (k, s) => s * (Math.sign(t.nb[k]) === s && Math.abs(t.nb[k]) < 12 ? Math.max(2.7, Math.abs(t.nb[k]) / 2 + 0.4) : 2.7), low = DECK - 0.06;
        band(g, i, at(i, wide(i, -1), low), at(i, wide(i, 1), low), at(j, wide(j, -1), low), at(j, wide(j, 1), low), stones ? C.stones : C.deck);
      }
      // Rails, the slabs below them, and the metal plate that pulls Kelana Jaya trains along.
      for (const r of [-0.75, 0.75]) {
        if (!stones) {
          band(g, i, at(i, r - 0.24, DECK + 0.13), at(i, r + 0.24, DECK + 0.13), at(j, r - 0.24, DECK + 0.13), at(j, r + 0.24, DECK + 0.13), C.under);
          band(g, i, at(i, r - 0.24, DECK), at(i, r - 0.24, DECK + 0.13), at(j, r - 0.24, DECK), at(j, r - 0.24, DECK + 0.13), C.under);
          band(g, i, at(i, r + 0.24, DECK + 0.13), at(i, r + 0.24, DECK), at(j, r + 0.24, DECK + 0.13), at(j, r + 0.24, DECK), C.under);
        }
        band(g, i, at(i, r - 0.036, 0), at(i, r + 0.036, 0), at(j, r - 0.036, 0), at(j, r + 0.036, 0), C.shiny);
        band(g, i, at(i, r - 0.05, DECK + 0.13), at(i, r - 0.036, 0), at(j, r - 0.05, DECK + 0.13), at(j, r - 0.036, 0), C.rail);
        band(g, i, at(i, r + 0.036, 0), at(i, r + 0.05, DECK + 0.13), at(j, r + 0.036, 0), at(j, r + 0.05, DECK + 0.13), C.rail);
      }
      if (t.l === 0) band(g, i, at(i, -0.16, -0.09), at(i, 0.16, -0.09), at(j, -0.16, -0.09), at(j, 0.16, -0.09), C.plate);

      if (kind === 0) {
        for (const s of [-1, 1]) {
          if (side === s) continue;
          const v = OPEN * s, w = (OPEN + 0.24) * s;
          const hi = 0.72;
          const flip = s > 0;
          const strip = (a, b, color) => (flip ? band(g, i, a(i), b(i), a(j), b(j), color) : band(g, i, b(i), a(i), b(j), a(j), color));
          strip((k) => at(k, v, DECK), (k) => at(k, v, hi), C.side);
          strip((k) => at(k, v, hi), (k) => at(k, w, hi), C.side);
          const low = (k) => t.y[k] - t.ground[k] < 2.6;
          if (low(i) || low(j)) {
            strip((k) => at(k, w, hi), (k) => { const q = land(k, w, -0.4); q[1] = Math.min(q[1], t.y[k] - 0.5); return q; }, C.side);
            const a = at(i, w, hi), b = at(j, w, hi);
            walls.push(a[0], a[2], b[0], b[2], Math.min(a[1], b[1]) - 3.4, Math.max(a[1], b[1]));
          }
          else {
            strip((k) => at(k, w, hi), (k) => at(k, w, -0.95), C.side);
            strip((k) => at(k, w, -0.95), (k) => at(k, 1.25 * s, -1.9), C.under);
          }
        }
        if (t.y[i] - t.ground[i] >= 2.6) {
          const a = (k) => (side === -1 ? -Math.abs(nb[k === i ? 0 : 1]) / 2 : -1.25), b = (k) => (side === 1 ? Math.abs(nb[k === i ? 0 : 1]) / 2 : 1.25);
          band(g, i, at(i, b(i), -1.9), at(i, a(i), -1.9), at(j, b(j), -1.9), at(j, a(j), -1.9), C.under);
        }
      } else if (this.walled(t, i)) {
        for (const s of [-1, 1]) {
          if (side === s) continue;
          const v = 2.55 * s, w = 3.45 * s;
          const strip = (a, b, color) => (s > 0 ? band(g, i, a(i), b(i), a(j), b(j), color) : band(g, i, b(i), a(i), b(j), a(j), color));
          const top = (k, q) => { const p0 = land(k, q, 0.95); p0[1] = Math.max(p0[1], t.y[k] + 0.7); return p0; };
          strip((k) => at(k, v, DECK), (k) => top(k, v), C.wall);
          strip((k) => top(k, v), (k) => top(k, w), C.side);
          strip((k) => top(k, w), (k) => land(k, w, -0.4), C.wall);
          // The end of the wall, where the next piece has none on this side. A tunnel closes it with the wall round its mouth.
          for (const [k, q, turn] of [[i, i - 1, 1], [j, j, -1]]) {
            if (q < 0 || q > t.kind.length - 2 || Math.max(t.kind[q], t.kind[q + 1]) === 2 || (this.walled(t, q) && twin(t, q)[2] !== s)) continue;
            const end = [at(k, w, DECK), top(k, w), top(k, v), at(k, v, DECK)];
            g.quad(...(s * turn > 0 ? end : end.reverse()), C.wall);
          }
          const a = land(i, w, 0), b = land(j, w, 0);
          walls.push(a[0], a[2], b[0], b[2], Math.min(a[1], b[1]) - 1, Math.max(a[1], b[1]) + 1.1);
        }
      }

      // Tunnels: a tube with a lamp and cables. The first part is also drawn for people outside.
      if (tube) {
        const mouth = this.mouth(t, i);
        for (const h of mouth < 5 ? [deep, open] : [deep]) this.tube(h, t, i, j, at, band, h === open);
        if (mouth === 0) this.portal(open, t, i, at, land, walls);
        if (mouth === 4) this.plug(dark, t, i, at);
      }
      if (t.lids.some(([a, b]) => i >= a && i < b)) {
        const lid = (v0, y0, v1, y1) => band(open, i, land(i, v0, y0), land(i, v1, y1), land(j, v0, y0), land(j, v1, y1), C.deck);
        lid(-3.3, 0.05, 3.3, 0.05);
        lid(-3.3, -0.3, -3.3, 0.05);
        lid(3.3, 0.05, 3.3, -0.3);
      }
      if (t.l === 6 && kind !== 2 && i % 5 === 0) this.mast(open, t, i, at, side);
      if (t.l === 6) {
        const wire = 5.35;
        band(kind === 2 ? deep : open, i, at(i, -0.02, wire), at(i, 0.02, wire), at(j, -0.02, wire), at(j, 0.02, wire), C.dark);
        band(kind === 2 ? deep : open, i, at(i, 0, wire + 0.03), at(i, 0, wire), at(j, 0, wire + 0.03), at(j, 0, wire), C.dark);
      }
    }
    for (const i of [0, t.x.length - 1]) if ((i === from || i === to) && this.isEnd(t, i)) this.ending(open, deep, t, i, land, walls);
    for (const st of p.covers ?? []) this.lid(open, st);
    if (walls.length) p.walls = this.world.solids.add(p.x, p.z, p.r + 10, walls);
    for (const [shape, group, material] of [[open, this.open, this.material], [deep, this.deep, this.inside], [dark, this.dark, this.material]]) {
      const mesh = yield* shape.mesh(material);
      if (!mesh) continue;
      mesh.castShadow = mesh.receiveShadow = this.shadows && group === this.open;
      if (mesh.castShadow) {
        mesh.layers.enable(CAST);
        if (this.world.light) this.world.light.stale = true;
      }
      group.add(mesh);
      this.world.finished(mesh);
      p.built.push(mesh);
    }
  }

  // The concrete beam that the monorail rides on, with the rails for its electricity on both sides.
  monorail(g, i, at, band) {
    const j = i + 1, w = 0.4, deep = -1.5;
    const strip = (v0, y0, v1, y1, color) => band(g, i, at(i, v0, y0), at(i, v1, y1), at(j, v0, y0), at(j, v1, y1), color);
    strip(-w, 0, w, 0, C.deck);
    strip(w, 0, w, deep, C.side);
    strip(-w, deep, -w, 0, C.side);
    strip(w, deep, -w, deep, C.under);
    for (const s of [-1, 1]) {
      const v = s * (w + 0.07);
      if (s > 0) strip(v, -0.62, v, -0.76, C.plate);
      else strip(v, -0.76, v, -0.62, C.plate);
      if (s > 0) strip(w, -0.62, v, -0.62, C.steel);
      else strip(v, -0.62, -w, -0.62, C.steel);
    }
  }

  // A slab of concrete under the beams of a station, from the edge of one platform to the edge of the other (at an end station to
  // the far edge of the hall), as long as the hall, in pieces of 6 m so that it follows a curving track.
  lid(g, st) {
    const L = stationLayout(st), H = L.hall.u, n = Math.ceil((2 * H) / 6), [p, q] = L.platforms;
    const edge = (u) => [p.b(u), q ? q.a(u) : L.v1];
    const at = (u, v, y) => { const [x, z] = toWorld(st, u, v); return [x, st.y + y, z]; };
    g.s0 = 0;
    g.s1 = 1;
    for (let i = 0; i < n; i++) {
      const u0 = -H + (2 * H * i) / n, u1 = -H + (2 * H * (i + 1)) / n, [a0, c0] = edge(u0), [a1, c1] = edge(u1);
      g.quad(at(u0, a0, LID), at(u0, c0, LID), at(u1, c1, LID), at(u1, a1, LID), C.lid);
    }
    for (const e of [-H, H]) {
      const [a, c] = edge(e), pts = [at(e, a, UNDER), at(e, c, UNDER), at(e, c, LID), at(e, a, LID)];
      g.quad(...(e < 0 ? pts : pts.reverse()), C.lid);
    }
  }

  // Does a line end at this end of a track? Not where another track goes on.
  isEnd(t, i) {
    for (const o of this.tracks) {
      for (let k = 1; o !== t && k < o.x.length; k++) {
        const ax = o.x[k - 1] - t.x[i], az = o.z[k - 1] - t.z[i];
        if (Math.abs(ax) > 60 || Math.abs(az) > 60 || Math.abs(o.y[k] - t.y[i]) > 3) continue;
        const ux = o.x[k] - o.x[k - 1], uz = o.z[k] - o.z[k - 1], f = clamp(-(ax * ux + az * uz) / (ux * ux + uz * uz || 1), 0, 1);
        if (Math.hypot(ax + ux * f, az + uz * f) < 1.2) return false;
      }
    }
    return true;
  }

  // The end of a line: a buffer stop on the rails, and a wall that closes the viaduct, the cutting or the tunnel.
  ending(open, deep, t, i, land, walls) {
    const into = i ? -1 : 1, k = i ? i - 1 : 0, kind = Math.max(t.kind[k], t.kind[k + 1]), g = kind === 2 ? deep : open;
    // u metres along the rails from their end, v to the right, y above the rails
    const at = (u, v, y) => [t.x[i] + t.dx[i] * u * into - t.dz[i] * v, t.y[i] + y, t.z[i] + t.dz[i] * u * into + t.dx[i] * v];
    const face = (a, b, c, d, color, glow) => (into > 0 ? g.quad(a, b, c, d, color, glow) : g.quad(b, a, d, c, color, glow));
    // lean: how much further along its upper end lies
    const box = (u0, u1, v0, v1, y0, y1, color, lean = 0, glow = 0) => {
      const a = u0 + lean, b = u1 + lean;
      face(at(a, v0, y1), at(a, v1, y1), at(b, v1, y1), at(b, v0, y1), color, glow);
      face(at(u1, v0, y0), at(b, v0, y1), at(b, v1, y1), at(u1, v1, y0), color, glow);
      face(at(u0, v0, y0), at(u0, v1, y0), at(a, v1, y1), at(a, v0, y1), color, glow);
      face(at(u0, v1, y0), at(u1, v1, y0), at(b, v1, y1), at(a, v1, y1), color, glow);
      face(at(u0, v0, y0), at(a, v0, y1), at(b, v0, y1), at(u1, v0, y0), color, glow);
    };
    // A beam in red and white, and a red lamp on it
    const board = (u, w, y0, y1, parts) => {
      for (let q = 0; q < parts; q++) box(u, u + 0.14, w * ((2 * q) / parts - 1), w * ((2 * q + 2) / parts - 1), y0, y1, q % 2 ? C.white : C.red);
      box(u + 0.02, u + 0.14, -0.08, 0.08, y1, y1 + 0.17, C.red, 0, 1);
    };
    g.s0 = 0;
    g.s1 = 1;
    if (t.l === this.beam) {
      face(at(0, -0.4, -1.5), at(0, 0.4, -1.5), at(0, 0.4, 0), at(0, -0.4, 0), C.side);
      box(0.1, 0.5, -0.3, 0.3, 0, 0.8, C.steel);
      board(0.5, 0.56, 0.36, 0.76, 4);
      return;
    }
    for (const v of [-0.75, 0.75]) {
      box(1.3, 1.46, v - 0.08, v + 0.08, DECK, 1.16, C.steel);
      box(0.4, 0.54, v - 0.06, v + 0.06, DECK, 0.92, C.steel, 0.78);
    }
    board(1.46, 1.26, 0.72, 1.1, 6);

    const other = t.nb[k] && t.nb[k + 1] && Math.abs(t.nb[k]) < 7 ? t.nb[i] : 0; // where the other track is
    const edge = (s, own) => s * (Math.sign(other) === s ? Math.abs(other) / 2 : own);
    if (kind === 2) {
      if (this.inHall(t.x[i], t.y[i], t.z[i])) return;
      const ring = (q) => at(0, ...tubeWall(q * 0.504 - 0.95, t.nb[i]));
      for (let q = 0; q < 11; q++) g.quad(at(0, 0, 1.95), ring(q), ring((q + 1) % 11), ring((q + 1) % 11), C.tube);
      return;
    }
    const low = t.y[i] - t.ground[i] < 2.6;
    const v0 = edge(-1, kind ? 3.45 : OPEN + 0.24), v1 = edge(1, kind ? 3.45 : OPEN + 0.24);
    const y0 = low ? Math.min(DECK, land(i, v0, -0.4)[1] - t.y[i], land(i, v1, -0.4)[1] - t.y[i]) : -0.95;
    const y1 = kind ? Math.max(0.7, land(i, v0, 0.95)[1] - t.y[i], land(i, v1, 0.95)[1] - t.y[i]) : 0.72;
    box(-0.24, 0, v0, v1, y0, y1, C.side);
    if (!low) face(at(0, edge(-1, 1.25), -1.9), at(0, edge(1, 1.25), -1.9), at(0, v1, -0.95), at(0, v0, -0.95), C.under);
    else {
      const a = at(-0.12, v0, y1), b = at(-0.12, v1, y1);
      walls.push(a[0], a[2], b[0], b[2], a[1] - Math.max(3.4, y1 + 1), a[1] + (kind ? 0.15 : 0));
    }
  }

  // Is the track in a cutting with walls from point i to the next? Half-sunken stations bring their own.
  walled(t, i) {
    return Math.max(t.kind[i], t.kind[i + 1]) === 1 && !this.inCut((t.x[i] + t.x[i + 1]) / 2, (t.z[i] + t.z[i + 1]) / 2);
  }

  // How many points it is from the nearest tunnel mouth.
  mouth(t, i) {
    for (let k = 0; k < 6; k++) {
      if (i - k < 0 || i + 1 + k >= t.kind.length) return 9;
      if (t.kind[i - k] !== 2 || t.kind[i + 1 + k] !== 2) return k;
    }
    return 9;
  }

  tube(g, t, i, j, at, band, outside) {
    const n = 10, ring = (k, a) => at(k, ...tubeWall(a, t.nb[k])), side = (k, v, y) => at(k, beforeTwin(v, t.nb[k], 0.2), y);
    for (let q = 0; q < n; q++) {
      const a = -0.95 + (q / n) * (Math.PI + 1.9), b = -0.95 + ((q + 1) / n) * (Math.PI + 1.9);
      const color = outside ? C.dark : q % 2 ? C.tube : [98, 100, 102, KIND.concrete];
      band(g, i, ring(i, a), ring(i, b), ring(j, a), ring(j, b), color);
    }
    if (outside) {
      // Its track is not drawn for people outside. Without a floor they would see the sky through it.
      const under = (k, v) => side(k, v, DECK - 0.06);
      band(g, i, under(i, -BED), under(i, BED), under(j, -BED), under(j, BED), C.dark);
      return;
    }
    // Cables on one side, a walkway with a rail and lamps on the other.
    for (const [y0, y1] of [[1.0, 1.08], [1.2, 1.28], [1.4, 1.48]]) band(g, i, side(i, 2.6, y0), side(i, 2.6, y1), side(j, 2.6, y0), side(j, 2.6, y1), C.dark);
    const m = (p, q, f) => p.map((v, k) => v + (q[k] - v) * f);
    const l0 = m(side(i, -2.42, 2.75), side(j, -2.42, 2.75), 0.42), l1 = m(side(i, -2.42, 2.75), side(j, -2.42, 2.75), 0.55);
    const h0 = m(side(i, -2.34, 2.93), side(j, -2.34, 2.93), 0.42), h1 = m(side(i, -2.34, 2.93), side(j, -2.34, 2.93), 0.55);
    g.quad(h0, l0, l1, h1, [255, 240, 205, 0], 1);
  }

  // Where the part of a tunnel ends that people outside can see: it is dark there, or they would see daylight at the end of every tunnel.
  plug(g, t, i, at) {
    const back = t.kind[i - 4] !== 2 ? i + 1 : i, middle = at(back, 0, 1.95);
    const ring = (q) => at(back, ...tubeWall(-0.95 + ((q % 11) / 10) * (Math.PI + 1.9), t.nb[back])).map((c, k) => middle[k] + (c - middle[k]) * 1.06); // a little bigger than the tube, or one sees a line of light at its foot
    for (let q = 0; q < 11; q++) g.quad(middle, ...(back > i ? [ring(q), ring(q + 1), ring(q + 1)] : [ring(q + 1), ring(q), ring(q)]), C.dark);
  }

  // The wall round the mouth of a tunnel. It stands where the tube begins, between the walls of the cutting, and looks at the trains that come in.
  portal(g, t, i, at, land, walls) {
    const into = t.kind[i] !== 2 ? 1 : -1, k = into > 0 ? i : i + 1, nb = Math.abs(t.nb[k]) < 7 ? t.nb[k] : 0;
    const [L, R] = [-1, 1].map((s) => s * (Math.sign(nb) === s ? Math.abs(nb) / 2 : 3.45)); // beside another track it ends in the middle
    const over = (v, y) => land(k, v, y)[1] - t.y[k]; // so far over the rails is what lies y metres over the ground
    const l = Math.max(over(L, 0.95), 5.6), r = Math.max(over(R, 0.95), 5.6), top = (v) => l + ((r - l) * (v - L)) / (R - L);
    const { s0, s1 } = g;
    // d metres into the hill, v to the right, y over the rails. The corners of a face go against the clock, as one sees them who looks into the tunnel.
    const p = (d, v, y) => [t.x[k] + t.dx[k] * d * into - t.dz[k] * v, t.y[k] + y, t.z[k] + t.dz[k] * d * into + t.dx[k] * v];
    const face = (a, b, c, d, color) => (into > 0 ? g.quad(a, b, c, d, color) : g.quad(d, c, b, a, color));
    const strip = (v0, low0, high0, v1, low1, high1) => {
      [g.s0, g.s1] = into > 0 ? [v1, v0] : [v0, v1];
      face(p(0, v1, low1), p(0, v1, high1), p(0, v0, high0), p(0, v0, low0), C.wall);
    };
    const ring = Array.from({ length: 11 }, (_, q) => tubeWall(-0.95 + (q / 10) * (Math.PI + 1.9), t.nb[k])), wide = ring.map((q) => q[0]);
    for (let q = 0; q < 10; q++) {
      const [[v0, y0], [v1, y1]] = wide[q] < wide[q + 1] ? [ring[q], ring[q + 1]] : [ring[q + 1], ring[q]];
      if (v1 - v0 < 0.001) continue;
      if (y0 + y1 > 3.9) strip(v0, y0, top(v0), v1, y1, top(v1));
      else strip(v0, DECK, y0, v1, DECK, y1);
    }
    const a = Math.min(...wide), b = Math.max(...wide), low = (v) => over(v, -0.4), D = 0.5;
    strip(L, DECK, top(L), a, DECK, top(a));
    strip(b, DECK, top(b), R, DECK, top(R));
    // Its top, and what stands out of the ground behind it.
    [g.s0, g.s1] = [0, D];
    face(p(0, L, l), p(0, R, r), p(D, R, r), p(D, L, l), C.side);
    face(p(D, R, low(R)), p(D, L, low(L)), p(D, L, l), p(D, R, r), C.wall);
    face(p(D, L, low(L)), p(0, L, low(L)), p(0, L, l), p(D, L, l), C.wall);
    face(p(0, R, low(R)), p(D, R, low(R)), p(D, R, r), p(0, R, r), C.wall);
    [g.s0, g.s1] = [s0, s1];
    const from = land(k, L, 0), to = land(k, R, 0);
    walls.push(from[0], from[2], to[0], to[2], Math.min(from[1], to[1]) - 1, Math.max(from[1], to[1]) + 1.1);
  }

  // A post holding the electric wire of the airport line.
  mast(g, t, i, at, side) {
    const s = side === 1 ? -1 : 1;
    const v = 2.95 * s;
    const post = (v0, y0, v1, y1, w, color) => {
      const o = (q, y, du, dv) => { const p = at(i, q + dv, y); return [p[0] + t.dx[i] * du, p[1], p[2] + t.dz[i] * du]; };
      const up = Math.abs(y1 - y0) > Math.abs(v1 - v0);
      for (const [a, b] of [[-w, -w], [w, -w], [w, w], [-w, w]].map((p, q, l) => [p, l[(q + 1) % 4]])) {
        if (up) g.quad(o(v0, y0, b[0], b[1]), o(v0, y0, a[0], a[1]), o(v1, y1, a[0], a[1]), o(v1, y1, b[0], b[1]), color);
        else g.quad(o(v0, y0 + b[1], b[0], 0), o(v0, y0 + a[1], a[0], 0), o(v1, y1 + a[1], a[0], 0), o(v1, y1 + b[1], b[0], 0), color);
      }
    };
    post(v, DECK, v, 6.9, 0.1, C.steel);
    post(v, 6.1, 0, 5.5, 0.03, C.steel);
    post(v, 6.7, 0, 6.6, 0.03, C.steel);
  }
}
