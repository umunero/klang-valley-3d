// The ground of a tile: its shape, and the picture painted on it. Also draws tiles for the map.
// In the ground picture solid colours are land, 60% opaque is water, and see-through is a hole.

import { AISLE, AREA, COVERED, ONEWAY, ROAD } from '../../shared/kinds.js';
import { EARTH, GROUND, MAP } from '../../shared/palette.js';
import { TILE } from '../../shared/geo.js';
import { toPaper } from '../../shared/paper.js';
import { brushFor, newCanvas, pictureOf } from './canvas.js';
import { cutOut, seal } from './cut.js';
import { pavementWidth, vergeWidth } from './roads.js';
import { limitOf, spots } from './spots.js';
import { isField } from './tile.js';

const HOLE = 99;
const N = 16; // ground cells per tile
const HEM = 0.2; // metres: so far below the ground the curtain at the edge of a tile ends where a way leads through under it

// cuts: openings, as rings in metres of the tile. under: where ways lie close below the ground, in the same way.
export function groundMesh(tile, terrain, cuts = [], under = []) {
  const step = TILE / N;
  const side = N + 1;
  const pos = new Float32Array((side * side + side * 4) * 3);
  const dir = new Int8Array((side * side + side * 4) * 4);
  const at = (i, j) => terrain.at(tile.ox + i * step, tile.oz + j * step);
  let v = 0;
  const put = (i, j, drop) => {
    const y = at(i, j);
    const dx = (at(i - 1, j) - at(i + 1, j)) / (2 * step), dz = (at(i, j - 1) - at(i, j + 1)) / (2 * step);
    const l = Math.hypot(dx, 1, dz);
    pos.set([i * step, y - drop, j * step], v * 3);
    dir.set([(dx / l) * 127, 127 / l, (dz / l) * 127, 0], v * 4);
    return v++;
  };
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) put(i, j, 0);
  const idx = [], flat = [];
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const k = j * side + i;
      flat.push(k, k + side, k + 1, k + side + 1, k + 1, k + side);
    }
  }
  // A curtain around the edge hides tiny gaps to coarser ground.
  const edges = [
    [(k) => [k, 0], false], [(k) => [N, k], false], [(k) => [N - k, N], false], [(k) => [0, N - k], false],
  ];
  for (const [f] of edges) {
    let last = null;
    for (let k = 0; k < side; k++) {
      const [i, j] = f(k);
      const top = j * side + i, low = put(i, j, 25);
      if (last) idx.push(last[0], top, low, last[0], low, last[1]);
      last = [top, low];
    }
  }
  const mesh = { pos, dir, idx: Uint16Array.from([...idx, ...flat]), high: idx.length };
  // The curtain has to go as well where an opening reaches over the edge of the tile, and over a way below the ground it ends above that.
  const open = cuts.length ? seal(cutOut({ ...mesh, ways: idx.length }, cuts, { rings: cuts, top: () => Infinity }), v) : mesh;
  return under.length ? cutOut({ ...open, ways: open.high }, [], { rings: under, top: (x, z) => terrain.at(tile.ox + x, tile.oz + z) - HEM }) : open;
}

const path = (g, rings, k) => {
  g.beginPath();
  for (const r of rings) {
    g.moveTo(r[0] * k, r[1] * k);
    for (let i = 2; i < r.length; i += 2) g.lineTo(r[i] * k, r[i + 1] * k);
    g.closePath();
  }
};
const line = (g, pts, k) => {
  g.beginPath();
  g.moveTo(pts[0] * k, pts[1] * k);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i] * k, pts[i + 1] * k);
};

// A line moved sideways by d metres, to the right if d is positive.
function aside(pts, d) {
  const out = new Float32Array(pts.length);
  for (let i = 0; i < pts.length; i += 2) {
    const a = Math.max(0, i - 2), b = Math.min(pts.length - 2, i + 2);
    const dx = pts[b] - pts[a], dz = pts[b + 1] - pts[a + 1], l = Math.hypot(dx, dz) || 1;
    out[i] = pts[i] - (dz / l) * d;
    out[i + 1] = pts[i + 1] + (dx / l) * d;
  }
  return out;
}

const mix = (a, b, t) => {
  const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return `rgb(${x.map((c, i) => Math.round(c + (y[i] - c) * t)).join(',')})`;
};

// Random patches of another colour, so big plain areas look used: grass growing through paving,
// bare earth in the grass, darker asphalt. The amount is how much of the area they cover.
const patches = new Map(), brushes = new Map();
function patch(g, color, amount, k) {
  const key = color + amount, name = `${key} ${k}`;
  let brush = brushes.get(name);
  if (!brush) {
    if (!patches.has(key)) patches.set(key, paintPatch(color, amount));
    brush = g.createPattern(patches.get(key), 'repeat');
    brush.setTransform(new DOMMatrix().scale((k * TILE) / 4 / 256)); // four times along a tile, so it goes on in the next one
    brushes.set(name, brush);
  }
  return brush;
}

function paintPatch(color, amount) {
  const n = 256;
  let seed = Math.round(amount * 1000) + color.charCodeAt(2) * 7;
  const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
  const field = spots(n, rnd, [[12, 0.55], [40, 0.27], [128, 0.18]]);
  const limit = limitOf(field, Math.floor(n * n * amount)); // so many dots are above it
  const c = newCanvas(n), g = brushFor(c), image = g.createImageData(n, n), { data } = image;
  const [red, green, blue] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  for (let i = 0; i < field.length; i++) {
    data[i * 4] = red;
    data[i * 4 + 1] = green;
    data[i * 4 + 2] = blue;
    data[i * 4 + 3] = Math.max(0, Math.min(1, (field[i] - limit) * 14 + 0.5)) * 215;
  }
  g.putImageData(image, 0, 0);
  return c;
}

const GRASS = '#74814f', DIRT = '#97815f', TAR = '#7c7c7b';
const PATCHES = {
  [AREA.homes]: [[TAR, 0.34], [GRASS, 0.34]], [AREA.shops]: [[TAR, 0.55], [GRASS, 0.07]], [AREA.factory]: [[TAR, 0.45], [GRASS, 0.14]], [AREA.civic]: [[GRASS, 0.5]],
  [AREA.grass]: [[DIRT, 0.07]], [AREA.bare]: [[GRASS, 0.42]], [AREA.farm]: [[DIRT, 0.18]], [AREA.park]: [[DIRT, 0.03]], [AREA.scrub]: [[DIRT, 0.1]],
  [AREA.paved]: [[TAR, 0.62], [GRASS, 0.07]], [AREA.gravel]: [[DIRT, 0.25], [GRASS, 0.2]], [AREA.parking]: [[TAR, 0.5]],
};

export const paintGround = (tile, size, detail, trees) => pictureOf(ground(tile, size, detail, trees).canvas);

function ground(tile, size, detail, trees) {
  const k = size / TILE;
  const g = brushFor(newCanvas(size));
  g.lineJoin = 'round';
  g.lineCap = 'round';

  // Open ground is paved in the city and grassy outside it.
  let built = 0;
  for (const b of tile.buildings) if (b.h > 6) built += Math.abs(ringArea(b.rings[0]));
  const city = Math.min(1, built / 160000);
  g.fillStyle = mix(EARTH.open, EARTH.city, city);
  g.fillRect(0, 0, size, size);
  if (detail) {
    g.fillStyle = patch(g, city > 0.5 ? GRASS : DIRT, city > 0.5 ? 0.2 : 0.1, k);
    g.fillRect(0, 0, size, size);
    g.fillStyle = patch(g, TAR, city > 0.5 ? 0.45 : 0.05, k);
    g.fillRect(0, 0, size, size);
  }

  let wet = null;
  const water = () => {
    if (wet) return wet;
    wet = brushFor(newCanvas(size));
    wet.lineJoin = 'round';
    wet.lineCap = 'round';
    wet.fillStyle = GROUND[AREA.water];
    wet.strokeStyle = EARTH.river;
    return wet;
  };
  for (const r of tile.rivers) {
    const w = water();
    w.lineWidth = Math.max(1.2, r.width * k);
    line(w, r.pts, k);
    w.stroke();
  }
  let flushed = false;
  const flush = () => {
    if (flushed) return;
    flushed = true;
    if (!wet) return;
    // A stone edge along the bank, the water colour, and the mark that makes it water.
    g.drawImage(wet.canvas, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 0.4;
    g.drawImage(wet.canvas, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    // In the city a kerb of stone runs around lakes, but not where a lake only goes on in the next tile.
    if (detail < 2 || city < 0.4) return;
    const border = (u, v) => (u < 0.5 && v < 0.5) || (u > TILE - 0.5 && v > TILE - 0.5);
    g.beginPath();
    for (const a of tile.areas) {
      if (a.kind !== AREA.water) continue;
      for (const r of a.rings) {
        for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
          if (border(r[j], r[i]) || border(r[j + 1], r[i + 1])) continue;
          g.moveTo(r[j] * k, r[j + 1] * k);
          g.lineTo(r[i] * k, r[i + 1] * k);
        }
      }
    }
    g.strokeStyle = EARTH.kerb;
    g.lineWidth = 1.2 * k;
    g.stroke();
    // A trace less than solid: the ground material keeps such places free of ragged edges.
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 0.03;
    g.lineWidth = 3.2 * k;
    g.stroke();
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  };
  const holes = [];
  for (const a of tile.areas) {
    if (a.kind === HOLE) {
      holes.push(a);
      continue;
    }
    if (a.kind === AREA.water) {
      const w = water();
      path(w, a.rings, k);
      w.fill('evenodd');
      continue;
    }
    if (a.kind > AREA.water) flush();
    path(g, a.rings, k);
    g.fillStyle = a.brick ? EARTH.brick : (GROUND[a.kind] ?? '#999');
    g.fill('evenodd');
    if (detail) {
      for (const [color, amount] of PATCHES[a.kind] ?? []) {
        g.fillStyle = patch(g, color, amount, k);
        g.fill('evenodd');
      }
    }
    if (detail === 2 && isField(a)) markings(g, a, k);
  }
  flush();
  if (detail === 2) for (const a of tile.beyond.fields) markings(g, a, k);

  // Grass beside town roads, then the roads themselves (in the distance they and the pavements are only painted).
  const roads = tile.roads.filter((e) => !(e.flags & COVERED) && !(e.flags & AISLE && detail < 2));
  if (detail) {
    g.strokeStyle = EARTH.verge;
    g.globalAlpha = 0.75;
    for (const e of [...roads, ...tile.beyond.roads]) {
      const verge = vergeWidth(e);
      if (!verge) continue;
      g.lineWidth = (e.width + verge * 2) * k;
      line(g, e.pts, k);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  if (detail === 2) {
    g.strokeStyle = 'rgba(60,54,44,0.32)';
    g.lineWidth = 2.4 * k;
    for (const b of [...tile.buildings, ...tile.beyond.buildings]) {
      if (b.min > 1) continue;
      path(g, b.rings, k);
      g.stroke();
    }
    // Soft shade under every tree.
    for (const rows of trees ?? []) {
      g.fillStyle = 'rgba(26,32,14,0.17)';
      for (let i = 0; i < rows.length; i += 6) {
        for (const r of [2.9, 1.7]) {
          g.beginPath();
          g.arc(rows[i] * k, rows[i + 2] * k, r * rows[i + 3] * k, 0, 7);
          g.fill();
        }
      }
    }
  } else {
    g.strokeStyle = EARTH.path;
    for (const e of detail ? roads : []) {
      const w = pavementWidth(e, -1);
      if (e.lift || w < 1) continue;
      // A road for one direction has a pavement only on its left.
      const both = !(e.flags & ONEWAY);
      g.lineWidth = (e.width + (both ? w * 2 : w)) * k;
      line(g, both ? e.pts : aside(e.pts, -w / 2), k);
      g.stroke();
    }
    for (let cls = ROAD.track; cls >= 0; cls--) {
      g.strokeStyle = cls >= ROAD.plaza ? EARTH.path : EARTH.road;
      for (const e of roads) {
        if (e.cls !== cls || e.lift) continue;
        g.lineWidth = Math.max(0.9, e.width * k);
        line(g, e.pts, k);
        g.stroke();
      }
    }
  }
  if (holes.length) {
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000'; // solid, or the street stays over the stairs
    for (const a of holes) {
      path(g, a.rings, k);
      g.fill('evenodd');
    }
  }
  return g;
}

// Where grass grows: green parts of the ground without roads and houses, one number per 2 m. The ground is
// painted once more in small for this.
export function lawns(tile, trees, free) {
  const n = 500, d = ground(tile, n, 2, trees).getImageData(0, 0, n, n).data, out = new Uint8Array(n * n);
  for (let i = 0; i < out.length; i++) {
    const k = i * 4;
    if (d[k + 3] > 240 && free[k + 2] > 250) out[i] = Math.max(0, Math.min(255, (d[k + 1] - Math.max(d[k], d[k + 2])) * 14));
  }
  return out;
}

// The height of buildings and trees, one number per 4 m. Used to work out how dark streets are.
export function paintHeights(buildings, trees) {
  const n = 250, k = n / TILE;
  const canvas = newCanvas(n);
  const g = brushFor(canvas);
  g.fillStyle = '#000';
  g.fillRect(0, 0, n, n);
  g.globalCompositeOperation = 'lighten';
  g.fillStyle = 'rgb(5,0,0)';
  const rows = trees?.[0];
  if (rows) {
    for (let i = 0; i < rows.length; i += 6) {
      const r = 2.6 * rows[i + 3];
      g.fillRect((rows[i] - r) * k, (rows[i + 2] - r) * k, r * 2 * k, r * 2 * k);
    }
  }
  for (const b of buildings) {
    if (b.min > 2) continue;
    path(g, b.rings, k);
    g.fillStyle = `rgb(${Math.min(255, Math.round(b.h))},0,0)`;
    g.fill('evenodd');
  }
  const d = g.getImageData(0, 0, n, n).data, out = new Uint8Array(n * n);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4];
  return out;
}

// White lines on sports fields and running tracks.
function markings(g, a, k) {
  const r = a.rings[0];
  let u = 0, best = 0;
  for (let i = 0; i < r.length; i += 2) {
    const j = (i + 2) % r.length;
    const l = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]);
    if (l > best) [best, u] = [l, Math.atan2(r[j + 1] - r[i + 1], r[j] - r[i])];
  }
  const c = Math.cos(u), s = Math.sin(u);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < r.length; i += 2) {
    const p = r[i] * c + r[i + 1] * s, q = -r[i] * s + r[i + 1] * c;
    u0 = Math.min(u0, p); u1 = Math.max(u1, p);
    v0 = Math.min(v0, q); v1 = Math.max(v1, q);
  }
  const l = u1 - u0, w = v1 - v0;
  if (l < 12 || w < 7 || Math.abs(ringArea(r)) < l * w * 0.8) return;
  g.save();
  g.scale(k, k);
  g.transform(c, s, -s, c, 0, 0);
  g.translate((u0 + u1) / 2, (v0 + v1) / 2);
  g.strokeStyle = 'rgba(255,255,255,0.8)';
  g.lineWidth = Math.max(0.9, 1 / k) * 0.8;
  const x = l / 2 - Math.min(4, l * 0.05), y = w / 2 - Math.min(3, w * 0.06);
  g.strokeRect(-x, -y, x * 2, y * 2);
  g.beginPath();
  g.moveTo(0, -y);
  g.lineTo(0, y);
  g.moveTo(Math.min(9, y * 0.4), 0);
  g.arc(0, 0, Math.min(9, y * 0.4), 0, 7);
  g.stroke();
  if (l > 60) for (const e of [-1, 1]) g.strokeRect(e > 0 ? x - 16 : -x, -20, 16, 40);
  g.restore();
}

export function ringArea(r) {
  let a = 0;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += r[j] * r[i + 1] - r[i] * r[j + 1];
  return a / 2;
}

// ---------- the map on screen ----------

const MAP_WIDTH = { [ROAD.motorway]: 13, [ROAD.trunk]: 12, [ROAD.primary]: 10, [ROAD.secondary]: 8, [ROAD.tertiary]: 7, [ROAD.street]: 5, [ROAD.service]: 3, [ROAD.plaza]: 3, [ROAD.path]: 1.4, [ROAD.steps]: 1.4, [ROAD.track]: 1.4 };

export function paintMap(tile, size, paper = false) {
  const k = size / TILE;
  const canvas = newCanvas(size);
  const g = brushFor(canvas, { alpha: false });
  g.fillStyle = MAP.land;
  g.fillRect(0, 0, size, size);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const rivers = () => {
    g.strokeStyle = MAP.river;
    for (const r of tile.rivers) {
      g.lineWidth = Math.max(1, r.width * k);
      line(g, r.pts, k);
      g.stroke();
    }
  };
  let done = false;
  for (const a of tile.areas) {
    if (a.kind === HOLE) continue;
    if (!done && a.kind >= AREA.water) {
      rivers();
      done = true;
    }
    path(g, a.rings, k);
    g.fillStyle = MAP.areas[a.kind];
    g.fill('evenodd');
  }
  if (!done) rivers();
  for (const tall of [false, true]) {
    g.fillStyle = tall ? MAP.tall : MAP.building;
    g.beginPath();
    for (const b of tile.buildings) {
      if (b.h > 40 !== tall || b.min > 4) continue;
      for (const r of b.rings) {
        g.moveTo(r[0] * k, r[1] * k);
        for (let i = 2; i < r.length; i += 2) g.lineTo(r[i] * k, r[i + 1] * k);
        g.closePath();
      }
    }
    g.fill();
  }
  for (let cls = ROAD.track; cls >= 0; cls--) {
    if (size < 300 && cls >= ROAD.service) continue;
    g.strokeStyle = MAP.roads[cls];
    for (const e of tile.roads) {
      if (e.cls !== cls || e.flags & AISLE) continue;
      g.globalAlpha = e.flags & COVERED ? 0.35 : 1;
      g.lineWidth = Math.max(cls <= ROAD.street ? 1 : 0.6, Math.max(e.width, MAP_WIDTH[cls]) * k);
      line(g, e.pts, k);
      g.stroke();
    }
  }
  if (paper) {
    const dots = g.getImageData(0, 0, size, size);
    toPaper(dots.data);
    g.putImageData(dots, 0, 0);
  }
  return pictureOf(canvas);
}
