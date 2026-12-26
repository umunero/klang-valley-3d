// node wallrgb.mjs <folder> <views.json> <view ...>: the colour of the red wall at points: rows = metres below the stairs, columns = along the wall
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const { createCanvas, loadImage } = createRequire(path.join(process.cwd(), 'package.json'))('@napi-rs/canvas'), at = (p) => import(pathToFileURL(`${process.cwd()}/${p}`).href);
const { under } = await at('src/stations/bukitbintang/pintuc.js'), { FLOORS, RED } = await at('src/stations/bukitbintang/plan.js');
const [, , folder, file, ...names] = process.argv, views = JSON.parse(fs.readFileSync(file, 'utf8'));
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const us = (process.env.US ?? '15,16,17,18,18.6,19.2,19.8,20.2').split(',').map(Number), ds = (process.env.DS ?? '0.1,0.35,0.6,0.9,1.4,1.8,2.2,2.6,3').split(',').map(Number);
for (const name of names) {
  const { eye, at: to, fov } = views[name], im = await loadImage(`${folder}/${name}.jpg`), c = createCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const z = unit(sub(to, eye)), x = unit(cross(z, [0, 1, 0])), y = cross(x, z), f = im.height / 2 / Math.tan((fov * Math.PI) / 360);
  console.log(name.padEnd(8), us.map((u) => String(u).padStart(13)).join(''));
  for (const d of ds) console.log(`${d} m`.padEnd(8), us.map((u) => {
    const q = sub([u, FLOORS.hall + Math.min(under(u), 3.5) - d, RED + 0.05], eye), w = dot(q, z), X = Math.round(im.width / 2 + (f * dot(q, x)) / w), Y = Math.round(im.height / 2 - (f * dot(q, y)) / w);
    if (w < 0.3 || X < 4 || Y < 4 || X > im.width - 5 || Y > im.height - 5) return ' '.repeat(12) + '-';
    const px = g.getImageData(X - 2, Y - 2, 5, 5).data, s = [0, 1, 2].map((k) => { const l = []; for (let i = k; i < px.length; i += 4) l.push(px[i]); return l.sort((a, b) => a - b)[12]; });
    return s.join(',').padStart(13);
  }).join(''));
}
