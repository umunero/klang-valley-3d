// node crop.mjs out.jpg scale file:x,y,w,h ...: the same piece of old, new and difference side by side, larger.
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs';
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
const [out, scale, ...jobs] = process.argv.slice(2), k = +scale, rows = [];
for (const j of jobs) { const at = j.lastIndexOf(':'), [x, y, w, h] = j.slice(at + 1).split(',').map(Number); rows.push({ img: await loadImage(j.slice(0, at)), x, y, w, h }); }
const c = createCanvas(Math.max(...rows.map((r) => r.w * k * 3 + 20)), rows.reduce((t, r) => t + r.h * k + 10, 0)), g = c.getContext('2d'); g.fillStyle = '#c0c'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false;
let top = 0; for (const { img, x, y, w, h } of rows) { const W = img.width / 3; for (let i = 0; i < 3; i++) g.drawImage(img, i * W + x, y, w, h, i * (w * k + 10), top, w * k, h * k); top += h * k + 10; }
writeFileSync(out, c.toBuffer('image/jpeg', 90));
