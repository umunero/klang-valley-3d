// What the map has wrong, or lacks, around a station that has a file of its own in src/stations. See the README there.
//
// codes: the stations. exits: their real ways to the street, instead of those the data script made up: for stations
// below ground x, z and the direction a in which the stairs lead down, for the others { u, side, out, dir } as in station.js.
// hide: buildings and canopies of the map that the file builds itself, as circles [x, z, radius] around their corners' middle.
// cut: steps of the map that are really below ground, or part of a station: gone when both ends lie in the circle.
// links: raised footways that the map lacks. Each joins points [x, z, metres above the ground].
// move: puts a point of a footpath somewhere else, so that it goes around an entrance: [x, z] becomes [x, z]. A third
// number is the new height of a raised one, in metres above the ground.
// oneway: roads for cars that are one-way in reality, each as [x, z, x, z]: its first two points the way the cars drive.
// A road that the map has the other way round is turned round.
// roads: puts a point of roads for cars somewhere else, for all roads there but flyovers: [x, z] becomes [x, z].
// columns: puts a column of a track, a flyover or a station somewhere else: [x, z] becomes [x, z]. Without a second place it is
// gone. For those of a track a third number is the new legs, 0 for one column right below it, see feet() in src/world/roads.js.
// In oneway, roads and columns a place is always where the map has it, not where one of these fields puts it.
// town: a circle where pavements reach up to the kerb, without the green strips of other streets.
// paved: squares that the map lacks, each with its corners.

import { toWorld } from './station.js';
import { TILE } from './geo.js';
import { AREA, BRIDGE, ONEWAY, ROAD, ZEBRA } from './kinds.js';

const LIFTED = 64;

export const SITES = [
  {
    id: 'bukitbintang', codes: ['KG18A', 'MR6'],
    // Entrances as in OpenStreetMap (24 December 2026), with the stairs at the open end as in Street View. Entrance B of the MRT is not open.
    exits: {
      KG18A: [
        { name: 'A', x: -177.86, z: 1299.66, a: 0.925 }, { name: 'C', x: -104.47, z: 1304.63, a: 2.49 }, { name: 'D', x: 3.57, z: 1219.42, a: 2.49 },
        { name: 'E', x: 4.36, z: 1196.54, a: 2.454 }, { name: 'F', x: -59.45, z: 1218.18, a: 1.237 },
      ],
      MR6: [{ name: 'C', u: 0, side: 1, out: 4.6, dir: 1 }, { name: 'A', u: 0, side: -1, out: 11.5, dir: 1 }],
    },
    hide: [[-174.9, 1303.1, 3], [-125.5, 1321, 6], [4.4, 1219.6, 5], [0, 1200.4, 4], [-55.6, 1216.6, 3]],
    cut: [[-167.5, 1314, 11], [-53, 1226, 11], [-4, 1205, 8], [-2, 1225, 8], [-111.6, 1310.5, 16], [-35.2, 1290.4, 12.5], [-1.7, 1280.9, 12]],
    // From the ticket hall of the monorail straight to the bridges to Lot 10 and Sungei Wang.
    links: [[[2.7, 1322.66, 6.57], [9.2, 1323, 5.8]]],
    move: [
      [[-25.2, 1323.7], [-13.8, 1327.85, 6.35]],
      [[-58, 1221.1], [-63.4, 1219.6]], [[-63.2, 1203.7], [-63.6, 1206]], [[-60.1, 1202.7], [-61.7, 1207.3]], [[-60, 1202.5], [-61.5, 1207.6]], [[-56.9, 1215.1], [-60, 1210.6]], [[-55.4, 1216.7], [-61.6, 1212]],
      [[-172.7, 1306.4], [-181.8, 1294.5]], [[1, 1200.5], [9.4, 1192.4]], [[4.4, 1221.6], [8.2, 1219.7]], [[3.1, 1222.5], [9.7, 1216]],
    ],
    // No green strips beside the streets here: [x, z, radius].
    town: [-30, 1270, 160],
    // Around the crossing and the entrances, where the map has only bare ground.
    paved: [
      [[-82, 1288], [-64, 1250], [-64, 1221], [-68, 1180], [-20, 1186], [12, 1182], [29, 1207], [8, 1224], [0, 1232], [-1, 1245], [15, 1302], [22, 1330], [14, 1350], [6, 1432], [0, 1430], [-16, 1392], [-26, 1371], [-34, 1364], [-28, 1352], [-40, 1316], [-52, 1282], [-61, 1280]],
      [[-82, 1288], [-93, 1275], [-150, 1317], [-142, 1342], [-80, 1297]],
      [[-192, 1294], [-178, 1284], [-158, 1306], [-156, 1328], [-170, 1326]],
    ],
  },
  // mapOnly: no file in src/stations belongs to this site, it only mends the map around a station that has the look of its line.
  // KLIA T1 (KT5): the map has a canopy here (style 7, 113 corners, 4.2 to 4.9 m above its own ground). Where it lies by the stairs of
  // exit A the street is higher, so it ends up as a big white slab at waist height.
  { id: 'klia-t1', mapOnly: true, codes: ['KT5'], hide: [[-846.1, 44560.8, 5]] },
];

const byCode = new Map(SITES.flatMap((s) => s.codes.map((c) => [c, s])));
export const siteOf = (st) => Object.values(st.codes).map((c) => byCode.get(c)).find(Boolean) ?? null;

// The ways to the street of a station: the real ones where we know them.
export function exitsOf(st) {
  const { exits } = siteOf(st) ?? {};
  return Object.values(st.codes).map((c) => exits?.[c]).find(Boolean) ?? st.exits;
}

// The columns below a station, as [along the platform, across it].
export function columnsOf(st) {
  const { columns } = siteOf(st) ?? {};
  if (!columns || !st.columns) return st.columns;
  return st.columns.flatMap(([u, v]) => {
    const [x, z] = toWorld(st, u, v), found = columns.find(([p]) => Math.hypot(x - p[0], z - p[1]) <= 0.12);
    if (!found) return [[u, v]];
    if (!found[1]) return [];
    const dx = found[1][0] - st.x, dz = found[1][1] - st.z;
    return [[dx * st.tx + dz * st.tz, dz * st.tx - dx * st.tz]];
  });
}

// Puts a map tile right, straight after it was unpacked.
export function mend(tile, sites = SITES) {
  const { ox, oz } = tile, x0 = ox - 100, z0 = oz - 100, x1 = ox + TILE + 100, z1 = oz + TILE + 100;
  for (const site of sites) {
    const near = ([x, z]) => x > x0 && x < x1 && z > z0 && z < z1, mine = ([x, z]) => Math.floor(x / TILE) === tile.tx && Math.floor(z / TILE) === tile.tz;
    const hide = site.hide?.filter(near) ?? [], cut = site.cut?.filter(near) ?? [];
    const within = (x, z) => ([cx, cz, r]) => Math.hypot(ox + x - cx, oz + z - cz) < r;
    if (hide.length) {
      tile.buildings = tile.buildings.filter(({ rings: [ring] }) => {
        let x = 0, z = 0;
        for (let i = 0; i < ring.length; i += 2) {
          x += (ring[i] * 2) / ring.length;
          z += (ring[i + 1] * 2) / ring.length;
        }
        return !hide.some(within(x, z));
      });
    }
    if (cut.length) {
      tile.roads = tile.roads.filter(({ cls, lift, pts, n }) => {
        if (cls !== ROAD.steps || lift) return true;
        const a = within(pts[0], pts[1]), b = within(pts[n * 2 - 2], pts[n * 2 - 1]);
        return !cut.some((c) => a(c) && b(c));
      });
    }
    for (const [from, to] of site.move?.filter(([p]) => near(p)) ?? []) {
      for (const { cls, pts, n, lift } of tile.roads) {
        if (cls <= ROAD.service || !lift !== !to[2]) continue;
        for (let i = 0; i < n; i++) {
          if (Math.hypot(ox + pts[i * 2] - from[0], oz + pts[i * 2 + 1] - from[1]) > 0.12) continue;
          pts[i * 2] = to[0] - ox;
          pts[i * 2 + 1] = to[1] - oz;
          if (lift) lift[i] = to[2];
        }
      }
    }
    // Is a point of the tile at a place of the map?
    const at = (x, z, [px, pz]) => Math.hypot(ox + x - px, oz + z - pz) <= 0.12;
    // The direction comes first, while the points are still where the map has them.
    for (const [x1, z1, x2, z2] of site.oneway?.filter(near) ?? []) {
      for (const e of tile.roads) {
        const { cls, pts, n, lift } = e, is = (i, x, z) => at(pts[i * 2], pts[i * 2 + 1], [x, z]);
        if (cls > ROAD.service) continue;
        if (!(is(0, x1, z1) && is(1, x2, z2))) {
          if (!(is(n - 1, x1, z1) && is(n - 2, x2, z2))) continue;
          // A one-way road runs from its first point to its last, so this one is turned round.
          e.pts = pts.map((_, i) => pts[i ^ 1]).reverse(); // the points from the end, each still x before z
          e.lift = lift && lift.slice().reverse();
          [e.a, e.b, e.ta, e.tb] = [e.b, e.a, e.tb, e.ta];
        }
        e.flags |= ONEWAY;
      }
    }
    const shifts = site.roads?.filter(([p]) => near(p)) ?? [];
    if (shifts.length) {
      for (const { cls, pts, n, lift } of tile.roads) {
        if (cls > ROAD.service || lift) continue;
        for (let i = 0; i < n; i++) {
          // Looked up once for each point: one that has moved is not moved again.
          const to = shifts.find(([p]) => at(pts[i * 2], pts[i * 2 + 1], p))?.[1];
          if (!to) continue;
          pts[i * 2] = to[0] - ox;
          pts[i * 2 + 1] = to[1] - oz;
        }
      }
    }
    const cols = site.columns?.filter(([p]) => near(p)) ?? [];
    if (cols.length) {
      // A new list: the old one belongs to the data of the map. A column that goes to another tile stays in this one.
      const c = tile.columns, list = [];
      for (let i = 0; i < c.length; i += 6) {
        const found = cols.find(([p]) => at(c[i] / 10, c[i + 1] / 10, p));
        if (!found) list.push(...c.slice(i, i + 6));
        else if (found[1]) {
          const [x, z, legs = c[i + 5] / 10] = found[1];
          list.push(Math.round((x - ox) * 10), Math.round((z - oz) * 10), c[i + 2], c[i + 3], c[i + 4], Math.round(legs * 10));
        }
      }
      tile.columns = list;
    }
    for (const line of site.links?.filter(([p]) => mine(p)) ?? []) {
      tile.roads.push({
        cls: ROAD.path, flags: LIFTED | BRIDGE, name: -1, width: 2.4, lanes: 0, a: -1, b: -1, ta: 0, tb: 0, n: line.length,
        pts: Float32Array.from(line.flatMap(([x, z]) => [x - ox, z - oz])), lift: Float32Array.from(line, (p) => p[2]),
      });
    }
    if (site.town) {
      for (const e of tile.roads) for (let i = 0; i < e.n && !e.town; i++) e.town = Math.hypot(ox + e.pts[i * 2] - site.town[0], oz + e.pts[i * 2 + 1] - site.town[1]) < site.town[2];
    }
    for (const ring of site.paved ?? []) {
      const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
      if (Math.max(...xs) < ox || Math.min(...xs) > ox + TILE || Math.max(...zs) < oz || Math.min(...zs) > oz + TILE) continue;
      tile.areas.push({ kind: AREA.plaza, rings: [Float32Array.from(ring.flatMap(([x, z]) => [x - ox, z - oz]))] });
    }
  }
  return tile;
}
