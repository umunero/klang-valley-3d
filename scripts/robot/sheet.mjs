// node sheet.mjs out.jpg folder [columns] [width] [from] [to]: all pictures of a folder on one sheet, with names and mean brightness
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
const [out, dir, cols = 4, width = 420, from = 0, to = 999] = process.argv.slice(2);
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).sort().slice(+from, +to);
const images = await Promise.all(files.map((f) => loadImage(`${dir}/${f}`)));
const w = +width, h = Math.round((w * images[0].height) / images[0].width), rows = Math.ceil(files.length / cols);
const c = createCanvas(w * cols, (h + 20) * rows), g = c.getContext('2d');
g.fillStyle = '#fff';
g.fillRect(0, 0, c.width, c.height);
const small = createCanvas(64, 36), s = small.getContext('2d');
images.forEach((im, i) => {
  const x = (i % cols) * w, y = Math.floor(i / cols) * (h + 20);
  g.drawImage(im, x, y + 20, w - 4, h);
  s.drawImage(im, 0, 0, 64, 36);
  const d = s.getImageData(0, 0, 64, 36).data;
  let sum = 0;
  for (let k = 0; k < d.length; k += 4) sum += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2];
  g.fillStyle = '#000';
  g.font = '14px sans-serif';
  g.fillText(`${files[i].replace('.jpg', '')}   (${Math.round(sum / (64 * 36))})`, x + 4, y + 15);
});
fs.writeFileSync(out, c.toBuffer('image/jpeg', 82));
console.log(out, files.length, c.width, c.height);
