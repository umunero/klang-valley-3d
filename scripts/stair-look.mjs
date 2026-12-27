// The avatar on a real flight of stairs in the game, seen from the side at several moments of the step (issue 42: does the thigh show
// at the hem of the shirt?). One sheet, going up and going down.
//   node scripts/stair-look.mjs [KJ14] [out.jpg] [--level=lowest]

import fs from 'node:fs';
import path from 'node:path';
import { openGame } from './lib/hidden.mjs';

const words = process.argv.slice(2), level = words.find((w) => w.startsWith('--level='))?.slice(8);
const [code = 'KJ14', out = 'check-results/avatar/stairs.jpg'] = words.filter((w) => !w.startsWith('--'));

async function begin({ code }) {
  const { game } = window, { input, stations, tracks, landmarks, world } = game;
  game.ui.intro.begin();
  game.still = true;
  Object.assign(game.pace, { draw: 0, work: 0 });
  game.adapt();
  game.time = 11 * 60;
  input.free = true;
  input.holds = input.hit = () => false;
  const s = stations.list.find((x) => Object.values(x.st.codes).includes(code)), { x, z } = s.st;
  for (let i = 0; i < 400 && !(i > 3 && !world.waiting && s.inner?.ready); i++) {
    for (let k = 0; k < 10; k++) {
      for (const part of [world, tracks, stations, landmarks]) part.update(x, z);
      stations.need(s);
      world.chores.run(20);
    }
    await new Promise((r) => setTimeout(r, 0));
  }
  for (let i = 0; i < 40 && !s.own?.dress; i++) await new Promise((r) => setTimeout(r, 50));
  await s.own?.dress;
  const parts = s.rooms?.parts ?? [];
  return parts.filter((p) => p.foot !== undefined).map((p, i) => ({ i, id: p.id, along: p.along, foot: p.foot, head: p.head, y: p.y, y2: p.y2 }));
}

// up: climb or go down. moments: how many pictures, gap: pictures of the game between two of them.
async function climb({ code, i, up, moments, gap, quality }) {
  const { game } = window, { player, stations, travel, world, follow, renderer, input, camera } = game;
  const s = stations.list.find((x) => Object.values(x.st.codes).includes(code)), { st } = s, part = s.rooms.parts.filter((p) => p.foot !== undefined)[i];
  const u = part.along === 'u', mid = u ? (part.v0 + part.v1) / 2 : (part.u0 + part.u1) / 2;
  const place = (a, b) => [st.x + st.tx * a - st.tz * b, st.z + st.tz * a + st.tx * b];
  const at = (along) => (u ? place(along, mid) : place(mid, along));
  const [from, to] = up ? [part.foot, part.head] : [part.head, part.foot], h = up ? part.y : part.y2, way = Math.sign(to - from);
  const [x, z] = at(from + way * 0.3), [tx, tz] = at(to), dx = tx - x, dz = tz - z, len = Math.hypot(dx, dz), ax = dx / len, az = dz / len;
  world.underground = false;
  travel.room = null;
  travel.inside = 0;
  player.place(x, h + (up ? 0 : 0.05), z, Math.atan2(dz, dx));
  follow.yaw = Math.atan2(-dx, -dz);
  follow.first = false;
  input.move = () => ({ x: 0, y: 0 });
  for (let k = 0; k < 20; k++) game.update(1 / 30), world.chores.run(20);
  input.move = () => ({ x: 0, y: 1 });
  for (let k = 0; k < 60; k++) game.update(1 / 30), world.chores.run(5);
  const pictures = [], { info } = renderer;
  for (let m = 0; m < moments; m++) {
    for (let k = 0; k < gap; k++) game.update(1 / 60), world.chores.run(5);
    // from the side, at the height of the hips, a little ahead of him; then the same moment from behind and to the side
    // (the same side of the stairs going up and down: there is no wall in the way)
    for (const [side, back, view, name] of [[1.7, -0.1, 45, 'side'], [1.5, 0.25, 19, 'hips']]) {
      const k = up ? side : -side, tall = name === 'hips' ? 0.62 : 0.68;
      camera.position.set(player.x - az * k - ax * back, player.y + tall + 0.17, player.z + ax * k - az * back);
      camera.lookAt(player.x, player.y + tall, player.z);
      const fov = camera.fov;
      camera.fov = view;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      for (let k = 0; k < 2; k++) info.reset(), game.gone = 0.3, game.render();
      pictures.push({ name: `${up ? 'up' : 'down'} ${m + 1} ${name}, ${(player.y - h).toFixed(2)} m`, picture: renderer.domElement.toDataURL('image/jpeg', quality) });
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }
  return pictures;
}

async function sheet({ pictures, columns, w, h }) {
  const canvas = Object.assign(document.createElement('canvas'), { width: columns * w, height: Math.ceil(pictures.length / columns) * h }), brush = canvas.getContext('2d');
  brush.font = '600 14px sans-serif';
  for (const [i, { name, picture }] of pictures.entries()) {
    const x = (i % columns) * w, y = Math.floor(i / columns) * h, image = Object.assign(new Image(), { src: picture });
    await image.decode();
    brush.drawImage(image, x, y, w - 3, h - 3);
    brush.fillStyle = '#000';
    brush.fillRect(x, y, brush.measureText(name).width + 12, 20);
    brush.fillStyle = '#fff';
    brush.fillText(name, x + 6, y + 15);
  }
  return canvas.toDataURL('image/jpeg', 0.9);
}

const w = 420, h = 480;
const page = await openGame({ level, w, h });
try {
  const flights = await page.run(begin, { code });
  console.log(flights);
  if (!flights.length) throw new Error(`${code} has no stairs`);
  // the longest flight
  const i = flights.map((f) => Math.abs(f.head - f.foot)).reduce((best, l, k, all) => (l > all[best] ? k : best), 0);
  const pictures = [];
  for (const up of [true, false]) pictures.push(...(await page.run(climb, { code, i, up, moments: 6, gap: 5, quality: 0.9 })));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from((await page.run(sheet, { pictures, columns: 4, w, h })).split(',')[1], 'base64'));
  console.log(out, page.problems.size ? [...page.problems].join('\n') : 'No errors.');
} finally {
  await page.close();
}
process.exit(0);
