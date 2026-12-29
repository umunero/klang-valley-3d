// The bus hub under the LRT viaduct (HAB Pasar Seni): the bay signs, the platform signs, the railings, the yellow paving for
// blind people, the kerbs, and which bus stands at which bay. Looked at in the pictures of Platform B and D (Wikimedia Commons, 16 December 2023, and a sheet of
// pictures up to May 2024), see docs/places/pasarseni.md. Not built: the people and the viaduct.
// `boards` are merged into the boards of the station. `BAYS` are the posts: [board, x, z, turn] (the station tests keep clear of them).
// `BUSES` are the buses: they only stand there, see transit/buses.js.
//
// WHERE: the bays of OpenStreetMap are single points, 2 to 8 m from the kerb, and the pictures show the sign about 2 m behind it.
// So every island has a frame that stands ON ITS KERB (ISLANDS: at, turn) and the pieces are put behind it:
//  - the road that serves the bay is the nearest road for cars in the tile data (public/data/t, the same decode as tests/pasarseni.test.js);
//  - `at` is the foot of the post on the middle line of that road, moved 0.25 m past its edge (half the width of the road + 0.25) towards the post;
//  - `turn` is the way from the island across the kerb to the road (0 = east, positive towards south). Traffic keeps to the left and every
//    bay has its door on the left of the bus, so +z (to the right) is always the back of the bus and -z the front.
//  B: the one-way bus lane (northbound, under the viaduct) at x = -1807; the island lies west of it, from the crossing at z = 1662 to the one at 1747.
//  C: Jalan Sultan Mohamed (one-way, southbound), island on its east side; free from z = 1746 to 1679.
//  D: the east one of the two one-way service lanes at x = -1809 (northbound); free from z = 1755 to 1798.
//  E: the same street, further south (southbound), island east of it; free from z = 1843 to 1801.
//  F: the secondary road at x = -1881 (southbound). The game draws its own raised pavement there, so F has only its signs.
// The game draws a kerb of its own only beside roads that are not covered: a narrow one (0.13 m high) beside streets, a pavement of 2.4 m beside
// bigger roads, and nothing beside the lanes under the viaduct. The kerb stone here is 0.3 m wide and 0.15 m high and starts 0.25 m from the
// road, so beside a street it lies a little over the narrow kerb of the game.

import { KIND } from '../../world/build.js';
import { UP, flat } from '../../world/fronts.js';
import { board, boardAcross, standing, tactile } from '../parts.js';

const YELLOW = 0xe9b220, BLACK = 0x1b1b1b;
// The colours of the signs, taken from the pictures (B dark red, C dark green, D blue-grey); E and F are not in any picture, so they are plain grey.
const MAROON = '#7d1a28', GREEN = '#246b5a', SLATE = '#5b6498', GREY = '#4a5560';
const BLUE = 0x1d4f91; // the sides of the platform signs
const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

// ---------- the pictures on the signs ----------

// A white square with a bus in it, in the colour of the sign.
function bus(g, x, y, s, ink, paper) {
  g.fillStyle = paper;
  g.fillRect(x, y, s, s);
  g.fillStyle = ink;
  g.fillRect(x + s * 0.2, y + s * 0.15, s * 0.6, s * 0.58);
  g.fillStyle = paper;
  g.fillRect(x + s * 0.28, y + s * 0.24, s * 0.44, s * 0.2);
  g.fillStyle = ink;
  g.fillRect(x + s * 0.27, y + s * 0.73, s * 0.12, s * 0.13);
  g.fillRect(x + s * 0.61, y + s * 0.73, s * 0.12, s * 0.13);
}

function fit(g, text, size, max, weight = 700, style = '') {
  do g.font = `${style} ${weight} ${size}px ${FONT}`;
  while (g.measureText(text).width > max && (size -= 1) > 6);
}

// The sign of a bay: the bay in a small box at the top (the code at the right), the line in large letters, where it goes, and a white strip
// with the name of the company. Colour by platform: B dark red, C green and D blue-grey are from the pictures, E and F are plain.
function signFace({ back, code, route, to = [] }) {
  return (g, w, h) => {
    g.textBaseline = 'middle';
    g.fillStyle = back;
    g.fillRect(0, 0, w, h);
    bus(g, 5, 5, 25, back, '#ffffff');
    g.fillStyle = '#ffffff';
    g.textAlign = 'left';
    fit(g, 'BAY', 10, 26);
    g.fillText('BAY', 33, 18);
    g.textAlign = 'right';
    fit(g, code, 24, w - 72, 800);
    g.fillText(code, w - 7, 19);
    g.fillStyle = 'rgba(255, 255, 255, 0.4)';
    g.fillRect(4, 36, w - 8, 1);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    fit(g, route, to.length ? 52 : 62, w - 12, 800);
    g.fillText(route, w / 2, to.length ? 68 : 82);
    if (to.length) {
      g.fillStyle = 'rgba(255, 255, 255, 0.4)';
      g.fillRect(4, 98, w - 8, 1);
      g.fillStyle = '#ffffff';
      to.forEach((words, i) => {
        fit(g, words, 15, w - 10);
        g.fillText(words, w / 2, 109 + i * 15);
      });
    }
    g.fillStyle = '#f3f3ef';
    g.fillRect(0, h - 26, w, 26);
    fit(g, 'rapidKL', 18, w - 20, 800, 'italic');
    const [a, c] = [g.measureText('rapid').width, g.measureText('KL').width];
    g.textAlign = 'left';
    g.fillStyle = '#d52b1e';
    g.fillText('rapid', (w - a - c) / 2, h - 12);
    g.fillStyle = '#1c3f94';
    g.fillText('KL', (w - a - c) / 2 + a, h - 12);
  };
}

// The sign of a platform: "Platform B" in large letters, the bus at the top left.
function platformFace({ back, letter }) {
  return (g, w, h) => {
    g.textBaseline = 'middle';
    g.fillStyle = back;
    g.fillRect(0, 0, w, h);
    bus(g, 8, 8, 26, back, '#ffffff');
    g.fillStyle = '#ffffff';
    g.textAlign = 'left';
    fit(g, 'BAS', 10, 30);
    g.fillText('BAS', 10, 44);
    fit(g, 'Platform', 28, w - 20, 700);
    g.fillText('Platform', 10, h * 0.5);
    fit(g, letter, 60, w - 20, 800);
    g.fillText(letter, 10, h * 0.79);
  };
}

const SIGNS = {
  // [colour, bay, line, where it goes]. Seen clearly in the pictures: B1 750, B3 751 (August 2025), C3 640 and D3 780 with their words, and the colours of
  // B, C and D. Where the others go is from the timetable and from the board with all lines at this station (December 2026): the words on their real signs
  // are not known, nor are the numbers of their bays. All sources: docs/places/pasarseni.md.
  signB1: { back: MAROON, code: 'B1', route: '750', to: ['Seksyen 2', 'Shah Alam'] },
  signB3: { back: MAROON, code: 'B3', route: '751', to: ['Taman', 'Sri Muda'] },
  signC640: { back: GREEN, code: 'C3', route: '640', to: ['Sri', 'Manja'] },
  signC650: { back: GREEN, code: 'C', route: '650', to: ['Taman', 'Desa'] },
  signD780: { back: SLATE, code: 'D3', route: '780', to: ['Kota', 'Damansara'] },
  signD772: { back: SLATE, code: 'D', route: '772', to: ['Subang', 'Suria'] },
  signE600: { back: GREY, code: 'E', route: '600', to: ['Puchong', 'Utama'] },
  signF: { back: GREY, code: 'F', route: '821', to: ['Pantai', 'Hillpark'] },
};
const PLATFORMS = { platB: [MAROON, 'B'], platC: [GREEN, 'C'], platD: [SLATE, 'D'], platE: [GREY, 'E'], platF: [GREY, 'F'] };

export const boards = {
  ...Object.fromEntries(Object.entries(SIGNS).map(([name, s]) => [name, { w: 104, h: 160, paint: signFace(s) }])),
  ...Object.fromEntries(Object.entries(PLATFORMS).map(([name, [back, letter]]) => [name, { w: 126, h: 150, paint: platformFace({ back, letter }) }])),
};

// ---------- where everything stands ----------

// at, turn: the kerb of the island (see the top). pen: stainless railings beside the doors (B and D, as in the pictures). posts: black posts along
// the kerb (C: the pictures of the green platform show them). bare: only the signs (F). units: [board, z of its pole along the kerb]; a bus is
// 13 m, so two lines stand 13 m apart, around the place of the post of OpenStreetMap. The platform sign stands 2.6 m before the first pole.
const ISLANDS = [
  { id: 'B', at: [-1808.7, 1689.33], turn: -0.0175, platform: 'platB', body: 0x641421, pen: true, units: [['signB1', -6.5], ['signB3', 6.5]] },
  { id: 'C', at: [-1790.63, 1717.94], turn: -3.139, platform: 'platC', body: 0x1c5648, posts: true, units: [['signC650', -6.5], ['signC640', 6.5]] }, // C3 is the last bay
  { id: 'D', at: [-1810.83, 1777.41], turn: 0.136, platform: 'platD', body: 0x484f7a, pen: true, units: [['signD780', -6.5], ['signD772', 6.5]] },
  { id: 'E', at: [-1800.9, 1829.75], turn: -3.008, platform: 'platE', body: 0x363f48, units: [['signE600', 0]] },
  { id: 'F', at: [-1877.49, 1663.36], turn: 3.039, platform: 'platF', body: 0x363f48, bare: true, units: [['signF', 0]] },
];

const POLE = -1.8; // the pole of a bay sign stands this far behind the kerb (x is across the kerb, towards the road; z along it)
const PLATE = -2.5; // and the pole of the platform sign
const RUN = -1.0; // the railings along the bus
const LONG = 5; // how long they are
const BEHIND = -3; // the yellow line along the island

const poleX = (island) => (island.bare ? -3.5 : POLE);
const spot = ({ at: [x, z], turn }, a, r) => [x + a * Math.cos(turn) - r * Math.sin(turn), z + a * Math.sin(turn) + r * Math.cos(turn)];
const first = (island) => island.units[0][1];
const last = (island) => island.units.at(-1)[1];

export const BAYS = ISLANDS.flatMap((island) => [
  ...island.units.map(([name, z]) => [name, ...spot(island, poleX(island), z), island.turn]),
  [island.platform, ...spot(island, island.bare ? -3.5 : PLATE, first(island) - 2.6), island.turn],
]);

// Railings that people bump into: [x0, z0, x1, z1] in the world, and their posts as [what, x, z, room] for THINGS in pasarseni.js.
export const RAILINGS = ISLANDS.filter((i) => i.pen).flatMap((island) => island.units.flatMap(([, z]) => [
  [...spot(island, RUN, z), ...spot(island, RUN, z + LONG)],
  [...spot(island, POLE, z), ...spot(island, RUN, z)],
]));
export const RAIL_THINGS = ISLANDS.filter((i) => i.pen).flatMap((island) => island.units.flatMap(([, z]) => [0, 1, 2, 3, 4].map((k) => ['rail', ...spot(island, RUN, z + k * (LONG / 4)), 0.12])));

// ---------- the buses ----------

// By the sign of the bay: the model in transit/road/, its length, width and height, and what stands on it. In photos these lines run with such buses, and at
// B1, B3 and C3 they stand at these bays. Only for 780 no photo was found: it gets the older bus that many lines have. Platform A, B5 (770) and F stay empty.
const STANDING = {
  signB1: ['dragonlong', [8.8, 2.5, 3.1], { to: 'SEKSYEN 2' }],
  signB3: ['higer', [12, 2.55, 3.2], { to: 'SRI MUDA' }],
  signC650: ['scania', [12, 2.52, 3.34], { look: 'new', to: 'TAMAN DESA' }],
  signC640: ['b8l', [12, 2.55, 4.2], { to: 'TAMAN SRI MANJA' }],
  signD780: ['scania', [12, 2.52, 3.34], { to: 'KOTA DAMANSARA' }],
  signD772: ['b8l', [12, 2.55, 4.2], { to: 'SUBANG SURIA' }],
  signE600: ['b8l', [12, 2.55, 4.2], { to: 'PUCHONG UTAMA' }],
};
const AHEAD = 1.5; // the pole stands beside the front door, this far behind the front of the bus
const GAP = 0.35; // between the bus and the kerb

// See `buses` in stations/README.md. The number plates are made up. weak: weak devices show it too. They build only its bay on platforms B and C, see hub().
export const BUSES = ISLANDS.flatMap((island, i) => island.units.flatMap(([name, z], k) => {
  if (!STANDING[name]) return [];
  const [id, [long, wide, high], how] = STANDING[name], [x, at] = spot(island, GAP + wide / 2, z - AHEAD + long / 2);
  return [{ id, how: { ...how, number: SIGNS[name].route, reg: `RAPID ${SIGNS[name].route}` }, x, z: at, turn: island.turn - Math.PI / 2, long, wide, high, weak: i < 2 && !k }];
}));

// ---------- the pieces ----------

const STEEL = 0xb4babe;

// A piece of kerb along z0..z1: 0.3 m wide, 0.15 m high, on sloping ground. cap: -1 or 1 closes its side at z0, which then looks that way.
function kerb(o, gy, z0, z1, cap = 0) {
  const { b } = o, p = (x, z, up) => [x, gy(x, z) + up, z];
  flat(b, [p(-0.3, z0, 0.15), p(0, z0, 0.15), p(0, z1, 0.15), p(-0.3, z1, 0.15)], UP);
  flat(b, [p(0, z0, -0.05), p(0, z1, -0.05), p(0, z1, 0.15), p(0, z0, 0.15)], [1, 0, 0]);
  flat(b, [p(-0.3, z0, -0.05), p(-0.3, z1, -0.05), p(-0.3, z1, 0.15), p(-0.3, z0, 0.15)], [-1, 0, 0]);
  if (cap) flat(b, [p(-0.3, z0, -0.05), p(0, z0, -0.05), p(0, z0, 0.15), p(-0.3, z0, 0.15)], [0, 0, cap]);
}

// The island edge: grey stone, and where it ends 0.5 m pieces in yellow and black, as in the pictures.
function edge(o, gy, island, plain) {
  const a = first(island) - 3.5, c = last(island) + 10.5, n = plain ? 2 : 5, step = plain ? 1.25 : 0.5;
  const paint = (from, dir) => {
    for (let i = 0; i < n; i++) {
      o.b.use(i % 2 ? BLACK : YELLOW, KIND.paint, { night: i % 2 ? 0.3 : 0.7 });
      kerb(o, gy, from + dir * i * step, from + dir * (i + 1) * step, i ? 0 : -dir);
    }
  };
  paint(a, 1);
  paint(c, -1);
  o.b.use(0x8d8e8a, KIND.concrete, { night: 0.45 });
  const inner = [a + n * step, c - n * step], cuts = Math.max(1, Math.round((inner[1] - inner[0]) / 4.5));
  for (let i = 0; i < cuts; i++) kerb(o, gy, inner[0] + ((inner[1] - inner[0]) * i) / cuts, inner[0] + ((inner[1] - inner[0]) * (i + 1)) / cuts);
}

// A square sign with the same picture on four sides.
function sign(o, gy, name, x, z, y, w, h, body) {
  o.b.use(body, KIND.paint, { night: 0.5, lit: 0.05 }).box(x - w / 2, x + w / 2, gy(x, z) + y, gy(x, z) + y + h, z - w / 2, z + w / 2);
  const low = gy(x, z) + y, e = 0.01;
  for (const k of [-1, 1]) {
    boardAcross(o, name, x + (k * w) / 2 + k * e, low, z, w, h, k);
    const side = z + (k * w) / 2 + k * e, l = x - (k * w) / 2, r = x + (k * w) / 2;
    board(o, name, [[l, low, side], [r, low, side], [r, low + h, side], [l, low + h, side]]);
  }
}

// One bay: the pole with its sign, the railings (B and D), the black posts (C). z: where the pole stands along the kerb.
function bay(o, gy, island, name, z, plain) {
  const { b } = o, sides = plain ? 6 : 8, x = poleX(island);
  b.use(STEEL, KIND.steel, { night: 0.6 }).tube([x, gy(x, z) - 0.1, z], [x, gy(x, z) + 2.52, z], 0.032, 0.032, sides, false);
  sign(o, gy, name, x, z, 2.5, 0.62, 0.95, island.body);
  o.wall(x - 0.06, z, x + 0.06, z, -0.6, 3);
  o.wall(x, z - 0.06, x, z + 0.06, -0.6, 3);
  if (!island.pen) return;
  // A corner post by the bus, a rail to the pole, and a run behind it with a post every 1.25 m.
  const rail = (p, q, up, r) => b.tube([p[0], gy(...p) + up, p[1]], [q[0], gy(...q) + up, q[1]], r, r, plain ? 4 : 6, false);
  const row = [];
  for (let s = 0; s <= LONG + 0.01; s += plain ? 2.5 : 1.25) row.push([RUN, z + s]);
  b.use(STEEL, KIND.steel, { night: 0.6 });
  for (const [u, c] of row) b.tube([u, gy(u, c) - 0.1, c], [u, gy(u, c) + 1.0, c], 0.025, 0.025, plain ? 4 : 6, false);
  for (const up of [0.45, 0.95]) {
    rail(row[0], row.at(-1), up, 0.02);
    rail([x, z], row[0], up, 0.02);
  }
  o.wall(RUN, z, RUN, z + LONG, -0.6, 1.3);
  o.wall(x, z, RUN, z, -0.6, 1.3);
}

// Low black posts along the kerb.
function posts(o, gy, island) {
  o.b.use(0x1d1f22, KIND.paint, { night: 0.4 });
  for (let z = first(island) + 1; z < last(island) + 9.5; z += 2.2) o.b.box(-0.56, -0.44, gy(-0.5, z) - 0.05, gy(-0.5, z) + 0.85, z - 0.06, z + 0.06, 'xXYzZ');
}

// The platform sign: a wide board across the island, dark red (or its colour) with blue sides.
function platform(o, gy, island) {
  const { b } = o, z = first(island) - 2.6, x = island.bare ? -3.5 : PLATE, w = 0.84, h = 1.0, y = gy(x, z) + 2.45;
  b.use(STEEL, KIND.steel, { night: 0.6 }).tube([x, gy(x, z) - 0.1, z], [x, y + 0.02, z], 0.032, 0.032, o.plain ? 6 : 8, false);
  b.use(BLUE, KIND.paint, { night: 0.5, lit: 0.05 }).box(x - w / 2, x + w / 2, y, y + h, z - 0.13, z + 0.13);
  for (const k of [-1, 1]) {
    const side = z + k * 0.134, l = k > 0 ? x - w / 2 : x + w / 2, r = k > 0 ? x + w / 2 : x - w / 2;
    board(o, island.platform, [[l, y, side], [r, y, side], [r, y + h, side], [l, y + h, side]]);
  }
  o.wall(x - 0.06, z, x + 0.06, z, -0.6, 3);
  o.wall(x, z - 0.06, x, z + 0.06, -0.6, 3);
}

// The height of the ground in the frame of an island: local x, z to metres above the frame.
const heights = (t, o, y) => (x, z) => t.ground(...o.at(x, z)) - y;

export function* hub(t) {
  for (const island of t.plain ? ISLANDS.slice(0, 2) : ISLANDS) {
    const [x, z] = island.at, y = t.ground(x, z), frame = (make) => standing(t, x, y, z, island.turn, (o) => make(o, heights(t, o, y)));
    if (!island.bare) {
      frame((o, gy) => edge(o, gy, island, t.plain));
      yield;
    }
    for (const [name, at] of t.plain ? island.units.slice(0, 1) : island.units) {
      frame((o, gy) => bay(o, gy, island, name, at, t.plain));
      yield;
    }
    if (island.bare) {
      // F: the pole stands where the map has it, behind the pavement that the game draws.
      frame((o, gy) => platform(o, gy, island));
      yield;
      continue;
    }
    if (island.posts && !t.plain) frame((o, gy) => posts(o, gy, island));
    if (!t.plain) frame((o, gy) => platform(o, gy, island));
    // Yellow paving: a line along the island and, at every door, a short branch to the kerb that ends in a square of dots.
    if (!t.plain) tactile(t, [spot(island, BEHIND, first(island) - 1.5), spot(island, BEHIND, last(island) + 7.5)]);
    for (const [, at] of t.plain ? island.units.slice(0, 1) : island.units) tactile(t, [spot(island, BEHIND, at - 0.9), spot(island, -0.9, at - 0.9)]);
    yield;
  }
}
