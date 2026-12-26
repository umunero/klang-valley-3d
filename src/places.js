// Brings the player to a place at once, finds free spots to stand on and the names of streets.

import { TILE, inWorld, tileKey } from '../shared/geo.js';
import { BRIDGE } from '../shared/kinds.js';
import { LANDMARKS } from '../shared/landmarks.js';
import { clamp } from './core/math.js';
import { detailOf } from './world/detail.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PATIENCE = 14000; // milliseconds to wait for the streets of a new place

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
    game.dark.textContent = place.name ?? station?.name ?? '';
    game.dark.classList.add('on');
    await wait(game.quick ? 0 : 420);
    if (mine !== this.count) return;

    // Out of whatever the player was in.
    game.mode?.leave?.();
    game.mode = game.view = null;
    travel.room = travel.at = null;
    travel.inside = 0;
    world.underground = false;
    const e = station?.exits[place.exit ?? 0];
    let { x, z, turn } = e ? { x: e.sx, z: e.sz, turn: place.inward ? e.out + Math.PI : e.out } : place;
    const seen = !station && LANDMARKS.find((m) => m.stand && m.x === x && m.z === z);
    if (seen) {
      [x, z] = seen.stand;
      turn = Math.atan2(seen.z - z, seen.x - x);
    }
    player.place(x, terrain.at(x, z), z, turn ?? player.turn);

    const from = performance.now();
    while (!this.loaded(x, z) && performance.now() - from < PATIENCE) {
      world.update(x, z);
      await wait(20);
      if (mine !== this.count) return;
    }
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
    // The light goes on when everything close by is built and drawn.
    const until = performance.now() + 3000;
    while (world.chores.urgent && performance.now() < until) {
      world.chores.run(8);
      await wait(8);
    }
    await game.drawn();
    if (mine !== this.count) return;
    game.dark.classList.remove('on');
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

  // A place to stand as close as possible. Roads are never inside buildings, so a spot that can be
  // reached from a road in a straight line is outside too.
  free(x, z) {
    const { solids } = this.game.world;
    const near = [];
    this.roads(x, z, 260, (ax, az, bx, bz, half) => {
      const [px, pz] = closest(x, z, ax, az, bx, bz);
      near.push({ px, pz, half, d: Math.hypot(px - x, pz - z), turn: Math.atan2(bz - az, bx - ax) });
    });
    near.sort((a, b) => a.d - b.d);
    let best = null;
    for (const r of near.slice(0, 40)) {
      if (best && best.away <= Math.max(0, r.d - r.half - 40)) break;
      const y = this.game.terrain.at(r.px, r.pz) + 1;
      const t = r.d > 0.1 ? Math.min(solids.clear(r.px, y, r.pz, x, this.game.terrain.at(x, z) + 1, z), solids.dry(r.px, r.pz, x, z)) : 1;
      // Beside the road rather than on it, not against a wall. And on the road rather than in the water.
      const s = clamp(t * r.d - (t < 1 ? 1.4 : 0), Math.min(r.half + 0.9, r.d || 1), r.d);
      const k = r.d > 0.1 ? s / r.d : 0;
      const p = solids.push(r.px + (x - r.px) * k, r.pz + (z - r.pz) * k, 0.5, y - 0.6, y + 0.8, { x: r.px, z: r.pz });
      const away = Math.hypot(p.x - x, p.z - z);
      if (!best || away < best.away - 0.5) best = { x: p.x, z: p.z, away, turn: r.turn };
      if (t === 1 && away < 1) break;
    }
    // Far from every street, or beside one that leads high over a lake, they may still be in the water: then to its bank.
    const spot = best ?? { x, z, turn: 0 };
    return solids.bank(spot.x, spot.z) ?? spot;
  }
}

function closest(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
  return [ax + dx * t, az + dz * t];
}
