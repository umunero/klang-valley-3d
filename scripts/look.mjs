// Takes pictures inside a station, in the real game, and puts them on one sheet. For looking at a change before and after it.
//
//   npm run look -- scripts/views/bukitbintang.json          all pictures of this list
//   npm run look -- scripts/views/bukitbintang.json pintu    only those with "pintu" in the name
//   … --out=check-results/before.jpg --level=lowest --hour=23 --size=900x560 --columns=2 --edges=rough
//
// A list names the station and the places: { "code": "KG18A", "views": [["name", floor, u, v, to u, to v, height], …] }.
// Somebody stands at u (along the platforms) and v (across them) on the floor that lies so many metres over the lower rails, and looks
// at a point over the same floor. Raised stations and the ways on foot between two stations work too: there floors can lie below the rails.
// For every picture it says in which room that is, and what the graphics chip has to do.
//
// Where the processor draws (in the cloud), a wall can come through another wall in front of it, as a thin line of dots at its edge. That is a fault of
// the program that draws there, when it smooths the edges. It is not in the game: with --edges=rough the line is gone.

import fs from 'node:fs';
import path from 'node:path';
import { openGame } from './lib/hidden.mjs';

const words = process.argv.slice(2), options = Object.fromEntries(words.filter((w) => w.startsWith('--')).map((w) => w.slice(2).split('=')));
const [list, wish = ''] = words.filter((w) => !w.startsWith('--'));
if (!list || !fs.existsSync(list)) {
  const there = fs.existsSync('scripts/views') ? fs.readdirSync('scripts/views') : [];
  console.error(`Which list? ${there.length ? `There are: ${there.map((f) => `scripts/views/${f}`).join(', ')}` : 'There is none in scripts/views yet. How to write one stands at the top of scripts/look.mjs.'}`);
  process.exit(1);
}
const { code, views: all } = JSON.parse(fs.readFileSync(list, 'utf8'));
const views = all.map(([name, ...at], i) => [`${i + 1} ${name}`, ...at]).filter(([name]) => name.toLowerCase().includes(wish.toLowerCase()));
const [w, h] = (options.size ?? '620x388').split('x').map(Number), out = options.out ?? 'check-results/look.jpg';

// Runs in the page.
async function begin({ code, hour, rough }) {
  const { game } = window, { input, stations, tracks, landmarks, world, picture } = game;
  game.ui.intro.begin();
  game.still = true; // from here on nothing moves by itself
  Object.assign(game.pace, { draw: 0, work: 0 }); // as sharp and as complete as this level can be, however slow this computer is
  game.adapt();
  if (rough) picture.set({ samples: 0, glow: picture.glow, corners: picture.corners });
  game.time = hour * 60;
  input.free = true;
  input.move = () => ({ x: 0, y: 0 });
  input.holds = input.hit = () => false;
  const s = stations.list.find((x) => Object.values(x.st.codes).includes(code)), { x, z } = s.st;
  await stations.late?.near(x, z, 60000); // the places around, see src/transit/late.js
  for (let i = 0; i < 400 && !(i > 3 && !world.waiting && s.inner?.ready); i++) {
    for (let k = 0; k < 10; k++) {
      for (const part of [world, tracks, stations, landmarks]) part.update(x, z);
      stations.need(s);
      world.chores.run(20);
    }
    await new Promise((r) => setTimeout(r, 0));
  }
  // How much of the sky each map tile sees is worked out for one tile a picture. Without this the first pictures have black shade.
  while (world.light?.todo.length) world.light.look(world.light.todo.shift());
  for (let i = 0; i < 40 && !s.own?.dress; i++) await new Promise((r) => setTimeout(r, 50));
  await s.own?.dress; // signs, mirrors and other things of its own come a little later
}

async function take({ code, view: [name, up, u, v, tu, tv, th = 1.6], quality }) {
  const { game } = window, { player, stations, travel, world, follow, renderer } = game;
  const s = stations.list.find((x) => Object.values(x.st.codes).includes(code)), { st } = s;
  const place = (a, b) => [st.x + st.tx * a - st.tz * b, st.z + st.tz * a + st.tx * b];
  const y = st.y + up, [x, z] = place(u, v), [tx, tz] = place(tu, tv);
  const below = s.kind === 'under'; // a raised station stands in the city, with the city round it
  world.underground = below;
  travel.room = below ? s : null;
  travel.inside = below ? 1 : 0;
  player.place(x, y, z, Math.atan2(tz - z, tx - x));
  for (let k = 0; k < 24; k++) {
    const dx = tx - player.x, dz = tz - player.z;
    follow.yaw = Math.atan2(-dx, -dz);
    follow.pitch = Math.atan2(th - 1.6, Math.hypot(dx, dz) || 1);
    follow.first = true;
    game.update(1 / 30);
    world.chores.run(20);
    if (k === 23 && game.buses.missing(x, z)) { k--; await new Promise((r) => setTimeout(r, 20)); } // a helper makes the buses at the platforms
  }
  const { info } = renderer;
  info.autoReset = false; // one picture is drawn in several rounds, count them all
  for (let k = 0; k < 4; k++) {
    info.reset();
    game.gone = 0.3; // the eyes get used to the light
    game.render();
  }
  const { calls, triangles } = info.render, moved = Math.hypot(player.x - x, player.z - z), room = travel.foot.part?.id ?? 'NO ROOM';
  const pushed = moved > 0.6 || Math.abs(player.y - y) > 0.3 ? `, PUSHED AWAY ${moved.toFixed(1)} m, ${(player.y - y).toFixed(1)} m up` : '';
  return { picture: renderer.domElement.toDataURL('image/jpeg', quality), says: `${name}: ${room}${pushed}, ${calls} calls, ${Math.round(triangles / 1000)} thousand triangles` };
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

const from = Date.now(), seconds = () => ((Date.now() - from) / 1000).toFixed(0);
const page = await openGame({ level: options.level, w, h });
try {
  await page.run(begin, { code, hour: +(options.hour ?? 11), rough: options.edges === 'rough' });
  console.log(`The station is ready after ${seconds()} s${page.software ? ', drawn by the processor' : ''}.`);
  const pictures = [];
  for (const view of views) {
    const { picture, says } = await page.run(take, { code, view, quality: 0.9 });
    pictures.push({ name: view[0], picture });
    console.log(says);
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from((await page.run(sheet, { pictures, columns: +(options.columns ?? 3), w, h })).split(',')[1], 'base64'));
  console.log(`${pictures.length} pictures in ${out} after ${seconds()} s. ${page.problems.size ? `PROBLEMS:\n${[...page.problems].join('\n')}` : 'No errors.'}`);
} finally {
  await page.close();
}
process.exit(0);
