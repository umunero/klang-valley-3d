// Famous buildings that are modelled by hand. The map's own shapes inside the `clear` circles
// ([x, z, radius]) are left out so the two do not overlap.
// `level` flattens the ground: box is [ahead, right, ahead, right] in metres from x, z, looking along
// `turn` (0 = east), y the height above the sea, rise the slope ahead, soft the width of the edge.
// `bare` are strips without trees: [x, z, x, z, width].

export const LANDMARKS = [
  { id: 'petronas', name: 'Petronas Twin Towers', x: 21.5, z: -2, clear: [[62, -37, 34], [-19, 33, 34], [21, -2, 30]], r: 90, info: '452 m, the tallest twin towers in the world.' },
  { id: 'kltower', name: 'KL Tower', x: -872, z: 557, clear: [[-872, 557, 40], [-939, 632, 10]], bare: [[-872, 556, -872, 558, 78]], r: 60, info: 'Menara Kuala Lumpur, 421 m, on top of Bukit Nanas.' },
  { id: 'merdeka118', name: 'Merdeka 118', x: -1211, z: 1796, clear: [[-1211, 1796, 62]], r: 90, info: '679 m, the second tallest building in the world.' },
  { id: 'exchange106', name: 'The Exchange 106', x: 788, z: 1779, clear: [[788, 1779, 40]], r: 70, info: '454 m, the centre of the Tun Razak Exchange.' },
  {
    id: 'batucaves', name: 'Batu Caves', x: -3070, z: -8799, y: 60.2, clear: [[-3070, -8799, 24], [-3114, -8801, 5]], r: 90, info: 'The 42.7 m golden statue of Lord Murugan and 272 colourful steps.',
    // A flat square, and behind the stairs the foot of the cliff.
    level: [{ turn: 2.1218, box: [-20, -95, 115, 95], y: 58, soft: 60 }, { turn: 2.1218, box: [-150, -75, -20, 75], y: 58, rise: -0.36, soft: 45 }],
    bare: [[-3066, -8825, -2990, -8920, 110]],
  },
  { id: 'abdulsamad', name: 'Sultan Abdul Samad Building', x: -1898, z: 1067, clear: [[-1898, 1067, 60], [-1895, 982, 40], [-2018, 1123, 6]], level: [{ box: [-175, -195, 60, 120], y: 35, soft: 45 }], bare: [[-2024, 1123, -2011, 1123, 16]], r: 90, info: 'Built in 1897, facing Merdeka Square.' },
  { id: 'jamek', name: 'Masjid Jamek', x: -1767, z: 992, clear: [[-1759, 998, 36]], r: 45, info: 'Built in 1909 where the rivers Klang and Gombak meet.' },
  { id: 'negara', name: 'National Mosque', x: -2201, z: 1754, clear: [[-2201, 1754, 70], [-2242, 1825, 18], [-2323, 1760, 8], [-2301, 1770, 5]], r: 140, info: 'Masjid Negara, with its folded umbrella roof and 73 m minaret.' },
  { id: 'putra', name: 'Putra Mosque', x: -2505, z: 24528, clear: [[-2505, 24528, 135]], r: 110, info: 'The pink mosque beside Putrajaya Lake.' },
  { id: 'theanhou', name: 'Thean Hou Temple', x: -2663, z: 3991, clear: [[-2663, 3991, 45]], r: 60, info: 'A six-tier Chinese temple on Robson Hill.' },
  { id: 'stadium', name: 'Bukit Jalil National Stadium', x: -2248, z: 11414, clear: [[-2248, 11414, 160]], r: 170, info: 'One of the largest stadiums in the world.' },
  { id: 'bluemosque', name: 'Shah Alam Blue Mosque', x: -21171, z: 8425, clear: [[-21171, 8425, 80]], r: 130, info: 'Its four minarets are 142 m tall.' },
  { id: 'pyramid', name: 'Sunway Pyramid', x: -11638, z: 9434, clear: [], r: 190, info: 'The mall with the giant lion.' },
];
