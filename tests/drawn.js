// All that is drawn in some stations, as triangles in the world, and what of it is seen first from a place. For view.test.js
// and street.test.js. glass: what one can look through counts as well.

import * as THREE from 'three';
import { stations } from './place.js';

export const drawn = (...places) => look(places);

const FEW = 6; // so many triangles need no smaller boxes
const ROOM = 0.001; // metres around a box, more than any sum here can be wrong

export function look(places, { glass = false } = {}) {
  const meshes = [];
  let many = 0;
  for (const st of places) {
    const s = stations.list[st.id];
    if (!s.inner?.ready) stations.need(s);
    for (const mesh of [...s.outer.objects, ...s.inner.objects]) {
      const { geometry: { attributes: { position: at, aGone }, index }, material, position: o } = mesh;
      if ((material.transparent && !glass) || mesh.isInstancedMesh || mesh.geometry.isInstancedBufferGeometry) continue;
      meshes.push({ at, index, o, first: many, both: material.side === THREE.DoubleSide, fades: aGone, below: mesh.parent === stations.deep, ways: mesh.parent === stations.ways, what: aGone ? 'a sign' : material.transparent ? 'a pane' : 'a wall or a ceiling' });
      many += index.count / 3;
    }
  }
  const { tx, tz } = places[0], C = new Float64Array(many * 9), along = new Float64Array(many * 9), of = new Uint16Array(many); // the three corners of each triangle, also as seen from the platform, and its mesh
  meshes.forEach(({ at, index, o, first }, m) => {
    of.fill(m, first, first + index.count / 3);
    for (let i = 0, c = first * 9; i < index.count; i++, c += 3) {
      const n = index.getX(i);
      const x = (C[c] = at.getX(n) + o.x), y = (C[c + 1] = at.getY(n) + o.y), z = (C[c + 2] = at.getZ(n) + o.z);
      along[c] = x * tx + z * tz;
      along[c + 1] = y;
      along[c + 2] = z * tx - x * tz;
    }
  });
  const boxes = new Boxes(along, many), { order, size, from: starts, to: ends, half, side } = boxes, waiting = [], here = { x: 0, y: 0, z: 0, r: 0 };

  // Only what is within r metres counts from now on.
  const around = ({ x, y, z }, r) => Object.assign(here, { x, y, z, r });
  function counts(i) {
    const c = C.subarray(i * 9, i * 9 + 9), [mx, my, mz] = [0, 1, 2].map((k) => (Math.min(c[k], c[k + 3], c[k + 6]) + Math.max(c[k], c[k + 3], c[k + 6])) / 2);
    const far = Math.max(...[0, 3, 6].map((k) => Math.hypot(c[k] - mx, c[k + 1] - my, c[k + 2] - mz))) + here.r, dx = mx - here.x, dy = my - here.y, dz = mz - here.z;
    return dx * dx + dy * dy + dz * dz < far * far;
  }

  // What is seen first from one place on the way to another, or null: { what, at: 0 to 1, back, below, ways }. below: it is drawn with
  // the rooms below the ground. ways: with the stairs from them to the street. Boards that are left out just now do not count. backs: also find what is not drawn, because it is looked at from behind.
  function seen(x, y, z, x1, y1, z1, backs = false) {
    const dx = x1 - x, dy = y1 - y, dz = z1 - z, u = x * tx + z * tz, v = z * tx - x * tz, du = dx * tx + dz * tz, dv = dz * tx - dx * tz;
    let best = 1, found = -1, back = false;
    waiting.length = 0;
    if (many) waiting.push(0);
    while (waiting.length) {
      const n = waiting.pop(), b = n * 6;
      // From where to where on the way it is in this box
      let from = 0, to = best;
      if (du) { const p = (size[b] - u) / du, q = (size[b + 3] - u) / du; from = Math.max(from, Math.min(p, q)); to = Math.min(to, Math.max(p, q)); } else if (u < size[b] || u > size[b + 3]) continue;
      if (dy) { const p = (size[b + 1] - y) / dy, q = (size[b + 4] - y) / dy; from = Math.max(from, Math.min(p, q)); to = Math.min(to, Math.max(p, q)); } else if (y < size[b + 1] || y > size[b + 4]) continue;
      if (dv) { const p = (size[b + 2] - v) / dv, q = (size[b + 5] - v) / dv; from = Math.max(from, Math.min(p, q)); to = Math.min(to, Math.max(p, q)); } else if (v < size[b + 2] || v > size[b + 5]) continue;
      if (from > to) continue;
      if (ends[n] - starts[n] > FEW) {
        if (!half[n]) boxes.cut(n);
        const ahead = (side[n] === 0 ? du : side[n] === 1 ? dy : dv) >= 0 ? 0 : 1; // the nearer one of its halves comes first
        waiting.push(half[n] + 1 - ahead, half[n] + ahead);
        continue;
      }
      for (let k = starts[n]; k < ends[n]; k++) {
        const i = order[k], o = i * 9, ux = C[o + 3] - C[o], uy = C[o + 4] - C[o + 1], uz = C[o + 5] - C[o + 2], wx = C[o + 6] - C[o], wy = C[o + 7] - C[o + 1], wz = C[o + 8] - C[o + 2];
        const px = dy * wz - dz * wy, py = dz * wx - dx * wz, pz = dx * wy - dy * wx, det = ux * px + uy * py + uz * pz, { both, fades, index, first } = meshes[of[i]];
        if (backs || both ? Math.abs(det) < 1e-9 : det < 1e-9) continue;
        const sx = x - C[o], sy = y - C[o + 1], sz = z - C[o + 2], p = (sx * px + sy * py + sz * pz) / det;
        if (p < 0 || p > 1) continue;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, q = (dx * qx + dy * qy + dz * qz) / det;
        if (q < 0 || p + q > 1) continue;
        const t = (wx * qx + wy * qy + wz * qz) / det;
        if (!(t > 0.001 && (t < best || (t === best && i < found))) || !counts(i) || fades?.getX(index.getX((i - first) * 3)) > 0.9) continue;
        [best, found, back] = [t, i, det < 0 && !both];
      }
    }
    if (found < 0) return null;
    const { what, below, ways } = meshes[of[found]];
    return { what, at: best, back, below, ways };
  }
  return { around, seen };
}

// Boxes in boxes around the triangles, so that a look has to go only into those it meets. They lie along the platform like most of what is
// drawn: turned another way they would be far too big for it. A box is cut in two, where its triangles are furthest apart, when somebody first looks into it.
// For each box: its size, six numbers. Its triangles, the places in `order` from and to. Its first half, or 0 as long as it is not cut, the
// other one is the next; and which side was cut.
class Boxes {
  constructor(corners, many) {
    this.corners = corners;
    this.order = Int32Array.from({ length: many }, (_, i) => i);
    [this.size, this.from, this.to, this.half, this.side] = [[], [], [], [], []];
    if (many) this.add(0, many);
  }

  add(from, to) {
    const { corners: c, order } = this;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let k = from; k < to; k++) {
      for (let o = order[k] * 9, end = o + 9; o < end; o += 3) {
        const x = c[o], y = c[o + 1], z = c[o + 2];
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
      }
    }
    this.size.push(x0 - ROOM, y0 - ROOM, z0 - ROOM, x1 + ROOM, y1 + ROOM, z1 + ROOM);
    this.from.push(from);
    this.to.push(to);
    this.half.push(0);
    this.side.push(0);
  }

  cut(n) {
    const { corners: c, order } = this, from = this.from[n], to = this.to[n], low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (let k = from; k < to; k++) {
      for (let j = 0, o = order[k] * 9; j < 3; j++) {
        const sum = c[o + j] + c[o + j + 3] + c[o + j + 6]; // three times the middle of the triangle
        if (sum < low[j]) low[j] = sum;
        if (sum > high[j]) high[j] = sum;
      }
    }
    const far = high.map((v, j) => v - low[j]), side = far.indexOf(Math.max(...far)), middle = (low[side] + high[side]) / 2;
    let m = from;
    for (let k = from; k < to; k++) {
      const i = order[k], o = i * 9 + side;
      if (c[o] + c[o + 3] + c[o + 6] >= middle) continue;
      order[k] = order[m];
      order[m++] = i;
    }
    if (m === from || m === to) m = (from + to) >> 1; // all in one place
    this.side[n] = side;
    this.half[n] = this.from.length;
    this.add(from, m);
    this.add(m, to);
  }
}
