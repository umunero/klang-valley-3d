// Roads of the Klang Valley that are named for jams or for accidents, and who names them. For the tab "Traffic" of the map.
// Read on 28 December 2026, see docs/roads.md: what the lists say, what is a guess, and what was not checked.
// Where the roads run stands in public/roads.txt, written by scripts/build-roads.mjs.

// Who names them: [name, link]. Lists from before 2022 are old, see OLD.
export const LISTS = {
  a23: ['KL police, April 2023', 'https://www.malaymail.com/news/malaysia/2023/04/20/police-identify-50-accident-prone-hotspots-11-blackspots-in-kl/65668'],
  a25: ['KL police, March 2025', 'https://www.bernama.com/en/general/news.php?id=2407053'],
  a26: ['KL police, February 2026', 'https://malaysiagazette.com/2026/02/13/trafik-dijangka-meningkat-dua-kali-ganda-menjelang-tahun-baru-cina/'],
  q25: ['Police headquarters, March 2025', 'https://www.wilayahku.com.my/46-lokasi-blackspot-di-lebuh-raya-utama/'],
  s24: ['Selangor police, April 2024', 'https://www.malaymail.com/news/malaysia/2024/04/06/selangor-cops-to-focus-on-30-crash-hotspots-during-aidilfitri-festive-period-says-state-police-chief/127687'],
  j23: ['Road transport department (JPJ), April 2023', 'https://www.thevibes.com/articles/news/90725/op-aidilfitri-sgor-jpj-focusing-on-23-accident-hotspots'],
  k23: ['South Klang police, January 2023', 'https://www.thestar.com.my/news/nation/2023/01/18/south-klang-cops-identify-for-fatal-traffic-accident-hotspots'],
  n26: ['The Star, June 2026', 'https://www.thestar.com.my/metro/metro-news/2026/06/16/blackspot-off-federal-highway-triggers-safety-calls'],
  p26: ['Parliament, November 2026', 'https://www.bernama.com/en/general/news.php?id=2638625'],
  d14: ['Selangor state assembly, 2014', 'https://dewan.selangor.gov.my/question/hotspot-kemalangan-di-selangor/'],
  h25: ['KL police, March 2025', 'https://www.malaymail.com/news/malaysia/2025/03/28/ops-lancar-cops-identify-14-accident-blackspots-61-traffic-hotspots-in-kl/171138'],
  h26: ['KL police, February 2026', 'https://www.kosmo.com.my/2026/02/13/op-selamat-25-15-black-spot-30-hot-spot-fokus-polis-kl/'],
  b22: ['City hall (DBKL), July 2022', 'https://paultan.org/2022/07/27/dbkl-to-implement-more-tidal-flow-lanes-on-main-roads-to-reduce-traffic-congestion-during-peak-hours/'],
  c26: ['City hall (DBKL), April 2026', 'https://www.thestar.com.my/news/nation/2026/04/27/dbkl-to-upgrade-critical-locations-to-ease-traffic-congestion'],
  u24: ['University UPM, 2024', 'https://thesun.my/malaysia-news/call-to-charge-motorists-in-low-occupancy-vehicles-EM12694440'],
  u26: ['University UPM, 2026', 'https://www.thevibes.com/articles/news/121751/kl-traffic-crisis-deepens'],
  k26: ['University UKM, January 2026', 'https://www.sinardaily.my/article/733057/focus/national/klang-valley-faces-risk-of-permanent-traffic-gridlock-warns-academic'],
  w25: ['Works ministry, December 2025', 'https://www.thestar.com.my/news/nation/2025/12/15/no-plan-to-upgrade-federal-highway-too-costly-says-nanta'],
  m26: ['Subang Jaya city council, May 2026', 'https://www.thestar.com.my/metro/metro-news/2026/05/27/ai-traffic-lights-to-improve-subang-jaya-roundabout-flow'],
  r26: ['Highway news after Aidilfitri, March 2026', 'https://www.businesstoday.com.my/2026/03/27/aidilfitri-return-rush-slows-traffic-across-major-highways/'],
  t26: ['Highway news, May 2026', 'https://www.nst.com.my/amp/news/nation/2026/05/1446350/traffic-slow-moving-major-highways-and-city-roads'],
  d19: ['Selangor state assembly, 2019', 'https://dewan.selangor.gov.my/question/kesesakan-lalulintas-di-negeri-selangor/'],
};
export const OLD = ['d14', 'd19'];

// One road in each line, first those named for jams, the longest jam first (see jamMinutes() in day.js), then those only named for accidents.
//   name, more: as people call it, and what that means or where it is
//   jams, crashes: the lists that name it
//   minutes: of jam on a day, measured (University UPM, 2024)
//   where: where the jams are, as a list says
//   from: where a jam begins, in metres of the world: a place [x, z] or a stretch [x, z, x, z]. Without "where" it is a guess: where two of
//     these roads meet. Without "from" all of the road is jammed alike
//   crash: what the lists of accidents say about the place
//   spot: only this place is named, not a road
export const ROADS = [
  { id: 'sgbesi', name: 'Jalan Sungai Besi', jams: ['h25', 'u24', 'k26'], minutes: 352, from: [[-497, 4682]], crashes: ['a26'] },
  { id: 'kuching', name: 'Jalan Kuching', jams: ['h25', 'h26', 'u24', 'k26', 'b22', 'd19'], minutes: 288, from: [[-3802, -2241], [-4748, -3779], [-4551, -4995]], where: 'At the Segambut and Kepong roundabouts, and where the DUKE joins', crashes: ['a23', 'a25', 'a26', 'q25'], crash: 'Often deadly, says the police' },
  { id: 'azlan', name: 'Jalan Sultan Azlan Shah', jams: ['u24'], minutes: 234, from: [[-2087, -1525], [-3373, -2757]] },
  { id: 'klanglama', name: 'Jalan Klang Lama', more: 'Old Klang Road', jams: ['u24', 'k26'], minutes: 224, from: [[-4104, 7339], [-6038, 8367], [-9426, 8120]], crashes: ['a26'] },
  { id: 'duke', name: 'DUKE', more: 'Duta–Ulu Klang Expressway', jams: ['h26', 'u24', 'k26'], from: [[-4754, -3782]], where: 'Where it meets Jalan Kuching', crashes: ['a25', 'a26'] },
  { id: 'mrr2', name: 'MRR2', more: 'Middle Ring Road 2', jams: ['h25', 'k26', 'd19'], from: [[-4394, -7998], [316, -9121]], where: 'At the Batu Caves roundabout and in Gombak', crashes: ['a25', 'a26', 'j23', 'd14'], crash: 'Kilometre 9 to 16' },
  { id: 'ldp', name: 'LDP', more: 'Damansara–Puchong Expressway', jams: ['u26', 'r26'], from: [[-10625, 18187, -11262, 15512], [-10048, 12154, -10898, 9574], [-11433, 5007, -10418, 4203]], where: 'From Puchong Utama to Puchong Intan, from IOI Mall to Sunway, from Taman Megah to SS2' },
  { id: 'federal', name: 'Federal Highway', more: 'Klang to Kuala Lumpur', jams: ['w25', 'd19'], where: 'All of it, both ways, from Klang to KL', crashes: ['j23', 'n26'], crash: 'The fork to Subang Jaya and USJ' },
  { id: 'nkve', name: 'NKVE', more: 'New Klang Valley Expressway', jams: ['r26', 'd19'], from: [[-24953, 8404, -15863, 6494]], where: 'From Setia Alam to Subang' },
  { id: 'kewajipan', name: 'Persiaran Kewajipan', more: 'Subang Jaya', jams: ['m26', 'd19'], from: [[-13165, 8800]], where: 'At the roundabout of SS12 to SS15', crashes: ['d14'] },
  { id: 'npe', name: 'NPE', more: 'New Pantai Expressway', jams: ['c26'], from: [[-4232, 4162]], where: 'At the Seputeh exit' },
  { id: 'cheras', name: 'Jalan Cheras', jams: ['u24'], from: [[1626, 4737], [2850, 6474]], crashes: ['a23', 'a25'] },
  { id: 'damansara', name: 'Jalan Damansara', jams: ['u24'], from: [[-9847, 1751]], crashes: ['a26'] },
  { id: 'kuchai', name: 'Jalan Kuchai Lama', jams: ['u24'], from: [[-4104, 7339]] },
  { id: 'salak', name: 'Salak Highway', jams: ['u24'], from: [[-1623, 6237], [1735, 8475]] },
  { id: 'seremban', name: 'KL–Seremban Highway', jams: ['u24'], from: [[-497, 4682], [-1700, 6600]], crashes: ['a25', 's24'] },
  { id: 'ampang', name: 'Jalan Ampang', jams: ['b22'], from: [[941, -257], [4114, -33]], crashes: ['a26'] },
  { id: 'lokeyew', name: 'Jalan Loke Yew', jams: ['b22'], from: [[46, 3312], [1626, 4737]], crashes: ['a23', 'a25', 'a26'] },
  { id: 'tunrazak', name: 'Jalan Tun Razak', jams: ['b22'], from: [[-2087, -1525], [941, -257]], crashes: ['a25', 'a26'] },
  { id: 'silk', name: 'SILK', more: 'Ring road of Kajang', jams: ['t26'], from: [[4067, 19407, 2300, 20112]], where: 'From Country Heights to UNITEN' },
  { id: 'ipoh', name: 'Jalan Ipoh', jams: ['d19'], from: [[-3373, -2757], [-4548, -5044]], crashes: ['a25'] },
  { id: 'rahimah', name: 'Persiaran Tengku Ampuan Rahimah', more: 'Klang', jams: ['d19'], crashes: ['k23'] },

  { id: 'port', name: 'Jalan Pelabuhan Barat', more: 'Port Klang', crashes: ['k23', 's24', 'd14'], crash: 'The map shows the link to Jalan Pelabuhan Utara' },
  { id: 'meru', name: 'Jalan Meru', more: 'Klang', crashes: ['j23', 's24', 'd14'] },
  { id: 'kepong', name: 'Jalan Kepong', crashes: ['a25', 'a26'] },
  { id: 'rawang', name: 'Old road to Rawang', more: 'Jalan Kuala Lumpur–Ipoh', crashes: ['j23', 'd14'], crash: 'In 2014: kilometre 14 to 32' },
  { id: 'iskandar', name: 'Lebuhraya Sultan Iskandar', crashes: ['a26'] },
  { id: 'syed', name: 'Jalan Syed Putra', crashes: ['a25'] },
  { id: 'besraya', name: 'Besraya', more: 'Sungai Besi Expressway', crashes: ['a25'] },
  { id: 'mex', name: 'MEX', more: 'Expressway to Putrajaya', crashes: ['a25'] },
  { id: 'sprint', name: 'SPRINT', more: 'Kerinchi, Damansara and Penchala Link', crashes: ['a25'] },
  { id: 'suke', name: 'SUKE', more: 'Sungai Besi–Ulu Klang Expressway', crashes: ['a25'] },
  { id: 'elite', name: 'ELITE', more: 'Expressway to the airport', crashes: ['j23'] },
  { id: 'musa', name: 'Persiaran Raja Muda Musa', more: 'Klang', crashes: ['k23'] },
  { id: 'perak', name: 'Jalan Tun Perak', more: 'At Masjid Jamek', crashes: ['p26'], crash: 'Crossings where people on foot were killed, at night' },
  { id: 'ismail', name: 'Jalan Sultan Ismail', crashes: ['p26'], crash: 'Crossings where people on foot were killed, at night' },
  { id: 'sripetaling', name: 'Sri Petaling', crashes: ['p26'], crash: 'Crossings where people on foot were killed, at night', spot: [-2730, 10660] },
  { id: 'semenyih', name: 'Semenyih town', more: 'Kilometre 31', crashes: ['q25'], crash: 'Often deadly, says the police', spot: [14700, 22800] },
  { id: 'jubli', name: 'Persiaran Jubli Perak', more: 'Shah Alam', crashes: ['d14'] },
  { id: 'tujuan', name: 'Persiaran Tujuan', more: 'Subang Jaya', crashes: ['d14'] },
  { id: 'subang', name: 'Jalan Lapangan Terbang Subang', crashes: ['d14'] },
  { id: 'kapar', name: 'Jalan Kapar', more: 'Klang', crashes: ['d14'] },
  { id: 'nksb', name: 'North Klang Straits Bypass', crashes: ['d14'] },
  { id: 'hululangat', name: 'Jalan Hulu Langat', crashes: ['d14'] },
  { id: 'bangilama', name: 'Jalan Bangi Lama', crashes: ['d14'] },
];
