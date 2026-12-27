// Doors in a ticket hall that lead to a mall, over a bridge or through a tunnel, without going down to the street. A trip that ends at one of
// the places behind such a door leads through it: the planner, the lesson, the guide and the map read this list.
//
// code: the station. name: what the sign over the door says. by: 'bridge', 'tunnel' or, right in the hall, 'door'.
// places: what lies behind it: { name, x, z, r }, a circle in metres of the world. Everything in the circle is behind this door. kind: what the
// search calls it. on: the way goes on through this building, and the game ends at its door. more: so many metres are still to walk there, where known.
//
// In a hall above the street: u, side: the door, the same as in `doors` of the file of the station. way: the bridge from there to the door of the
// mall, as points [x, z, metres above the ground], along `links` in stations.js (a test checks it).
// In a hall below the street: at: the end of the way, [along the platform, across it], dir: which way one looks there, way: the corners on the way to
// it, the first one at the gates, as for the exits in `hall` of the file of the station.

import { toWorld } from './station.js';

export const DOORS = [
  {
    code: 'MR6', name: 'Lot 10', by: 'bridge', u: -18.4, side: 1,
    way: [[2.7, 1322.66, 6.57], [9.2, 1323, 6.4], [6.7, 1313.5, 6.4], [8.9, 1307.7, 6.4], [14.3, 1306.2, 6.4]],
    places: [{ name: 'Lot 10', x: 38, z: 1278, r: 72 }],
  },
  {
    code: 'MR6', name: 'Sungei Wang', by: 'bridge', u: -18.4, side: -1,
    way: [[-13.74, 1327.83, 6.35], [-16.6, 1328.73, 6.35], [-23.45, 1328.95, 6], [-21.7, 1334.2, 5.8], [-18.3, 1344.7, 5.8], [-14.8, 1355.1, 5.8], [-21.6, 1359.1, 5.8], [-29.2, 1366, 5.8]],
    places: [{ name: 'Sungei Wang Plaza', x: -64, z: 1460, r: 100 }],
  },
  {
    code: 'KJ17', name: 'KL Eco City', by: 'bridge', u: 18.4, side: 1,
    way: [
      [-4284.8, 4315.8, 6.47], [-4280.5, 4318.3, 6.83], [-4277.2, 4320.7, 7.13], [-4272.6, 4324.2, 4.1], [-4264, 4334.4, 4.91], [-4266.2, 4346.3, 5.08],
      [-4256, 4353.2, 5.8], [-4244.7, 4357.3, 6.38], [-4216.5, 4367.5, 7.1], [-4202.8, 4368.9, 7.34], [-4175.5, 4371.7, 7.39], [-4158.1, 4373.8, 7.04],
      [-4149.7, 4376.8, 6.9], [-4116.3, 4378.8, 6.05], [-4083, 4380.8, 4.73], [-4054.5, 4390, 3.8], [-4041, 4393, 3.54],
    ],
    // Both circles are drawn by eye around the buildings of the map.
    places: [{ name: 'KL Eco City', x: -4080, z: 4335, r: 100 }, { name: 'Mid Valley Megamall', x: -3790, z: 4440, r: 170, on: 'KL Eco City', more: 220 }],
  },
  {
    code: 'KG09', name: '1 Utama', by: 'bridge', u: 18.4, side: -1,
    way: [[-10337.22, 1225.59, 9.9], [-10342, 1228.4, 9.92], [-10352.7, 1225.8, 10.09], [-10362.2, 1209.3, 10.43], [-10370.7, 1194.6, 10.72], [-10379, 1180.4, 10.36]],
    places: [{ name: '1 Utama E', x: -10451, z: 1063, r: 90 }, { name: '1 Utama', x: -10650, z: 850, r: 175, on: '1 Utama E' }],
  },
  {
    code: 'KG09', name: '1 Powerhouse', by: 'bridge', u: -18.4, side: -1,
    way: [
      [-10318.75, 1257.41, 9.02], [-10323.5, 1260.2, 8.71], [-10327, 1272.2, 8.01], [-10326.1, 1286.7, 7.36], [-10320.6, 1300, 6.85], [-10322.4, 1303.8, 6.61],
      [-10322.3, 1308.2, 6.42], [-10321.2, 1313.3, 6.2], [-10318.6, 1318, 6.01], [-10305.1, 1347.5, 5.81],
    ],
    places: [{ name: '1 Powerhouse', kind: 'building', x: -10410, z: 1461, r: 70 }],
  },
  {
    code: 'KG21', name: 'MyTOWN', by: 'tunnel', at: [148.6, 4.5], dir: [1, 0], way: [[0, 0], [5, 0], [10, 0], [22, 0], [26.5, 4.5], [42, 4.5]],
    places: [{ name: 'MyTOWN', x: 1276, z: 2595, r: 95 }, { name: 'IKEA Cheras', x: 1063, z: 2518, r: 90, on: 'MyTOWN' }],
  },
  {
    code: 'KJ10', name: 'Suria KLCC', by: 'tunnel', at: [-83, 121.8], dir: [0, 1], way: [[-30, 10.07], [-36.5, 10.07], [-36.5, 30.5], [-83, 30.5]],
    places: [{ name: 'Suria KLCC', x: 80, z: 72, r: 68 }],
  },
  {
    code: 'KJ10', name: 'Avenue K', by: 'door', at: [-38.8, -9], dir: [-1, 0], way: [[-30, -8.43]],
    places: [{ name: 'Avenue K', x: 214, z: -171, r: 45 }],
  },
];

// The doors of a station with their places in the world: where each ends (x, z), and how far that is from the door of the hall, or from its gates.
export function mallDoors(st) {
  const codes = Object.values(st.codes ?? {});
  return DOORS.filter((d) => codes.includes(d.code)).map((d, i) => {
    const line = d.at ? [...d.way, d.at] : d.way, [x, z] = d.at ? toWorld(st, ...d.at) : d.way.at(-1);
    let metres = 0;
    for (let k = 1; k < line.length; k++) metres += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]);
    return { ...d, i, x, z, metres };
  });
}

// 'the bridge to Lot 10', as people say it.
export const doorName = ({ by, name }) => `the ${by} to ${name}`;

// The place behind a door that a point in the world belongs to, or undefined.
export const behind = (door, { x, z }) => door.places.find((p) => Math.hypot(p.x - x, p.z - z) < p.r);
