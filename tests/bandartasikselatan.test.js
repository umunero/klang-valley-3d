// Bandar Tasik Selatan: the LRT station SP15 and the KLIA Transit station KT2 (123 m apart), the covered bridges to the bus terminal TBS, TBS itself.
// Their exits, the walk from each of them to the platforms and back, the bridges with their piers, and the map around them. Run: node --test tests/bandartasikselatan.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { AREA, ROAD } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { TILE } from '../shared/geo.js';
import { toWorld } from '../shared/station.js';
import { SITES, exitsOf } from '../shared/stations.js';
import { Player } from '../src/life/player.js';
import erl_file from '../src/stations/bandartasikselatanerl.js';
import lrt_file from '../src/stations/bandartasikselatan.js';
import { AT_DOOR, ENTRY, FACE } from '../src/stations/bandartasikselatan/tbs.js';
import { DOORS, ERL_BRIDGE, ERL_PIERS, JOIN, LRT_BRIDGE, LRT_PIERS, TBS } from '../src/stations/bandartasikselatan/plan.js';
import { Network } from '../src/transit/network.js';
import { decode } from '../src/world/tile.js';
import { built, terrain } from './built.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const packs = new Set(JSON.parse(data('ground.json')).files);
// The tiles around the stations, made by decode() with the sites, so with the bridges in them and without what the sites drop.
const tiles = [[-1, 8], [-1, 9], [0, 8]].map(([x, z]) => decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(x, z, packs)}.bin`), x, z))), x, z));
const net = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));
const sites = { lrt: SITES.find((s) => s.id === 'bandartasikselatan'), erl: SITES.find((s) => s.id === 'bandartasikselatanerl') };
// In Node the files of the stations are not found by themselves: each is given to the station it is for.
const S = { SP15: built('SP15', undefined, lrt_file), KT2: built('KT2', undefined, erl_file) };

// OpenStreetMap, 25 December 2026: entrance A of the LRT (subway_entrance) and the entrance of KLIA Transit on the road side.
const REAL = { SP15: [-3.6, 9067.4], KT2: [-174.4, 9058.6] };
const local = (s, { x, z }) => [(x - s.st.x) * s.st.tx + (z - s.st.z) * s.st.tz, (z - s.st.z) * s.st.tx - (x - s.st.x) * s.st.tz];

// Somebody walks from point to point. Null if they get there, or what happened.
function walk(s, [from, ...way]) {
  const one = Object.assign(Object.create(Player.prototype), { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });
  one.place(from.x, from.y, from.z);
  for (const [i, p] of way.entries()) {
    for (let best = Infinity, still = 0; ;) {
      const d = Math.hypot(p.x - one.x, p.z - one.z), where = `${local(s, one).map((n) => n.toFixed(1))}, on the way to point ${i + 1}`;
      if (d < 0.45) break;
      if (d < best - 0.02) [best, still] = [d, 0];
      else if (++still > 45) return `stuck at ${where}`;
      one.walk(1 / 30, { x: 0, y: 0.5 }, Math.atan2(one.x - p.x, one.z - p.z), { solids: s.solids });
      if (!one.ground) return `falls at ${where}`;
    }
  }
  return null;
}

// The floors of bridges in a test world, as the tile makes them (src/world/roads.js): a line belongs to the tile of its first point, and one finds its floor only
// from 40 m outside that tile (Solids.floor). Half a width of 1.6 m.
function pave(s, lines) {
  for (const line of lines) {
    const tx = Math.floor(line[0][0] / TILE), tz = Math.floor(line[0][1] / TILE), key = `${tx},${tz}`;
    const t = s.world.tiles.get(key) ?? s.world.tiles.set(key, { ox: tx * TILE, oz: tz * TILE, lifts: [] }).get(key);
    for (let i = 1; i < line.length; i++) {
      const [a, c] = [line[i - 1], line[i]];
      t.lifts.push(a[0], a[1], terrain.at(a[0], a[1]) + a[2], c[0], c[1], terrain.at(c[0], c[1]) + c[2], 1.6);
    }
  }
}
// Lines that follow each other as one list of places { x, y, z }.
const route = (lines) => lines.flatMap((l, k) => (k ? l.slice(1) : l)).map(([x, z, up]) => ({ x, z, y: terrain.at(x, z) + up }));
// The same way the other way round, from 0.7 m inside its end: a person is not in the glass door of TBS, 0.4 m is as near as they get.
const back = (way) => {
  const [a, b, ...rest] = [...way].reverse(), l = Math.hypot(b.x - a.x, b.z - a.z), k = 0.7 / l;
  return [{ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, y: a.y }, b, ...rest];
};
// A place a few metres from the first one, away from the second.
const before = (a, b, m) => {
  const l = Math.hypot(b.x - a.x, b.z - a.z), x = a.x - ((b.x - a.x) / l) * m, z = a.z - ((b.z - a.z) / l) * m;
  return { x, z, y: a.y };
};

// The way of the guide, with a few steps in the street before it.
function ways(s, exit, platform) {
  const way = s.all.way(s, exit, platform), [a, b] = way, l = Math.hypot(b.x - a.x, b.z - a.z), x = a.x + ((a.x - b.x) / l) * 3, z = a.z + ((a.z - b.z) / l) * 3;
  return [{ x, y: terrain.at(x, z), z }, ...way];
}

test('each station has one entrance, where OpenStreetMap has it, and the data\'s made-up ones are gone', () => {
  for (const [code, name] of [['SP15', 'Bandar Tasik Selatan'], ['KT2', 'Bandar Tasik Selatan']]) {
    const s = S[code];
    assert.equal(s.st.name, name);
    assert.deepEqual(s.exits.map((e) => e.name), ['A']);
    assert.deepEqual(exitsOf(s.st).map((e) => e.name), ['A']);
    const [x, z] = REAL[code], e = s.exits[0], steps = Math.hypot(e.sx - x, e.sz - z);
    // The flight of stairs is 11.7 m long and OpenStreetMap has its node somewhere along it.
    assert.ok(Math.hypot(e.shape ? toWorld(s.st, ...e.shape.foot)[0] - x : 99, e.shape ? toWorld(s.st, ...e.shape.foot)[1] - z : 99) < 7, `the stairs end ${steps.toFixed(1)} m from the entrance of OpenStreetMap`);
    assert.equal(e.side, code === 'SP15' ? -1 : 1);
  }
});

test('people walk from the exit to every platform and back, led by the guide', () => {
  for (const code of ['SP15', 'KT2']) {
    const s = S[code];
    for (const platform of s.L.platforms.keys()) {
      const way = ways(s, 0, platform);
      assert.ok(way.length > 5, `a way to platform ${platform} of ${code}`);
      assert.equal(walk(s, way), null, `${code}: in through A to platform ${platform}`);
      assert.equal(walk(s, [...way].reverse()), null, `${code}: out through A from platform ${platform}`);
    }
  }
});

test('the hall is the way between the street and the platform, as high as the data says', () => {
  for (const code of ['SP15', 'KT2']) {
    const s = S[code];
    for (const platform of s.L.platforms.keys()) {
      const way = s.all.way(s, 0, platform), ys = way.map((p) => p.y), hall = s.st.y + s.L.hall.y;
      assert.ok(Math.abs(ys.at(-1) - (s.st.y + 1.05)) < 0.1, `the platform is at ${ys.at(-1)}`);
      assert.ok(ys.some((y) => Math.abs(y - hall) < 0.05), 'the way crosses the hall');
    }
  }
});

test('boards: every door has its board, and nothing speaks of KTM', () => {
  for (const file of [lrt_file, erl_file]) {
    for (const door of file.doors) assert.ok(door.board in file.boards, `no board ${door.board}`);
    assert.ok(!/ktm/i.test(JSON.stringify(file.boards)), 'a board names KTM');
    assert.ok(!/ktm/i.test(JSON.stringify(file.doors)));
  }
  for (const name of ['tbs', 'entrance', 'toTBS', 'post', 'bus']) assert.ok(name in lrt_file.boards, `no board ${name}`);
  assert.ok('toTBS' in erl_file.boards && 'post' in erl_file.boards);
  assert.equal(lrt_file.id, sites.lrt.id);
  assert.equal(erl_file.id, sites.erl.id);
});

test('the door of each hall opens on its bridge, at the height of the floor of the hall', () => {
  for (const [code, file, bridge] of [['SP15', lrt_file, LRT_BRIDGE[0]], ['KT2', erl_file, ERL_BRIDGE[0]]]) {
    const s = S[code], [door] = file.doors, [x, z] = toWorld(s.st, door.u, door.side > 0 ? s.L.v1 : s.L.v0), [start] = bridge;
    assert.equal(door.u, DOORS[code]);
    assert.ok(Math.abs(door.u) + 1.6 < s.L.hall.u, 'the door is inside the hall');
    assert.ok(Math.hypot(start[0] - x, start[1] - z) < 0.5, `${code}: the bridge starts ${Math.hypot(start[0] - x, start[1] - z).toFixed(1)} m from the door`);
    assert.ok(Math.abs(terrain.at(start[0], start[1]) + start[2] - s.st.y - s.L.hall.y) < 0.15, `${code}: a step at the door`);
  }
});

const own = () => tiles.flatMap((t) => t.roads.filter((e) => e.own));

test('the lines of the bridges in the files are those of the list of places, and the world has them as its own', () => {
  assert.deepEqual(LRT_BRIDGE, sites.lrt.links.map((line) => line.map((p) => [...p])));
  assert.deepEqual(ERL_BRIDGE, sites.erl.links.map((line) => line.map((p) => [...p])));
  assert.equal(own().length, LRT_BRIDGE.length + ERL_BRIDGE.length);
  assert.ok(own().every((e) => e.steel), 'the world would draw a second bridge');
  // Gentle slopes but for the flights of steps, and no gaps: each piece starts where the last one ends.
  const flights = sites.lrt.links.map((line) => !!line.steps);
  for (const [group, lines] of [['LRT', LRT_BRIDGE], ['ERL', ERL_BRIDGE]]) {
    lines.forEach((line, k) => {
      if (k) assert.deepEqual(line[0], lines[k - 1].at(-1), `${group}: piece ${k} does not start where piece ${k - 1} ends`);
      for (let i = 1; i < line.length; i++) {
        const run = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]), rise = (terrain.at(line[i][0], line[i][1]) + line[i][2]) - (terrain.at(line[i - 1][0], line[i - 1][1]) + line[i - 1][2]);
        if (group === 'LRT' && flights[k]) assert.ok(Math.abs(rise) / run > 0.2 && Math.abs(rise) / run < 0.7, `a flight of steps ${(Math.abs(rise) / run * 100).toFixed(0)} % steep`);
        else assert.ok(Math.abs(rise) / run < 0.045, `${group}, piece ${k}, part ${i}: ${(Math.abs(rise) / run * 100).toFixed(1)} % is steep for a covered bridge`);
      }
    });
  }
  // The footbridge of KLIA Transit ends in the bridge of the LRT, at the same height.
  const join = LRT_BRIDGE.flat().find((p) => p[0] === JOIN[0] && p[1] === JOIN[1]);
  assert.ok(join, 'the bridge of the LRT has a point where the footbridge comes in');
  assert.deepEqual(ERL_BRIDGE.at(-1).at(-1), join);
});

test('the bridge ends at the main door of TBS, at the face of the block, 10.6 m over the ground', () => {
  const end = LRT_BRIDGE.at(-1).at(-1);
  assert.deepEqual([end[0], end[1]], TBS.door);
  // The door lies on the long south-east face (the point of the face closest to it).
  const [A, , E] = [TBS.corners[1], 0, TBS.corners[2]];
  const out = (E[0] - A[0]) * FACE.out[0] + (E[1] - A[1]) * FACE.out[2], at = ENTRY.at(AT_DOOR, 0, 0);
  assert.ok(Math.abs(out) < 0.6, `the door is ${out.toFixed(2)} m from the face`);
  assert.ok(Math.hypot(at[0] - E[0], at[2] - E[1]) < 0.01, 'the frame of the entrance goes through the door');
  assert.ok(AT_DOOR > 100 && AT_DOOR < FACE.long - 20);
  assert.ok(Math.abs(end[2] - 10.6) < 0.2);
});

test('what the sites change in the map: TBS and its canopy are gone to be drawn again, the made-up footways too', () => {
  // The block (15.2 m, 5.4 m up) and the canopy (9.4 m) are hidden.
  for (const t of tiles) for (const b of t.buildings) assert.ok(!(b.min > 5 && Math.hypot(t.ox + b.rings[0][0] + 62, t.oz + b.rings[0][1] - 8845) < 250), 'a block over the ground is left');
  // Raised footways of the map that are not made new here: the covered ramps to the east, the escalator, the roads of the city.
  const near = (e, [x, z], r) => Array.from({ length: e.n }, (_, i) => [e.pts[i * 2], e.pts[i * 2 + 1]]).some(([a, c]) => Math.hypot(a - x, c - z) < r);
  for (const t of tiles) {
    for (const e of t.roads) {
      if (!e.lift || e.own || e.cls > ROAD.steps || e.cls <= ROAD.service) continue;
      const stray = [[-33.6, 9016.0], [-45.3, 9000.0], [-48.5, 8996.9], [-87.8, 8954.6], [-85.3, 8952.1], [-77.9, 8944.8], [-75.4, 8942.3], [-13.9, 9038.3], [-30.0, 9019.8]];
      for (const p of stray) assert.ok(!near({ ...e, pts: Float32Array.from(e.pts, (v, i) => v + (i % 2 ? t.oz : t.ox)) }, p, 0.5), `a footway of the map is left at ${p}`);
    }
  }
  // The steps of entrance A beside the stairs are cut; the escalator up from the ground path ends on the bridge.
  const steps = tiles.flatMap((t) => t.roads.filter((e) => e.cls === ROAD.steps && !e.lift && Math.hypot(t.ox + e.pts[0] + 5.3, t.oz + e.pts[1] - 9063.5) < 1));
  assert.equal(steps.length, 0, 'the covered steps of entrance A are still there');
  const up = tiles.flatMap((t) => t.roads.filter((e) => e.cls === ROAD.steps && e.lift && Math.hypot(t.ox + e.pts[e.n * 2 - 2] - JOIN[0], t.oz + e.pts[e.n * 2 - 1] - JOIN[1]) < 0.2));
  assert.ok(up.length >= 1 && up.every((e) => Math.abs(e.lift[e.n - 1] - LRT_BRIDGE.flat().find((p) => p[0] === JOIN[0] && p[1] === JOIN[1])[2]) < 0.05), 'the escalator does not end on the bridge');
});

// Distance from a point to the closest road, footpath, house, water and track, and whether it is in a house or in water.
const reach = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
};
function around(px, pz) {
  const out = { road: Infinity, path: Infinity, house: Infinity, water: Infinity, track: Infinity };
  const inside = (r, x, z) => {
    let odd = false, edge = Infinity;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      edge = Math.min(edge, reach(x, z, r[j], r[j + 1], r[i], r[i + 1]));
      if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
    }
    return { odd, edge };
  };
  for (const t of tiles) {
    const x = px - t.ox, z = pz - t.oz;
    if (Math.abs(x - 500) > 800 || Math.abs(z - 500) > 800) continue;
    for (const e of t.roads) {
      if (e.lift && Math.max(...e.lift) > 2.5) continue;
      const kind = e.cls <= ROAD.service ? 'road' : 'path';
      for (let i = 1; i < e.n; i++) out[kind] = Math.min(out[kind], reach(x, z, e.pts[i * 2 - 2], e.pts[i * 2 - 1], e.pts[i * 2], e.pts[i * 2 + 1]) - (kind === 'path' ? 0 : e.width / 2));
    }
    for (const b of t.buildings) {
      if (b.min > 2.5) continue;
      const { odd, edge } = inside(b.rings[0], x, z);
      out.house = Math.min(out.house, odd ? -1 : edge);
    }
    for (const a of t.areas) {
      if (a.kind !== AREA.water) continue;
      for (const r of a.rings) {
        const { odd, edge } = inside(r, x, z);
        out.water = Math.min(out.water, odd ? -edge : edge);
      }
    }
  }
  for (const p of net.paths) for (let i = 1; i < p.x.length; i++) out.track = Math.min(out.track, reach(px, pz, p.x[i - 1], p.z[i - 1], p.x[i], p.z[i]));
  return out;
}

// Where is the floor of the bridge above a place of its lines?
function deckAt(lines, x, z) {
  let best = null;
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const [a, c] = [line[i - 1], line[i]], dx = c[0] - a[0], dz = c[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(a[0] + dx * k - x, a[1] + dz * k - z);
      if (!best || d < best.d) best = { d, up: a[2] + (c[2] - a[2]) * k, dir: [dx, dz] };
    }
  }
  return best;
}

test('the piers stand on the lines of the bridges, clear of roads, footpaths, houses, water and the tracks', () => {
  assert.ok(LRT_PIERS.length >= 5 && ERL_PIERS.length >= 5);
  for (const [lines, piers] of [[LRT_BRIDGE, LRT_PIERS], [ERL_BRIDGE, ERL_PIERS]]) {
    for (const [x, z, apart] of piers) {
      const { d, up, dir } = deckAt(lines, x, z), l = Math.hypot(...dir), ax = dir[0] / l, az = dir[1] / l;
      assert.ok(d < 0.2, `a pier at ${x}, ${z} is ${d.toFixed(1)} m beside the bridge`);
      assert.ok(up > 3, `a pier at ${x}, ${z} holds a bridge only ${up.toFixed(1)} m high`);
      for (const o of apart ? [-apart, apart] : [0]) {
        const px = x - az * o, pz = z + ax * o, near = around(px, pz);
        assert.ok(near.road > 0.3 && near.path > 0.3 && near.house > 0.5 && near.water > 0.5 && near.track > 3.5, `a pier at ${px.toFixed(1)}, ${pz.toFixed(1)}: ${JSON.stringify(near)}`);
      }
    }
    // At most 40 m between two of them, on the line.
    const along = (x, z) => {
      let at = 0, best = Infinity, result = 0;
      for (const line of lines) {
        for (let i = 1; i < line.length; i++) {
          const [a, c] = [line[i - 1], line[i]], l = Math.hypot(c[0] - a[0], c[1] - a[1]), k = Math.max(0, Math.min(1, ((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / (l * l))), d = Math.hypot(a[0] + (c[0] - a[0]) * k - x, a[1] + (c[1] - a[1]) * k - z);
          if (d < best) [best, result] = [d, at + l * k];
          at += l;
        }
      }
      return result;
    };
    const spots = piers.map(([x, z]) => along(x, z)).sort((p, q) => p - q);
    for (let i = 1; i < spots.length; i++) assert.ok(spots[i] - spots[i - 1] < 40, `${(spots[i] - spots[i - 1]).toFixed(0)} m between two piers`);
  }
});

test('where a bridge crosses a mapped road or the tracks, there is room for vehicles and trains under its floor', () => {
  for (const line of [...LRT_BRIDGE, ...ERL_BRIDGE]) {
    for (let i = 1; i < line.length; i++) {
      for (let k = 0; k <= 8; k++) {
        const x = line[i - 1][0] + ((line[i][0] - line[i - 1][0]) * k) / 8, z = line[i - 1][1] + ((line[i][1] - line[i - 1][1]) * k) / 8, up = line[i - 1][2] + ((line[i][2] - line[i - 1][2]) * k) / 8;
        const near = around(x, z);
        if (near.road < 0 || near.track < 3) assert.ok(up >= 5.5, `the bridge is ${up.toFixed(1)} m over a road or a track at ${x.toFixed(0)}, ${z.toFixed(0)}`);
      }
    }
  }
});

test('the bridges are at least 1.7 m from each other, but where they meet', () => {
  // The footbridge of KLIA Transit and the bridge of the LRT run side by side only at the end: the closest approach of the two lines elsewhere is large.
  for (const [x, z] of ERL_BRIDGE.flat().slice(0, -3)) {
    const { d } = deckAt(LRT_BRIDGE, x, z);
    assert.ok(d > 8, `the footbridge is ${d.toFixed(1)} m from the bridge of the LRT at ${x}, ${z}`);
  }
});

// The way from the door of the hall to a platform, in the order and with the points of the guide's way from an exit (Stations.way): through the gates of the door,
// along the hall, to the foot of the stairs and up them. The guide itself knows the exits only; the one for these doors is the work of C.
function viaDoor(s, door, platform) {
  const A = s.all, { st, L } = s, gate = door.u + 0.75, stairs = A.stairs(s, platform, gate, null), [fu, fv] = A.foot(s, stairs);
  const wall = door.side > 0 ? L.v1 : L.v0, lane = wall - door.side * 4;
  // The guide's foot of the stairs lies at u = +-3.6, 0.05 m from the railing of the gates of the door at KT2 (u = -1.9): the turn to the stairs is made 0.4 m farther out.
  const foot = [fu + Math.sign(fu) * 0.4, fv];
  const gates = [[gate, wall - door.side * 1.2, 0.3], [gate, wall - door.side * 3.7, 0.3], ...(st.kind === 'high' ? [[gate, lane, 1.3]] : [])];
  return [...A.inHall(s, [...gates, [foot[0], lane, 0.3], [...foot, 0.7]], 1), ...A.climb(s, stairs, null)];
}

// From a platform to the door of the hall, over the bridge to the door of TBS, and back. Nobody may fall or get stuck, with the floors of the bridges as the
// tile makes them, and the walls of the bridge (and of TBS) in the way. At TBS the way ends at the glass.
test('people walk from every platform over the bridges to the door of TBS and back', () => {
  const lrt = route(LRT_BRIDGE), erl = route(ERL_BRIDGE);
  for (const [code, bridge, file] of [['SP15', lrt, lrt_file], ['KT2', erl, erl_file]]) {
    const s = S[code], [door] = file.doors;
    pave(s, [...LRT_BRIDGE, ...ERL_BRIDGE]);
    assert.ok(s.outer?.objects.length, `${code}: nothing is built around the station`);
    for (const platform of s.L.platforms.keys()) {
      const hall = viaDoor(s, door, platform), there = [...[...hall].reverse(), ...bridge];
      assert.ok(hall.length > 2, `${code}: a way from the door to platform ${platform}`);
      assert.equal(walk(s, there), null, `${code}: from platform ${platform} to the end of its bridge`);
      assert.equal(walk(s, back(there)), null, `${code}: from the end of its bridge to platform ${platform}`);
    }
  }
  // The footbridge of KLIA Transit comes in at the join. In the world of the LRT station it ends in the gap of the wall of its bridge, then goes to the door of TBS.
  const s = S.SP15, join = erl.at(-1), way = [...erl.slice(-4), ...lrt.slice(lrt.findIndex((p) => Math.hypot(p.x - join.x, p.z - join.z) < 0.2) + 1)];
  assert.equal(walk(s, way), null, 'from the footbridge of KLIA Transit to the door of TBS');
  assert.equal(walk(s, back(way)), null, 'from the door of TBS to the footbridge of KLIA Transit');
  // And each of the lines starts and ends within 35 m of the tile of its first point.
  for (const line of [...LRT_BRIDGE, ...ERL_BRIDGE]) {
    const ox = Math.floor(line[0][0] / TILE) * TILE, oz = Math.floor(line[0][1] / TILE) * TILE;
    for (const [x, z] of line) assert.ok(x - ox > -35 && z - oz > -35 && x - ox < TILE + 35 && z - oz < TILE + 35, `a line starting at ${line[0]} reaches ${x}, ${z}`);
  }
});
