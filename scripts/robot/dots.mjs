// node dots.mjs file.jpg [least=40]: groups of dots that differ in a picture of cross.mjs (its third part is the difference, eight times as strong)
import { createRequire } from 'node:module';
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
const [, , file, least = '40'] = process.argv, img = await loadImage(file), w = img.width / 3, c = createCanvas(w, img.height), g = c.getContext('2d'); g.drawImage(img, -2 * w, 0);
const d = g.getImageData(0, 0, w, img.height).data, groups = [];
for (let y = 0; y < img.height; y++) for (let x = 0; x < w; x++) { if (d[(y * w + x) * 4] < +least) continue; const q = groups.find((p) => x > p.x0 - 12 && x < p.x1 + 12 && y > p.y0 - 12 && y < p.y1 + 12); if (q) { q.n++; q.x0 = Math.min(q.x0, x); q.x1 = Math.max(q.x1, x); q.y0 = Math.min(q.y0, y); q.y1 = Math.max(q.y1, y); } else groups.push({ n: 1, x0: x, x1: x, y0: y, y1: y }); }
console.log(file, groups.map((q) => `${q.n} dots ${q.x0}-${q.x1} x ${q.y0}-${q.y1}`).join(' | ') || 'nothing');
