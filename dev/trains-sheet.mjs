// Puts pictures of the studio of trains side by side on one sheet, with a title and a line of text under each.
//   node dev/trains-sheet.mjs out.jpg --cols 4 --width 1600 --title "Putrajaya Line" a.jpg=before b.jpg=after ...
// A tile with the text "-" is left empty. --rows-labels "a,b" writes a word at the left of every row.

import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, loadImage } from '@napi-rs/canvas';

const args = process.argv.slice(2), out = args.shift(), tiles = [];
const opt = { cols: 4, width: 1600, title: '', rows: '' };
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i];
  else tiles.push(args[i]);
}
const cols = +opt.cols, width = +opt.width, rowNames = opt.rows ? opt.rows.split(',') : [];
const side = rowNames.length ? 90 : 0, gap = 8, tile = Math.floor((width - side - gap * (cols + 1)) / cols);
const images = await Promise.all(tiles.map(async (t) => { const [file, ...text] = t.split('='); return { text: text.join('='), img: file === '-' ? null : await loadImage(fs.readFileSync(file)) }; }));
const ratio = images.find((i) => i.img)?.img ? images.find((i) => i.img).img.height / images.find((i) => i.img).img.width : 0.625;
const th = Math.round(tile * ratio), cell = th + 26, rows = Math.ceil(images.length / cols), head = opt.title ? 44 : gap;
const canvas = createCanvas(width, head + rows * (cell + gap) + gap), ctx = canvas.getContext('2d');
ctx.fillStyle = '#17181a';
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.fillStyle = '#f0f0f0';
ctx.font = 'bold 26px sans-serif';
if (opt.title) ctx.fillText(opt.title, gap + 4, 32);
ctx.font = '15px sans-serif';
images.forEach(({ img, text }, i) => {
  const x = side + gap + (i % cols) * (tile + gap), y = head + Math.floor(i / cols) * (cell + gap);
  if (img) ctx.drawImage(img, x, y, tile, th);
  ctx.fillStyle = '#c9cdd1';
  ctx.fillText(text, x + 2, y + th + 18);
  if (i % cols === 0 && rowNames[Math.floor(i / cols)]) { ctx.save(); ctx.fillStyle = '#f0f0f0'; ctx.font = 'bold 18px sans-serif'; ctx.fillText(rowNames[Math.floor(i / cols)], 8, y + th / 2); ctx.restore(); }
});
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, canvas.toBuffer('image/jpeg', 86));
console.log(`${out}: ${canvas.width} x ${canvas.height}, ${Math.round(fs.statSync(out).size / 1024)} KB`);
