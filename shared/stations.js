// What the map has wrong, or lacks, around a station that has a file of its own in src/stations. See the README there.
//
// codes: the stations (none for a street, such as Jalan Panggong). exits: their real ways to the street, instead of those the data script made up: for stations
// below ground x, z and the direction a in which the stairs lead down, for the others { u, side, out, dir } as in station.js.
// hide: buildings and canopies of the map that the file builds itself, as circles [x, z, radius] around their corners' middle.
// cut: steps of the map that are really below ground, or part of a station: gone when both ends lie in the circle.
// links: raised footways that the map lacks. Each joins points [x, z, metres above the ground]; `wide(line, metres)` gives one a width. `stairs(line)` makes a flight of steps, `own(line)` leaves its look to the file of the station.
// drop: footways and steps of the map, raised or on the ground, that do not exist or are made new in `links`: [x, z, x, z] are the first two points.
// move: puts a point of a footpath somewhere else, so that it goes around an entrance: [x, z] becomes [x, z]. A third
// number is the new height of a raised one, in metres above the ground.
// oneway: roads for cars that are one-way in reality, each as [x, z, x, z]: its first two points the way the cars drive.
// A road that the map has the other way round is turned round.
// roads: puts a point of roads for cars somewhere else, for all roads there but flyovers: [x, z] becomes [x, z].
// broad: how wide a road for cars really is, by its first two points: [x, z, x, z, metres]. The roads that meet it at its ends start farther out then.
// columns: puts a column of a track, a flyover or a station somewhere else: [x, z] becomes [x, z]. Without a second place it is
// gone. For those of a track a third number is the new legs, 0 for one column right below it, see feet() in src/world/roads.js.
// In oneway, stripes, broad, roads and columns a place is always where the map has it, not where one of these fields puts it.
// town: a circle where pavements reach up to the kerb, without the green strips of other streets.
// stripes: a crossing whose stripes are only between the kerbs, by its first point: [x, z, metres without stripes at its beginning, and at its end]. Without the two numbers it has none at all.
// yellow: a circle where the stripes of crossings are yellow, and how wide they are: [x, z, radius, width].
// stones: the same for white ones that the file of the street covers with small stones. The stripes of the map show only from high up there. At both kinds the file lays the ground beside the road.
// smooth: the same for a crossing without stripes. The city paints nothing there, the file draws all of it.
// unlit: street lamps of the city that do not stand there, as circles [x, z, radius]. lit: where the file sets up lamps of its own, [x, z]: their light falls on the ground at night.
// crossing: one that was measured and is not made from the roads of the map, see shared/crossing.js. The zebra crossings of the map there stay as ways on foot,
// and `roads`, `broad` and `move` have to lead the streets and these ways to it.
// halls: a raised station whose ticket hall is longer or shorter than the usual 42 m, by its code: [from, to] along the platforms, in metres
// from the middle. The file of the station says what stands in it (`inside`), see src/stations/README.md.
// steel: raised footpaths that the file of the station draws itself, [x, z, radius]. Their floor and walls to walk on stay.
// covered: footbridges and walks of the map that have a roof in reality, [x, z, radius]: raised footpaths that lie in the circle
// with all their points get a roof on posts over their rails (not the `own` ones of a file, and nothing on the ground).
// tall: how high buildings really are, by the middle of their corners: [x, z, radius, metres].
// corners: puts a corner of a building somewhere else: [x, z] becomes [x, z]. Without a second place it is taken out, so that a notch becomes a straight wall.
// A corner of the map counts when it is within 0.2 m of the first place.
// style: the look of a building that the map draws wrong, by the middle of its corners: [x, z, radius, STYLE]. A "shop" of 4200 m2 or more is drawn as a
// shopping centre, with made-up shop names and posters: for a real mall or station that is wrong, so it gets a look without them. A fifth number, 0 to 1, chooses its colour and
// its kind of windows, which else depend on where it stands, see `seed` in src/world/buildings.js.
// through: where a way on foot leads through buildings of the map: [x, z, x, z, half its width, height of its floor and of its roof in the world]. They are
// cut open there, see through.js.
// paved: squares that the map lacks, each with its corners.
// brick: the same for ground that is paved with red brick, painted into the ground: it needs no triangles.
// floors: ground that the file of the station lays itself, each with its corners, none of them bent inwards. The streets and footpaths of the map are
// not drawn there (from high up they would show through the slabs), but everybody can still walk there and the guide knows them.

import { betterExits } from './exits.js';
import { toWorld } from './station.js';
import { TILE } from './geo.js';
import { AREA, BRIDGE, ONEWAY, ROAD, STYLE, ZEBRA } from './kinds.js';
import { BUKITBINTANG } from './crossing.js';
import { amid } from './links.js';
import { through } from './through.js';

const LIFTED = 64;

// A link that is wider than the usual 2.4 m, and one that is a flight of steps.
const wide = (line, width) => Object.assign(line, { width });
const stairs = (line) => Object.assign(line, { steps: true });
// A link whose look the file of the station draws itself (like `steel`); only its walls to walk against stay.
const own = (line) => Object.assign(line, { own: true });

export const SITES = [
  {
    id: 'bukitbintang', codes: ['KG18A', 'MR6'],
    // Entrances as in OpenStreetMap (24 December 2026), with the stairs at the open end as in Street View. Entrance B of the MRT is not open.
    exits: {
      KG18A: [
        // Right over the ways up from the hall (EXITS in src/stations/bukitbintang/plan.js, a test compares them): one walks straight through from the street to the hall.
        // For that A, C and F stand 0.4, 1 and 1.9 m beside where the map has them.
        { name: 'A', x: -178.21, z: 1299.88, a: 0.9075 }, { name: 'C', x: -103.86, z: 1305.43, a: 2.4783 }, { name: 'D', x: 3.57, z: 1219.42, a: 2.49, mouth: { foot: [-10.08, -3.05], front: [-5.7, -3.05], inside: [-5.7, -0.6], w: 2.28 } },
        { name: 'E', x: 4.38, z: 1196.54, a: 2.4783 }, { name: 'F', x: -57.68, z: 1217.53, a: 1.2369 },
      ],
      MR6: [{ name: 'C', u: 15.4, side: 1, out: 4.6, dir: 1 }, { name: 'A', u: 16, side: -1, out: 11.5, dir: 1 }],
    },
    // Lot 10: its north front and its round corner. The map has them too near to Pintu D (3.9 m from wall to wall): in two photos of 2017 they are 7.3 m
    // apart. The same places are in LOT10 in src/stations/bukitbintang/lot10.js, and a test checks it.
    corners: [
      [[28.2, 1208.6], [30.21, 1211.3]], [[11.7, 1221], [13.83, 1223.8]], [[7.1, 1225], [9.16, 1227.36]], [[3.5, 1229], [5.57, 1230.64]], [[0.6, 1233.8], [2.61, 1234.5]],
      [[-1.3, 1238.7], [0.39, 1238.83]], [[-2, 1243.5], [-1.04, 1243.48]], [[-2.1, 1248.2], [-1.62, 1248.31]], [[-1.4, 1253.3], [-1.34, 1253.17]],
    ],
    // This front is not flat: before the door of the mall it bends back to a bay, see src/stations/bukitbintang/lot10door.js.
    through: [[12.58, 1223.24, 21.98, 1235.56, 8.55, 0, 59.75]],
    hide: [
      [-174.9, 1303.1, 3], [-125.5, 1321, 6], [4.4, 1219.6, 5], [0, 1200.4, 4], [-55.6, 1216.6, 3],
      [94.2, 1146.4, 4], // Fahrenheit 88: a made-up 16 m strip of shops stands 7 m in front of its west end.
      // Pavilion: the low canopy in the gate (it hides the glass wall) and the one on the corner of the tall tower.
      [171, 1048, 3], [122.1, 1091.5, 3],
      // Sungei Wang: the three canopies of the map along its front. sungeiwang.js builds the covered way itself.
      [-20.8, 1376.5, 4], [0.8, 1422.3, 4], [13.9, 1457.7, 4],
    ],
    cut: [[-167.5, 1314, 11], [-53, 1226, 11], [-4, 1205, 8], [-2, 1225, 8], [-111.6, 1310.5, 16], [-35.2, 1290.4, 12.5], [-1.7, 1280.9, 12]],
    // The walkways between the monorail station, Lot 10 and Sungei Wang. Heights as in the game: the hall 6.4 m over the street, the bridge over
    // Jalan Sultan Ismail 5.8 (in reality 7.9 and 6.1, and ten more steps down inside, see docs/handover/bukitbintang.md, chapter 6).
    // The lines are the same in BRIDGES in src/stations/bukitbintang/bridges.js, and a test checks it.
    links: [
      [[2.7, 1322.66, 6.57], [9.2, 1323, 6.4]], // from the east door of the hall to the walkway
      [[-13.74, 1327.83, 6.35], [-16.6, 1328.73, 6.35], [-23.45, 1328.95, 6.0]], // from the west door to the ramp, a little below its top
      [[8.9, 1307.7, 6.4], [6.7, 1313.5, 6.4], [9.2, 1323, 6.4], [11.7, 1332.6, 6.4], [14.2, 1342.2, 6.4]], // the walkway to platform B, with the east hall at its start
      wide([[8.9, 1307.7, 6.4], [14.9, 1306, 6.4]], 6.4), // the level bridge into Lot 10
      [[14.2, 1342.2, 6.4], [15.4, 1341.65, 6.4]], stairs([[15.4, 1341.65, 6.4], [19.3, 1339.9, 8.5]]), // 13 steps up
      [[19.3, 1339.9, 8.5], [22.1, 1338.65, 8.5]], stairs([[22.1, 1338.65, 8.5], [27.4, 1336.3, 11.1]]), // the landing, then the flights
      [[14.2, 1342.2, 6.4], [10.7, 1343.75, 6.4]], stairs([[10.7, 1343.75, 6.4], [9.4, 1344.33, 5.8]]), [[9.4, 1344.33, 5.8], [4.5, 1346.5, 5.8], [0, 1348.5, 5.8]], // four steps down, then over the street
      [[-25.2, 1323.7, 6.1], [-23.45, 1328.95, 6.0], [-21.7, 1334.2, 5.8], [-18.3, 1344.7, 5.8], [-14.8, 1355.1, 5.8]], // the ramp up to the west hall
      // Under the bridge to Sungei Wang: a wide staircase of 12 steps from the street up 2 m, and a landing before the lower door of the mall.
      own(wide(stairs([[-23.1, 1357.24, 0], [-26.88, 1360.2, 2]]), 4)), own(wide([[-26.88, 1360.2, 2], [-29.09, 1361.93, 2]], 4)),
    ],
    // What the map has there instead: one line from the hall to the landing, with the steps of Lot 10 and the stairs down to a street that is not there.
    drop: [[6.7, 1313.5, 9.2, 1323], [6.7, 1313.5, 5.5, 1308.6], [7.6, 1308.1, 8.9, 1307.7], [8.9, 1307.7, 14.9, 1306], [12.2, 1304.4, 14.9, 1306], [14.2, 1342.2, 4.5, 1346.5], [27.4, 1336.3, 29.3, 1335.4], [28.3, 1337.6, 24, 1339.9], [-25.2, 1323.7, -21.7, 1334.2],
      // The bare ramp of the map from the street up to the door of the bridge, and its steps. In reality the stairs at the street lead into the mall, not up to the bridge.
      [-18.5, 1355.2, -30.8, 1364.4], [-30.8, 1364.4, -30.1, 1365.2], [-30.1, 1365.2, -29.3, 1365.9]],
    // The footbridges in this circle are made of steel, in src/stations/bukitbintang/bridges.js: [x, z, radius].
    steel: [-2, 1335, 45],
    move: [
      [[-58, 1221.1], [-63.4, 1219.6]], [[-63.2, 1203.7], [-63.6, 1206]], [[-60.1, 1202.7], [-61.7, 1207.3]], [[-60, 1202.5], [-61.5, 1207.6]], [[-56.9, 1215.1], [-60, 1210.3]], [[-55.4, 1216.7], [-60.35, 1210.7]],
      [[-172.7, 1306.4], [-181.8, 1294.5]], [[1, 1200.5], [9.4, 1192.4]], [[4.4, 1221.6], [8.2, 1219.7]], [[3.1, 1222.5], [9.7, 1216]],
      [[-99.7, 1302.6], [-96.3, 1299.8]], [[-91.4, 1300], [-90.75, 1300.8]], [[-130.2, 1330.8], [-129.7, 1331.5]], // the last two: the footpath along the long glass house of Pintu C
      // The ways over the crossing, to where its stripes really are, see shared/crossing.js: north, from McDonald's to Lot 10 (the diagonals meet on it), the
      // other diagonal, south, west, east, and over the two lanes that turn off to the left.
      [[-35.9, 1220.6], [-33, 1218.9]], [[-39.4, 1223.2], [-38.6, 1223.8]], [[-46.4, 1228], [-45.8, 1230.1]], [[-48.9, 1229.7], [-47.9, 1232.6]], [[-35.2, 1220.1], [-31.9, 1217.9]],
      [[-39.4, 1234.8], [-35.8, 1234.2]], [[-36.5, 1234.7], [-34.5, 1234.15]], [[-33, 1234.7], [-33, 1234.05]], [[-30.4, 1234.6], [-30.4, 1233.9]],
      [[-33.8, 1222.3], [-30, 1221.7]], [[-33.8, 1222.1], [-29.9, 1221.5]], [[-37.6, 1230.4], [-33.7, 1229.8]], [[-42.6, 1241.9], [-39, 1241.3]], [[-45.8, 1248.9], [-41.9, 1247.8]],
      [[-42.7, 1251.9], [-42.3, 1254]], [[-39.9, 1250.2], [-39, 1251.9]], [[-36.9, 1248.4], [-36, 1249.6]], [[-32.6, 1245.8], [-31, 1245.9]], [[-25, 1241.2], [-22.6, 1239.6]],
      [[-52.7, 1239.3], [-50.8, 1237.7]], [[-51, 1247.4], [-48.3, 1246.2]], [[-50.3, 1250.6], [-46.5, 1253]], [[-22.1, 1229.1], [-18.7, 1229.4]], [[-23, 1226.8], [-20.2, 1226.3]], [[-26.9, 1218], [-25.9, 1216.2]],
      [[-48.4, 1256.1], [-43.9, 1256.3]], [[-48.7, 1260], [-44.5, 1259.3]], [[-49.2, 1262.5], [-45.1, 1262.5]],
      [[-29.5, 1208.8], [-28.3, 1207.9]], [[-28.8, 1207.6], [-27.8, 1207]], [[-28, 1206.3], [-27, 1205.7]], [[-26.4, 1203.7], [-25.4, 1203]],
      // Between them and on to the pavements, around the posts and plants there: McDonald's, Lot 10, the islands, Redland, WOLO.
      [[-53.8, 1234.6], [-53.8, 1233.3]], [[-48.2, 1234.9], [-47.9, 1233.2]], [[-17.3, 1236.2], [-20.2, 1233.3]],
      [[-48.5, 1253.6], [-43, 1254.1]], [[-27.6, 1214.1], [-26, 1213.6]], [[-49.9, 1267.5], [-48.1, 1267.5]], [[-33.3, 1195.7], [-27.7, 1197.2]], [[-36.4, 1188.5], [-34.7, 1188]],
    ],
    // The road under the monorail, chapter 7.5 of docs/handover/bukitbintang.md: two one-way roads with a planted strip between them. The one on the Lot 10 side
    // runs south and lies about 6 m too far west in the map, right under the track; the one on the Sungei Wang side runs north already. Taken from
    // tests/moved.test.js, where it is tried against the map. North of the crossing, seen in Street View (Jun 2024, May 2024): the west carriageway
    // runs north, the east one south, with arrows on the road and the cars facing the right way; the map has the east one the wrong way round.
    // The corner moves 8.9 m along Jalan Bukit Bintang because the road moves east. Up to 40 m from the crossing the streets follow the kerbs that were measured there,
    // see shared/crossing.js.
    oneway: [
      [-36, 1236.8, -32.6, 1245.8], [-32.6, 1245.8, 0, 1348.9], [0, 1348.9, 15.7, 1398.6], [15.7, 1398.6, 21.4, 1417.6],
      [-39.4, 1223.2, -37.6, 1230.4], [-52.5, 1171.2, -47.6, 1189.7], [-54.8, 1162.7, -52.5, 1171.2], [-61.1, 1139.8, -59.8, 1147.3],
    ],
    roads: [
      // Lot 10 side, from the crossing southwards. Behind the last column it runs into the map again.
      [[-36, 1236.8], [-30.4, 1229.9]], [[-32.6, 1245.8], [-24.3, 1246]], [[0, 1348.9], [0, 1329]], [[15.7, 1398.6], [21.6, 1398.6]],
      [[21.4, 1417.6], [27, 1417.6]], [[27.6, 1437.1], [33.5, 1437.1]], [[35.3, 1461.5], [38.5, 1461.5]],
      // Sungei Wang side.
      [[6.4, 1403.2], [10, 1403.2]], [[0, 1382.9], [0, 1371]], [[-10.6, 1349.3], [-6.8, 1349.3]], [[-11.2, 1347.4], [-7.4, 1347.4]],
      [[-19.1, 1322.3], [-15.2, 1322.3]], [[-34.5, 1266.4], [-31.7, 1266.4]], [[-37.4, 1258.1], [-33.45, 1258.1]], [[-39.9, 1250.2], [-35.9, 1250.2]],
      // The first corner above slides along Jalan Bukit Bintang. These points of that street make room, so that it stays straight.
      [[-28.3, 1230.9], [-25.4, 1226.1]], [[-33, 1234.7], [-27.9, 1228]], [[-23, 1226.8], [-22.9, 1224.3]], [[-42.6, 1241.9], [-39.9, 1236.9]], [[-51, 1247.4], [-51, 1246]], [[-73.4, 1262.7], [-73.4, 1264.4]],
      // The lanes that leave this corner northwards go east with it, and so miss the column there. North of the crossing the road keeps 5.3 m
      // from the axis of the track (Street View, Jun 2024: a narrow median with the columns, then the lanes) and does not cut back under it.
      [[-36.5, 1234.7], [-31.9, 1226]], [[-37.6, 1230.4], [-33.6, 1222.1]], [[-39.4, 1223.2], [-34.9, 1218.4]],
      [[-47.6, 1189.7], [-44.6, 1189.7]], [[-52.5, 1171.2], [-49.1, 1171.2]],
      // The other half north of the crossing, and the two lanes that turn off to the left there: in front of Plaza Redland and in front of WOLO.
      [[-46.4, 1228], [-42.8, 1228]], [[-44.6, 1234.8], [-41, 1233.3]], [[-56.2, 1194.9], [-54.3, 1194.9]],
      [[-39.2, 1263.3], [-38.5, 1262]], [[-42.7, 1261.2], [-42.7, 1260]], [[-48.7, 1260], [-48.7, 1258.9]], [[-58.5, 1259.8], [-58.5, 1259.5]], [[-65.3, 1260.4], [-65.3, 1261.6]],
      [[-22.8, 1208.8], [-22.8, 1208]], [[-28, 1206.3], [-27, 1205.6]], [[-36.2, 1196.4], [-33.6, 1196.9]], [[-40, 1190], [-37.9, 1189.6]],
    ],
    // Jalan Sultan Ismail beside the crossing, from kerb to kerb: north of it the half on the side of McDonald's, south of it the one in front of Plaza Redland.
    broad: [[-46.4, 1228, -56.2, 1194.9, 9.3], [-42.6, 1241.9, -44.6, 1234.8, 9.3], [-34.5, 1266.4, -37.4, 1258.1, 8.9], [-39.9, 1250.2, -42.6, 1241.9, 8.9]],
    // The columns of the track, to where the real ones stand (chapter 7.2), and those of the station: moved or, without a second place, taken away
    // (the real ones below the station are in boxes and under the deck, see shell.js).
    columns: [
      [[-41, 1217.5], [-40.8, 1213.8, 0]], [[-31.5, 1245.7], [-27.8, 1253.2, 0]], [[-21.8, 1274.1], [-20.3, 1278.9, 0]],
      [[5.3, 1360.6], [3.9, 1359.6, 0]], [[14, 1389.4], [12, 1386, 0]], [[25.6, 1427.7], [21.4, 1416.1, 0]], [[34.4, 1456.4], [30.5, 1444.8, 0]],
      [[2.9, 1328.5], [-3.7, 1332.6]], [[-0.7, 1317], [-8.8, 1315.9]], [[-7.9, 1294.1], [-15, 1295.8]], [[-4.3, 1305.6]], [[-11.5, 1282.7]],
    ],
    // No green strips beside the streets here: [x, z, radius].
    town: [-30, 1270, 160],
    yellow: [-50, 1236, 60, 4.2],
    crossing: BUKITBINTANG,
    // Lot 10, WOLO and Yayasan Selangor, measured in Street View.
    // The last two: the block between Pintu C and the street, and the small one before its corner. The satellites saw 2 to 8 m there, no house of four floors.
    tall: [[33.4, 1277.6, 2, 34], [1.6, 1175.2, 2, 68], [-57, 1299.4, 2, 50], [43.6, 1353.7, 2, 35.6], [30.3, 1371.1, 2, 5.2], [-97.1, 1333.2, 2, 8.2], [-73.1, 1279.8, 2, 8.2]],
    // The passage between Pintu D and Lot 10, see src/stations/bukitbintang/passage.js. A test compares them.
    floors: [[[25.71, 1205.4], [30.21, 1211.3], [0.28, 1239.18], [-6.66, 1230.09]]],
    // Around the crossing and the entrances, where the map has only bare ground.
    paved: [
      [[-82, 1288], [-64, 1250], [-64, 1221], [-68, 1180], [-20, 1186], [12, 1182], [33.3, 1212.5], [10.8, 1229.6], [4.5, 1237.1], [0.9, 1245.6], [15, 1302], [22, 1330], [14, 1350], [6, 1432], [0, 1430], [-16, 1392], [-26, 1371], [-34, 1364], [-28, 1352], [-40, 1316], [-52, 1282], [-61, 1280]],
      [[-82, 1288], [-93, 1275], [-150, 1317], [-142, 1342], [-80, 1297]],
      [[-192, 1294], [-178, 1284], [-158, 1306], [-156, 1328], [-170, 1326]],
      // Fahrenheit 88: the pavement of 7.6 m (to its red kerb) along the front, round the corner and along the side street.
      [[71.4, 1168.2], [130.1, 1122.4], [135.4, 1119.5], [141.3, 1118.3], [147.4, 1119.1], [152.8, 1121.6], [157.3, 1125.8], [183.5, 1158.9], [177.7, 1163.5], [151.4, 1130.3], [148.7, 1127.8], [145.3, 1126.2], [141.6, 1125.7], [137.9, 1126.4], [134.6, 1128.2], [75.9, 1174]],
      // Starhill: the pavement of 6 m along its round corner and its front, under the plates.
      [[175.4, 1139.5], [168.6, 1129.7], [167.2, 1121.6], [173.1, 1114.9], [176.5, 1110.1], [182.6, 1102], [188.2, 1100.3], [238.9, 1095.7], [239.4, 1101.5], [189.4, 1106], [186.1, 1107], [183.3, 1109.5], [181.1, 1113.5], [179.7, 1118.2], [177.7, 1120], [174.9, 1120.8], [173, 1123.9], [174.1, 1127.5], [177.8, 1133.6], [180.2, 1136.2]],
    ],
  },
  {
    id: 'klcc', codes: ['KJ10'],
    // The two street stairs in front of Suria KLCC as in OpenStreetMap (24 December 2026): they lead down to the tunnel
    // between Suria KLCC and Avenue K and face each other. The map's own steps there are gone.
    exits: { KJ10: [{ name: 'A', x: 124.2, z: -95.3, a: -2.923 }, { name: 'B', x: 101.1, z: -100.5, a: 0.266 }] },
    cut: [[112, -98, 16]],
    // The roof of the covered drive in front of Suria KLCC (way 567789248): the file draws its own canopy there.
    hide: [[108, -69, 14]],
  },
  {
    id: 'abdullahhukum', codes: ['KJ17'],
    // The footbridge to the north-west is covered (OpenStreetMap way 610108966).
    covered: [-4312, 4261, 25],
    // Entrances as in OpenStreetMap (25 December 2026): on the side of Jalan Bangsar, 12.8 and 45.6 m along the platforms. The first one moves
    // to 16 m, behind the stairs to the platform; the second is beyond the hall, so a gallery leads there. Both go down along the front.
    exits: { KJ17: [{ name: 'A', u: 16.05, side: -1, out: 6, dir: -1 }, { name: 'B', u: 45.6, side: -1, out: 6, dir: -1 }] },
    // The real hall is the whole building, 95 m long (OpenStreetMap). Where its middle lies along the platforms is not known: taken as the station's.
    halls: { KJ17: [-47.5, 47.5] },
    // A column of the viaduct 39 m from the middle would stand in that hall, with its beam 2 m over the floor. The legs of the station carry the
    // tracks there.
    columns: [[[-4285.3, 4293.5]]],
    // The slab of the map at 4.2 to 4.9 m over the end of the link bridge: abdullahhukum.js builds that part itself.
    hide: [[-4062, 4387, 12]],
    // The covered stairs along the front are the two exits now: these lines of the map would lie on top of them.
    drop: [[-4298.7, 4281.8, -4302.1, 4290.2], [-4302.1, 4290.2, -4303.3, 4293.1], [-4303.3, 4293.1, -4306.8, 4301.5], [-4306.8, 4301.5, -4307.9, 4304.5], [-4307.9, 4304.5, -4308.4, 4305.8]],
    // The steps from the bridge over Jalan Bangsar end at the top of exit B, as high as the floor of the hall (5 m).
    move: [[[-4298.7, 4281.8], [-4298.7, 4281.8, 5.04]]],
    // The link bridge from the east door of the hall to KL Eco City (src/stations/abdullahhukum.js draws it). The map lacks it. It begins as high
    // as the hall (38.4 m above the sea), goes down 3.4 m to the level of the long bridge (35 m: 7.1 m over the bank of the river, where the map
    // has the steps up to it) and runs on level. The points are the bridge of OpenStreetMap, 25 December 2026, seen from the platforms.
    links: [
      own(wide([[-4284.8, 4315.8, 6.47], [-4280.5, 4318.3, 6.83], [-4277.2, 4320.7, 7.13]], 3.2)),
      own(wide(stairs([[-4277.2, 4320.7, 7.13], [-4272.6, 4324.2, 4.1]]), 3.2)),
      own(wide([[-4272.6, 4324.2, 4.1], [-4264, 4334.4, 4.91], [-4266.2, 4346.3, 5.08], [-4256, 4353.2, 5.8], [-4244.7, 4357.3, 6.38], [-4235.3, 4360.7, 6.73], [-4225.9, 4364.1, 6.91], [-4216.5, 4367.5, 7.1], [-4202.8, 4368.9, 7.34], [-4189.1, 4370.3, 7.57], [-4175.5, 4371.7, 7.39], [-4158.1, 4373.8, 7.04], [-4149.7, 4376.8, 6.9], [-4138.5, 4377.5, 6.68], [-4127.4, 4378.1, 6.46], [-4116.3, 4378.8, 6.05], [-4105.2, 4379.4, 5.61], [-4094.1, 4380.1, 5.17], [-4083, 4380.8, 4.73], [-4073.5, 4383.8, 4.39], [-4064, 4386.9, 4.01], [-4054.5, 4390, 3.8], [-4039.7, 4393.3, 3.52]], 3.2)),
    ],
  },
  {
    id: 'bandarutama', codes: ['KG09'],
    // The walkway along the west side is covered (OpenStreetMap way 825111127).
    covered: [-10338, 1272, 95],
    // Entrances as in OpenStreetMap (25 December 2026): B 64 m beyond the middle of the platforms, where the covered link to 1 Utama begins, and
    // A at the head of the Parking Link Bridge to 1 Powerhouse, 53 m the other way (OpenStreetMap puts its node at the far end of that bridge,
    // 105 m away: a gallery cannot reach so far). Both go down on the side of the lane; the other side lies on the Lebuhraya Damansara-Puchong.
    exits: { KG09: [{ name: 'A', u: -53.4, side: -1, out: 4, dir: -1 }, { name: 'B', u: 63.9, side: -1, out: 4, dir: -1 }] },
    // The Parking Link Bridge of the map (5.8 m over the ground, from the end of the station to 1 Powerhouse): built again from the hall.
    drop: [[-10298.9, 1286.3, -10309.5, 1293.1]],
    // The two covered links from the doors of the hall (src/stations/bandarutama.js draws them; the map lacks them, or has them lower). The first goes
    // along the front of the station to the end wall of 1 Utama E, 69 m, level with the hall (49.6 m above the sea). The second goes down 3.5 m on
    // the 99 m to 1 Powerhouse, to the floor of the map's bridge there (5.8 m over the ground). The points are the ways of OpenStreetMap
    // ("Bandar Utama MRT - 1 Utama Passage", "Parking Link Bridge") moved to the doors of the hall; the heights are estimates.
    links: [
      own(wide([[-10337.22, 1225.59, 9.9], [-10342, 1228.4, 9.92], [-10352.7, 1225.8, 10.09], [-10362.2, 1209.3, 10.43], [-10370.7, 1194.6, 10.72], [-10379.7, 1179.2, 10.36]], 3.2)),
      own(wide([[-10318.75, 1257.41, 9.02], [-10323.5, 1260.2, 8.71], [-10327, 1272.2, 8.01], [-10326.1, 1286.7, 7.36], [-10320.6, 1300, 6.85], [-10322.4, 1303.8, 6.61], [-10322.3, 1308.2, 6.42], [-10321.2, 1313.3, 6.2], [-10318.6, 1318, 6.01], [-10304.5, 1348.8, 5.8]], 3.2)),
    ],
    // 1 Utama E: the map's block of 22 m is drawn as a shopping centre with made-up shop names and a poster. They are not real.
    style: [[-10469.4, 1056.2, 4, STYLE.office]],
  },
  {
    id: 'pasarseni', codes: ['KG16', 'KJ14'],
    // Looked up on 25 December 2026, see docs/places/pasarseni.md. The MRT has two street exits only: A on Jalan Sultan and B on
    // Jalan Sultan Mohamed (OpenStreetMap, klia2.info, Wikipedia). C is the covered bridge to the LRT and has no street. The old
    // list had the doors of the LRT (C, D) as street exits of the MRT. The LRT: D to Jalan Tun Tan Cheng Lock and E to the walkway.
    exits: {
      KG16: [{ name: 'A', x: -1640.52, z: 1698.24, a: -3.02 }, { name: 'B', x: -1785.7, z: 1742.06, a: 4.69 }],
      KJ14: [{ name: 'D', u: 27, side: -1, out: 1.5, dir: 1, board: 'exitD' }, { name: 'E', u: 0, side: -1, out: 1.5, dir: 1, board: 'exitE', open: [-0.6, 1.6] }],
    },
    // The map has a plain white block where the Sri Maha Mariamman Temple stands: the file builds the temple. It also has the roof over
    // Petaling Street as one grey slab 4.2 to 4.9 m over the ground, from gate to gate (and a small one at the north gate); it hid the
    // gates and the lamps of the curved roof that the file builds, so it goes. The last two are Entrance C and the bridge over the
    // road to the LRT, as closed blocks: one walks through both, see src/transit/walks/pasarseni.js.
    // The walkway from exit E goes over the river and on through this building (OpenStreetMap: footways, steps and stairs inside of it). What the inside
    // looks like is not known: it is only cut open around these ways.
    through: [
      [-1918, 1720, -1923.2, 1720, 5.2, 46.3, 50.4], // where the two walkways from the east meet
      [-1923, 1723.3, -1931, 1724.1, 1.6, 46.3, 50.4],
      [-1930.8, 1724.1, -1934.5, 1724.5, 1.6, 44.5, 50.4], // steps down
      [-1934.3, 1724.4, -1944.5, 1725.5, 1.6, 44.4, 48.5],
      [-1944.3, 1725.5, -1949.2, 1726.1, 1.6, 42.6, 48.5], // and again
      [-1948.4, 1716.5, -1947.4, 1727.6, 1.6, 42.4, 47], // out to the north
      [-1947.6, 1725, -1945.1, 1756.4, 1.6, 42, 47], // to the south
      [-1961.4, 1756.1, -1930.3, 1753.3, 1.6, 41.6, 46.6],
      [-1959.9, 1755, -1958.5, 1771, 1.6, 0, 46.6], [-1945.3, 1754, -1944.1, 1770, 1.6, 0, 46.6], [-1932, 1752.6, -1930.7, 1769, 1.6, 0, 46.6], // three stairs to the street
    ],
    hide: [[-1704.5, 1599, 8], [-1556.4, 1494.6, 3], [-1519.4, 1408.3, 3], [-1760, 1701.6, 3], [-1788.5, 1700, 3]],
    // Beside the river, 300 m north of the LRT station, a path runs right over the tracks up to a place where the footbridge to Dayabumi and three stairs meet
    // (OpenStreetMap, 30 December 2026). The map says nothing of heights: here all of it lay on the ground, across the cutting before the tunnel. Now the path leads up on
    // the roof of the tunnel, see "Pasar Seni" in shared/overtracks.js, to a level place 38.66 m above the sea. That is as low as trains allow. The stairs stand beside
    // the tunnel, up to 4.4 m from where the map has them, because it is as wide as the path and the stairs together.
    drop: [
      [-1854.1, 1408.2, -1851, 1408.4], [-1849.5, 1408.5, -1845.6, 1403.4], [-1850.9, 1405.5, -1849.5, 1408.5], [-1841.6, 1410.8, -1841.8, 1408.6], // to that place, from
      [-1852.6, 1401.6, -1850.9, 1405.5], [-1845.6, 1403.4, -1844.1, 1395.7], [-1841.8, 1420.3, -1841.6, 1410.8], // the stairs in the west, in the east and in the south
    ],
    move: [
      // The bridge is as high as that place, so the paths on both banks lead below it, as on the map. At its west end a ramp and stairs lead down to the square of
      // Dayabumi: that may be as high as the bridge in reality, here it is as low as the land around it.
      [[-1854.1, 1408.2], [-1855.06, 1407.69, 2.94]], [[-1867.1, 1407.2], [-1867.1, 1407.2, 3.5]], [[-1880, 1406.2], [-1880, 1406.2, 3.66]],
      [[-1892.9, 1405.2], [-1892.9, 1405.2, 3.12]], [[-1904.8, 1402.9], [-1904.8, 1402.9, 2.62]], [[-1907.9, 1402.2], [-1907.9, 1402.2, 2.27]],
      [[-1904.9, 1403.7], [-1904.95, 1404.1, 2.64]], [[-1905.6, 1408.5], [-1905.6, 1408.5, 0.69]], [[-1902.7, 1408.9], [-1902.7, 1408.9, 0.81]],
      [[-1849.5, 1408.5], [-1843.74, 1378.6]], [[-1848.4, 1402], [-1842.83, 1374]], // the path: only up to where the roof comes out of the ground
      [[-1852.6, 1401.6], [-1853.97, 1398.57]], [[-1844.1, 1395.7], [-1840.8, 1399.6]], [[-1840, 1376.7], [-1836.95, 1378.28]], [[-1841.8, 1420.3], [-1841.8, 1416.4]], // to the stairs
      [[-1854.5, 1401.1], [-1856.96, 1399.53]], [[-1854.9, 1411.3], [-1858.07, 1410.52]], // the one along the river, around the stairs
      [[-1855, 1418.1], [-1855.77, 1417.83]], [[-1855.3, 1426], [-1855.73, 1426.24]], [[-1854.6, 1432.8], [-1855.24, 1433.51]], // and beside the wall of the cutting, not on it
    ],
    links: [
      own(wide([[-1843.74, 1378.6, 0], [-1845.15, 1386, 0.69], [-1846.57, 1394, 1.43], [-1847.8, 1402, 2.16], [-1848.33, 1406.9, 2.59], [-1848.49, 1408.4, 2.64], [-1848.71, 1410.4, 2.69]], 9.4)), // the roof
      own(wide([[-1853.13, 1407.9, 2.85], [-1848.49, 1408.4, 2.64], [-1843.86, 1408.9, 2.44]], 0.6)), // across it, for the guide
      wide([[-1855.06, 1407.69, 2.94], [-1853.13, 1407.9, 2.85]], 2.2), wide([[-1843.86, 1408.9, 2.44], [-1841.93, 1409.11, 2.44]], 2.2), // on to it, from both sides
      stairs([[-1853.97, 1398.57, 0], [-1854.69, 1404.29, 2.84]]), [[-1854.69, 1404.29, 2.84], [-1855.06, 1407.69, 2.94]], // in the west
      stairs([[-1840.8, 1399.6, 0], [-1841.39, 1404.11, 2.2]]), [[-1841.39, 1404.11, 2.2], [-1841.93, 1409.11, 2.44]], // in the east
      stairs([[-1841.8, 1416.4, 0], [-1841.7, 1410.9, 2.44]]), [[-1841.7, 1410.9, 2.44], [-1841.93, 1409.11, 2.44]], // in the south
    ],
  },
  {
    id: 'merdeka', codes: ['KG17', 'AG8', 'SP8'],
    // Looked up on 25 December 2026, see docs/places/merdeka.md. Merdeka: A on the north and B on the south side of Jalan Hang
    // Jebat; D goes up into 118 Mall (here: its door on Jalan Hang Jebat, 5 m from the corner that OpenStreetMap has for it, so that all of it
    // is in one wall; the stairs go down inside the mall); C is the covered link to Plaza Rakyat and has no street.
    // Plaza Rakyat has one way out: the covered bridge towards Pudu Sentral (the old list had a second, made-up one).
    exits: {
      KG17: [{ name: 'A', x: -1051.71, z: 1712.64, a: 6.29 }, { name: 'B', x: -971.68, z: 1796.7, a: 2.75 }, { name: 'D', x: -1076.37, z: 1755.9, a: 2.0054 }],
      AG8: [{ name: 'A', u: -46.38, side: 1, out: 6.5, dir: -1 }],
      SP8: [{ name: 'A', u: -46.38, side: 1, out: 6.5, dir: -1 }],
    },
    // The map has plain blocks for the stadiums: Stadium Negara (the round building and its curved front) and Stadium Merdeka (one
    // block of 28 000 m2, and the grandstand on its west side as a second block of 94 m x 31 m, 23.8 m high: the city drew it as a block of
    // flats). The files in src/stations/merdeka build them. Circles around the middle of the corners.
    hide: [[-972, 1896, 8], [-941, 1847, 8], [-1214, 2049, 12], [-1264.7, 2033.8, 6]],
    // The door D in the front of 118 Mall, with the stairs behind it, see portal() in src/stations/merdeka/entrances.js.
    through: [[-1073.4, 1749.5, -1079.32, 1762.25, 3.2, 0, 56.9]],
  },
  // Tun Razak Exchange: two stations on two files, one for each line, because each has a hall of its own (src/stations/trx.js and
  // trxputrajaya.js, see docs/places/trx.md). This one is the Kajang Line; the Putrajaya Line has its own record below, with the same hides.
  {
    id: 'trx', codes: ['KG20'],
    // Pintu A and Pintu B as in OpenStreetMap (25 December 2026). The data of the game had B in the zebra crossing, 10 m too far west.
    exits: { KG20: [{ name: 'A', x: 903.85, z: 1636.06, a: 1.05 }, { name: 'B', x: 935.2, z: 1696.1, a: 1.99 }] },
    // The map's block of the plaza canopy (it is a flat 4 m block there), the block of Entrance B, the made-up block in front of the
    // mall, and the canopies of the bus stops: trx.js builds the plaza, the canopies and the entrances itself.
    hide: [[919.3, 1624.5, 6], [941, 1699.3, 4], [935.9, 1706.9, 4], [947.1, 1677.4, 4]],
    // The Exchange TRX has five floors to the roof garden: 27 m, not the 32 m of the map. Entrance B is low, with a glass band on top (Street View, October 2025): 6.8 m, not 11.5 m.
    // It has two outlines. The satellites of 2023 saw a building site there, so both stay as they are.
    tall: [[827.4, 1662.5, 2, 27.4], [646, 1666.6, 2, 27.4], [953.6, 1717, 2, 6.8]],
  },
  { id: 'trxputrajaya', codes: ['PY23'], exits: { PY23: [{ name: 'A', x: 898.14, z: 1636.35, a: 1.04 }, { name: 'B', x: 939.1, z: 1708.34, a: 2.01 }] } },
  // Cochrane. Its two exits are those of the data: B is 4 m from the node "Pintu B" of OpenStreetMap (25 December 2026), A lies where
  // a steps way of 14 m starts, that ends at the node "Pintu A".
  { id: 'cochrane', codes: ['KG21'] },
  {
    // Maluri: the MRT station below Jalan Cheras (KG22) and the LRT station over it (AG13), 150 m apart, AEON Maluri and Sunway Velocity Mall
    // beside them. See docs/places/maluri.md. The ways out of the MRT as in OpenStreetMap (25 December 2026): the pavilions A, B and D
    // (the stairs lead down along the long side of each) and the underground passage to AEON. Its sign in the hall says "Pintu A | AEON",
    // so it is A2 here (the boards of the game have room for a letter and a digit only). C is the paid way to the LRT: it is part of the walk,
    // not a way to the street. The old data had no A at all, called the AEON passage "A", and put D 8 m too far east.
    id: 'maluri', codes: ['KG22', 'AG13'],
    exits: {
      KG22: [
        { name: 'A', x: 1716.1, z: 3597.9, a: 0.96 }, { name: 'A2', x: 1745.9, z: 3624.3, a: 2.67 },
        { name: 'B', x: 1704, z: 3686, a: 4.14 }, { name: 'D', x: 1790.4, z: 3719.2, a: 3.8 },
      ],
      // The LRT has one entrance, at its east end, below the tracks: there the footways of the map meet (OpenStreetMap, node at 1727.8, 3816.9).
      // A gallery of 4 m leads out of the end wall of the hall, and the stairs go down beside it, on to that footway.
      AG13: [{ name: 'A', u: 24.6, side: 1, out: -7.085, dir: 1, v: -0.4 }],
    },
    // The three pavilions of the map (flat civic blocks of 11 to 15 m) are built by the file, with the real roofs and glass.
    hide: [[1722.82, 3607.52, 4], [1692.8, 3668.5, 4], [1783.88, 3715.35, 4]],
    // The map draws the steps of Entrance B on top of the ground: they are inside the pavilion, below ground.
    cut: [[1701.35, 3678.75, 16]],
    // The long escalator from the footway up to the covered bridge of Sunway Velocity over Jalan Cheras (OpenStreetMap way 1060208534, 34 m, 5.8 m up):
    // the map has the bridge but no way up to it. The file draws it (src/stations/maluri/velocity-near.js), the link only holds the walls.
    links: [own(wide([[1534.6, 3533.8, 0], [1503.4, 3520.2, 5.8]], 2.2))],
    // The covered way from Entrance C to the LRT hall is at the height of the hall (the file and the walk build it); the map has it 0.5 m up.
    drop: [[1760.4, 3771.7, 1764.5, 3778.7], [1760.4, 3771.7, 1757.8, 3769.9], [1684.1, 3821.7, 1687.9, 3828.6], [1687.9, 3828.6, 1689.5, 3831.3]],
    // AEON (both wings) and Sunway Velocity are shopping centres of 4200 m2 or more: the map would give them shop names that do not exist.
    style: [[1760.61, 3581.54, 3, STYLE.office], [1858.02, 3534.05, 3, STYLE.office], [1469.25, 3413.54, 3, STYLE.office]],
  },
  {
    // Masjid Jamek: the three lines, the raised station and the one below ground. Only the street in front is looked after here (the file),
    // the walk inside is src/transit/masjidjamek.js.
    id: 'masjidjamek', codes: ['KJ13', 'AG7', 'SP7'],
    // The map has the long white building with the arches, north of the mosque (OpenStreetMap building 581467276), as a house of 16 m with shops
    // ("GIM KUAT", "CAFE LORONG"). It has none: the file builds the real one. [x, z, radius] round the middle of its corners.
    hide: [[-1752.2, 937.8, 3]],
    // The six ways down to the Kelana Jaya Line. A to D stand where the game had them, E (the main entrance) where OpenStreetMap has it. F (below the big canopy on
    // the south side) stands 4 m from its point: the stairs of a footbridge came down there (`drop`). Their looks: src/stations/masjidjamek/entrances.js. Which letter is on which real door is not known.
    exits: {
      KJ13: [
        { name: 'A', x: -1629.26, z: 880.89, a: 2.39 }, { name: 'B', x: -1659.97, z: 917.94, a: 2.41 }, { name: 'C', x: -1680.05, z: 865.62, a: 4.69 },
        { name: 'D', x: -1703.3, z: 940.41, a: 4.07 }, { name: 'E', x: -1689.2, z: 905.0, a: 2.44 }, { name: 'F', x: -1681.7, z: 972.85, a: 4.01 },
      ],
    },
    // What the map has left of the real footbridges: pieces of a way through the raised station, right below the floor of its hall, a loop over entrance B and
    // the upper half of a flight of steps. The station of the game has its own hall and stairs there, so all of them ended in the air (28 December 2026).
    drop: [
      [-1687.7, 927.9, -1685.2, 930.9], [-1675.6, 936.4, -1678.4, 938.8], [-1681.8, 934.8, -1677, 930.7], [-1677, 930.7, -1676.6, 930.3], [-1673.5, 944.6, -1671, 947.5],
      [-1663.6, 956.1, -1672.2, 963.4], [-1672.2, 963.4, -1673.1, 964.1], [-1673.1, 964.1, -1679.4, 969.3], [-1662.9, 909.8, -1654.9, 918.8],
      [-1701, 908, -1698.4, 905.8], [-1698.4, 905.8, -1698.1, 905.5],
    ],
    columns: [[[-1657.9, 921.4]], [[-1677.4, 940.1]]], // these two held nothing else
  },
  {
    // Imbi: the monorail station over Jalan Imbi, and Berjaya Times Square. See docs/places/imbi.md.
    id: 'imbi', codes: ['MR5'],
    // The five entrances as in OpenStreetMap (25 December 2026): the stairs end within 4 m of them. A, C and D lead along the platform, B
    // and E too (E: the steel stair tower of Berjaya Times Square). B stands 1.5 m to the west of the entrance of the map, and E 2.5 m nearer to the
    // station: farther out its stairs were inside the wall of the hotel. See docs/places/imbi.md.
    exits: {
      MR5: [
        { name: 'A', u: 26, side: -1, out: 11.4, dir: 1 }, { name: 'B', u: -0.5, side: -1, out: 3.1, dir: 0 }, { name: 'C', u: 28.5, side: 1, out: 9.8, dir: 1 },
        { name: 'D', u: 2.6, side: 1, out: 6.6, dir: -1 }, { name: 'E', u: 12, side: 1, out: 18.3, dir: -1 },
      ],
    },
    // Two columns of the footbridges that `drop` takes away: they would stand there and hold nothing.
    columns: [[[-245.3, 1645.1]], [[-232, 1695.8]]],
    // The raised footways and steps of the map around the station: the file of the station builds one way for each exit, and these would
    // hang in the air beside them (the long steps from A and C stop at 1.2 m and at the first bridge).
    drop: [
      [-209.4, 1638.8, -223.5, 1644.9], [-194.6, 1678.4, -216.2, 1685.2], [-225.2, 1687.9, -227.6, 1688.6], [-237.5, 1658.6, -239.8, 1651.3],
      [-236.7, 1680.5, -235.3, 1685.7], [-243.8, 1688.5, -235.3, 1685.7], [-239.8, 1651.3, -232.1, 1648.6],
    ],
    // Berjaya Times Square: the 23 buildings of the map (both towers of 203 m, the front block, the blocks behind it, the strips beside the
    // towers, the two round roofs) that src/stations/imbi/timessquare.js draws again. Circles round the middle of their corners, as in
    // docs/places/timessquare.md: through `mend()` they take away these 23 and no other building. Six boxes of the map stay, because the file does
    // not draw them: a strip at (-56.1, 1727.7), the two bay-window blocks of the hotel at (-228.1, 1744.6) and (-217.9, 1776.4), a strip at
    // (-51.9, 1808.3) and two low parts at (-38, 1730.6) and (-21.2, 1726.3). The two low buildings in front of the hotel stay too.
    hide: [
      [-53.8, 1692.0, 1.5], [-215.6, 1741.1, 1.5], [-51.4, 1656.8, 1.5], [-40.9, 1688.9, 1.5], [-30.9, 1720.7, 1.5], [-76.5, 1663.8, 1.5],
      [-66.2, 1696.0, 1.5], [-202.9, 1737.6, 1.5], [-192.8, 1769.4, 1.5], [-142.8, 1770.5, 1.5], [-158.3, 1795.0, 1.5], [-129.4, 1741.1, 1.5],
      [-64.0, 1785.6, 1.5], [-136.6, 1713.9, 1.5], [-47.3, 1666.3, 1.5], [-33.1, 1710.7, 1.5], [-38.9, 1688.0, 1.5], [-222.0, 1766.9, 1.5],
      [-230.3, 1745.3, 1.5], [-183.6, 1765.4, 1.5], [-158.8, 1701.5, 1.5], [-125.4, 1694.4, 1.5], [-80.9, 1733.8, 1.5],
      // Two more of the map that are no houses: the roofs over the stairs of the station itself (OpenStreetMap ways 583622245 and 583622244,
      // `building=yes` and `layer=2`, nothing else; a satellite picture shows no shop houses there). The game drew them as four-storey houses with
      // shops, 24 m long, right on top of the stairs of B and D.
      [-229.9, 1686.6, 1.5], [-240.2, 1654.6, 1.5],
    ],
  },
  {
    // KL Sentral: the Kelana Jaya Line and KLIA Transit, and the open lot under the monorail, which has no paving on the map. The monorail station itself (MR1)
    // has the look of its line, src/stations/lines/monorail.js.
    id: 'klsentral', codes: ['KJ15', 'KT1'],
    // The platforms of the KLIA Transit lie below the main hall. The entrance "C" of the data, 180 m away on Jalan Tun Sambanthan, belongs to the monorail:
    // OpenStreetMap has it on level 2, on the bridge to NU Sentral (25 December 2026). The stairs stand before the east entrance of the main hall instead,
    // straight on over the crossing. In reality one goes through that door and down inside.
    exits: { KT1: [{ name: 'A', x: -2701.1, z: 2545.3, a: 5.79 }] },
    // The NU Sentral podium and the main hall of the station are drawn as shopping centres, with made-up shop names on their walls: no.
    style: [[-2710, 2696, 4, STYLE.office], [-2801, 2677, 4, STYLE.office]],
    // The way on foot from Muzium Negara, see src/transit/walks/klsentral.js. The map has the walkway as one closed block on posts.
    through: [
      [-2747, 2367.4, -2721.6, 2518.3, 4, 0, 47.7], // the escalators and the walkway, below the roof of the block
      [-2755.5, 2368.9, -2730.3, 2518.3, 4.7, 0, 100], // on its west side the walkway has windows
      [-2720.2, 2535.4, -2727.3, 2539.2, 4, 43.7, 47.7], // into the main hall
      [-2727.1, 2539.1, -2767.2, 2560.4, 8, 43.7, 51.1], // the main hall
      [-2767, 2560.3, -2784.7, 2569.7, 4, 43.7, 47.7], // and on
      [-2783, 2564.3, -2773.6, 2581.9, 4, 43.7, 52], // the stairs
      [-2773.7, 2581.8, -2761, 2605.8, 4, 48, 52], // the gates
    ],
    paved: [[[-2650, 2768], [-2637, 2766], [-2622, 2786], [-2600, 2812], [-2634, 2800], [-2652, 2781]]],
  },
  {
    // Muzium Negara: entrances A and B as in OpenStreetMap (25 December 2026). Entrance C is inside the gates, the start of the walkway to KL Sentral.
    id: 'muziumnegara', codes: ['KG15'],
    // The map has both entrances as small buildings, 12 m and 6.6 m high: the file draws the glass entrances itself.
    hide: [[-2658.6, 2266, 5], [-2632.5, 2311.3, 5]],
    // The National Museum: its eaves are 8.4 m over the floor of the map's building. The map has a shallow notch of 3.3 m in the middle of the
    // front, where the porch stands; the file builds the porch (src/stations/muziumnegara/museum.js), so the front becomes one straight wall.
    tall: [[-2691, 2233, 3, 8.4]],
    corners: [[[-2683.7, 2248.5]], [[-2697.3, 2248.7]]],
    // The "Old Malay Bridge" over the pond in the garden of the museum. On the map it goes on for 5 m behind the pond, into the door of entrance B, where
    // the game has it. So it ends on the bank. Not known: where it really ends.
    move: [[[-2660, 2252.6], [-2660, 2250, 0.5]], [[-2660, 2259.1], [-2660, 2254.1, 0.5]], [[-2660, 2259.9], [-2660, 2254.9, 0.01]]],
  },
  {
    // Hang Tuah, the monorail station and the way to LaLaport. See docs/places/hangtuah.md. The LRT station next to it is `hangtuahlrt`: one
    // station has one look, so each has its own file.
    // Entrances as in OpenStreetMap (25 December 2026), with the stairs along the street as in Street View (Jun 2024): A and B on the north side,
    // C on the south side. Entrance D of OpenStreetMap is the escalator up to the link bridge, see `links`.
    id: 'hangtuah', codes: ['MR4'],
    exits: {
      MR4: [{ name: 'A', u: -0.5, side: -1, out: 6.4, dir: -1 }, { name: 'B', u: 16.1, side: -1, out: 4.5, dir: 1 }, { name: 'C', u: -16.5, side: 1, out: 6.5, dir: -1 }],
    },
    // The covered link from the door of the hall (the hall is 7.9 m over the street here) over the road and the roof of the round building
    // beside the LRT station, and on to the west door of LaLaport. The same line is `LINK` in src/stations/hangtuah/link.js, and a test checks it.
    links: [own(wide([[-612.9, 1911.8, 8.05], [-602.9, 1927.3, 8], [-591.1, 1930.8, 7.6], [-529, 1921.8, 6.6]], 3.2))],
    // Map buildings that are drawn again here: the two grey boxes of the map that stand for the covered link and the covered escalator (the link
    // goes through them), then the five parts of LaLaport (the same circles as `HIDE` in src/stations/hangtuah/lalaport.js, a test checks it),
    // and the prison gate and Plaza Tuah 1895 (`HIDE_FRONT` in src/stations/hangtuah/lalafront.js).
    hide: [
      [-555, 1929.4, 3], [-566.7, 1917.1, 3], [-421.2, 1950.8, 3], [-372.2, 1910.8, 3], [-410.3, 1864.6, 3], [-483.5, 1916.3, 3], [-404, 1935.6, 3],
      [-445.3, 1796.1, 2], [-473.2, 1848.9, 3],
    ],
    // The half-round building behind the prison gate is no row of shops: without this the map gives it made-up shop names.
    style: [[-434.6, 1804.1, 2, STYLE.civic]],
  },
  {
    // Hang Tuah, the LRT: the Ampang and Sri Petaling lines in one station on the ground, with the white building of the link beside it.
    id: 'hangtuahlrt', codes: ['AG9', 'SP9'],
  },
  {
    // Jalan Panggong in front of Entrance A of Pasar Seni: the first street with real shapes (job 15 in docs/NEXT.md). See docs/places/jalanpanggong.md: everything here
    // was measured in photos of 2017 to 2021. No station: `codes` is empty. The file builds the fronts and the roofs, the city keeps the bodies of the houses.
    id: 'panggong', codes: [],
    // The city gives a whole row one height. House 1 has four outlines, house 5 two, house 10 is
    // the end of a row of seven: how high the five behind it are is not known, they keep theirs.
    tall: [
      [-1598, 1720, 2, 20.5], [-1591.9, 1720.5, 2, 20.5], [-1585.9, 1721, 2, 20.5], [-1576.8, 1721.7, 2, 20.5],
      [-1585.9, 1751.2, 2, 24.4], [-1585.9, 1757.2, 2, 8.6], [-1585.8, 1763.2, 2, 22.3], [-1585.7, 1769.1, 2, 20.2], [-1585.7, 1775.1, 2, 20.2], [-1585.6, 1781, 2, 7.95],
      [-1585.6, 1787, 2, 8.5], [-1585.5, 1792.9, 2, 8.4], [-1588, 1799.2, 2, 8.55],
      [-1603.4, 1815.8, 2, 13.1], [-1596.8, 1816.5, 2, 13],
    ],
    // The bodies stand back behind the fronts of the file: 0.8 m at house 1 and 3.15 m on Jalan Sultan, where its upper floors hang over the walkway, 3.2 m at the
    // houses 2 to 9 with their covered walkway, 2.3 m at house 10. The same numbers are in src/stations/panggong/plan.js, and a test compares them. House 9 is 0.5 m wider
    // than on the map, so its side at the lane moves with its corner.
    corners: [
      [[-1599.8, 1704.9], [-1599.26, 1708.1]], [[-1602.2, 1734.7], [-1601.4, 1734.76]],
      [[-1593.7, 1705.4], [-1593.96, 1708.54]], [[-1587.7, 1705.8], [-1587.95, 1708.94]], [[-1581.6, 1706.3], [-1581.85, 1709.44]], [[-1569.5, 1707.3], [-1569.75, 1710.44]],
      [[-1602.8, 1746.6], [-1599.61, 1746.9]], [[-1603.2, 1752.6], [-1600.01, 1752.89]], [[-1603.5, 1758.6], [-1600.31, 1758.88]], [[-1603.9, 1764.6], [-1600.71, 1764.87]],
      [[-1604.3, 1770.5], [-1601.11, 1770.77]], [[-1604.7, 1776.5], [-1601.51, 1776.76]], [[-1605.1, 1782.5], [-1601.91, 1782.75]], [[-1605.5, 1788.4], [-1602.31, 1788.65]],
      [[-1605.9, 1794.4], [-1602.71, 1794.63]], [[-1606.1, 1800.1], [-1602.92, 1800.63]], [[-1598.3, 1800.5], [-1598.3, 1800.87]],
      [[-1606.4, 1806.9], [-1604.1, 1806.97]], [[-1606.9, 1824], [-1604.6, 1824.07]],
    ],
    // The road. The map has it 6.4 m wide and too near to house 1. In the photos it is 9.4 m from kerb to kerb there and about 11 m, with a row of parking bays, before the
    // houses 2 to 9. Its corners follow; how it goes on behind house 10 is not known.
    broad: [[-1603.7, 1694.3, -1604.5, 1705.3, 9.4], [-1607.2, 1741.9, -1610.4, 1785.2, 11.2], [-1610.4, 1785.2, -1611.6, 1803.2, 11.2], [-1611.6, 1803.2, -1612.8, 1816.5, 9.6]],
    roads: [
      [[-1603.7, 1694.3], [-1611.1, 1693.4]], [[-1604.5, 1705.3], [-1611.3, 1705.3]], [[-1607.2, 1741.9], [-1610.8, 1741.9]], [[-1610.4, 1785.2], [-1612.64, 1785.2]], [[-1611.6, 1803.2], [-1613.4, 1803.2]],
      [[-1612.8, 1816.5], [-1613.6, 1816.5]], [[-1613, 1819.6], [-1613.6, 1819.6]], [[-1613, 1822.1], [-1613.4, 1822.1]], [[-1609.8, 1741.5], [-1618.4, 1740.7]],
    ],
    // The footpaths on the west side make room for it: along the square, and south of the side road.
    move: [
      [[-1614.7, 1703.9], [-1617.2, 1703.6]], [[-1614.9, 1708.1], [-1618.4, 1708.1]], [[-1615.9, 1730.7], [-1618.7, 1730.7]], [[-1616.5, 1732.7], [-1618.9, 1732.7]], [[-1617.5, 1734.1], [-1619.4, 1734.1]],
      [[-1609.8, 1741.5], [-1618.4, 1740.7]], [[-1614.3, 1784.6], [-1619.8, 1784.6]], [[-1619.1, 1826.9], [-1620.6, 1826.9]],
    ],
    town: [-1609, 1764, 75],
    stones: [-1608, 1705, 14, 3.2],
    stripes: [[-1601, 1705.5, 5.7, 1.2]],
    // The pavement before house 1, that before the row with its covered walkway, and that before house 10: the file lays them. They begin and end at the lanes. The
    // small one is a rest of the footpath of the map, beside the kerb at the lane.
    floors: [
      [[-1599.7, 1705], [-1606.25, 1705], [-1605.75, 1741], [-1602.5, 1741]], [[-1602.7, 1745.2], [-1605, 1745.03], [-1607.36, 1801.08], [-1605.9, 1801.18]],
      [[-1606.05, 1806], [-1608.36, 1805.87], [-1608.4, 1824.6], [-1606.7, 1824.6]], [[-1607.3, 1800], [-1607.64, 1800], [-1607.68, 1801.08], [-1607.3, 1801.08]],
    ],
  },
  {
    // Jalan Sultan across from Entrance A of Pasar Seni, up to the gate of Petaling Street: the second street with real shapes. See docs/places/jalansultan.md: everything here
    // was measured in photos of 2018 to about 2025. It comes after `panggong`, whose places it goes on from.
    id: 'jalansultan', codes: [],
    // House 1, the tower beside it, the old part of the houses 3 and 4 behind their low fronts, both hotel towers, the low row 8 and the yellow corner house 10. Then three
    // that one sees over the gap: the white house, the low pale one before it, and a pale block.
    tall: [
      [-1657.5, 1677.2, 2, 9.8], [-1623.3, 1662.3, 2, 46.3], [-1603.6, 1669.1, 2, 9.75], [-1597.7, 1669.1, 2, 9.85], [-1558.4, 1681.1, 2, 25.2], [-1557.9, 1687.3, 2, 24],
      [-1552.8, 1692.1, 2, 7.2], [-1517, 1692, 2, 6.9], [-1560.8, 1669.5, 2, 25.4], [-1558.4, 1675.2, 2, 7.65], [-1559.6, 1663.2, 2, 16],
    ],
    // House 3 has an outline of its own, whose corner at the street is that of the tower as well. So it goes, and the one beside it takes its place.
    hide: [[-1609.2, 1669.2, 2]],
    // House 10 is no "shop": the city would paint made-up names on its sides.
    style: [[-1517, 1692, 2, STYLE.office]],
    // The bodies stand back behind the fronts of the file: house 1 by 2.4 m behind its walkway, which is open at the cut corner as well, the tower and the houses 3 and 4 by 3 m,
    // house 8 by 1.3 m behind its open shops. The same numbers are in src/stations/jalansultan/plan.js, and a test compares them. House 8 goes on almost to the gate, 6 m farther than on
    // the map.
    corners: [
      [[-1634.3, 1658.9], [-1633.3, 1658.99]], [[-1636.8, 1683.7], [-1635.5, 1680.83]], [[-1613.7, 1685.9], [-1613.41, 1682.91]],
      [[-1642.1, 1682.8], [-1641.74, 1680.43]], [[-1666.1, 1679.4], [-1667.21, 1676.82]], [[-1669.3, 1676.1], [-1667.5, 1672.31]],
      [[-1607.8, 1686.5], [-1613.42, 1682.91]], [[-1604.6, 1651.8], [-1610.6, 1652.4]], [[-1602.5, 1687], [-1602.24, 1684]], [[-1596.2, 1687.6], [-1595.92, 1684.61]],
      [[-1568.1, 1693.1], [-1567.97, 1691.8]], [[-1568.2, 1691.5], [-1567.95, 1691.5]], [[-1537.1, 1695], [-1531.1, 1694.19]], [[-1537.8, 1689], [-1531.3, 1689]],
    ],
    // The road. The map has it 10.2 m wide and up to 2 m too near to the houses on this side. In the photos it has three lanes of together 8.8 m, and bays for taxis on the side
    // of the station. Those are left out: our glass stair of Entrance A stands where they are. So the kerb on that side stays where it was there.
    broad: [
      [-1506.5, 1702.9, -1510.7, 1703.4, 8.8], [-1523, 1703.7, -1531, 1703.5, 8.8], [-1582.7, 1696.8, -1611.1, 1693.4, 8.8], [-1611.1, 1693.4, -1640.2, 1690, 8.8], [-1640.2, 1690, -1669.4, 1686.1, 8.8],
    ],
    roads: [
      [[-1566.8, 1698.7], [-1566.8, 1700.2]], [[-1577.2, 1697.5], [-1577.2, 1699.2]], [[-1582.7, 1696.8], [-1582.7, 1698.6]], [[-1611.1, 1693.4], [-1611.1, 1695.2]], [[-1640.2, 1690], [-1640.2, 1690.5]],
      [[-1669.4, 1686.1], [-1669.4, 1686.6]],
    ],
    // The zebra crossings go with it.
    move: [[[-1566.8, 1698.7], [-1566.8, 1700.2]], [[-1669.4, 1686.1], [-1669.4, 1686.6]]],
    // Four lamps of the city stand where the photos show none. The dark brown ones with two arms are drawn by the file, see LAMPS in src/stations/jalansultan/street.js.
    unlit: [[-1624.5, 1698.4, 2], [-1605.7, 1708.2, 2], [-1593.7, 1702.6, 2], [-1572.4, 1705, 2]],
    lit: [[-1653.7, 1683.5], [-1603.3, 1690.9], [-1605.6, 1706.9], [-1580, 1704.1]],
    town: [-1600, 1692, 90],
    // The ground that the file lays: before house 1 and in its walkway, before the houses 2 to 4, before the fence, along the side of house 5, before house 8 and in its open shops, and
    // between Entrance A of the MRT station and Jalan Panggong. The last one lies before the corner house of Jalan Panggong.
    // Petaling Street is paved from house to house, from gate to gate; the map has a way of 5 m there. Then the yard between the food front and the low house behind it, and the ground
    // before Entrance A of the MRT station, up to the corner of Jalan Tun H.S. Lee.
    paved: [
      [[-1520.7, 1698], [-1526, 1645.3], [-1532.5, 1604.1], [-1535.5, 1587.2], [-1538.4, 1562.4], [-1540.4, 1543.3], [-1547.5, 1489.2], [-1554.5, 1443.9], [-1559.8, 1430], [-1570.2, 1434], [-1565.5, 1446.1], [-1558.5, 1490.8], [-1551.6, 1544.7], [-1549.6, 1563.6], [-1546.5, 1588.8], [-1543.5, 1605.9], [-1537.2, 1646.7], [-1531.9, 1699.2]],
      [[-1581.9, 1667], [-1577.9, 1667], [-1577.1, 1680], [-1575, 1682.6], [-1581.2, 1683.1]],
      [[-1678, 1692.6], [-1669.5, 1691.8], [-1640.3, 1695.7], [-1634.8, 1696.6], [-1636.3, 1706.6], [-1639, 1706.6], [-1642.6, 1701.2], [-1678.6, 1704], [-1678.1, 1712.2], [-1683, 1712.2], [-1680, 1702.8]],
    ],
    floors: [
      [[-1666.1, 1679.6], [-1666.5, 1682.1], [-1642.75, 1685.4], [-1642.35, 1682.9]], [[-1642.4, 1682.7], [-1642, 1680.4], [-1665.2, 1677.1], [-1665.8, 1679.4]],
      [[-1636.8, 1683.7], [-1637, 1686.1], [-1610.6, 1690.35], [-1596.6, 1692], [-1596.2, 1687.6]], [[-1613.4, 1685.9], [-1596.2, 1687.6], [-1595.95, 1684.9], [-1613.15, 1683.2]],
      [[-1596.29, 1687.64], [-1596.73, 1692.16], [-1586.35, 1693.4], [-1586.11, 1690.96]], [[-1580.1, 1691.93], [-1580.24, 1694.14], [-1568.14, 1695.31], [-1567.92, 1691.81]],
      [[-1568.02, 1691.8], [-1568.24, 1695.31], [-1531.29, 1698.73], [-1530.99, 1694.2]], [[-1634.58, 1696.19], [-1616.85, 1699.03], [-1616.36, 1700.3], [-1616.4, 1709.7], [-1636.24, 1706.55]],
      [[-1569.52, 1707.5], [-1569.3, 1704.71], [-1580.74, 1703.6], [-1605.98, 1700.6], [-1606.27, 1704.24]],
    ],
  },
  // Jalan Hang Lekir from Jalan Hang Kasturi to Jalan Tun H.S. Lee, the way from the LRT station Pasar Seni to Petaling Street. Measured in photos, see docs/places/jalanhanglekir.md.
  {
    id: 'jalanhanglekir', codes: [],
    // The seven houses from left to right, the building behind the south lane, and the corner house beyond Jalan Tun H.S. Lee, which closes the view.
    tall: [
      [-1751.2, 1479.3, 2, 6], [-1745.4, 1477.4, 2, 6], [-1739.9, 1475.5, 2, 18.2], [-1734, 1473.5, 2, 16.4], [-1724.2, 1467.3, 2, 18.6], [-1695.8, 1484.8, 2, 13], [-1679.3, 1484.8, 2, 8.1],
      [-1691.8, 1510.6, 2, 19], [-1638.2, 1483.4, 2, 15.8],
    ],
    // The bodies stand 3 m behind the fronts of the file, which has walls, windows and open shops there. The fronts of houses 1 to 5 are 1 m farther out than the map has them: in the
    // photos it is 1.5 m, and the pavement gets as wide as it is. The same numbers are in src/stations/jalanhanglekir/plan.js, and a test compares them. House 3 is a little wider at
    // its back, its free west wall is drawn by the file.
    corners: [
      [[-1754.4, 1486.3], [-1754.4, 1484.4]], [[-1748.5, 1486.4], [-1748.6, 1484.4]], [[-1742.8, 1486.4], [-1742.3, 1484.4]], [[-1742.6, 1466.5], [-1742.3, 1466.4]], [[-1737.3, 1486.4], [-1736.4, 1484.4]],
      [[-1731.1, 1486.4], [-1730, 1484.4]], [[-1718.7, 1486.5], [-1719, 1484.4]], [[-1718.4, 1452.5], [-1719.05, 1452.6]], [[-1703.6, 1487.2], [-1703.6, 1484.2]], [[-1687.9, 1487.3], [-1688.1, 1484.3]], [[-1687.9, 1482.3], [-1688.1, 1482.3]],
      [[-1670.8, 1487.4], [-1670.8, 1484.4]],
      // The wall of the tower across the street stands farther out, as measured in three photos.
      [[-1751.7, 1500.7], [-1751.7, 1500.25]], [[-1720.4, 1501.5], [-1720.4, 1500.25]],
      // Its south end, so that it does not lie in the wall of the next house.
      [[-1754.7, 1521], [-1754.7, 1520.88]],
    ],
    // Two strips of the map lie inside the tower, with their walls in the same place as its own.
    hide: [[-1753.2, 1512.1, 1.5], [-1736.1, 1502.4, 1.5]],
    // Pale concrete with a band of windows on every floor. The building behind the south lane gets no made-up shops.
    style: [[-1742.3, 1508.6, 2, STYLE.office, 0.69], [-1691.8, 1510.6, 2, STYLE.civic]],
    // The upper floors of the tower across the street stand out over the pavement on both sides. The lowest 9.6 m of them have a slanting edge and are drawn by the file.
    // And the low part of house 6 ends at 7.5 m, also that of the house behind it: in photos both are one house, at least 7.4 m deep.
    through: [[-1757, 1501.55, -1719.5, 1502.05, 2, 30, 47.4], [-1753, 1502.5, -1753.5, 1520.93, 1.7, 30, 47.4], [-1702.2, 1478, -1702.2, 1488, 1.75, 45.3, 99]],
    // The road is as wide as in the photos, from kerb to kerb.
    broad: [[-1762.2, 1493, -1754.5, 1493.2, 6], [-1718, 1493.7, -1710.3, 1493.8, 6], [-1710.3, 1493.8, -1687.4, 1493.8, 6], [-1687.4, 1493.8, -1669, 1494.3, 6]],
    smooth: [-1754.4, 1487.8, 1, 4.6], // the crossing at Jalan Hang Kasturi: one pale slab
    stripes: [[-1719.8, 1498.2]], // none at the south lane, as photos show
    move: [[[-1754.4, 1487.8], [-1753.4, 1487.8]], [[-1754.5, 1493.2], [-1753.45, 1493.2]], [[-1754.5, 1498.1], [-1753.5, 1498.1]]], // that crossing lies 1 m further east
    // Three brown lamps with two arms and a grey one at the corner, see LAMPS and GREY in src/stations/jalanhanglekir/street.js.
    unlit: [[-1750.6, 1489.2, 2], [-1699.9, 1489.7, 2], [-1679.3, 1489.9, 2]],
    lit: [[-1736, 1490], [-1703.8, 1490.36], [-1679, 1490.6], [-1756.9, 1497.25]],
    town: [-1712, 1494, 62],
    // Between the kerb and the houses there is no grass: east of the south lane up to Jalan Tun H.S. Lee, and what shows beside the pavements of the file.
    paved: [
      [[-1716.2, 1496.4], [-1690, 1496.5], [-1667, 1497], [-1666.3, 1497.4], [-1666.3, 1507], [-1673.4, 1507], [-1673.4, 1505.7], [-1678.6, 1501.2], [-1716.2, 1500.2]],
      [[-1759, 1486.9], [-1712.4, 1487.2], [-1712.4, 1490.9], [-1758.8, 1490.2]], [[-1707.9, 1487], [-1665, 1487.2], [-1665.2, 1491.6], [-1687, 1491], [-1707.9, 1490.9]],
    ],
    // The ground that the file lays: before the houses 1 to 5 and up to the lane, before 6 and 7, and across the street before the tower and along its west side.
    floors: [
      [[-1758.22, 1487.33], [-1754.9, 1487.35], [-1754.5, 1489.89], [-1758.3, 1489.8]], [[-1754.9, 1484.4], [-1718.9, 1484.4], [-1718.9, 1490.38], [-1754.5, 1489.89], [-1754.9, 1487.35]],
      [[-1718.9, 1487.5], [-1713.05, 1487.5], [-1713.05, 1490.46], [-1718.9, 1490.38]],
      [[-1706.5, 1484.2], [-1669.8, 1484.4], [-1669.8, 1490.98], [-1687.2, 1490.51], [-1707.55, 1490.51], [-1707.55, 1487.18]], [[-1669.8, 1487.41], [-1665.58, 1487.45], [-1665.67, 1491.1], [-1669.8, 1490.98]],
      [[-1751.7, 1496.55], [-1720.5, 1496.96], [-1720.45, 1503.7], [-1751.7, 1503.3]], [[-1758.6, 1496.39], [-1751.7, 1496.55], [-1751.7, 1503.3], [-1759.13, 1503.3], [-1758.67, 1496.6]],
      [[-1759.13, 1503.3], [-1751.7, 1503.3], [-1752.2, 1520.85], [-1758.83, 1520.85], [-1759.83, 1513]],
    ],
  },
  // mapOnly: no file in src/stations belongs to this site, it only mends the map around a station that has the look of its line.
  // KLIA T1 (KT5): the map has a canopy here (style 7, 113 corners, 4.2 to 4.9 m above its own ground). Where it lies by the stairs of
  // exit A the street is higher, so it ends up as a big white slab at waist height.
  { id: 'klia-t1', mapOnly: true, codes: ['KT5'], hide: [[-846.1, 44560.8, 5]] },
  // Jalan Meru (SA19): the bridge to exit A leads over a row of shophouses. The satellites of 2023 saw 16 m at this one, so the bridge ended in its wall and nobody
  // could leave there (28 December 2026). How high it really is nobody has seen: it has the 8.2 m that it had before, like most of its row.
  { id: 'jalanmeru', mapOnly: true, codes: ['SA19'], tall: [[-28883.8, 10919.1, 2, 8.2]] },
];

const byCode = new Map(SITES.flatMap((s) => s.codes.map((c) => [c, s])));
export const siteOf = (st) => Object.values(st.codes).map((c) => byCode.get(c)).find(Boolean) ?? null;

// The ways to the street of a station: the real ones where we know them, or those of the map, some of them in a better place.
export function exitsOf(st) {
  const { exits } = siteOf(st) ?? {};
  return Object.values(st.codes).map((c) => exits?.[c]).find(Boolean) ?? betterExits(st);
}

// The ticket hall of a raised station that has its own, as [from, to] along the platforms, or undefined.
export function hallOf(st) {
  const { halls } = siteOf(st) ?? {};
  return Object.values(st.codes).map((c) => halls?.[c]).find(Boolean);
}

// The columns below a station, as [along the platform, across it].
export function columnsOf(st) {
  const { columns } = siteOf(st) ?? {}, middle = amid(st);
  if (middle !== undefined && st.columns) return [...new Set(st.columns.map(([u]) => u))].map((u) => [u, middle]);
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
    const tall = site.tall?.filter(near) ?? [], corners = site.corners?.filter(([p]) => near(p)) ?? [], looks = site.style?.filter(near) ?? [];
    if (hide.length || tall.length || looks.length) {
      tile.buildings = tile.buildings.filter((b) => {
        const [ring] = b.rings;
        let x = 0, z = 0;
        for (let i = 0; i < ring.length; i += 2) {
          x += (ring[i] * 2) / ring.length;
          z += (ring[i + 1] * 2) / ring.length;
        }
        const right = tall.find(within(x, z));
        if (right && !b.min) b.h = right[3];
        const look = looks.find(within(x, z));
        if (look) [, , , b.style, b.seed] = look;
        return !hide.some(within(x, z));
      });
    }
    if (corners.length) {
      for (const b of tile.buildings) {
        const [outer] = b.rings;
        let moved = false;
        b.rings = b.rings.map((ring) => {
          const keep = [];
          let same = true;
          for (let i = 0; i < ring.length; i += 2) {
            const found = corners.find(([[x, z]]) => Math.hypot(ox + ring[i] - x, oz + ring[i + 1] - z) < 0.2);
            if (found) same = false;
            if (!found) keep.push(ring[i], ring[i + 1]);
            else if (found[1]) moved = !!keep.push(found[1][0] - ox, found[1][1] - oz);
          }
          return same || keep.length < 6 ? ring : Float32Array.from(keep);
        });
        if (moved) b.whole ??= outer; // its height and its colours still come from the outline of the map, see buildings.js
      }
    }
    const ways = site.through?.filter(([ax, az, bx, bz]) => Math.max(ax, bx) > x0 && Math.min(ax, bx) < x1 && Math.max(az, bz) > z0 && Math.min(az, bz) < z1) ?? [];
    if (ways.length) through(tile, ways);
    for (const [place, flag, done] of [[site.yellow, ONEWAY, 'laid'], [site.stones, 0, 'laid'], [site.smooth, 0, 'measured']]) { // see roadMaterial, and cross() in src/world/roads.js
      if (!place || !near(place)) continue;
      const [x, z, r, width] = place;
      for (const e of tile.roads) if (e.flags & ZEBRA && !e.lift && within(e.pts[0], e.pts[1])([x, z, r])) Object.assign(e, { width, flags: e.flags | flag, [done]: true });
    }
    for (const [x, z, r] of site.unlit?.filter(near) ?? []) (tile.unlit ??= []).push([x - ox, z - oz, r]);
    for (const [x, z] of site.lit?.filter(mine) ?? []) (tile.lit ??= []).push([x - ox, z - oz]);
    if (site.crossing) {
      const { around } = site.crossing, [x, z, r] = around;
      if (x + r > ox && x - r < ox + TILE && z + r > oz && z - r < oz + TILE) (tile.crossings ??= []).push(site.crossing);
      for (const e of tile.roads) if (e.flags & ZEBRA && !e.lift && within(e.pts[0], e.pts[1])(around)) e.measured = true;
    }
    if (cut.length) {
      tile.roads = tile.roads.filter(({ cls, lift, pts, n }) => {
        if (cls !== ROAD.steps || lift) return true;
        const a = within(pts[0], pts[1]), b = within(pts[n * 2 - 2], pts[n * 2 - 1]);
        return !cut.some((c) => a(c) && b(c));
      });
    }
    for (const [ax, az, bx, bz] of site.drop?.filter(([x, z]) => near([x, z])) ?? []) {
      const at = (e, i, x, z) => Math.hypot(ox + e.pts[i * 2] - x, oz + e.pts[i * 2 + 1] - z) < 0.12;
      tile.roads = tile.roads.filter((e) => !((e.lift || e.cls > ROAD.service) && at(e, 0, ax, az) && at(e, 1, bx, bz)));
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
    for (const [x, z, from, to] of site.stripes?.filter(near) ?? []) {
      for (const e of tile.roads) if (e.flags & ZEBRA && !e.lift && at(e.pts[0], e.pts[1], [x, z])) Object.assign(e, from === undefined ? { flags: e.flags & ~ZEBRA } : { ta: from, tb: to });
    }
    const wider = new Map();
    for (const [x1, z1, x2, z2, width] of site.broad?.filter(near) ?? []) {
      const road = tile.roads.find(({ cls, lift, pts }) => cls <= ROAD.service && !lift && at(pts[0], pts[1], [x1, z1]) && at(pts[2], pts[3], [x2, z2]));
      if (road) wider.set(road, width);
    }
    for (const [road, width] of wider) {
      road.width = width;
      for (const e of tile.roads) {
        if (wider.has(e) || e.a < 0) continue;
        if (e.ta > 0 && (e.a === road.a || e.a === road.b)) e.ta = Math.max(e.ta, width / 2);
        if (e.tb > 0 && (e.b === road.a || e.b === road.b)) e.tb = Math.max(e.tb, width / 2);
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
        cls: line.steps ? ROAD.steps : ROAD.path, flags: LIFTED | BRIDGE, name: -1, width: line.width ?? 2.4, lanes: 0, a: -1, b: -1, ta: 0, tb: 0, n: line.length, made: true, own: !!line.own, steel: !!line.own, // a link of the file of the station is steel for the world, wherever it lies. made: its ends are right as they are, see ends.js
        pts: Float32Array.from(line.flatMap(([x, z]) => [x - ox, z - oz])), lift: Float32Array.from(line, (p) => p[2]),
      });
    }
    if (site.steel) {
      const [x, z, r] = site.steel;
      // Adds: a second circle leaves the footbridges of the first one as they are.
      for (const e of tile.roads) e.steel ||= (e.cls === ROAD.path || e.cls === ROAD.steps) && !!e.lift?.every((h, i) => h > 5 && Math.hypot(ox + e.pts[i * 2] - x, oz + e.pts[i * 2 + 1] - z) < r);
    }
    if (site.covered) {
      const [x, z, r] = site.covered;
      for (const e of tile.roads) e.roofed ||= !e.own && (e.cls === ROAD.path || e.cls === ROAD.steps) && !!e.lift?.every((h, i) => h > 2 && Math.hypot(ox + e.pts[i * 2] - x, oz + e.pts[i * 2 + 1] - z) < r);
    }
    if (site.town) {
      for (const e of tile.roads) for (let i = 0; i < e.n && !e.town; i++) e.town = Math.hypot(ox + e.pts[i * 2] - site.town[0], oz + e.pts[i * 2 + 1] - site.town[1]) < site.town[2];
    }
    const touches = (ring) => {
      const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
      return Math.max(...xs) >= ox && Math.min(...xs) <= ox + TILE && Math.max(...zs) >= oz && Math.min(...zs) <= oz + TILE;
    };
    const local = (ring) => Float32Array.from(ring.flatMap(([x, z]) => [x - ox, z - oz]));
    for (const ring of site.paved?.filter(touches) ?? []) tile.areas.push({ kind: AREA.plaza, rings: [local(ring)] });
    for (const ring of site.brick?.filter(touches) ?? []) tile.areas.push({ kind: AREA.plaza, brick: true, rings: [local(ring)] });
    for (const ring of site.floors?.filter(touches) ?? []) (tile.floors ??= []).push(local(ring));
  }
  return tile;
}
