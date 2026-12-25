// All that is drawn in some stations, as triangles in the world, and what of it is seen first from a place. For view.test.js
// and street.test.js. glass: what one can look through counts as well.

import * as THREE from 'three';
import { stations } from './place.js';

export const drawn = (...places) => look(places);

export function look(places, { glass = false } = {}) {
  const corners = [], middles = [], of = [], names = [], first = [], fades = [], below = [];
  for (const st of places) {
    const s = stations.list[st.id];
    if (!s.inner?.ready) stations.need(s);
    for (const mesh of [...s.outer.objects, ...s.inner.objects]) {
      const { geometry: { attributes: { position: at, aGone }, index }, material, position: o } = mesh;
      if ((material.transparent && !glass) || mesh.isInstancedMesh || mesh.geometry.isInstancedBufferGeometry) continue;
      names.push(aGone ? 'a sign' : material.transparent ? 'a pane' : 'a wall or a ceiling');
      fades.push(aGone);
      below.push(mesh.parent === stations.deep);
      for (let i = 0; i < index.count; i += 3) {
        const p = [0, 1, 2].map((k) => index.getX(i + k)).map((n) => [at.getX(n) + o.x, at.getY(n) + o.y, at.getZ(n) + o.z]);
        const middle = [0, 1, 2].map((k) => (Math.min(p[0][k], p[1][k], p[2][k]) + Math.max(p[0][k], p[1][k], p[2][k])) / 2);
        corners.push(...p.flat());
        middles.push(...middle, Math.max(...p.map((c) => Math.hypot(...c.map((v, k) => v - middle[k])))));
        of.push(names.length - 1, material.side === THREE.DoubleSide ? 1 : 0);
        first.push(index.getX(i));
      }
    }
  }
  const C = new Float64Array(corners), M = new Float64Array(middles), N = first.length, close = new Int32Array(N);
  let many = 0;

  // Only what is within r metres counts from now on.
  function around({ x, y, z }, r) {
    many = 0;
    for (let i = 0; i < N; i++) {
      const o = i * 4, dx = M[o] - x, dy = M[o + 1] - y, dz = M[o + 2] - z, far = M[o + 3] + r;
      if (dx * dx + dy * dy + dz * dz < far * far) close[many++] = i;
    }
  }

  // What is seen first from one place on the way to another, or null: { what, at: 0 to 1, back, below }. below: it is drawn with
  // the rooms below the ground. Boards that are left out just now do not count. backs: also find what is not drawn, because it is looked at from behind.
  function seen(x, y, z, x1, y1, z1, backs = false) {
    const dx = x1 - x, dy = y1 - y, dz = z1 - z;
    let best = 1, found = -1, back = false;
    for (let k = 0; k < many; k++) {
      const i = close[k], o = i * 9, ux = C[o + 3] - C[o], uy = C[o + 4] - C[o + 1], uz = C[o + 5] - C[o + 2], wx = C[o + 6] - C[o], wy = C[o + 7] - C[o + 1], wz = C[o + 8] - C[o + 2];
      const px = dy * wz - dz * wy, py = dz * wx - dx * wz, pz = dx * wy - dy * wx, det = ux * px + uy * py + uz * pz;
      if (backs || of[i * 2 + 1] ? Math.abs(det) < 1e-9 : det < 1e-9) continue;
      const sx = x - C[o], sy = y - C[o + 1], sz = z - C[o + 2], p = (sx * px + sy * py + sz * pz) / det;
      if (p < 0 || p > 1) continue;
      const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, q = (dx * qx + dy * qy + dz * qz) / det;
      if (q < 0 || p + q > 1) continue;
      const t = (wx * qx + wy * qy + wz * qz) / det;
      if (t > 0.001 && t < best && !(fades[of[i * 2]]?.getX(first[i]) > 0.9)) [best, found, back] = [t, i, det < 0 && !of[i * 2 + 1]];
    }
    return found < 0 ? null : { what: names[of[found * 2]], at: best, back, below: below[of[found * 2]] };
  }
  return { around, seen };
}
