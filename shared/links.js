// Parts of stations that the map only has as "a building on layer 1". Drawn as houses they were flats on columns beside the platform, with
// windows and air conditioners over the road. What they really are was looked up from above in satellite pictures, 25 December 2026.
// Each is the middle of its corners, [x, z]. When the map is built anew this list has to be looked through again.

import { ROAD, STYLE } from './kinds.js';

// The building of the station itself, or its stairs to the street: the game draws its own there.
const OWN = [
  [-24982.1, 10020.8], // Seksyen 7 Shah Alam: the stairs and escalators on the south side
  [3191.6, 7356.6], // Taman Mutiara: the hall
];
// Covered footbridges between a station and the other side of the road.
const BRIDGES = [
  [-28863.7, 10990.5], // Jalan Meru, below the track
  [3133.8, 7305.4], // Taman Mutiara: the long way along Jalan Mutiara Timur
  [3268.6, 7397.2], // Taman Mutiara: gate A
  [-7631.7, 3233.5], // Phileo Damansara, over the highway
  [-11508.4, -4385.3], // Sri Damansara Barat, to the car park
  [-3573.9, -4072.4], // Kentonmen: gate B
  [-5625.5, 19316.4], // Putra Permai
];
const HEIGHT = 3.9; // metres from the bottom of such a bridge to the top of its roof
const DECK = 5.4; // metres from the street to its bottom

// Where the map was built, footbridges were cut where they ran through a station or its stairs. What was left hanging in the air right at the
// stairs was looked for on 27 December 2026. Each is the first point of a footbridge or of steps.
const SCRAPS = [ // short pieces that lead nowhere
  [1408.8, -749.5], [1406.2, -740.2], // Damai
  [2648.3, -1001.5], [2648.4, -1011.1], // Jelatek
  [-1805.1, -1712.5], [-1744.4, -1712.4], // Titiwangsa
  [-30095.4, 15722.6], // Seri Andalas
  [-29998.6, 16884.3, 3], // Klang Jaya, the piece of 3 m
  [-1389.6, 2066.6], // Maharajalela
];
// Steps that ended up to two metres over the street. They go down to it: [x, z, which point, 0 is the first and -1 the last].
const FEET = [
  [-13082.7, 938.3, 0], // Surian
  [-15483.8, -2090.5, -1], // Kwasa Damansara
  [-9222.7, -5538.1, 0], // Sri Damansara Timur
  [-29998.6, 16884.3, 0], // Klang Jaya
  [-30102.6, 15748.7, -1], // Seri Andalas
];
// A hole of 7 m in the long footbridge at Bukit Dukung: [the first point of the piece, the place it goes on to].
const HOLES = [[6614.6, 14482.9, 6626.4, 14509.7]];

// Longer footbridges that were cut there, 28 December 2026. In reality they lead into the ticket hall. In the game people come and go by the stairs of the station,
// so what crosses a street comes down beside those, what stops just in front of the hall reaches its wall, and a stump that leads nowhere is gone.
// at: the loose end. off: so many points of the way go, all of them without a number. steps: from what is left (`from`, if that is not `at`) down to the street, there. to: on to
// that place, [x, z, metres over the ground], without a third number as high as before. With both the steps begin there. via: corners on the way to `to`.
// What reaches the wall of a hall has a door there, see DOORWAYS: its last metres are level and straight, or there is a gap beside the door.
const ENDS = [
  // Bangsar: the bridge along the east side, cut in two by the stairs of exit A, and the stump over the street in the west
  { at: [-3610.9, 3381.6], off: 2, from: [-3621.3, 3395.2], steps: [-3614.2, 3385.9] }, { at: [-3606.3, 3375.6], off: 2, from: [-3597, 3363.5], steps: [-3604.1, 3372.8] }, { at: [-3647.2, 3378.6] },
  // Titiwangsa, LRT: three stumps, the bridge beside exit E, the bridge to the hall
  { at: [-1818.6, -1725.4] }, { at: [-1802.6, -1727.7] }, { at: [-1801.2, -1722] },
  { at: [-1799.1, -1708.6], off: 0, steps: [-1797.5, -1699.2] }, { at: [-1805.5, -1734.7], off: 1, via: [[-1805.6, -1736, 6.4]], to: [-1807.8, -1735.8, 6.4] },
  // Titiwangsa, KL Monorail: a bridge to each side of the hall, and the landing that reached beyond its end
  { at: [-1733.9, -1688.2], off: 1, via: [[-1733, -1688.2, 6.17]], to: [-1733.8, -1690.2, 6.17] }, { at: [-1727.4, -1706.5], off: 0, to: [-1726.3, -1703.5, 6.2] }, { at: [-1709.5, -1713.7], off: 1 },
  // Pasar Seni: inside the building over the river three ways meet. The steps end before it, or the rails of the others would stay closed.
  { at: [-1947.5, 1725.9], off: 1, via: [[-1946.1, 1725.75, 6.3]], to: [-1947.5, 1725.9, 6.3] },
  // Sultan Ismail: beside exit B
  { at: [-1925.2, -378.4], off: 0, steps: [-1926, -368.7] },
  // Ara Damansara: stairs up to 16 m with nothing there, the piece behind them, steps below the platforms, and the bridge beside exit A
  { at: [-13937.5, 5534] }, { at: [-13909.8, 5496.2] }, { at: [-13898.4, 5500.5] }, { at: [-13877.3, 5491.5], off: 1, from: [-13872.5, 5480.2], steps: [-13877.1, 5491] },
  // Kampung Batu: steps and ramps that the stairs of exit A cut. The ramp now ends where the steps begin.
  { at: [-4053.2, -5272.5] }, { at: [-4055.5, -5275.1], off: 2, from: [-4063.1, -5283.8], steps: [-4056.2, -5276] }, { at: [-4046.1, -5280.1], off: 4 }, { at: [-4047.5, -5273.3] },
  { at: [-4050.8, -5274], off: 8, to: [-4063.1, -5283.8] },
  // All other stations but the approved ones, which stand at the end. A bridge as high as the platforms reaches their edge.
  // Sentul Timur
  { at: [-1808.7, -3075.7], off: 1 }, { at: [-1799.1, -3080.2], off: 1, via: [[-1797.6, -3078.4, 5.9]], to: [-1800.5, -3077.8, 5.94] },
  // Chan Sow Lin
  { at: [425.5, 3397.4] }, { at: [424.7, 3402.1], off: 1, from: [418.6, 3412.5], steps: [421.9, 3403.4] },
  { at: [467.5, 3269.8], off: 2, from: [472.7, 3249.7], steps: [475.3, 3259] },
  // Ampang
  { at: [5409.7, 747.7], off: 0, steps: [5408.1, 757.1] },
  // Sentul
  { at: [-1770.2, -2271.4], off: 0, via: [[-1773, -2271, 6.24]], to: [-1775.8, -2270, 6.26] },
  // PWTC
  { at: [-2039.7, -948.7], off: 0, to: [-2052.1, -948.4] }, { at: [-2000.7, -982.1], off: 2, from: [-2012.4, -980.8], steps: [-2003, -978.6] },
  { at: [-1992, -983.1], off: 2, from: [-1986.5, -986], steps: [-1986.9, -976.3] },
  // Bandaraya
  { at: [-1891.7, 230.2], off: 0, to: [-1893.4, 229.8, 11] }, { at: [-1891, 194.8], off: 0, to: [-1887.1, 198.8, 10.7] },
  // Taman Suntex
  { at: [5745.4, 9530.8], off: 0, steps: [5736.7, 9535.1] },
  // Bandar Tun Hussein Onn
  { at: [7062.9, 12083.3], off: 0, steps: [7071.1, 12088.4] },
  // Kampung Baru
  { at: [-425.3, -391.2] }, { at: [-421.6, -393.8], off: 1 },
  // Kerinchi
  { at: [-4890.8, 4664], off: 0, steps: [-4881.5, 4666.6] },
  // Lembah Subang
  { at: [-13388, 5053], off: 0, to: [-13389.1, 5054.6, 11.4] }, { at: [-13401.9, 5072.6] }, { at: [-13403.4, 5074.8] }, { at: [-13407.8, 5081] },
  { at: [-13415.9, 5075.6] },
  // Glenmarie
  { at: [-13472.6, 6840.5] }, { at: [-13461.8, 6868.7] }, { at: [-13484.1, 6835.2], off: 0, to: [-13485.7, 6840.3, 6.55] },
  { at: [-13484.7, 6839.3], off: 1, via: [[-13485.7, 6840.3, 6.55]], to: [-13482.3, 6839, 6.49] },
  // Subang Jaya
  { at: [-13798.5, 8074.8] }, { at: [-13833.5, 8072.6] }, { at: [-13805.4, 8086.1], off: 1, via: [[-13805.4, 8086.6, 6.24]], to: [-13805.2, 8084, 6.18] },
  { at: [-13790.8, 8084.9], off: 1, via: [[-13789.6, 8088.6, 6.21], [-13795, 8088.2, 6.22]], to: [-13794.8, 8084.8, 6.15] },
  // Wawasan
  { at: [-13714.4, 13562.5], off: 2 },
  // Jelatek
  { at: [2651.4, -1011.1], off: 0, steps: [2646.7, -1002.6] }, { at: [2651.4, -1075], off: 0, steps: [2649.5, -1065.5] },
  // Damai
  { at: [1426.1, -745.6] }, { at: [1433.8, -743.9], off: 1 },
  // Putrajaya & Cyberjaya
  { at: [-4534, 25047.4], off: 0, to: [-4512.8, 25051.4] }, { at: [-4482.9, 25057.1], off: 2 },
  // Salak Tinggi
  { at: [223.6, 36726.7] }, { at: [216.1, 36727.1] }, { at: [211.4, 36727.4] }, { at: [191.2, 36728.6] }, { at: [180.9, 36729.2] },
  // Tun Sambanthan
  { at: [-2173.5, 2924.7], off: 2 },
  // Maharajalela
  { at: [-1387.4, 2105.4], off: 1, via: [[-1386.8, 2106, 6.27]], to: [-1385.1, 2103.9, 6.38] }, { at: [-1393, 2074.4] }, { at: [-1393.8, 2071.1] }, { at: [-1396.5, 2071.3] },
  { at: [-1403.6, 2067.9] }, { at: [-1403.8, 2065.7] },
  // Bukit Nanas
  { at: [-717.7, 181.3] }, { at: [-749.9, 193.6] },
  // Sungai Buloh
  { at: [-14527.8, -5284.9], off: 0, steps: [-14537.1, -5287.6] },
  // Sri Damansara Timur
  { at: [-9220.9, -5623.8], off: 0, to: [-9223.2, -5621.1] }, { at: [-9211.8, -5545.1], off: 0, steps: [-9203.7, -5539.8] },
  { at: [-9220.3, -5621], off: 1, from: [-9223.2, -5621.1], steps: [-9227.4, -5629.8] },
  // Jinjang
  { at: [-6223.9, -5707], off: 0, steps: [-6214.3, -5707.7] },
  // Sungai Besi
  { at: [-344.5, 10461.1], off: 0, steps: [-343.3, 10451.5] },
  // Serdang Raya Utara
  { at: [-749, 12798.7], off: 1 },
  // 16 Sierra
  { at: [-6293.8, 21260.9], off: 0, to: [-6292.3, 21260.9], steps: [-6283.3, 21264.4] },
  // UiTM Shah Alam
  { at: [-23420.9, 10524.6], off: 0, steps: [-23428, 10531.1] },
  // Bandar Baru Klang
  { at: [-27335.5, 10518.5], off: 1, from: [-27335.3, 10527.8], steps: [-27328.5, 10520.9] },
  // Seri Andalas
  { at: [-30126, 15713.1], off: 0, to: [-30120.2, 15714.7], steps: [-30117.7, 15724] },
  // Klang Jaya
  { at: [-29968.5, 16887.4], off: 0, steps: [-29969.2, 16877.8] }, { at: [-29915.8, 16876.4], off: 0, steps: [-29915.6, 16866.7] },
  // Bandar Bukit Tinggi
  { at: [-29505.3, 18231], off: 0, steps: [-29514.2, 18234.7] }, { at: [-29522.1, 18251], off: 0, steps: [-29525.8, 18242.1] },
  // Johan Setia
  { at: [-28050.2, 20076.9] }, { at: [-28054.4, 20072] },
  // BU11
  { at: [-11855.5, 2707.9], off: 0, steps: [-11847.9, 2701.9] }, { at: [-11801.2, 2736], off: 0, steps: [-11792.4, 2731.9] },
  // Damansara Idaman
  { at: [-13054, 3877.6] }, { at: [-13056.4, 3886.6] }, { at: [-13058.6, 3894.9] }, { at: [-13059.4, 3897.6] }, { at: [-13061.5, 3905.4] },
  { at: [-13062.2, 3908.2], off: 0, steps: [-13044.8, 3903.6] },
  // Subang
  { at: [-13389, 5756.9], off: 0, steps: [-13389.7, 5747.3] },
  // Glenmarie 2
  { at: [-13667, 6944.5], off: 0, steps: [-13660.4, 6937.5] },
  // Kinrara BK5
  { at: [-7522.1, 11890.5], off: 0, to: [-7521.6, 11891.9], steps: [-7511.9, 11890.9] },
  // IOI Puchong Jaya
  { at: [-10036, 12111.1], off: 0, to: [-10037.6, 12110.2, 10.9] }, { at: [-10055.7, 12100.8] },
  { at: [-10058.2, 12099.4], off: 0, steps: [-10047.5, 12104.9] },
  // Taman Perindustrian Puchong
  { at: [-10895.4, 14989.3], off: 0, steps: [-10904.8, 14986.9] },
  // Stations that the owner has approved, on their word of 28 December 2026. Other ends there meet what their own files build.
  // Bandar Utama: the walkway beside exit B
  { at: [-10365.8, 1189.6], off: 1, from: [-10369.3, 1191.5], steps: [-10374.1, 1183.1] },
  // Cochrane
  { at: [1319.3, 2905.6], off: 0, steps: [1309.9, 2907.8] },
  // Pasar Seni, LRT: the walkway over the river goes down to the landing of exit E, whose signs lead to it. It ran 4 m over that exit.
  { at: [-1822.8, 1705.1], off: 3, to: [-1825.5, 1705.4, 6.7] },
  // KLIA T1: two bridges over the road
  { at: [-765.1, 44541.1], off: 0, steps: [-755.6, 44542.9] }, { at: [-903.7, 44634.8], off: 0, steps: [-903.1, 44644.4] },
  // Imbi: over the road in the west
  { at: [-339.5, 1753.9], off: 0, steps: [-331, 1749.4] },
  // Far from all stations: 2 m of stairs at the corner of a long footbridge, that lead down to nothing
  { at: [-17467.3, 2705.3] },
];
// Where such a bridge reaches the side of a raised hall there is a door, by the code of the station: u: along the platforms, side: of the hall,
// wide: as wide as the bridge. Between two stairs a door is right in the middle, or its gates stand too close to one of them. bridge: its sign says so. Doors that the file of a station has are not here, see `doors` in src/stations/README.md.
const door = (u, side) => ({ u, side, wide: 2.3, bridge: true });
const DOORWAYS = {
  AG1: [door(16.1, -1)], AG2: [door(19.2, -1)], AG3: [door(0, -1)], KJ27: [door(19.2, -1)], KJ28: [door(8.7, 1), door(19.2, 1)],
  MR3: [door(0, 1)], MR11: [door(0, -1), door(-11.7, 1)],
};
export const doorwaysOf = ({ codes }) => Object.values(codes).flatMap((c) => DOORWAYS[c] ?? []);
// Ends of raised ways where one goes on although the map shows nothing there. No rail stands across them, see src/world/ends.js. Those that `to` above
// leads to a hall or a platform are not here, nor are the ways of a station itself, see `links` in stations.js.
export const MEETS = [
  [-4298.7, 4281.8], // Abdullah Hukum: the top of exit B
  [-67.1, 1650.8], // Imbi: the wall of Berjaya Times Square
];
// In front of those steps no tree stands: strips [x, z, to x, to z, wide], from half way down to 8 m beyond their foot.
export const LANDINGS = ENDS.flatMap(({ at: [x, z], steps, to, from = to ?? [x, z] }) => {
  if (!steps) return [];
  const [fx, fz] = steps, l = Math.hypot(fx - from[0], fz - from[1]), q = 8 / l;
  return [[(from[0] + fx) / 2, (from[1] + fz) / 2, fx + (fx - from[0]) * q, fz + (fz - from[1]) * q, 5]];
});
// Pieces of a street that run on the ground below a station. OpenStreetMap calls them a tunnel, so the map leaves them out, 28 December 2026: from the end of
// one street to the start of the next one, [x, z, x, z].
const GAPS = [
  [-3551.2, -4222.1, -3540.9, -4091.4], [-3557.9, -4082.9, -3569.3, -4220.8], // Kentonmen: both sides of Jalan Ipoh
  [-3392.3, -3551.2, -3386.6, -3538.9], [-3428, -3521.4, -3433.8, -3534.3], // Jalan Ipoh: the same road below the two footbridges of the station
];
// Where such a street runs below a raised station, its columns stand in one row between the two sides of the road, in line with those of the track, by the code
// of the station: metres from its middle. The data script did not know that road and had put them on it.
const AMID = { PY14: 0.34 };
export const amid = ({ codes }) => Object.values(codes).map((c) => AMID[c]).find((v) => v !== undefined);
// The two footbridges of the station Jalan Ipoh over that road. The map has each as one house together with the building at its end, so a house stood across the
// street. What lies from one corner of it to another one, in the order of the map, becomes a covered footbridge: [x, z, x, z].
const SPANS = [
  [-3378.1, -3544.9, -3381.5, -3553.5], // in the east
  [-3471.3, -3575.1, -3469.6, -3571.3], // in the west, and along the road to the north
];
// Between the two the way on foot leads over the tracks, as high as they are: its first point, and which of its points stay. In the map it lay on the street.
const LEVEL = { at: [-3477, -3570.2], from: 9, to: 12 };
// Columns that held what is gone.
const BARE = [
  [-4056.5, -5276.3], [-4082.3, -5306.7], [-4069.9, -5295.9], // Kampung Batu
  [-13424.1, 5070.6], [471.5, 3254.3], [-2006.6, -981.4], [-4498.6, 25054.1], [-2188.8, 2920], [-732.2, 188],
  [-18676.6, 8724.2], // Stadium Shah Alam: the track comes out of the ground here
  [470.8, 3775.2], [578.4, 4561], // the track to Putra Heights behind Chan Sow Lin leaves the ground later now, and further south it does not leave it any more
  // They stood on the rails of another line, and there is no room for them near: at Glenmarie, where the wide Jalan Lapangan Terbang lies below, and near Taman Mutiara
  [-13524.1, 6703.1], [2892.1, 6600],
];
// Columns of bridges that stood on the rails of a line, or had their beam so low over them that a train drove through it: where from, and how far to where there is
// room, in metres to the east and to the south. A fifth number: the legs, two of them so far beside the middle, or with a minus a single one beside the bridge.
// A sixth one: it is turned by so much, 3.14 for a single leg that comes to stand on the other side.
const ASIDE = [
  [-253.4, 563.5, 0, 0, -11.3, 3.14], // the KL Monorail near Raja Chulan: its long arm went through the other track, which lies 1.2 m lower
  [-13282.1, 5131.4, 0.3, -2, -1.5], [-5169.7, 4789.5, 2.5, 0.6, 3.5], [-5287.7, 4786.1, 1.3, 0.7, 0], [-5245.2, 4786.3, 9.5, 1.5, -0.5], [-3372.9, 3152.1, 2, 1.9, 5.75], [-3346.5, 3121.9, 2.1, 1.8, 5.75],
  [-3202.6, 2936.1, 2.4, 2.6], [2600.1, -801.9, 0, -2.5], [2517.3, -768.3, 0, 0, -3], [2547, -772.5, 0, 0, 5.5], [2574, -783.8, 3.8, -3.9], [3021, -2713.1, 0, 0, 0], [3011.1, -2684.8, -4, -1.4, 7.25],
  [3068.9, -2810.3, 0, 0, -4], [3154.3, -3913.2, 1.5, -0.1], [3236.7, -3497.7, 2, 0.1], [2697.6, -4967.7, 7.5, -0.5], [1835.1, -5631.6, 0.4, -2], [515.9, 3884.9, -0.4, 0.9], [419.9, 3618.4, -1.9, -1.6],
  [409.4, 3590.4, -7.3, -6.8], [420.4, 3467.8, 7.8, -5.4, -0.5], [460.1, 3236.3, 1.3, 0.7], [416.1, 3462.3, -4.6, 3], [502.2, 3895.8, -0.4, 0.9], [514.2, 3868.4, 1.9, -3.5], [419.5, 3584.8, 3.3, 3.1], [406, 3525.2, -1.9, 2.3],
  [568.4, 3995, 0, 0, -3.5], [589.6, 4376.1, -2, 0.4], [429, 4823.7, 8.9, -1.5], [2955.9, 3110.3, -1.9, -4.1], [2475.3, 3390.5, -6.8, -3.2], [2920.6, 3128.4, -0.2, -3], [2927.7, 3127.1, 0.5, 5.5], [3752.8, 2646.4, 1, 2.3],
  [-617.7, 6459.6, 2.4, -0.5], [-618.4, 6469.3, -0.5, 0.1], [96.6, 8918.7, 0.4, 0.9], [-449.5, 10527.4, 0.5, 0], [-349.8, 10023.7, 1.9, -1.6], [-361, 10101.3, -7.5, 2.7], [-417.6, 10121.4, -5.7, 2],
  [-475.1, 10751.1, 1.4, -2.1], [-482.4, 10748.6, -1, 1.7], [-2945.8, 10678.7, 1.8, 0.9], [-2873.2, 10663.2, -4.8, -2.7], [-2898.4, 10662.6, -1.3, -0.8], [-3031.9, 10690.8, 2.5, 1.6], [-3019.1, 10679.7, -7.1, -4.7],
  [4192.3, 8763.7, 2.2, -8.2], [4166.4, 8755, 1.3, -4.8], [4179.7, 8757.2, 1.1, -4.4], [-15142.5, 644.1, 11.8, -2, -3], [-15152, 631, 11.2, 4.3, 10.75], [-9023.8, -5975.5, 1.6, 7.8, 6.75],
  [-9007.8, -5996.2, 3.4, -11.5], [-3520.9, -3803.4, 1.5, 0.2], [-1466.1, 5925.8, -3.3, 5.6], [-1031.8, 6278.5, -2.4, 2.5], [-1038.8, 6265.8, 2, -2.2], [-1020, 9144.2, 0.7, -4.4], [-564.7, 11849.4, -4.5, 0],
  [-561.6, 11859.6, 2.5, 0], [-3164.5, 17793.2, 0, -4.5], [-4161.6, 18420.2, -1.5, -1.3], [-4533.3, 18887.2, -4.2, 6.2], [-4516.7, 18862.3, 3.1, -4.6, -3],
  [-4891.7, 19234.8, 1, 3.9], [-5128, 23652.5, -3.9, 0.9], [-5057.1, 23705, -0.8, 3.4], [-5133.9, 23643.4, 5, -0.5], [-63.5, 8980.7, 2.4, 2.6], [735.2, 15377.1, 2.6, -5.4], [1862.7, 17434.5, 6.2, 4.2],
  [1862.6, 17410.2, 4.5, 2.2], [1623.8, 18203.1, -1.7, -3.1], [-203.4, 19522.4, -0.7, -0.7], [-1590.8, 20031.6, -2, -0.3, -4], [-1555.4, 20024.2, 10.3, 1.8, 3], [-3822, 20525, 0, -2.5], [-3815.8, 20528.4, 0, 4],
  [-5818.2, 21922.3, 3.5, -0.1], [-5512.2, 27280.6, -3.6, -1.7], [-5373.8, 29173.7, 3, 0.1], [-5399.7, 29150, 3, 0.1], [-5365, 29186.6, 5.5, 0.1], [-5413.3, 29138.9, 2, 0.1], [-1657.7, 30971.1, 5.5, -3.5],
  [33.7, 34730.7, -4.6, 2], [36.6, 34710.3, 4.5, -2.2], [252, 37474.4, 2, 0], [-630, 38985.8, 4, -0.1], [-604, 38966.1, -3.5, 0.1], [-319, 44103.2, 2.4, 0.5], [-1235.2, 44878.2, 0.6, 0.8], [-2653.8, 45515.3, 0.2, -5.5],
  // Others stood in a road that comes down to the ground there, see src/world/levels.js: the monorail over Jalan Tun Razak at Titiwangsa, and Jalan Cheras over the roundabout below it
  [-1539.7, -1768.1, 0, 0, 4.8], [-1568.8, -1760.7, 0, 0, -0.5], [2888.3, 6544.1, -3.2, -3.6], [2802.8, 6438.3, 6.4, 6.8], [2904.2, 6548.8, -1.4, -1.7], [2785.6, 6434.8, -1.2, -1.3],
];
// Columns under what now lies lower: [x, z, metres], or higher, with a minus.
const LOWER = [
  [-1845.1, 1707.8, 1.8], // Pasar Seni
  [-890.5, 9180.2, 2.7], // the Putrajaya Line near Taman Naga Emas
  [-5245.2, 4786.3, -0.7], [2697.6, -4967.7, -0.3], [420.4, 3467.8, 0.5], [416.1, 3462.3, 0.3], [514.2, 3868.4, 0.2], [2475.3, 3390.5, 0.2], [2927.7, 3127.1, -0.2], [-9007.8, -5996.2, 0.2],
  [-564.7, 11849.4, 0.2], [-4533.3, 18887.2, 0.6], [-4516.7, 18862.3, -0.6], [1862.7, 17434.5, 0.2], [1862.6, 17410.2, -0.2], [-5512.2, 27280.6, -0.2], [-5399.7, 29150, 0.2], [33.7, 34730.7, 0.2],
  [36.6, 34710.3, 0.2], // these move as well, see ASIDE: there the ground or the bridge has another height
  [-18477.1, 8709.8, 0.3], [-18517, 8712.7, 1.6], [-18556.9, 8715.6, 2.9], [-18596.8, 8718.4, 3.1], [-18636.7, 8721.2, 3], // the way up from the tunnel at Stadium Shah Alam, see BENDS in scripts/lib/settle.mjs
  [486.5, 3812.1, 2.2], [503.6, 3848.4, 0.8], [520.5, 3884.7, -0.2], // the track to Putra Heights behind Chan Sow Lin, see the same list
  [-15515.8, 15159.1, 0.4], [-15518.1, 15119.3, 0.6], [-15518.5, 15079.4, 0.7], [-15518.8, 15039.4, 0.5], [-15508.1, 15030.6, -0.9], [-15511.6, 15070.5, -0.8], [-15514.2, 15110.4, -0.6],
  [-15517.2, 14829.5, 0.3], [-15517.4, 14789.5, 0.7], [-15516.7, 14749.6, 1], [-15515.4, 14709.6, 1], [-15514.2, 14669.7, 0.9], [-15513.8, 14629.7, 0.6], [-15511.6, 14589.7, 0.3],
  [-15509.7, 14620.2, -0.5], [-15509.8, 14660.2, -0.8], [-15508.8, 14700.2, -1.1], [-15508, 14740.3, -1.3], [-15507.7, 14780.4, -1.1], [-15507.3, 14820.4, -0.7], [-15505.9, 14990.6, -0.7], // the Kelana Jaya Line on both sides of Alam Megah
  [-13271.2, 5052.2, -0.2], [-13276.4, 5091.8, -0.6], [-13282.1, 5131.4, -0.6], [-13287.8, 5171, -1], [-13293.8, 5210.4, -0.7], [-13302.8, 5249.1, -0.3], [-13531.9, 6628.6, -0.3],
  [-13532.1, 6753.9, -1.1], [-13543.4, 6778.8, -0.9], [-13564.1, 6812.5, -0.3], // the Shah Alam Line over it, beside Lembah Subang and Glenmarie
  [-3497.7, 3229.9, -0.6], [-3473, 3217.1, -0.9], [-3437.5, 3198.7, -0.8], [-3402.5, 3179, -1.1], [-3372.9, 3152.1, -1.7], [-3346.5, 3121.9, -1.4], [-3320.7, 3091.3, -0.7],
  [-3295.2, 3060.5, -0.2], [-3346.7, 3104.1, 0.7], [-3371.9, 3135.3, 1.2], [-3397.6, 3165.9, 1.2], [-3423.1, 3197.1, 1.4], [-3448.3, 3228.4, 2.1], [-3473.4, 3259.7, 1.9], [-3499.1, 3290.5, 1.4],
  [-3524.2, 3321.9, 0.9], // the Kelana Jaya Line over the KLIA Transit, south of KL Sentral
  // The two tracks of the Putrajaya Line behind Kwasa Damansara, now on one level, see the same list
  [-15384.2, -2051.1, -1.1], [-15347, -2063.4, -2.6], [-15313, -2084.3, -3], [-15279.4, -2105, -1.9], [-15247, -2127.5, -1.2], [-15215, -2150.8, -0.8], [-15182.1, -2173.7, -0.4], [-15149.2, -2197, -0.1],
  [-15126.9, -2199.4, 0.1], [-15158.5, -2175.3, 0.4], [-15191.3, -2152.7, 0.6], [-15223.9, -2130.5, 0.7], [-15256.5, -2108.8, 0.7], [-15290.7, -2089.7, 1.2], [-15326.4, -2074.3, 1.9], [-15364.3, -2063.2, 1.1],
];

const lengthOf = (p) => {
  let sum = 0;
  for (let i = 2; i < p.length; i += 2) sum += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  return sum;
};

const nearTo = ({ ox, oz }) => ([x, z]) => x > ox - 200 && x < ox + 1200 && z > oz - 200 && z < oz + 1200;

function mendBridges(tile) {
  const { ox, oz } = tile, near = nearTo(tile);
  const scraps = SCRAPS.filter(near), feet = FEET.filter(near), holes = HOLES.filter(near);
  if (!scraps.length && !feet.length && !holes.length) return;
  tile.roads = tile.roads.filter((e) => {
    if (!e.lift || e.cls < ROAD.plaza) return true;
    const here = ([x, z]) => Math.hypot(e.pts[0] + ox - x, e.pts[1] + oz - z) < 0.3;
    if (scraps.some((s) => here(s) && lengthOf(e.pts) < (s[2] ?? 12) + 0.5)) return false;
    const foot = feet.find(here), hole = holes.find((h) => here(h) && e.lift.at(-1) > 5);
    if (foot && Math.max(...e.lift) < 1) e.lift = null; // a path, not a bridge
    else if (foot) e.lift[foot[2] < 0 ? e.lift.length - 1 : 0] = 0;
    if (hole) Object.assign(e, { pts: Float32Array.of(...e.pts, hole[2] - ox, hole[3] - oz), lift: Float32Array.of(...e.lift, e.lift.at(-1)), n: e.n + 1 });
    return true;
  });
}

function mendEnds(tile) {
  const { ox, oz } = tile, mine = ([x, z]) => x >= ox && x < ox + 1000 && z >= oz && z < oz + 1000, is = (e, i, [x, z]) => Math.hypot(e.pts[i * 2] + ox - x, e.pts[i * 2 + 1] + oz - z) < 0.1;
  for (const { at, off = Infinity, steps, to, via = [] } of ENDS.filter((q) => mine(q.at))) {
    const e = tile.roads.find((q) => q.lift && q.cls >= ROAD.plaza && (is(q, 0, at) || is(q, q.n - 1, at)));
    if (!e) continue;
    if (off >= e.n - (to ? 0 : 1)) {
      tile.roads.splice(tile.roads.indexOf(e), 1);
      continue;
    }
    // Points as [x, z, height], from the end that stays to the loose one
    const first = is(e, 0, at), n = e.n - off, line = Array.from({ length: n }, (_, i) => (first ? e.n - 1 - i : i)).map((i) => [e.pts[i * 2], e.pts[i * 2 + 1], e.lift[i]]);
    const end = line[n - 1], put = (way, points) => {
      if (first) points.reverse();
      return Object.assign(way, { n: points.length, pts: Float32Array.from(points.flatMap(([x, z]) => [x, z])), lift: Float32Array.from(points, (p) => p[2]) });
    };
    for (const [x, z, y] of via) line.push([x - ox, z - oz, y]);
    if (to) line.push([to[0] - ox, to[1] - oz, to[2] ?? end[2]]);
    if (steps) tile.roads.push(put({ ...e, cls: ROAD.steps, a: -1, b: -1, ta: 0, tb: 0 }, [line.at(-1), [steps[0] - ox, steps[1] - oz, 0]]));
    put(e, line);
    Object.assign(e, first ? { a: -1, ta: 0 } : { b: -1, tb: 0 });
    if (to && !steps) e.meets = (e.meets ?? 0) | (first ? 1 : 2); // it is not loose any more, see closeEnds() in src/world/ends.js
  }
  if (![...BARE, ...LOWER, ...ASIDE].some(mine)) return;
  const c = tile.columns, list = []; // a new list: the old one belongs to the data of the map
  for (let i = 0; i < c.length; i += 6) if (!BARE.some(([x, z]) => Math.hypot(c[i] / 10 + ox - x, c[i + 1] / 10 + oz - z) < 0.15)) list.push(...c.slice(i, i + 6));
  const each = (x, z, change) => { for (let i = 0; i < list.length; i += 6) if (Math.hypot(list[i] / 10 + ox - x, list[i + 1] / 10 + oz - z) < 0.15) change(i); };
  for (const [x, z, by] of LOWER) each(x, z, (i) => (list[i + 2] -= by * 10));
  for (const [x, z, dx, dz, legs, turn = 0] of ASIDE) each(x, z, (i) => { list[i] += dx * 10; list[i + 1] += dz * 10; list[i + 3] += turn * 100; if (legs !== undefined) list[i + 5] = legs * 10; });
  tile.columns = list;
}

function mendStreets(tile) {
  const { ox, oz } = tile, is = (e, i, x, z) => e.cls <= ROAD.service && Math.hypot(e.pts[i * 2] + ox - x, e.pts[i * 2 + 1] + oz - z) < 0.3;
  for (const [x0, z0, x1, z1] of GAPS.filter(nearTo(tile))) {
    const from = tile.roads.find((e) => is(e, e.n - 1, x0, z0)), to = from && tile.roads.find((e) => is(e, 0, x1, z1));
    if (!to) continue;
    const { cls, flags, name, width, lanes } = from;
    tile.roads.push({ cls, flags, name, width, lanes, a: from.b, b: to.a, ta: from.tb, tb: to.ta, n: 2, pts: Float32Array.of(...from.pts.slice(-2), ...to.pts.slice(0, 2)), lift: null });
  }
}

function mendSpans(tile) {
  const { ox, oz } = tile, near = nearTo(tile), is = (p, i, x, z) => Math.hypot(p[i * 2] + ox - x, p[i * 2 + 1] + oz - z) < 0.2;
  for (const [x0, z0, x1, z1] of SPANS.filter(near)) {
    for (const b of tile.buildings) {
      const [r] = b.rings, n = r.length / 2, corner = (x, z) => { let i = n - 1; while (i >= 0 && !is(r, i, x, z)) i--; return i; };
      const i = corner(x0, z0), k = corner(x1, z1);
      if (i < 0 || k < 0) continue;
      const part = (from, to) => Float32Array.from({ length: (((to - from + n) % n) + 1) * 2 }, (_, q) => r[(from * 2 + q) % r.length]);
      tile.buildings.push({ ...b, style: STYLE.canopy, bridge: true, pitched: false, min: DECK, h: DECK + HEIGHT, rings: [part(i, k)] });
      b.rings = [part(k, i)];
      break;
    }
  }
  const { at, from, to } = LEVEL, way = near(at) && tile.roads.find((e) => e.lift && e.cls >= ROAD.plaza && is(e.pts, 0, ...at));
  if (way) Object.assign(way, { n: to - from, pts: way.pts.slice(from * 2, to * 2), lift: new Float32Array(to - from).fill(DECK + 0.15), roofed: true, a: -1, b: -1, ta: 0, tb: 0 });
}

export function mendLinks(tile) {
  mendBridges(tile);
  mendEnds(tile);
  mendStreets(tile);
  mendSpans(tile);
  const near = nearTo(tile), own = OWN.filter(near), bridges = BRIDGES.filter(near);
  if (!own.length && !bridges.length) return tile;
  tile.buildings = tile.buildings.filter((b) => {
    if (b.min < 2) return true;
    const [r] = b.rings;
    let x = tile.ox, z = tile.oz;
    for (let i = 0; i < r.length; i += 2) {
      x += (r[i] * 2) / r.length;
      z += (r[i + 1] * 2) / r.length;
    }
    const here = ([px, pz]) => Math.hypot(px - x, pz - z) < 1;
    if (bridges.some(here)) Object.assign(b, { bridge: true, style: STYLE.canopy, pitched: false, h: b.min + HEIGHT });
    return !own.some(here);
  });
  return tile;
}
