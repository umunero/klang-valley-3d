// Turns building footprints into walls and roofs. Windows, shop fronts and signs are drawn by the
// building material (facade.js), which gets a position on the wall for every point.

import earcut from 'earcut';
import { STYLE } from '../../shared/kinds.js';
import { hidden } from './hidden.js';
import { MeshData } from './mesh.js';

// Width of one repeating piece of wall and height of a floor, by style. The material uses the same.
export const CELL = [3.4, 6, 3.3, 1.5, 6, 3.6, 3.2, 4, 8, 3.6, 8];
const TALL = 62; // metres: such towers end in a smaller storey
const FLOOR = [3.1, 3.9, 3.1, 4, 5, 3.7, 5, 4.5, 3, 3.2, 5.4];

// Added to the style of a wall: its ground floor is a plain lobby of glass and stone, without made-up shops or signs.
export const BARE = 16;
// Who has such walls (the owner, 27 December 2026: no made-up shops at the foot of towers; shop houses keep theirs):
// a house of shops that is a tower itself, and of a shopping centre that touches a tower the walls at its foot.
const SLIM = 30; // metres: no shop house is as high, so a house of shops of this height is a tower
const BIG = 4200; // square metres: a shopping centre, not a tower, unless it is higher than TALL
const TOUCH = 1.5, FOOT = 20; // metres: how close outlines touch, and how far the foot of a tower reaches
const UNDER = 0.5; // metres: so deep below the ground a house begins
const SLOPE = 3; // metres: from so much difference of the ground on, each wall of a house goes only as deep as the ground beside it needs. Else it would hang into a tunnel below the hill

// Kinds of surface.
const WALL = 0, ROOF = 1, TILED = 2, PLAIN = 3;

const rgb = (...list) => list.map((c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255]);
const WALLS = [
  rgb(0xf0e9da, 0xf4eedf, 0xe9dcc3, 0xf3e2c8, 0xe6e4dc, 0xf6e6cf, 0xdfe5df, 0xefd9c4, 0xfaf4e6, 0xe3cfae),
  rgb(0xe9dfc8, 0xdcc9a6, 0xcbd6cd, 0xe6cfbd, 0xd5dae0, 0xeed9a4, 0xc6d3dd, 0xdcb79e, 0xf0ead9, 0xd9b48a, 0xb9c9b4, 0xe8c4b2),
  rgb(0xeae5d9, 0xdccfb9, 0xd3d8d9, 0xe5ccac, 0xcfbea9, 0xe2e6e5, 0xf0e4cd, 0xc9d2d6, 0xe8d6c4),
  rgb(0x6d8c9c, 0x5b7884, 0x7b9298, 0x8b999c, 0x4d6a7b, 0x9a9f8f, 0xa59a85, 0x6f7f95, 0xb4bcc0),
  rgb(0xcfd2d6, 0xbdc8d0, 0xd9d6ca, 0xa7bac0, 0xc8c4b8, 0xb3bfae, 0xd6cdbd),
  rgb(0xf1e8d2, 0xe8ebe6, 0xe5d5b8, 0xf4eee0, 0xdde3e6, 0xe9d9c9),
  rgb(0xf5f2e9, 0xeef0ea, 0xf6ead2),
  rgb(0xe8ebec, 0xd5dbde, 0xc9d6df),
  rgb(0xd0cec6, 0xc2c2bd, 0xd9d3c4),
  rgb(0xf1f0ec, 0xe6e7e6, 0xf3efe6, 0xd6d8d8, 0xe9dcc4, 0xd8c2a4, 0xdcd3c5, 0xf5f4f1, 0xb9bcbd, 0xf4ecd9, 0xcdb79c, 0xe7d3c0),
  rgb(0xe3ddd0, 0xd3cfc6, 0xc7c9ca, 0xe9e6de, 0xcdbfa9, 0xb8b9ba, 0xdad2c2),
];
const TILES = rgb(0xa0533a, 0xab5f40, 0x8d4836, 0x7a4334, 0x9a5b45, 0x6a5148, 0x5d6167, 0x47584f, 0x4c5a70, 0xb06a48);
const FLAT = rgb(0x97938b, 0x827e77, 0xa39c90, 0x74787b, 0xaaa294, 0x8a6a5b, 0x8f9a9c);

const noise = (a, b, c = 0) => {
  let h = Math.imul(Math.round(a), 374761393) ^ Math.imul(Math.round(b), 668265263) ^ Math.imul(c, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const pick = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];

// The map only knows "flats" and "shops". Tall flats in the centre are condominiums and hotels,
// very large shops are shopping centres. So are large public buildings in the centre, if it is not sure what they are (shared/grounds.js).
function lookOf(b, area, x, z, seed) {
  const { style, h } = b;
  const centre = Math.hypot(x, z) < 3200 || Math.hypot(x + 700, z - 2000) < 2600;
  if (style === STYLE.flat && h > (centre ? 36 : 57 - seed * 10)) return STYLE.condo;
  if (style === STYLE.shop && area > 4200 && h < 60) return STYLE.mall;
  if (style === STYLE.civic && !b.sure && centre && area > 5200 && h > 16 && h < 60) return STYLE.mall;
  return style;
}

export const isTower = (style, h, area) => (style === STYLE.shop || style === STYLE.mall) && (h > TALL || (h >= SLIM && area <= BIG));

// How far a place is from an outline, 0 inside it.
function away(r, x, z) {
  if (inside(r, x, z)) return 0;
  let best = Infinity;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const dx = r[i] - r[j], dz = r[i + 1] - r[j + 1];
    const t = Math.max(0, Math.min(1, ((x - r[j]) * dx + (z - r[j + 1]) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - r[j] - dx * t, z - r[j + 1] - dz * t));
  }
  return best;
}

const boxOf = (r) => {
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < r.length; i += 2) {
    box[0] = Math.min(box[0], r[i]); box[1] = Math.max(box[1], r[i]);
    box[2] = Math.min(box[2], r[i + 1]); box[3] = Math.max(box[3], r[i + 1]);
  }
  return box;
};

// All towers of a list of buildings, whatever their style.
export const towersOf = (list) => list.filter((b) => b.h > TALL && b.style !== STYLE.canopy).map((b) => ({ ring: b.rings[0], box: boxOf(b.rings[0]) }));

// The towers that a shopping centre touches.
export function touching(ring, towers) {
  const [w, e, n, s] = boxOf(ring);
  const near = (a, b) => {
    for (let i = 0; i < a.length; i += 2) if (away(b, a[i], a[i + 1]) <= TOUCH) return true;
    return false;
  };
  return towers.filter((t) => t.box[0] <= e + TOUCH && t.box[1] >= w - TOUCH && t.box[2] <= s + TOUCH && t.box[3] >= n - TOUCH && (near(ring, t.ring) || near(t.ring, ring)));
}

// Is the middle of a wall at the foot of one of these towers?
export const atFoot = (towers, x, z) => towers.some((t) => away(t.ring, x, z) <= FOOT);

// How a house stands on the land, which `ground` gives at a place of the tile: its floor, halfway between the lowest and the highest place at its outline, and
// its walls from `bottom` to `top`. The pieces of a building that a way leads through stand where all of it stood, see shared/through.js. And a house with a
// moved corner looks as before.
export function standOf(b, ground) {
  const outer = b.whole ?? b.rings[0];
  let low = Infinity, high = -Infinity;
  for (let i = 0; i < outer.length; i += 2) {
    const g = ground(outer[i], outer[i + 1]);
    if (g < low) low = g;
    if (g > high) high = g;
  }
  const floor = (low + high) / 2, grounded = b.min <= 0 && b.from === undefined;
  return { floor, grounded, top: b.to ?? floor + b.h, bottom: b.from ?? (grounded ? low - UNDER : floor + b.min) };
}

// Does one bump into its walls? Not where a house hangs over the ground: people walk below it.
export const holdsBack = (b) => b.min < 2.2 && b.from === undefined;

// detail 2: everything, 1: without roofs and what is on them, 0: only the big ones. plain: for weak devices.
export function buildBuildings(tile, terrain, detail, walls, plain = false) {
  const mesh = new MeshData(Int16Array, 2, Uint8Array, 8);
  const { ox, oz } = tile;
  const shine = []; // places in front of shops, where their light falls after dark

  const houses = [], ground = (x, z) => terrain.at(ox + x, oz + z);
  for (const b of tile.buildings) {
    const outer = b.whole ?? b.rings[0];
    let area = 0, cx = 0, cz = 0;
    for (let i = 0, j = outer.length - 2; i < outer.length; j = i, i += 2) {
      area += outer[j] * outer[i + 1] - outer[i] * outer[j + 1];
      cx += outer[i];
      cz += outer[i + 1];
    }
    area = Math.abs(area) / 2;
    if (detail === 0 && b.h < 14 && area < 900) continue;
    if (detail === 1 && area < 24) continue;
    const { floor, top, grounded, bottom } = standOf(b, ground);
    if (top <= bottom) continue;
    houses.push({
      b, rings: b.rings, area, cx: (cx / outer.length) * 2, cz: (cz / outer.length) * 2, floor, top, grounded,
      bottom,
      peak: top + (detail < 2 ? 0 : b.pitched ? 3.6 : b.h > TALL ? 40 : 0), // tiles, or the smaller storeys of a tower
    });
  }
  const unseen = hidden(houses);
  // Also those that a landmark stands in for, and those of the tiles around.
  const towers = towersOf([...(tile.all ?? tile.buildings), ...(tile.beyond?.buildings ?? [])]);

  for (let at = 0; at < houses.length; at++) {
    if (unseen.house[at]) continue;
    const { b, area, cx, cz, floor, top, bottom, grounded } = houses[at], outer = b.rings[0], steep = grounded && floor - bottom > SLOPE / 2 + UNDER;
    const seed = b.seed ?? noise(ox + cx, oz + cz);
    const row = noise(Math.floor((ox + cx) / 58), Math.floor((oz + cz) / 58), 3); // the same for a whole row of houses
    const style = lookOf(b, area, ox + cx, oz + cz, seed);
    const color = pick(WALLS[style], style === STYLE.house || style === STYLE.shop ? (seed < 0.35 ? noise(cx, cz, 5) : row) : seed);
    const roof = b.pitched || (style === STYLE.house && detail < 2) ? pick(TILES, row * 0.8 + seed * 0.2) : style === STYLE.canopy ? color : pick(FLAT, seed);
    const floors = Math.max(1, Math.round((b.h - b.min) / FLOOR[style]));
    const step = Math.min(255, Math.round(((b.h - b.min) / floors) * 20));
    const s = Math.floor(seed * 255);
    const levels = 4 * Math.min(63, floors), up = Math.min(255, b.h / 2);
    const put = (c, surface, extra = up, code = style) => mesh.setB(c[0], c[1], c[2], code, s, step, surface === WALL ? levels : surface, extra);
    const tower = isTower(style, b.h, area);
    const beside = style === STYLE.mall && !tower ? touching(outer, towers) : [];

    // ---------- walls ----------
    // Windows run on around gentle bends, so round towers get them too. Only sharp corners start anew.
    let first = unseen.from[at]; // of the walls of this ring
    for (const r of b.bridge ? [] : b.rings) {
      const n = r.length / 2, sides = [];
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        const dx = r[k * 2] - r[i * 2], dz = r[k * 2 + 1] - r[i * 2 + 1], len = Math.hypot(dx, dz);
        if (len >= 0.05) sides.push({ i, k, dx: dx / len, dz: dz / len, len });
      }
      const m = sides.length;
      const sharp = (i) => { const p = sides[(i + m - 1) % m], q = sides[i]; return p.dx * q.dx + p.dz * q.dz < 0.87; };
      let start = 0;
      while (start < m && !sharp(start)) start++;
      let u = 32000;
      for (let done = 0; done < m; ) {
        const chain = [];
        let long = 0;
        do {
          const side = sides[(start + done++) % m];
          chain.push(side);
          long += side.len;
        } while (done < m && !sharp((start + done) % m));
        const cells = long < CELL[style] * 0.6 ? 0 : Math.min(255, Math.max(1, Math.round(long / CELL[style])));
        if (u < cells * 100) u = 32000;
        let gone = 0;
        for (const { i, k, dx, dz, len } of chain) {
          const ax = r[i * 2], az = r[i * 2 + 1], bx = r[k * 2], bz = r[k * 2 + 1];
          const ua = u - (cells * 100 * gone) / long, ub = u - (cells * 100 * (gone += len)) / long;
          if (unseen.wall[first + i]) continue;
          const bare = tower || (beside.length > 0 && atFoot(beside, (ax + bx) / 2, (az + bz) / 2));
          const code = bare ? style + BARE : style;
          let low = bottom;
          if (steep) {
            low = Infinity;
            for (let q = 0, n = Math.ceil(len / 8); q <= n; q++) low = Math.min(low, ground(ax + ((bx - ax) * q) / n, az + ((bz - az) * q) / n) - UNDER);
          }
          const v0 = (low - floor) * 50, v1 = b.to === undefined ? b.h * 50 : (top - floor) * 50;
          const p = mesh.vert(bx, low, bz, dz, 0, -dx);
          mesh.setA(ub, v0);
          put(color, WALL, cells, code);
          mesh.vert(ax, low, az, dz, 0, -dx);
          mesh.setA(ua, v0);
          put(color, WALL, cells, code);
          mesh.vert(ax, top, az, dz, 0, -dx);
          mesh.setA(ua, v1);
          put(color, WALL, cells, code);
          mesh.vert(bx, top, bz, dz, 0, -dx);
          mesh.setA(ub, v1);
          put(color, WALL, cells, code);
          mesh.quad(p, p + 1, p + 2, p + 3);
          if (walls && holdsBack(b)) {
            walls.push(ax, az, bx, bz, bottom, top);
            if (cells && !bare && (style === STYLE.shop || style === STYLE.mall)) for (let q = Math.min(3, len / 2); q < len; q += 6) shine.push(ax + dx * q + dz * 2.4, az + dz * q - dx * 2.4);
          }
        }
        u -= cells * 100;
      }
      first += n;
    }

    // ---------- roof ----------
    // A flat face. Points go anticlockwise when seen from its visible side.
    const face = (pts, c, surface) => {
      const [p0, p1, p2] = pts;
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
      const wx = p2[0] - p0[0], wy = p2[1] - p0[1], wz = p2[2] - p0[2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const ul = Math.hypot(ux, uy, uz) || 1;
      const ex = ux / ul, ey = uy / ul, ez = uz / ul;
      const fx = ny * ez - nz * ey, fy = nz * ex - nx * ez, fz = nx * ey - ny * ex;
      let first = -1;
      for (const [x, y, z] of pts) {
        const k = mesh.vert(x, y, z, nx, ny, nz);
        if (first < 0) first = k;
        const rx = x - p0[0], ry = y - p0[1], rz = z - p0[2];
        mesh.setA((rx * ex + ry * ey + rz * ez) * 50, (rx * fx + ry * fy + rz * fz) * 50);
        put(c, surface);
      }
      mesh.tri(first, first + 1, first + 2);
      if (pts.length > 3) mesh.tri(first, first + 2, first + 3);
    };

    if (b.to !== undefined) { // below the floor of the way
      flat(mesh, b.rings, top, true, roof, ROOF, put);
      continue;
    }
    const box = b.pitched && detail === 2 && !b.whole ? frame(outer, area) : null;
    if (box && box.fill > 0.7) {
      pitchedRoof(face, box, top, color, roof);
      continue;
    }
    if (b.bridge) {
      footbridge(face, mesh, b.rings, bottom, top, color, put, detail, plain, (x, z) => terrain.at(ox + x, oz + z) - 0.3);
      continue;
    }
    flat(mesh, b.rings, top, true, roof, ROOF, put);
    if (b.min > 0 && detail > 0) flat(mesh, b.rings, bottom, false, style === STYLE.canopy ? color : [150, 150, 146], PLAIN, put);
    if (detail < 2) continue;

    // Posts under roofs and under buildings that a road passes through.
    if (b.min > 2) {
      if (b.from !== undefined) continue; // over a way on foot
      const w = style === STYLE.canopy ? Math.max(0.13, b.min * 0.02) : 0.35, [mx, mz] = b.whole ? middle(outer) : [cx, cz], back = b.whole ? 1 : 0.7;
      const every = Math.max(2, Math.ceil(outer.length / 24) * 2);
      for (let i = 0; i < outer.length; i += every) {
        const l = Math.hypot(mx - outer[i], mz - outer[i + 1]) || 1;
        const x = outer[i] + ((mx - outer[i]) / l) * back, z = outer[i + 1] + ((mz - outer[i + 1]) / l) * back;
        if (b.whole && ![[-w, -w], [w, -w], [w, w], [-w, w]].every(([p, q]) => inside(outer, x + p, z + q))) continue;
        block(face, x, z, w, w, 1, 0, terrain.at(ox + x, oz + z) - 0.3, bottom, [205, 205, 200], false);
      }
    } else if (b.h > TALL && area > 260 && (style === STYLE.office || style === STYLE.condo) && crown(face, outer, area, cx, cz, top, b.h, color, plain)) {
      // done: towers end in a smaller storey
    } else if (!plain && area > 220 && b.h > 9 && style !== STYLE.worship) {
      // Water tanks, lift rooms and machines on flat roofs.
      const n = Math.min(4, 1 + Math.floor(area / 700));
      for (let i = 0; i < n; i++) {
        const t = noise(cx, cz, 11 + i) * 6.28, d = i ? Math.sqrt(area) * 0.27 : 0;
        const x = cx + Math.cos(t) * d, z = cz + Math.sin(t) * d;
        const w = 1.3 + noise(cx, cz, 21 + i) * 1.8, l = 1.5 + noise(cx, cz, 31 + i) * 2.6;
        if (![[-w, -l], [w, -l], [w, l], [-w, l]].every(([p, q]) => inside(b.whole ?? outer, x + p, z + q)) || (b.whole && !inside(outer, x, z))) continue;
        block(face, x, z, w, l, 1, 0, top - 0.1, top + 1.6 + noise(cx, cz, 41 + i) * 1.8, pick(FLAT, noise(cx, cz, 51 + i)), true);
      }
    }
  }
  const out = mesh.done();
  if (out) out.shine = Float32Array.from(shine);
  return out;
}

// A covered footbridge has no walls with windows: solid sides up to the chest, open above them, and a roof on thin posts.
function footbridge(face, mesh, rings, bottom, top, color, put, detail, plain, ground) {
  const side = bottom + 1.3, edge = top - 0.3, thick = 0.12;
  for (const r of rings) {
    for (let i = 0; i < r.length; i += 2) {
      const k = (i + 2) % r.length, ax = r[i], az = r[i + 1], bx = r[k], bz = r[k + 1], len = Math.hypot(bx - ax, bz - az);
      if (len < 0.3) continue;
      const dx = (bx - ax) / len, dz = (bz - az) / len, at = (d, q) => [ax + dx * d - dz * q, az + dz * d + dx * q]; // d along the side, q inwards
      const [px, pz] = at(thick, thick), [qx, qz] = at(len - thick, thick);
      for (const [y0, y1] of [[bottom, side], [edge, top]]) {
        face([[bx, y0, bz], [ax, y0, az], [ax, y1, az], [bx, y1, bz]], color, PLAIN);
        if (detail > 0) face([[px, y0, pz], [qx, y0, qz], [qx, y1, qz], [px, y1, pz]], color, PLAIN);
      }
      if (detail < 2) continue;
      face([[bx, side, bz], [ax, side, az], [px, side, pz], [qx, side, qz]], color, PLAIN);
      const n = Math.max(1, Math.round(len / (plain ? 9 : 4.5)));
      for (let p = 0; p < n; p++) {
        const [x, z] = at((len * (p + 0.5)) / n, 0.1);
        block(face, x, z, 0.08, 0.08, dx, dz, side - 0.1, edge + 0.1, [122, 130, 137], false);
      }
      const [x, z] = at(0.6, 0.6); // a column of concrete at each corner
      block(face, x, z, 0.35, 0.35, dx, dz, ground(x, z), bottom, [205, 205, 200], false);
    }
  }
  flat(mesh, rings, top, true, color, ROOF, put);
  if (detail === 0) return;
  flat(mesh, rings, bottom, false, color, PLAIN, put);
  flat(mesh, rings, bottom + 0.15, true, [168, 166, 160], PLAIN, put);
  flat(mesh, rings, edge, false, color, PLAIN, put);
}

// The top of a tower: a wall around the roof (not if plain), a smaller storey for lifts and machines,
// sometimes a second one or a mast. Says no when the outline is too odd for that.
function crown(face, outer, area, cx, cz, top, h, color, plain) {
  const f = frame(outer, area);
  if (!f || f.fill < 0.7) return false;
  const r = (k) => noise(cx, cz, 60 + k);
  const ring = (t) => {
    const p = [];
    for (let i = 0; i < outer.length; i += 2) p.push([cx + (outer[i] - cx) * t, cz + (outer[i + 1] - cz) * t]);
    return p;
  };
  // Corner points are often closer together on one side, so the middle is taken from the frame.
  const u = (f.u0 + f.u1) / 2, v = (f.v0 + f.v1) / 2;
  cx = f.ux * u - f.uz * v;
  cz = f.uz * u + f.ux * v;
  const storey = (a, y0, y1, c, lid) => {
    const n = a.length;
    for (let i = 0; i < n; i++) {
      const p = a[i], q = a[(i + 1) % n];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05) face([[q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]]], c, PLAIN);
    }
    if (lid) for (let i = 2; i < n; i++) face([[a[0][0], y1, a[0][1]], [a[i][0], y1, a[i][1]], [a[i - 1][0], y1, a[i - 1][1]]], c, PLAIN);
  };
  const dim = (c, k) => c.map((x) => Math.round(x * k));
  if (!plain) {
    const edge = Math.min(1.6, 0.8 + h / 200);
    storey(ring(1), top - 0.05, top + edge, dim(color, 0.96), false);
    storey(ring(0.985).reverse(), top - 0.05, top + edge, dim(color, 0.8), false);
  }
  const w = 0.5 + r(1) * 0.28, high = 3.5 + r(2) * 3 + h * 0.018;
  storey(ring(w), top - 0.05, top + high, dim(color, 0.78 + r(3) * 0.2), true);
  if (h > 110 && r(4) < 0.6) storey(ring(w * 0.6), top + high - 0.05, top + high + 2.5 + r(5) * 5, dim(color, 0.7), true);
  if (h > 130 && r(6) < 0.35) block(face, cx, cz, 0.35, 0.35, 1, 0, top + high, top + high + 12 + r(7) * 22, [214, 216, 218], true);
  return true;
}

const flatIn = [];
const flatHoles = [];
function flat(mesh, rings, y, up, color, surface, put) {
  flatIn.length = 0;
  flatHoles.length = 0;
  let first = -1;
  rings.forEach((r, i) => {
    if (i) flatHoles.push(flatIn.length / 2);
    for (let k = 0; k < r.length; k += 2) {
      flatIn.push(r[k], r[k + 1]);
      const v = mesh.vert(r[k], y, r[k + 1], 0, up ? 1 : -1, 0);
      if (first < 0) first = v;
      mesh.setA(r[k] * 20, r[k + 1] * 20);
      put(color, surface);
    }
  });
  const t = earcut(flatIn, flatHoles.length ? flatHoles : undefined);
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, c] = [t[i], t[i + 1], t[i + 2]];
    const turn = (flatIn[b * 2 + 1] - flatIn[a * 2 + 1]) * (flatIn[c * 2] - flatIn[a * 2]) - (flatIn[b * 2] - flatIn[a * 2]) * (flatIn[c * 2 + 1] - flatIn[a * 2 + 1]);
    if (turn > 0 === up) mesh.tri(first + a, first + b, first + c);
    else mesh.tri(first + a, first + c, first + b);
  }
}

// An upright block with its middle at x, z, half sizes w and l, turned to the direction (ux, uz).
function block(face, x, z, w, l, ux, uz, y0, y1, color, lid) {
  const c = [[-w, -l], [w, -l], [w, l], [-w, l]].map(([p, q]) => [x + ux * p - uz * q, z + uz * p + ux * q]);
  for (let i = 0; i < 4; i++) {
    const a = c[i], b = c[(i + 1) % 4];
    face([[b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]]], color, PLAIN);
  }
  if (lid) face([c[3], c[2], c[1], c[0]].map(([p, q]) => [p, y1, q]), color, PLAIN);
}

// Tightest rectangle around a footprint: its directions, extent, and how much of it is filled.
export function frame(r, area) {
  let best = null;
  for (let i = 0; i < r.length; i += 2) {
    const k = (i + 2) % r.length;
    const dx = r[k] - r[i], dz = r[k + 1] - r[i + 1];
    const l = Math.hypot(dx, dz);
    if (l < 1) continue;
    const ux = dx / l, uz = dz / l;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let q = 0; q < r.length; q += 2) {
      const u = r[q] * ux + r[q + 1] * uz, v = -r[q] * uz + r[q + 1] * ux;
      if (u < u0) u0 = u;
      if (u > u1) u1 = u;
      if (v < v0) v0 = v;
      if (v > v1) v1 = v;
    }
    const size = (u1 - u0) * (v1 - v0);
    if (!best || size < best.size - 0.01) best = { size, ux, uz, u0, u1, v0, v1 };
  }
  if (!best) return null;
  if (best.v1 - best.v0 > best.u1 - best.u0) {
    const { ux, uz, u0, u1, v0, v1 } = best;
    best = { size: best.size, ux: -uz, uz: ux, u0: v0, u1: v1, v0: -u1, v1: -u0 };
  }
  best.fill = area / best.size;
  return best;
}

function pitchedRoof(face, f, top, wall, tiles) {
  const at = (u, v, y) => [f.ux * u - f.uz * v, y, f.uz * u + f.ux * v];
  const long = f.u1 - f.u0, wide = f.v1 - f.v0;
  const eave = top - 0.12;
  const terrace = long > wide * 1.5 && wide < 9.6;
  const out = 0.55;
  if (terrace) {
    // A house in a row: the ridge runs along the row, across the house.
    const rise = Math.min(3.1, long * 0.19);
    const u0 = f.u0 - out, u1 = f.u1 + out, mid = (f.u0 + f.u1) / 2;
    const y = top + rise;
    face([at(u1, f.v1, eave), at(u1, f.v0, eave), at(mid, f.v0, y), at(mid, f.v1, y)], tiles, TILED);
    face([at(u0, f.v0, eave), at(u0, f.v1, eave), at(mid, f.v1, y), at(mid, f.v0, y)], tiles, TILED);
    face([at(f.u1, f.v0, top - 0.1), at(f.u0, f.v0, top - 0.1), at(mid, f.v0, y)], wall, PLAIN);
    face([at(f.u0, f.v1, top - 0.1), at(f.u1, f.v1, top - 0.1), at(mid, f.v1, y)], wall, PLAIN);
    face([at(u0, f.v0, eave), at(u1, f.v0, eave), at(u1, f.v1, eave), at(u0, f.v1, eave)], wall, PLAIN);
    return;
  }
  const rise = Math.min(3.6, wide * 0.27);
  const u0 = f.u0 - out, u1 = f.u1 + out, v0 = f.v0 - out, v1 = f.v1 + out;
  const mid = (v0 + v1) / 2, y = top + rise;
  const inset = Math.min((u1 - u0) / 2 - 0.05, (v1 - v0) * 0.46);
  const r0 = at(u0 + inset, mid, y), r1 = at(u1 - inset, mid, y);
  face([at(u0, v1, eave), at(u1, v1, eave), r1, r0], tiles, TILED);
  face([at(u1, v0, eave), at(u0, v0, eave), r0, r1], tiles, TILED);
  face([at(u1, v1, eave), at(u1, v0, eave), r1], tiles, TILED);
  face([at(u0, v0, eave), at(u0, v1, eave), r0], tiles, TILED);
  face([at(u0, v0, eave), at(u1, v0, eave), at(u1, v1, eave), at(u0, v1, eave)], wall, PLAIN);
}

function middle(r) {
  let x = 0, z = 0;
  for (let i = 0; i < r.length; i += 2) {
    x += r[i];
    z += r[i + 1];
  }
  return [(x / r.length) * 2, (z / r.length) * 2];
}

function inside(r, x, z) {
  let hit = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const zi = r[i + 1], zj = r[j + 1];
    if (zi > z !== zj > z && x < ((r[j] - r[i]) * (z - zi)) / (zj - zi) + r[i]) hit = !hit;
  }
  return hit;
}
