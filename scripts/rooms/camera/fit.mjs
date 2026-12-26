// fit(def): the camera of a picture from known lines. def.start: list of 8-number guesses; def.free: {name: [guess, weight of the guess]};
// def.lines: [{kind: 'u'|'v', at: number|name, y, pts, w}] = dots that lie at one u or v on a level y; def.points: [{p: [u, v, y], q: [x, y], w}] (numbers or names);
// def.up: [{at: [u, v], a: [x, y], b: [x, y], w}] = two dots of one upright edge.
import { level, onu, onv, dot, solve, show } from './cam.mjs';
import fs from 'node:fs';
export function fit(def, file) {
  const names = Object.keys(def.free ?? {}), val = (a, x) => (typeof a === 'string' ? x[8 + names.indexOf(a)] : a);
  const res = (x) => {
    const p = x.slice(0, 8), r = [];
    for (const l of def.lines ?? []) {
      const at = val(l.at, x), y = val(l.y ?? 0, x);
      // error in dots: move the dot along the picture to the line, measured at the place itself
      for (const q of l.pts) { const g = level(q, p, y), t = [...g]; t[l.kind === 'u' ? 0 : 1] = at; const d = dot([t[0], t[1], y], p); r.push(Math.hypot(d[0] - q[0], d[1] - q[1]) * (l.w ?? 1) * Math.sign(g[l.kind === 'u' ? 0 : 1] - at)); }
    }
    for (const k of def.points ?? []) { const d = dot(k.p.map((a) => val(a, x)), p); r.push((d[0] - k.q[0]) * (k.w ?? 1) * (k.x ?? 1), (d[1] - k.q[1]) * (k.w ?? 1) * (k.yy ?? 1)); }
    for (const k of def.up ?? []) { const a = dot([...k.at.map((q) => val(q, x)), 0.5], p), b = dot([...k.at.map((q) => val(q, x)), 2.2], p); r.push(((b[0] - a[0]) / (b[1] - a[1]) - (k.b[0] - k.a[0]) / (k.b[1] - k.a[1])) * Math.abs(k.b[1] - k.a[1]) * (k.w ?? 1)); }
    names.forEach((n, i) => r.push((x[8 + i] - def.free[n][0]) * def.free[n][1]));
    r.push((p[2] - (def.h ?? 1.55)) * (def.hw ?? 4), p[7] * (def.kw ?? 40), p[5] * (def.rw ?? 10));
    if (def.f) r.push((p[6] - def.f[0]) * def.f[1]);
    return r;
  };
  let best = null;
  for (const s of def.start) { const a = solve(res, [...s, ...names.map((n) => def.free[n][0])], 200); if (Number.isFinite(a.c) && (!best || a.c < best.c)) best = a; }
  const p = best.x.slice(0, 8);
  console.log('cost', best.c.toFixed(1), show(p), names.map((n, i) => `${n} ${best.x[8 + i].toFixed(2)}`).join('  '));
  for (const l of def.lines ?? []) console.log(`  ${l.kind} ${l.at}:`, l.pts.map((q) => level(q, p, val(l.y ?? 0, best.x)).map((a) => a.toFixed(2)).join(' ')).join(' | '));
  for (const k of def.points ?? []) { const d = dot(k.p.map((a) => val(a, best.x)), p); console.log('  point', k.p.join(' '), 'off', (d[0] - k.q[0]).toFixed(1), (d[1] - k.q[1]).toFixed(1)); }
  if (file) fs.writeFileSync(new URL(`./${file}.json`, import.meta.url), JSON.stringify(p));
  return { p, x: best.x, c: best.c };
}
export const f2 = (l) => l.map((a) => a.toFixed(2)).join(' ');
export { level, onu, onv, dot, show };
