// What the map has wrong, or lacks, around a station that has a file of its own in src/stations. See the README there.
//
// codes: the stations. exits: their real ways to the street, instead of those the data script made up: for stations
// below ground x, z and the direction a in which the stairs lead down, for the others { u, side, out, dir } as in station.js.
// hide: buildings and canopies of the map that the file builds itself, as circles [x, z, radius] around their corners' middle.
// cut: steps of the map that are really below ground, or part of a station: gone when both ends lie in the circle.
// links: raised footways that the map lacks. Each joins points [x, z, metres above the ground].
// move: puts a point of a footpath somewhere else, so that it goes around an entrance: [x, z] becomes [x, z]. A third
// number is the new height of a raised one, in metres above the ground.
// town: a circle where pavements reach up to the kerb, without the green strips of other streets.
// yellow: a circle where the stripes of crossings are yellow, and how wide they are: [x, z, radius, width].
// steel: raised footpaths that the file of the station draws itself, [x, z, radius]. Their floor and walls to walk on stay.
// tall: how high buildings really are, by the middle of their corners: [x, z, radius, metres].
// paved: squares that the map lacks, each with its corners.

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
    hide: [
      [-174.9, 1303.1, 3], [-125.5, 1321, 6], [4.4, 1219.6, 5], [0, 1200.4, 4], [-55.6, 1216.6, 3],
      [94.2, 1146.4, 4], // Fahrenheit 88: a made-up 16 m strip of shops stands 7 m in front of its west end.
    ],
    cut: [[-167.5, 1314, 11], [-53, 1226, 11], [-4, 1205, 8], [-2, 1225, 8], [-111.6, 1310.5, 16], [-35.2, 1290.4, 12.5], [-1.7, 1280.9, 12]],
    // From the ticket hall of the monorail straight to the bridges to Lot 10 and Sungei Wang.
    links: [[[2.7, 1322.66, 6.57], [9.2, 1323, 5.8]]],
    // The footbridges in this circle are made of steel, in src/stations/bukitbintang/bridges.js: [x, z, radius].
    steel: [-2, 1335, 45],
    move: [
      [[-25.2, 1323.7], [-13.8, 1327.85, 6.35]],
      [[-58, 1221.1], [-63.4, 1219.6]], [[-63.2, 1203.7], [-63.6, 1206]], [[-60.1, 1202.7], [-61.7, 1207.3]], [[-60, 1202.5], [-61.5, 1207.6]], [[-56.9, 1215.1], [-60, 1210.6]], [[-55.4, 1216.7], [-61.6, 1212]],
      [[-172.7, 1306.4], [-181.8, 1294.5]], [[1, 1200.5], [9.4, 1192.4]], [[4.4, 1221.6], [8.2, 1219.7]], [[3.1, 1222.5], [9.7, 1216]],
    ],
    // No green strips beside the streets here: [x, z, radius].
    town: [-30, 1270, 160],
    yellow: [-50, 1236, 60, 4.2],
    // Lot 10, WOLO and Yayasan Selangor, measured in Street View.
    tall: [[33.4, 1277.6, 2, 34], [1.6, 1175.2, 2, 68], [-57, 1299.4, 2, 50], [43.6, 1353.7, 2, 27], [30.3, 1371.1, 2, 5.2]],
    // Around the crossing and the entrances, where the map has only bare ground.
    paved: [
      [[-82, 1288], [-64, 1250], [-64, 1221], [-68, 1180], [-20, 1186], [12, 1182], [29, 1207], [8, 1224], [0, 1232], [-1, 1245], [15, 1302], [22, 1330], [14, 1350], [6, 1432], [0, 1430], [-16, 1392], [-26, 1371], [-34, 1364], [-28, 1352], [-40, 1316], [-52, 1282], [-61, 1280]],
      [[-82, 1288], [-93, 1275], [-150, 1317], [-142, 1342], [-80, 1297]],
      [[-192, 1294], [-178, 1284], [-158, 1306], [-156, 1328], [-170, 1326]],
      // Fahrenheit 88: the pavement of 7.6 m (to its red kerb) along the front, round the corner and along the side street.
      [[71.4, 1168.2], [130.1, 1122.4], [135.4, 1119.5], [141.3, 1118.3], [147.4, 1119.1], [152.8, 1121.6], [157.3, 1125.8], [183.5, 1158.9], [177.7, 1163.5], [151.4, 1130.3], [148.7, 1127.8], [145.3, 1126.2], [141.6, 1125.7], [137.9, 1126.4], [134.6, 1128.2], [75.9, 1174]],
      // Starhill: the pavement of 6 m along its round corner and its front, under the plates.
      [[175.4, 1139.5], [168.6, 1129.7], [167.2, 1121.6], [173.1, 1114.9], [176.5, 1110.1], [182.6, 1102], [188.2, 1100.3], [238.9, 1095.7], [239.4, 1101.5], [189.4, 1106], [186.1, 1107], [183.3, 1109.5], [181.1, 1113.5], [179.7, 1118.2], [177.7, 1120], [174.9, 1120.8], [173, 1123.9], [174.1, 1127.5], [177.8, 1133.6], [180.2, 1136.2]],
    ],
  },
];

const byCode = new Map(SITES.flatMap((s) => s.codes.map((c) => [c, s])));
export const siteOf = (st) => Object.values(st.codes).map((c) => byCode.get(c)).find(Boolean) ?? null;

// The ways to the street of a station: the real ones where we know them.
export function exitsOf(st) {
  const { exits } = siteOf(st) ?? {};
  return Object.values(st.codes).map((c) => exits?.[c]).find(Boolean) ?? st.exits;
}

// Puts a map tile right, straight after it was unpacked.
export function mend(tile) {
  const { ox, oz } = tile, x0 = ox - 100, z0 = oz - 100, x1 = ox + TILE + 100, z1 = oz + TILE + 100;
  for (const site of SITES) {
    const near = ([x, z]) => x > x0 && x < x1 && z > z0 && z < z1, mine = ([x, z]) => Math.floor(x / TILE) === tile.tx && Math.floor(z / TILE) === tile.tz;
    const hide = site.hide?.filter(near) ?? [], cut = site.cut?.filter(near) ?? [];
    const within = (x, z) => ([cx, cz, r]) => Math.hypot(ox + x - cx, oz + z - cz) < r;
    const tall = site.tall?.filter(near) ?? [];
    if (hide.length || tall.length) {
      tile.buildings = tile.buildings.filter((b) => {
        const [ring] = b.rings;
        let x = 0, z = 0;
        for (let i = 0; i < ring.length; i += 2) {
          x += (ring[i] * 2) / ring.length;
          z += (ring[i + 1] * 2) / ring.length;
        }
        const right = tall.find(within(x, z));
        if (right && !b.min) b.h = right[3];
        return !hide.some(within(x, z));
      });
    }
    if (site.yellow && near(site.yellow)) {
      const [x, z, r, width] = site.yellow, here = (px, pz) => within(px, pz)([x, z, r]);
      for (const e of tile.roads) if (e.flags & ZEBRA && !e.lift && here(e.pts[0], e.pts[1])) Object.assign(e, { width, flags: e.flags | ONEWAY }); // see roadMaterial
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
    for (const line of site.links?.filter(([p]) => mine(p)) ?? []) {
      tile.roads.push({
        cls: ROAD.path, flags: LIFTED | BRIDGE, name: -1, width: 2.4, lanes: 0, a: -1, b: -1, ta: 0, tb: 0, n: line.length,
        pts: Float32Array.from(line.flatMap(([x, z]) => [x - ox, z - oz])), lift: Float32Array.from(line, (p) => p[2]),
      });
    }
    if (site.steel) {
      const [x, z, r] = site.steel;
      for (const e of tile.roads) e.steel = e.cls === ROAD.path && !!e.lift?.every((h, i) => h > 5 && Math.hypot(ox + e.pts[i * 2] - x, oz + e.pts[i * 2 + 1] - z) < r);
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
