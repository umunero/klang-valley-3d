// node diff.mjs <before> <after> <out.jpg> <name> [name ...]: before, after, and where they differ (white)
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { createCanvas, loadImage } = createRequire(path.join(process.cwd(), 'x.js'))('@napi-rs/canvas');
const [a, b, out, ...names] = process.argv.slice(2), w = 640, h = 360, c = createCanvas(w * 3, h * names.length), g = c.getContext('2d');
for (const [i, n] of names.entries()) {
  const [p, q] = await Promise.all([a, b].map((d) => loadImage(path.join(d, `${n}.jpg`))));
  const data = (m) => { const k = createCanvas(w, h), e = k.getContext('2d'); e.drawImage(m, 0, 0, w, h); return e.getImageData(0, 0, w, h); }, d = data(p), e = data(q);
  g.drawImage(p, 0, i * h, w, h); g.drawImage(q, w, i * h, w, h);
  for (let j = 0; j < d.data.length; j += 4) { const k = Math.min(255, 4 * Math.max(Math.abs(d.data[j] - e.data[j]), Math.abs(d.data[j + 1] - e.data[j + 1]), Math.abs(d.data[j + 2] - e.data[j + 2]))); d.data[j] = d.data[j + 1] = d.data[j + 2] = k; }
  g.putImageData(d, w * 2, i * h); g.fillStyle = 'yellow'; g.font = '20px sans-serif'; g.fillText(n, 8, i * h + 22);
}
fs.writeFileSync(out, c.toBuffer('image/jpeg', 90));
