// The newer trains of Kelana Jaya and KLIA Transit at a platform in the real game, by day and at night, on one sheet each:
//
//   node scripts/look-train.mjs                    → check-results/train-<name>.jpg
//   node scripts/look-train.mjs --level=lowest
//
// Which train of a line is of which kind: kindOf() in src/transit/cars.js.

import fs from 'node:fs';
import { openGame } from './lib/hidden.mjs';

const level = process.argv.find((w) => w.startsWith('--level='))?.slice(8) ?? 'medium';
const VIEWS = [['KJ300', 'KJ', 'KJ16'], ['KTE', 'KT', 'KT4']].flatMap(([name, id, code]) => [['day', 15], ['night', 21]].map(([when, hour]) => ({ name: `${name}-${when}`, id, code, hour })));

// Runs in the page.
async function shot({ id, code, hour }) {
  const { game } = window, { input, stations, tracks, landmarks, world, network, travel, player, camera, trains, renderer } = game;
  game.ui.intro.begin();
  game.still = true;
  Object.assign(game.pace, { draw: 0, work: 0 });
  game.adapt();
  game.time = hour * 60;
  input.free = true;
  input.move = () => ({ x: 0, y: 0 });
  input.holds = input.hit = () => false;
  const line = network.lines.find((l) => l.id === id), s = stations.list.find((x) => Object.values(x.st.codes).includes(code));
  for (let i = 0; i < 400 && !(i > 3 && !world.waiting && s.inner?.ready); i++) {
    for (let k = 0; k < 10; k++) {
      for (const part of [world, tracks, stations, landmarks]) part.update(s.st.x, s.st.z);
      stations.need(s);
      world.chores.run(20);
    }
    await new Promise((r) => setTimeout(r, 0));
  }
  await s.own?.dress;
  // A moment when a train of the newer kind (every second one) stands here with open doors.
  let t = null;
  for (let clock = 8 * 3600; !t && clock < 14 * 3600; clock += 4) {
    network.clock = clock;
    for (let k = 1; k < line.count && !t; k += 2) {
      const at = network.train(line, k, {});
      if (at.stop?.station === s.st && at.doors > 0.99) t = at;
    }
  }
  if (!t) return null;
  const clock = network.clock, q = trains.car(line, t, line.cars - 1, {}), side = t.stop.side, out = line.width / 2 + 1.55, half = line.carLen / 2;
  const at = (lx, lz) => [q.x + q.c * lx - q.s * lz, q.z + q.s * lx + q.c * lz];
  world.underground = false;
  travel.room = null;
  travel.inside = 0;
  player.place(...(([x, z]) => [x, q.y + 1.05, z])(at(half - 9, side * out)), q.turn);
  for (let k = 0; k < 20; k++) {
    game.update(1 / 30);
    world.chores.run(20);
  }
  const [ex, ez] = at(half + 3, side * out), [tx, tz] = at(half - 3.5, 0);
  camera.position.set(ex, q.y + 2.7, ez);
  camera.rotation.set(Math.atan2(-0.55, Math.hypot(tx - ex, tz - ez)), Math.atan2(ex - tx, ez - tz), 0, 'YXZ');
  camera.fov = 62;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  player.visible = false;
  for (let k = 0; k < 4; k++) {
    network.clock = clock;
    trains.update(camera);
    game.gone = 0.3;
    game.render();
  }
  return renderer.domElement.toDataURL('image/jpeg', 0.9);
}

fs.mkdirSync('check-results', { recursive: true });
const page = await openGame({ level, w: 800, h: 500 });
try {
  for (const view of VIEWS) {
    const picture = await page.run(shot, view), file = `check-results/train-${view.name}.jpg`;
    if (picture) fs.writeFileSync(file, Buffer.from(picture.split(',')[1], 'base64'));
    console.log(picture ? file : `${view.name}: no train stood at ${view.code}`);
  }
  console.log(page.problems.size ? `PROBLEMS:\n${[...page.problems].join('\n')}` : 'No errors.');
} finally {
  await page.close();
}
process.exit(0);
