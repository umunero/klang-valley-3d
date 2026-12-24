// Traffic lights: the posts at large junctions and what they show. The traffic obeys the same clock, so the
// lights are always right. They look like those of Kuala Lumpur: grey posts, black boxes with small hoods, a low
// one beside the stop line and, where a road has many lanes, another one on an arm above it.

import * as THREE from 'three';
import { signalMaterial } from '../world/materials.js';
import { Solid } from '../world/props.js';
import { heading } from './roadnet.js';

// One round in seconds: the roads of one direction may go, then those of the other.
const ROUND = 42, OTHER = 21, GO = 18, FLASH = 3, AMBER = 2.2;
const OFF = 0, RED = 1, YELLOW = 2, GREEN = 3;
const MOST = 120, STEP = 24; // so many posts of a kind at most, looked up again after so many metres
const SEEN = 260; // metres
const WIDE = 3; // from so many lanes on there is an arm above the road

// Seconds since a road that meets the junction at this angle got green.
export const since = (j, a, clock) => (clock + j.offset + (Math.abs(Math.cos(a - j.axis)) > 0.7 ? 0 : ROUND - OTHER)) % ROUND;
export const mayGo = (j, a, clock) => since(j, a, clock) < GO;
// May somebody on foot who needs so many seconds start to cross such a road?
export const mayCross = (j, a, clock, need) => { const t = since(j, a, clock); return t > GO + AMBER && t < ROUND - need; };

// Green flashes before it ends, then comes amber.
export function shows(t) {
  if (t < GO - FLASH) return GREEN;
  if (t < GO) return t % 1 < 0.5 ? GREEN : OFF;
  return t < GO + AMBER ? YELLOW : RED;
}

// Where the posts of all junctions with lights stand: { x, y, z, turn (towards the cars that wait), tall, j, a }.
export function posts(net, solids) {
  const out = [];
  for (const j of net.junctions) {
    if (!j.signal) continue;
    for (const n of j.nodes) {
      for (const e of n.edges) {
        const dir = e.a === n ? 1 : -1; // away from the junction
        if (e.inner === j || (e.oneway && dir > 0)) continue;
        const lanes = e.oneway ? e.lanes : Math.floor(e.lanes / 2);
        const tall = lanes >= WIDE;
        post(net, solids, j, e, dir, 1, tall, out);
        if (e.oneway && lanes > 1) post(net, solids, j, e, dir, -1, false, out);
      }
    }
  }
  return out;
}

// One post beside the stop line. side 1: on the left of those who come, -1: on the right.
function post(net, solids, j, e, dir, side, tall, out) {
  const stop = Math.min(dir > 0 ? e.stopA : e.stopB, e.length) - 0.8;
  const a = heading(e, dir);
  // A little further back where another road, a wall or a column is in the way.
  for (let k = 0; k < 5; k++) {
    const s = stop + k * 1.4;
    if (s > e.length) return;
    const p = net.place(e, dir > 0 ? s : e.length - s);
    if (p.lift > 0.3) return;
    // Seen from the junction, the left side of those who come is on the right.
    const off = (e.width / 2 + 0.45) * side, x = p.x - Math.sin(a) * off, z = p.z + Math.cos(a) * off;
    const y = net.terrain.at(x, z);
    if (net.onRoad(x, z, 0.25) || solids?.push(x, z, 0.3, y + 0.45, y + 2.4).hit) continue;
    if (out.some((o) => Math.abs(o.x - x) < 2 && Math.abs(o.z - z) < 2 && Math.cos(o.turn - a) > 0.7)) return;
    out.push({ x, y, z, turn: a, tall, j, a });
    return;
  }
}

export class Signals {
  constructor(scene, quality) {
    const material = signalMaterial();
    this.kinds = [false, true].map((tall) => {
      const g = shape(tall, quality?.plain), geometry = new THREE.InstancedBufferGeometry();
      for (const k in g.attributes) geometry.setAttribute(k, g.attributes[k]);
      geometry.setIndex(g.index);
      const rows = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), lit = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1);
      geometry.setAttribute('aAt', rows);
      geometry.setAttribute('aLit', lit);
      geometry.instanceCount = 0;
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false; // they stand all around
      mesh.visible = false;
      scene.add(mesh);
      return { tall, mesh, rows, lit, near: [] };
    });
    this.all = [];
    this.last = null;
  }

  // After the junctions have changed.
  renew(net, solids) {
    this.all = posts(net, solids);
    this.last = null;
  }

  update(x, z, clock) {
    if (!this.last || Math.hypot(this.last[0] - x, this.last[1] - z) > STEP) this.look(x, z);
    for (let i = 0; i < this.kinds.length; i++) {
      const { near, lit } = this.kinds[i];
      let changed = false;
      for (let k = 0; k < near.length; k++) {
        const now = shows(since(near[k].j, near[k].a, clock));
        if (lit.array[k] === now) continue;
        lit.array[k] = now;
        changed = true;
      }
      if (changed) lit.needsUpdate = true;
    }
  }

  // Which posts are close enough to be seen.
  look(x, z) {
    this.last = [x, z];
    for (const kind of this.kinds) {
      const { mesh, rows, near, tall } = kind;
      near.length = 0;
      for (const p of this.all) {
        if (p.tall !== tall || near.length === MOST || Math.hypot(p.x - x, p.z - z) > SEEN) continue;
        rows.array.set([p.x - x, p.y, p.z - z, p.turn], near.length * 4);
        near.push(p);
      }
      kind.lit.array.fill(-1);
      rows.needsUpdate = true;
      mesh.position.set(x, 0, z);
      mesh.geometry.instanceCount = near.length;
      mesh.visible = near.length > 0;
    }
  }
}

// The lamps look along x, the road is on the side of minus z.
function shape(tall, plain) {
  const s = new Solid(), steel = 0x9aa1a5, sides = plain ? 4 : 7;
  if (tall) {
    s.use(steel).tube([0, 0, 0], [0, 5.3, 0], 0.1, 0.08, sides, false);
    const bend = [[5.3, 0], [5.85, -0.18], [6.2, -0.7], [6.38, -1.5], [6.95, -5.0]];
    for (let i = 1; i < bend.length; i++) s.tube([0, ...bend[i - 1]], [0, ...bend[i]], 0.075 - i * 0.006, 0.075 - (i + 1) * 0.006, sides - 1, false);
    head(s, 0.12, 6.9, -5.0, plain);
    head(s, 0.2, 3.1, 0, plain);
  } else {
    s.use(steel).tube([0, 0, 0], [0, 3.5, 0], 0.055, 0.055, sides, false);
    head(s, 0.16, 3.05, 0, plain);
  }
  if (!plain) s.use(0x8b8b85).tube([0, 0, 0], [0, 0.2, 0], 0.2, 0.17, 6, false);
  return s.geometry();
}

// A black box with three lamps. x: its front. y: its middle.
function head(s, x, y, z, plain) {
  s.use(0x15171a).box(x - 0.2, y - 0.53, z - 0.17, x, y + 0.53, z + 0.17);
  [[0xff2a16, RED], [0xffa010, YELLOW], [0x18ee7c, GREEN]].forEach(([hex, code], i) => {
    const cy = y + 0.33 - i * 0.33, n = plain ? 6 : 10, r = 0.13;
    s.use(hex, code / 3).face(Array.from({ length: n }, (_, k) => [x + 0.006, cy + Math.cos((k / n) * Math.PI * 2) * r, z + Math.sin((k / n) * Math.PI * 2) * r]), [1, 0, 0]);
    // The hood: half a pipe, seen from both sides.
    s.use(0x101214);
    const m = plain ? 2 : 6, rim = (k, out) => { const q = ((k / m) * 1.16 - 0.08) * Math.PI; return [x + out, cy + Math.sin(q) * 0.15, z + Math.cos(q) * 0.15]; };
    for (let k = 0; k < m; k++) {
      const [a, b, c, d] = [rim(k, 0), rim(k + 1, 0), rim(k + 1, 0.2), rim(k, 0.2)];
      s.face([a, b, c, d]).face([d, c, b, a]);
    }
  });
}
