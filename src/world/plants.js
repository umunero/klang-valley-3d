// Decides where trees stand: the mapped ones, plus forests, parks, gardens and road sides.

import { AREA, AISLE, COVERED, ONEWAY, ROAD } from '../../shared/kinds.js';
import { TILE } from '../../shared/geo.js';
import { newCanvas } from './canvas.js';
import { NARROWS, arrival, joints } from './roads.js';
import { KERB } from './walls.js';

const SIZE = 500; // the planting plan has one dot per 2 m
const K = SIZE / TILE;

// How likely a tree is, for [leafy trees, palms] on a scale of 0 to 255.
const PLAN = {
  homes: [30, 9], shops: [6, 3], civic: [38, 12], factory: [10, 3], farm: [26, 20], palms: [0, 235], bare: [5, 0], grass: [44, 8], scrub: [130, 14],
  park: [84, 18], forest: [255, 0], golf: [36, 22], cemetery: [62, 5], wetland: [96, 30], airfield: [3, 0], square: [14, 6], gravel: [6, 0],
};
const KIND = Object.fromEntries(Object.entries(PLAN).map(([k, v]) => [AREA[k], v]));

const ROOM = 2.2; // metres beside a street where no tree stands

const BLOCKED = new Set(['water', 'track', 'pitch', 'court', 'pool', 'apron', 'runway'].map((k) => AREA[k]));

export const LEAFY = 0, PALM = 1;

const STRIP = 7; // numbers for each strip that keepClear() in world.js marks: its two ends, how wide it is, and how high the rails lie at its ends, if a train runs there

// A street lamp: how far from its post something of it is, and from and to which height. See lamps.js, where it is drawn.
const LAMP = [[0, 0, 7.6], [0.8, 7.7, 7.9], [1.6, 7.9, 8.15], [2.35, 7.9, 8.15]];
const TRACK = { half: 2.4, low: -1.5, high: 5.4 }; // metres: a track with its bridge, a train on it and the wire over it, from the middle and from the rails

// The street lamps, as rows of x, y, z and turn, without those that would stand in a bridge of the tracks or in the way of a train. strips: see STRIP
export function besideTracks(lamps, strips) {
  const stay = [];
  for (let i = 0; i < lamps.length; i += 4) if (!inWay(lamps[i], lamps[i + 1], lamps[i + 2], lamps[i + 3], strips)) stay.push(...lamps.subarray(i, i + 4));
  return stay.length === lamps.length ? lamps : Float32Array.from(stay);
}

function inWay(x, y, z, turn, strips) {
  const reach = LAMP.at(-1)[0] + TRACK.half;
  for (let i = 0; i < strips.length; i += STRIP) {
    const ax = strips[i], az = strips[i + 1], dx = strips[i + 2] - ax, dz = strips[i + 3] - az, ay = strips[i + 5];
    if (Number.isNaN(ay) || Math.abs(x - ax) > Math.abs(dx) + reach || Math.abs(z - az) > Math.abs(dz) + reach) continue;
    for (const [out, from, to] of LAMP) {
      const px = x + Math.cos(turn) * out, pz = z - Math.sin(turn) * out, f = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
      const rails = ay + (strips[i + 6] - ay) * f;
      if (Math.hypot(ax + dx * f - px, az + dz * f - pz) < TRACK.half && y + from < rails + TRACK.high && y + to > rails + TRACK.low) return true;
    }
  }
  return false;
}

// Returns rows of x, y, z, size, turn, and a random number, for each kind of tree.
// share.free gets the places where anything can grow.
export function plantTrees(tile, terrain, detail, density, avoid, share = {}) {
  if (detail === 0 || !density) return null;
  const canvas = newCanvas(SIZE);
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.lineJoin = 'round';
  g.fillStyle = 'rgb(20,4,255)'; // blue means something can stand here
  g.fillRect(0, 0, SIZE, SIZE);
  const shape = (rings) => {
    g.beginPath();
    for (const r of rings) {
      g.moveTo(r[0] * K, r[1] * K);
      for (let i = 2; i < r.length; i += 2) g.lineTo(r[i] * K, r[i + 1] * K);
      g.closePath();
    }
    g.fill('evenodd');
  };
  const stroke = (pts, w) => {
    g.lineWidth = w * K;
    g.beginPath();
    g.moveTo(pts[0] * K, pts[1] * K);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i] * K, pts[i + 1] * K);
    g.stroke();
  };
  for (const a of tile.areas) {
    const p = KIND[a.kind] ?? [0, 0];
    g.fillStyle = `rgb(${p[0]},${p[1]},${BLOCKED.has(a.kind) ? 0 : 255})`;
    shape(a.rings);
  }
  g.fillStyle = '#000';
  g.strokeStyle = '#000';
  for (const r of tile.rivers) stroke(r.pts, r.width + 3);
  for (const e of [...tile.roads, ...tile.beyond.roads]) if (!(e.flags & COVERED)) stroke(e.pts, e.width + (e.cls >= ROAD.path ? 1.6 : ROOM * 2));
  for (const { asphalt, raised } of tile.crossings ?? []) for (const ring of [...asphalt, ...raised.map((r) => r.ring)]) shape([ring.flatMap(([x, z]) => [x - tile.ox, z - tile.oz])]);
  g.lineWidth = 5 * K;
  for (const b of [...tile.buildings, ...tile.beyond.buildings]) {
    shape(b.rings);
    g.stroke();
  }
  if (avoid) for (let i = 0; i < avoid.length; i += STRIP) stroke(avoid.subarray(i, i + 4), avoid[i + 4]);
  const plan = (share.free = g.getImageData(0, 0, SIZE, SIZE).data);

  let seed = (tile.tx * 7349 + tile.tz * 9151 + 77) | 0;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return ((seed >>> 8) & 0xffffff) / 16777216;
  };
  const out = [[], []];
  const add = (type, x, z, size, kind = rnd()) => {
    const w = terrain.at(tile.ox + x, tile.oz + z);
    out[type].push(x, w - 0.1, z, size, rnd() * 6.28, kind);
  };
  const free = (x, z) => {
    const i = Math.floor(z * K) * SIZE + Math.floor(x * K);
    return x > 0 && z > 0 && x < TILE && z < TILE && plan[i * 4 + 2] > 250;
  };

  for (let i = 0; i < tile.trees.length; i += 2) {
    const x = tile.trees[i] / 10, z = tile.trees[i + 1] / 10;
    if (!free(x, z)) continue;
    const r = rnd();
    add(r < 0.18 ? PALM : LEAFY, x, z, r < 0.18 ? 0.8 + rnd() * 0.4 : 0.6 + rnd() * 0.5);
  }

  const cell = (detail === 2 ? 8.5 : 13) / Math.sqrt(density);
  for (let j = 0; j * cell < TILE; j++) {
    for (let i = 0; i * cell < TILE; i++) {
      const x = (i + 0.1 + rnd() * 0.8) * cell, z = (j + 0.1 + rnd() * 0.8) * cell;
      const r = rnd() * 255, s = rnd();
      if (x >= TILE || z >= TILE) continue;
      const k = (Math.floor(z * K) * SIZE + Math.floor(x * K)) * 4;
      const leafy = plan[k], palm = plan[k + 1];
      if (leafy > 200) {
        if (r < 170) add(LEAFY, x, z, 1.0 + s * 0.85);
      } else if (r < leafy) add(LEAFY, x, z, 0.5 + s * 0.6);
      else if (r < leafy + palm) add(PALM, x, z, palm > 200 ? 0.85 + s * 0.25 : 0.7 + s * 0.5, palm > 200 ? 0.5 + rnd() * 0.5 : rnd());
    }
  }

  // Trees along the bigger roads.
  for (const e of tile.roads) {
    if (e.cls > ROAD.street || e.lift || e.flags & (COVERED | AISLE)) continue;
    const every = (e.cls === ROAD.street ? 26 : 17) / Math.min(1, density + 0.2);
    let d = 6;
    for (let i = 2; i < e.pts.length; i += 2) {
      const ax = e.pts[i - 2], az = e.pts[i - 1];
      const dx = e.pts[i] - ax, dz = e.pts[i + 1] - az;
      const l = Math.hypot(dx, dz);
      for (; d < l; d += every) {
        for (const side of e.flags & ONEWAY ? [-1] : [-1, 1]) {
          if (rnd() < 0.38) continue;
          const o = side * (e.width / 2 + 3.4);
          const x = ax + (dx * d - dz * o) / l, z = az + (dz * d + dx * o) / l;
          if (free(x, z)) add(rnd() < 0.14 ? PALM : LEAFY, x, z, 0.55 + rnd() * 0.45);
        }
      }
      d -= l;
    }
  }

  // The strokes above end square, as the pieces of the streets do on the map. Half covered squares are left at every end, and where a street goes
  // on, see joints() in roads.js, the wedge at the outside of a bend and the part where it gets narrow. In a junction it is what lies around its
  // middle. All this is street. It is taken away last: so all other trees stay as they are.
  const streets = [...tile.roads, ...tile.beyond.roads].filter((e) => e.cls <= ROAD.service && !(e.flags & COVERED)), { meets } = joints(streets, [], (e) => e), PART = 1.42; // metres from the middle of a square to its corner
  for (const e of streets) for (const end of [0, 1]) {
    const { x, z, way: [ux, uz] } = arrival(e, end === 1), meet = meets.get(e), other = meet && (end ? meet.after : meet.before), sharp = meet?.sharp.find(({ last }) => last === (end === 1)), half = e.width / 2 + ROOM;
    const way = sharp?.way ?? (other ? (end ? meet.to.map((v) => -v) : meet.from) : null), cos = way ? -(ux * way[0] + uz * way[1]) : 1; // how the street behind this end comes there
    const corner = cos > 0.995 ? 0 : sharp ? Math.max(half, sharp.wide + ROOM) : half * Math.sqrt(2 / (1 + cos)), wider = other ? (other.width - e.width) / 2 - ROOM + 1 : 0;
    const far = Math.max(half + PART, corner, wider > 0 ? half + wider + NARROWS : 0), round = (end ? e.tb : e.ta) > 0 ? half * half : 0;
    for (let j = Math.max(0, Math.floor((z - far) * K)); j < SIZE && j / K < z + far; j++) {
      for (let i = Math.max(0, Math.floor((x - far) * K)); i < SIZE && i / K < x + far; i++) {
        const k = (j * SIZE + i) * 4, dx = (i + 0.5) / K - x, dz = (j + 0.5) / K - z;
        if (!plan[k] && !plan[k + 1] && !plan[k + 2]) continue; // nothing stands there anyway
        const along = -dx * ux - dz * uz, beside = Math.abs(dx * uz - dz * ux);
        if ((Math.abs(along) < PART && beside < half) || dx * dx + dz * dz < round
          || (corner && along < 0.7 && beside < half && dx * dx + dz * dz < corner * corner && dx * way[0] + dz * way[1] > -0.7 && Math.abs(dx * way[1] - dz * way[0]) < half)
          || (wider > 0 && along > -0.7 && beside < half + wider * Math.min(1, 1 - along / NARROWS))) plan[k + 2] = plan[k + 3] = 0;
      }
    }
  }
  // Nothing grows on streets and paths with a roof either, below a station or through a house. And nothing on the rails: now and then a tree stood in the fine line between two
  // pieces of a track.
  const bare = (ax, az, bx, bz, far) => {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    for (let j = Math.max(0, Math.floor((Math.min(az, az + dz) - far) * K)); j < SIZE && j / K < Math.max(az, az + dz) + far; j++) {
      for (let m = Math.max(0, Math.floor((Math.min(ax, ax + dx) - far) * K)); m < SIZE && m / K < Math.max(ax, ax + dx) + far; m++) {
        const x = (m + 0.5) / K - ax, z = (j + 0.5) / K - az, s = Math.max(0, Math.min(1, (x * dx + z * dz) / l2)), k = (j * SIZE + m) * 4;
        if (Math.hypot(x - dx * s, z - dz * s) < far) plan[k + 2] = plan[k + 3] = 0;
      }
    }
  };
  for (const { flags, cls, pts, width } of [...tile.roads, ...tile.beyond.roads]) if (flags & COVERED) for (let i = 2; i < pts.length; i += 2) bare(pts[i - 2], pts[i - 1], pts[i], pts[i + 1], width / 2 + (cls >= ROAD.path ? 0.8 : ROOM));
  if (avoid) for (let i = 0; i < avoid.length; i += STRIP) if (!Number.isNaN(avoid[i + 5])) bare(avoid[i], avoid[i + 1], avoid[i + 2], avoid[i + 3], avoid[i + 4] / 2);
  // On a crossing that was measured stands what is seen there. Weak devices get the trees without the bushes.
  const seen = (tile.crossings ?? []).flatMap(({ trees }) => trees).filter(([x, z, , , deep]) => x >= tile.ox && z >= tile.oz && x < tile.ox + TILE && z < tile.oz + TILE && (!deep || density > 0.5));
  return out.map((l, type) => {
    const left = [];
    for (let i = 0; i < l.length; i += 6) if (plan[(Math.floor(l[i + 2] * K) * SIZE + Math.floor(l[i] * K)) * 4 + 3]) left.push(...l.slice(i, i + 6));
    if (type === LEAFY) for (const [x, z, size, kind, deep = 0.1] of seen) left.push(x - tile.ox, terrain.at(x, z) + KERB - deep, z - tile.oz, size, rnd() * 6.28, kind);
    return Float32Array.from(left);
  });
}
