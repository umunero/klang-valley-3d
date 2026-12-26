// node grid.mjs <out> <columns> <width of one> <picture ...>: puts pictures side by side, with their names
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
const need = createRequire(path.join(process.cwd(), 'package.json')), { createCanvas, loadImage } = need('@napi-rs/canvas');
const [, , out, cols, wide, ...files] = process.argv, C = +cols, W = +wide, list = await Promise.all(files.map((f) => loadImage(f)));
const H = Math.round((W * list[0].height) / list[0].width), c = createCanvas(C * W, Math.ceil(list.length / C) * H), g = c.getContext('2d');
list.forEach((im, i) => { const x = (i % C) * W, y = Math.floor(i / C) * H; g.drawImage(im, x, y, W, H); g.fillStyle = '#ff0'; g.font = '22px sans-serif'; g.fillText(path.basename(files[i]).replace(/\.\w+$/, ''), x + 6, y + 24); });
fs.writeFileSync(out, c.toBuffer('image/jpeg', 88));
