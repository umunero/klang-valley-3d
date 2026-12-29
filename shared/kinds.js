// Codes used inside the map tiles, shared by the data scripts and the game.

// Ground types, in painting order: later ones are drawn over earlier ones.
const AREAS = [
  'airfield', 'homes', 'shops', 'factory', 'civic', 'square', 'farm', 'palms', 'bare', 'grass', 'scrub', 'park', 'forest', 'golf',
  'cemetery', 'wetland', 'sand', 'rock', 'gravel', 'paved', 'water', 'plaza', 'parking', 'track', 'pitch', 'court', 'play', 'pool',
  'apron', 'runway',
];
export const AREA = Object.fromEntries(AREAS.map((name, i) => [name, i]));

// Building styles.
export const STYLE = { house: 0, shop: 1, flat: 2, office: 3, factory: 4, civic: 5, worship: 6, canopy: 7, parking: 8, condo: 9, mall: 10 };
export const PITCHED = 16; // added to the style when the roof slopes
export const KNOWN = 32; // added when the height comes from OpenStreetMap. Without it: measured from satellites, or a guess, see scripts/measure-heights.mjs

// Road classes. Up to SERVICE they are for cars.
export const ROAD = { motorway: 0, trunk: 1, primary: 2, secondary: 3, tertiary: 4, street: 5, service: 6, plaza: 7, path: 8, steps: 9, track: 10 };
export const LINK = 1; // slip road
export const ONEWAY = 2;
export const COVERED = 4;
export const ZEBRA = 8;
export const AISLE = 16;
export const BRIDGE = 32;

export const PLACES = ['place0', 'place1', 'place2', 'place3', 'place4', 'mall', 'sight', 'hospital', 'school', 'worship', 'food', 'hotel', 'park', 'shop', 'building'];
