// The camera of a film frame from known lines of the station. Places: u, v on the floor of the platform, y above it.
// p = [u0, v0, h, yaw, pitch, roll, f, k1]; yaw 0 looks along -u (east), + turns to the right, towards -v (the red wall).
export const W = 1920, H = 1080;
const axes = (yaw, pitch) => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return { fw: [-cy * cp, -sy * cp, sp], rt: [sy, -cy, 0], up: [cy * sp, sy * sp, cp] };
};
export function ray([px, py], p) {
  const [, , , yaw, pitch, roll, f, k1] = p;
  let x = (px - W / 2) / f, y = -(py - H / 2) / f;
  const s = 1 + k1 * (x * x + y * y); x *= s; y *= s;
  const c = Math.cos(roll), n = Math.sin(roll), X = c * x - n * y, Y = n * x + c * y, { fw, rt, up } = axes(yaw, pitch);
  return [0, 1, 2].map((i) => fw[i] + X * rt[i] + Y * up[i]);
}
// Where the dot lies on a level (y), on a wall along the platform (v) or on one across it (u).
export const level = (q, p, y = 0) => { const d = ray(q, p), t = (y - p[2]) / d[2]; return [p[0] + t * d[0], p[1] + t * d[1]]; };
export const onv = (q, p, v) => { const d = ray(q, p), t = (v - p[1]) / d[1]; return [p[0] + t * d[0], p[2] + t * d[2]]; }; // u, y
export const onu = (q, p, u) => { const d = ray(q, p), t = (u - p[0]) / d[0]; return [p[1] + t * d[1], p[2] + t * d[2]]; }; // v, y
export function dot([u, v, y], p) {
  const [u0, v0, h, yaw, pitch, roll, f, k1] = p, { fw, rt, up } = axes(yaw, pitch), q = [u - u0, v - v0, y - h], by = (a) => q[0] * a[0] + q[1] * a[1] + q[2] * a[2];
  const z = by(fw), X = by(rt) / z, Y = by(up) / z, c = Math.cos(-roll), n = Math.sin(-roll), x = c * X - n * Y, yy = n * X + c * Y, r2 = x * x + yy * yy;
  let s = 1;
  for (let i = 0; i < 20; i++) s = 1 + (k1 * r2) / s / s;
  return [W / 2 + (f * x) / s, H / 2 - (f * yy) / s];
}
function linear(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let m = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[m][i])) m = j;
    [M[i], M[m]] = [M[m], M[i]];
    for (let j = 0; j < n; j++) if (j !== i) { const k = M[j][i] / M[i][i]; for (let q = i; q <= n; q++) M[j][q] -= k * M[i][q]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
// Least squares after Levenberg and Marquardt.
export function solve(res, x, steps = 150) {
  let lam = 1e-2, r = res(x), c = r.reduce((s, q) => s + q * q, 0);
  for (let k = 0; k < steps; k++) {
    const J = x.map((_, i) => { const e = 1e-5 * Math.max(1, Math.abs(x[i])), z = [...x]; z[i] += e; return res(z).map((q, j) => (q - r[j]) / e); });
    const A = J.map((a) => J.map((b) => a.reduce((s, q, j) => s + q * b[j], 0))), g = J.map((a) => -a.reduce((s, q, j) => s + q * r[j], 0));
    let better = false;
    while (lam < 1e9) {
      const d = linear(A.map((a, i) => a.map((q, j) => (i === j ? q * (1 + lam) + 1e-9 : q))), g), z = x.map((q, i) => q + d[i]), rz = res(z), cz = rz.reduce((s, q) => s + q * q, 0);
      if (cz < c) { better = c - cz > 1e-10 * c; x = z; r = rz; c = cz; lam = Math.max(lam / 5, 1e-9); break; }
      lam *= 4;
    }
    if (!better) break;
  }
  return { x, c };
}
export const deg = (a) => (a * 180) / Math.PI;
export const show = (p) => `u ${p[0].toFixed(2)} v ${p[1].toFixed(2)} h ${p[2].toFixed(2)} yaw ${deg(p[3]).toFixed(1)} pitch ${deg(p[4]).toFixed(1)} roll ${deg(p[5]).toFixed(1)} f ${p[6].toFixed(0)} k1 ${p[7].toFixed(3)}`;
