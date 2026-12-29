// Takes pictures of a bus, a van or a taxi of public transport (src/transit/road/) from all sides and puts them on one sheet.
//
//   npm run look:vehicle -- higer                     fifteen pictures: day and night, all sides, the simpler forms of further away
//   npm run look:vehicle -- higer front rear          only those with "front" or "rear" in the name
//   npm run look:vehicle -- taxis/innova              loads only src/transit/road/taxis.js: while one works on one file, a fault in another one does not matter
//   … --out=check-results/before.jpg --size=640x400 --columns=3
//   … --photo=<file.json>                             the model seen like a real photo, both side by side and one over the other
//   … --from=9,1.7,5 --to=4,1.4,0 --fov=40 --hour=20 --lod=1     one picture from any place (metres, x ahead, y up, z to the right)
//
// The file for a photo holds { photo, from, to, up, fov, w, h }: where its camera stood. The photo stays outside of the repository.

import fs from 'node:fs';
import path from 'node:path';
import { openPage } from './lib/hidden.mjs';

const words = process.argv.slice(2), options = Object.fromEntries(words.filter((w) => w.startsWith('--')).map((w) => { const [k, ...v] = w.slice(2).split('='); return [k, v.join('=')]; }));
const [which, ...wishes] = words.filter((w) => !w.startsWith('--')), [file, id] = which.includes('/') ? which.split('/') : ['', which];
const out = options.out ?? `check-results/vehicles/${id}.jpg`, numbers = (text) => text.split(',').map(Number);
const photo = options.photo && JSON.parse(fs.readFileSync(options.photo, 'utf8'));
const [w, h] = photo ? [photo.w, photo.h] : (options.size ?? '640x400').split('x').map(Number);

// Where the camera stands for every picture; what it looks at and its lens follow from the size of the vehicle.
const VIEWS = ({ length: l, height: y, width: z }) => {
  const big = Math.max(l, y * 2.6), ahead = l / 2 + big * 0.42, aside = z / 2 + big * 0.4, night = { hours: 21, lights: 1 }, views = {
    'front left': { from: [ahead, 1.7, -aside] },
    'front right': { from: [ahead, 1.7, aside] },
    'rear left': { from: [-ahead, 2.6, -aside], brake: 1 },
    'side left': { from: [0, y / 2, -big * 9] },
    'side right': { from: [0, y / 2, big * 9] },
    'rear right': { from: [-ahead, 1.7, aside] },
    front: { from: [l / 2 + 26, y / 2, 0] },
    rear: { from: [-l / 2 - 26, y / 2, 0] },
    near: { from: [l / 2 + 2.2, 1.6, -z / 2 - 2.4], to: [l / 2 - 1.2, y * 0.45, -0.2], fov: 62 },
    'night front': { from: [ahead, 1.7, -aside], ...night },
    'night rear': { from: [-ahead, 2, aside], ...night, brake: 1, signal: 1 },
    'from above': { from: [ahead * 0.9, y + big * 0.5, aside * 0.8] },
    'middle form': { from: [ahead, 1.7, -aside], lod: 1 },
    'far form': { from: [ahead, 1.7, -aside], lod: 2 },
    'far form rear': { from: [-ahead, 1.7, aside], lod: 2 },
  };
  return Object.entries(views).map(([name, v]) => [name, v.to ? v : { ...v, ...fitting(v.from, [l, y, z]) }]);
};
// Turns the camera and chooses its lens so that the whole vehicle just fills the picture.
function fitting(from, [l, y, z]) {
  const norm = (a) => { const n = Math.hypot(...a); return a.map((v) => v / n); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [(i & 1 ? l : -l) / 2, i & 2 ? y : 0, (i & 4 ? z : -z) / 2].map((v, k) => v - from[k]));
  let f = norm(from.map((v, k) => [0, y / 2, 0][k] - v)), high = 1;
  for (let i = 0; i < 6; i++) {
    const r = norm(cross(f, [0, 1, 0])), u = cross(r, f), at = corners.map((c) => [dot(c, r) / dot(c, f), dot(c, u) / dot(c, f)]);
    const [a, b, c, d] = [Math.min(...at.map((p) => p[0])), Math.max(...at.map((p) => p[0])), Math.min(...at.map((p) => p[1])), Math.max(...at.map((p) => p[1]))];
    high = Math.max((b - a) * (h / w), d - c) / 2;
    f = norm(f.map((v, k) => v + (r[k] * (a + b)) / 2 + (u[k] * (c + d)) / 2));
  }
  return { to: from.map((v, k) => v + f[k] * 10), fov: ((2 * Math.atan(high * 1.1)) / Math.PI) * 180 };
}

// Runs in the page.
async function take({ id, view: { from, to, fov, hours = 15, lod = 0, up, ...state }, color }) {
  const { test } = window;
  test.set([{ model: id, x: 0, z: 0, ...(color === undefined ? {} : { color }), ...state }]);
  const { triangles } = await test.look({ from, to, fov, hours, lod, up });
  return { picture: document.querySelector('canvas').toDataURL('image/jpeg', 0.92), triangles };
}

async function sheet({ pictures, columns, w, h }) {
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.min(columns, pictures.length) * w, height: Math.ceil(pictures.length / columns) * h }), brush = canvas.getContext('2d');
  brush.font = '600 15px sans-serif';
  for (const [i, { name, layers }] of pictures.entries()) {
    const x = (i % columns) * w, y = Math.floor(i / columns) * h;
    for (const [k, src] of layers.entries()) {
      const image = Object.assign(new Image(), { src });
      await image.decode();
      brush.globalAlpha = k ? 0.5 : 1;
      brush.drawImage(image, x, y, w - 3, h - 3);
    }
    brush.globalAlpha = 1;
    brush.fillStyle = 'rgba(0,0,0,0.7)';
    brush.fillRect(x, y, brush.measureText(name).width + 12, 22);
    brush.fillStyle = '#fff';
    brush.fillText(name, x + 6, y + 16);
  }
  return canvas.toDataURL('image/jpeg', 0.88);
}

const page = await openPage({ address: `dev/fleet.html?road=${file}&only=${id}`, ready: () => !!window.ready, w, h });
try {
  const about = await page.run((id) => window.test.MODELS[id] && JSON.parse(JSON.stringify(window.test.MODELS[id])), id);
  if (!about) throw new Error(`There is no "${id}". There are: ${(await page.run(() => window.test.ALL)).join(', ')}`);
  const color = options.color === undefined ? undefined : Number(options.color), pictures = [];
  const shot = async (view) => page.run(take, { id, view, color });
  if (photo) {
    const real = `data:image/jpeg;base64,${fs.readFileSync(photo.photo).toString('base64')}`, { picture } = await shot({ from: photo.from, to: photo.to, up: photo.up, fov: photo.fov, hours: +(options.hour ?? 13) });
    pictures.push({ name: 'photo', layers: [real] }, { name: 'model', layers: [picture] }, { name: 'both', layers: [real, picture] });
  } else if (options.from) {
    const { picture, triangles } = await shot({ from: numbers(options.from), to: numbers(options.to ?? '0,1.4,0'), fov: +(options.fov ?? 45), hours: +(options.hour ?? 15), lod: +(options.lod ?? 0), lights: +(options.lights ?? (+(options.hour ?? 15) > 19 ? 1 : 0)) });
    pictures.push({ name: `${triangles} triangles`, layers: [picture] });
  } else {
    for (const [name, view] of VIEWS(about).filter(([name]) => !wishes.length || wishes.some((v) => name.includes(v)))) {
      const { picture, triangles } = await shot(view);
      pictures.push({ name: `${name}, ${triangles} triangles`, layers: [picture] });
    }
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from((await page.run(sheet, { pictures, columns: +(options.columns ?? (photo ? 3 : 3)), w, h })).split(',')[1], 'base64'));
  console.log(`${out}: ${pictures.map((p) => p.name).join(' | ')}. ${page.problems.size ? `PROBLEMS:\n${[...page.problems].join('\n')}` : 'No errors.'}`);
} finally {
  await page.close();
}
process.exit(0);
