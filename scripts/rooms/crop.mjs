// node crop.mjs <picture> <out> x0 y0 x1 y1 [scale]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const need = createRequire(path.join(process.cwd(), 'package.json')), { createCanvas, loadImage } = need('@napi-rs/canvas');
const [, , file, out, ...n] = process.argv, [x0, y0, x1, y1, k = 1] = n.map(Number), img = await loadImage(file), c = createCanvas((x1 - x0) * k, (y1 - y0) * k), g = c.getContext('2d');
g.imageSmoothingQuality = 'high';
g.drawImage(img, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
fs.writeFileSync(out, c.toBuffer('image/jpeg', 92));
