// The game as the checks need it: every station with its look, in just enough of a city (tests/built.js has the ground).
// root: the folder of the game, so that the checks can also look at another copy of it (--game=).

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

export async function loadGame(root) {
  const load = (f) => import(pathToFileURL(path.join(root, f)));
  const { terrain } = await load('tests/built.js'); // also gives the boards something to paint on
  const { know, knowLine } = await load('src/stations/index.js');
  // As tests/flicker.test.js does: without Vite nobody else tells the game which files there are.
  const files = (folder, not) => Promise.all(fs.readdirSync(path.join(root, folder)).filter((f) => f.endsWith('.js') && !not.includes(f)).sort().map(async (f) => (await load(`${folder}/${f}`)).default));
  (await files('src/stations', ['index.js', 'parts.js', 'boards.js', 'hall.js'])).forEach((file) => know(file));
  (await files('src/stations/lines', ['parts.js'])).forEach((file) => knowLine(file));
  const { Network } = await load('src/transit/network.js'), { Stations } = await load('src/transit/stations.js'), { Solids } = await load('src/world/solids.js'), { familyOf, outline, LOOKS } = await load('src/transit/cars.js');
  const { EXIT } = await load('shared/station.js'), { fileOf, takeTile } = await load('shared/pack.js'), { decode } = await load('src/world/tile.js');
  const THREE = await import(pathToFileURL(createRequire(path.join(root, 'package.json')).resolve('three').replace(/three\.cjs$/, 'three.module.js')));
  const data = (p) => fs.readFileSync(path.join(root, 'public/data', p));
  const transit = JSON.parse(zlib.gunzipSync(data('transit.bin')));

  // plain: the simple city of weak devices. Each call makes a new city with no station built.
  function city(plain = false) {
    const network = new Network(structuredClone(transit));
    for (const l of network.lines) l.family = familyOf(l.id);
    const world = { terrain, tiles: new Map(), holes: new Map(), cuts: new Map(), bare: new Map(), under: new Map(), surface: new THREE.Group(), group: new THREE.Group(), finished() {}, keepClear() {}, underground: false, chores: {
      add(work, { done }) { for (const _ of work); done(); return { over: true, done }; }, finish(job) { job.done(); }, cancel() {} } };
    world.solids = new Solids(world);
    const stations = new Stations(network, world, { keepClear() {} }, { plain, shadows: false, shells: 100, halls: 100 });
    return { world, stations };
  }

  // The buildings of the map, a tile of 1 km at a time.
  const there = new Set(JSON.parse(data('ground.json')).files), tiles = new Map();
  function tile(tx, tz) {
    const key = `${tx}_${tz}`;
    if (!tiles.has(key)) {
      const f = fileOf(tx, tz, there);
      tiles.set(key, f ? decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${f}.bin`), tx, tz))), tx, tz, terrain) : null);
    }
    return tiles.get(key);
  }

  return { terrain, city, tile, familyOf, outline, LOOKS, EXIT };
}
