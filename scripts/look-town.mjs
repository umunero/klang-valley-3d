// Takes pictures in the city, anywhere on the map, and puts them on one sheet. For looking at a change before and after it.
// Like scripts/look.mjs, which takes its pictures inside a station.
//
//   node scripts/look-town.mjs scripts/views/issue49-town.json --out=check-results/town.jpg --level=lowest --hour=23
//
// A list: { "views": [["name", x, z, to x, to z, height looked at, height of the eyes], …] }, in metres of the map.

import fs from 'node:fs';
import path from 'node:path';
import { openGame } from './lib/hidden.mjs';

const words = process.argv.slice(2), options = Object.fromEntries(words.filter((w) => w.startsWith('--')).map((w) => w.slice(2).split('=')));
const [list, wish = ''] = words.filter((w) => !w.startsWith('--'));
const views = JSON.parse(fs.readFileSync(list, 'utf8')).views.filter(([name]) => name.toLowerCase().includes(wish.toLowerCase()));
const [w, h] = (options.size ?? '620x388').split('x').map(Number), out = options.out ?? 'check-results/town.jpg';

// Runs in the page.
async function begin({ hour }) {
  const { game } = window, { input } = game;
  game.ui.intro.begin();
  game.still = true;
  Object.assign(game.pace, { draw: 0, work: 0 });
  game.adapt();
  game.time = hour * 60;
  input.free = true;
  input.move = () => ({ x: 0, y: 0 });
  input.holds = input.hit = () => false;
}

async function take({ view: [name, x, z, tx, tz, th = 6, eye = 1.6] }) {
  const { game } = window, { player, stations, tracks, landmarks, world, follow, travel } = game;
  world.underground = false;
  travel.room = null;
  travel.inside = 0;
  await stations.late.near(x, z, 60000); // the places around, see src/transit/late.js
  for (let i = 0; i < 600 && !(i > 3 && !world.waiting); i++) {
    for (let k = 0; k < 10; k++) {
      for (const part of [world, tracks, stations, landmarks]) part.update(x, z);
      world.chores.run(20);
    }
    await new Promise((r) => setTimeout(r, 0));
  }
  while (game.buses.missing(x, z)) { // a helper makes the buses at the platforms
    game.buses.update(x, world.terrain.at(x, z), z);
    await new Promise((r) => setTimeout(r, 20));
  }
  while (world.light?.todo.length) world.light.look(world.light.todo.shift()); // else the places around are too dark on the first pictures
  player.place(x, world.terrain.at(x, z) + eye - 1.6, z, Math.atan2(tz - z, tx - x));
  for (let k = 0; k < 24; k++) {
    const dx = tx - player.x, dz = tz - player.z;
    follow.yaw = Math.atan2(-dx, -dz);
    follow.pitch = Math.atan2(th - eye, Math.hypot(dx, dz) || 1);
    follow.first = true;
    game.update(1 / 30);
    world.chores.run(20);
  }
  for (let k = 0; k < 4; k++) {
    game.gone = 0.3;
    game.render();
  }
  return { picture: game.renderer.domElement.toDataURL('image/jpeg', 0.9), says: `${name}: at ${Math.round(player.x)}, ${Math.round(player.z)}` };
}

async function sheet({ pictures, columns, w, h }) {
  const canvas = Object.assign(document.createElement('canvas'), { width: columns * w, height: Math.ceil(pictures.length / columns) * h }), brush = canvas.getContext('2d');
  brush.font = '600 17px sans-serif';
  for (const [i, { name, picture }] of pictures.entries()) {
    const x = (i % columns) * w, y = Math.floor(i / columns) * h, image = Object.assign(new Image(), { src: picture });
    await image.decode();
    brush.drawImage(image, x, y, w - 4, h - 4);
    brush.fillStyle = 'rgba(0,0,0,0.7)';
    brush.fillRect(x, y, brush.measureText(name).width + 14, 26);
    brush.fillStyle = '#fff';
    brush.fillText(name, x + 7, y + 19);
  }
  return canvas.toDataURL('image/jpeg', 0.86);
}

const page = await openGame({ level: options.level, w, h });
try {
  await page.run(begin, { hour: +(options.hour ?? 11) });
  const pictures = [];
  for (const view of views) {
    const { picture, says } = await page.run(take, { view });
    pictures.push({ name: view[0], picture });
    console.log(says);
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from((await page.run(sheet, { pictures, columns: +(options.columns ?? 3), w, h })).split(',')[1], 'base64'));
  console.log(`${pictures.length} pictures in ${out}. ${page.problems.size ? `PROBLEMS:\n${[...page.problems].join('\n')}` : 'No errors.'}`);
} finally {
  await page.close();
}
process.exit(0);
