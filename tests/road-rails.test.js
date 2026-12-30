// Who comes on to a raised road for cars from a footpath or from stairs does not fall off it: its rail is closed where no floor goes on, and every way that leads on to it stays
// open. The road code makes that (gate(), ledge() and raise() in src/world/roads.js, `part` in src/world/ends.js), and the walking code holds who walks there.
// Run: npm test -- tests/road-rails.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { BRIDGE, COVERED, ROAD } from '../shared/kinds.js';
import { buildBuildings } from '../src/world/buildings.js';
import { closeEnds } from '../src/world/ends.js';
import { SURFACE } from '../src/world/roads.js';
import { around, go, press, solidsOf, world } from './press.js';
import { hollow } from './rails.js';
import { above, cityTile, flat, piece, terrain, tileOf } from './streets.js';

const LOW = 1.6; // metres: less deep than that are places beside a street on the ground, as in corners.test.js
const WALK = {}, RUN = { run: true, dt: 0.05 };
const show = ({ x, z, deep }) => `${x.toFixed(1)}, ${z.toFixed(1)}: ${deep.toFixed(1)} m`;

// ---------- the real city ----------

// Where one fell on 29 December 2026
const FOUND = {
  'above a lower footpath': [[-2247.7, -741.2], [-1171.6, 1003.4], [892.5, 1947.7], [-4359, 4503.7], [-5235, 4777], [-29198.5, 12349.8], [-6127.6, -3552.9], [-9619, 3012.9], [-18440.9, 6109.4], [5319.6, 6527.2]],
  'between two roads that part': [[-1150, 970.8], [-3230.1, 2888], [-3270.9, 3681.5], [-5258.3, -3501.1], [-4721.6, 25513.7], [-2669.4, 27315.1]],
  'beside narrower stairs or a narrower path': [[817.5, 1896.2], [-2176.8, 359.5], [-10849.5, 16268.4], [-10893.2, 16250.1]], // and at -4059, 18242.8, near Taman Equine: that junction lies on the ground now, see src/world/levels.js
};
// Found on 30 December 2026 by a walk over all raised roads of the map
const ALSO = {
  'beside the end of a wider road': [[-21114.9, 343.6], [-6269.4, 8209.5]],
  'beside a road that is a step lower': [[-1188.7, 6475.6], [-10927.6, 8097.1]],
  'where the rails of two roads end close to each other': [[-2008.3, 2180.4], [-10987.3, 17576.8]],
  'between two roads on a steep slope': [[1626.7, -8020.1]],
  'at a step inside of a junction': [[-1542.8, -8643.3], [-6695.5, 8452]],
  // Below the first one ends another way. Both came with src/world/stairs.js, and went before anybody saw them
  'at a landing of the stairs on to a road': [[-1759.2, 2342.8], [-6521.9, 5250.5]],
};
const placesOf = (found) => Object.entries(found).flatMap(([kind, list]) => list.map(([x, z]) => ({ x, z, name: `${kind}, ${x}, ${z}` })));
const PLACES = placesOf(FOUND);

const tiles = new Map();
async function tileOver(x, z) {
  const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), key = `${tx},${tz}`;
  if (!tiles.has(key)) {
    const t = await cityTile(tx, tz), { tile } = solidsOf(t, terrain, (walls) => buildBuildings({ ...t, all: t.buildings }, terrain, 2, walls));
    tiles.set(key, { ...tile, roads: t.roads });
  }
  return tiles.get(key);
}
// The tiles within r metres of a place, and what one stands on and bumps into there. One of the 20 places is 13 m from the border of its tile
async function placeOf(x, z, r) {
  const near = new Set();
  for (const a of [-r, r]) for (const b of [-r, r]) near.add(await tileOver(x + a, z + b));
  return { near: [...near], solids: world(terrain, ...[...near].map((t) => around(t, x, z, r))) };
}

// Where to begin on the raised ways within r metres of a place: [x, z, height of the floor], every 0.8 m along them, in the middle and close to both edges, but not inside of a rail
function starts({ near, solids }, x, z, r) {
  const list = [];
  for (const { roads, ox, oz } of near) for (const { pts, n, lift, width, steel } of roads) for (let i = 1; i < n && lift && !steel; i++) {
    const ax = ox + pts[i * 2 - 2], az = oz + pts[i * 2 - 1], l = Math.hypot(ox + pts[i * 2] - ax, oz + pts[i * 2 + 1] - az), dx = (ox + pts[i * 2] - ax) / l, dz = (oz + pts[i * 2 + 1] - az) / l;
    for (let s = Math.min(0.3, l / 2); s < l; s += 0.8) for (const c of width > 2.6 ? [0.5 - width / 2, 0, width / 2 - 0.5] : [0]) {
      const px = ax + dx * s - dz * c, pz = az + dz * s + dx * c, h = lift[i - 1] + ((lift[i] - lift[i - 1]) * s) / l;
      if (h < 0.6 || Math.hypot(px - x, pz - z) > r) continue;
      const y = terrain.at(ax + dx * s, az + dz * s) + h, floor = solids.floor(px, pz, y, 0.55);
      if (Math.abs(floor - y) < 0.45 && !solids.push(px, pz, 0.33, floor + 0.45, floor + 1.4).hit) list.push([px, pz, floor]);
    }
  }
  return list;
}

// The falls of those who press from everywhere around such places in all directions
async function fallsAt(places) {
  const falls = [];
  for (const { x, z, name } of places) {
    const place = await placeOf(x, z, 14), from = starts(place, x, z, 5);
    assert.ok(from.length > 15, `${name}: only ${from.length} places to begin from`);
    for (const [px, pz, y] of from) for (const how of [WALK, RUN]) falls.push(...press(place.solids, y, [px, pz], 16, 5, how).filter((f) => f.deep > LOW).map((f) => `${name}: ${show(f)}`));
  }
  return [...new Set(falls)];
}

test('at the 20 places where one fell off a raised road nobody falls any more, neither walking nor running', async () => assert.deepEqual(await fallsAt(PLACES), []));
test('nor at eleven others, where two raised roads meet or lie side by side, or where stairs come up', async () => assert.deepEqual(await fallsAt(placesOf(ALSO)), []));

const EVERY = 0.25; // metres from one dot to the next
// Dots along the middle of a way: [x, z, height above the sea, metres above the ground]. At both ends of a footpath it goes on for 1.5 m: it may stop just at the edge of the road
function dotsOf({ pts, n, lift, cls }, { ox, oz }) {
  const dots = [], add = (ax, az, h, bx, bz, g, from = 0, to = 1) => {
    const steps = Math.max(1, Math.round((Math.hypot(bx - ax, bz - az) * (to - from)) / EVERY));
    for (let k = 0; k <= steps; k++) {
      const t = from + ((to - from) * k) / steps, c = Math.max(0, Math.min(1, t)), up = h + (g - h) * c;
      dots.push([ax + (bx - ax) * t, az + (bz - az) * t, terrain.at(ax + (bx - ax) * c, az + (bz - az) * c) + up, up]);
    }
  };
  for (let i = 1; i < n; i++) {
    const [ax, az, bx, bz] = [pts[i * 2 - 2] + ox, pts[i * 2 - 1] + oz, pts[i * 2] + ox, pts[i * 2 + 1] + oz], more = cls > ROAD.service ? 1.5 / Math.hypot(bx - ax, bz - az) : 0;
    add(ax, az, lift[i - 1], bx, bz, lift[i], i === 1 ? -more : 0, i === n - 1 ? 1 + more : 1);
  }
  return dots;
}

// Walks along such dots, in the middle or a bit beside it, as one does who bumps into the end of a rail. Does one get there?
function gets(solids, dots, aside) {
  const [a, b] = [dots[0], dots.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, way = dots.filter((_, i) => i % 4 === 0 || i === dots.length - 1);
  return [0, ...aside].some((c) => [RUN, WALK].some((how) => {
    const { fall, far } = go(solids, a[2], way.map(([x, z]) => [x - ((b[1] - a[1]) / l) * c, z + ((b[0] - a[0]) / l) * c]), 1.5, how);
    return !fall && far < 0.5;
  }));
}

test('and every way on to those roads is open, from footpaths, stairs and other roads', async () => {
  const shut = [], low = [];
  let paths = 0, roads = 0;
  for (const { x, z, name } of PLACES) {
    const { near, solids } = await placeOf(x, z, 44), close = ([px, pz]) => Math.hypot(px - x, pz - z) < 30;
    const ways = near.flatMap((t) => t.roads.filter((e) => e.lift && !e.steel).map((e) => ({ e, dots: dotsOf(e, t) }))).filter(({ dots }) => dots.some(close)), drives = ways.filter(({ e }) => e.cls <= ROAD.service);
    // On the map a few roads lead over others that are only 1.3 to 2.5 m lower. Nobody gets through below them: a road is 1.1 m thick, and people are 1.8 m tall
    const under = (way) => way.some(([px, pz, y]) => drives.some(({ e, dots }) => dots.some((q) => q[2] - y > 1.2 && q[2] - y < 2.9 && Math.hypot(q[0] - px, q[1] - pz) < e.width / 2 + 0.5)));
    // How much a place on a footpath is lower than the raised road that it lies on, or null
    const below = ([px, pz, y]) => {
      let best = null;
      for (const { e, dots } of drives) {
        const far = ([x, z]) => Math.hypot(x - px, z - pz), i = dots.reduce((p, q, k) => (far(q) < far(dots[p]) ? k : p), 0), [x, z, h, up] = dots[i];
        const [ax, az] = dots[Math.max(0, i - 1)], [bx, bz] = dots[Math.min(dots.length - 1, i + 1)], along = ((px - x) * (bx - ax) + (pz - z) * (bz - az)) / Math.hypot(bx - ax, bz - az);
        if (up > 0.3 && far([x, z]) < e.width / 2 && Math.abs(along) < EVERY && (best === null || Math.abs(h - y) < Math.abs(best))) best = h - y;
      }
      return best;
    };
    for (const { e, dots } of ways) if (e.cls > ROAD.service) for (let i = 1; i < dots.length; i++) {
      if (!close(dots[i])) continue;
      const [p, q] = [below(dots[i - 1]), below(dots[i])];
      if ((p === null) === (q === null) || p + q > 1 || p + q < -0.4) continue; // stairs may be some steps down at the edge, if they begin in the middle of the road
      const over = dots.slice(Math.max(p === null ? 6 : 0, i - 12), Math.min(dots.length - (q === null ? 6 : 0), i + 12)); // from 3 m before the edge to 3 m behind it, and beyond the end of the path only on the road
      if (over.length < 6) continue;
      for (const way of [over, [...over].reverse()]) {
        paths++;
        if (!gets(solids, way, [-0.35, 0.35, -0.7, 0.7])) (under(way) ? low : shut).push(`${name}: a footpath at ${dots[i][0].toFixed(1)}, ${dots[i][1].toFixed(1)}`);
      }
    }
    const ends = drives.flatMap(({ e, dots }) => [[dots, e.ta], [[...dots].reverse(), e.tb]].map(([list, back]) => ({ e, way: list.slice(0, Math.ceil((back + 3) / EVERY)) }))).filter(({ way: [p] }) => close(p) && p[3] > 0.3);
    for (const p of ends) for (const q of ends) if (p !== q && Math.hypot(p.way[0][0] - q.way[0][0], p.way[0][1] - q.way[0][1]) < 0.05 && Math.abs(p.way[0][2] - q.way[0][2]) < 0.4) {
      roads++;
      const beside = Math.min(p.e.width, q.e.width) / 4;
      if (!gets(solids, [...[...p.way].reverse(), ...q.way.slice(1)], [-beside, beside])) (under([...p.way, ...q.way]) ? low : shut).push(`${name}: from road to road at ${p.way[0][0].toFixed(1)}, ${p.way[0][1].toFixed(1)}`);
    }
  }
  assert.deepEqual([...new Set(shut)], []);
  assert.ok(paths > 50 && roads > 150 && low.length < 30, `${paths} times over the edge, ${roads} times from road to road, ${low.length} of them below another road`);
});

// Where a rail stood in the way until 30 December 2026. On the map stairs begin in the middle of a road, so at its edge they were lower. Now they end there, see stairs.js. Where that
// is not possible, and they are lower by more than DROP, see roads.js, the rail stays for those on the road: there one gets up on to it, but not down again
const CLOSED = {
  'up and down': [[-1764.1, 1933.8], [-4971.9, 699.3], [5185.5, 6631], [-2717.4, 10785.7], [-1261, 1689], [-2097.6, 2149.2], [-3279.9, 3682.8], [-5266.9, -3514.2], [-16146.7, 8801.2]],
  'only up': [[-4377.1, 4537.9]],
  'along the road': [[-3706.2, 4236.6], [-1576.9, 6275.1], [6103.9, 5465], [-2970.6, 10438.2]],
};
test('where a rail stood in the way one gets along the footpath, the stairs or the road, and nobody falls there', async () => {
  const wrong = [];
  for (const [kind, places] of Object.entries(CLOSED)) for (const [x, z] of places) {
    const drive = kind === 'along the road', r = drive ? 30 : 8, { near, solids } = await placeOf(x, z, r + 14), far = ([px, pz]) => Math.hypot(px - x, pz - z), closest = ({ dots }) => Math.min(...dots.map(far));
    const ways = near.flatMap((t) => t.roads.filter((e) => e.lift && !e.steel && e.cls <= ROAD.service === drive).map((e) => ({ e, dots: dotsOf(e, t).filter((p) => far(p) < r) }))).filter(({ dots }) => dots.length > 8);
    const { e, dots } = ways.reduce((p, q) => (closest(q) < closest(p) ? q : p)), up = dots[0][3] < dots.at(-1)[3] ? dots : [...dots].reverse();
    for (const [name, way] of [['up', up], ['down', [...up].reverse()]]) if ((drive || kind.includes(name)) && !gets(solids, way, drive ? [-e.width / 4, e.width / 4] : [])) wrong.push(`${kind}, ${x}, ${z}: one does not get ${name}`);
  }
  assert.deepEqual([...wrong, ...(await fallsAt(placesOf(CLOSED)))], []);
});

// ---------- made-up roads, on flat land ----------

const M = 500, H = 5.5, SIZE = 7; // metres: here they meet, so high above the ground, and so wide is a road if nothing else is said
const heading = (degrees) => [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
// A raised way through places, [x, z, height], in metres from the place where they meet
const way = (cls, width, places, more) => piece(-1, -1, places.flatMap(([x, z]) => [M + x, M + z]), { cls, width, flags: BRIDGE, lanes: cls > ROAD.service ? 0 : 2, name: -1, lift: Float32Array.from(places, (p) => p[2]), ...more });
// Such ways with their ends closed as in the real city. fallsFrom: the falls of those who press from places, [x, z, height], in all directions. arrives: does one get along places?
// leads: and back? aside: or so far beside them
function city(ways, plain) {
  const tile = tileOf(ways);
  closeEnds(tile, flat);
  const { mesh, tile: parts } = solidsOf(tile, flat, () => {}, plain), solids = world(flat, parts), at = ([x, z]) => [M + x, M + z];
  const arrives = (places, aside = []) => [0, ...aside].some((c) => {
    const { fall, far } = go(solids, places[0][2], places.map(([x, z]) => at([x + c, z])));
    return !fall && far < 0.5;
  });
  return {
    mesh, arrives,
    fallsFrom: (places, how) => places.flatMap((p) => press(solids, p[2], at(p), 16, 4, how)).map(({ x, z, deep }) => show({ x: x - M, z: z - M, deep })),
    leads: (places, aside) => [places, [...places].reverse()].every((list) => arrives(list, aside)),
  };
}
const range = (from, to, step) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);

test('nobody falls off a raised road or a junction beside a lower or higher footpath, and where the two touch at about the same height one gets over', () => {
  const wrong = [], edge = SIZE / 2, from = range(-3, 4.5, 1.5).map((x) => [x, edge - 0.5, H]);
  const road = () => [way(ROAD.street, SIZE, [[-20, 0, H], [20, 0, H]])];
  const junction = () => [[20, 0], [-20, 0], [0, -20]].map(([x, z], i) => way(ROAD.street, SIZE, [[0, 0, H], [x, z, H]], { a: 1, b: i + 2, ta: edge }));
  // gap: so far from the edge of the road is that of the footpath. up: so much higher it is
  for (const plain of [false, true]) for (const [what, roads] of [['road', road], ['junction', junction]]) for (const up of [-1, -0.7, -0.45, 0, 0.45, 0.8]) for (const gap of [-0.8, -0.1, 0.1, 0.25, 0.45]) for (const degrees of [0, 50, 90]) {
    const [dx, dz] = heading(degrees), z = edge + gap, place = (d) => (degrees ? [dx * d, z + dz * d, H + up] : [0, z + d, H + up]); // so far from its edge. 0 degrees: along the road
    const path = way(ROAD.path, 2.2, degrees ? [place(0), place(12)] : [[-9, z + 1.1, H + up], [9, z + 1.1, H + up]]), { fallsFrom, leads } = city([...roads(), path], plain);
    const where = `a footpath at ${degrees} degrees, ${gap} m beside the ${what}, ${up} m higher${plain ? ', weak devices' : ''}`;
    for (const how of [WALK, RUN]) for (const f of new Set(fallsFrom(from, how))) wrong.push(`${where}: falls at ${f}`);
    if (gap < 0 && Math.abs(up) < 0.5 && !leads([[0, 0, H], place(degrees ? 0 : 1), ...(degrees ? [place(3)] : [])])) wrong.push(`${where}: one does not get over`);
  }
  assert.deepEqual(wrong, []);
});

test('nor between two raised roads that part, whether they stay level or one climbs or falls', () => {
  const wrong = [], half = 2.4, back = 2.4;
  for (const plain of [false, true]) for (const angle of [8, 15, 30]) for (const climb of [0, 0.03, -0.03, 0.08, -0.08]) {
    // Two roads go on from the end of a third one. So far from there their edges begin to part
    const [u, v] = [angle / 2, -angle / 2].map(heading), open = half / Math.sin((angle * Math.PI) / 360), long = open + 25, there = ([dx, dz], d, c = 0, up = 0) => [dx * d - dz * c, dz * d + dx * c, H + up * d];
    const roads = [way(ROAD.street, 2 * half, [[-20, 0, H], [0, 0, H]], { a: 2, b: 1, tb: back }), way(ROAD.street, 2 * half, [[0, 0, H], there(u, long)], { a: 1, b: 3, ta: back }), way(ROAD.street, 2 * half, [[0, 0, H], there(v, long, 0, climb)], { a: 1, b: 4, ta: back })];
    const { fallsFrom, leads } = city(roads, plain), where = `two roads at ${angle} degrees, one climbs ${climb * 100} %${plain ? ', weak devices' : ''}`;
    const from = range(Math.max(back + 0.5, open - 5), open + 9, 1).flatMap((d) => [there(u, d, 0.5 - half), there(v, d, half - 0.5, climb)]);
    for (const how of [WALK, RUN]) for (const f of new Set(fallsFrom(from, how))) wrong.push(`${where}: falls at ${f}`);
    // One gets on along the outer side: over the inner one there already lies the other road, if that climbs. But not if it climbs so fast that a rail has to stand between the two
    // before there is a metre of room beside it
    const room = climb ? (0.8 / Math.abs(climb)) * Math.sin((angle * Math.PI) / 360) : 9;
    for (const [side, to, up] of [[1.7, u, 0], [-1.7, v, climb]]) if (room > 1 && !leads([[-9, side, H], [0, side, H], there(to, 12, side, up)])) wrong.push(`${where}: a rail stands across the way`);
  }
  assert.deepEqual(wrong, []);
});

test('nor where narrower stairs or a narrower path go on, at the end of a road or at its side, and one gets on to them', () => {
  const wrong = [], half = SIZE / 2;
  const PATH = [ROAD.path, 2.2, 14, H], DOWN = [ROAD.steps, 2.4, 9, 0], UP = [ROAD.steps, 2.4, 9, H + 5]; // what goes on, how wide and how long it is, and how high its other end
  const WHERE = [ // where they begin, and at which angles to the road. Stairs down from its middle would lie too low at its edge
    ['at its end', 0, 0, [0, 30, -45, 70, -90], [PATH, DOWN, UP]],
    ['7 cm behind its end', 0.07, 0, [0, 30], [PATH, DOWN, UP]], // with a short piece first: floors reach on for 2 % of their length, and a long one would hide the slit
    ['beside the middle of its end', 0, 1.5, [0, 45], [PATH, DOWN, UP]],
    ['at its side', -8, half - 0.3, [90, 50, 130], [PATH, DOWN, UP]],
    ['in its middle', -8, 0, [90, 60], [PATH]],
  ];
  for (const plain of [false, true]) for (const turned of [false, true]) for (const [name, x, z, angles, kinds] of WHERE) for (const [cls, width, long, end] of kinds) for (const degrees of angles) {
    const [dx, dz] = heading(degrees), place = (d) => [x + dx * d, z + dz * d, H + ((end - H) * d) / long];
    const [road, next] = [[[-20, 0, H], [0, 0, H]], [place(0), ...(x > 0 ? [place(0.5)] : []), place(long)]].map((places) => (turned ? places.reverse() : places));
    const { mesh, fallsFrom, leads } = city([way(ROAD.street, SIZE, road), way(cls, width, next)], plain);
    const where = `${cls === ROAD.path ? 'a path' : end ? 'stairs up' : 'stairs down'} ${name} at ${degrees} degrees${turned ? ', the other way round' : ''}${plain ? ', weak devices' : ''}`;
    const on = range(x - 3.5, x < -1 ? x + 3.5 : -0.5, 1).flatMap((px) => [half - 0.5, 0, 0.5 - half].map((pz) => [px, pz, H]));
    for (const how of [WALK, RUN]) for (const f of new Set(fallsFrom([...on, place(0.6), place(2)], how))) wrong.push(`${where}: falls at ${f}`);
    if (!leads([[x - 4, 0, H], place(0.3), place(4)], [0.5])) wrong.push(`${where}: one does not get on to it`);
    const eyes = [[x - 1, 0, H], [x - 1, 2, H], [x - 1, -2, H], place(2)].map(([ex, ez, y]) => [M + ex, y + 1.4, M + ez]);
    if (!plain) for (const at of hollow(mesh, [M + x, H, M + z], eyes)) wrong.push(`${where}: one looks into it at ${at}`);
  }
  assert.deepEqual(wrong, []);
});

test('and a roof over the road changes nothing: one gets on to it from a footpath and from the next road', () => {
  const wrong = [], half = SIZE / 2, roofed = { flags: BRIDGE | COVERED };
  for (const plain of [false, true]) for (const height of [0.8, 1.4, H]) for (const [name, x, z, degrees] of [['at its end', 0, 0, 20], ['at its side', -8, half - 0.3, 90], ['in its middle', -8, 0, 60]]) {
    const [dx, dz] = heading(degrees), place = (d) => [x + dx * d, z + dz * d, height], where = `a path ${name}, ${height} m high${plain ? ', weak devices' : ''}`;
    const { fallsFrom, leads } = city([way(ROAD.service, SIZE, [[-10, 0, height], [-20, 0, height]]), way(ROAD.service, SIZE, [[0, 0, height], [-10, 0, height]], roofed), way(ROAD.path, 2.2, [place(0), place(14)])], plain);
    for (const how of [WALK, RUN]) for (const f of height > LOW ? new Set(fallsFrom([[-1, 2.5, height], [-1, -2.5, height], [-6, 2.5, height], place(5)], how)) : []) wrong.push(`${where}: falls at ${f}`);
    if (!leads([[x - 3, 0, height], place(0.3), place(4)], [0.5])) wrong.push(`${where}: one does not get on to it`);
    if (!leads([[-15, 1, height], [-5, 1, height]])) wrong.push(`${where}: a rail stands across the road`);
  }
  assert.deepEqual(wrong, []);
});

test('nor where a road goes on as a narrower one and has no room to get narrow slowly', () => {
  const wrong = [], drive = (width, from, to, more) => way(ROAD.street, width, [from, to], more);
  // turned: which of the two the map draws the other way round. Another raised road begins close beside the narrower one, so much behind the end of the wider one, and so much higher
  for (const plain of [false, true]) for (const side of [1, -1]) for (const turned of [0, 1, 2, 3]) for (const gap of [0.6, 1.5]) for (const up of [-1.3, 0, 1.3]) {
    const [far, here, on] = [[-20, 0, H], [0, 0, H], [20, 0, H]], other = drive(5, [gap, side * 5.3, H + up], [20, side * 5.3, H + up]);
    const wide = turned & 1 ? drive(10, here, far, { a: 1, b: 2 }) : drive(10, far, here, { a: 2, b: 1 }), thin = turned & 2 ? drive(5, on, here, { a: 3, b: 1 }) : drive(5, here, on, { a: 1, b: 3 });
    const { mesh, fallsFrom, leads } = city([wide, thin, other], plain), where = `turned ${turned}, another road at side ${side}, ${gap} m behind it, ${up} m higher${plain ? ', weak devices' : ''}`;
    const from = [...[-4.5, -3, 3, 4.5].flatMap((z) => [-2.5, -0.5].map((x) => [x, z, H])), [0.6, 2, H], [0.6, -2, H]];
    for (const how of [WALK, RUN]) for (const f of new Set(fallsFrom(from, how))) wrong.push(`${where}: falls at ${f}`);
    if ([0, 2, -2].some((z) => !leads([[-5, z, H], [5, z, H]]))) wrong.push(`${where}: a rail stands across the way`);
    if (!plain && up) for (const at of hollow(mesh, [M, H, M + side * 3.7], [[-1.5, 3], [-3, 4], [-2, 0], [2, 1.5]].map(([x, z]) => [M + x, H + 1.4, M + side * z]))) wrong.push(`${where}: one looks into it at ${at}`);
  }
  assert.deepEqual(wrong, []);
});

test('and between two raised roads side by side the rail of the higher one has no gaps, on a steep slope either', () => {
  const wrong = [], half = 11, land = { at: (x, z) => 0.15 * x + 0.16 * z }, drive = (x, along) => way(ROAD.trunk, 2 * half, along.map((z) => [x, z, H]));
  // The lower one lies 1.8 m lower, and reaches far below the other. shift: so much further on are its points on the map
  for (const plain of [false, true]) for (const shift of [0, 4, 8]) {
    const { tile } = solidsOf(tileOf([drive(half, range(-40, 40, 10)), drive(-1, range(-46 + shift, 50 + shift, 12))]), land, () => {}, plain), solids = world(land, tile);
    for (const z of range(-30, 30, 2)) for (const how of [WALK, RUN]) for (const f of press(solids, land.at(M + half, M + z) + H, [M + 1, M + z], 8, 4, how)) wrong.push(`its points ${shift} m further on${plain ? ', weak devices' : ''}: falls at ${show({ x: f.x - M, z: f.z - M, deep: f.deep })}`);
  }
  assert.deepEqual([...new Set(wrong)], []);
});

test('stairs that come up in the middle of a road are open, however low they are at its edge, and nobody falls off the road there', () => {
  const wrong = [], half = SIZE / 2;
  for (const plain of [false, true]) for (const degrees of [90, 60, 40]) for (const low of [0.6, 1.1, 1.25, 1.35, 1.5]) for (const up of [0, 0.05]) { // how much lower they are at the edge. up: the road climbs
    const [dx, dz] = heading(degrees), edge = half / dz, y = up * dx * edge, place = (d) => [dx * d, dz * d, H + ((y - low) * d) / edge], long = (H * edge) / (low - y); // from the middle down to the ground
    const road = way(ROAD.street, SIZE, [[-20, 0, H - 20 * up], [20, 0, H + 20 * up]]), { fallsFrom, arrives } = city([road, way(ROAD.steps, 2.4, [place(0), place(long)])], plain);
    const where = `stairs ${low} m lower at the edge, at ${degrees} degrees${up ? ', on a slope' : ''}${plain ? ', weak devices' : ''}`;
    if (!arrives([place(edge + 3), place(0)])) wrong.push(`${where}: one does not get up`);
    if (low < 1.3 && !arrives([place(0), place(edge + 3)])) wrong.push(`${where}: one does not get down`);
    if (low > 1.3) for (const how of [WALK, RUN]) for (const f of new Set(fallsFrom(range(-3, 6, 1).flatMap((x) => [0, half - 0.5].map((z) => [x, z, H + up * x])), how))) wrong.push(`${where}: falls at ${f}`);
    // But not beside a footpath that is so low and only comes to the edge from outside, with one corner of its end just below the road
    const outside = [edge - 0.1 + (1.1 * dx) / dz, edge + 12].map((d) => [dx * d, dz * d, H + y - low]), closed = city([road, way(ROAD.path, 2.2, outside)], plain);
    if (low > 1.2 && closed.arrives([place(0), place(edge + 3)])) wrong.push(`${where}: the rail is open for a footpath that does not lead on to the road`);
  }
  assert.deepEqual(wrong, []);
});

test('no rail of another road stands in the way: not that of a ramp below or above, nor one in the middle of the road', () => {
  const wrong = [], there = [[-9, 0, H], [0, 0, H], [9, 0, H]], drive = (width, places) => way(ROAD.street, width, places);
  for (const plain of [false, true]) {
    // A ramp crosses the road. On the map its pieces are long: so far from the road the upper one of two begins, which is as much as 3 m higher at its other end
    for (const foot of [1, 4]) for (const [what, h] of [['below', [0, 3, H]], ['above', [H + 2.7, H + 5.5, H + 8]]]) {
      const { leads } = city([drive(8, [[0, -18 - foot, h[0]], [0, -foot, h[1]], [0, 18 - foot, h[2]]]), drive(8, [[-30, 0, H], [30, 0, H]])], plain);
      if (!leads(there)) wrong.push(`a ramp ${what} the road, ${foot} m from the foot of its upper piece${plain ? ', weak devices' : ''}`);
    }
    // Two roads lie in each other, and the edge of the higher one is in the middle of the other
    for (const up of [0.2, 0.42, 0.48]) for (const degrees of [3, 30]) {
      const [dx, dz] = heading(degrees), [p, q] = [-40, 40].map((d) => [dx * d - dz * 4.8, dz * d + dx * 4.8, H + up]), { leads } = city([drive(13.2, [[-40, 0, H], [40, 0, H]]), drive(9.6, [p, q])], plain);
      if (!leads(there)) wrong.push(`a road that is ${up} m higher lies in it at ${degrees} degrees${plain ? ', weak devices' : ''}`);
    }
  }
  assert.deepEqual(wrong, []);
});

test('nobody looks from below into the rail of a raised junction', () => {
  const wrong = [], half = SIZE / 2;
  // Three roads meet, or four. After that: with a footpath that leads on to it, so that its rail has an opening
  for (const degrees of [[180, 0, 90], [180, 0, 60], [180, 20, -20], [180, 0, 90, -90]]) for (const path of [false, true]) {
    const roads = degrees.map((a, i) => way(ROAD.street, SIZE, [[0, 0, H], [...heading(a).map((v) => v * 30), H]], { a: 1, b: i + 2, ta: 5 })), steps = way(ROAD.path, 2.2, [[-3, -half - 0.2, H], [-3, -half - 12, H]]);
    const { mesh } = city(path ? [...roads, steps] : roads);
    for (const [x, z] of [[-3, -half], [3, -half], [-3, half], [3, half]]) for (const at of hollow(mesh, [M + x, H - 0.8, M + z], [])) wrong.push(`roads to ${degrees.join(', ')} degrees${path ? ' and a footpath' : ''}: one looks into it at ${at} from ${x}, ${z}`);
  }
  assert.deepEqual(wrong, []);
});

test('and where a footpath leads on to the foot of a ramp no grass comes through the road, also where the land leans to the side', () => {
  const wrong = [], half = 3.2, high = 0.9, long = 13.5;
  for (const lean of [0.04, -0.04]) for (const degrees of [-12, 0, 12, 40]) for (const from of range(-9, 1, 1)) {
    const land = { at: (x, z) => lean * z }, [dx, dz] = heading(degrees), ramp = way(ROAD.street, 2 * half, [[-long, 0, high], [0, 0, 0], [15, 0, 0]]), path = way(ROAD.path, 2.2, [[from - dx * 16, 1.5 - dz * 16, 0], [from + dx * 16, 1.5 + dz * 16, 0]]);
    const { mesh } = solidsOf(tileOf([ramp, path]), land), seen = above([mesh, 0, 0]);
    let deep = 0;
    for (const x of range(-long + 0.2, -0.2, 0.33)) for (const z of range(-half + 0.1, half - 0.1, 0.5)) deep = Math.max(deep, land.at(M + x, M + z) - (seen(M + x, M + z).find((s) => s[1] === SURFACE.road)?.[0] ?? -9));
    if (deep > 0.03) wrong.push(`the land leans ${lean * 100} %, a footpath at ${degrees} degrees, ${from} m from the foot: ${deep.toFixed(2)} m of grass`);
  }
  assert.deepEqual(wrong, []);
});
