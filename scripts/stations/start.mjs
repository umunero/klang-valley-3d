// All stations with their looks, in a world without a map: what the checks in this folder begin with.
// The words after the name of a check: <folder of the game> <part> <of how many> [code ...]. PLAIN=1 takes the simple city of weak devices.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root = path.resolve(process.argv[2]), part = +process.argv[3], of = +process.argv[4], only = process.argv.slice(5), load = (f) => import(pathToFileURL(path.join(root, f)));
const { know, knowLine } = await load('src/stations/index.js');
for (const f of fs.readdirSync(path.join(root, 'src/stations'))) if (f.endsWith('.js') && !['index.js', 'parts.js', 'boards.js', 'hall.js'].includes(f)) know((await load(`src/stations/${f}`)).default);
for (const f of fs.readdirSync(path.join(root, 'src/stations/lines'))) if (f.endsWith('.js') && f !== 'parts.js') knowLine((await load(`src/stations/lines/${f}`)).default);
const { terrain } = await load('tests/built.js'), { Network } = await load('src/transit/network.js'), { Stations } = await load('src/transit/stations.js'), { Solids } = await load('src/world/solids.js'), { familyOf } = await load('src/transit/cars.js');
const { createRequire } = await import('node:module'), need = createRequire(path.join(root, 'package.json')), THREE = await import(pathToFileURL(need.resolve('three').replace(/three\.cjs$/, 'three.module.js'))), zlib = (await import('node:zlib')).default;
const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, 'public/data/transit.bin')))));
for (const l of network.lines) l.family = familyOf(l.id);
const world = { terrain, tiles: new Map(), holes: new Map(), cuts: new Map(), surface: new THREE.Group(), group: new THREE.Group(), finished() {}, keepClear() {}, underground: false, chores: { add(work, { done }) { for (const _ of work); done(); return { over: true, done }; }, finish(job) { job.done(); }, cancel() {} } };
world.solids = new Solids(world);
const stations = new Stations(network, world, { keepClear() {} }, { plain: process.env.PLAIN === '1', shadows: false, shells: 100, halls: 100 });
export { stations, part, of, only, terrain, world, root, network };
