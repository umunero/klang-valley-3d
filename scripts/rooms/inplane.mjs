// node inplane.mjs [plain], in the folder of the game: every two pieces of the station, of any colour, that look the same way, cover each other and lie less than LESS metres apart, by the lines of code that draw them.
// LESS=0.0011 TOP=24 (metres over the lower rails) LOW=-9 ONLY=<part of a line of code> NEAR='u y v reach'
import { pathToFileURL } from 'node:url';
const at = (p) => import(pathToFileURL(`${process.cwd()}/${p}`).href), plain = process.argv.includes('plain'), LESS = Number(process.env.LESS ?? 0.0011), TOP = Number(process.env.TOP ?? 24), LOW = Number(process.env.LOW ?? -9), ONLY = process.env.ONLY ?? '', NEAR = process.env.NEAR?.split(' ').map(Number);
await at('tests/looks.js');
const { Build } = await at('src/world/build.js'), { built } = await at('tests/built.js');
const kept = [], usual = Build.prototype.face, seenLines = new Map();
Error.stackTraceLimit = 12;
Build.prototype.face = function (points, ...more) {
  const raw = new Error().stack; let from = seenLines.get(raw);
  if (!from) { from = raw.split('\n').slice(2).map((l) => l.match(/src\/(?:stations|world|core)\/(.*?):(\d+):/)).filter(Boolean).filter((m) => !/build\.js|fronts\.js/.test(m[1])).map((m) => `${m[1]}:${m[2]}`).slice(0, 4).join(' < '); seenLines.set(raw, from); }
  kept.push([(this.move ? points.map((q) => this.move(...q)) : points).map((q) => [...q]), from, this.color.slice(0, 3).map((c) => c.toString(16).padStart(2, '0')).join('') + ',' + (this.sort[0] % 128), !!this.move]);
  return usual.call(this, points, ...more);
};
const s = built('KG18A', (st) => { st.tx = 1; st.tz = 0; }, null, plain ? { plain: true } : {}), { st } = s, base = st.ys[0];
console.log(kept.length, 'pieces, station at', st.x, st.z, 'rails', base);
const tris = [];
kept.forEach(([p, from, paint], id) => {
  for (let i = 2; i < p.length; i++) {
    const q = [p[0], p[i - 1], p[i]], [e, f] = [q[1], q[2]].map((c) => c.map((w, k) => w - q[0][k])), c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...c);
    if (l < 1e-7) continue;
    tris.push({ p: q, n: c.map((w) => w / l), id, from, paint });
  }
});
const CELL = 1, planes = tris.map(({ p, n }) => { const big = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), flat = p.map((c) => c.filter((_, i) => i !== big)); return { n, d: n[0] * p[0][0] + n[1] * p[0][1] + n[2] * p[0][2], big, flat, lo: [0, 1].map((i) => Math.min(...flat.map((c) => c[i]))), hi: [0, 1].map((i) => Math.max(...flat.map((c) => c[i]))) }; });
const cells = new Map();
tris.forEach(({ p }, i) => {
  const [lo, hi] = [Math.min, Math.max].map((most, k) => [0, 1, 2].map((a) => Math.floor((most(...p.map((c) => c[a])) + (k ? 0.01 : -0.01)) / CELL)));
  if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 40000) return;
  for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const key = `${planes[i].big}${planes[i].n[planes[i].big] > 0 ? '+' : '-'} ${x} ${y} ${z}`; if (!cells.has(key)) cells.set(key, []); cells.get(key).push(i); }
});
const clip = (a, c) => { // the part of a that lies in c
  let out = a; const turn = Math.sign((c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[1][1] - c[0][1]) * (c[2][0] - c[0][0]));
  for (let i = 0; i < 3; i++) {
    const [x, y] = c[i], [x1, y1] = c[(i + 1) % 3], side = ([p, q]) => ((x1 - x) * (q - y) - (y1 - y) * (p - x)) * turn, next = [];
    for (let k = 0; k < out.length; k++) { const p = out[k], q = out[(k + 1) % out.length], sp = side(p), sq = side(q); if (sp >= 0) next.push(p); if (sp * sq < 0) { const t = sp / (sp - sq); next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
    out = next; if (out.length < 3) return [];
  }
  return out;
};
const area = (q) => Math.abs(q.reduce((sum, [x, y], i) => { const [x1, y1] = q[(i + 1) % q.length]; return sum + x * y1 - x1 * y; }, 0)) / 2;
const done = new Set(), groups = new Map();
for (const cell of cells.values()) for (let g = 0; g < cell.length; g++) for (let h = g + 1; h < cell.length; h++) {
  const [i, k] = [cell[g], cell[h]], a = planes[i], c = planes[k], A = tris[i], C = tris[k];
  if (A.id === C.id || a.n[0] * c.n[0] + a.n[1] * c.n[1] + a.n[2] * c.n[2] < 0.99995) continue;
  if (a.lo[0] > c.hi[0] || a.hi[0] < c.lo[0] || a.lo[1] > c.hi[1] || a.hi[1] < c.lo[1]) continue;
  if (ONLY && !A.from.includes(ONLY) && !C.from.includes(ONLY)) continue;
  const key = i * tris.length + k; if (done.has(key)) continue; done.add(key);
  const both = clip(a.flat, c.flat), big = both.length ? area(both) / Math.abs(a.n[a.big]) : 0;
  if (big < 1e-6) continue;
  const m = [0, 1].map((o) => both.reduce((sum, q) => sum + q[o], 0) / both.length), rest = [0, 1, 2].filter((o) => o !== a.big), on = (q) => (q.d - q.n[rest[0]] * m[0] - q.n[rest[1]] * m[1]) / q.n[q.big], off = Math.abs(on(a) - on(c)) * Math.abs(a.n[a.big]);
  if (off >= LESS) continue;
  const place = []; place[a.big] = on(a); place[rest[0]] = m[0]; place[rest[1]] = m[1];
  const y = place[1], u = Math.abs(place[0]) < 300 ? place[0] : place[0] - st.x, v = Math.abs(place[2]) < 300 ? place[2] : place[2] - st.z;
  if (y > TOP || y < LOW || (NEAR && Math.hypot(u - NEAR[0], y - NEAR[1], v - NEAR[2]) > NEAR[3])) continue;
  const [p, q] = [[A.from, A.paint], [C.from, C.paint]].sort(), name = `${p.join(' ')}  |  ${q.join(' ')}`;
  if (!groups.has(name)) groups.set(name, { n: 0, big: 0, off, u, y, v, same: p[1] === q[1], n0: a.n });
  const o = groups.get(name); o.n++; o.big += big; o.off = Math.min(o.off, off);
}
console.log([...groups.values()].reduce((sum, o) => sum + o.n, 0), 'pairs less than', LESS, 'm apart,', groups.size, 'kinds');
for (const [name, o] of [...groups].sort((p, q) => q[1].big - p[1].big)) console.log(`${String(o.n).padStart(5)} ${o.big.toFixed(4)} m2 ${o.off.toFixed(5)} apart, ${o.same ? 'SAME colour' : 'other colour'}, at ${o.u.toFixed(2)} ${o.y.toFixed(2)} ${o.v.toFixed(2)} looks ${o.n0.map((w) => w.toFixed(1)).join(' ')}\n        ${name}`);
process.exit(0);
