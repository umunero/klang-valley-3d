// SMK Yaacob Latiff: the places and colours that school.js and school-near.js share. Nothing here makes a shape.

// The seven blocks (OpenStreetMap ways 1228773868, 1228773871, 1228773902, 1228773914, 1228773930, 1228773945 and 1228773952, 25 December 2026): their
// corners [x, z] and their height in metres (4 floors of 3.8 m and 3 of 3.83 m). The first one faces Lorong Peel.
export const BLOCKS = [
  { ring: [[1665.4, 3375.4], [1717.5, 3335.1], [1726.1, 3346.1], [1674, 3386.3]], h: 15.2 },
  { ring: [[1663.9, 3352.3], [1714, 3313.2], [1721.5, 3322.7], [1671.4, 3361.8]], h: 11.5 },
  { ring: [[1626.3, 3300.1], [1677.6, 3261], [1686, 3271.9], [1634.7, 3311]], h: 11.5 },
  { ring: [[1622.4, 3295.4], [1615.1, 3286.1], [1667.6, 3245.5], [1674.9, 3254.8]], h: 11.5 },
  { ring: [[1637.3, 3347.8], [1690.4, 3307.2], [1698.6, 3317.9], [1645.6, 3358.4]], h: 15.2 },
  { ring: [[1643, 3312.3], [1696.1, 3271.1], [1705.6, 3283.3], [1652.5, 3324.4]], h: 11.5 },
  { ring: [[1606.9, 3291], [1635.9, 3328], [1623.8, 3337.3], [1594.8, 3300.3]], h: 15.2 },
];

// The edge of the plot along Lorong Peel, from the south corner A to the east corner D (OpenStreetMap way 768071184). Places along it are metres from A.
export const A = [1666.7, 3398], D = [1820.1, 3273];
// The wall of the street: first the low coral fence with the gate (the service road starts at the corner, so the fence begins at 8 m), then the high yellow wall
// with the covered walkway in front of it. The drive of the school (OpenStreetMap, the service road that meets Lorong Peel at 1753.6, 3337.3) crosses at 104 m.
export const FENCE = [[8, 28]], WALL = [[28, 99], [109, 198]], GATE = [11, 17];

export const CREAM = 0xe9dcb0, MAROON = 0x8f3730, WINDOW = 0x6b7d90, TILE = 0x94463a, MUSTARD = 0xd69e3e, CORAL = 0xe0806e, BRICK = 0x6e2b25;
