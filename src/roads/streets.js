// On which streets the cars of the jams drive in the 3D city: reads public/jams.txt, which scripts/build-roads.mjs has written.
// And the words in which pieces.js, in the background, tells lanes.js about them.

import { TILE } from '../../shared/geo.js';

export const BOTH = 0, ALONG = 1, AGAINST = -1; // a way that is driven in both directions, along its points, against them
const MARKS = { '>': ALONG, '<': AGAINST, '=': BOTH };
export const ZIP = 45; // metres before the place where two roads become one: from there on their lanes may lie on each other, and everybody lets one in
export const WAY = 4; // numbers for each way: which street of the tile, its direction, the number of the road, and 1 if it is behind the end of the road

// The first line names the roads and says how long they are, for placeOf() in day.js. Then there is a line for each tile of the map: its name, how
// many streets for cars it has, and for each road its number and its streets. Each is told by the steps from the one before in the list of the tile.
// Behind the end of a road, where the cars drive on until they are out of sight, there is a mark for the direction.
export function readStreets(text) {
  const [first, ...lines] = text.split('\n').filter((l) => l && l[0] !== '#'), tiles = new Map();
  const roads = first.split('|').map((r) => r.split(' ')).map(([id, long]) => ({ id, long: Number(long) }));
  for (const line of lines) {
    const [head, ...parts] = line.split('|'), [key, count] = head.split(' '), ways = [];
    for (const part of parts) {
      const [road, ...steps] = part.split(' ');
      let index = 0;
      for (const step of steps) {
        const mark = MARKS[step.at(-1)];
        index += parseInt(step, 10);
        ways.push(index, mark ?? BOTH, Number(road), mark === undefined ? 0 : 1);
      }
    }
    tiles.set(key, { count: Number(count), ways: Int16Array.from(ways) });
  }
  return { roads, tiles };
}

// The tiles with jammed roads around a place, far: metres. As [name, x, z] of each tile.
export function tilesNear({ tiles }, x, z, far) {
  const out = [];
  for (let tx = Math.floor((x - far) / TILE); tx <= Math.floor((x + far) / TILE); tx++) {
    for (let tz = Math.floor((z - far) / TILE); tz <= Math.floor((z + far) / TILE); tz++) if (tiles.has(`${tx}_${tz}`)) out.push([`${tx}_${tz}`, tx, tz]);
  }
  return out;
}

export const loadStreets = async () => {
  const res = await fetch(new URL('jams.txt', document.baseURI));
  if (!res.ok) throw new Error(`jams.txt: HTTP ${res.status}`);
  return readStreets(await res.text());
};

// What pieces.js says about a piece of road, one number after the other.
// lane: metres from one lane to the next, edge: metres from the middle line of the road to the right edge of the first lane, positive is left.
// closed: one bit for each lane. The first lane is on the right, beside the middle of a dual carriageway. median, kerb: metres from the middle of the
// first lane to where motorbikes ride on its right, and from the middle of the last one to where they ride on its left.
// next, skip: the piece that comes after it, and what has to be taken off the number of a lane there. other, spare: the same where a road forks,
// for the lanes on the left. gate: 1 or 2 where another of these roads crosses at its end, they go in turns. before, after: so many metres before the
// end they wait, and so many behind it the crossing is over. at, n: its points.
export const WORDS = ['road', 'cls', 'lanes', 'closed', 'lane', 'edge', 'median', 'kerb', 'sort', 'next', 'skip', 'other', 'spare', 'gate', 'before', 'after', 'at', 'n'];
export const BEYOND = 1, RISES = 2, SINKS = 4; // sort: behind the end of the road; comes out of the ground at its start; goes into it at its end
export const POINT = 4; // numbers for each of its points: x, y, z, and how much higher the road is one metre further left
