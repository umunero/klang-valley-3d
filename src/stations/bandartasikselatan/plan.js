// Where things stand at Bandar Tasik Selatan, in metres of the world. No looks in this file, so that the tests and the files of the two stations can read it.
// Sources: OpenStreetMap (footways, entrances, buildings), the map of the game, and the heights of the hall (a test checks them); docs/places/bandartasikselatan.md.

// The covered bridge of the LRT station to TBS, and the footbridge of KLIA Transit that ends in it: the lines of `links` in shared/stations.js (a test compares
// them). [x, z, metres above the ground]. The first two pieces (cut at the border of the tiles, z = 9000: a floor is found only 40 m beyond the tile of the first point of its line) start at the north-west door
// of the hall (7.5 m over the ground, level with its floor) and go down 2.9 % to the foot of the tower, two flights of steps and a landing take it up 4.5 m to the level of the door of TBS (10.6 m over the ground), and from the corner
// of the tower 48 m level to that door. The footbridge of KLIA Transit starts at the north-east door of its hall and comes in from the side at [-78.9, 8964.2].
export const LRT_BRIDGE = [
  [[-41.7, 9036.4, 7.52], [-44.1, 9033.9, 7.69], [-38.8, 9028.3, 7.46], [-32.4, 9022, 7.19], [-32.1, 9017.6, 7.2], [-33.6, 9016, 7.24], [-40.8, 9004.5, 7.49], [-48.5, 8996.9, 7.66]],
  [[-48.5, 8996.9, 7.66], [-66.1, 8977.9, 7.24], [-78.9, 8964.2, 6.69], [-87.8, 8954.6, 6.3]],
  [[-87.8, 8954.6, 6.3], [-85.3, 8952.1, 8.58]],
  [[-85.3, 8952.1, 8.58], [-77.9, 8944.8, 8.52]],
  [[-77.9, 8944.8, 8.52], [-75.4, 8942.3, 10.7]],
  [[-75.4, 8942.3, 10.7], [-68, 8935, 10.64], [-71.4, 8928.4, 10.64], [-74.7, 8921.8, 10.63], [-79.9, 8911.8, 10.63], [-85, 8901.8, 10.62]],
];
export const ERL_BRIDGE = [
  [[-161.8, 9066.4, 7.32], [-164.7, 9063.8, 7.32], [-165.7, 9058.2, 7.31], [-164.5, 9051.9, 7.29], [-159.8, 9044, 7.27], [-152.2, 9035.8, 7.25], [-117.3, 9000, 7.1], [-99.7, 8981.9, 6.9]],
  [[-99.7, 8981.9, 6.9], [-78.9, 8964.2, 6.69]],
];
export const JOIN = [-78.9, 8964.2];

// Piers: [x, z, half the distance between two columns: 0 for one column]. Clear of roads, paths, houses and the tracks (a test checks it).
export const LRT_PIERS = [[-33.1, 9016.5, 0], [-49.2, 8996.2, 0], [-60.1, 8984.4, 0], [-77.7, 8965.5, 0], [-85.3, 8952.1, 0], [-77.9, 8944.8, 0], [-68, 8935, 0], [-77, 8917.4, 0]];
export const ERL_PIERS = [[-158.8, 9042.9, 2.4], [-140.7, 9024, 2.4], [-122.5, 9005.4, 2.4], [-104.4, 8986.7, 2.4], [-85.2, 8969.6, 0]];

// The doors of the two halls to the bridges: along the platforms, on the north-west wall.
export const DOORS = { SP15: -2.2, KT2: -1.9 };

// TBS (Terminal Bersepadu Selatan). The block of the map: five corners, 15.2 m high on legs that are 5.4 m high. Its long south-east face runs from
// [54.5, 8833.6] to [-122, 8919.3]; the main door is at [-85, 8901.8], where the bridge ends.
export const TBS = {
  corners: [[9.9, 8743], [54.5, 8833.6], [-85, 8901.8], [-122, 8919.3], [-166.5, 8828.7]],
  door: [-85, 8901.8], low: 5.4, high: 15.2,
  // The canopy of the map round the west end: 12 corners, 5.4 to 9.4 m.
  canopy: [[-124.3, 8914.5], [-159.3, 8933.7], [-169.1, 8935.9], [-179.1, 8935.5], [-188, 8931.1], [-196.6, 8923.1], [-203.9, 8907.9], [-207.1, 8898.9], [-205.7, 8888.2], [-200.8, 8879], [-192, 8871.1], [-154.7, 8852.8]],
};
