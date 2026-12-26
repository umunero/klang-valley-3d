// node plane.mjs u [y0 y1]: every face of the station that lies square to the platform at that place: what it looks at, how big, its colour and from which line it comes
import { pathToFileURL } from 'node:url';
const at = (p) => import(pathToFileURL(`${process.cwd()}/${p}`).href), U = Number(process.argv[2]), Y0 = Number(process.argv[3] ?? -9), Y1 = Number(process.argv[4] ?? 99);
await at('tests/looks.js');
const { Build } = await at('src/world/build.js'), { built } = await at('tests/built.js');
const usual = Build.prototype.face, seen = new Map();
let base = 0;
Build.prototype.face = function (points, ...more) {
  const p = this.move ? points.map((q) => this.move(...q)) : points;
  if (p.every((q) => Math.abs(q[0] - U) < 0.0005) || points.every((q) => Math.abs(q[0] - U) < 0.0005)) {
    const from = new Error().stack.split('\n').map((l) => l.match(/src\/stations\/(.*?):(\d+):/)).filter(Boolean).map((m) => `${m[1]}:${m[2]}`).slice(0, 3).join(' < ');
    const ys = points.map((q) => q[1]), vs = points.map((q) => q[2]), key = `${from} y ${Math.min(...ys).toFixed(2)}..${Math.max(...ys).toFixed(2)} v ${Math.min(...vs).toFixed(2)}..${Math.max(...vs).toFixed(2)}`;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  return usual.call(this, points, ...more);
};
const s = built('KG18A', (st) => { st.tx = 1; st.tz = 0; }, null, process.argv.includes('plain') ? { plain: true } : {});
base = s.st.ys[0];
for (const [k, n] of seen) console.log(n, k);
process.exit(0);
