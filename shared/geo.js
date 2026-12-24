// Shared by the data scripts (Node) and the game (browser).
// World space: metres, x = east, z = south, y = up. The origin is the Petronas Towers.

export const LAT0 = 3.1579;
export const LON0 = 101.7116;
export const M_LAT = 110574;
export const M_LON = 111151;
export const TILE = 1000;

export const lonToX = (lon) => (lon - LON0) * M_LON;
export const latToZ = (lat) => (LAT0 - lat) * M_LAT;
export const xToLon = (x) => LON0 + x / M_LON;
export const zToLat = (z) => LAT0 - z / M_LAT;

// The world is two rectangles of 1 km tiles (inclusive): the Klang Valley itself,
// and a corridor south so the KLIA Transit line reaches the airport.
export const REGIONS = [
  { tx0: -40, tz0: -16, tx1: 15, tz1: 28 },
  { tx0: -9, tz0: 29, tx1: 5, tz1: 49 },
];

export const WORLD = { x0: -40000, z0: -16000, x1: 16000, z1: 50000 };

export const inWorld = (tx, tz) =>
  REGIONS.some((r) => tx >= r.tx0 && tx <= r.tx1 && tz >= r.tz0 && tz <= r.tz1);

export const tileKey = (tx, tz) => `${tx}_${tz}`;
