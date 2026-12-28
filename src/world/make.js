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
import { plantTrees } from './plants.js';
import { buildRoads } from './roads.js';
import { shoresOf } from './shores.js';
import { beyond, decode, rimOf } from './tile.js';
import { indexPavements, indexShores, indexWalls } from './walls.js';
import { findWay } from './ways.js';

// The rims of the last tiles, because a tile is a neighbour up to eight times. See rimOf.
const KEEP = 24, rims = new Map();
const HEADROOM = 2.3; // metres above the ground: what of the map is lower is cut away over stairs

const read = async ({ packed, tx, tz }) => pave(decode(await unpack(packed), tx, tz));

async function rim(pack) {
  const key = `${pack.tx}_${pack.tz}`, known = rims.get(key) ?? rimOf(await read(pack));
  rims.delete(key);
  rims.set(key, known);
  if (rims.size > KEEP) rims.delete(rims.keys().next().value);
  return known;
}

// pause: something to wait for after each tile, so that the page can go on in between.
export async function readTile(job, pause) {
  if (job.way) { // all tiles around the way
    const tiles = [];
    for (const pack of job.packs) {
      tiles.push(await read(pack));
      await pause?.();
    }
    return tiles;
  }
  const tile = await read(job), around = [];
  for (const pack of job.around ?? []) {
    await pause?.();
    around.push(await rim(pack));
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
// a soft edge, and that looks like water. job.bare: openings only in streets, paths and pavements, the ground stays.
export function* makeTile(tile, job, terrain) {
  if (job.map) return { image: paintMap(tile, job.size, job.paper) };
  if (job.way) return { way: yield* findWay(tile, job.way, terrain) };
  if (job.jam) return { jams: jamPieces(tile, job.jam, (x, z) => terrain.at(tile.ox + x, tile.oz + z)) };
  const { detail, plain } = job;
  const near = detail === 2;
  const cuts = [...(job.holes ?? []), ...(job.cuts ?? [])], open = [...cuts, ...(job.bare ?? [])];
  const real = (list) => list.filter((b) => !replaced(b.rings[0], tile.ox, tile.oz));
  const city = { ...tile, buildings: real(tile.buildings), all: tile.buildings };
  const walls = [];
  const plan = {};
  const trees = plantTrees(tile, terrain, detail, job.trees, job.avoid, plan);
  yield;
  const ground = groundMesh(tile, terrain, cuts);
  ground.uv = new Float32Array((ground.pos.length / 3) * 2);
  for (let i = 0; i < ground.uv.length / 2; i++) {
    ground.uv[i * 2] = ground.pos[i * 3] / TILE;
    ground.uv[i * 2 + 1] = ground.pos[i * 3 + 2] / TILE;
  }
  ground.ball = balls(ground, [0, ground.idx.length]);
  const image = paintGround(tile, job.paint, detail, trees);
  for (const ring of cuts) tile.areas.push({ kind: 99, rings: [ring] }); // no grass there, and a hole on the map
  yield;
  const buildings = buildBuildings(city, terrain, detail, near ? walls : null, plain);
  if (buildings) buildings.lists = [squares(buildings)];
  yield;
  const before = walls.length, roads = buildRoads(tile, terrain, detail, near ? walls : null, plain);
  // Over stairs nothing of the map stays that one would bump into, also not of a raised way.
  const stairs = { rings: cuts, top: (x, z) => terrain.at(tile.ox + x, tile.oz + z) + HEADROOM };
  if (stairs.rings.length && near) cutWalls(walls, before, roads.wayWalls, stairs);
  if (roads.mesh) {
    open.push(...(tile.floors ?? []));
    if (open.length) cutOut(roads.mesh, open, stairs); // no path over the stairs of a station or over the floor that it lays itself
    // First what throws shadows, then the flat streets. Weak devices draw no shadows, so there it is one list.
    const { high, idx } = roads.mesh, cuts = plain || !high || high === idx.length ? [0, idx.length] : [0, high, idx.length];
    roads.mesh.lists = cuts.slice(1).map((to, i) => squares(roads.mesh, cuts[i], to));
  }
  yield;
  const out = { ground, image, buildings, trees, roads: roads.mesh, high: paintHeights([...city.buildings, ...real(tile.beyond.buildings)], trees) };
  if (near) {
    yield;
    out.lawn = lawns(tile, trees, plan.free);
    yield;
    out.lamps = roads.lamps;
    out.lifts = roads.lifts;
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

// The order of the squares in a tile: it follows a curve without jumps, so that squares next to each other
// in the list are neighbours on the ground as well.
const CURVE = [0, 1, 14, 15, 3, 2, 13, 12, 4, 7, 8, 11, 5, 6, 9, 10];

// Sorts triangles by where they are, into 16 squares of 250 m. first, last: their place in the list of corners.
// Gives where each square starts and the last one ends, and a ball around each. See squares.js.
function squares({ pos, idx }, first = 0, last = idx.length) {
  const where = new Uint8Array((last - first) / 3), from = new Uint32Array(17).fill(first), old = idx.slice(first, last);
  const side = (v) => Math.max(0, Math.min(3, Math.floor((v * 4) / TILE)));
  for (let t = 0; t < where.length; t++) {
    const v = old[t * 3] * 3;
    where[t] = CURVE[side(pos[v + 2]) * 4 + side(pos[v])];
    for (let k = where[t] + 1; k < 17; k++) from[k] += 3;
  }
  const next = from.slice();
  for (let t = 0; t < where.length; t++) for (let k = 0; k < 3; k++) idx[next[where[t]]++] = old[t * 3 + k];
  return { from, balls: balls({ pos, idx }, from) };
}

// A ball around each part of a shape: x, y, z, radius. parts: where each one starts in the list of corners,
// and where the last one ends.
function balls({ pos, idx }, parts) {
  const out = new Float32Array((parts.length - 1) * 4);
  parts.slice(0, -1).forEach((from, part) => {
    const to = parts[part + 1];
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = from; i < to; i++) {
      for (let a = 0; a < 3; a++) {
        const v = pos[idx[i] * 3 + a];
        if (v < lo[a]) lo[a] = v;
        if (v > hi[a]) hi[a] = v;
      }
    }
    if (from < to) out.set([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2], part * 4);
  });
  return out;
}
