// The way on foot from Bukit Nanas to KL Tower, as the footways, the cycleway, the steps and the road of OpenStreetMap run (looked up and
// worked out on 26 December 2026, docs/places/dangwangi.md): from the foot of the stair of exit C east along the footway beside Jalan Sultan
// Ismail, along the cycleway beside Jalan P. Ramlee, to the foot of Jalan Puncak, up that road and its steps, and west along the south side
// of the hill to the foot of the stairs of the tower. About 1,000 m, a quarter of an hour for people who do not hurry.
// Every post stands 1.5 m to the right of the way. x, z, the direction ahead and the direction back (angles as in the world: 0 = east, the
// turn goes towards the south), metres to go, metres done. The way was walked in the game on 26 December 2026 with a script that steers
// along it, from the foot of the stair to the porch of the tower, and nothing stopped it. No test keeps it so: docs/handover/dangwangi.md.
export const POSTS = [
  [-718.9, 220.6, 1.05, -1.75, 1006, 0],
  [-666.9, 284.6, 0.55, -2.51, 916, 90],
  [-572.6, 309.8, 0.62, -3.1, 816, 190],
  [-439.7, 414.8, 2.29, -2.41, 645, 361],
  [-492.3, 502.3, 2.08, -1.01, 539, 467],
  [-603.8, 666.6, -2.35, 0.8, 316, 690],
  [-682.0, 613.4, -2.71, 0.42, 221, 785],
  [-741.9, 608.7, 3.13, -0.11, 134, 872],
  [-830.0, 604.1, -3.0, 0.2, 45, 961],
  [-856.9, 600.6, -1.88, 0.2, 14, 992],
];

// The posts that weak devices keep: the first, the corner, the foot of Jalan Puncak and the last.
export const MAIN = [0, 3, 5, 9];

// "1.0 km", "450 m", and nothing where the tower is close.
const far = (m) => (m < 40 ? '' : m >= 975 ? ` · ${(m / 1000).toFixed(1)} km` : ` · ${Math.round(m / 50) * 50} m`);

// The boards of all arms: brown, as the signs for places that visitors go to.
export const BOARDS = Object.fromEntries(POSTS.flatMap(([, , , , togo, done], i) => [
  [`tower${i}`, { text: `KL Tower${far(togo)}`, back: '#5b4636', w: 336, h: 56 }],
  [`nanas${i}`, { text: done ? `Bukit Nanas${far(done)}` : 'Monorail Bukit Nanas', back: '#5b4636', w: 336, h: 56 }],
]));
