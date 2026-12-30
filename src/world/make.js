// Builds map tiles: shapes and pictures from the map data, ready for the graphics chip. This runs in
// the background (worker.js), or in small steps on the page where that is not possible (here.js).

import { TILE } from '../../shared/geo.js';
import { AREA } from '../../shared/kinds.js';
import { LANDMARKS, replaced } from '../../shared/landmarks.js';
import { unpack } from '../load.js';
import { jamPieces } from '../roads/pieces.js';
import { buildBuildings } from './buildings.js';
import { cutOut, cutWalls } from './cut.js';
import { groundMesh, lawns, paintGround, paintHeights, paintMap } from './paint.js';
import { besideTracks, plantTrees } from './plants.js';
import { buildRoads } from './roads.js';
import { shoresOf } from './shores.js';
import { intoSquares } from './sorting.js';
import { HOLE, beyond, decode, rimOf } from './tile.js';
import { indexPavements, indexShores, indexWalls } from './walls.js';
import { findWay } from './ways.js';

// The rims of the last tiles, because a tile is a neighbour up to eight times. See rimOf.
const KEEP = 24, rims = new Map();
const HEADROOM = 2.3; // metres above the ground: what of the map is lower is cut away over stairs

const read = async ({ packed, tx, tz }, terrain) => pave(decode(await unpack(packed), tx, tz, terrain));

async function rim(pack, terrain) {
  const key = `${pack.tx}_${pack.tz}`, known = rims.get(key) ?? rimOf(await read(pack, terrain));
  rims.delete(key);
  rims.set(key, known);
  if (rims.size > KEEP) rims.delete(rims.keys().next().value);
  return known;
}

// pause: something to wait for after each tile, so that the page can go on in between.
export async function readTile(job, terrain, pause) {
  if (job.way) { // all tiles around the way
    const tiles = [];
    for (const pack of job.packs) {
      tiles.push(await read(pack, terrain));
      await pause?.();
    }
    return tiles;
  }
  const tile = await read(job, terrain), around = [];
  for (const pack of job.around ?? []) {
    await pause?.();
    around.push(await rim(pack, terrain));
  }
  tile.beyond = beyond(around, tile);
  return tile;
}

// Adds the squares around landmarks that the map lacks.
function pave(tile) {
  for (const { x, z, paved } of LANDMARKS) {
    if (!paved || Math.floor(x / TILE) !== tile.tx || Math.floor(z / TILE) !== tile.tz) continue;
    for (const ring of paved) tile.areas.push({ kind: AREA.plaza, rings: [Float32Array.from(ring.flat(), (v, i) => v - (i % 2 ? tile.oz : tile.ox))] });
  }
  return tile;
}

// Yields between its steps and returns the result.
// job.detail 2: everything, 1: simple buildings, 0: only the big ones. job.map: only a picture for the map,
// with job.paper in the light colours of the map screen.
// job.plain: for weak devices, with fewer details.
// job.way: only a way on foot, { from, to }.
// job.jam: only the lanes for the cars in the jams, on these streets.
// job.holes, job.cuts: openings in the ground, see world.js. They are cut out of its shape: see-through places in its picture have
// a soft edge, and that looks like water. job.rails: the same over tracks in a cutting. job.bare: openings only in streets, paths and pavements, the ground stays.
// job.under: where ways lie close below it.
export function* makeTile(tile, job, terrain) {
  if (job.map) return { image: paintMap(tile, job.size, job.paper) };
  if (job.way) return { way: yield* findWay(tile, job.way, terrain) };
  if (job.jam) return { jams: jamPieces(tile, job.jam, (x, z) => terrain.at(tile.ox + x, tile.oz + z)) };
  const { detail, plain } = job, place = { x: 0, z: 0, size: TILE }; // for the squares, see sorting.js
  const near = detail === 2;
  const cuts = [...(job.holes ?? []), ...(job.cuts ?? [])], gone = [...cuts, ...(job.rails ?? [])], open = [...gone, ...(job.bare ?? [])];
  const real = (list) => list.filter((b) => !replaced(b.rings[0], tile.ox, tile.oz));
  const city = { ...tile, buildings: real(tile.buildings), all: tile.buildings };
  const walls = [];
  const plan = {};
  const trees = plantTrees(tile, terrain, detail, job.trees, job.avoid, plan);
  yield;
  const ground = groundMesh(tile, terrain, gone, job.under);
  ground.uv = new Float32Array((ground.pos.length / 3) * 2);
  for (let i = 0; i < ground.uv.length / 2; i++) {
    ground.uv[i * 2] = ground.pos[i * 3] / TILE;
    ground.uv[i * 2 + 1] = ground.pos[i * 3 + 2] / TILE;
  }
  ground.squares = yield* intoSquares(ground, { place });
  const image = paintGround(tile, job.paint, detail, trees);
  for (const ring of gone) tile.areas.push({ kind: HOLE, rings: [ring] }); // no grass there
  yield;
  const buildings = buildBuildings(city, terrain, detail, near ? walls : null, plain);
  yield;
  if (buildings) buildings.squares = yield* intoSquares(buildings, { place });
  yield;
  const before = walls.length, roads = buildRoads(tile, terrain, detail, near ? walls : null, plain);
  // Over stairs nothing of the map stays that one would bump into, also not of a raised way.
  const stairs = { rings: cuts, top: (x, z) => terrain.at(tile.ox + x, tile.oz + z) + HEADROOM };
  if (stairs.rings.length && near) cutWalls(walls, before, roads.wayWalls, stairs);
  if (roads.mesh) {
    open.push(...(tile.floors ?? []));
    if (open.length) cutOut(roads.mesh, open, stairs); // no path over the stairs of a station or over the floor that it lays itself
    // First what throws shadows, then the flat streets. Weak devices draw no shadows, so there it is one list.
    const { high, idx } = roads.mesh, ends = plain || !high || high === idx.length ? [idx.length] : [high, idx.length];
    roads.mesh.squares = [];
    for (const last of ends) roads.mesh.squares.push(yield* intoSquares(roads.mesh, { first: ends[ends.indexOf(last) - 1] ?? 0, last, place }));
  }
  yield;
  const out = { ground, image, buildings, trees, roads: roads.mesh, high: paintHeights([...city.buildings, ...real(tile.beyond.buildings)], trees) };
  if (near) {
    yield;
    out.lawn = lawns(tile, trees, plan.free);
    yield;
    out.lamps = job.avoid ? besideTracks(roads.lamps, job.avoid) : roads.lamps;
    const high = (tile.crossings ?? []).flatMap(({ lamps }) => lamps.map(([x, z]) => [x - tile.ox, z - tile.oz])).filter(([x, z]) => x >= 0 && z >= 0 && x < TILE && z < TILE);
    out.glow = Float32Array.from([...high, ...(tile.lit ?? [])].flat()); // lamps that a file of src/stations sets up
    out.lifts = roads.lifts;
    out.tops = roads.tops;
    out.graph = roads.graph;
    out.walks = roads.walks;
    out.walls = indexWalls(walls);
    out.pavements = indexPavements(roads.pavements);
    out.names = tile.names;
    out.places = Float32Array.from(tile.places);
    yield;
    out.shores = indexShores(shoresOf(tile));
    yield;
    out.map = paintMap(tile, 512);
  }
  return out;
}
