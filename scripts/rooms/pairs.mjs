// node pairs.mjs <before folder> <after folder> <out.jpg> <width of one> [name ...]: before and after side by side, with the mean difference written in.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const { createCanvas, loadImage } = createRequire(path.join(process.cwd(), 'package.json'))('@napi-rs/canvas');
const [, , a, b, out, wide, ...names] = process.argv, list = names.length ? names : fs.readdirSync(b).filter((f) => /^[a-z].*\.jpg$/.test(f)).map((f) => f.slice(0, -4));
const w = +wide, rows = [];
for (const n of list) {
  const [p, q] = [path.join(a, `${n}.jpg`), path.join(b, `${n}.jpg`)];
  if (!fs.existsSync(p) || !fs.existsSync(q)) { console.log('missing', n); continue; }
  const [x, y] = await Promise.all([loadImage(p), loadImage(q)]);
  if (x.width !== y.width || x.height !== y.height) { console.log(`${n}: two sizes, ${x.width} x ${x.height} and ${y.width} x ${y.height}, nothing to compare`); continue; }
  const s = 320, t = Math.round((s * x.height) / x.width), c = createCanvas(s, t), g = c.getContext('2d');
  const data = (i) => { g.drawImage(i, 0, 0, s, t); return g.getImageData(0, 0, s, t).data; }, d = data(x), e = data(y);
  let sum = 0, big = 0;
  for (let i = 0; i < d.length; i += 4) { const k = (Math.abs(d[i] - e[i]) + Math.abs(d[i + 1] - e[i + 1]) + Math.abs(d[i + 2] - e[i + 2])) / 3; sum += k; if (k > 25) big++; }
  rows.push({ n, x, y, mean: sum / (d.length / 4), big: (100 * big) / (d.length / 4) });
}
for (const r of rows) console.log(r.n.padEnd(14), r.mean.toFixed(2), `${r.big.toFixed(1)} %`);
if (out !== '-') {
  const h = Math.round((w * rows[0].x.height) / rows[0].x.width), c = createCanvas(w * 2 + 4, rows.length * (h + 4)), g = c.getContext('2d');
  rows.forEach((r, i) => { g.drawImage(r.x, 0, i * (h + 4), w, h); g.drawImage(r.y, w + 4, i * (h + 4), w, h); g.fillStyle = '#ff0'; g.font = '16px sans-serif'; g.fillText(`${r.n} ${r.mean.toFixed(2)} ${r.big.toFixed(1)} %`, 8, i * (h + 4) + 18); });
  fs.writeFileSync(out, c.toBuffer('image/jpeg', 85));
}
