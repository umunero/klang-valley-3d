// Brings the player to a place at once, finds free spots to stand on and the names of streets.

import { TILE, inWorld, tileKey } from '../shared/geo.js';
import { BRIDGE } from '../shared/kinds.js';
import { LANDMARKS } from '../shared/landmarks.js';
import { clamp } from './core/math.js';
import { detailOf } from './world/detail.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PATIENCE = 14000; // milliseconds to wait for the streets of a new place
const PLACE = 6000; // and this long for the files of the places there, see transit/late.js

// Before the steps of a footbridge that leads into a station, see shared/footways.js. inward: they look up at it, else into the street.
function footOf({ way }, inward) {
  const [x, z] = way.at(-1), [bx, bz] = way.at(-2), l = Math.hypot(x - bx, z - bz), dx = (x - bx) / l, dz = (z - bz) / l;
  return { x: x + dx * 1.5, z: z + dz * 1.5, turn: inward ? Math.atan2(-dz, -dx) : Math.atan2(dz, dx) };
}

export class Places {
  constructor(game) {
    this.game = game;
    this.count = 0;
    game.go = (place) => this.go(place);
    game.placeNear = (x, z) => this.road(x, z);
  }

  // place: { station: id } or { x, z, name, turn, pitch }. id: the number of the station or a code such
  // as KJ14. turn and pitch are the direction to look in.
  // At a station, exit is the number of the exit, and inward looks at the entrance, not at the street.
  async go(place) {
    const { game } = this;
    const { player, follow, terrain, world, travel } = game;
    const mine = ++this.count;
    const { list } = game.stations, id = place.station;
    const station = typeof id === 'string' ? list.find((s) => Object.values(s.st.codes).includes(id)) : list[id];
    game.busy = true;
    game.arrive();
    const surfaces = game.programs.hurry(); // right after the start some may still be missing
    game.dark.textContent = place.name ?? station?.name ?? '';
    game.dark.classList.add('on');
    await wait(game.quick ? 0 : 420);
    if (mine !== this.count) return;
    game.blind = true;

    // Out of whatever the player was in.
    game.mode?.leave?.();
    game.mode = game.view = null;
    travel.room = travel.at = null;
    travel.inside = 0;
    world.underground = false;
    const e = station?.exits[place.exit ?? 0], bridge = station && !e ? game.stations.footway(station, place.exit) : null;
    let { x, z, turn } = bridge ? footOf(bridge, place.inward) : e ? { x: e.sx, z: e.sz, turn: place.inward ? e.out + Math.PI : e.out } : place;
    const seen = !station && LANDMARKS.find((m) => m.stand && m.x === x && m.z === z);
    if (seen) {
      [x, z] = seen.stand;
      turn = Math.atan2(seen.z - z, seen.x - x);
    }
    player.place(x, terrain.at(x, z), z, turn ?? player.turn);

    // The places around set out with the streets.
    const places = game.stations.late.near(x, z, PLACE);
    const from = performance.now();
    while (!this.loaded(x, z) && performance.now() - from < PATIENCE) {
      world.update(x, z);
      await wait(20);
      if (mine !== this.count) return;
    }
    await places;
    if (mine !== this.count) return;
    if (!station && !seen) {
      const spot = this.free(x, z);
      turn ??= Math.hypot(spot.x - x, spot.z - z) > 1 ? Math.atan2(z - spot.z, x - spot.x) : spot.turn;
      ({ x, z } = spot);
    } else if (station) game.stations.need(station);
    const ground = terrain.at(x, z);
    player.place(x, Math.max(ground, world.solids.floor(x, z, ground, 0.6)), z, turn ?? player.turn);
    follow.yaw = -player.turn - Math.PI / 2;
    follow.pitch = place.pitch ?? (seen ? 0.08 : -0.08);
    follow.now = Math.min(follow.now, follow.far);
    await wait(game.quick ? 0 : 260);
    // The light goes on when everything close by is built and drawn, also the buses of a hub.
    const until = performance.now() + 3000;
    while ((world.chores.urgent || game.buses?.missing(x, z)) && performance.now() < until) {
      world.chores.run(8);
      await wait(8);
    }
    await surfaces;
    // And the famous buildings that one sees from here: when the graphics chip meets something new, the picture stands still.
    await game.landmarks.come(game, until - performance.now(), true);
    await game.drawn();
    if (mine !== this.count) return;
    game.blind = false;
    game.dark.classList.remove('on');
    game.guide?.moved();
    game.busy = false;
  }

  // Is there all that this device shows around a place? On a weak one a tile 100 m away stays simple, and to wait for
  // more would keep it dark for 14 seconds.
  loaded(x, z) {
    const { world } = this.game;
    for (const [a, b] of [[0, 0], [-130, -130], [130, -130], [-130, 130], [130, 130]]) {
      const tx = Math.floor((x + a) / TILE), tz = Math.floor((z + b) / TILE), key = tileKey(tx, tz);
      if (inWorld(tx, tz) && (world.tiles.get(key)?.detail ?? -1) < detailOf(world.quality, tx, tz, x, z) && !world.failed.has(key)) return false;
    }
    return true;
  }

  // Calls fn(ax, az, bx, bz, half the width, name) for every piece of road on the ground nearby.
  roads(x, z, reach, fn) {
    for (const t of this.game.world.nearTiles()) {
      if (!t.graph || x < t.ox - reach || z < t.oz - reach || x > t.ox + TILE + reach || z > t.oz + TILE + reach) continue;
      const { edges, pts } = t.graph;
      for (let e = 0; e < edges.length; e += 9) {
        if (edges[e + 3] & BRIDGE) continue;
        const first = edges[e + 7], n = edges[e + 8];
        for (let k = first + 1; k < first + n; k++) {
          const ax = pts[k * 3 - 3], az = pts[k * 3 - 2], bx = pts[k * 3], bz = pts[k * 3 + 1];
          if (Math.min(ax, bx) > x + reach || Math.max(ax, bx) < x - reach || Math.min(az, bz) > z + reach || Math.max(az, bz) < z - reach) continue;
          fn(ax, az, bx, bz, edges[e + 5] / 20, t.names?.[edges[e + 6]] ?? '');
        }
      }
    }
  }

  // The name of the closest street, or ''.
  road(x, z, reach = 70) {
    let best = reach, found = '';
    this.roads(x, z, reach, (ax, az, bx, bz, half, name) => {
      if (!name) return;
      const [px, pz] = closest(x, z, ax, az, bx, bz);
      const d = Math.hypot(px - x, pz - z) - half;
      if (d < best) [best, found] = [d, name];
    });
    return found;
  }

  // How far one gets on a straight line over the ground, uphill and downhill, before there is a wall. 1: all the way. The walker
  // steps over what is up to 45 cm high and is 1.75 m tall: not over a low wall, nor below one that hangs above the ground on a slope.
  reach(ax, az, bx, bz) {
    const { terrain, world: { solids } } = this.game, n = Math.ceil(Math.hypot(bx - ax, bz - az) / 5) || 1, dx = (bx - ax) / n, dz = (bz - az) / n;
    for (let i = 0; i < n; i++) {
      const x = ax + dx * i, z = az + dz * i, t = solids.clear(x, terrain.at(x, z) + 0.45, z, x + dx, terrain.at(x + dx, z + dz) + 0.45, z + dz, 1.3);
      if (t < 1) return (i + t) / n;
    }
    return 1;
  }

  // Can one walk 500 m away from a place? Not out of a closed yard or a mall, and not from an island if the water counts.
  // shut: the squares of 1.5 m that are known to be closed in. Those that it finds are added.
  wayOut(x, z, water, shut) {
    const { solids } = this.game.world, grid = 1.5, been = new Set(), todo = [];
    const step = (ax, az, i, j) => {
      const key = (i * 1e6 + j) * 2 + water, bx = i * grid, bz = j * grid;
      if (been.has(key) || shut.has(key) || (water && solids.dry(ax, az, bx, bz) < 1) || this.reach(ax, az, bx, bz) < 1) return;
      been.add(key);
      todo.push([i, j]);
    };
    for (const i of [Math.floor(x / grid), Math.ceil(x / grid)]) for (const j of [Math.floor(z / grid), Math.ceil(z / grid)]) step(x, z, i, j);
    while (todo.length) {
      const [i, j] = todo.pop(), ax = i * grid, az = j * grid;
      if (Math.hypot(ax - x, az - z) > 500) return true;
      const a = ax < x ? -1 : 1, b = az < z ? -1 : 1; // the steps outward come last, because the last one is taken first
      step(ax, az, i - a, j);
      step(ax, az, i, j - b);
      step(ax, az, i + a, j);
      step(ax, az, i, j + b);
    }
    for (const key of been) shut.add(key);
    return false;
  }

  // A place to stand as close as possible: on dry land, where one sees it from a road and can walk away. Some roads lie in a
  // mall or in a closed yard. The way from the road counts a quarter: rather in front of a house than on the field behind it.
  free(x, z) {
    const { terrain, world: { solids } } = this.game;
    const near = [];
    this.roads(x, z, 260, (ax, az, bx, bz, half) => {
      const [px, pz] = closest(x, z, ax, az, bx, bz);
      near.push({ px, pz, half, d: Math.hypot(px - x, pz - z), turn: Math.atan2(bz - az, bx - ax) });
    });
    near.sort((a, b) => a.d - b.d);
    const shut = new Set();
    let best = null;
    for (const r of near) {
      if (best && best.cost <= r.d / 4) break; // from there it cannot get better
      const seen = r.d > 0.1 ? this.reach(r.px, r.pz, x, z) : 1, dry = solids.dry(r.px, r.pz, x, z);
      // Beside the road rather than on it. But not against a wall, and not behind the one of a house that stands close to the road.
      const stand = (open) => {
        const least = open < 1 ? open * r.d - 0.5 : r.d || 1;
        const s = clamp(open * r.d - (open < 1 ? 1.4 : 0), Math.min(r.half + 0.9, least), r.d), k = r.d > 0.1 ? s / r.d : 0;
        const px = r.px + (x - r.px) * k, pz = r.pz + (z - r.pz) * k, y = terrain.at(px, pz);
        return solids.push(px, pz, 0.5, y + 0.4, y + 1.8);
      };
      // As far as one sees, also on the other bank of a river. Or on this side of the water, or on the road
      for (const open of [seen, Math.min(seen, dry), 0]) {
        const p = stand(open);
        let cost = Math.hypot(p.x - x, p.z - z) + Math.hypot(p.x - r.px, p.z - r.pz) / 4;
        if ((best && cost >= best.cost) || solids.wet(p.x, p.z)) continue;
        // Shut in, or on an island: only where there is nothing else. But an island with this street on it has a bridge
        if (!this.wayOut(p.x, p.z, open > dry, shut)) cost += 1000;
        if (!best || cost < best.cost) best = { x: p.x, z: p.z, cost, turn: r.turn };
      }
    }
    if (best) return best;
    // Far from every street, or all of them lead high over a lake: then to the nearest bank
    const { px, pz } = near[0] ?? { px: x, pz: z };
    return solids.bank(x, z) ?? solids.bank(px, pz) ?? { x, z, turn: 0 };
  }
}

function closest(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
  return [ax + dx * t, az + dz * t];
}
