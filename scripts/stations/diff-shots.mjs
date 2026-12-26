// How much two folders of pictures differ: node diff-shots.mjs <old> <new> <prefix>
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { createCanvas, loadImage } = createRequire(`${process.cwd()}/package.json`)('@napi-rs/canvas');
const [, , a, b, prefix] = process.argv;
for (const f of fs.readdirSync(b).filter((f) => f.startsWith(prefix) && f.endsWith('.jpg')).sort()) {
  if (!fs.existsSync(path.join(a, f))) { console.log(f, 'no old picture'); continue; }
  const px = async (d) => { const im = await loadImage(path.join(d, f)), c = createCanvas(240, 150), g = c.getContext('2d'); g.drawImage(im, 0, 0, 240, 150); return g.getImageData(0, 0, 240, 150).data; };
  const [A, B] = [await px(a), await px(b)]; let n = 0;
  for (let k = 0; k < A.length; k += 4) if (Math.abs(A[k] - B[k]) + Math.abs(A[k + 1] - B[k + 1]) + Math.abs(A[k + 2] - B[k + 2]) > 45) n++;
  console.log(f, `${(n / 360).toFixed(1)} % of the picture differs`);
}
