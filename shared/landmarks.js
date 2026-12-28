// Famous buildings that are modelled by hand. The map's own shapes inside the `clear` circles
// ([x, z, radius]) are left out so the two do not overlap.
// `level` flattens the ground: box is [ahead, right, ahead, right] in metres from x, z, looking along
// `turn` (0 = east), y the height above the sea, rise the slope ahead, soft the width of the edge.
// `bare` are strips without trees: [x, z, x, z, width].
// `hide` leaves out the map's own shapes as well, but only while the city is drawn: the map on screen
// and the search for a way still know them. `paved` are squares that the map lacks, each with its corners [x, z].
// `second` is another name of it, shown smaller below or behind `name`; `words` are further words that the search knows it by.
// `r` is how far it reaches from there, `tall` how high its highest point is above the ground, both in metres.
// `stand` [x, z] is where a visitor is brought to, with a good view of it. Without it: the closest free place.

export const LANDMARKS = [
  { id: 'petronas', name: 'Petronas Twin Towers', x: 21.5, z: -2, clear: [[62, -37, 34], [-19, 33, 34], [21, -2, 30]], r: 90, tall: 452, info: '452 m, the tallest twin towers in the world.' },
  {
    id: 'suria', name: 'Suria KLCC', x: 96, z: 94, stand: [122, 117], r: 50, tall: 36, info: 'The mall at the foot of the twin towers.',
    // From the mall down to the lake.
    paved: [[
      [184, 74], [173.9, 79], [116.5, 75.5], [74.5, 109.5], [71.8, 166], [71, 186], [108, 194], [117, 192], [118, 170], [114, 167], [116, 135], [118, 130], [141, 111], [143, 110],
      [173, 114], [175, 115], [182, 123], [185, 124], [200, 125], [201, 124], [206, 120], [209, 118], [211, 111], [206, 95], [194, 84],
    ]],
    bare: [[173, 86, 117, 82, 13], [117, 82, 81, 112, 17], [81, 112, 79, 165, 13]],
  },
  {
    id: 'convention', name: 'KL Convention Centre', x: 178, z: 440, stand: [193, 372], r: 115, tall: 30, info: 'Its roofs look like leaves. Aquaria KLCC lies below it.',
    // Along the park, and below the hall at the street.
    paved: [
      [[70, 327], [66, 321], [72.5, 314.7], [175.5, 421], [186, 423.5], [196.5, 428.5], [303, 407], [306, 419], [199, 440], [169, 429]],
      [[122, 504], [143, 526], [172, 533], [181, 521], [185, 478], [173, 470], [160, 467]],
    ],
    hide: [[85, 363, 20], [117, 397, 22], [145, 427, 20], [180, 448, 14], [224, 449, 22], [282, 437, 34], [160, 495, 12]],
    bare: [[50, 364, 156, 474, 24], [172, 430, 186, 474, 46], [150, 478, 160, 520, 56], [73, 322, 172, 424, 9], [198, 434, 304, 413, 9], [195, 366, 186, 424, 52]],
  },
  { id: 'kltower', name: 'KL Tower', x: -872, z: 557, clear: [[-872, 557, 40], [-939, 632, 10]], bare: [[-872, 556, -872, 558, 78]], r: 60, tall: 421, info: 'Menara Kuala Lumpur, 421 m, on top of Bukit Nanas.' },
  { id: 'merdeka118', name: 'Merdeka 118', second: 'Menara Merdeka Maybank', words: ['MMM'], x: -1211, z: 1796, clear: [[-1211, 1796, 62]], r: 90, tall: 679, info: '679 m, the second tallest building in the world.' },
  { id: 'exchange106', name: 'The Exchange 106', x: 788, z: 1779, clear: [[788, 1779, 40]], r: 70, tall: 452, info: '454 m, the centre of the Tun Razak Exchange.' },
  {
    id: 'batucaves', name: 'Batu Caves', x: -3070, z: -8799, y: 60.2, clear: [[-3070, -8799, 24], [-3114, -8801, 5]], r: 90, tall: 120, info: 'The 42.7 m golden statue of Lord Murugan and 272 colourful steps.',
    // A flat square, and behind the stairs the foot of the cliff.
    level: [{ turn: 2.1218, box: [-20, -95, 115, 95], y: 58, soft: 60 }, { turn: 2.1218, box: [-150, -75, -20, 75], y: 58, rise: -0.36, soft: 45 }],
    bare: [[-3066, -8825, -2990, -8920, 110]],
  },
  { id: 'abdulsamad', name: 'Sultan Abdul Samad Building', x: -1898, z: 1067, clear: [[-1898, 1067, 60], [-1895, 982, 40], [-2018, 1123, 6]], level: [{ box: [-175, -195, 60, 120], y: 35, soft: 45 }], bare: [[-2024, 1123, -2011, 1123, 16]], r: 90, tall: 96, info: 'Built in 1897, facing Merdeka Square.' },
  { id: 'jamek', name: 'Masjid Jamek', x: -1767, z: 992, clear: [[-1759, 998, 36]], r: 45, tall: 27, info: 'Built in 1909 where the rivers Klang and Gombak meet.' },
  { id: 'negara', name: 'National Mosque', x: -2201, z: 1754, clear: [[-2201, 1754, 70], [-2242, 1825, 18], [-2323, 1760, 8], [-2301, 1770, 5]], r: 140, tall: 74, info: 'Masjid Negara, with its folded umbrella roof and 73 m minaret.' },
  { id: 'putra', name: 'Putra Mosque', x: -2505, z: 24528, clear: [[-2505, 24528, 135]], r: 110, tall: 116, info: 'The pink mosque beside Putrajaya Lake.' },
  { id: 'theanhou', name: 'Thean Hou Temple', x: -2663, z: 3991, clear: [[-2663, 3991, 45]], r: 60, tall: 32, info: 'A six-tier Chinese temple on Robson Hill.' },
  { id: 'stadium', name: 'Bukit Jalil National Stadium', x: -2248, z: 11414, clear: [[-2248, 11414, 160]], r: 170, tall: 43, info: 'One of the largest stadiums in the world.' },
  { id: 'bluemosque', name: 'Shah Alam Blue Mosque', x: -21171, z: 8425, clear: [[-21171, 8425, 80]], r: 130, tall: 143, info: 'Its four minarets are 142 m tall.' },
  { id: 'pyramid', name: 'Sunway Pyramid', x: -11638, z: 9434, clear: [], r: 190, tall: 58, info: 'The mall with the giant lion.' },
];

const HIDDEN = LANDMARKS.flatMap((l) => l.hide ?? []);

// Whether a landmark stands in place of a building. ring: its outline as x, z, x, z ... on a map tile that begins at ox, oz.
export function replaced(ring, ox, oz) {
  let x = ox, z = oz;
  for (let i = 0; i < ring.length; i += 2) {
    x += (ring[i] * 2) / ring.length;
    z += (ring[i + 1] * 2) / ring.length;
  }
  return HIDDEN.some(([hx, hz, r]) => Math.hypot(x - hx, z - hz) < r);
}
