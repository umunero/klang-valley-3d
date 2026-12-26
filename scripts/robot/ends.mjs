// node ends.mjs out.jpg name name ...: of every walk of lead.mjs the four pictures around the change between the street and the station. A name that ends with "in" is a way in.
import fs from 'node:fs';
import { createCanvas, loadImage } from '@napi-rs/canvas';
const [out, ...walks] = process.argv.slice(2), W = 640, H = 360, rows = [];
for (const walk of walks) {
  const names = fs.readdirSync(`shots/${walk}`).filter((n) => n.endsWith('.jpg') && !n.startsWith('99')).sort(), inside = [...names.keys()].filter((i) => !names[i].includes('street'));
  const from = Math.max(0, walk.endsWith('in') ? inside[0] - 1 : inside.at(-1) - 2);
  rows.push(names.slice(from, from + 4).map((n) => [walk, n]));
}
const c = createCanvas(4 * W, rows.length * (H + 20)), g = c.getContext('2d');
g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = '14px sans-serif';
for (const [r, row] of rows.entries()) for (const [k, [walk, n]] of row.entries()) {
  g.drawImage(await loadImage(`shots/${walk}/${n}`), k * W, r * (H + 20) + 20, W, H);
  g.fillText(`${walk}  ${n}`, k * W + 4, r * (H + 20) + 15);
}
fs.writeFileSync(out, c.toBuffer('image/jpeg', 88));
console.log(out, c.width, c.height);
