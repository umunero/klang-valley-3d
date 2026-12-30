// A crossing that was measured and is not made from the roads of the map: `crossing` of a site in shared/stations.js. src/world/crossing.js draws it.
//
// around: a circle [x, z, radius]. The zebra crossings of the map in it stay as ways on foot, but get no stripes of their own.
// asphalt: the street without any lines, by its corners. What the map has there, lines, kerbs and pavements, is covered or cut off.
// raised: what is a kerb higher than the street, islands and pavements: { ring, top, way }. The corners of a ring are [x, z, side], with the street on the left as one
//   goes round, and `side` says what is seen between this corner and the next one: GREY a kerb, BARRED one in black and white, LOW one that goes down to the street, so
//   that nobody has to step up, BACK only the way down to the ground. top: SLABS or EARTH. way: the direction in which the slabs lie.
// stripes: rows of yellow bars. from: the middle of the first one, step: from there to the next, half: from the middle of a bar to its end, n: how many.
//   red: which end of the first bar and of the last one is red, like ketchup: 1 the one that `half` points to, -1 the other one, 0 none.
// paint: all else that is painted. [colour, corners], with no corner bent inwards, or [colour, points, width]: a line. What lies on something raised is painted there.
//   A fourth value: part of a small picture. Weak devices go without those.
// lamps: high posts with lamps to all four sides, [x, z, turn]. The file of the station draws them, their light on the ground comes from LampLight in src/world/shade.js.
// beds: of sand, each with a bush of dark red leaves, longer than wide: [x, z, turn, how long, how wide]. The file of the station draws the sand.
// trees: what grows on it, [x, z, size, kind], see kindOf() in src/world/greenery.js, or with a fifth number a bush: so many metres of it are in the ground.
//
// World metres, x = east, z = south, as everywhere.

export const GREY = 1, BARRED = 2, LOW = 3, BACK = 4;
// Colours, for the road material, see `street()` in src/world/materials.js. The first three lie on top of the others
export const WHITE = 0, YELLOW = 1, IRON = 2, RED = 3, PALE = 4, BLUE = 5, STONE = 6, ASPHALT = 7, SLABS = 8, EARTH = 9;

// Is a place of the world on something raised, and is it on the crossing at all?
const within = (ring, x, z) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if (az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az)) inside = !inside;
  }
  return inside;
};
export const onRaised = (site, x, z) => site.raised.some(({ ring }) => within(ring, x, z));
export const onCrossing = (site, x, z) => site.asphalt.some((ring) => within(ring, x, z)) || onRaised(site, x, z);

// ---------- to put it together ----------

// The same line, so many metres to the right of it, as one goes along it, or below 0 to the left
export function beside(line, metres) {
  const way = (i) => {
    const [p, q] = [line[i], line[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  };
  return line.map(([x, z], i) => {
    const [ax, az] = way(Math.max(0, i - 1)), [bx, bz] = way(Math.min(line.length - 2, i)), k = metres / Math.max(0.4, 1 + ax * bx + az * bz);
    return [x - (az + bz) * k, z + (ax + bx) * k];
  });
}

const last = (line) => line[line.length - 1], part = (line, from, to) => line.slice(from, to);
const closed = (line) => [...line.slice(0, -1), [last(line)[0], last(line)[1], BACK]];
// A pavement behind a kerb. behind: its other side, along the same way, or how many metres wide it is
const pavement = (kerb, behind, way) => {
  const line = typeof behind === 'number' ? beside(kerb, behind) : behind;
  return { top: SLABS, way, ring: [...closed(kerb), ...line.map(([x, z]) => [x, z, BACK]).reverse()] };
};
// No stopping here: two yellow lines that go the same way, with red between them or without
const noStopping = (one, other, red) => [
  ...(red ? one.slice(1).map((p, i) => [RED, [one[i], p, other[i + 1], other[i]]]) : []), [YELLOW, one, 0.12], [YELLOW, other, 0.12],
];
// An arrow that shows straight on, from its foot to its tip
const arrow = ([x0, z0], [x1, z1]) => {
  const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, at = (s, o) => [x0 + ux * s - uz * o, z0 + uz * s + ux * o], neck = l - 1.25;
  return [[WHITE, [at(0, -0.14), at(0, 0.14), at(neck + 0.03, 0.14), at(neck + 0.03, -0.14)]], [WHITE, [at(neck, -0.55), at(neck, 0.55), at(l, 0)]]];
};
const white = (width, ...lines) => lines.map((line) => [WHITE, line, width]);

// Small pictures, x to the right and z down, about 1 high. Somebody who walks, as on a sign
const WALKER = [
  [[-0.02, -0.5], [0.09, -0.5], [0.13, -0.42], [0.08, -0.34], [-0.02, -0.35], [-0.06, -0.42]], [[-0.07, -0.3], [0.09, -0.3], [0.08, 0.05], [-0.07, 0.05]],
  [[-0.07, -0.3], [-0.05, -0.18], [-0.2, 0], [-0.27, -0.04]], [[0.08, -0.29], [0.26, -0.1], [0.21, -0.03], [0.07, -0.17]],
  [[-0.07, 0.03], [0.03, 0.05], [-0.17, 0.5], [-0.27, 0.46]], [[-0.02, 0.05], [0.08, 0.03], [0.26, 0.45], [0.16, 0.5]],
];
// Somebody who jumps, arms and legs wide, on a blue square: here one takes a picture of the crossing
const JUMPER = [
  [[-0.06, -0.42], [0.06, -0.42], [0.1, -0.33], [0.06, -0.24], [-0.06, -0.24], [-0.1, -0.33]], [[-0.1, -0.2], [0.1, -0.2], [0.08, 0.1], [-0.08, 0.1]],
  [[-0.1, -0.2], [-0.07, -0.07], [-0.4, -0.27], [-0.37, -0.36]], [[0.1, -0.2], [0.37, -0.36], [0.4, -0.27], [0.07, -0.07]],
  [[-0.08, 0.05], [0.02, 0.1], [-0.27, 0.42], [-0.36, 0.36]], [[0.08, 0.05], [0.36, 0.36], [0.27, 0.42], [-0.02, 0.1]],
];
// A motorbike from the side
const wheel = (x) => Array.from({ length: 8 }, (_, i) => [[i, 0.25], [i + 1, 0.25], [i + 1, 0.15], [i, 0.15]].map(([k, r]) => [x + Math.cos((k * Math.PI) / 4) * r, 0.25 + Math.sin((k * Math.PI) / 4) * r]));
const BIKE = [
  ...wheel(-0.5), ...wheel(0.5), [[-0.52, 0.2], [-0.3, -0.06], [0.2, -0.02], [0.02, 0.24]], [[0.2, -0.28], [0.29, -0.3], [0.55, 0.23], [0.46, 0.27]], [[0.12, -0.32], [0.36, -0.36], [0.37, -0.28], [0.14, -0.24]],
  [[-0.3, -0.1], [-0.12, -0.45], [0.04, -0.4], [-0.06, -0.04]], [[-0.1, -0.44], [0, -0.44], [0.2, -0.29], [0.14, -0.23]], [[-0.14, -0.52], [-0.04, -0.6], [0.06, -0.52], [0, -0.44], [-0.1, -0.44]],
];
// Puts a picture with its middle at a place. turn: so far to the right, in degrees
const picture = (shapes, color, [x, z], size, turn = 0) => {
  const c = Math.cos((turn * Math.PI) / 180) * size, s = Math.sin((turn * Math.PI) / 180) * size;
  return shapes.map((ring) => [color, ring.map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]), 0, true]);
};
const square = (color, at, half, turn) => picture([[[-1, -1], [1, -1], [1, 1], [-1, 1]]], color, at, half, turn).map(([, ring]) => [color, ring]);
const lid = (at, r) => picture([Array.from({ length: 10 }, (_, i) => [Math.cos((i * Math.PI) / 5), Math.sin((i * Math.PI) / 5)])], IRON, at, r);

// The word on a red place where motorbikes wait, of straight lines. x: 0 to 0.7, z: from 0 at the top to 1
const LETTERS = {
  M: [[[0, 1], [0, 0], [0.35, 0.6], [0.7, 0], [0.7, 1]]], O: [[[0.18, 0], [0.52, 0], [0.7, 0.2], [0.7, 0.8], [0.52, 1], [0.18, 1], [0, 0.8], [0, 0.2], [0.18, 0]]], T: [[[-0.03, 0], [0.73, 0]], [[0.35, 0], [0.35, 1]]],
  S: [[[0.7, 0.16], [0.52, 0], [0.18, 0], [0, 0.16], [0, 0.36], [0.7, 0.64], [0.7, 0.84], [0.52, 1], [0.18, 1], [0, 0.84]]], I: [[[0.35, 0], [0.35, 1]]],
  K: [[[0, 0], [0, 1]], [[0.7, 0], [0, 0.6]], [[0.2, 0.44], [0.7, 1]]], A: [[[0, 1], [0.35, 0], [0.7, 1]], [[0.13, 0.66], [0.57, 0.66]]], L: [[[0, 0], [0, 1], [0.66, 1]]],
};
const WORD = 'MOTOSIKAL', LETTER = 0.65; // metres from one letter to the next
// Such a red place, with a white edge. a, b: its corners at the stop line, left and right as the drivers see it, c, d: behind b and behind a. lanes: in each lies a motorbike
const waiting = (lanes, a, b, c, d) => {
  const at = (u, v) => [0, 1].map((k) => (a[k] + (b[k] - a[k]) * u) * (1 - v) + (d[k] + (c[k] - d[k]) * u) * v), wide = Math.hypot(b[0] - a[0], b[1] - a[1]), long = Math.hypot(d[0] - a[0], d[1] - a[1]);
  const start = 0.5 - (WORD.length * LETTER - 0.2) / wide / 2, ahead = (Math.atan2(a[1] - d[1], a[0] - d[0]) * 180) / Math.PI;
  return [
    [RED, [a, b, c, d]], ...white(0.18, [a, d, c, b]), ...white(0.34, [a, b]),
    ...[...WORD].flatMap((letter, i) => LETTERS[letter].map((line) => [WHITE, line.map(([x, z]) => at(start + (i * LETTER + x * 0.6) / wide, 0.6 + (z * 1.3) / long)), 0.15])),
    ...Array.from({ length: lanes }, (_, i) => picture(BIKE, WHITE, at((i + 0.45) / lanes, 0.32), 1.2, ahead)).flat(),
  ];
};

// ---------- Bukit Bintang ----------

// Jalan Bukit Bintang and Jalan Sultan Ismail in front of McDonald's, as since June 2021: people cross on all four sides and along both diagonals, and where these
// meet lies a grey field with a white figure. Measured in three photos from above: the crossing itself right to about 0.1 m, what is 25 m further away to about 0.5 m.
// The newest one, of August 2026, counts. docs/places/bukitbintang.md says which ones, and what was not to be seen. The kerbs and the islands have the names of what
// stands beside them, and all go so that the street is on the left.

const MCDONALDS = [
  [-60.25, 1190, BARRED], [-57.5, 1198.65, BARRED], [-54.3, 1208.6, BARRED], [-50.6, 1219.2, BARRED], [-48.3, 1225.7, BARRED], [-47.25, 1228.6, LOW], [-46.2, 1231.2, LOW], [-45.8, 1232.7, LOW], [-45.7, 1233.6, LOW], [-45.95, 1234.6, LOW],
  [-46.6, 1235.7, LOW], [-47.7, 1236.65, LOW], [-52.1, 1240.35, BARRED], [-73.5, 1258.25, BARRED],
];
const REDLAND = [
  [-68.6, 1267.55, BARRED], [-65.6, 1265.55, BARRED], [-63.2, 1264.3, BARRED], [-58.6, 1262.8, BARRED], [-54.8, 1261.95, BARRED], [-51, 1261.6, BARRED], [-49.1, 1261.7, LOW], [-46.6, 1262.15, LOW], [-43.6, 1262.9, BARRED],
  [-40.7, 1263.65, BARRED], [-38.9, 1264.4, BARRED], [-37.95, 1265.9, BARRED], [-37.55, 1267.2, BARRED],
];
// This corner was made bigger after 2024: bars that lay there then are now under the pavement
const LOT10 = [
  [-14.9, 1265.8, BARRED], [-16, 1262, BARRED], [-19.3, 1250.8, BARRED], [-22.7, 1240.7, LOW], [-23.75, 1238.75, LOW], [-24.05, 1237.7, LOW], [-24.05, 1236.9, LOW], [-23.85, 1236.15, LOW], [-23.45, 1234.9, LOW], [-23.3, 1232.6, LOW],
  [-22.7, 1230.9, LOW], [-21.5, 1230, LOW], [-17.4, 1227.2, GREY], [-9.4, 1222.5, GREY],
];
const WOLO = [
  [-9.6, 1206.8, BARRED], [-12.4, 1207.7, BARRED], [-17.1, 1208.2, BARRED], [-20, 1206.7, BARRED], [-22.9, 1205, BARRED], [-24.3, 1204.3, LOW], [-25.8, 1203.45, LOW], [-27.65, 1201.75, BARRED], [-29.8, 1198.7, BARRED], [-31.45, 1195.8, BARRED],
  [-33.05, 1192.7, BARRED],
];
// The strips between the two halves of Jalan Sultan Ismail. North of the crossing: planted, and bare at its end
const NORTH = [
  [-48.1, 1190, BARRED], [-47, 1193.5, BARRED], [-44.75, 1201.7, BARRED], [-42.6, 1207.1, BARRED], [-40.3, 1213.3, BARRED], [-40.05, 1214, BARRED], [-38.4, 1218.5, BARRED], [-38, 1219.9, BARRED], [-38.15, 1220.75, BARRED], [-38.85, 1221.2, BARRED],
  [-39.65, 1220.95, BARRED], [-40.35, 1219.8, BARRED], [-41.1, 1217.5, BARRED], [-42.15, 1214, BARRED], [-42.4, 1213.3, BARRED], [-45.35, 1207.2, BARRED], [-47.2, 1201.7, BARRED], [-48.7, 1197.2, BARRED], [-50.1, 1193.5, BARRED], [-51.3, 1190, BACK],
];
// South of it: people wait on its round end, behind that it is planted
const SOUTH = [
  [-26, 1266, BARRED], [-31.1, 1249.75, LOW], [-33, 1244.1, BARRED], [-33.5, 1242.5, BARRED], [-33.5, 1241.6, BARRED], [-33.1, 1240.85, BARRED], [-32.3, 1240.3, BARRED], [-31.2, 1240, BARRED], [-30.4, 1240.2, BARRED],
  [-29.85, 1240.7, BARRED], [-29.1, 1242.3, LOW], [-27.6, 1246.85, BARRED], [-27.4, 1247.45, BARRED], [-23, 1261, BARRED], [-22.3, 1266, BACK],
];
// In front of WOLO and in front of Plaza Redland, between the street and the lane that turns off to the left
const WOLO_ISLAND = [
  [-32.05, 1215.75, BARRED], [-33.5, 1211.3, BARRED], [-34.75, 1207, BARRED], [-36, 1203.9, BARRED], [-37, 1201, BARRED], [-37.9, 1198.5, BARRED], [-38.5, 1196.75, BARRED], [-39.5, 1193.25, BARRED], [-39.45, 1192.3, BARRED],
  [-39.05, 1191.9, BARRED], [-38.4, 1192.4, BARRED], [-37.5, 1194.5, BARRED], [-36.25, 1196.9, BARRED], [-34.75, 1199.25, BARRED], [-33.4, 1201.5, BARRED], [-31.75, 1203.6, BARRED], [-29.75, 1205.9, LOW], [-26.5, 1208.75, BARRED],
  [-25.5, 1209.6, BARRED], [-23.3, 1210.85, BARRED], [-22.1, 1211.75, BARRED], [-21.6, 1212.9, BARRED], [-21.95, 1214.3, BARRED], [-22.95, 1215.6, BARRED], [-23.95, 1216.35, LOW], [-24.75, 1217, LOW], [-26.75, 1218.65, LOW],
  [-27.95, 1219.3, LOW], [-29.15, 1219.4, LOW], [-30.35, 1218.95, LOW], [-31.1, 1218.15, LOW],
];
const REDLAND_ISLAND = [
  [-50.9, 1255.1, BARRED], [-50.6, 1254.3, BARRED], [-49.9, 1253.55, BARRED], [-48.9, 1252.95, LOW], [-48.5, 1252.15, LOW], [-45.2, 1249.6, LOW], [-43.6, 1248.35, LOW], [-41.9, 1247.25, LOW], [-41.3, 1248.9, LOW], [-40.25, 1252, LOW],
  [-39.55, 1254.7, BARRED], [-38.8, 1257.2, BARRED], [-38.95, 1257.8, BARRED], [-39.55, 1257.95, BARRED], [-40.35, 1257.8, BARRED], [-42.4, 1256.85, LOW], [-44.6, 1256.35, LOW], [-46.4, 1256.1, BARRED], [-48.5, 1255.85, BARRED],
  [-50.2, 1255.8, BARRED], [-50.7, 1255.6, BARRED],
];

// Low bushes in a row, one by one a little to the left and to the right of it
const bushes = (line, step, size) => line.slice(1).flatMap((q, i) => {
  const p = line[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / step)), [dx, dz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  return Array.from({ length: n }, (_, k) => { const s = ((k + 0.5) * l) / n, o = (k + i) % 2 ? 0.3 : -0.3; return [p[0] + dx * s - dz * o, p[1] + dz * s + dx * o, size * (1 + 0.12 * ((k * 2) % 3 - 1)), 0.1, size * 2]; });
});

const ALONG = Math.atan2(0.95, 0.31), HIGH = 0.95; // the way in which most beds lie, and how high the bushes on them are
const BEDS = [[-34.2, 1204.3, ALONG, 3, 1.9], [-32.6, 1207.8, ALONG, 4, 2.1], [-23.6, 1212.95, ALONG, 3.2, 2.1], [-28.6, 1215, -0.65, 2.9, 2.2]];
// The crown of a small tree is 4 m wide and ends 5.05 m above its foot, times its size: only the upper part of it stands out of the ground
const red = ([x, z, turn, long, wide]) => {
  const n = Math.round(long - wide), half = (long - wide) / 2;
  return Array.from({ length: n + 1 }, (_, i) => { const s = half * ((2 * i) / n - 1); return [x + Math.cos(turn) * s, z + Math.sin(turn) * s, wide / 4, -0.1 - i * 0.07, (wide / 4) * 5.05 - HIGH]; });
};

export const BUKITBINTANG = {
  around: [-36, 1236, 40],
  // The last corners: north of the island in front of WOLO, as far as the place where the lane that turns off there joins the street. The map has a pavement in between
  asphalt: [[...[MCDONALDS, REDLAND, LOT10, WOLO].flatMap((kerb) => beside(kerb, 0.3)), [-37.7, 1191], [-42.2, 1183], [-43.6, 1183], [-41.9, 1190]]],
  raised: [
    { top: EARTH, ring: [...closed(part(NORTH, 0, 5)), ...part(NORTH, 14)] }, { top: SLABS, way: [0.32, 0.95], ring: closed(part(NORTH, 4, 15)) },
    { top: SLABS, way: [0.31, 0.95], ring: closed(part(SOUTH, 1, 13)) }, { top: EARTH, ring: [...closed(part(SOUTH, 0, 2)), ...part(SOUTH, 12)] },
    { top: SLABS, way: [0.59, 0.81], ring: WOLO_ISLAND }, { top: SLABS, way: [0.36, 0.93], ring: REDLAND_ISLAND },
    // As far as the lowest step in front of McDonald's
    pavement(MCDONALDS, [
      [-63.1, 1189.3], [-61.3, 1196.8], [-57.5, 1208], [-56, 1211.9], [-52.1, 1222.8], [-54.6, 1224.9], [-55.3, 1226], [-58.4, 1236.8], [-59.2, 1238.6], [-58.2, 1241.2], [-59.35, 1242.3], [-62.6, 1245], [-74.2, 1255],
    ], [-0.27, 0.96]),
    pavement(REDLAND, 2.6, [0.7, 0.7]), pavement(LOT10, 2.6, [0.84, -0.54]), pavement(WOLO, 2.6, [0.59, 0.81]),
  ],
  stripes: [
    { from: [-45.55, 1231.11], step: [0.87, -0.955], half: [0.47, 1.36], n: 7, red: [1, 0] }, { from: [-39.42, 1224.5], step: [0.8865, -0.806], half: [0.52, 1.42], n: 9, red: [0, -1] }, // north, from McDonald's to WOLO, with a small bend
    { from: [-44.79, 1234.55], step: [1.132, -0.064], half: [0.04, 1.11], n: 7, red: [-1, 0] }, { from: [-33.76, 1233.97], step: [1.135, -0.072], half: [0.13, 1.18], n: 9 }, // from McDonald's to Lot 10
    { from: [-29.56, 1220.59], step: [-0.49, 1.0615], half: [1.11, 0.54], n: 25, red: [1, -1] }, // from WOLO to Plaza Redland
    { from: [-39.5, 1252.24], step: [0.955, -0.726], half: [0.64, 1.96], n: 8, red: [1, 0] }, { from: [-27.78, 1243.48], step: [0.952, -0.716], half: [0.64, 1.98], n: 5, red: [0, -1] }, // south, over the strip
    { from: [-50.48, 1240.21], step: [0.355, 1.159], half: [1.53, -1.3], n: 10, red: [-1, 1] }, { from: [-24.7, 1217.95], step: [0.54, 1.075], half: [1.55, -1.37], n: 10, red: [1, -1] }, // west and east
    { from: [-44.79, 1257.56], step: [-0.237, 1.153], half: [1.8, 0.4], n: 4 }, { from: [-27.62, 1206.68], step: [0.665, -1.035], half: [1.5, 1.18], n: 3 }, // over the two lanes that turn off to the left
  ],
  paint: [
    // Where the diagonals meet
    [PALE, [[-37.71, 1233.09], [-34.17, 1232.9], [-33.93, 1235.16], [-37.65, 1235.39]]], ...picture(WALKER, WHITE, [-35.88, 1234.12], 0.85, 12),
    // Lids in squares of concrete
    ...[[-35.83, 1225.94], [-35.68, 1228.35], [-35.6, 1230.59]].flatMap((at) => [...square(STONE, at, 0.68, 45), ...lid(at, 0.33)]),
    // White lines around the islands. That of the last one is open where the last bars of two rows lie
    ...white(0.2, beside(NORTH, -0.33), beside(SOUTH, -0.36), [
      [-22.59, 1215.68], [-24.41, 1217.09], [-26.45, 1218.8], [-27.85, 1219.7], [-29.18, 1219.82], [-30.55, 1219.32], [-31.5, 1218.35], [-32.55, 1215.35], [-33.95, 1210.95], [-34.75, 1208.25], [-35.75, 1205.5], [-37, 1201.75], [-38.75, 1197.25],
      [-40, 1193.75], [-41.2, 1190], [-42.9, 1183.6], [-39.2, 1190], [-38, 1192.4], [-36.5, 1195.25], [-34.75, 1198.25], [-33.25, 1200.5], [-31.25, 1203.5], [-29.5, 1205.75], [-27.5, 1207.6], [-25.5, 1209], [-23, 1210.3],
    ], [
      [-46, 1248.4], [-42.12, 1245.12],
    ], [
      [-41.9, 1246.2], [-41.48, 1247.6], [-40.13, 1251.75], [-39.25, 1254.45], [-38.6, 1256.1], [-37.7, 1259.15], [-40, 1258.35], [-41.5, 1257.9], [-43.75, 1257.2], [-46.6, 1256.65], [-49.05, 1256.45], [-52.4, 1256.4], [-55.55, 1256.75], [-56.65, 1257], [-49.2, 1250.8],
    ]),
    // Nobody drives there: between them and the kerb of the one in front of Plaza Redland
    ...white(0.36, [[-43.1, 1246.15], [-42.1, 1246.35]], [[-44, 1246.9], [-42.7, 1247.15]], [[-44.9, 1247.65], [-43.5, 1247.95]], [[-45.8, 1248.35], [-44.4, 1248.62]], [[-50.45, 1251.95], [-49.15, 1252.15]], [[-51.45, 1252.75], [-50, 1252.95]],
      [[-52.4, 1253.5], [-50.75, 1253.75]], [[-53.25, 1254.25], [-52, 1254.85], [-52.5, 1256.3]], [[-54.05, 1254.9], [-53.15, 1255.3], [-53.5, 1256.4]], [[-54.85, 1255.5], [-54.2, 1255.8], [-54.45, 1256.45]]),
    // The gutters of pale concrete in front of the kerbs
    ...[part(MCDONALDS, 0, 6), part(MCDONALDS, 12), REDLAND, [...part(REDLAND_ISLAND, 15), ...part(REDLAND_ISLAND, 0, 4)]].map((kerb) => [STONE, beside(kerb, -0.18), 0.32]),
    // No stopping
    [YELLOW, [...beside(part(MCDONALDS, 0, 5), -0.72), [-46.15, 1229.65]], 0.12],
    [YELLOW, [...beside(part(MCDONALDS, 0, 5), -0.48), [-46.8, 1228.55], [-46.15, 1230.5], [-45.8, 1231.75], [-45.55, 1232.8], [-45.47, 1233.4]], 0.12],
    ...noStopping([[-45.25, 1233.4], [-45.2, 1234.3], [-45.4, 1235.4], [-46.1, 1236.45], [-47.1, 1237.4], [-48.9, 1238.95]], [[-45.47, 1233.4], [-45.55, 1234.2], [-45.8, 1235], [-46.45, 1235.9], [-47.35, 1236.75], [-49.1, 1238.25]], true),
    // the first bar lies on these lines
    [YELLOW, [[-49.1, 1238.25], [-52, 1240.7]], 0.12], ...noStopping([[-52.15, 1241.7], [-72.5, 1258.95]], [[-52, 1240.7], [-73, 1258.5]], true),
    ...noStopping(beside(WOLO, -0.72), beside(WOLO, -0.1), true), [YELLOW, beside(REDLAND, -0.4), 0.14], [YELLOW, beside(part(LOT10, 0, 12), -0.25), 0.14],
    // Where one stops
    ...waiting(3, [-38.9, 1255.2], [-31.45, 1250.3], [-30.25, 1254.1], [-37.7, 1259.45]), ...waiting(2, [-32.4, 1215.5], [-38.3, 1217.4], [-40.95, 1210.3], [-34.8, 1208.7]), ...waiting(3, [-17.15, 1226.25], [-20.5, 1218.7], [-16, 1216.9], [-12.8, 1224.3]),
    ...white(0.3, [[-40.6, 1258.2], [-41.9, 1262.65]], [[-23, 1206.6], [-24.55, 1209.45]]),
    // Which way the lanes go
    ...arrow([-55.3, 1245.5], [-57.95, 1247.85]), ...arrow([-53.55, 1247.8], [-56.3, 1250.2]), ...arrow([-51.75, 1250.25], [-54.4, 1252.55]),
    ...arrow([-44.15, 1213.2], [-45.5, 1209.3]), ...arrow([-46.9, 1214.6], [-48.25, 1210.7]), ...arrow([-22.9, 1247.4], [-21.7, 1251.1]), ...arrow([-25.2, 1248.8], [-24.1, 1252.7]), ...arrow([-12.05, 1211.95], [-15.15, 1214.45]), ...arrow([-10.65, 1214.75], [-13.75, 1217.25]),
    ...white(0.13,
      // the lanes of Jalan Bukit Bintang, west of the crossing and east of it
      [[-54.4, 1246.6], [-57, 1248.8]], [[-58, 1249.8], [-60.4, 1251.8]], [[-61.5, 1252.8], [-64.2, 1254.9]], [[-65.8, 1256.1], [-67.9, 1257.9]], [[-68.9, 1258.9], [-71.5, 1260.9]],
      [[-52.4, 1248.9], [-55, 1251.1]], [[-55.9, 1252.1], [-58.5, 1254.2]], [[-59.6, 1255.1], [-62.2, 1257.2]], [[-63.2, 1258.1], [-65.7, 1260.2]], [[-66.8, 1261.1], [-69.4, 1263.2]],
      [[-15.65, 1216.75], [-12.95, 1214.35]], [[-12.05, 1213.95], [-9.6, 1211.85]],
      // those of Jalan Sultan Ismail, north of it and south of it
      [[-56.45, 1190.6], [-55.25, 1194.2]], [[-54.8, 1195.6], [-53.6, 1199.1]], [[-53.1, 1200.6], [-51.9, 1204.1]], [[-51.5, 1205.5], [-50.3, 1209]], [[-49.8, 1210.4], [-48.65, 1213.9]],
      ...Array.from({ length: 7 }, (_, i) => [[-52.6, 1192.8], [-51.5, 1196.05]].map(([x, z]) => [x + 1.405 * i, z + 4.193 * i])),
      [[-42.95, 1194.3], [-41.8, 1197.8]], [[-41.3, 1199.3], [-40.2, 1202.5]], [[-39.7, 1204.1], [-38.5, 1207.6]],
      [[-24.3, 1247.5], [-23.2, 1250.8]], [[-22.6, 1252.5], [-21.5, 1255.8]], [[-20.9, 1257.5], [-19.8, 1260.8]], [[-19.3, 1262.5], [-18.4, 1265.4]],
      [[-34.7, 1258.2], [-33.6, 1261.6]], [[-33.1, 1263.2], [-32.2, 1266]], [[-32.1, 1256.2], [-31, 1259.6]], [[-30.4, 1261.4], [-29.3, 1264.8]]),
    // where the lane from the left joins
    ...white(0.2, ...Array.from({ length: 7 }, (_, i) => [[-58.2, 1258.2], [-57.5, 1257.6]].map(([x, z]) => [x - 1.53 * i, z + 1.277 * i]))),
    // On the pavements: where one waits, where one takes a picture, and the "French fries" in front of McDonald's
    ...[[[-29.85, 1243.05], 148], [[-31.2, 1246.95], -27], [[-44.4, 1255.4], 20], [[-47.75, 1231.2], 200]].flatMap(([at, turn]) => picture(WALKER, WHITE, at, 0.75, turn)),
    ...[[-31.16, 1211.52], [-54.2, 1235.2]].flatMap((at) => [...square(BLUE, at, 0.75, 45), ...picture(JUMPER, YELLOW, at, 1.35, 10)]),
    // red: from there to its end, 1 in the south or -1 in the north, a bar is red
    ...[[-55.8, 1231.65, 0.3], [-54.55, 1232.1, 0], [-53.5, 1232.4, -0.3], [-52.42, 1232.75, 0], [-51.15, 1233.05, 0.3]].flatMap(([x, z, red]) => {
      const bar = (from, to) => [[from, -1], [from, 1], [to, 1], [to, -1]].map(([t, side]) => [x - 0.4 * t + 0.27 * side, z + 1.38 * t + 0.08 * side]);
      return red ? [[YELLOW, bar(-Math.sign(red), red)], [RED, bar(red, Math.sign(red))]] : [[YELLOW, bar(-1, 1)]];
    }),
  ],
  // In front of WOLO, of Plaza Redland, of McDonald's and of Lot 10
  lamps: [[-29.3, 1214.2], [-44, 1252.5], [-51.7, 1226], [-21.7, 1234.6]].map(([x, z]) => [x, z, -1.89]),
  beds: BEDS,
  trees: [
    ...BEDS.flatMap(red),
    // along the pavement of McDonald's
    [-55.4, 1240.2, 0.8, 0.5], [-65.6, 1248.2, 0.62, 0.1], [-73.3, 1254.8, 1.12, 0.8],
    // on the strips: north of the crossing most of it is green, south of it only the middle
    ...bushes([[-49.6, 1190.6], [-47.9, 1194.9], [-46.2, 1201.7], [-44, 1207.3], [-42.9, 1210.6]], 1.05, 0.3), ...bushes([[-28.5, 1255.4], [-27.2, 1258.4], [-25.4, 1263.6]], 1.6, 0.26),
  ],
};
