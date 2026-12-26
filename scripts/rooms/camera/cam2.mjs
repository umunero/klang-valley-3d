// The camera of a picture with a freer lens. p = [u0, v0, h, yaw, pitch, roll, f, k1, k2]; yaw 0 looks along -u, + turns to the right (towards -v)
import { solve, show } from './cam.mjs';
export { solve, show };
export const n2 = (l) => l.map((x) => x.toFixed(2)).join(' '), from = (ox, oy, k) => ([x, y]) => [ox + x / k, oy + y / k];
export const axes = (yaw, pitch) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); return [[-cy * cp, -sy * cp, sp], [sy, -cy, 0], [cy * sp, sy * sp, cp]]; };
export const ray = ([px, py], p) => { const [, , , yaw, pitch, roll, f, k1, k2] = p; let x = (px - 960) / f, y = -(py - 540) / f; const r = x * x + y * y, s = 1 + k1 * r + k2 * r * r; x *= s; y *= s; const c = Math.cos(roll), n = Math.sin(roll), X = c * x - n * y, Y = n * x + c * y, [fw, rt, up] = axes(yaw, pitch); return [0, 1, 2].map((i) => fw[i] + X * rt[i] + Y * up[i]); };
export const hit = (px, p, i, a) => { const d = ray(px, p), t = (a - p[i]) / d[i]; return [0, 1, 2].map((k) => p[k] + t * d[k]); };
export const level = (px, p, y = 0) => hit(px, p, 2, y).slice(0, 2), onv = (px, p, v) => { const h = hit(px, p, 1, v); return [h[0], h[2]]; }, onu = (px, p, u) => hit(px, p, 0, u).slice(1);
export const away = (px, p, q) => { const d = ray(px, p), e = [0, 1, 2].map((k) => q[k] - p[k]), L = Math.hypot(...d), M = Math.hypot(...e), c = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]].map((v) => v / L / M), [, rt, up] = axes(p[3], p[4]); return [c[0] * rt[0] + c[1] * rt[1], c[0] * up[0] + c[1] * up[1] + c[2] * up[2]].map((v) => v * p[6]); };
// fit({ points: [[u, v, y], px, weight], lines: [['u' | 'v', at, [px...], y, weight]], ups: [[px, px]] = two dots of an upright edge }, prior, starts)
export function fit(def, prior, starts, names = {}) {
  const free = Object.keys(names), val = (a, x) => (typeof a === 'string' ? x[9 + free.indexOf(a)] : a);
  const parts = (x) => {
    const p = x.slice(0, 9), out = [];
    for (const [q, px, w = 1] of def.points ?? []) out.push([`point ${q.join(' ')}`, away(px, p, q.map((a) => val(a, x))).map((a) => a * w)]);
    for (const [k, at, qs, y = 0, w = 1] of def.lines ?? []) for (const px of qs) { const l = level(px, p, val(y, x)), i = k === 'u' ? 0 : 1, a = val(at, x), s = l[i] - a; l[i] = a; out.push([`line ${k} ${at}`, [Math.hypot(...away(px, p, [...l, val(y, x)])) * Math.sign(s) * w]]); }
    for (const [a, b, w = 1] of def.ups ?? []) { const c = ray(a, p), d = ray(b, p); out.push(['upright', [((c[0] * d[1] - c[1] * d[0]) / Math.hypot(c[0], c[1]) / Math.hypot(d[0], d[1])) * p[6] * w]]); }
    return out;
  };
  const res = (x) => [...parts(x).flatMap(([, e]) => e), ...prior.map(([i, a, w]) => (x[i] - a) * w), ...free.map((n, i) => (x[9 + i] - names[n][0]) * names[n][1])];
  let best = null;
  for (const s of starts) { const a = solve(res, [...s, ...free.map((n) => names[n][0])], 500); if (Number.isFinite(a.c) && (!best || a.c < best.c)) best = a; }
  return { p: best.x.slice(0, 9), c: best.c, free: Object.fromEntries(free.map((n, i) => [n, best.x[9 + i]])), left: parts(best.x), print(limit = 4) { console.log('cost', best.c.toFixed(0), show(best.x), 'k2', best.x[8].toFixed(3), free.map((n, i) => `${n} ${best.x[9 + i].toFixed(2)}`).join('  ')); for (const [n, e] of parts(best.x)) if (Math.hypot(...e) > limit) console.log('    ', n, e.map((v) => v.toFixed(1)).join(' ')); } };
}
